import { DEITY_MAP, WEAPON_MAP, SCROLL_MAP, STAR_REQ } from '../data/gameData.js';
import { INSIGHT_TIERS, PYRAMID_TIERS, GEAR_LEVEL, DEITY_LEVEL, ELEMENT_RESONANCE } from '../data/balance.js';
import { CANOPIC_SET_MAP, CANOPIC_SLOTS, STAT_META, calcCanopicStats, calcCanopicEnhanceCost, calcCanopicSalvageValue, rollNewCanopicSubstat, rollCanopicRelic, createStarterCanopics } from '../data/canopics.js';

export const SAVE_KEY = 'temple_of_ra_r1999_v1';

export function freshState() {
  return {
    gold: 720,
    solarAmber: 640,
    ankh: 6,
    dust: 200,
    scarabDust: 15,
    stamina: 180,
    lastStaminaAt: Date.now(),
    crypts: {
      activeTab: 'trials',
      selectedCrypt: 'sun_king',
      selectedTier: 1,
      attune: { sun_king: 'horus', abyss: 'duat' },
      sweepUnlocked: { sun_king: 0, abyss: 0 },
      pendingLoot: null,
    },
    favoriteDeity: 'medjay',
    deities: {
      medjay: { lvl: 1, stars: 1, dups: 0, pyramidTier: 0, insight: 0, weapon: null, scroll: null, canopics: { imsety: null, hapi: null, duamutef: null, qebehsenuef: null } },
      lotus:  { lvl: 1, stars: 1, dups: 0, pyramidTier: 0, insight: 0, weapon: null, scroll: null, canopics: { imsety: null, hapi: null, duamutef: null, qebehsenuef: null } },
    },
    squad: ['medjay', 'lotus'], // Up to 4: slots 0-2 active, slot 3 Reserve/Assist
    weapons: {}, // id -> { refine: 1, lvl: 1 }
    scrolls: {}, // id -> { lvl: 1, gearLvl: 1 }
    canopics: createStarterCanopics(),
    pity: {
      featured:  { epic: 0, hard: 0, guaranteed: false },
      featured_weapons: { epic: 0, hard: 0, guaranteed: false },
      permanent: { epic: 0, hard: 0 },
      weapons:   { epic: 0, hard: 0 },
      scrolls:   { epic: 0, hard: 0 },
    },
    featuredTarget: 'ra', // 'ra' | 'anubis' | 'horus'
    beginnerSelectorClaimed: false,
    pullHistory: [],
    stageStars: {},      // Normal mode '1-1': 3
    stageStarsHard: {},  // Hard mode '1-1': 3
    campaignMode: 'normal', // 'normal' | 'hard'
    selectedStage: '1-1',
    trialFloor: 0,       // Highest cleared Sah constellation floor (0..10)
    trialProgress: { sah: 0, sopdet: 0, meskhetiu: 0 },
    selectedConstellation: 'sah',
    selectedTrialFloor: 1,
    labyrinth: { activeRun: null, essence: 0, unlockedDiff: 1, runsCleared: 0, bestScore: 0, skillTree: [], weekly: { weekKey: '', points: 0, claimed: [] } },
    claimedQuests: [],
    claimedMilestones: [],
    seenStories: [],
    unlockedLore: ['kemet', 'maat'],
    claimedStoryActs: [],
    seenCoachmarks: [],
    stats: { pulls: 0, merges: 0, wins: 0 },
    lastTributeAt: Date.now(),
    selectedBanner: 'featured',
    selectedDeity: 'medjay',
    audioOn: true,
    musicVol: 0.7,
    sfxVol: 0.8,
    battleSpeed: 1,      // 1 | 2 | 3
    cutscenesOn: true,
  };
}

export let state = freshState();

