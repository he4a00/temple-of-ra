// Canopic Crypts — Dedicated Relic Farming Dungeons, Drop Tables & Tomb Laws

export const STAMINA_CONFIG = {
  max: 180,
  runCost: 30,
  regenSeconds: 360, // +1 Solar Stamina every 6 minutes
  refillAmount: 60,
  refillAmberCost: 40,
};

export const CANOPIC_CRYPTS = [
  {
    id: 'sun_king',
    name: 'Crypt of the Sun-King',
    subtitle: 'Tomb of Radiance',
    bannerKey: 'crypt_sun_king',
    sets: ['giza', 'horus'],
    lawId: 'sun_king',
    lawName: 'Tomb Law — Solar Bastion',
    lawDesc: 'Shielded allies gain +25% Crit DMG and reflect 40% ATK as Sun DMG when struck.',
    accent: '#f2c45a',
    enemies: [
      { type: 'set', name: 'Set, Lord of the Red Storm', el: 'flame', hp: 1120, atk: 108, isBoss: true },
      { type: 'sphinx', name: 'Obsidian Sphinx', el: 'sun', hp: 560, atk: 88 },
    ],
  },
  {
    id: 'abyss',
    name: 'Crypt of the Abyss',
    subtitle: 'Tomb of the Deep',
    bannerKey: 'crypt_abyss',
    sets: ['duat', 'nile'],
    lawId: 'abyss',
    lawName: 'Tomb Law — Abyssal Catalyst',
    lawDesc: 'Elemental Reactions deal +40% bonus DMG and Weakness Break bursts deal +30% bonus DMG.',
    accent: '#72d4e8',
    enemies: [
      { type: 'ammit', name: 'Ammit, Devourer of Hearts', el: 'duat', hp: 1160, atk: 110, isBoss: true },
      { type: 'leviathan', name: 'Nile Leviathan', el: 'nile', hp: 540, atk: 92 },
    ],
  },
  {
    id: 'treasury',
    name: 'Treasury of the Pharaoh',
    subtitle: 'Royal Vault of Gold & Essence',
    bannerKey: 'lab_bazaar_duat',
    isResourceVault: true,
    sets: [],
    lawId: 'treasury',
    lawName: "Tomb Law — Pharaoh's Tithe",
    lawDesc: 'Every Card Merge grants +15% Resonance Charge and boosts squad Crit DMG by +20%.',
    accent: '#f5b841',
    enemies: [
      { type: 'colossus', name: 'Gilded Vault Guardian', el: 'sun', hp: 1080, atk: 102, isBoss: true },
      { type: 'scarab', name: 'Aureus Scarab', el: 'flame', hp: 520, atk: 84 },
    ],
  },
];

export const TREASURY_YIELDS = {
  1: { gold: 900, dust: 450, amber: 15 },
  2: { gold: 1500, dust: 780, amber: 25 },
  3: { gold: 2400, dust: 1250, amber: 40 },
  4: { gold: 3400, dust: 1800, amber: 60 },
  5: { gold: 4500, dust: 2400, amber: 85 },
};

export function getTreasuryYield(tier) {
  return TREASURY_YIELDS[tier] || TREASURY_YIELDS[1];
}

export const CRYPT_MAP = Object.fromEntries(CANOPIC_CRYPTS.map((c) => [c.id, c]));

export const CRYPT_TIERS = [
  {
    tier: 1,
    roman: 'I',
    name: 'Outer Antechamber',
    recSekhem: 3500,
    hpMult: 0.90,
    atkMult: 0.85,
    gold: 180,
    dust: 90,
    dropSummary: '1 Canopic Relic',
    ratesLabel: '75% Rare • 25% Epic',
    rolls: [{ chance: 1.0, weights: { rare: 0.75, epic: 0.25, legendary: 0 } }],
  },
  {
    tier: 2,
    roman: 'II',
    name: 'Sunken Vault',
    recSekhem: 8500,
    hpMult: 1.45,
    atkMult: 1.15,
    gold: 260,
    dust: 140,
    dropSummary: '1 Canopic (+40% 2nd)',
    ratesLabel: '40% Rare • 52% Epic • 8% Legendary',
    rolls: [
      { chance: 1.0, weights: { rare: 0.40, epic: 0.52, legendary: 0.08 } },
      { chance: 0.40, weights: { rare: 0.40, epic: 0.52, legendary: 0.08 } },
    ],
  },
  {
    tier: 3,
    roman: 'III',
    name: 'Hall of Seals',
    recSekhem: 16000,
    hpMult: 2.25,
    atkMult: 1.50,
    gold: 360,
    dust: 200,
    dropSummary: '1 Epic+ (+50% 2nd)',
    ratesLabel: '65% Epic • 35% Legendary',
    rolls: [
      { chance: 1.0, weights: { rare: 0, epic: 0.65, legendary: 0.35 } },
      { chance: 0.50, weights: { rare: 0, epic: 0.65, legendary: 0.35 } },
    ],
  },
  {
    tier: 4,
    roman: 'IV',
    name: "Pharaoh's Sarcophagus",
    recSekhem: 28000,
    hpMult: 3.30,
    atkMult: 1.90,
    gold: 480,
    dust: 280,
    dropSummary: '1 Legendary + 1 Epic+',
    ratesLabel: '1st: 100% Leg • 2nd: 55% Epic / 45% Leg',
    rolls: [
      { chance: 1.0, weights: { rare: 0, epic: 0, legendary: 1.0 } },
      { chance: 1.0, weights: { rare: 0, epic: 0.55, legendary: 0.45 } },
    ],
  },
  {
    tier: 5,
    roman: 'V',
    name: 'Eternal Apex',
    recSekhem: 45000,
    hpMult: 4.80,
    atkMult: 2.40,
    gold: 650,
    dust: 380,
    dropSummary: '2 Legendary (+35% 3rd)',
    ratesLabel: '100% Legendary (5-Star)',
    rolls: [
      { chance: 1.0, weights: { rare: 0, epic: 0, legendary: 1.0 } },
      { chance: 1.0, weights: { rare: 0, epic: 0, legendary: 1.0 } },
      { chance: 0.35, weights: { rare: 0, epic: 0, legendary: 1.0 } },
    ],
  },
];

export function getCryptTier(tier) {
  return CRYPT_TIERS.find((t) => t.tier === tier) || CRYPT_TIERS[0];
}

export function getCryptForSet(setId) {
  return CANOPIC_CRYPTS.find((c) => c.sets.includes(setId)) || CANOPIC_CRYPTS[0];
}
