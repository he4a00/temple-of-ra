import { NextResponse } from 'next/server';
import { getSql } from '../../../lib/db';

function getCurrentWeekKey(now = new Date()) {
  const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
  const dayNum = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil((((d - yearStart) / 86400000) + 1) / 7);
  return `${d.getUTCFullYear()}-W${String(weekNo).padStart(2, '0')}`;
}

export async function GET(req) {
  try {
    const { searchParams } = new URL(req.url);
    const weekKey = searchParams.get('week') || getCurrentWeekKey();
    const sql = getSql();
    const rows = await sql`
      SELECT user_id, display_name, avatar_deity, patron_path, difficulty, best_score, weekly_points, updated_at
      FROM duat_leaderboard
      WHERE week_key = ${weekKey}
      ORDER BY weekly_points DESC, best_score DESC
      LIMIT 25
    `;
    return NextResponse.json({ weekKey, entries: rows });
  } catch (err) {
    return NextResponse.json({ error: err.message || 'Failed to load leaderboard', entries: [] }, { status: 500 });
  }
}
