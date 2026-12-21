// The Duat Labyrinth — 12 Gates of Night (Phase 1 Data Layer)
// Roguelite Blessing, Patron Path, Curio, Event & Enemy Pool definitions

export const LABYRINTH_DIFFICULTIES = [
  {
    tier: 1,
    roman: 'I',
    name: 'Outer Duat',
    subtitle: 'Gates of Dusk',
    hpMult: 1.15,
    atkMult: 1.00,
    scoreMult: 1.0,
    obolsBonus: 0,
    essenceReward: 60,
    goldReward: 600,
    dustReward: 320,
    amberReward: 120,
    ankhReward: 1,
    canopicMinRarity: 'rare',
    recSekhem: 4000,
  },
  {
    tier: 2,
    roman: 'II',
    name: 'Hall of Shadows',
    subtitle: 'Weighing Trials',
    hpMult: 1.75,
    atkMult: 1.32,
    scoreMult: 1.35,
    obolsBonus: 30,
    essenceReward: 95,
    goldReward: 950,
    dustReward: 480,
    amberReward: 180,
    ankhReward: 2,
    canopicMinRarity: 'rare',
    recSekhem: 10500,
  },
  {
    tier: 3,
    roman: 'III',
    name: 'Cataract of Fire',
    subtitle: 'Scorched Crossing',
    hpMult: 2.55,
    atkMult: 1.68,
    scoreMult: 1.75,
    obolsBonus: 60,
    essenceReward: 140,
    goldReward: 1400,
    dustReward: 700,
    amberReward: 260,
    ankhReward: 2,
    canopicMinRarity: 'epic',
    recSekhem: 20000,
  },
  {
    tier: 4,
    roman: 'IV',
    name: 'Obsidian Abyss',
    subtitle: 'Eclipse Sanctum',
    hpMult: 3.60,
    atkMult: 2.10,
    scoreMult: 2.25,
    obolsBonus: 90,
    essenceReward: 200,
    goldReward: 2000,
    dustReward: 980,
    amberReward: 350,
    ankhReward: 3,
    canopicMinRarity: 'epic',
    recSekhem: 34000,
  },
  {
    tier: 5,
    roman: 'V',
    name: 'Throne of Chaos',
    subtitle: 'Apophis Ascendant',
    hpMult: 5.00,
    atkMult: 2.60,
    scoreMult: 3.0,
    obolsBonus: 120,
    essenceReward: 290,
    goldReward: 2900,
    dustReward: 1400,
    amberReward: 480,
    ankhReward: 4,
    canopicMinRarity: 'legendary',
    recSekhem: 52000,
  },
];

export const PATRON_PATHS = {
  ra: {
    id: 'ra',
    name: 'Path of Ra',
    epithet: 'Solar Radiance',
    color: '#f2c45a',
    glow: 'rgba(242, 196, 90, 0.35)',
    desc: 'Amplifies raw Sun damage, Critical strikes, and blinding AoE Zenith beams.',
    resonanceName: 'Solar Zenith',
    tiers: {
      3: 'Fires a blinding Sun beam dealing heavy AoE DMG (can Crit).',
      6: 'Ignores 30% DEF and refunds 35% Resonance charge on enemy defeat.',
      9: 'Solar Zenith casts a second beam at 65% power.',
    },
  },
  thoth: {
    id: 'thoth',
    name: 'Path of Thoth',
    epithet: 'Arcane Merge',
    color: '#72d4e8',
    glow: 'rgba(114, 212, 232, 0.35)',
    desc: 'Empowers Tarot card merges, Rank 3 incantations, AP economy, and Tuned Shuffles.',
    resonanceName: "Scribe's Decree",
    tiers: {
      3: 'Upgrades every card in hand by +1 Rank and blasts all foes per Rank 3 card.',
      6: 'Grants +1 AP for the current round.',
      9: 'All Rank 3 cards deal +45% bonus DMG this round.',
    },
  },
  anubis: {
    id: 'anubis',
    name: 'Path of Anubis',
    epithet: 'Moxie Eclipse',
    color: '#b48cff',
    glow: 'rgba(180, 140, 255, 0.35)',
    desc: 'Floods allies with Moxie, empowers Ultimates, and executes weakened foes.',
    resonanceName: 'Weighing of Hearts',
    tiers: {
      3: 'Grants +2 Moxie to all allies and executes enemies below 20% HP.',
      6: 'Next Ultimate cast by any ally deals +50% DMG.',
      9: 'Casting any Ultimate restores +25 Resonance charge.',
    },
  },
  sekhmet: {
    id: 'sekhmet',
    name: 'Path of Sekhmet',
    epithet: 'Wildfire Catalyst',
    color: '#f0704a',
    glow: 'rgba(240, 112, 74, 0.35)',
    desc: 'Turns elemental combos into devastating chain-reaction detonations.',
    resonanceName: 'Wildfire Cataclysm',
    tiers: {
      3: 'Applies elemental marks to all enemies and detonates an instant chain burst.',
      6: 'Reactions deal +60% DMG and inflict Armor Break (2T).',
      9: 'Detonations splash 40% bonus Flame DMG across all foes.',
    },
  },
  khnum: {
    id: 'khnum',
    name: 'Path of Khnum',
    epithet: 'Giza Bastion',
    color: '#6bd69c',
    glow: 'rgba(107, 214, 156, 0.35)',
    desc: 'Fortifies the squad with unbreakable Shields, regeneration, and counter-strikes.',
    resonanceName: 'Giza Bulwark',
    tiers: {
      3: 'Grants all allies a 45% Max HP Shield and cleanses debuffs.',
      6: 'Shielded allies reflect 150% ATK Sun DMG when struck.',
      9: 'Active Shields grant +28% bonus Squad ATK.',
    },
  },
};