export function loadState() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (raw) {
      const base = freshState();
      const parsed = JSON.parse(raw);
      state = {
        ...base,
        ...parsed,
        pity: {
          featured: { ...base.pity.featured, ...(parsed.pity?.featured || {}) },
          featured_weapons: { ...base.pity.featured_weapons, ...(parsed.pity?.featured_weapons || {}) },
          permanent: { ...base.pity.permanent, ...(parsed.pity?.permanent || {}) },
          weapons: { ...base.pity.weapons, ...(parsed.pity?.weapons || {}) },
          scrolls: { ...base.pity.scrolls, ...(parsed.pity?.scrolls || {}) },
        },
        stats: { ...base.stats, ...(parsed.stats || {}) },
        deities: (parsed.deities && Object.keys(parsed.deities).length) ? parsed.deities : base.deities,
        weapons: parsed.weapons || {},
        scrolls: parsed.scrolls || {},
        canopics: Array.isArray(parsed.canopics) && parsed.canopics.length ? parsed.canopics : createStarterCanopics(),
        stageStars: parsed.stageStars || {},
        stageStarsHard: parsed.stageStarsHard || {},
        pullHistory: Array.isArray(parsed.pullHistory) ? parsed.pullHistory.slice(0, 50) : [],
        claimedQuests: Array.isArray(parsed.claimedQuests) ? parsed.claimedQuests : [],
        claimedMilestones: Array.isArray(parsed.claimedMilestones) ? parsed.claimedMilestones : [],
        seenStories: Array.isArray(parsed.seenStories) ? parsed.seenStories : [],
        unlockedLore: Array.isArray(parsed.unlockedLore) && parsed.unlockedLore.length ? parsed.unlockedLore : ['kemet', 'maat'],
        claimedStoryActs: Array.isArray(parsed.claimedStoryActs) ? parsed.claimedStoryActs : [],
        seenCoachmarks: Array.isArray(parsed.seenCoachmarks) ? parsed.seenCoachmarks : [],
      };
      // Normalize deity insight, pyramidTier, canopics & gear levels for older saves
      Object.values(state.deities).forEach(d => {
        if (typeof d.insight !== 'number') d.insight = 0;
        if (typeof d.pyramidTier !== 'number') {
          d.pyramidTier = Math.min(5, Math.max(0, (d.stars || 1) - 1));
        }
        d.stars = Math.min(5, Math.max(1, d.pyramidTier + 1));
        if (!d.canopics || typeof d.canopics !== 'object') {
          d.canopics = { imsety: null, hapi: null, duamutef: null, qebehsenuef: null };
        }
      });
      Object.values(state.weapons).forEach(w => {
        if (typeof w.lvl !== 'number') w.lvl = 1;
        if (typeof w.dups !== 'number') w.dups = 0;
      });
      Object.values(state.scrolls).forEach(s => {
        if (typeof s.gearLvl !== 'number') s.gearLvl = 1;
        if (typeof s.dups !== 'number') s.dups = 0;
      });
      if (typeof state.solarAmber !== 'number') state.solarAmber = 640;
      if (typeof state.stamina !== 'number') state.stamina = 180;
      if (typeof state.lastStaminaAt !== 'number') state.lastStaminaAt = Date.now();
      if (!state.crypts || typeof state.crypts !== 'object') {
        state.crypts = {
          activeTab: 'trials',
          selectedCrypt: 'sun_king',
          selectedTier: 1,
          attune: { sun_king: 'horus', abyss: 'duat' },
          sweepUnlocked: { sun_king: 0, abyss: 0 },
          pendingLoot: null,
        };
      }
      if (!state.trialProgress || typeof state.trialProgress !== 'object') {
        state.trialProgress = { sah: parsed.trialFloor || 0, sopdet: 0, meskhetiu: 0 };
      } else {
        state.trialProgress = {
          sah: state.trialProgress.sah || parsed.trialFloor || 0,
          sopdet: state.trialProgress.sopdet || 0,
          meskhetiu: state.trialProgress.meskhetiu || 0,
        };
      }
      if (!['sah', 'sopdet', 'meskhetiu'].includes(state.selectedConstellation)) {
        state.selectedConstellation = 'sah';
      }
      if (!state.labyrinth || typeof state.labyrinth !== 'object') {
        state.labyrinth = { activeRun: null, essence: 0, unlockedDiff: 1, runsCleared: 0, bestScore: 0, skillTree: [], weekly: { weekKey: '', points: 0, claimed: [] } };
      } else {
        const w = state.labyrinth.weekly;
        state.labyrinth = {
          activeRun: state.labyrinth.activeRun || null,
          essence: state.labyrinth.essence || 0,
          unlockedDiff: Math.max(1, state.labyrinth.unlockedDiff || 1),
          runsCleared: state.labyrinth.runsCleared || 0,
          bestScore: state.labyrinth.bestScore || 0,
          skillTree: Array.isArray(state.labyrinth.skillTree) ? state.labyrinth.skillTree : [],
          weekly: {
            weekKey: typeof w?.weekKey === 'string' ? w.weekKey : '',
            points: typeof w?.points === 'number' ? w.points : 0,
            claimed: Array.isArray(w?.claimed) ? w.claimed : [],
          },
        };
      }
      state.squad = (state.squad || []).filter(id => state.deities[id]).slice(0, 4);
      if (!state.squad.length) state.squad = [Object.keys(state.deities)[0]];
      if (!state.deities[state.favoriteDeity]) state.favoriteDeity = state.squad[0];
      if (![1, 2, 3].includes(state.battleSpeed)) state.battleSpeed = 1;
      if (typeof state.audioOn !== 'boolean') state.audioOn = true;
      if (typeof state.musicVol !== 'number') state.musicVol = 0.7;
      if (typeof state.sfxVol !== 'number') state.sfxVol = 0.8;
      if (typeof state.cutscenesOn !== 'boolean') state.cutscenesOn = true;
      if (!['ra', 'isis', 'anubis', 'horus'].includes(state.featuredTarget)) state.featuredTarget = 'ra';
    }
  } catch {}
  return state;
}

