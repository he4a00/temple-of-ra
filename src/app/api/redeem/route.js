import { NextResponse } from 'next/server';
import { auth } from '@clerk/nextjs/server';
import { getSql } from '../../../lib/db';
import { REDEEM_CODES, normalizeCode } from '../../../data/redeemCodes';

export async function POST(req) {
  try {
    if (!process.env.CLERK_SECRET_KEY) {
      return NextResponse.json({ error: 'Server auth not configured' }, { status: 503 });
    }
    const { userId } = await auth();
    if (!userId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const body = await req.json();
    const code = normalizeCode(body?.code);
    if (!code) {
      return NextResponse.json({ error: 'Please enter a Royal Code.' }, { status: 400 });
    }

    const sql = getSql();
    const codeRows = await sql`
      SELECT code, title, rewards_json, active, expires_at
      FROM redeem_codes
      WHERE code = ${code}
      LIMIT 1
    `;
    const dbCode = codeRows[0];
    const fallbackCode = REDEEM_CODES[code];
    const entry = dbCode
      ? { code: dbCode.code, title: dbCode.title, rewards: dbCode.rewards_json, active: dbCode.active, expiresAt: dbCode.expires_at }
      : (fallbackCode ? { ...fallbackCode, active: true, expiresAt: null } : null);

    if (!entry || !entry.active) {
      return NextResponse.json({ error: 'Invalid or inactive Royal Code.' }, { status: 404 });
    }
    if (entry.expiresAt && new Date(entry.expiresAt).getTime() < Date.now()) {
      return NextResponse.json({ error: 'This Royal Code has expired.' }, { status: 400 });
    }

    const claimed = await sql`
      SELECT 1 FROM redeem_claims
      WHERE user_id = ${userId} AND code = ${entry.code}
      LIMIT 1
    `;
    if (claimed.length > 0) {
      return NextResponse.json({ error: 'You have already redeemed this code.' }, { status: 409 });
    }

    const saveRows = await sql`SELECT state_json FROM player_saves WHERE user_id = ${userId} LIMIT 1`;
    const st = saveRows[0]?.state_json || body?.fallbackState;
    if (!st || !st.deities) {
      return NextResponse.json({ error: 'No player save found.' }, { status: 400 });
    }

    if (!Array.isArray(st.redeemedCodes)) st.redeemedCodes = [];
    if (!st.redeemedCodes.includes(entry.code)) st.redeemedCodes.push(entry.code);

    const rewards = Array.isArray(entry.rewards) ? entry.rewards : [];
    for (const r of rewards) {
      if (r.kind === 'gold') st.gold = (st.gold || 0) + r.amount;
      else if (r.kind === 'dust') st.dust = (st.dust || 0) + r.amount;
      else if (r.kind === 'ankh') st.ankh = (st.ankh || 0) + r.amount;
      else if (r.kind === 'amber') st.solarAmber = (st.solarAmber || 0) + r.amount;
    }

    await sql`
      INSERT INTO redeem_claims (user_id, code)
      VALUES (${userId}, ${entry.code})
      ON CONFLICT (user_id, code) DO NOTHING
    `;
    await sql`
      INSERT INTO player_saves (user_id, state_json, updated_at)
      VALUES (${userId}, ${JSON.stringify(st)}::jsonb, NOW())
      ON CONFLICT (user_id) DO UPDATE SET state_json = EXCLUDED.state_json, updated_at = NOW()
    `;

    return NextResponse.json({
      ok: true,
      serverVerified: true,
      code: entry.code,
      title: entry.title,
      rewards,
      state: st,
    });
  } catch (err) {
    return NextResponse.json({ error: err.message || 'Redeem failed.' }, { status: 500 });
  }
}
