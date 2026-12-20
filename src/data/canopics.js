// =========================================================================
// TEMPLE OF RA — KA & CANOPIC RELIC EXPANSION
// 4 Sacred Canopic Jar Slots (Imsety, Hapi, Duamutef, Qebehsenuef),
// 4 Artifact Sets with 2pc/4pc bonuses, 8 Combat Stats & Starter Vault.
// =========================================================================

export const CANOPIC_SLOTS = [
  { id: 'imsety',       name: 'Imsety',       title: 'Vessel of Life',    pieceType: 'Sacred Crown',    mains: ['hpPct', 'hp'] },
  { id: 'hapi',         name: 'Hapi',         title: 'Vessel of Breath',  pieceType: 'Pectoral Amulet', mains: ['crit', 'critDmg', 'atkPct'] },
  { id: 'duamutef',     name: 'Duamutef',     title: 'Vessel of Wrath',   pieceType: 'War Bracer',      mains: ['atkPct', 'elemDmg', 'defPct'] },
  { id: 'qebehsenuef',  name: 'Qebehsenuef',  title: 'Vessel of Mastery', pieceType: 'Ritual Seal',     mains: ['breakEff', 'effPotency', 'crit'] },
];
export const CANOPIC_SLOT_MAP = Object.fromEntries(CANOPIC_SLOTS.map(s => [s.id, s]));

export function canopicPieceArtKey(setId, slotId) {
  return `canopic_${setId}_${slotId}`;
}

export const CANOPIC_SETS = [
  {
    id: 'giza', name: 'Sands of Giza', short: 'Giza', color: '#e5be6d', art: 'canopic_giza',
    bonus2: '+18% DEF & +12% Max HP',
    bonus4: 'Start battle with 20% Shield; while shielded, +20% ATK & DEF',
  },
  {
    id: 'horus', name: 'Wings of Horus', short: 'Horus', color: '#f5d073', art: 'canopic_horus',
    bonus2: '+12% Crit Rate',
    bonus4: '+35% Crit DMG; Crits grant +1 Moxie (once/round)',
  },
  {
    id: 'duat', name: 'Scales of the Duat', short: 'Duat', color: '#b692f6', art: 'canopic_duat',
    bonus2: '+25% Break Effect & +20% Effect Potency',
    bonus4: 'Weakness Break detonates for massive Elemental Burst & Curse (2T)',
  },
  {
    id: 'nile', name: 'Waters of the Nile', short: 'Nile', color: '#5eead4', art: 'canopic_nile',
    bonus2: '+20% Effect Potency & +12% Max HP',
    bonus4: 'Heal/Shield grants all allies +25% ATK & +20% Crit (2T)',
  },
];
export const CANOPIC_SET_MAP = Object.fromEntries(CANOPIC_SETS.map(s => [s.id, s]));

export const STAT_META = {
  hp:         { label: 'Max HP',         short: 'HP',        pct: false, desc: 'Total health before falling in battle. Also boosts shields and percentage heals.' },
  hpPct:      { label: 'HP %',           short: 'HP%',       pct: true,  desc: 'Multiplies base Max HP from level, Insight, and Pyramid tier.' },
  atk:        { label: 'Attack',         short: 'ATK',       pct: false, desc: 'Primary scaling stat for attacks, Ultimates, and most skill damage.' },
  atkPct:     { label: 'ATK %',          short: 'ATK%',      pct: true,  desc: 'Multiplies base Attack from level, Insight, and Pyramid tier.' },
  def:        { label: 'Defense',        short: 'DEF',       pct: false, desc: 'Reduces incoming enemy damage using diminishing armor mitigation.' },
  defPct:     { label: 'DEF %',          short: 'DEF%',      pct: true,  desc: 'Multiplies base Defense from level, Insight, and Pyramid tier.' },
  crit:       { label: 'Crit Rate',      short: 'CRIT',      pct: true,  desc: 'Chance for offensive hits to land as Critical Strikes (capped at 100%).' },
  critDmg:    { label: 'Crit DMG',       short: 'CDMG',      pct: true,  desc: 'Total damage multiplier applied when a hit lands as a Critical Strike.' },
  elemDmg:    { label: 'Elem DMG',       short: 'ELEM',      pct: true,  desc: 'Bonus multiplier on all elemental skills, Ultimates, and reactions.' },
  breakEff:   { label: 'Break Effect',   short: 'BRK%',      pct: true,  desc: 'Increases Weakness Break detonation damage and toughness break bonus.' },
  effPotency: { label: 'Effect Potency', short: 'POT%',      pct: true,  desc: 'Strengthens Burn, Curse, DoT ticks, shields, and Elemental Reactions.' },
};