const stateListeners = new Set();

export function onStateChange(fn) {
  stateListeners.add(fn);
  return () => stateListeners.delete(fn);
}

export function saveState() {
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(state)); } catch {}
  stateListeners.forEach((fn) => {
    try { fn(state); } catch {}
  });
}

export function resetState() {
  localStorage.removeItem(SAVE_KEY);
  state = freshState();
  saveState();
  return state;
}

export function exportSaveJson() {
  return JSON.stringify(state, null, 2);
}

export function importSaveJson(raw) {
  try {
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || !parsed.deities) return false;
    localStorage.setItem(SAVE_KEY, JSON.stringify(parsed));
    loadState();
    saveState();
    return true;
  } catch {
    return false;
  }
}

export function moveSquadSlot(fromIdx, toIdx) {
  if (fromIdx < 0 || toIdx < 0 || fromIdx >= state.squad.length || toIdx >= state.squad.length || fromIdx === toIdx) return false;
  const arr = [...state.squad];
  const [item] = arr.splice(fromIdx, 1);
  arr.splice(toIdx, 0, item);
  state.squad = arr;
  saveState();
  return true;
}

export function getActiveResonances(squadIds = state.squad) {
  const elements = squadIds.map(id => DEITY_MAP[id]?.element).filter(Boolean);
  return ELEMENT_RESONANCE.filter(r => r.check(elements));
}

export function getTributePending() {
  const cleared = Object.keys(state.stageStars).length + Object.keys(state.stageStarsHard).length + (state.trialFloor || 0);
  const elapsedSec = Math.min(3600 * 8, Math.max(0, (Date.now() - (state.lastTributeAt || Date.now())) / 1000));
  const rateGold = 2.4 + cleared * 0.9;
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
    state.deities[id] = { lvl: 1, stars: 1, dups: 0, pyramidTier: 0, insight: 0, weapon: null, scroll: null, canopics: { imsety: null, hapi: null, duamutef: null, qebehsenuef: null } };
    if (state.squad.length < 4) state.squad.push(id);
    return { isNew: true, up: false, overflowDust: 0 };
  }
  const o = state.deities[id];
  const curTier = o.pyramidTier || 0;
  // Store Duplicate Cartouche for manual feeding in the Giza Pyramid!
  if (curTier + (o.dups || 0) < 5) {
    o.dups = (o.dups || 0) + 1;
    return { isNew: false, up: true, overflowDust: 0 };
  }
  state.scarabDust += 40;
  return { isNew: false, up: false, overflowDust: 40 };
}

export function feedPyramidDupe(id) {
  const o = state.deities[id];
  if (!o) return null;
  const curTier = o.pyramidTier || 0;
  if (curTier >= 5 || (o.dups || 0) <= 0) return null;
  o.dups--;
  o.pyramidTier = curTier + 1;
  o.stars = Math.min(5, o.pyramidTier + 1);
  saveState();
  return { tier: o.pyramidTier, info: PYRAMID_TIERS[o.pyramidTier - 1] };
}