export const PATRON_PATH_LIST = Object.values(PATRON_PATHS);

// 40 Blessings — 8 per Patron Path (4 Common ★, 3 Rare ★★, 1 Mythic ★★★)
export const LABYRINTH_BLESSINGS = [
  // ── PATH OF RA (8) ──
  {
    id: 'ra_c1', path: 'ra', rarity: 1, name: 'Dawnbrand',
    desc: '+16% Squad ATK.', upgradedDesc: '+26% Squad ATK.',
    effect: { atkPct: 0.16 }, upgradedEffect: { atkPct: 0.26 },
  },
  {
    id: 'ra_c2', path: 'ra', rarity: 1, name: 'Gilded Iris',
    desc: '+12% Crit Rate.', upgradedDesc: '+20% Crit Rate.',
    effect: { critAdd: 0.12 }, upgradedEffect: { critAdd: 0.20 },
  },
  {
    id: 'ra_c3', path: 'ra', rarity: 1, name: 'Sun-Baked Blade',
    desc: '+24% Crit DMG.', upgradedDesc: '+40% Crit DMG.',
    effect: { critDmgAdd: 0.24 }, upgradedEffect: { critDmgAdd: 0.40 },
  },
  {
    id: 'ra_c4', path: 'ra', rarity: 1, name: 'Noon Radiance',
    desc: '+14% Elemental DMG.', upgradedDesc: '+24% Elemental DMG.',
    effect: { elemDmgAdd: 0.14 }, upgradedEffect: { elemDmgAdd: 0.24 },
  },
  {
    id: 'ra_r1', path: 'ra', rarity: 2, name: 'Corona of Heliopolis',
    desc: '+22% Squad ATK & +10% Crit Rate.', upgradedDesc: '+34% Squad ATK & +16% Crit Rate.',
    effect: { atkPct: 0.22, critAdd: 0.10 }, upgradedEffect: { atkPct: 0.34, critAdd: 0.16 },
  },
  {
    id: 'ra_r2', path: 'ra', rarity: 2, name: 'Solar Refraction',
    desc: '+45% Crit DMG & +15% Resonance Charge rate.', upgradedDesc: '+70% Crit DMG & +28% Resonance Charge rate.',
    effect: { critDmgAdd: 0.45, resChargeMult: 0.15 }, upgradedEffect: { critDmgAdd: 0.70, resChargeMult: 0.28 },
  },
  {
    id: 'ra_r3', path: 'ra', rarity: 2, name: 'Blazing Obelisk',
    desc: '+26% Elemental DMG & +12% ATK.', upgradedDesc: '+42% Elemental DMG & +20% ATK.',
    effect: { elemDmgAdd: 0.26, atkPct: 0.12 }, upgradedEffect: { elemDmgAdd: 0.42, atkPct: 0.20 },
  },
  {
    id: 'ra_m1', path: 'ra', rarity: 3, name: 'Sovereign of the Zenith',
    desc: '+38% ATK, +20% Crit Rate & +55% Crit DMG.', upgradedDesc: '+58% ATK, +28% Crit Rate & +85% Crit DMG.',
    effect: { atkPct: 0.38, critAdd: 0.20, critDmgAdd: 0.55 }, upgradedEffect: { atkPct: 0.58, critAdd: 0.28, critDmgAdd: 0.85 },
  },

  // ── PATH OF THOTH (8) ──
  {
    id: 'thoth_c1', path: 'thoth', rarity: 1, name: 'Ink of Hermopolis',
    desc: 'Rank 2+ cards deal +22% DMG.', upgradedDesc: 'Rank 2+ cards deal +36% DMG.',
    effect: { mergeDmgPct: 0.22 }, upgradedEffect: { mergeDmgPct: 0.36 },
  },
  {
    id: 'thoth_c2', path: 'thoth', rarity: 1, name: 'Dual Papyrus',
    desc: '+1 extra Tuned Shuffle per round.', upgradedDesc: '+2 extra Tuned Shuffles per round.',
    effect: { bonusShuffle: 1 }, upgradedEffect: { bonusShuffle: 2 },
  },
  {
    id: 'thoth_c3', path: 'thoth', rarity: 1, name: 'Emerald Stylus',
    desc: 'Merging cards grants +18% faster Resonance charge.', upgradedDesc: 'Merging cards grants +32% faster Resonance charge.',
    effect: { resChargeMult: 0.18 }, upgradedEffect: { resChargeMult: 0.32 },
  },
  {
    id: 'thoth_c4', path: 'thoth', rarity: 1, name: 'Glyph Precision',
    desc: 'Rank 3 cards deal +30% bonus DMG.', upgradedDesc: 'Rank 3 cards deal +50% bonus DMG.',
    effect: { rank3DmgPct: 0.30 }, upgradedEffect: { rank3DmgPct: 0.50 },
  },
  {
    id: 'thoth_r1', path: 'thoth', rarity: 2, name: 'Scribe’s Cadence',
    desc: 'Merging two cards grants +1 Moxie to the caster.', upgradedDesc: 'Merging two cards grants +2 Moxie to the caster.',
    effect: { mergeMoxie: 1 }, upgradedEffect: { mergeMoxie: 2 },
  },
  {
    id: 'thoth_r2', path: 'thoth', rarity: 2, name: 'Lunar Lexicon',
    desc: '+34% Rank 2+ card DMG & +1 Shuffle per round.', upgradedDesc: '+54% Rank 2+ card DMG & +2 Shuffles per round.',
    effect: { mergeDmgPct: 0.34, bonusShuffle: 1 }, upgradedEffect: { mergeDmgPct: 0.54, bonusShuffle: 2 },
  },
  {
    id: 'thoth_r3', path: 'thoth', rarity: 2, name: 'Archive of Three',
    desc: 'Rank 3 cards deal +55% DMG & +12% ATK.', upgradedDesc: 'Rank 3 cards deal +85% DMG & +20% ATK.',
    effect: { rank3DmgPct: 0.55, atkPct: 0.12 }, upgradedEffect: { rank3DmgPct: 0.85, atkPct: 0.20 },
  },
  {
    id: 'thoth_m1', path: 'thoth', rarity: 3, name: 'Grand Library of Thoth',
    desc: '+1 Max AP every round & +30% Rank 2+ card DMG.', upgradedDesc: '+1 Max AP every round & +55% Rank 2+ card DMG & +15% ATK.',
    effect: { bonusAp: 1, mergeDmgPct: 0.30 }, upgradedEffect: { bonusAp: 1, mergeDmgPct: 0.55, atkPct: 0.15 },
  },

  // ── PATH OF ANUBIS (8) ──
  {
    id: 'anubis_c1', path: 'anubis', rarity: 1, name: 'Lantern of the West',
    desc: 'Allies begin combat with +1 Moxie.', upgradedDesc: 'Allies begin combat with +2 Moxie.',
    effect: { startMoxie: 1 }, upgradedEffect: { startMoxie: 2 },
  },
  {
    id: 'anubis_c2', path: 'anubis', rarity: 1, name: 'Funerary Edge',
    desc: 'Ultimates deal +26% bonus DMG.', upgradedDesc: 'Ultimates deal +42% bonus DMG.',
    effect: { ultDmgPct: 0.26 }, upgradedEffect: { ultDmgPct: 0.42 },
  },
  {
    id: 'anubis_c3', path: 'anubis', rarity: 1, name: 'Reaper’s Tithe',
    desc: 'Defeating an enemy grants +1 Moxie to the attacker.', upgradedDesc: 'Defeating an enemy grants +2 Moxie to the attacker.',
    effect: { killMoxie: 1 }, upgradedEffect: { killMoxie: 2 },
  },
  {
    id: 'anubis_c4', path: 'anubis', rarity: 1, name: 'Midnight Shroud',
    desc: '+14% ATK & +12% Resonance charge rate.', upgradedDesc: '+24% ATK & +22% Resonance charge rate.',
    effect: { atkPct: 0.14, resChargeMult: 0.12 }, upgradedEffect: { atkPct: 0.24, resChargeMult: 0.22 },
  },
  {
    id: 'anubis_r1', path: 'anubis', rarity: 2, name: 'Scales of Judgment',
    desc: 'Ultimates deal +42% DMG & +1 starting Moxie.', upgradedDesc: 'Ultimates deal +65% DMG & +2 starting Moxie.',
    effect: { ultDmgPct: 0.42, startMoxie: 1 }, upgradedEffect: { ultDmgPct: 0.65, startMoxie: 2 },
  },
  {
    id: 'anubis_r2', path: 'anubis', rarity: 2, name: 'Soul Harvest',
    desc: '+18% ATK, +20% Crit DMG & +1 kill Moxie.', upgradedDesc: '+30% ATK, +35% Crit DMG & +2 kill Moxie.',
    effect: { atkPct: 0.18, critDmgAdd: 0.20, killMoxie: 1 }, upgradedEffect: { atkPct: 0.30, critDmgAdd: 0.35, killMoxie: 2 },
  },
  {
    id: 'anubis_r3', path: 'anubis', rarity: 2, name: 'Eclipse Conduit',
    desc: '+35% Resonance charge rate & +22% Ultimate DMG.', upgradedDesc: '+55% Resonance charge rate & +38% Ultimate DMG.',
    effect: { resChargeMult: 0.35, ultDmgPct: 0.22 }, upgradedEffect: { resChargeMult: 0.55, ultDmgPct: 0.38 },
  },
  {
    id: 'anubis_m1', path: 'anubis', rarity: 3, name: 'Decree of the Jackal King',
    desc: 'Ultimates deal +75% DMG & allies start with +2 Moxie.', upgradedDesc: 'Ultimates deal +110% DMG & allies start with +3 Moxie.',
    effect: { ultDmgPct: 0.75, startMoxie: 2 }, upgradedEffect: { ultDmgPct: 1.10, startMoxie: 3 },
  },

  // ── PATH OF SEKHMET (8) ──
  {
    id: 'sekhmet_c1', path: 'sekhmet', rarity: 1, name: 'Spark of Sakhmet',
    desc: 'Elemental Reactions deal +30% bonus DMG.', upgradedDesc: 'Elemental Reactions deal +50% bonus DMG.',
    effect: { reactionDmgPct: 0.30 }, upgradedEffect: { reactionDmgPct: 0.50 },
  },
  {
    id: 'sekhmet_c2', path: 'sekhmet', rarity: 1, name: 'Crimson Breath',
    desc: '+15% Elemental DMG.', upgradedDesc: '+26% Elemental DMG.',
    effect: { elemDmgAdd: 0.15 }, upgradedEffect: { elemDmgAdd: 0.26 },
  },
  {
    id: 'sekhmet_c3', path: 'sekhmet', rarity: 1, name: 'Scorching Claws',
    desc: '+12% ATK & +12% Crit DMG.', upgradedDesc: '+20% ATK & +24% Crit DMG.',
    effect: { atkPct: 0.12, critDmgAdd: 0.12 }, upgradedEffect: { atkPct: 0.20, critDmgAdd: 0.24 },
  },
  {
    id: 'sekhmet_c4', path: 'sekhmet', rarity: 1, name: 'Alchemical Fume',
    desc: '+22% Elemental Reaction DMG & +10% Resonance charge.', upgradedDesc: '+38% Elemental Reaction DMG & +20% Resonance charge.',
    effect: { reactionDmgPct: 0.22, resChargeMult: 0.10 }, upgradedEffect: { reactionDmgPct: 0.38, resChargeMult: 0.20 },
  },
  {
    id: 'sekhmet_r1', path: 'sekhmet', rarity: 2, name: 'Lioness’s Fury',
    desc: '+48% Reaction DMG & +18% Elemental DMG.', upgradedDesc: '+75% Reaction DMG & +30% Elemental DMG.',
    effect: { reactionDmgPct: 0.48, elemDmgAdd: 0.18 }, upgradedEffect: { reactionDmgPct: 0.75, elemDmgAdd: 0.30 },
  },
  {
    id: 'sekhmet_r2', path: 'sekhmet', rarity: 2, name: 'Molten Mirage',
    desc: '+28% Elemental DMG & +14% Crit Rate.', upgradedDesc: '+45% Elemental DMG & +22% Crit Rate.',
    effect: { elemDmgAdd: 0.28, critAdd: 0.14 }, upgradedEffect: { elemDmgAdd: 0.45, critAdd: 0.22 },
  },
  {
    id: 'sekhmet_r3', path: 'sekhmet', rarity: 2, name: 'Wildfire Brand',
    desc: '+40% Reaction DMG & +20% ATK.', upgradedDesc: '+64% Reaction DMG & +32% ATK.',
    effect: { reactionDmgPct: 0.40, atkPct: 0.20 }, upgradedEffect: { reactionDmgPct: 0.64, atkPct: 0.32 },
  },
  {
    id: 'sekhmet_m1', path: 'sekhmet', rarity: 3, name: 'Eye of the War Goddess',
    desc: '+90% Reaction DMG, +35% Elemental DMG & +15% Crit Rate.', upgradedDesc: '+135% Reaction DMG, +52% Elemental DMG & +24% Crit Rate.',
    effect: { reactionDmgPct: 0.90, elemDmgAdd: 0.35, critAdd: 0.15 }, upgradedEffect: { reactionDmgPct: 1.35, elemDmgAdd: 0.52, critAdd: 0.24 },
  },

  // ── PATH OF KHNUM (8) ──
  {
    id: 'khnum_c1', path: 'khnum', rarity: 1, name: 'Clay of Elephantine',
    desc: '+22% Squad Max HP.', upgradedDesc: '+36% Squad Max HP.',
    effect: { hpPct: 0.22 }, upgradedEffect: { hpPct: 0.36 },
  },
  {
    id: 'khnum_c2', path: 'khnum', rarity: 1, name: 'Limestone Aegis',
    desc: 'Start every battle with a 18% Max HP Shield.', upgradedDesc: 'Start every battle with a 30% Max HP Shield.',
    effect: { startShieldPct: 0.18 }, upgradedEffect: { startShieldPct: 0.30 },
  },
  {
    id: 'khnum_c3', path: 'khnum', rarity: 1, name: 'Cataract Dew',
    desc: 'Allies heal 6% Max HP at the start of every round.', upgradedDesc: 'Allies heal 10% Max HP at the start of every round.',
    effect: { healTurnPct: 0.06 }, upgradedEffect: { healTurnPct: 0.10 },
  },
  {
    id: 'khnum_c4', path: 'khnum', rarity: 1, name: 'Granite Retort',
    desc: 'Shielded allies reflect 60% ATK Sun DMG when hit.', upgradedDesc: 'Shielded allies reflect 100% ATK Sun DMG when hit.',
    effect: { counterPct: 0.60 }, upgradedEffect: { counterPct: 1.00 },
  },
  {
    id: 'khnum_r1', path: 'khnum', rarity: 2, name: 'Potters’ Rampart',
    desc: 'Start battle with 28% Shield & +20% Shield strength.', upgradedDesc: 'Start battle with 42% Shield & +35% Shield strength.',
    effect: { startShieldPct: 0.28, shieldPowerPct: 0.20 }, upgradedEffect: { startShieldPct: 0.42, shieldPowerPct: 0.35 },
  },
  {
    id: 'khnum_r2', path: 'khnum', rarity: 2, name: 'Living Fortress',
    desc: '+34% Squad Max HP & heal 8% HP every round.', upgradedDesc: '+52% Squad Max HP & heal 13% HP every round.',
    effect: { hpPct: 0.34, healTurnPct: 0.08 }, upgradedEffect: { hpPct: 0.52, healTurnPct: 0.13 },
  },
  {
    id: 'khnum_r3', path: 'khnum', rarity: 2, name: 'Thorn Obelisk',
    desc: 'Reflect 110% ATK Sun DMG when shielded & +18% Max HP.', upgradedDesc: 'Reflect 170% ATK Sun DMG when shielded & +30% Max HP.',
    effect: { counterPct: 1.10, hpPct: 0.18 }, upgradedEffect: { counterPct: 1.70, hpPct: 0.30 },
  },
  {
    id: 'khnum_m1', path: 'khnum', rarity: 3, name: 'Unbroken Giza Citadel',
    desc: '+45% Max HP, 40% start Shield & 12% round heal.', upgradedDesc: '+70% Max HP, 60% start Shield & 18% round heal.',
    effect: { hpPct: 0.45, startShieldPct: 0.40, healTurnPct: 0.12 }, upgradedEffect: { hpPct: 0.70, startShieldPct: 0.60, healTurnPct: 0.18 },
  },
];

