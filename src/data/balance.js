// Centralized tunable balance constants for Temple of Ra

export const INSIGHT_TIERS = [
  { tier: 0, label: 'Base',      minLvl: 1,  gold: 0,    dust: 0,    hpMult: 1.00, atkMult: 1.00, bonusDesc: '' },
  { tier: 1, label: 'Insight I', minLvl: 20, gold: 450,  dust: 240,  hpMult: 1.18, atkMult: 1.18, bonusDesc: '+18% Base HP & ATK, +1 Starting Moxie' },
  { tier: 2, label: 'Insight II',minLvl: 40, gold: 1100, dust: 580,  hpMult: 1.38, atkMult: 1.38, bonusDesc: '+38% Base HP & ATK, +10% Crit Rate' },
  { tier: 3, label: 'Insight III',minLvl: 60, gold: 2200, dust: 1150, hpMult: 1.65, atkMult: 1.65, bonusDesc: '+65% Base HP & ATK, +25% Ultimate DMG' },
];

// 5-Tier Stepped Giza Pyramid (1 Duplicate Cartouche per tier, manually fed)
export const PYRAMID_TIERS = [
  { tier: 1, roman: 'I',   name: 'Foundation of Kemet',  effect: '+12% Max HP & ATK',                        short: '+12% HP/ATK' },
  { tier: 2, roman: 'II',  name: 'Hall of Offerings',    effect: '+1 Starting Moxie in Battle',              short: '+1 Start Moxie' },
  { tier: 3, roman: 'III', name: 'Chamber of the Sun',   effect: '+12% Crit Rate',                           short: '+12% Crit' },
  { tier: 4, roman: 'IV',  name: 'Royal Sarcophagus',    effect: '+18% Skill & Passive Power (ATK & HP)',    short: '+18% HP/ATK' },
  { tier: 5, roman: 'V',   name: 'Golden Capstone',      effect: '+35% Ultimate DMG & Benben Radiance Aura', short: '+35% Ult DMG' },
];

export const GEAR_LEVEL = {
  maxLvl: 40,
  costGold: (lvl) => 45 + (lvl - 1) * 22,
  costDust: (lvl) => 20 + (lvl - 1) * 12,
  statMult: (lvl) => 1 + (lvl - 1) * 0.045, // +175% at Lv.40
};

export const DEITY_LEVEL = {
  maxLvl: 60,
  dustCost: (lvl) => 35 + (lvl - 1) * 20,
  lvlCapForInsight: (insight) => [20, 40, 60, 60][Math.min(3, insight || 0)],
};

export const COMBAT_BALANCE = {
  weakDmgMult: 1.30,
  armorBreakMult: 1.25,
  weakenMult: 0.75,
  staggerDmgMult: 1.35,      // Bonus damage while enemy is Weakness Broken
  enemyBreakMax: (isBoss) => isBoss ? 5 : 3,
  breakPerWeakHit: 1,
  breakPerUltWeakHit: 2,
  bossBurnPct: 0.035,
  normalBurnPct: 0.07,
  hardModeHpMult: 1.65,
  hardModeAtkMult: 1.45,
  hardModeRewardMult: 1.6,
  hitStopMs: 60,
  shufflePerRound: 1,
};

export const ELEMENT_RESONANCE = [
  {
    id: 'res_sun',
    name: 'Solar Concord',
    desc: '2+ Sun allies: +12% Squad ATK',
    check: (elements) => elements.filter(e => e === 'sun').length >= 2,
    apply: (mods) => { mods.atkMult *= 1.12; },
  },
  {
    id: 'res_duat',
    name: 'Duat Pact',
    desc: '2+ Duat allies: +15% Ultimate DMG',
    check: (elements) => elements.filter(e => e === 'duat').length >= 2,
    apply: (mods) => { mods.ultMult += 0.15; },
  },
  {
    id: 'res_nile',
    name: 'Nile Sanctuary',
    desc: '2+ Nile allies: +15% Squad Max HP',
    check: (elements) => elements.filter(e => e === 'nile').length >= 2,
    apply: (mods) => { mods.hpMult *= 1.15; },
  },
  {
    id: 'res_flame',
    name: 'Sirocco Fury',
    desc: '2+ Flame allies: +12% Crit Rate',
    check: (elements) => elements.filter(e => e === 'flame').length >= 2,
    apply: (mods) => { mods.critAdd += 0.12; },
  },
  {
    id: 'res_trinity',
    name: 'Harmonic Pantheon',
    desc: '3+ Unique Elements: +10% Crit Rate & +8% ATK',
    check: (elements) => new Set(elements).size >= 3,
    apply: (mods) => { mods.critAdd += 0.10; mods.atkMult *= 1.08; },
  },
];