export function grantWeaponCopy(id) {
  if (!state.weapons[id]) {
    state.weapons[id] = { refine: 1, lvl: 1, dups: 0 };
    return { isNew: true, up: false, overflowDust: 0 };
  }
  const w = state.weapons[id];
  if (typeof w.dups !== 'number') w.dups = 0;
  // Store duplicate copy for manual Refinement (no auto-merge)
  if ((w.refine || 1) + w.dups < 5) {
    w.dups++;
    return { isNew: false, up: true, overflowDust: 0 };
  }
  state.scarabDust += 30;
  return { isNew: false, up: false, overflowDust: 30 };
}

export function refineWeaponDupe(id) {
  const w = state.weapons[id];
  if (!w) return null;
  if (typeof w.dups !== 'number') w.dups = 0;
  if ((w.refine || 1) >= 5 || w.dups <= 0) return null;
  w.dups--;
  w.refine = (w.refine || 1) + 1;
  saveState();
  return { refine: w.refine, dups: w.dups };
}

export function grantScrollCopy(id) {
  if (!state.scrolls[id]) {
    state.scrolls[id] = { lvl: 1, gearLvl: 1, dups: 0 };
    return { isNew: true, up: false, overflowDust: 0 };
  }
  const s = state.scrolls[id];
  if (typeof s.dups !== 'number') s.dups = 0;
  // Store duplicate copy for manual Upgrade (no auto-merge)
  if ((s.lvl || 1) + s.dups < 5) {
    s.dups++;
    return { isNew: false, up: true, overflowDust: 0 };
  }
  state.scarabDust += 30;
  return { isNew: false, up: false, overflowDust: 30 };
}

export function upgradeScrollDupe(id) {
  const s = state.scrolls[id];
  if (!s) return null;
  if (typeof s.dups !== 'number') s.dups = 0;
  if ((s.lvl || 1) >= 5 || s.dups <= 0) return null;
  s.dups--;
  s.lvl = (s.lvl || 1) + 1;
  saveState();
  return { lvl: s.lvl, dups: s.dups };
}

export function ascendInsight(id) {
  const o = state.deities[id];
  if (!o) return false;
  const nextTier = (o.insight || 0) + 1;
  if (nextTier > 3) return false;
  const cfg = INSIGHT_TIERS[nextTier];
  if (o.lvl < cfg.minLvl || state.gold < cfg.gold || state.dust < cfg.dust) return false;
  state.gold -= cfg.gold;
  state.dust -= cfg.dust;
  o.insight = nextTier;
  saveState();
  return true;
}

export function levelUpGear(kind, id) {
  const rec = kind === 'weapon' ? state.weapons[id] : state.scrolls[id];
  if (!rec) return false;
  const curLvl = kind === 'weapon' ? (rec.lvl || 1) : (rec.gearLvl || 1);
  if (curLvl >= GEAR_LEVEL.maxLvl) return false;
  const gCost = GEAR_LEVEL.costGold(curLvl);
  const dCost = GEAR_LEVEL.costDust(curLvl);
  if (state.gold < gCost || state.dust < dCost) return false;
  state.gold -= gCost;
  state.dust -= dCost;
  if (kind === 'weapon') rec.lvl = curLvl + 1;
  else rec.gearLvl = curLvl + 1;
  saveState();
  return true;
}

export function levelUpGearMulti(kind, id, steps = 1) {
  let gained = 0;
  for (let i = 0; i < Math.max(1, steps); i++) {
    if (!levelUpGear(kind, id)) break;
    gained++;
  }
  return gained;
}

export function previewGearEquip(deityId, kind, itemId) {
  const d = state.deities[deityId];
  if (!d) return null;
  const field = kind === 'weapon' ? 'weapon' : 'scroll';
  const beforeSt = calcDeityStats(deityId);
  const beforeSek = calcSekhem(deityId);
  const prev = d[field];
  d[field] = itemId;
  const afterSt = calcDeityStats(deityId);
  const afterSek = calcSekhem(deityId);
  d[field] = prev;
  const statKeys = ['hp', 'atk', 'def', 'crit', 'critDmg', 'elemDmg', 'breakEff', 'effPotency'];
  const statDeltas = {};
  statKeys.forEach(k => { statDeltas[k] = afterSt[k] - beforeSt[k]; });
  return {
    beforeSekhem: beforeSek,
    afterSekhem: afterSek,
    sekhemDelta: afterSek - beforeSek,
    beforeStats: beforeSt,
    afterStats: afterSt,
    statDeltas,
  };
}