export function fmtStatVal(key, val) {
  const m = STAT_META[key];
  if (!m) return String(val);
  return m.pct ? `+${Math.round(val * 100)}%` : `+${Math.round(val)}`;
}

// Base Lv.1 main stat values (scaled up cleanly to Lv.15)
const MAIN_BASE = {
  hp:         { rare: 120,  epic: 170,  legendary: 240 },
  hpPct:      { rare: 0.08, epic: 0.12, legendary: 0.16 },
  atkPct:     { rare: 0.08, epic: 0.12, legendary: 0.16 },
  defPct:     { rare: 0.10, epic: 0.14, legendary: 0.20 },
  crit:       { rare: 0.06, epic: 0.09, legendary: 0.13 },
  critDmg:    { rare: 0.14, epic: 0.20, legendary: 0.28 },
  elemDmg:    { rare: 0.08, epic: 0.12, legendary: 0.18 },
  breakEff:   { rare: 0.12, epic: 0.18, legendary: 0.25 },
  effPotency: { rare: 0.12, epic: 0.18, legendary: 0.25 },
};

const SUB_BASE = {
  hp:         [45, 85],
  hpPct:      [0.03, 0.06],
  atk:        [8, 16],
  atkPct:     [0.03, 0.06],
  def:        [10, 22],
  defPct:     [0.04, 0.08],
  crit:       [0.025, 0.05],
  critDmg:    [0.05, 0.10],
  elemDmg:    [0.03, 0.06],
  breakEff:   [0.04, 0.09],
  effPotency: [0.04, 0.09],
};

let uidSeq = 1;
function makeUid() {
  return `cn_${Date.now().toString(36)}_${(uidSeq++).toString(36)}_${Math.random().toString(36).slice(2, 5)}`;
}

export function calcCanopicStats(relic) {
  if (!relic) return { mainVal: 0, subs: [] };
  const lvl = Math.max(1, Math.min(15, relic.lvl || 1));
  const scale = 1 + (lvl - 1) * 0.12; // +168% at Lv.15!
  const mainVal = (relic.mainBase || 0.08) * scale;
  return {
    mainKey: relic.mainKey,
    mainVal,
    subs: (relic.subs || []).map(s => ({ key: s.key, val: s.val })),
  };
}

export function calcCanopicNextMainVal(relic) {
  if (!relic) return 0;
  const nextLvl = Math.min(15, (relic.lvl || 1) + 1);
  return (relic.mainBase || 0.08) * (1 + (nextLvl - 1) * 0.12);
}

export function calcCanopicEnhanceCost(curLvl) {
  const l = Math.max(1, Math.min(14, curLvl || 1));
  return { gold: 40 + (l - 1) * 18, dust: 15 + (l - 1) * 8 };
}

export function calcCanopicEnhanceMultiCost(curLvl, steps = 1) {
  let gold = 0, dust = 0, count = 0;
  for (let i = 0; i < steps; i++) {
    const l = (curLvl || 1) + i;
    if (l >= 15) break;
    const c = calcCanopicEnhanceCost(l);
    gold += c.gold;
    dust += c.dust;
    count++;
  }
  return { gold, dust, count };
}

export function calcCanopicSalvageValue(relic) {
  if (!relic) return { gold: 0, dust: 0 };
  const base = {
    rare:      { gold: 40,  dust: 12 },
    epic:      { gold: 80,  dust: 25 },
    legendary: { gold: 150, dust: 50 },
  }[relic.rarity] || { gold: 40, dust: 12 };
  const extra = Math.max(0, (relic.lvl || 1) - 1);
  return { gold: base.gold + extra * 10, dust: base.dust + extra * 4 };
}

