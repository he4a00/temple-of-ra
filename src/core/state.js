import { DEITY_MAP, WEAPON_MAP, SCROLL_MAP, STAR_REQ } from '../data/gameData.js';

export const SAVE_KEY = 'temple_of_ra_r1999_v1';

export function freshState() {
  return {
    gold: 720,
    ankh: 6,
    dust: 200,
    scarabDust: 15,
    favoriteDeity: 'medjay',
    deities: {
      medjay: { lvl: 1, stars: 1, dups: 0, weapon: null, scroll: null },
      lotus:  { lvl: 1, stars: 1, dups: 0, weapon: null, scroll: null },
    },
    squad: ['medjay', 'lotus'],
    weapons: {}, // id -> { refine: 1 }
    scrolls: {}, // id -> { lvl: 1 }
    pity: {
      featured:  { epic: 0, hard: 0, guaranteed: false },
      permanent: { epic: 0, hard: 0 },
      weapons:   { epic: 0, hard: 0 },
      scrolls:   { epic: 0, hard: 0 },
    },
    pullHistory: [], // { time, banner, name, rarity, kind }
    stageStars: {},  // '1-1': 3
    selectedStage: '1-1',
    claimedQuests: [],
    stats: { pulls: 0, merges: 0, wins: 0 },
    lastTributeAt: Date.now(),
    selectedBanner: 'featured',
    selectedDeity: 'medjay',
  };
}

export let state = freshState();

export function loadState() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      state = { ...freshState(), ...parsed };
      if (!state.deities || !Object.keys(state.deities).length) state.deities = freshState().deities;
      state.squad = (state.squad || []).filter(id => state.deities[id]).slice(0, 3);
      if (!state.squad.length) state.squad = [Object.keys(state.deities)[0]];
      if (!state.deities[state.favoriteDeity]) state.favoriteDeity = state.squad[0];
    }
  } catch {}
  return state;
}

export function saveState() {
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(state)); } catch {}
}

export function resetState() {
  localStorage.removeItem(SAVE_KEY);
  state = freshState();
  saveState();
  return state;
}

export function getTributePending() {
  const cleared = Object.keys(state.stageStars).length;
  const elapsedSec = Math.min(3600 * 8, Math.max(0, (Date.now() - (state.lastTributeAt || Date.now())) / 1000));
  const rateGold = 2.4 + cleared * 0.9; // per sec (generous for interactive session!)
  const rateDust = 0.9 + cleared * 0.4;
  return {
    gold: Math.floor(elapsedSec * rateGold),
    dust: Math.floor(elapsedSec * rateDust),
    minutes: Math.floor(elapsedSec / 60),
    seconds: Math.floor(elapsedSec % 60),
  };
}

export function claimTribute() {
  const pend = getTributePending();
  if (pend.gold <= 0 && pend.dust <= 0) return null;
  state.gold += pend.gold;
  state.dust += pend.dust;
  state.lastTributeAt = Date.now();
  saveState();
  return pend;
}

export function grantDeityCopy(id) {
  if (!state.deities[id]) {
    state.deities[id] = { lvl: 1, stars: 1, dups: 0, weapon: null, scroll: null };
    if (state.squad.length < 3) state.squad.push(id);
    return { isNew: true, up: false };
  }
  const o = state.deities[id];
  if (o.stars < 5) {
    o.dups++;
    if (o.dups >= STAR_REQ[o.stars]) {
      o.dups -= STAR_REQ[o.stars];
      o.stars++;
      return { isNew: false, up: true };
    }
    return { isNew: false, up: false };
  }
  state.scarabDust += 40;
  return { isNew: false, up: false };
}

export function grantWeaponCopy(id) {
  if (!state.weapons[id]) {
    state.weapons[id] = { refine: 1 };
    return { isNew: true, up: false };
  }
  if (state.weapons[id].refine < 5) {
    state.weapons[id].refine++;
    return { isNew: false, up: true };
  }
  state.scarabDust += 30;
  return { isNew: false, up: false };
}

export function grantScrollCopy(id) {
  if (!state.scrolls[id]) {
    state.scrolls[id] = { lvl: 1 };
    return { isNew: true, up: false };
  }
  if (state.scrolls[id].lvl < 5) {
    state.scrolls[id].lvl++;
    return { isNew: false, up: true };
  }
  state.scarabDust += 30;
  return { isNew: false, up: false };
}

export function calcDeityStats(id) {
  const d = DEITY_MAP[id];
  const o = state.deities[id] || { lvl: 1, stars: 1, weapon: null, scroll: null };
  const lvlM = 1 + (o.lvl - 1) * 0.14;
  const starM = 1 + (o.stars - 1) * 0.30;
  let hp = Math.round(d.baseHp * lvlM * starM);
  let atk = Math.round(d.baseAtk * lvlM * starM);
  let crit = d.id === 'bastet' ? 0.30 : 0.10;
  let ultMult = 1.0;
  let startMoxie = 1;
  let sigActive = false;

  if (o.weapon && state.weapons[o.weapon]) {
    const w = WEAPON_MAP[o.weapon];
    const ref = state.weapons[o.weapon].refine;
    const rM = 1 + (ref - 1) * 0.25;
    atk += Math.round(w.atk * rM);
    hp += Math.round(w.hp * rM);
    if (w.id === 'wpn_claws') crit += 0.15;
    if (w.id === 'wpn_scales') startMoxie += 1;
    if (w.id === 'wpn_scepter') ultMult += 0.30 * rM;
    if (w.sigFor === id) sigActive = true;
  }
  if (id === 'ra' && sigActive) startMoxie += 2;
  return { hp, atk, crit, ultMult, startMoxie, sigActive };
}