export const BLESSING_MAP = Object.fromEntries(LABYRINTH_BLESSINGS.map((b) => [b.id, b]));

// 12 Rule-Bending Egyptian Curios
export const LABYRINTH_CURIOS = [
  {
    id: 'eye_of_apophis', name: 'Eye of Apophis', rarity: 'mythic',
    desc: 'Ultimates strike a second time at 75% power.',
    drawback: 'Enemies deal +20% DMG.',
    effect: { doubleUlt: true, enemyAtkMult: 1.20 },
  },
  {
    id: 'broken_reed', name: "Scribe's Broken Reed", rarity: 'rare',
    desc: 'Every card merge fires a free Rank 1 Sun bolt at a random foe.',
    drawback: null,
    effect: { mergeBolt: true },
  },
  {
    id: 'golden_scarab_coin', name: 'Golden Scarab Coin', rarity: 'rare',
    desc: '+50% Duat Obols from all chambers. Every 100 Obols held grants +6% Squad ATK.',
    drawback: null,
    effect: { obolsMult: 1.5, obolsToAtk: 0.06 },
  },
  {
    id: 'ankh_false_dawn', name: 'Ankh of False Dawn', rarity: 'mythic',
    desc: 'Once per run, prevents defeat and revives the squad at 60% HP.',
    drawback: 'Shatters upon triggering.',
    effect: { cheatDeath: true },
  },
  {
    id: 'cursed_canopic', name: 'Cursed Canopic Seal', rarity: 'rare',
    desc: '+45% Crit DMG & +2 starting Moxie.',
    drawback: 'Begin each battle at 85% of current HP.',
    effect: { critDmgAdd: 0.45, startMoxie: 2, entryHpMult: 0.85 },
  },
  {
    id: 'crown_two_lands', name: 'Crown of the Two Lands', rarity: 'mythic',
    desc: 'Counts as +1 Blessing toward every Patron Path Resonance threshold.',
    drawback: null,
    effect: { allPathBonus: 1 },
  },
  {
    id: 'feather_maat', name: "Feather of Ma'at", rarity: 'common',
    desc: '+18% Squad Max HP & heal 5% HP each round.',
    drawback: null,
    effect: { hpPct: 0.18, healTurnPct: 0.05 },
  },
  {
    id: 'obsidian_hourglass', name: 'Obsidian Hourglass', rarity: 'rare',
    desc: '+25% Resonance charge rate & +1 Tuned Shuffle per round.',
    drawback: null,
    effect: { resChargeMult: 0.25, bonusShuffle: 1 },
  },
  {
    id: 'viper_chalice', name: "Viper's Fang Chalice", rarity: 'common',
    desc: '+20% Elemental Reaction DMG & +12% Crit Rate.',
    drawback: null,
    effect: { reactionDmgPct: 0.20, critAdd: 0.12 },
  },
  {
    id: 'mirror_hathor', name: 'Mirror of Hathor', rarity: 'common',
    desc: '+15% Squad ATK & +15% Shield strength.',
    drawback: null,
    effect: { atkPct: 0.15, shieldPowerPct: 0.15 },
  },
  {
    id: 'pharaoh_signet', name: "Pharaoh's Signet", rarity: 'rare',
    desc: 'Start each battle with a 22% Max HP Shield & +12% ATK.',
    drawback: null,
    effect: { startShieldPct: 0.22, atkPct: 0.12 },
  },
  {
    id: 'scarab_rebirth', name: 'Scarab of Rebirth', rarity: 'common',
    desc: 'Restores +15% HP to surviving allies after every victory.',
    drawback: null,
    effect: { postBattleHeal: 0.15 },
  },
];

