// Canopic Crypts — Solar Stamina, Attunement Seal, Loot Roller & Quick-Sweep
import { state, loadState, saveState, SAVE_KEY } from './state.js';
import { rollCanopicRelic } from '../data/canopics.js';
import { STAMINA_CONFIG, CRYPT_MAP, getCryptTier, getCryptForSet, getTreasuryYield } from '../data/cryptData.js';

function ensureCryptState() {
  if (typeof state.stamina !== 'number') state.stamina = STAMINA_CONFIG.max;
  if (typeof state.lastStaminaAt !== 'number') state.lastStaminaAt = Date.now();
  if (!state.crypts || typeof state.crypts !== 'object') {
    state.crypts = {
      activeTab: 'trials', // 'trials' | 'crypts'
      selectedCrypt: 'sun_king',
      selectedTier: 1,
      attune: { sun_king: 'horus', abyss: 'duat' },
      sweepUnlocked: { sun_king: 0, abyss: 0, treasury: 0 },
      pendingLoot: null,
    };
  }
  return state.crypts;
}

export function syncStamina() {
  ensureCryptState();
  const now = Date.now();
  if (state.stamina >= STAMINA_CONFIG.max) {
    state.lastStaminaAt = now;
    return state.stamina;
  }
  const elapsedSec = Math.floor((now - state.lastStaminaAt) / 1000);
  const gained = Math.floor(elapsedSec / STAMINA_CONFIG.regenSeconds);
  if (gained > 0) {
    state.stamina = Math.min(STAMINA_CONFIG.max, state.stamina + gained);
    state.lastStaminaAt += gained * STAMINA_CONFIG.regenSeconds * 1000;
    if (state.stamina >= STAMINA_CONFIG.max) state.lastStaminaAt = now;
    saveState();
  }
  return state.stamina;
}

export function getStaminaNextTickSec() {
  ensureCryptState();
  if (state.stamina >= STAMINA_CONFIG.max) return 0;
  const elapsedSec = Math.floor((Date.now() - state.lastStaminaAt) / 1000);
  return Math.max(1, STAMINA_CONFIG.regenSeconds - (elapsedSec % STAMINA_CONFIG.regenSeconds));
}

export function refillStaminaWithAmber() {
  syncStamina();
  if ((state.solarAmber || 0) < STAMINA_CONFIG.refillAmberCost) {
    return { ok: false, msg: `Requires ${STAMINA_CONFIG.refillAmberCost} Solar Amber.` };
  }
  state.solarAmber -= STAMINA_CONFIG.refillAmberCost;
  state.stamina = Math.min(STAMINA_CONFIG.max + 60, state.stamina + STAMINA_CONFIG.refillAmount);
  saveState();
  return { ok: true, msg: `Restored +${STAMINA_CONFIG.refillAmount} Solar Stamina!` };
}

export function setCryptAttunement(cryptId, setId) {
  const cr = ensureCryptState();
  const spec = CRYPT_MAP[cryptId];
  if (!spec || !spec.sets.includes(setId)) return;
  cr.attune[cryptId] = setId;
  saveState();
}

export function selectCryptView(cryptId, tier = null, attuneSetId = null) {
  const cr = ensureCryptState();
  if (CRYPT_MAP[cryptId]) cr.selectedCrypt = cryptId;
  if (tier != null) cr.selectedTier = Math.max(1, Math.min(5, tier));
  if (attuneSetId && CRYPT_MAP[cr.selectedCrypt]?.sets.includes(attuneSetId)) {
    cr.attune[cr.selectedCrypt] = attuneSetId;
  }
  cr.activeTab = 'crypts';
  saveState();
}

export function focusCryptForSet(setId) {
  const crypt = getCryptForSet(setId);
  selectCryptView(crypt.id, null, setId);
}

function pickRarity(weights) {
  const r = Math.random();
  if (r < (weights.legendary || 0)) return 'legendary';
  if (r < (weights.legendary || 0) + (weights.epic || 0)) return 'epic';
  return 'rare';
}

function pickCryptSet(crypt, attunedSet) {
  const other = crypt.sets.find((s) => s !== attunedSet) || crypt.sets[0];
  if (attunedSet && crypt.sets.includes(attunedSet)) {
    return Math.random() < 0.65 ? attunedSet : other;
  }
  return crypt.sets[Math.random() < 0.5 ? 0 : 1];
}

