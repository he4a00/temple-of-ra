import { NextResponse } from 'next/server';
import crypto from 'crypto';
import { auth } from '@clerk/nextjs/server';
import { getSql } from '../../../lib/db';
import { BANNERS, DEITIES, DEITY_MAP, WEAPONS, SCROLLS, RARITY } from '../../../data/gameData';
import { GACHA_BALANCE } from '../../../data/balance';

const AMBER_PER_ANKH = 160;

function secureRand() {
  return crypto.randomBytes(4).readUInt32BE(0) / 0x100000000;
}

function securePick(arr) {
  return arr[Math.floor(secureRand() * arr.length)];
}

function grantDeityOnState(st, id) {
  if (!st.deities) st.deities = {};
  if (!st.deities[id]) {
    st.deities[id] = {
      lvl: 1, stars: 1, dups: 0, pyramidTier: 0, insight: 0,
      weapon: null, scroll: null,
      canopics: { imsety: null, hapi: null, duamutef: null, qebehsenuef: null },
    };
    return { isNew: true, up: false, overflowDust: 0 };
  }
  const rec = st.deities[id];
  const r = DEITY_MAP[id]?.rarity || 'common';
  const dupDust = r === 'mythic' ? 50 : r === 'legendary' ? 25 : r === 'epic' ? 10 : 4;
  if ((rec.pyramidTier || 0) >= 5) {
    st.scarabDust = (st.scarabDust || 0) + dupDust * 2;
    return { isNew: false, up: false, overflowDust: dupDust * 2 };
  }
  rec.dups = (rec.dups || 0) + 1;
  st.scarabDust = (st.scarabDust || 0) + dupDust;
  return { isNew: false, up: false, overflowDust: dupDust };
}

function grantWeaponOnState(st, id) {
  if (!st.weapons) st.weapons = {};
  if (!st.weapons[id]) {
    st.weapons[id] = { refine: 1, lvl: 1, dups: 0 };
    return { isNew: true, up: false, overflowDust: 0 };
  }
  const w = st.weapons[id];
  if ((w.refine || 1) < 5) {
    w.refine = (w.refine || 1) + 1;
    return { isNew: false, up: true, overflowDust: 0 };
  }
  st.scarabDust = (st.scarabDust || 0) + 15;
  return { isNew: false, up: false, overflowDust: 15 };
}

function grantScrollOnState(st, id) {
  if (!st.scrolls) st.scrolls = {};
  if (!st.scrolls[id]) {
    st.scrolls[id] = { lvl: 1, gearLvl: 1, dups: 0 };
    return { isNew: true, up: false, overflowDust: 0 };
  }
  const s = st.scrolls[id];
  if ((s.lvl || 1) < 5) {
    s.lvl = (s.lvl || 1) + 1;
    return { isNew: false, up: true, overflowDust: 0 };
  }
  st.scarabDust = (st.scarabDust || 0) + 12;
  return { isNew: false, up: false, overflowDust: 12 };
}