export const CURIO_MAP = Object.fromEntries(LABYRINTH_CURIOS.map((c) => [c.id, c]));

// 8 Interactive Shrine of Ma'at Events
export const LABYRINTH_EVENTS = [
  {
    id: 'ev_scales',
    title: "The Scales of Ma'at",
    kicker: 'SHRINE OF JUDGMENT',
    desc: 'A pale bronze balance hangs in still air. Anubis whispers: "Offer vitality, and I shall tip the golden pan in your favor."',
    choices: [
      { label: 'Offer 20% HP → Gain a Rare or Mythic Blessing', type: 'hp_for_blessing', hpCost: 0.20, minRarity: 2 },
      { label: 'Offer 60 Obols → Upgrade 1 Random Blessing (+1★)', type: 'obols_for_upgrade', obolCost: 60 },
      { label: 'Bow Respectfully → Heal Squad +25% HP', type: 'heal_pct', healPct: 0.25 },
    ],
  },
  {
    id: 'ev_scribe',
    title: 'Vault of the Sleepless Scribe',
    kicker: 'FORGOTTEN ARCHIVE',
    desc: 'Scrolls float silently above lapis shelves. One burns with celestial ink; another hides a pouch of ancient Obols.',
    choices: [
      { label: 'Claim the Sealed Scroll → Gain a Random Curio', type: 'gain_curio' },
      { label: 'Take the Tithe Chest → Gain +110 Duat Obols', type: 'gain_obols', amount: 110 },
      { label: 'Transcribe a Verse → Upgrade 1 Random Blessing', type: 'upgrade_random' },
    ],
  },
  {
    id: 'ev_oasis',
    title: 'Mirage of the Starlit Nile',
    kicker: 'SACRED SANCTUM',
    desc: 'Cool silver water mirrors the constellations of Egypt, untouched by the chaos of Apophis.',
    choices: [
      { label: 'Drink Deeply → Restore +45% Squad HP', type: 'heal_pct', healPct: 0.45 },
      { label: 'Revive the Fallen → Restore KO’d Ally at 50% HP', type: 'revive_one', revivePct: 0.50 },
      { label: 'Gather Lotus Coins → Gain +80 Duat Obols', type: 'gain_obols', amount: 80 },
    ],
  },
  {
    id: 'ev_altar',
    title: 'Brazier of Sekhmet',
    kicker: 'TRIAL OF EMBER',
    desc: 'Crimson flames roar from a basalt basin, hungry for courage and rewarding those who endure the heat.',
    choices: [
      { label: 'Plunge Your Hand → -15% HP, Gain a Mythic Blessing', type: 'hp_for_blessing', hpCost: 0.15, minRarity: 3 },
      { label: 'Feed the Flame 80 Obols → Gain a Random Curio', type: 'obols_for_curio', obolCost: 80 },
      { label: 'Turn Away → Gain +50 Duat Obols', type: 'gain_obols', amount: 50 },
    ],
  },
  {
    id: 'ev_merchant_ghost',
    title: 'The Veiled Ferryman',
    kicker: 'CROSSING OF DUAT',
    desc: 'A hooded boatman leans on his gilded oar. "A token of gold, or a memory of power — choose your toll."',
    choices: [
      { label: 'Pay 50 Obols → Gain a Patron Path Blessing', type: 'obols_for_path_blessing', obolCost: 50 },
      { label: 'Accept a Free Gift → Gain a Common Blessing', type: 'gain_blessing', minRarity: 1, maxRarity: 1 },
      { label: 'Ask for Safe Passage → Heal Squad +20% HP', type: 'heal_pct', healPct: 0.20 },
    ],
  },
  {
    id: 'ev_obelisk',
    title: 'Obelisk of Whispering Gold',
    kicker: 'ANCIENT MONOLITH',
    desc: 'Warm sunlight pulses inside a cracked black pillar, etching runes that match your squad’s aura.',
    choices: [
      { label: 'Channel the Obelisk → Upgrade 1 Random Blessing', type: 'upgrade_random' },
      { label: 'Pry Loose Gilded Shards → Gain +130 Duat Obols', type: 'gain_obols', amount: 130 },
    ],
  },
  {
    id: 'ev_canopic',
    title: 'Chamber of Four Jars',
    kicker: 'SEALED CRYPT',
    desc: 'Four alabaster Canopic jars hum in quiet harmony. Only one can be unsealed before the stone door drops.',
    choices: [
      { label: 'Unseal Imsety → Heal Squad +35% HP', type: 'heal_pct', healPct: 0.35 },
      { label: 'Unseal Duamutef → Gain a Random Curio', type: 'gain_curio' },
      { label: 'Unseal Qebehsenuef → Gain a Rare Blessing', type: 'gain_blessing', minRarity: 2, maxRarity: 2 },
    ],
  },
  {
    id: 'ev_sphinx',
    title: 'Riddle of the Obsidian Sphinx',
    kicker: 'GUARDIAN TEST',
    desc: 'Emerald eyes glint in the dark. "Answer with ambition, or answer with wisdom."',
    choices: [
      { label: 'Answer: Ambition → Gain +100 Obols & 1 Common Blessing', type: 'obols_and_blessing', amount: 100 },
      { label: 'Answer: Wisdom → Upgrade 1 Random Blessing & Heal +15%', type: 'upgrade_and_heal', healPct: 0.15 },
    ],
  },
];