export function rollCryptLoot(cryptId, tierNum, runs = 1) {
  const cr = ensureCryptState();
  const crypt = CRYPT_MAP[cryptId] || CRYPT_MAP.sun_king;
  const tier = getCryptTier(tierNum);
  const attuned = cr.attune?.[crypt.id] || crypt.sets[0];
  const relics = [];
  let gold = 0;
  let dust = 0;
  let amber = 0;

  if (!Array.isArray(state.canopics)) state.canopics = [];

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
        if (Math.random() <= slot.chance) {
          const rarity = pickRarity(slot.weights);
          const setId = pickCryptSet(crypt, attuned);
          const relic = rollCanopicRelic({ setId, rarity });
          state.canopics.unshift(relic);
          relics.push(relic);
        }
      });
    }
  }

  state.gold += gold;
  state.dust += dust;
  if (amber > 0) state.solarAmber = (state.solarAmber || 0) + amber;
  cr.pendingLoot = {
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
  };
  saveState();
  return cr.pendingLoot;
}

export function sweepCrypt(cryptId, tierNum, count = 1) {
  syncStamina();
  const cr = ensureCryptState();
  const unlocked = cr.sweepUnlocked?.[cryptId] || 0;
  if (unlocked < tierNum) {
    return { ok: false, msg: 'Clear this Tier with 0 deaths to unlock Quick-Sweep.' };
  }
  const cost = STAMINA_CONFIG.runCost * count;
  if (state.stamina < cost) {
    return { ok: false, msg: `Requires ${cost} Solar Stamina (you have ${state.stamina}).` };
  }
  state.stamina -= cost;
  if (state.stamina < STAMINA_CONFIG.max && state.stamina + cost >= STAMINA_CONFIG.max) {
    state.lastStaminaAt = Date.now();
  }
  const loot = rollCryptLoot(cryptId, tierNum, count);
  return { ok: true, loot };
}

export function completeCryptBattle({ won, anyDied, cryptId, tier }) {
  syncStamina();
  const cr = ensureCryptState();
  cr.activeTab = 'crypts';
  if (!won) {
    saveState();
    return { won: false };
  }
  const cost = STAMINA_CONFIG.runCost;
  state.stamina = Math.max(0, state.stamina - cost);
  if (!anyDied) {
    cr.sweepUnlocked[cryptId] = Math.max(cr.sweepUnlocked[cryptId] || 0, tier);
  }
  const loot = rollCryptLoot(cryptId, tier, 1);
  return { won: true, loot };
}

export function clearCryptPendingLoot() {
  const cr = ensureCryptState();
  cr.pendingLoot = null;
  saveState();
}

export async function sweepCryptAsync(cryptId, tierNum, count = 1) {
  if (typeof window !== 'undefined' && window.__raSignedIn) {
    try {
      const cr = ensureCryptState();
      const resp = await fetch('/api/crypt/claim', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          cryptId,
          tier: tierNum,
          runs: count,
          isSweep: true,
          attunedSet: cr.attune?.[cryptId],
          fallbackState: state,
        }),
      });
      const data = await resp.json();
      if (!resp.ok) return { ok: false, msg: data?.error || 'Quick-Sweep failed.' };
      if (data?.state) {
        localStorage.setItem(SAVE_KEY, JSON.stringify(data.state));
        loadState();
        saveState();
      }
      return { ok: true, loot: data.loot, serverVerified: true };
    } catch {
      return sweepCrypt(cryptId, tierNum, count);
    }
  }
  return sweepCrypt(cryptId, tierNum, count);
}

export async function completeCryptBattleAsync({ won, anyDied, cryptId, tier }) {
  if (!won) return completeCryptBattle({ won: false, anyDied, cryptId, tier });
  if (typeof window !== 'undefined' && window.__raSignedIn) {
    try {
      const cr = ensureCryptState();
      const resp = await fetch('/api/crypt/claim', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          cryptId,
          tier,
          runs: 1,
          isSweep: false,
          anyDied: !!anyDied,
          attunedSet: cr.attune?.[cryptId],
          fallbackState: state,
        }),
      });
      const data = await resp.json();
      if (resp.ok && data?.state) {
        localStorage.setItem(SAVE_KEY, JSON.stringify(data.state));
        loadState();
        saveState();
        return { won: true, loot: data.loot, serverVerified: true };
      }
    } catch {
      // Fallback to local roll if offline
    }
  }
  return completeCryptBattle({ won, anyDied, cryptId, tier });
}