export const GACHA_BALANCE = {
  epicPity: 10,
  softPityStart: 65,
  softPityStep: 6,
  hardPity: 80,
  baseTopRate: 1.5,
  beginnerSelectorPulls: 10,
  featuredPool: ['ra', 'anubis', 'horus'],
};

export const TRIAL_FLOORS = [
  { floor: 1,  title: 'Hall of Weighing',       mod: 'Standard Trial — Enemies gain +10% HP',       hpM: 1.10, atkM: 1.00, gold: 240,  dust: 120, ankh: 1, scarab: 15, enemies: [{ type: 'scarab', name: 'Gilded Scarab', el: 'duat', hp: 460, atk: 78 }, { type: 'jackal', name: 'Tomb Jackal', el: 'flame', hp: 420, atk: 88 }] },
  { floor: 2,  title: 'Corridor of Embers',     mod: 'Searing Sands — Foes deal +15% ATK',          hpM: 1.15, atkM: 1.15, gold: 280,  dust: 150, ankh: 1, scarab: 15, enemies: [{ type: 'jackal', name: 'Ember Jackal', el: 'flame', hp: 520, atk: 96 }, { type: 'scarab', name: 'Nile Scarab', el: 'nile', hp: 580, atk: 84 }, { type: 'jackal', name: 'Ember Jackal', el: 'flame', hp: 520, atk: 96 }] },
  { floor: 3,  title: 'Obelisk of Silence',     mod: 'Stone Ward — Foes start with 20% Shield',     hpM: 1.20, atkM: 1.15, startShield: 0.20, gold: 340, dust: 180, ankh: 1, scarab: 20, enemies: [{ type: 'colossus', name: 'Obelisk Warden', el: 'sun', hp: 1180, atk: 118 }, { type: 'scarab', name: 'Sun Scarab', el: 'duat', hp: 560, atk: 92 }] },
  { floor: 4,  title: 'Duat Crossing',          mod: 'Underworld Chill — +25% Foe HP',              hpM: 1.25, atkM: 1.20, gold: 400,  dust: 210, ankh: 1, scarab: 20, enemies: [{ type: 'jackal', name: 'Duat Hound', el: 'duat', hp: 680, atk: 122 }, { type: 'colossus', name: 'Crypt Golem', el: 'nile', hp: 1320, atk: 125 }] },
  { floor: 5,  title: 'Gate of Ma\'at',         mod: 'Boss Floor — Colossus Phase 2 Shield',        hpM: 1.30, atkM: 1.25, isBoss: true, gold: 650, dust: 340, ankh: 2, scarab: 35, enemies: [{ type: 'colossus', name: 'Colossus of Ma\'at', el: 'duat', hp: 2100, atk: 148, isBoss: true }, { type: 'jackal', name: 'Scale Fang', el: 'flame', hp: 740, atk: 118 }] },
  { floor: 6,  title: 'Vault of Mirrors',       mod: 'Refracted Light — Foes start with 25% Shield',hpM: 1.35, atkM: 1.30, startShield: 0.25, gold: 480, dust: 260, ankh: 1, scarab: 25, enemies: [{ type: 'scarab', name: 'Mirror Scarab', el: 'sun', hp: 820, atk: 132 }, { type: 'jackal', name: 'Mirage Hound', el: 'duat', hp: 800, atk: 142 }, { type: 'scarab', name: 'Mirror Scarab', el: 'nile', hp: 820, atk: 132 }] },
  { floor: 7,  title: 'Crimson Sanctuary',      mod: 'Blood Moon — Foes deal +30% ATK',             hpM: 1.40, atkM: 1.35, gold: 560,  dust: 300, ankh: 1, scarab: 30, enemies: [{ type: 'colossus', name: 'Crimson Sentinel', el: 'flame', hp: 1750, atk: 158 }, { type: 'colossus', name: 'Obsidian Sentinel', el: 'duat', hp: 1750, atk: 158 }] },
  { floor: 8,  title: 'Nile Abyss',             mod: 'Tidal Undertow — +45% Foe HP',                hpM: 1.45, atkM: 1.40, gold: 640,  dust: 350, ankh: 2, scarab: 30, enemies: [{ type: 'jackal', name: 'Abyssal Jackal', el: 'nile', hp: 1050, atk: 162 }, { type: 'colossus', name: 'Drowned Warden', el: 'nile', hp: 2150, atk: 168 }, { type: 'jackal', name: 'Abyssal Jackal', el: 'duat', hp: 1050, atk: 162 }] },
  { floor: 9,  title: 'Antechamber of Chaos',   mod: 'Eclipse — High HP & Shielded Vanguard',       hpM: 1.55, atkM: 1.45, startShield: 0.25, gold: 760, dust: 420, ankh: 2, scarab: 40, enemies: [{ type: 'colossus', name: 'Chaos Colossus', el: 'duat', hp: 2450, atk: 176 }, { type: 'colossus', name: 'Solar Construct', el: 'sun', hp: 2450, atk: 176 }] },
  { floor: 10, title: 'Apex of the Eternal Sun',mod: 'Final Trial — Apophis Awakened (2 Waves)',    hpM: 1.65, atkM: 1.55, isBoss: true, gold: 1500, dust: 750, ankh: 5, scarab: 80,
    waves: [
      [{ type: 'colossus', name: 'Herald of Apophis', el: 'flame', hp: 1950, atk: 162 }, { type: 'jackal', name: 'Chaos Fang', el: 'duat', hp: 1150, atk: 155 }],
      [{ type: 'apophis', name: 'Apophis, Eternal Serpent', el: 'duat', hp: 4400, atk: 205, isBoss: true }, { type: 'scarab', name: 'Eclipse Scarab', el: 'sun', hp: 1250, atk: 152 }],
    ],
    enemies: [{ type: 'apophis', name: 'Apophis, Eternal Serpent', el: 'duat', hp: 4400, atk: 205, isBoss: true }, { type: 'scarab', name: 'Eclipse Scarab', el: 'sun', hp: 1250, atk: 152 }],
  },
];