export function unlockLoreTerms(ids) {
  if (!Array.isArray(ids) || !ids.length) return [];
  const added = [];
  ids.forEach(id => {
    if (id && !state.unlockedLore.includes(id)) {
      state.unlockedLore.push(id);
      added.push(id);
    }
  });
  if (added.length) saveState();
  return added;
}

export function forgeCanopic(preferredSetId = null) {
  const cost = preferredSetId ? 240 : 180;
  if (state.gold < cost) return null;
  state.gold -= cost;
  if (!Array.isArray(state.canopics)) state.canopics = [];
  const relic = rollCanopicRelic(preferredSetId ? { setId: preferredSetId } : {});
  state.canopics.unshift(relic);
  saveState();
  return relic;
}

export function grantCanopicDrop(rarity = null) {
  if (!Array.isArray(state.canopics)) state.canopics = [];
  const relic = rollCanopicRelic(rarity ? { rarity } : { rarity: Math.random() < 0.35 ? 'legendary' : 'epic' });
  state.canopics.unshift(relic);
  saveState();
  return relic;
}

export function equipCanopic(deityId, uid) {
  const d = state.deities[deityId];
  const relic = (state.canopics || []).find(c => c.uid === uid);
  if (!d || !relic) return false;
  if (!d.canopics) d.canopics = { imsety: null, hapi: null, duamutef: null, qebehsenuef: null };
  // Auto-unequip from any other deity currently holding this vessel
  Object.values(state.deities).forEach(rec => {
    if (rec.canopics && rec.canopics[relic.slot] === uid) rec.canopics[relic.slot] = null;
  });
  d.canopics[relic.slot] = uid;
  saveState();
  return true;
}

export function unequipCanopic(deityId, slot) {
  const d = state.deities[deityId];
  if (!d || !d.canopics) return false;
  d.canopics[slot] = null;
  saveState();
  return true;
}

export function toggleLockCanopic(uid) {
  const relic = (state.canopics || []).find(c => c.uid === uid);
  if (!relic) return false;
  relic.locked = !relic.locked;
  saveState();
  return relic.locked;
}

function isCanopicEquippedAnywhere(uid) {
  return Object.values(state.deities || {}).some(rec => rec.canopics && Object.values(rec.canopics).includes(uid));
}

export function salvageCanopic(uid) {
  const list = state.canopics || [];
  const idx = list.findIndex(c => c.uid === uid);
  if (idx < 0) return null;
  const relic = list[idx];
  if (relic.locked || isCanopicEquippedAnywhere(uid)) return null;
  const val = calcCanopicSalvageValue(relic);
  list.splice(idx, 1);
  state.gold += val.gold;
  state.dust += val.dust;
  saveState();
  return val;
}

export function salvageCanopicsBulk(slot, setFilter = 'all') {
  const list = state.canopics || [];
  let count = 0, gold = 0, dust = 0;
  state.canopics = list.filter(r => {
    if (r.slot !== slot) return true;
    if (setFilter !== 'all' && r.setId !== setFilter) return true;
    if (r.locked || isCanopicEquippedAnywhere(r.uid)) return true;
    const v = calcCanopicSalvageValue(r);
    count++;
    gold += v.gold;
    dust += v.dust;
    return false;
  });
  if (count > 0) {
    state.gold += gold;
    state.dust += dust;
    saveState();
  }
  return { count, gold, dust };
}

export function enhanceCanopic(uid, steps = 1) {
  const relic = (state.canopics || []).find(c => c.uid === uid);
  if (!relic) return null;
  let levelsGained = 0;
  const boostedSubs = [];
  const unlockedSubs = [];
  for (let i = 0; i < Math.max(1, steps); i++) {
    const curLvl = relic.lvl || 1;
    if (curLvl >= 15) break;
    const cost = calcCanopicEnhanceCost(curLvl);
    if (state.gold < cost.gold || state.dust < cost.dust) break;
    state.gold -= cost.gold;
    state.dust -= cost.dust;
    relic.lvl = curLvl + 1;
    levelsGained++;
    if (relic.lvl % 3 === 0) {
      if (!Array.isArray(relic.subs)) relic.subs = [];
      if (relic.subs.length < 4) {
        const added = rollNewCanopicSubstat(relic);
        if (added) {
          relic.subs.push(added);
          unlockedSubs.push(added.key);
          continue;
        }
      }
      if (relic.subs.length) {
        const sub = relic.subs[Math.floor(Math.random() * relic.subs.length)];
        const bump = STAT_META[sub.key]?.pct ? 0.02 : (sub.key === 'hp' ? 35 : 8);
        sub.val = STAT_META[sub.key]?.pct ? Math.round((sub.val + bump) * 1000) / 1000 : Math.round(sub.val + bump);
        sub.rolls = (sub.rolls || 0) + 1;
        boostedSubs.push(sub.key);
      }
    }
  }
  if (!levelsGained) return null;
  saveState();
  return { relic, levelsGained, boostedSub: boostedSubs[boostedSubs.length - 1] || null, boostedSubs, unlockedSubs };
}