export function rollNewCanopicSubstat(relic) {
  const used = new Set([relic.mainKey, ...(relic.subs || []).map(s => s.key)]);
  const pool = Object.keys(SUB_BASE).filter(k => !used.has(k));
  if (!pool.length) return null;
  const rMult = relic.rarity === 'legendary' ? 1.2 : relic.rarity === 'epic' ? 1.05 : 0.9;
  const key = pool[Math.floor(Math.random() * pool.length)];
  const [lo, hi] = SUB_BASE[key];
  const raw = (lo + Math.random() * (hi - lo)) * rMult;
  return { key, val: STAT_META[key].pct ? Math.round(raw * 1000) / 1000 : Math.round(raw) };
}

export function rollCanopicRelic(opts = {}) {
  const rollR = Math.random();
  const rarity = opts.rarity || (rollR < 0.55 ? 'rare' : rollR < 0.88 ? 'epic' : 'legendary');
  const setObj = CANOPIC_SETS.find(s => s.id === opts.setId) || CANOPIC_SETS[Math.floor(Math.random() * CANOPIC_SETS.length)];
  const slotObj = CANOPIC_SLOTS.find(s => s.id === opts.slot) || CANOPIC_SLOTS[Math.floor(Math.random() * CANOPIC_SLOTS.length)];
  const mainKey = opts.mainKey || slotObj.mains[Math.floor(Math.random() * slotObj.mains.length)];
  const mainBase = MAIN_BASE[mainKey][rarity];
  const subCount = rarity === 'legendary' ? 3 : 2;
  const rMult = rarity === 'legendary' ? 1.2 : rarity === 'epic' ? 1.05 : 0.9;

  const pool = Object.keys(SUB_BASE).filter(k => k !== mainKey);
  const subs = [];
  for (let i = 0; i < subCount && pool.length; i++) {
    const idx = Math.floor(Math.random() * pool.length);
    const key = pool.splice(idx, 1)[0];
    const [lo, hi] = SUB_BASE[key];
    const raw = (lo + Math.random() * (hi - lo)) * rMult;
    subs.push({ key, val: STAT_META[key].pct ? Math.round(raw * 1000) / 1000 : Math.round(raw) });
  }

  return {
    uid: makeUid(),
    setId: setObj.id,
    slot: slotObj.id,
    rarity,
    lvl: opts.lvl || 1,
    mainKey,
    mainBase,
    subs,
  };
}

/**
 * 6 Curated Starter Canopic Relics so every player can immediately
 * activate 2pc & 4pc Artifact Sets right out of the box!
 */
export function createStarterCanopics() {
  return [
    {
      uid: 'starter_horus_imsety', setId: 'horus', slot: 'imsety', rarity: 'epic', lvl: 3,
      mainKey: 'hpPct', mainBase: 0.12,
      subs: [{ key: 'crit', val: 0.04 }, { key: 'atkPct', val: 0.05 }],
    },
    {
      uid: 'starter_horus_hapi', setId: 'horus', slot: 'hapi', rarity: 'legendary', lvl: 4,
      mainKey: 'crit', mainBase: 0.13,
      subs: [{ key: 'critDmg', val: 0.09 }, { key: 'atk', val: 14 }, { key: 'elemDmg', val: 0.05 }],
    },
    {
      uid: 'starter_giza_duamutef', setId: 'giza', slot: 'duamutef', rarity: 'epic', lvl: 3,
      mainKey: 'defPct', mainBase: 0.14,
      subs: [{ key: 'hpPct', val: 0.05 }, { key: 'atk', val: 11 }],
    },
    {
      uid: 'starter_giza_imsety', setId: 'giza', slot: 'imsety', rarity: 'rare', lvl: 2,
      mainKey: 'hp', mainBase: 120,
      subs: [{ key: 'def', val: 18 }, { key: 'effPotency', val: 0.05 }],
    },
    {
      uid: 'starter_nile_qebehsenuef', setId: 'nile', slot: 'qebehsenuef', rarity: 'epic', lvl: 3,
      mainKey: 'effPotency', mainBase: 0.18,
      subs: [{ key: 'hpPct', val: 0.05 }, { key: 'breakEff', val: 0.07 }],
    },
    {
      uid: 'starter_duat_duamutef', setId: 'duat', slot: 'duamutef', rarity: 'legendary', lvl: 3,
      mainKey: 'elemDmg', mainBase: 0.18,
      subs: [{ key: 'breakEff', val: 0.09 }, { key: 'critDmg', val: 0.08 }, { key: 'effPotency', val: 0.06 }],
    },
  ];
}