// Escalate Constellation II (Sopdet) & III (Meskhetiu) so endgame power continues
// seamlessly from Constellation I (Sah Star 10 ~24k) instead of resetting to 2k.
function escalateConstellation(floors, { minTotalHp, maxTotalHp, startHpM, endHpM, startAtkM, endAtkM, rewMult }) {
  const n = Math.max(1, floors.length - 1);
  return floors.map((fl, idx) => {
    const t = idx / n;
    const hpM = Number((startHpM + (endHpM - startHpM) * t).toFixed(2));
    const atkM = Number((startAtkM + (endAtkM - startAtkM) * t).toFixed(2));
    const targetTotalHp = Math.round(minTotalHp + (maxTotalHp - minTotalHp) * t);
    const scaleList = (list) => {
      const curHp = list.reduce((s, e) => s + (e.hp || 500), 0) || 1;
      const factor = Math.max(1, targetTotalHp / curHp);
      return list.map((e) => ({
        ...e,
        hp: Math.round(e.hp * factor),
        atk: Math.round(e.atk * Math.pow(factor, 0.32)),
      }));
    };
    const waves = fl.waves ? fl.waves.map((w) => {
      const allHp = fl.waves.flat().reduce((s, e) => s + (e.hp || 500), 0) || 1;
      const factor = Math.max(1, targetTotalHp / allHp);
      return w.map((e) => ({
        ...e,
        hp: Math.round(e.hp * factor),
        atk: Math.round(e.atk * Math.pow(factor, 0.32)),
      }));
    }) : undefined;
    const enemies = waves ? waves[waves.length - 1] : scaleList(fl.enemies);
    return {
      ...fl,
      hpM,
      atkM,
      gold: Math.round(fl.gold * rewMult),
      dust: Math.round(fl.dust * rewMult),
      scarab: Math.round(fl.scarab * (1 + (rewMult - 1) * 0.5)),
      ...(waves ? { waves } : {}),
      enemies,
    };
  });
}