export function previewCanopicEquip(deityId, uid) {
  const d = state.deities[deityId];
  const relic = (state.canopics || []).find(c => c.uid === uid);
  if (!d || !relic) return null;
  const beforeSt = calcDeityStats(deityId);
  const beforeSek = calcSekhem(deityId);
  const prevCan = d.canopics ? { ...d.canopics } : { imsety: null, hapi: null, duamutef: null, qebehsenuef: null };
  const nextCan = { ...prevCan, [relic.slot]: uid };
  const orig = d.canopics;
  d.canopics = nextCan;
  const afterSt = calcDeityStats(deityId);
  const afterSek = calcSekhem(deityId);
  d.canopics = orig;

  const statKeys = ['hp', 'atk', 'def', 'crit', 'critDmg', 'elemDmg', 'breakEff', 'effPotency'];
  const statDeltas = {};
  statKeys.forEach(k => { statDeltas[k] = afterSt[k] - beforeSt[k]; });

  const bSetMap = Object.fromEntries((beforeSt.activeSets || []).map(a => [a.id, a.count >= 4 ? 4 : 2]));
  const aSetMap = Object.fromEntries((afterSt.activeSets || []).map(a => [a.id, a.count >= 4 ? 4 : 2]));
  const gainedSets = [];
  const lostSets = [];
  Object.entries(aSetMap).forEach(([id, tier]) => {
    if (!bSetMap[id] || bSetMap[id] < tier) gainedSets.push({ id, tier, short: CANOPIC_SET_MAP[id]?.short || id, color: CANOPIC_SET_MAP[id]?.color });
  });
  Object.entries(bSetMap).forEach(([id, tier]) => {
    if (!aSetMap[id] || aSetMap[id] < tier) lostSets.push({ id, tier, short: CANOPIC_SET_MAP[id]?.short || id, color: CANOPIC_SET_MAP[id]?.color });
  });

  return {
    beforeSekhem: beforeSek,
    afterSekhem: afterSek,
    sekhemDelta: afterSek - beforeSek,
    beforeStats: beforeSt,
    afterStats: afterSt,
    statDeltas,
    gainedSets,
    lostSets,
  };
}

export function autoEquipCanopics(deityId) {
  const d = state.deities[deityId];
  if (!d) return { changed: false, beforeSekhem: 0, afterSekhem: 0 };
  if (!d.canopics) d.canopics = { imsety: null, hapi: null, duamutef: null, qebehsenuef: null };
  const beforeSekhem = calcSekhem(deityId);
  const beforeSnap = JSON.stringify(d.canopics);
  const all = state.canopics || [];

  // Two greedy passes so 2pc/4pc artifact set synergies lock cleanly
  for (let pass = 0; pass < 2; pass++) {
    CANOPIC_SLOTS.forEach(sl => {
      const candidates = all.filter(r => {
        if (r.slot !== sl.id) return false;
        const heldByOther = Object.entries(state.deities).some(([did, rec]) => did !== deityId && rec.canopics && rec.canopics[sl.id] === r.uid);
        return !heldByOther;
      });
      if (!candidates.length) return;
      let bestUid = d.canopics[sl.id];
      let bestScore = calcSekhem(deityId);
      const origUid = d.canopics[sl.id];
      candidates.forEach(r => {
        d.canopics[sl.id] = r.uid;
        const sc = calcSekhem(deityId);
        if (sc > bestScore) { bestScore = sc; bestUid = r.uid; }
      });
      d.canopics[sl.id] = bestUid !== undefined ? bestUid : origUid;
    });
  }

  const afterSekhem = calcSekhem(deityId);
  const changed = JSON.stringify(d.canopics) !== beforeSnap;
  if (changed) saveState();
  return { changed, beforeSekhem, afterSekhem };
}