// Enemy pools reusing verified public/art/enemy_*.webp art keys
export const LABYRINTH_ENEMY_POOLS = {
  normalEarly: [
    {
      title: 'Gate of Gilded Scarabs',
      enemies: [
        { type: 'scarab', name: 'Duat Scarab', el: 'duat', hp: 520, atk: 84 },
        { type: 'jackal', name: 'Shadow Hound', el: 'flame', hp: 460, atk: 92 },
      ],
    },
    {
      title: 'Hall of Ember Fangs',
      enemies: [
        { type: 'jackal', name: 'Ember Jackal', el: 'flame', hp: 500, atk: 94 },
        { type: 'scarab', name: 'Lapis Scarab', el: 'nile', hp: 540, atk: 80 },
      ],
    },
    {
      title: 'Sunken Watchpost',
      enemies: [
        { type: 'scarab', name: 'Solar Scarab', el: 'sun', hp: 560, atk: 86 },
        { type: 'scarab', name: 'Shade Beetle', el: 'duat', hp: 500, atk: 82 },
        { type: 'jackal', name: 'Tomb Stalker', el: 'duat', hp: 430, atk: 88 },
      ],
    },
  ],
  normalLate: [
    {
      title: 'Corridor of Obsidian',
      enemies: [
        { type: 'colossus', name: 'Crypt Warden', el: 'duat', hp: 1120, atk: 118 },
        { type: 'jackal', name: 'Abyssal Hound', el: 'nile', hp: 720, atk: 112 },
      ],
    },
    {
      title: 'Sanctum of Twin Scales',
      enemies: [
        { type: 'jackal', name: 'Crimson Jackal', el: 'flame', hp: 760, atk: 118 },
        { type: 'scarab', name: 'Mirror Scarab', el: 'sun', hp: 820, atk: 108 },
        { type: 'jackal', name: 'Nile Stalker', el: 'nile', hp: 720, atk: 112 },
      ],
    },
  ],
  elite: [
    {
      title: 'Warden of the Fourth Gate',
      enemies: [
        { type: 'colossus', name: 'Obsidian Colossus', el: 'duat', hp: 1850, atk: 142, isBoss: true },
        { type: 'scarab', name: 'Gilded Herald', el: 'sun', hp: 780, atk: 114 },
      ],
    },
    {
      title: 'Scourge of the Cataract',
      enemies: [
        { type: 'colossus', name: 'Solar Construct', el: 'sun', hp: 1780, atk: 140, isBoss: true },
        { type: 'jackal', name: 'Flame Vanguard', el: 'flame', hp: 820, atk: 122 },
      ],
    },
  ],
  boss: [
    {
      title: 'Throne of Apophis',
      waves: [
        [
          { type: 'colossus', name: 'Herald of Chaos', el: 'flame', hp: 1650, atk: 138 },
          { type: 'jackal', name: 'Eclipse Fang', el: 'duat', hp: 960, atk: 128 },
        ],
        [
          { type: 'apophis', name: 'Apophis, Chaos Serpent', el: 'duat', hp: 3600, atk: 175, isBoss: true },
          { type: 'scarab', name: 'Abyssal Scarab', el: 'sun', hp: 980, atk: 124 },
        ],
      ],
    },
  ],
};