// 3 Playable Kemetic Constellations (30 total star-floors with continuous endgame escalation)
const SOPDET_RAW = [
    { floor: 1,  title: 'First Flood of Sirius',  mod: 'Elemental Mastery — Nile & Duat Vanguard',    hpM: 1.05, atkM: 1.0,  gold: 260, dust: 220, ankh: 1, scarab: 15, enemies: [{ type: 'scarab', name: 'Tidal Scarab', el: 'nile', hp: 520, atk: 68 }, { type: 'jackal', name: 'Mist Jackal', el: 'duat', hp: 490, atk: 72 }] },
    { floor: 2,  title: 'Lotus Colonnade',        mod: 'High Essence Yield — Swift Strikes',          hpM: 1.12, atkM: 1.06, gold: 300, dust: 280, ankh: 1, scarab: 18, enemies: [{ type: 'jackal', name: 'Delta Stalker', el: 'nile', hp: 640, atk: 84 }, { type: 'scarab', name: 'Dawn Beetle', el: 'sun', hp: 620, atk: 80 }] },
    { floor: 3,  title: 'Starlight Basin',        mod: 'Counter Elements Deal +30% Bonus DMG',        hpM: 1.18, atkM: 1.12, gold: 350, dust: 340, ankh: 1, scarab: 20, enemies: [{ type: 'colossus', name: 'Nile Obelisk', el: 'nile', hp: 1120, atk: 102 }, { type: 'jackal', name: 'Ash Fang', el: 'flame', hp: 680, atk: 96 }] },
    { floor: 4,  title: 'Twin Cataracts',         mod: '2 Waves — Sustained Elemental Pressure',      hpM: 1.24, atkM: 1.18, gold: 410, dust: 410, ankh: 1, scarab: 24,
      waves: [
        [{ type: 'scarab', name: 'Lapis Scarab', el: 'nile', hp: 740, atk: 100 }, { type: 'scarab', name: 'Shade Scarab', el: 'duat', hp: 740, atk: 100 }],
        [{ type: 'jackal', name: 'River Hound', el: 'nile', hp: 880, atk: 114 }, { type: 'jackal', name: 'Solar Hound', el: 'sun', hp: 880, atk: 114 }],
      ],
      enemies: [{ type: 'jackal', name: 'River Hound', el: 'nile', hp: 880, atk: 114 }, { type: 'jackal', name: 'Solar Hound', el: 'sun', hp: 880, atk: 114 }],
    },
    { floor: 5,  title: 'Sanctum of Sopdet',      mod: 'Prestige Boss — Ammit, Devourer of Hearts',   hpM: 1.32, atkM: 1.25, isBoss: true, startShield: 0.2, gold: 680, dust: 620, ankh: 3, scarab: 36, enemies: [{ type: 'ammit', name: 'Ammit, Devourer of Hearts', el: 'duat', hp: 2350, atk: 142, isBoss: true }, { type: 'leviathan', name: 'Nile Leviathan', el: 'nile', hp: 920, atk: 118 }] },
    { floor: 6,  title: 'Mirror of the Sky',      mod: 'Mixed Affinities — Break Enemies Early',      hpM: 1.38, atkM: 1.3,  gold: 520, dust: 540, ankh: 1, scarab: 28, enemies: [{ type: 'jackal', name: 'Twilight Fang', el: 'duat', hp: 1100, atk: 132 }, { type: 'scarab', name: 'Ember Carapace', el: 'flame', hp: 1160, atk: 128 }] },
    { floor: 7,  title: 'Canals of Eternity',     mod: '2 Waves — High Essence Bounty',               hpM: 1.44, atkM: 1.35, gold: 600, dust: 620, ankh: 2, scarab: 32,
      waves: [
        [{ type: 'colossus', name: 'Lotus Sentinel', el: 'nile', hp: 1580, atk: 138 }, { type: 'scarab', name: 'Obsidian Scarab', el: 'duat', hp: 980, atk: 128 }],
        [{ type: 'jackal', name: 'Searing Jackal', el: 'flame', hp: 1260, atk: 146 }, { type: 'jackal', name: 'Moonlit Jackal', el: 'duat', hp: 1260, atk: 146 }],
      ],
      enemies: [{ type: 'jackal', name: 'Searing Jackal', el: 'flame', hp: 1260, atk: 146 }, { type: 'jackal', name: 'Moonlit Jackal', el: 'duat', hp: 1260, atk: 146 }],
    },
    { floor: 8,  title: 'Inundation Zenith',      mod: 'Shielded Enemies (20% Max HP)',             hpM: 1.5,  atkM: 1.4,  startShield: 0.2, gold: 680, dust: 720, ankh: 2, scarab: 36, enemies: [{ type: 'colossus', name: 'Gilded Warden', el: 'sun', hp: 2050, atk: 156 }, { type: 'colossus', name: 'Tide Warden', el: 'nile', hp: 2050, atk: 156 }] },
    { floor: 9,  title: 'Veil of the Morning Star',mod: 'Heavy Duat Storm — High Essence Drop',       hpM: 1.58, atkM: 1.48, gold: 800, dust: 860, ankh: 2, scarab: 42, enemies: [{ type: 'colossus', name: 'Astral Colossus', el: 'duat', hp: 2550, atk: 174 }, { type: 'jackal', name: 'Flame Herald', el: 'flame', hp: 1450, atk: 168 }] },
    { floor: 10, title: 'Crown of Sirius',        mod: 'Final Star — Apophis of the Abyss (2 Waves)',hpM: 1.7,  atkM: 1.58, isBoss: true, gold: 1650, dust: 1200, ankh: 5, scarab: 85,
      waves: [
        [{ type: 'colossus', name: 'Tidal Herald', el: 'nile', hp: 2100, atk: 168 }, { type: 'jackal', name: 'Abyss Fang', el: 'duat', hp: 1280, atk: 162 }],
        [{ type: 'apophis', name: 'Apophis, Abyss Serpent', el: 'nile', hp: 4800, atk: 215, isBoss: true }, { type: 'scarab', name: 'Sirius Scarab', el: 'sun', hp: 1400, atk: 160 }],
      ],
      enemies: [{ type: 'apophis', name: 'Apophis, Abyss Serpent', el: 'nile', hp: 4800, atk: 215, isBoss: true }, { type: 'scarab', name: 'Sirius Scarab', el: 'sun', hp: 1400, atk: 160 }],
    },
];

