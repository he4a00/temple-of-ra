import { NextResponse } from 'next/server';
import crypto from 'crypto';
import { auth } from '@clerk/nextjs/server';
import { getSql } from '../../../../lib/db';
import { rollCanopicRelic } from '../../../../data/canopics';
import { STAMINA_CONFIG, CRYPT_MAP, getCryptTier, getTreasuryYield } from '../../../../data/cryptData';

function secureRand() {
  return crypto.randomBytes(4).readUInt32BE(0) / 0x100000000;
}

function pickRarity(weights) {
  const r = secureRand();
  if (r < (weights.legendary || 0)) return 'legendary';
  if (r < (weights.legendary || 0) + (weights.epic || 0)) return 'epic';
  return 'rare';
}

function pickCryptSet(crypt, attunedSet) {
  const other = crypt.sets.find((s) => s !== attunedSet) || crypt.sets[0];
  if (attunedSet && crypt.sets.includes(attunedSet)) {
    return secureRand() < 0.65 ? attunedSet : other;
  }
  return crypt.sets[secureRand() < 0.5 ? 0 : 1];
}

export async function POST(req) {
  try {
    if (!process.env.CLERK_SECRET_KEY) {
      return NextResponse.json({ error: 'Server auth not configured' }, { status: 503 });
    }
    const { userId } = await auth();
    if (!userId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const body = await req.json();
    const crypt = CRYPT_MAP[body?.cryptId] || CRYPT_MAP.sun_king;
    const tier = getCryptTier(Number(body?.tier || 1));
    const isSweep = !!body?.isSweep;
    const runs = isSweep ? Math.max(1, Math.min(3, Math.floor(Number(body?.runs || 1)))) : 1;
    const anyDied = !!body?.anyDied;

    const sql = getSql();
    const rows = await sql`SELECT state_json FROM player_saves WHERE user_id = ${userId} LIMIT 1`;
    const st = rows[0]?.state_json || body?.fallbackState;
    if (!st || !st.deities) {
      return NextResponse.json({ error: 'No player save found' }, { status: 400 });
    }

    if (typeof st.stamina !== 'number') st.stamina = STAMINA_CONFIG.max;
    if (typeof st.lastStaminaAt !== 'number') st.lastStaminaAt = Date.now();
    const now = Date.now();
    if (st.stamina < STAMINA_CONFIG.max) {
      const gained = Math.floor(Math.floor((now - st.lastStaminaAt) / 1000) / STAMINA_CONFIG.regenSeconds);
      if (gained > 0) {
        st.stamina = Math.min(STAMINA_CONFIG.max, st.stamina + gained);
        st.lastStaminaAt += gained * STAMINA_CONFIG.regenSeconds * 1000;
        if (st.stamina >= STAMINA_CONFIG.max) st.lastStaminaAt = now;
      }
    }

    if (!st.crypts || typeof st.crypts !== 'object') {
      st.crypts = { activeTab: 'crypts', selectedCrypt: crypt.id, selectedTier: tier.tier, attune: { sun_king: 'horus', abyss: 'duat' }, sweepUnlocked: { sun_king: 0, abyss: 0 }, pendingLoot: null };
    }
    if (isSweep && (st.crypts.sweepUnlocked?.[crypt.id] || 0) < tier.tier) {
      return NextResponse.json({ error: 'Clear this Tier with 0 deaths to unlock Quick-Sweep.' }, { status: 400 });
    }

    const cost = STAMINA_CONFIG.runCost * runs;
    if (st.stamina < cost) {
      return NextResponse.json({ error: `Requires ${cost} Solar Stamina.` }, { status: 400 });
    }
    st.stamina -= cost;
    if (st.stamina < STAMINA_CONFIG.max && st.stamina + cost >= STAMINA_CONFIG.max) {
      st.lastStaminaAt = now;
    }

    if (!isSweep && !anyDied) {
      st.crypts.sweepUnlocked[crypt.id] = Math.max(st.crypts.sweepUnlocked?.[crypt.id] || 0, tier.tier);
    }

    const attuned = body?.attunedSet && crypt.sets.includes(body.attunedSet)
      ? body.attunedSet
      : (st.crypts.attune?.[crypt.id] || crypt.sets[0]);
    if (!Array.isArray(st.canopics)) st.canopics = [];

    const relics = [];
    let gold = 0;
    let dust = 0;
    let amber = 0;
    if (crypt.isResourceVault) {
      const ty = getTreasuryYield(tier.tier);
      gold = ty.gold * runs;
      dust = ty.dust * runs;
      amber = ty.amber * runs;
    } else {
      for (let i = 0; i < runs; i++) {
        gold += tier.gold;
        dust += tier.dust;
        tier.rolls.forEach((slot) => {
          if (secureRand() <= slot.chance) {
            const rarity = pickRarity(slot.weights);
            const setId = pickCryptSet(crypt, attuned);
            const relic = rollCanopicRelic({ setId, rarity });
            st.canopics.unshift(relic);
            relics.push(relic);
          }
        });
      }
    }

    st.gold = (st.gold || 0) + gold;
    st.dust = (st.dust || 0) + dust;
    if (amber > 0) st.solarAmber = (st.solarAmber || 0) + amber;
    const loot = {
      cryptId: crypt.id,
      cryptName: crypt.name,
      isResourceVault: !!crypt.isResourceVault,
      tier: tier.tier,
      tierRoman: tier.roman,
      runs,
      gold,
      dust,
      amber,
      relicUids: relics.map((r) => r.uid),
      serverVerified: true,
    };
    st.crypts.pendingLoot = loot;
    st.crypts.activeTab = 'crypts';

    await sql`
      INSERT INTO player_saves (user_id, state_json, updated_at)
      VALUES (${userId}, ${JSON.stringify(st)}::jsonb, NOW())
      ON CONFLICT (user_id) DO UPDATE SET state_json = EXCLUDED.state_json, updated_at = NOW()
    `;
    await sql`
      INSERT INTO crypt_drops (user_id, crypt_id, tier, runs, is_sweep, relics_json)
      VALUES (${userId}, ${crypt.id}, ${tier.tier}, ${runs}, ${isSweep}, ${JSON.stringify(relics)}::jsonb)
    `;

    return NextResponse.json({ ok: true, serverVerified: true, loot, state: st });
  } catch (err) {
    return NextResponse.json({ error: err.message || 'Crypt claim failed' }, { status: 500 });
  }
}