export function calcDeityStats(id, guestSpec = null) {
  const d = DEITY_MAP[id];
  const o = guestSpec
    ? { lvl: guestSpec.lvl || 1, stars: guestSpec.stars || 1, pyramidTier: guestSpec.pyramidTier || 0, insight: guestSpec.insight || 0, weapon: null, scroll: null, canopics: null }
    : (state.deities[id] || { lvl: 1, stars: 1, pyramidTier: 0, insight: 0, weapon: null, scroll: null, canopics: null });
  const ins = INSIGHT_TIERS[Math.min(3, o.insight || 0)];
  const pTier = Math.min(5, o.pyramidTier || 0);
  const lvlM = 1 + (o.lvl - 1) * 0.14;
  const roleDefBase = { Vanguard: 140, Priest: 95, Mystic: 85, Striker: 80 }[d.role] || 90;

  let hp = Math.round(d.baseHp * lvlM * ins.hpMult);
  let atk = Math.round(d.baseAtk * lvlM * ins.atkMult);
  let def = Math.round(roleDefBase * lvlM * ins.hpMult);
  let crit = d.id === 'bastet' ? 0.30 : 0.10;
  let critDmg = d.id === 'horus' ? 1.85 : (d.id === 'bastet' ? 1.65 : 1.55);
  let elemDmg = 0.05 + (o.insight || 0) * 0.05;
  let breakEff = 0.10;
  let effPotency = 0.10;
  let ultMult = 1.0;
  let startMoxie = 1;
  let sigActive = false;

  // Apply 5-Tier Giza Pyramid Awakening effects
  if (pTier >= 1) { hp = Math.round(hp * 1.12); atk = Math.round(atk * 1.12); def = Math.round(def * 1.10); }
  if (pTier >= 2) startMoxie += 1;
  if (pTier >= 3) { crit += 0.12; critDmg += 0.12; }
  if (pTier >= 4) { hp = Math.round(hp * 1.18); atk = Math.round(atk * 1.18); elemDmg += 0.10; }
  if (pTier >= 5) ultMult += 0.35;

  if ((o.insight || 0) >= 1) startMoxie += 1;
  if ((o.insight || 0) >= 2) crit += 0.10;
  if ((o.insight || 0) >= 3) ultMult += 0.25;

  // Snapshot base attributes (level + Insight + Giza Pyramid) before gear/canopics/sets
  const baseSnap = { hp, atk, def, crit, critDmg, elemDmg, breakEff, effPotency };

  if (o.weapon && state.weapons[o.weapon]) {
    const w = WEAPON_MAP[o.weapon];
    const wRec = state.weapons[o.weapon];
    const rM = 1 + (wRec.refine - 1) * 0.25;
    const gM = GEAR_LEVEL.statMult(wRec.lvl || 1);
    atk += Math.round(w.atk * rM * gM);
    hp += Math.round(w.hp * rM * gM);
    if (w.id === 'wpn_claws') crit += 0.15;
    if (w.id === 'wpn_scales') startMoxie += 1;
    if (w.id === 'wpn_scepter') ultMult += 0.30 * rM;
    if (w.sigFor === id) sigActive = true;
  }
  if (o.scroll && state.scrolls[o.scroll]) {
    const sRec = state.scrolls[o.scroll];
    const gM = GEAR_LEVEL.statMult(sRec.gearLvl || 1);
    hp += Math.round(45 * gM);
    atk += Math.round(8 * gM);
  }
  if (id === 'ra' && sigActive) startMoxie += 2;

  // Apply Equipped Canopic Relics & 2pc/4pc Artifact Sets
  let flatHp = 0, hpPct = 0, flatAtk = 0, atkPct = 0, flatDef = 0, defPct = 0;
  const setCounts = {};
  const canMap = o.canopics || {};
  CANOPIC_SLOTS.forEach(sl => {
    const uid = canMap[sl.id];
    if (!uid) return;
    const relic = (state.canopics || []).find(c => c.uid === uid);
    if (!relic) return;
    setCounts[relic.setId] = (setCounts[relic.setId] || 0) + 1;
    const cs = calcCanopicStats(relic);
    const addStat = (k, v) => {
      if (k === 'hp') flatHp += v;
      else if (k === 'hpPct') hpPct += v;
      else if (k === 'atk') flatAtk += v;
      else if (k === 'atkPct') atkPct += v;
      else if (k === 'def') flatDef += v;
      else if (k === 'defPct') defPct += v;
      else if (k === 'crit') crit += v;
      else if (k === 'critDmg') critDmg += v;
      else if (k === 'elemDmg') elemDmg += v;
      else if (k === 'breakEff') breakEff += v;
      else if (k === 'effPotency') effPotency += v;
    };
    addStat(cs.mainKey, cs.mainVal);
    cs.subs.forEach(sb => addStat(sb.key, sb.val));
  });

  const activeSets = [];
  Object.entries(setCounts).forEach(([setId, count]) => {
    if (count < 2) return;
    const sObj = CANOPIC_SET_MAP[setId];
    if (!sObj) return;
    activeSets.push({ id: setId, name: sObj.name, short: sObj.short, color: sObj.color, count, bonus2: sObj.bonus2, bonus4: sObj.bonus4 });
    if (setId === 'giza') { defPct += 0.18; hpPct += 0.12; }
    if (setId === 'horus') { crit += 0.12; if (count >= 4) critDmg += 0.35; }
    if (setId === 'duat') { breakEff += 0.25; effPotency += 0.20; }
    if (setId === 'nile') { effPotency += 0.20; hpPct += 0.12; }
  });

  hp = Math.round(hp * (1 + hpPct) + flatHp);
  atk = Math.round(atk * (1 + atkPct) + flatAtk);
  def = Math.round(def * (1 + defPct) + flatDef);

  const gearSnap = {
    hp: hp - baseSnap.hp,
    atk: atk - baseSnap.atk,
    def: def - baseSnap.def,
    crit: Math.round((crit - baseSnap.crit) * 1000) / 1000,
    critDmg: Math.round((critDmg - baseSnap.critDmg) * 1000) / 1000,
    elemDmg: Math.round((elemDmg - baseSnap.elemDmg) * 1000) / 1000,
    breakEff: Math.round((breakEff - baseSnap.breakEff) * 1000) / 1000,
    effPotency: Math.round((effPotency - baseSnap.effPotency) * 1000) / 1000,
  };

  return {
    hp, atk, def, crit, critDmg, elemDmg, breakEff, effPotency, ultMult, startMoxie, sigActive,
    activeSets,
    breakdown: { base: baseSnap, gear: gearSnap },
    insight: o.insight || 0,
    pyramidTier: pTier,
    lvlCap: DEITY_LEVEL.lvlCapForInsight(o.insight || 0),
  };
}