const MESKHETIU_RAW = [
    { floor: 1,  title: 'Iron Gate of the North', mod: 'Boss Gauntlet — Reinforced Vanguard',         hpM: 1.25, atkM: 1.18, startShield: 0.15, gold: 420, dust: 240, ankh: 1, scarab: 22, enemies: [{ type: 'colossus', name: 'Iron Colossus', el: 'flame', hp: 1550, atk: 118 }, { type: 'jackal', name: 'Cinder Fang', el: 'flame', hp: 780, atk: 108 }] },
    { floor: 2,  title: 'Forge of Sekhmet',       mod: 'Burning Sands — Heavy Flame Strikes',         hpM: 1.32, atkM: 1.24, gold: 480, dust: 280, ankh: 1, scarab: 24, enemies: [{ type: 'jackal', name: 'Sekhmet Hound', el: 'flame', hp: 960, atk: 124 }, { type: 'jackal', name: 'Solar Hound', el: 'sun', hp: 960, atk: 124 }] },
    { floor: 3,  title: 'Obsidian Altar',         mod: 'Dual Titans — High Gold Bounty',              hpM: 1.38, atkM: 1.3,  gold: 560, dust: 320, ankh: 2, scarab: 28, enemies: [{ type: 'colossus', name: 'Obsidian Titan', el: 'duat', hp: 1850, atk: 138 }, { type: 'colossus', name: 'Sun Titan', el: 'sun', hp: 1750, atk: 134 }] },
    { floor: 4,  title: 'Trial of the Eclipse',   mod: '2 Waves — Unyielding Endurance',              hpM: 1.45, atkM: 1.36, gold: 640, dust: 380, ankh: 2, scarab: 32,
      waves: [
        [{ type: 'colossus', name: 'Flame Sentinel', el: 'flame', hp: 1650, atk: 138 }, { type: 'scarab', name: 'Ash Beetle', el: 'duat', hp: 1050, atk: 128 }],
        [{ type: 'jackal', name: 'Eclipse Fang', el: 'duat', hp: 1280, atk: 150 }, { type: 'jackal', name: 'Ember Fang', el: 'flame', hp: 1280, atk: 150 }],
      ],
      enemies: [{ type: 'jackal', name: 'Eclipse Fang', el: 'duat', hp: 1280, atk: 150 }, { type: 'jackal', name: 'Ember Fang', el: 'flame', hp: 1280, atk: 150 }],
    },
    { floor: 5,  title: 'Throne of the Red Storm',mod: 'Prestige Boss — Set, Lord of the Red Storm',  hpM: 1.55, atkM: 1.45, isBoss: true, startShield: 0.25, gold: 980, dust: 580, ankh: 3, scarab: 48, enemies: [{ type: 'set', name: 'Set, Lord of the Red Storm', el: 'flame', hp: 3150, atk: 178, isBoss: true }, { type: 'sphinx', name: 'Obsidian Sphinx', el: 'sun', hp: 1180, atk: 144 }] },
    { floor: 6,  title: 'Blood Moon Hall',        mod: 'Relentless Assault — Break Fast',             hpM: 1.62, atkM: 1.5,  gold: 780, dust: 460, ankh: 2, scarab: 38, enemies: [{ type: 'jackal', name: 'Blood Fang', el: 'flame', hp: 1420, atk: 168 }, { type: 'colossus', name: 'Dusk Sentinel', el: 'duat', hp: 2350, atk: 172 }] },
    { floor: 7,  title: 'Pillars of Fire',        mod: '2 Waves — Double Boss Vanguard',              hpM: 1.7,  atkM: 1.56, gold: 920, dust: 540, ankh: 2, scarab: 44,
      waves: [
        [{ type: 'colossus', name: 'Pyre Colossus', el: 'flame', hp: 2250, atk: 172 }, { type: 'colossus', name: 'Nile Colossus', el: 'nile', hp: 2250, atk: 172 }],
        [{ type: 'jackal', name: 'Chaos Fang', el: 'duat', hp: 1550, atk: 182 }, { type: 'jackal', name: 'Blaze Fang', el: 'flame', hp: 1550, atk: 182 }],
      ],
      enemies: [{ type: 'jackal', name: 'Chaos Fang', el: 'duat', hp: 1550, atk: 182 }, { type: 'jackal', name: 'Blaze Fang', el: 'flame', hp: 1550, atk: 182 }],
    },
    { floor: 8,  title: 'Chamber of Ash',         mod: 'Eclipse Shields (30% Max HP)',                hpM: 1.78, atkM: 1.64, startShield: 0.3, gold: 1080, dust: 640, ankh: 3, scarab: 50, enemies: [{ type: 'colossus', name: 'Ash Titan', el: 'flame', hp: 2850, atk: 192 }, { type: 'colossus', name: 'Void Titan', el: 'duat', hp: 2850, atk: 192 }] },
    { floor: 9,  title: 'Sanctum of Wrath',       mod: 'Near-Apex Gauntlet',                          hpM: 1.88, atkM: 1.72, startShield: 0.25, gold: 1250, dust: 760, ankh: 3, scarab: 58, enemies: [{ type: 'apophis', name: 'Spawn of Apophis', el: 'flame', hp: 3800, atk: 208 }, { type: 'jackal', name: 'Dusk Hound', el: 'duat', hp: 1750, atk: 194 }] },
    { floor: 10, title: 'Sovereign Eclipse',      mod: 'Ultimate Boss — Apophis Incarnate (2 Waves)', hpM: 2.0,  atkM: 1.85, isBoss: true, startShield: 0.2, gold: 2400, dust: 1400, ankh: 6, scarab: 100,
      waves: [
        [{ type: 'colossus', name: 'Eclipse Avatar', el: 'sun', hp: 2800, atk: 195 }, { type: 'colossus', name: 'Chaos Avatar', el: 'duat', hp: 2800, atk: 195 }],
        [{ type: 'apophis', name: 'Apophis, Eclipse Sovereign', el: 'flame', hp: 5800, atk: 242, isBoss: true }, { type: 'scarab', name: 'Cinder Scarab', el: 'duat', hp: 1650, atk: 185 }],
      ],
      enemies: [{ type: 'apophis', name: 'Apophis, Eclipse Sovereign', el: 'flame', hp: 5800, atk: 242, isBoss: true }, { type: 'scarab', name: 'Cinder Scarab', el: 'duat', hp: 1650, atk: 185 }],
    },
];

export const CONSTELLATION_FLOORS = {
  sah: TRIAL_FLOORS,
  sopdet: escalateConstellation(SOPDET_RAW, {
    minTotalHp: 9400,
    maxTotalHp: 14800,
    startHpM: 1.72,
    endHpM: 2.15,
    startAtkM: 1.58,
    endAtkM: 1.92,
    rewMult: 1.55,
  }),
  meskhetiu: escalateConstellation(MESKHETIU_RAW, {
    minTotalHp: 15600,
    maxTotalHp: 23500,
    startHpM: 2.22,
    endHpM: 2.75,
    startAtkM: 1.96,
    endAtkM: 2.40,
    rewMult: 2.25,
  }),
};
