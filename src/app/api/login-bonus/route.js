import { NextResponse } from 'next/server';
import { auth } from '@clerk/nextjs/server';
import { getSql } from '../../../lib/db';
import { WELCOME_TRACK, WEEKLY_TRACK, getUtcDayKey } from '../../../data/loginData';
import { DEITY_MAP } from '../../../data/gameData';

export async function POST(req) {
  try {
    if (!process.env.CLERK_SECRET_KEY) {
      return NextResponse.json({ error: 'Server auth not configured' }, { status: 503 });
    }
    const { userId } = await auth();
    if (!userId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const body = await req.json();
    const trackId = body?.trackId === 'weekly' ? 'weekly' : 'welcome';
    const chosenDeityId = body?.chosenDeityId || null;

    const sql = getSql();
    const rows = await sql`SELECT state_json FROM player_saves WHERE user_id = ${userId} LIMIT 1`;
    const st = rows[0]?.state_json || body?.fallbackState;
    if (!st || !st.deities) {
      return NextResponse.json({ error: 'No player save found' }, { status: 400 });
    }

    if (!st.loginBonus || typeof st.loginBonus !== 'object') {
      st.loginBonus = {
        welcomeClaimedDays: 0,
        welcomeLastDay: null,
        weeklyClaimedDays: 0,
        weeklyLastDay: null,
        lastPopupDay: null,
      };
    }

    const today = getUtcDayKey(new Date());
    const lb = st.loginBonus;
    let dayDef = null;

    if (trackId === 'welcome') {
      if ((lb.welcomeClaimedDays || 0) >= 7) {
        return NextResponse.json({ error: 'Welcome track already completed.' }, { status: 400 });
      }
      if (lb.welcomeLastDay === today) {
        return NextResponse.json({ error: 'Already claimed today.' }, { status: 400 });
      }
      dayDef = WELCOME_TRACK[lb.welcomeClaimedDays || 0];
      if (dayDef.selectorOptions && !dayDef.selectorOptions.includes(chosenDeityId)) {
        return NextResponse.json({ error: 'Please choose Bastet or Horus.' }, { status: 400 });
      }
      lb.welcomeClaimedDays = (lb.welcomeClaimedDays || 0) + 1;
      lb.welcomeLastDay = today;
    } else {
      if (lb.weeklyLastDay === today) {
        return NextResponse.json({ error: 'Already claimed today.' }, { status: 400 });
      }
      const cur = lb.weeklyClaimedDays || 0;
      const idx = cur >= 7 ? 0 : cur;
      dayDef = WEEKLY_TRACK[idx];
      lb.weeklyClaimedDays = idx + 1;
      lb.weeklyLastDay = today;
    }

    let spotlightItem = null;
    const grantedItems = [];
    for (const r of dayDef.rewards) {
      if (r.kind === 'gold') {
        st.gold = (st.gold || 0) + r.amount;
        grantedItems.push(r);
      } else if (r.kind === 'dust') {
        st.dust = (st.dust || 0) + r.amount;
        grantedItems.push(r);
      } else if (r.kind === 'ankh') {
        st.ankh = (st.ankh || 0) + r.amount;
        grantedItems.push(r);
      } else if (r.kind === 'amber') {
        st.solarAmber = (st.solarAmber || 0) + r.amount;
        grantedItems.push(r);
      } else if (r.kind === 'selector' && chosenDeityId) {
        const deity = DEITY_MAP[chosenDeityId];
        if (deity) {
          const existing = st.deities[chosenDeityId];
          let isNew = false;
          if (!existing) {
            isNew = true;
            st.deities[chosenDeityId] = {
              lvl: 1, insight: 0, dups: 0, pyramidTier: 0,
              weapon: null, scroll: null,
              canopics: { imsety: null, hapi: null, duamutef: null, qebehsenuef: null },
            };
          } else {
            existing.dups = (existing.dups || 0) + 1;
          }
          spotlightItem = {
            kind: 'deity',
            item: deity,
            rarity: deity.rarity,
            isNew,
            up: !isNew,
            overflowDust: 0,
            dust: 0,
            fakeout: false,
            revealed: false,
          };
        }
      }
    }

    lb.lastPopupDay = today;

    await sql`
      INSERT INTO player_saves (user_id, state_json, updated_at)
      VALUES (${userId}, ${JSON.stringify(st)}::jsonb, NOW())
      ON CONFLICT (user_id) DO UPDATE SET state_json = EXCLUDED.state_json, updated_at = NOW()
    `;

    return NextResponse.json({
      ok: true,
      serverVerified: true,
      trackId,
      day: dayDef.day,
      title: dayDef.title,
      grantedItems,
      spotlightItem,
      state: st,
    });
  } catch (err) {
    return NextResponse.json({ error: err.message || 'Login bonus claim failed' }, { status: 500 });
  }
}