// Authentic Ancient Egyptian Combat Power Rating: Sekhem
export function calcSekhem(id, guestSpec = null) {
  const st = calcDeityStats(id, guestSpec);
  const setScore = (st.activeSets || []).reduce((s, a) => s + (a.count >= 4 ? 520 : 220), 0);
  return Math.round(
    st.hp * 0.35 +
    st.atk * 2.4 +
    st.def * 1.15 +
    st.crit * 1800 +
    Math.max(0, st.critDmg - 1.0) * 620 +
    st.elemDmg * 1100 +
    st.breakEff * 700 +
    st.effPotency * 700 +
    st.ultMult * 350 +
    st.startMoxie * 120 +
    (st.sigActive ? 320 : 0) +
    (st.insight || 0) * 260 +
    (st.pyramidTier || 0) * 220 +
    setScore
  );
}

export function calcSquadSekhem(squadIds = state.squad) {
  return squadIds.reduce((sum, id, i) => {
    if (!id || (!state.deities[id] && !DEITY_MAP[id])) return sum;
    return sum + Math.round(calcSekhem(id) * (i === 3 ? 0.5 : 1));
  }, 0);
}

export function calcStageRecSekhem(enemies, mult = 1.0) {
  const list = Array.isArray(enemies) ? enemies : [];
  const totalHp = list.reduce((s, e) => s + (e.hp || 0), 0);
  const totalAtk = list.reduce((s, e) => s + (e.atk || 0), 0);
  return Math.round((totalHp * 0.72 + totalAtk * 12.5) * mult);
}