function rollSingleServer(st, banner) {
  if (!st.pity) st.pity = {};
  if (!st.pity[banner.id]) st.pity[banner.id] = { epic: 0, hard: 0, guaranteed: false };
  if (!st.stats) st.stats = { pulls: 0, merges: 0, wins: 0 };

  const pt = st.pity[banner.id];
  pt.epic = (pt.epic || 0) + 1;
  pt.hard = (pt.hard || 0) + 1;
  st.stats.pulls = (st.stats.pulls || 0) + 1;

  const softBonus = pt.hard >= GACHA_BALANCE.softPityStart
    ? (pt.hard - (GACHA_BALANCE.softPityStart - 1)) * GACHA_BALANCE.softPityStep
    : 0;
  const r = secureRand() * 100;

  if (banner.type === 'deity') {
    let rarity = 'common';
    let item = null;
    const isFeat = banner.id === 'featured';
    const topRate = (GACHA_BALANCE.baseTopRate || 1.5) + softBonus;

    if (pt.hard >= GACHA_BALANCE.hardPity || r < topRate) {
      if (isFeat) {
        const target = DEITY_MAP[st.featuredTarget] || DEITY_MAP.ra;
        if (pt.guaranteed || secureRand() < 0.5) {
          item = target;
          rarity = target.rarity;
          pt.guaranteed = false;
        } else {
          const others = DEITIES.filter((d) => d.rarity === 'legendary' && d.id !== target.id);
          item = securePick(others) || target;
          rarity = item.rarity;
          pt.guaranteed = true;
        }
      } else {
        rarity = banner.excludeMythic ? 'legendary' : (secureRand() < 0.18 ? 'mythic' : 'legendary');
      }
    } else if (pt.epic >= GACHA_BALANCE.epicPity || r < topRate + 20) {
      rarity = 'epic';
    } else if (r < topRate + 50) {
      rarity = 'rare';
    }

    if (RARITY[rarity].order >= 2) pt.epic = 0;
    if (RARITY[rarity].order >= 3) pt.hard = 0;
    if (!item) item = securePick(DEITIES.filter((d) => d.rarity === rarity));

    const grant = grantDeityOnState(st, item.id);
    return { kind: 'deity', item, rarity, ...grant };
  }

  const rawList = banner.type === 'weapon' ? WEAPONS : SCROLLS;
  const list = banner.featuredOnly
    ? rawList.filter((x) => x.featuredOnly || x.rarity !== 'mythic')
    : banner.excludeMythic
      ? rawList.filter((x) => !x.featuredOnly && x.rarity !== 'mythic')
      : rawList;
  let rarity = 'rare';
  const topRate = (GACHA_BALANCE.baseTopRate || 1.5) + softBonus;
  if (pt.hard >= GACHA_BALANCE.hardPity || r < topRate) {
    rarity = banner.excludeMythic ? 'legendary' : banner.featuredOnly ? 'mythic' : (secureRand() < 0.28 ? 'mythic' : 'legendary');
  } else if (pt.epic >= GACHA_BALANCE.epicPity || r < topRate + 28) {
    rarity = 'epic';
  }

  if (RARITY[rarity].order >= 2) pt.epic = 0;
  if (RARITY[rarity].order >= 3) pt.hard = 0;

  const item = securePick(list.filter((x) => x.rarity === rarity)) || list[0];
  if (item && RARITY[item.rarity]?.order >= 3) {
    rarity = item.rarity;
    pt.hard = 0;
    pt.epic = 0;
  }
  const grant = banner.type === 'weapon' ? grantWeaponOnState(st, item.id) : grantScrollOnState(st, item.id);
  return { kind: banner.type, item, rarity, ...grant };
}

export async function POST(req) {
  try {
    if (!process.env.CLERK_SECRET_KEY) {
      return NextResponse.json({ error: 'Server auth not configured' }, { status: 503 });
    }
    const { userId } = await auth();
    if (!userId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const body = await req.json();
    const bannerId = String(body?.bannerId || 'featured');
    const count = body?.count === 10 ? 10 : 1;
    const banner = BANNERS.find((b) => b.id === bannerId) || BANNERS[0];

    const sql = getSql();
    const rows = await sql`SELECT state_json FROM player_saves WHERE user_id = ${userId} LIMIT 1`;
    const st = rows[0]?.state_json || body?.fallbackState;
    if (!st || !st.deities) {
      return NextResponse.json({ error: 'No player save found' }, { status: 400 });
    }

    if (body?.featuredTarget && DEITY_MAP[body.featuredTarget]) {
      st.featuredTarget = body.featuredTarget;
    }

    const curAnkh = st.ankh || 0;
    const shortAnkh = Math.max(0, count - curAnkh);
    const amberCost = shortAnkh * AMBER_PER_ANKH;
    if (shortAnkh > 0) {
      if ((st.solarAmber || 0) < amberCost) {
        return NextResponse.json({ error: 'Insufficient Sacred Ankhs or Solar Amber' }, { status: 400 });
      }
      st.solarAmber -= amberCost;
      st.ankh = curAnkh + shortAnkh;
    }
    st.ankh -= count;

    const results = [];
    if (!Array.isArray(st.pullHistory)) st.pullHistory = [];
    for (let i = 0; i < count; i++) {
      const res = rollSingleServer(st, banner);
      results.push(res);
      st.pullHistory.unshift({
        t: Date.now(),
        banner: banner.name,
        name: res.item.name,
        rarity: res.rarity,
        kind: res.kind,
      });
    }
    st.pullHistory = st.pullHistory.slice(0, 50);

    await sql`
      INSERT INTO player_saves (user_id, state_json, updated_at)
      VALUES (${userId}, ${JSON.stringify(st)}::jsonb, NOW())
      ON CONFLICT (user_id) DO UPDATE SET state_json = EXCLUDED.state_json, updated_at = NOW()
    `;
    await sql`
      INSERT INTO gacha_rolls (user_id, banner_id, pull_count, results_json)
      VALUES (${userId}, ${banner.id}, ${count}, ${JSON.stringify(results.map((r) => ({ id: r.item.id, rarity: r.rarity, kind: r.kind, isNew: r.isNew })))}::jsonb)
    `;

    return NextResponse.json({ ok: true, serverVerified: true, results, state: st });
  } catch (err) {
    return NextResponse.json({ error: err.message || 'Summon failed' }, { status: 500 });
  }
}
