import { NextResponse } from 'next/server';
import { auth, currentUser } from '@clerk/nextjs/server';
import { getSql } from '../../../lib/db';

export async function GET() {
  try {
    if (!process.env.CLERK_SECRET_KEY) {
      return NextResponse.json({ authenticated: false, save: null }, { status: 200 });
    }
    const { userId } = await auth();
    if (!userId) {
      return NextResponse.json({ authenticated: false, save: null }, { status: 200 });
    }
    const sql = getSql();
    const rows = await sql`
      SELECT user_id, display_name, avatar_deity, state_json, squad_sekhem, updated_at
      FROM player_saves
      WHERE user_id = ${userId}
      LIMIT 1
    `;
    if (!rows.length) {
      return NextResponse.json({ authenticated: true, save: null }, { status: 200 });
    }
    return NextResponse.json({
      authenticated: true,
      save: rows[0].state_json,
      updatedAt: rows[0].updated_at,
    });
  } catch (err) {
    return NextResponse.json({ error: err.message || 'Failed to load save' }, { status: 500 });
  }
}

export async function POST(req) {
  try {
    if (!process.env.CLERK_SECRET_KEY) {
      return NextResponse.json({ error: 'Clerk auth not configured yet' }, { status: 503 });
    }
    const { userId } = await auth();
    if (!userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    const body = await req.json();
    if (!body || typeof body.state !== 'object' || !body.state?.deities) {
      return NextResponse.json({ error: 'Invalid save payload' }, { status: 400 });
    }
    const user = await currentUser();
    const displayName =
      user?.username ||
      [user?.firstName, user?.lastName].filter(Boolean).join(' ') ||
      user?.emailAddresses?.[0]?.emailAddress?.split('@')[0] ||
      'Keeper of Ra';
    const avatarDeity = String(body.state.favoriteDeity || 'medjay').slice(0, 32);
    const squadSekhem = Number.isFinite(body.squadSekhem) ? Math.max(0, Math.round(body.squadSekhem)) : 0;

    const sql = getSql();
    await sql`
      INSERT INTO player_saves (user_id, display_name, avatar_deity, state_json, squad_sekhem, updated_at)
      VALUES (${userId}, ${displayName}, ${avatarDeity}, ${JSON.stringify(body.state)}::jsonb, ${squadSekhem}, NOW())
      ON CONFLICT (user_id) DO UPDATE SET
        display_name = EXCLUDED.display_name,
        avatar_deity = EXCLUDED.avatar_deity,
        state_json = EXCLUDED.state_json,
        squad_sekhem = EXCLUDED.squad_sekhem,
        updated_at = NOW()
    `;

    // Also upsert Weekly Duat Labyrinth Leaderboard if player has weekly points
    const wk = body.state?.labyrinth?.weekly;
    if (wk?.weekKey && (wk.points || 0) > 0) {
      const bestScore = Math.max(0, Math.round(body.state.labyrinth.bestScore || 0));
      const weeklyPts = Math.max(0, Math.round(wk.points || 0));
      const diff = Math.max(1, Math.min(5, Math.round(body.state.labyrinth.unlockedDiff || 1)));
      const patron = String(body.state.labyrinth.activeRun?.patronPath || 'ra').slice(0, 24);
      await sql`
        INSERT INTO duat_leaderboard (week_key, user_id, display_name, avatar_deity, patron_path, difficulty, best_score, weekly_points, updated_at)
        VALUES (${wk.weekKey}, ${userId}, ${displayName}, ${avatarDeity}, ${patron}, ${diff}, ${bestScore}, ${weeklyPts}, NOW())
        ON CONFLICT (week_key, user_id) DO UPDATE SET
          display_name = EXCLUDED.display_name,
          avatar_deity = EXCLUDED.avatar_deity,
          patron_path = EXCLUDED.patron_path,
          difficulty = GREATEST(duat_leaderboard.difficulty, EXCLUDED.difficulty),
          best_score = GREATEST(duat_leaderboard.best_score, EXCLUDED.best_score),
          weekly_points = GREATEST(duat_leaderboard.weekly_points, EXCLUDED.weekly_points),
          updated_at = NOW()
      `;
    }

    return NextResponse.json({ ok: true, updatedAt: new Date().toISOString() });
  } catch (err) {
    return NextResponse.json({ error: err.message || 'Failed to save state' }, { status: 500 });
  }
}