export const LABYRINTH_NODE_META = {
  combat:   { label: 'Combat',   color: '#e59b5c', obols: 55 },
  elite:    { label: 'Elite',    color: '#d96b6b', obols: 105 },
  event:    { label: 'Shrine',   color: '#b48cff', obols: 0 },
  merchant: { label: 'Bazaar',   color: '#f2c45a', obols: 0 },
  oasis:    { label: 'Oasis',    color: '#6bd69c', obols: 0 },
  boss:     { label: 'Boss',     color: '#f05a5a', obols: 180 },
};

// ── PHASE 2: CONSTELLATION OF OSIRIS (10 Permanent Duat Skill Tree Nodes) ──
export const OSIRIS_SKILL_NODES = [
  {
    id: 'osiris_root',
    name: 'Awakening of Osiris',
    desc: '+10% Squad Max HP & +10% Squad ATK across all Labyrinth runs.',
    cost: 30,
    x: 450,
    y: 345,
    requires: [],
    effect: { hpPct: 0.10, atkPct: 0.10 },
  },
  // Left Branch — Wealth & Relics
  {
    id: 'osiris_obols',
    name: "Ferryman's Purse",
    desc: '+60 Starting Duat Obols at the beginning of every expedition.',
    cost: 50,
    x: 240,
    y: 265,
    requires: ['osiris_root'],
    effect: { startObols: 60 },
  },
  {
    id: 'osiris_reroll',
    name: "Scribe's Second Sight",
    desc: '+2 Free Blessing Draft Rerolls per run.',
    cost: 75,
    x: 165,
    y: 155,
    requires: ['osiris_obols'],
    effect: { bonusRerolls: 2 },
  },
  {
    id: 'osiris_curio',
    name: "Pharaoh's Reliquary",
    desc: 'Begin every Labyrinth run with 1 random Common or Rare Curio.',
    cost: 120,
    x: 255,
    y: 68,
    requires: ['osiris_reroll'],
    effect: { startCurio: 1 },
  },
  // Center Branch — Resonance & Apex Power
  {
    id: 'osiris_res',
    name: 'Solar Conduit',
    desc: '+25% Starting Resonance Charge & +15% Resonance Charge Rate.',
    cost: 60,
    x: 450,
    y: 235,
    requires: ['osiris_root'],
    effect: { startResCharge: 25, resChargeMult: 0.15 },
  },
  {
    id: 'osiris_crit',
    name: 'Eye of Horus Focus',
    desc: '+10% Crit Rate & +20% Crit DMG for your entire squad.',
    cost: 90,
    x: 450,
    y: 135,
    requires: ['osiris_res'],
    effect: { critAdd: 0.10, critDmgAdd: 0.20 },
  },
  {
    id: 'osiris_apex',
    name: 'Crown of Osiris',
    desc: '+1 Starting Moxie, +15% Squad ATK & +20% Weekly Duat Points.',
    cost: 180,
    x: 450,
    y: 46,
    requires: ['osiris_crit'],
    effect: { startMoxie: 1, atkPct: 0.15, scoreMultAdd: 0.20 },
  },
  // Right Branch — Bastion & Bazaar
  {
    id: 'osiris_sustain',
    name: 'Nile Rejuvenation',
    desc: '+10% Post-Battle HP Recovery & +10% Squad Max HP.',
    cost: 50,
    x: 660,
    y: 265,
    requires: ['osiris_root'],
    effect: { postBattleHeal: 0.10, hpPct: 0.10 },
  },
  {
    id: 'osiris_shield',
    name: 'Limestone Ward',
    desc: 'Start every Labyrinth battle with a 15% Max HP Shield.',
    cost: 80,
    x: 735,
    y: 155,
    requires: ['osiris_sustain'],
    effect: { startShieldPct: 0.15 },
  },
  {
    id: 'osiris_discount',
    name: 'Bazaar Favor',
    desc: '-20% Duat Obol cost at Bazaars, Healing, Revives & Upgrades.',
    cost: 110,
    x: 620,
    y: 68,
    requires: ['osiris_shield'],
    effect: { merchantDiscount: 0.20 },
  },
];

export const OSIRIS_NODE_MAP = Object.fromEntries(OSIRIS_SKILL_NODES.map((n) => [n.id, n]));

// ── PHASE 2: WEEKLY DUAT POINT TRACK (Resets ISO Week) ──
export const LABYRINTH_WEEKLY_MILESTONES = [
  { id: 'w1', pts: 800,  label: 'Gatekeeper Tithe',   rewards: { gold: 1200, dust: 400 } },
  { id: 'w2', pts: 1600, label: 'Solar Offering',     rewards: { ankh: 1, amber: 120 } },
  { id: 'w3', pts: 2600, label: 'Duat Convergence',   rewards: { essence: 80, gold: 1800 } },
  { id: 'w4', pts: 3800, label: 'Sacred Invocation',  rewards: { ankh: 2, dust: 600 } },
  { id: 'w5', pts: 5000, label: 'Osiris Benediction', rewards: { essence: 150, amber: 240 } },
  { id: 'w6', pts: 6000, label: 'Apex Canopic Vault', rewards: { ankh: 2, canopicRarity: 'legendary' } },
];
