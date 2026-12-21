export const RARITY = {
  common:    { label: 'COMMON',    color: '#746455', order: 0, dust: 5 },
  rare:      { label: 'RARE',      color: '#1d7f7c', order: 1, dust: 8 },
  epic:      { label: 'EPIC',      color: '#6b3d7a', order: 2, dust: 18 },
  legendary: { label: 'LEGENDARY', color: '#c48417', order: 3, dust: 45 },
  mythic:    { label: 'MYTHIC',    color: '#b53426', order: 4, dust: 75 },
};

// 4-Element Cycle: Sun > Duat > Nile > Flame > Sun (+30% DMG & +1 Moxie)
export const ELEMENTS = {
  sun:   { label: 'Sun',   icon: '☀', color: '#c48417', beats: 'duat' },
  duat:  { label: 'Duat',  icon: '☥', color: '#6b3d7a', beats: 'nile' },
  nile:  { label: 'Nile',  icon: '≈', color: '#1d7f7c', beats: 'flame' },
  flame: { label: 'Flame', icon: '✦', color: '#e06653', beats: 'sun' },
};

export const STAR_REQ = [0, 1, 2, 3, 5];

export const DEITIES = [
  {
    id: 'medjay', name: 'Medjay Guard', title: 'Shield of the Gates', role: 'Vanguard', element: 'sun', rarity: 'common',
    art: 'deity_medjay', sigWeapon: 'wpn_spear',
    baseHp: 560, baseAtk: 64,
    quotes: [
      'The gates of Giza have stood for millennia. They will not fall today.',
      'Keep your shield high and your spear true—the desert tests all who walk it.',
      'A Medjay never yields ground to the shadows of Duat.',
    ],
    cards: [
      {
        id: 'medjay_1', name: 'Bronze Thrust', type: 'attack', target: 'single',
        mult: [1.15, 1.75, 2.55],
        effect: { 2: { status: 'weaken', dur: 1 }, 3: { status: 'stun', dur: 1 } },
        desc: [
          'Deals 115% ATK Sun DMG to 1 foe.',
          'Deals 175% ATK Sun DMG and inflicts Weaken (1T).',
          'Deals 255% ATK Sun DMG and Stuns target (1T).',
        ],
      },
      {
        id: 'medjay_2', name: 'Sandstone Phalanx', type: 'buff', target: 'allies',
        shieldPct: [0.22, 0.34, 0.50],
        desc: [
          'Grants all allies a 22% Max HP Shield (2T).',
          'Grants all allies a 34% Max HP Shield (2T).',
          'Grants all allies a 50% Max HP Shield (2T) & +1 Moxie.',
        ],
      },
    ],
    ult: {
      name: 'Wall of Giza', type: 'attack', target: 'all', mult: 1.85, shieldPct: 0.40,
      desc: 'Deals 185% ATK Sun DMG to all enemies, grants all allies a 40% Shield, and inflicts Weaken.',
    },
    passive: { name: 'Desert Grit', desc: 'Takes 20% less damage from all incoming attacks.' },
  },
  {
    id: 'lotus', name: 'Lotus Priestess', title: 'Keeper of the Nile', role: 'Priest', element: 'nile', rarity: 'rare',
    art: 'deity_lotus', sigWeapon: null,
    baseHp: 460, baseAtk: 58,
    quotes: [
      'As the Nile floods bring life to arid sand, so shall my prayers mend your wounds.',
      'Breathe deeply, Pharaoh. Calm waters endure the fiercest storm.',
      'Even in the shadow of Apophis, the blue lotus blooms.',
    ],
    cards: [
      {
        id: 'lotus_1', name: 'Nile Mist', type: 'attack', target: 'single',
        mult: [1.05, 1.55, 2.30],
        effect: { 1: { status: 'weaken', dur: 1 }, 2: { status: 'weaken', dur: 2 }, 3: { status: 'armor_break', dur: 2 } },
        desc: [
          'Deals 105% ATK Nile DMG & inflicts Weaken (1T).',
          'Deals 155% ATK Nile DMG & inflicts Weaken (2T).',
          'Deals 230% ATK Nile DMG & Armor Break (2T).',
        ],
      },
      {
        id: 'lotus_2', name: 'Oasis Bloom', type: 'heal', target: 'allies',
        healPct: [0.24, 0.36, 0.52],
        desc: [
          'Heals all allies for 24% Max HP.',
          'Heals all allies for 36% Max HP & cleanses debuffs.',
          'Heals all allies for 52% Max HP, cleanses & grants +1 Moxie.',
        ],
      },
    ],
    ult: {
      name: 'Blessing of the Nile', type: 'heal', target: 'allies', healPct: 0.55, shieldPct: 0.20,
      desc: 'Restores 55% Max HP to all allies, cleanses all debuffs, and grants a 20% Shield.',
    },
    passive: { name: 'Living Waters', desc: 'Restores 8% HP to the lowest-HP ally at the end of every round.' },
  },
  {
    id: 'bastet', name: 'Bastet', title: 'Blade of Bubastis', role: 'Striker', element: 'flame', rarity: 'epic',
    art: 'deity_bastet', sigWeapon: 'wpn_claws',
    baseHp: 470, baseAtk: 92,
    quotes: [
      'Tread lightly, mortal—my daggers strike faster than desert lightning.',
      'Bring me worthy prey, and I shall carve their shadows to ribbons.',
      'A purr before the pounce... how delicious.',
    ],
    cards: [
      {
        id: 'bastet_1', name: 'Gilded Claws', type: 'attack', target: 'single',
        mult: [1.35, 2.05, 3.05], critBonus: 0.25,
        desc: [
          'Deals 135% ATK Flame DMG (+25% Crit Chance).',
          'Deals 205% ATK Flame DMG (+25% Crit Chance).',
          'Deals 305% ATK Flame DMG (+25% Crit Chance, +1 Moxie).',
        ],
      },
      {
        id: 'bastet_2', name: 'Sirocco Sweep', type: 'attack', target: 'all',
        mult: [0.95, 1.45, 2.15],
        effect: { 1: { status: 'burn', dur: 2 }, 2: { status: 'burn', dur: 2 }, 3: { status: 'burn', dur: 3 } },
        desc: [
          'Deals 95% ATK Flame DMG to all foes & inflicts Burn (2T).',
          'Deals 145% ATK Flame DMG to all foes & inflicts Burn (2T).',
          'Deals 215% ATK Flame DMG to all foes & inflicts Burn (3T).',
        ],
      },
    ],
    ult: {
      name: 'Feline Tempest', type: 'attack', target: 'single', mult: 3.85, critBonus: 0.45,
      desc: 'Unleashes a devastating 385% ATK Flame flurry on 1 foe with +45% Crit Chance & Burn (3T).',
    },
    passive: { name: 'Predator Instinct', desc: '+20% Critical Hit Chance on all skills.' },
  },
  {
    id: 'anubis', name: 'Anubis', title: 'Judge of the Scales', role: 'Mystic', element: 'duat', rarity: 'legendary',
    art: 'deity_anubis', sigWeapon: 'wpn_scales',
    baseHp: 520, baseAtk: 108,
    quotes: [
      'Every heart is weighed against the feather of Ma\'at. Few pass.',
      'Shadows belong to Duat—let me return these intruders to the underworld.',
      'Step forward. Your judgment awaits.',
    ],
    cards: [
      {
        id: 'anubis_1', name: 'Judgment Bolt', type: 'attack', target: 'single',
        mult: [1.40, 2.10, 3.15],
        effect: { 1: { status: 'armor_break', dur: 2 }, 2: { status: 'armor_break', dur: 2 }, 3: { status: 'armor_break', dur: 3 } },
        desc: [
          'Deals 140% ATK Duat DMG & Armor Break (2T).',
          'Deals 210% ATK Duat DMG & Armor Break (2T).',
          'Deals 315% ATK Duat DMG & Armor Break (3T).',
        ],
      },
      {
        id: 'anubis_2', name: 'Weighing of Hearts', type: 'attack', target: 'all',
        mult: [1.05, 1.60, 2.35], moxieDrain: [0, 1, 1],
        desc: [
          'Deals 105% ATK Duat DMG to all enemies.',
          'Deals 160% ATK Duat DMG to all foes & delays Boss Ult.',
          'Deals 235% ATK Duat DMG to all foes, delays Ult & Armor Break.',
        ],
      },
    ],
    ult: {
      name: 'Scales of Ma\'at', type: 'attack', target: 'all', mult: 2.75, executePct: 0.22,
      desc: 'Deals 275% ATK Duat DMG to all enemies and executes any foe below 22% HP.',
    },
    passive: { name: 'Lord of Duat', desc: 'Gains +1 Moxie whenever any enemy is defeated.' },
  },
  {
    id: 'horus', name: 'Horus', title: 'Sovereign of the Sky', role: 'Striker', element: 'sun', rarity: 'legendary',
    art: 'deity_horus', sigWeapon: null,
    baseHp: 540, baseAtk: 112,
    quotes: [
      'From the highest heavens, my gaze misses nothing.',
      'Lower your spear only when the horizon is clear of darkness.',
      'The twin crowns shine brightest in the heat of battle.',
    ],
    cards: [
      {
        id: 'horus_1', name: 'Falcon Javelin', type: 'attack', target: 'single',
        mult: [1.45, 2.20, 3.25],
        desc: [
          'Deals 145% ATK Sun DMG. +30% bonus DMG vs Armor-Broken foes.',
          'Deals 220% ATK Sun DMG. +30% bonus DMG vs Armor-Broken foes.',
          'Deals 325% ATK Sun DMG & Stuns target (1T).',
        ],
      },
      {
        id: 'horus_2', name: 'Eye of the Sky', type: 'attack', target: 'all',
        mult: [1.10, 1.65, 2.40],
        desc: [
          'Deals 110% ATK Sun DMG to all enemies.',
          'Deals 165% ATK Sun DMG to all foes & +1 Moxie.',
          'Deals 240% ATK Sun DMG to all foes & +2 Moxie.',
        ],
      },
    ],
    ult: {
      name: 'Rain of the Sky King', type: 'attack', target: 'all', mult: 3.10,
      desc: 'Summons descending golden spears dealing 310% ATK Sun DMG to all enemies with +30% Crit DMG.',
    },
    passive: { name: 'Sky Sight', desc: 'Critical hits deal +35% bonus damage.' },
  },
  {
    id: 'ra', name: 'RA, SUN KING', title: 'Eternal Solar Pharaoh', role: 'Mystic', element: 'sun', rarity: 'mythic',
    art: 'deity_ra', sigWeapon: 'wpn_scepter',
    baseHp: 610, baseAtk: 136,
    quotes: [
      'I am the dawn that scatters Apophis into ash. Walk in my radiance.',
      'Bow not in fear, mortal—stand tall beneath the eternal sun.',
      'When my wings unfurl, no shadow in Egypt can endure.',
    ],
    cards: [
      {
        id: 'ra_1', name: 'Solar Lance', type: 'attack', target: 'all',
        mult: [1.20, 1.85, 2.75],
        effect: { 1: { status: 'burn', dur: 2 }, 2: { status: 'burn', dur: 2 }, 3: { status: 'burn', dur: 3 } },
        desc: [
          'Deals 120% ATK Sun DMG to all foes & inflicts Burn (2T).',
          'Deals 185% ATK Sun DMG to all foes & inflicts Burn (2T).',
          'Deals 275% ATK Sun DMG to all foes & inflicts Burn (3T).',
        ],
      },
      {
        id: 'ra_2', name: 'Sovereign\'s Radiance', type: 'attack', target: 'single',
        mult: [1.55, 2.35, 3.45], bonusMoxie: [1, 1, 2],
        desc: [
          'Deals 155% ATK Sun DMG & grants Ra +1 extra Moxie.',
          'Deals 235% ATK Sun DMG & grants Ra +1 extra Moxie.',
          'Deals 345% ATK Sun DMG & grants Ra +2 extra Moxie.',
        ],
      },
    ],
    ult: {
      name: 'Solar Eclipse Judgment', type: 'attack', target: 'all', mult: 3.65,
      desc: 'Calls down the Blazing Sun-Disc for 365% ATK Sun DMG to all enemies, inflicting Burn & Armor Break (2T).',
    },
    passive: { name: 'Sovereign of Light', desc: 'All allies deal +18% bonus damage while Ra is in the squad.' },
  },
  {
    id: 'scribe', name: 'Nile Scribe', title: 'Keeper of the Delta Scrolls', role: 'Mystic', element: 'nile', rarity: 'rare',
    art: 'deity_scribe', sigWeapon: null,
    baseHp: 465, baseAtk: 84,
    quotes: [
      'Every drop of the Nile remembers the names of the gods.',
      'Ink and river-water both carve destiny into stone.',
      'Read the tide before you strike, and victory is already written.',
    ],
    cards: [
      {
        id: 'scribe_1', name: 'Papyrus Surge', type: 'attack', target: 'single',
        mult: [1.20, 1.80, 2.65],
        effect: { 1: { status: 'armor_break', dur: 1 }, 2: { status: 'armor_break', dur: 2 }, 3: { status: 'armor_break', dur: 2 } },
        desc: [
          'Deals 120% ATK Nile DMG & Armor Break (1T).',
          'Deals 180% ATK Nile DMG & Armor Break (2T).',
          'Deals 265% ATK Nile DMG & Armor Break (2T).',
        ],
      },
      {
        id: 'scribe_2', name: 'Delta Invocation', type: 'attack', target: 'all',
        mult: [0.90, 1.35, 2.00], bonusMoxie: [1, 1, 2],
        desc: [
          'Deals 90% ATK Nile DMG to all foes & +1 Moxie.',
          'Deals 135% ATK Nile DMG to all foes & +1 Moxie.',
          'Deals 200% ATK Nile DMG to all foes & +2 Moxie.',
        ],
      },
    ],
    ult: {
      name: 'Inundation Scripture', type: 'attack', target: 'all', mult: 2.35,
      desc: 'Unleashes a tidal scroll dealing 235% ATK Nile DMG to all foes and inflicting Armor Break (2T).',
    },
    passive: { name: 'Scholar of the Flood', desc: 'Starts every battle with +1 Moxie.' },
  },
  {
    id: 'archer', name: 'Desert Archer', title: 'Ember-Bow Nomad', role: 'Striker', element: 'flame', rarity: 'rare',
    art: 'deity_archer', sigWeapon: null,
    baseHp: 440, baseAtk: 92,
    quotes: [
      'One ember on the wind is enough to ignite the dunes.',
      'My arrow finds the crack in every gilded shield.',
      'Never turn your back on the red desert horizon.',
    ],
    cards: [
      {
        id: 'archer_1', name: 'Cinder Volley', type: 'attack', target: 'single',
        mult: [1.30, 1.95, 2.90],
        effect: { 1: { status: 'burn', dur: 2 }, 2: { status: 'burn', dur: 2 }, 3: { status: 'burn', dur: 3 } },
        desc: [
          'Deals 130% ATK Flame DMG & inflicts Burn (2T).',
          'Deals 195% ATK Flame DMG & inflicts Burn (2T).',
          'Deals 290% ATK Flame DMG & inflicts Burn (3T).',
        ],
      },
      {
        id: 'archer_2', name: 'Sandstorm Rain', type: 'attack', target: 'all',
        mult: [0.95, 1.45, 2.15],
        desc: [
          'Deals 95% ATK Flame DMG to all enemies.',
          'Deals 145% ATK Flame DMG to all enemies.',
          'Deals 215% ATK Flame DMG to all foes & inflicts Burn (2T).',
        ],
      },
    ],
    ult: {
      name: 'Sun-Scorched Barrage', type: 'attack', target: 'single', mult: 3.05,
      desc: 'Looses a blazing solar arrow for 305% ATK Flame DMG and inflicts Burn (3T).',
    },
    passive: { name: 'Dune Marksman', desc: 'Gains +15% Crit Chance against Burning foes.' },
  },
  {
    id: 'sobek', name: 'Sobek', title: 'Lord of the Cataracts', role: 'Vanguard', element: 'nile', rarity: 'epic',
    art: 'deity_sobek', sigWeapon: null,
    baseHp: 640, baseAtk: 94,
    quotes: [
      'The river obeys my jaws; your enemies will break upon my scales.',
      'Stand behind my halberd—no flood or flame shall pass.',
      'Strength is carved in granite and tempered in the cataracts.',
    ],
    cards: [
      {
        id: 'sobek_1', name: 'Cataract Cleave', type: 'attack', target: 'single',
        mult: [1.35, 2.05, 3.00],
        desc: [
          'Deals 135% ATK Nile DMG. +20% bonus DMG while Shielded.',
          'Deals 205% ATK Nile DMG. +25% bonus DMG while Shielded.',
          'Deals 300% ATK Nile DMG & Stuns target (1T).',
        ],
      },
      {
        id: 'sobek_2', name: 'Scales of the Nile', type: 'shield', target: 'all_allies',
        mult: [0.22, 0.34, 0.50],
        desc: [
          'Grants all allies a Shield equal to 22% of Sobek’s Max HP.',
          'Grants all allies a Shield equal to 34% of Sobek’s Max HP.',
          'Grants all allies a Shield equal to 50% of Sobek’s Max HP.',
        ],
      },
    ],
    ult: {
      name: 'Maw of the Great River', type: 'attack', target: 'all', mult: 2.55,
      desc: 'Crashes tidal jaws onto all foes for 255% ATK Nile DMG and grants all allies a 25% Max HP Shield.',
    },
    passive: { name: 'Cataract Bastion', desc: 'Shielded allies take 15% less damage.' },
  },
  {
    id: 'neith', name: 'Neith', title: 'Weaver of Fate', role: 'Striker', element: 'duat', rarity: 'epic',
    art: 'deity_neith', sigWeapon: null,
    baseHp: 495, baseAtk: 108,
    quotes: [
      'Before the first sun rose, my loom already spun the threads of war.',
      'A single severed thread ends even the proudest dynasty.',
      'Step softly—your shadow is already stitched to my bowstring.',
    ],
    cards: [
      {
        id: 'neith_1', name: 'Thread of Eclipse', type: 'attack', target: 'single',
        mult: [1.40, 2.10, 3.10],
        effect: { 1: { status: 'curse', dur: 2 }, 2: { status: 'curse', dur: 2 }, 3: { status: 'curse', dur: 3 } },
        desc: [
          'Deals 140% ATK Duat DMG & inflicts Curse (2T).',
          'Deals 210% ATK Duat DMG & inflicts Curse (2T).',
          'Deals 310% ATK Duat DMG & inflicts Curse (3T).',
        ],
      },
      {
        id: 'neith_2', name: 'Loom of Shadows', type: 'attack', target: 'all',
        mult: [1.00, 1.50, 2.25],
        effect: { 1: { status: 'armor_break', dur: 1 }, 2: { status: 'armor_break', dur: 2 }, 3: { status: 'armor_break', dur: 2 } },
        desc: [
          'Deals 100% ATK Duat DMG to all foes & Armor Break (1T).',
          'Deals 150% ATK Duat DMG to all foes & Armor Break (2T).',
          'Deals 225% ATK Duat DMG to all foes & Armor Break (2T).',
        ],
      },
    ],
    ult: {
      name: 'Severed Tapestry', type: 'attack', target: 'single', mult: 3.35,
      desc: 'Fires a spectral fate arrow for 335% ATK Duat DMG, inflicting Curse & Armor Break (2T).',
    },
    passive: { name: 'First Weaver', desc: 'Deals +22% bonus DMG against Cursed or Armor-Broken foes.' },
  },
  {
    id: 'isis', name: 'ISIS, QUEEN OF MAGIC', title: 'Sovereign of the Nile & Stars', role: 'Priest', element: 'nile', rarity: 'mythic',
    art: 'deity_isis', sigWeapon: 'wpn_isis_wings',
    baseHp: 645, baseAtk: 122,
    quotes: [
      'Beneath my wings, no wound endures and no darkness prevails.',
      'The stars of the Nile bend to the oldest names of magic.',
      'Rise, champions of Kemet—my grace is your eternal shield.',
    ],
    cards: [
      {
        id: 'isis_1', name: 'Astral Lotus Ward', type: 'shield', target: 'all_allies',
        mult: [0.26, 0.40, 0.58],
        desc: [
          'Grants all allies a 26% Max HP Shield & cleanses 1 debuff.',
          'Grants all allies a 40% Max HP Shield & +15% Crit DMG.',
          'Grants all allies a 58% Max HP Shield & +25% Crit DMG.',
        ],
      },
      {
        id: 'isis_2', name: 'Starlight Mending', type: 'heal', target: 'all_allies',
        mult: [0.24, 0.36, 0.52], bonusMoxie: [1, 1, 2],
        desc: [
          'Heals all allies for 24% Max HP & grants Isis +1 Moxie.',
          'Heals all allies for 36% Max HP & grants Isis +1 Moxie.',
          'Heals all allies for 52% Max HP & grants Isis +2 Moxie.',
        ],
      },
    ],
    ult: {
      name: 'Wings of Eternity', type: 'attack', target: 'all', mult: 3.15,
      desc: 'Unleashes a celestial Nile surge for 315% ATK Nile DMG to all foes, heals all allies for 30% Max HP, and grants a 25% Max HP Shield.',
    },
    passive: { name: 'Queen of Magic', desc: 'All allies gain +20% Crit DMG and +10% Healing Received while Isis is in the squad.' },
  },
];
export const DEITY_MAP = Object.fromEntries(DEITIES.map(d => [d.id, d]));

export const WEAPONS = [
  { id: 'wpn_spear', name: 'Bronze Medjay Spear', rarity: 'rare', art: 'wpn_spear', atk: 24, hp: 130, sigFor: 'medjay',
    desc: '+24 ATK, +130 HP. Shields granted are +15% stronger.', sigDesc: 'Medjay Guard starts every battle with a 30% HP Shield.' },
  { id: 'wpn_claws', name: 'Twin Claws of Bastet', rarity: 'epic', art: 'wpn_claws', atk: 44, hp: 80, sigFor: 'bastet',
    desc: '+44 ATK, +15% Crit Chance.', sigDesc: 'Bastet\'s Ultimate deals +25% bonus Critical DMG.' },
  { id: 'wpn_scales', name: 'Scales of Ma\'at Staff', rarity: 'legendary', art: 'wpn_scales', atk: 68, hp: 120, sigFor: 'anubis',
    desc: '+68 ATK, +120 HP. Starts battle with +1 Moxie.', sigDesc: 'Anubis executes foes below 30% HP with Scales of Ma\'at.' },
  { id: 'wpn_scepter', name: 'Solar Winged Scepter', rarity: 'mythic', art: 'wpn_scepter', atk: 98, hp: 160, sigFor: 'ra', featuredOnly: true,
    desc: '+98 ATK, +30% Ultimate DMG.', sigDesc: 'RA starts every battle with +2 Moxie.' },
  { id: 'wpn_isis_wings', name: 'Wings of Isis', rarity: 'mythic', art: 'wpn_isis_wings', atk: 88, hp: 240, sigFor: 'isis', featuredOnly: true,
    desc: '+88 ATK, +240 HP. Shields & Heals granted are +25% stronger.', sigDesc: 'Isis starts every battle with +2 Moxie & grants +15% Squad Crit DMG.' },
];
export const WEAPON_MAP = Object.fromEntries(WEAPONS.map(w => [w.id, w]));

export const SCROLLS = [
  { id: 'scr_oasis', name: 'Scroll of the Oasis', rarity: 'rare', art: 'scr_oasis',
    desc: 'Casting an Ultimate heals the wielder for 18% Max HP (+4% per Lv).' },
  { id: 'scr_sands', name: 'Scroll of Shifting Sands', rarity: 'epic', art: 'scr_sands',
    desc: 'When HP falls below 50%, grants a 35% Max HP Shield (once per battle).' },
  { id: 'scr_scarab', name: 'Scroll of the Scarab', rarity: 'legendary', art: 'scr_scarab',
    desc: 'Merging any card grants +1 extra Moxie and boosts squad ATK by +10%.' },
  { id: 'scr_eclipse', name: 'Scroll of the Sun Eclipse', rarity: 'mythic', art: 'scr_eclipse',
    desc: 'Critical hits deal +30% bonus DMG (+8% per Lv) and inflict Burn (2T).' },
];
export const SCROLL_MAP = Object.fromEntries(SCROLLS.map(s => [s.id, s]));

export const STAGES = [
  { id: '1-1', ch: 1, title: 'Courtyard Gates', gold: 180, dust: 70, ankh: 1, enemies: [
    { type: 'scarab', name: 'Tomb Scarab', el: 'duat', hp: 280, atk: 52 },
    { type: 'scarab', name: 'Tomb Scarab', el: 'duat', hp: 280, atk: 52 },
  ]},
  { id: '1-2', ch: 1, title: 'Sunlit Colonnade', gold: 220, dust: 90, ankh: 1, enemies: [
    { type: 'scarab', name: 'Tomb Scarab', el: 'duat', hp: 350, atk: 62 },
    { type: 'jackal', name: 'Cursed Jackal', el: 'flame', hp: 310, atk: 74 },
  ]},
  { id: '1-3', ch: 1, title: 'Jackal Ambush', gold: 270, dust: 115, ankh: 1, enemies: [
    { type: 'jackal', name: 'Cursed Jackal', el: 'flame', hp: 380, atk: 84 },
    { type: 'scarab', name: 'Armored Scarab', el: 'nile', hp: 440, atk: 70 },
    { type: 'jackal', name: 'Cursed Jackal', el: 'flame', hp: 380, atk: 84 },
  ]},
  { id: '1-4', ch: 1, title: 'Hall of Pillars', gold: 330, dust: 140, ankh: 1,
    waves: [
      [
        { type: 'scarab', name: 'Gilded Scarab', el: 'sun', hp: 380, atk: 76 },
        { type: 'jackal', name: 'Shadow Hound', el: 'duat', hp: 350, atk: 88 },
      ],
      [
        { type: 'scarab', name: 'Gilded Scarab', el: 'sun', hp: 480, atk: 85 },
        { type: 'jackal', name: 'Shadow Hound', el: 'duat', hp: 460, atk: 98 },
        { type: 'scarab', name: 'Gilded Scarab', el: 'sun', hp: 480, atk: 85 },
      ],
    ],
    enemies: [
      { type: 'scarab', name: 'Gilded Scarab', el: 'sun', hp: 520, atk: 85 },
      { type: 'jackal', name: 'Shadow Hound', el: 'duat', hp: 480, atk: 98 },
      { type: 'scarab', name: 'Gilded Scarab', el: 'sun', hp: 520, atk: 85 },
    ]},
  { id: '1-5', ch: 1, title: 'Sandstone Colossus', gold: 520, dust: 240, ankh: 3, isBoss: true,
    waves: [
      [
        { type: 'scarab', name: 'Temple Scarab', el: 'flame', hp: 400, atk: 76 },
        { type: 'jackal', name: 'Gate Hound', el: 'duat', hp: 380, atk: 88 },
      ],
      [
        { type: 'colossus', name: 'Sandstone Colossus', el: 'duat', hp: 1480, atk: 122, isBoss: true },
        { type: 'scarab', name: 'Temple Scarab', el: 'flame', hp: 460, atk: 78 },
      ],
    ],
    enemies: [
      { type: 'colossus', name: 'Sandstone Colossus', el: 'duat', hp: 1480, atk: 122, isBoss: true },
      { type: 'scarab', name: 'Temple Scarab', el: 'flame', hp: 460, atk: 78 },
    ]},
  { id: '2-1', ch: 2, title: 'Dusk Over Giza', gold: 450, dust: 200, ankh: 1, enemies: [
    { type: 'jackal', name: 'Dusk Jackal', el: 'duat', hp: 620, atk: 118 },
    { type: 'scarab', name: 'Obsidian Scarab', el: 'nile', hp: 720, atk: 102 },
    { type: 'jackal', name: 'Dusk Jackal', el: 'duat', hp: 620, atk: 118 },
  ]},
  { id: '2-2', ch: 2, title: 'Sunken Obelisk', gold: 540, dust: 240, ankh: 1, enemies: [
    { type: 'colossus', name: 'Stone Sentinel', el: 'sun', hp: 1150, atk: 132 },
    { type: 'jackal', name: 'Flame Hound', el: 'flame', hp: 740, atk: 138 },
  ]},
  { id: '2-3', ch: 2, title: 'Serpent\'s Approach', gold: 640, dust: 290, ankh: 2, enemies: [
    { type: 'jackal', name: 'Abyss Jackal', el: 'duat', hp: 860, atk: 148 },
    { type: 'colossus', name: 'Tomb Warden', el: 'nile', hp: 1320, atk: 135 },
    { type: 'scarab', name: 'Cursed Scarab', el: 'flame', hp: 820, atk: 125 },
  ]},
  { id: '2-4', ch: 2, title: 'Sanctum Threshold', gold: 760, dust: 350, ankh: 2,
    waves: [
      [
        { type: 'jackal', name: 'Sanctum Hound', el: 'duat', hp: 780, atk: 138 },
        { type: 'scarab', name: 'Obsidian Scarab', el: 'flame', hp: 820, atk: 128 },
      ],
      [
        { type: 'colossus', name: 'Pharaoh Golem', el: 'duat', hp: 1650, atk: 158 },
        { type: 'colossus', name: 'Pharaoh Golem', el: 'flame', hp: 1650, atk: 158 },
      ],
    ],
    enemies: [
      { type: 'colossus', name: 'Pharaoh Golem', el: 'duat', hp: 1650, atk: 158 },
      { type: 'colossus', name: 'Pharaoh Golem', el: 'flame', hp: 1650, atk: 158 },
    ]},
  { id: '2-5', ch: 2, title: 'Apophis, Chaos Serpent', gold: 1200, dust: 550, ankh: 6, isBoss: true,
    waves: [
      [
        { type: 'jackal', name: 'Fang of Apophis', el: 'flame', hp: 820, atk: 140 },
        { type: 'colossus', name: 'Chaos Sentinel', el: 'duat', hp: 1450, atk: 150 },
      ],
      [
        { type: 'apophis', name: 'Apophis, Chaos Serpent', el: 'duat', hp: 3200, atk: 188, isBoss: true },
        { type: 'jackal', name: 'Fang of Apophis', el: 'flame', hp: 920, atk: 145 },
      ],
    ],
    enemies: [
      { type: 'apophis', name: 'Apophis, Chaos Serpent', el: 'duat', hp: 3200, atk: 188, isBoss: true },
      { type: 'jackal', name: 'Fang of Apophis', el: 'flame', hp: 920, atk: 145 },
    ]},
];
export const STAGE_MAP = Object.fromEntries(STAGES.map(s => [s.id, s]));

export const BANNERS = [
  {
    id: 'featured', tag: 'FEATURED', tagCls: 'feat', name: 'Solar Sanctum',
    sub: 'Limited Mythic Rate-Up • 50/50 Guarantee',
    desc: 'Invoke Limited Mythic Sovereigns RA or ISIS. Soft pity begins at 65 pulls with guaranteed Top-Tier at 80. Classic 50/50 guarantee applies.',
    costGold: 160, usesAnkh: true, type: 'deity',
    rates: 'Base Top-Tier 1.5% • Soft Pity 65 • Hard Pity 80 • 50/50 Guarantee',
  },
  {
    id: 'featured_weapons', tag: 'SIGNATURE', tagCls: 'feat', name: 'Sovereign Armory',
    sub: 'Featured Signature Mythic Weapons Only',
    desc: 'Exclusive armory for Limited Mythic Signature Weapons (Solar Winged Scepter & Wings of Isis). Soft pity at 65, guaranteed Top-Tier at 80.',
    costGold: 160, usesAnkh: true, type: 'weapon', featuredOnly: true,
    rates: 'Base Top-Tier 1.5% • Featured Mythic Weapons Only • Hard Pity 80',
  },
  {
    id: 'permanent', tag: 'PERMANENT', tagCls: '', name: 'Temple Vault',
    sub: 'Standard Netjer Pool (No Limited Mythics)',
    desc: 'Permanent summoning sanctum featuring Common, Rare, Epic, and Legendary Egyptian Netjer. Limited Mythics are exclusive to Solar Sanctum.',
    costGold: 120, usesAnkh: false, type: 'deity', excludeMythic: true,
    rates: 'Legendary 1.5% • Epic 12.5% • Rare 34% • Common 52% • Hard Pity 80',
  },
  {
    id: 'weapons', tag: 'WEAPONS', tagCls: 'wpn', name: 'Sacred Armory',
    sub: 'Standard Weapons • Signature Synergy',
    desc: 'Forge standard Egyptian weapons (Rare–Legendary). Limited Mythic Signatures are exclusive to Sovereign Armory.',
    costGold: 140, usesAnkh: true, type: 'weapon', excludeMythic: true,
    rates: 'Legendary 1.5% • Epic 12.5% • Rare 86% • Hard Pity 80',
  },
  {
    id: 'scrolls', tag: 'SKILLS', tagCls: 'scr', name: 'Divine Scrolls',
    sub: 'Equippable Combat Blessings',
    desc: 'Unseal ancient papyrus blessing scrolls granting shields, heals, Moxie bursts, and Eclipse crit waves. Duplicate copies upgrade Lv.1→Lv.5.',
    costGold: 140, usesAnkh: true, type: 'scroll',
    rates: 'Base Top-Tier 1.5% • Epic 12.5% • Rare 86% • Hard Pity 80',
  },
];

export const SHOP_ITEMS = [
  { id: 'shop_ankh', name: 'Royal Ankh Seal ×1', desc: 'Used for all Invocation banners.', cost: 25, kind: 'ankh', amount: 1 },
  { id: 'shop_ankh_10', name: 'Royal Ankh Seal ×10', desc: 'Bundle of ten seals for a full ten-fold Invocation.', cost: 240, kind: 'ankh', amount: 10 },
  { id: 'shop_dust', name: 'Solar Essence Pouch ×250', desc: 'EXP material strictly for leveling Netjer and Weapons.', cost: 20, kind: 'dust', amount: 250 },
  { id: 'shop_gold', name: 'Solar Gold Coffer ×5,000', desc: 'Gold for leveling, Canopic enhancing, and Insight ascensions.', cost: 15, kind: 'gold', amount: 5000 },
  { id: 'shop_anubis', name: 'Anubis, Judge of Souls', desc: 'Directly recruit Legendary Anubis (or +1 Ascension Seal).', cost: 160, kind: 'deity', itemId: 'anubis' },
  { id: 'shop_scepter', name: 'Solar Winged Scepter', desc: 'Directly forge Ra\'s Mythic Signature Weapon (or +1 copy).', cost: 180, kind: 'weapon', itemId: 'wpn_scepter' },
  { id: 'shop_ra', name: 'Ra, Sun King', desc: 'Directly invoke Mythic Ra, Sun King (or +1 Ascension Seal).', cost: 260, kind: 'deity', itemId: 'ra' },
];

export const QUESTS = [
  { id: 'q_pull1',    cat: 'convening',  pts: 10, title: 'First Invocation',      desc: 'Perform 1 Invocation on any Banner.',             check: s => s.stats.pulls >= 1,                                         progress: s => ({ cur: Math.min(1, s.stats.pulls), max: 1 }),                                           gold: 240,  ankh: 2, dust: 100, amber: 80 },
  { id: 'q_clear1',   cat: 'expedition', pts: 15, title: 'Gates of Giza',         desc: 'Clear Stage 1-1 with any rating.',                check: s => (s.stageStars['1-1'] || 0) >= 1,                            progress: s => ({ cur: (s.stageStars['1-1'] || 0) >= 1 ? 1 : 0, max: 1 }),                              gold: 220,  ankh: 2, dust: 90,  amber: 120 },
  { id: 'q_merge3',   cat: 'mastery',    pts: 15, title: 'Master of Hieroglyphs', desc: 'Merge 3 Incantation Cards in battle.',            check: s => s.stats.merges >= 3,                                        progress: s => ({ cur: Math.min(3, s.stats.merges), max: 3 }),                                          gold: 260,  ankh: 2, dust: 110, amber: 80 },
  { id: 'q_lvl5',     cat: 'mastery',    pts: 15, title: 'Temple Training',       desc: 'Level any Netjer to Level 5.',                    check: s => Object.values(s.deities).some(d => d.lvl >= 5),             progress: s => ({ cur: Math.min(5, Math.max(0, ...Object.values(s.deities).map(d => d.lvl))), max: 5 }), gold: 260,  ankh: 1, dust: 120, amber: 100 },
  { id: 'q_pyramid1', cat: 'mastery',    pts: 15, title: 'First Ascension Seal',  desc: 'Awaken 1 Pyramid Seal tier using a duplicate.',   check: s => Object.values(s.deities).some(d => (d.pyramidTier || 0) >= 1), progress: s => ({ cur: Math.min(1, Math.max(0, ...Object.values(s.deities).map(d => d.pyramidTier || 0))), max: 1 }), gold: 320, ankh: 2, dust: 150, amber: 160 },
  { id: 'q_boss1',    cat: 'expedition', pts: 20, title: 'Fall of the Colossus',  desc: 'Defeat the Sandstone Colossus (Stage 1-5).',      check: s => (s.stageStars['1-5'] || 0) >= 1,                            progress: s => ({ cur: (s.stageStars['1-5'] || 0) >= 1 ? 1 : 0, max: 1 }),                              gold: 550,  ankh: 4, dust: 260, amber: 240 },
  { id: 'q_pull10',   cat: 'convening',  pts: 15, title: 'Devoted Pharaoh',       desc: 'Perform 10 total Invocations.',                   check: s => s.stats.pulls >= 10,                                        progress: s => ({ cur: Math.min(10, s.stats.pulls), max: 10 }),                                         gold: 480,  ankh: 3, dust: 200, amber: 160 },
  { id: 'q_boss2',    cat: 'expedition', pts: 25, title: 'Banisher of Apophis',   desc: 'Defeat Apophis, Chaos Serpent (Stage 2-5).',      check: s => (s.stageStars['2-5'] || 0) >= 1,                            progress: s => ({ cur: (s.stageStars['2-5'] || 0) >= 1 ? 1 : 0, max: 1 }),                              gold: 1200, ankh: 8, dust: 500, amber: 480 },
  { id: 'q_daily_battle', cat: 'daily',  pts: 10, title: 'Daily Skirmish',        desc: 'Win 1 Battle across Campaign or Star Trials.',    check: s => (s.stats.wins || 0) >= 1,                                   progress: s => ({ cur: Math.min(1, s.stats.wins || 0), max: 1 }),                                           gold: 300,  ankh: 1, dust: 150, amber: 60 },
  { id: 'q_daily_invoke', cat: 'daily',  pts: 10, title: 'Daily Offering',        desc: 'Perform 1 Invocation on any Banner.',             check: s => (s.stats.pulls || 0) >= 1,                                  progress: s => ({ cur: Math.min(1, s.stats.pulls || 0), max: 1 }),                                          gold: 200,  ankh: 0, dust: 100, amber: 80 },
  { id: 'q_trial_3',  cat: 'expedition', pts: 15, title: 'Stargazer of Kemet',    desc: 'Clear 3 Star Trial floors across Constellations.',check: s => ((s.trialProgress?.sah || s.trialFloor || 0) + (s.trialProgress?.sopdet || 0) + (s.trialProgress?.meskhetiu || 0)) >= 3, progress: s => ({ cur: Math.min(3, (s.trialProgress?.sah || s.trialFloor || 0) + (s.trialProgress?.sopdet || 0) + (s.trialProgress?.meskhetiu || 0)), max: 3 }), gold: 450, ankh: 2, dust: 220, amber: 160 },
  { id: 'q_canopic_up', cat: 'mastery',  pts: 15, title: 'Vessel Alchemist',      desc: 'Enhance any Canopic Vessel to Level 3+.',         check: s => (s.canopics || []).some(c => (c.lvl || 1) >= 3),            progress: s => ({ cur: Math.min(3, Math.max(1, ...(s.canopics || []).map(c => c.lvl || 1))), max: 3 }),     gold: 350,  ankh: 1, dust: 200, amber: 120 },
  { id: 'q_weapon_ref', cat: 'mastery',  pts: 15, title: 'Keeper of Relics',      desc: 'Own or Refine any Sacred Weapon.',                check: s => Object.keys(s.weapons || {}).length >= 1,                   progress: s => ({ cur: Math.min(1, Object.keys(s.weapons || {}).length), max: 1 }),                         gold: 400,  ankh: 1, dust: 180, amber: 120 },
];

export const OBELISK_MILESTONES = [
  { pts: 25,  label: 'Base Seal',     gold: 300,  ankh: 2, amber: 160 },
  { pts: 50,  label: 'Inner Shaft',   gold: 500,  ankh: 3, amber: 240 },
  { pts: 75,  label: 'Solar Prism',   gold: 800,  ankh: 4, amber: 320 },
  { pts: 100, label: 'Benben Crown',  gold: 1500, ankh: 6, amber: 480 },
];

export const STORY_SCENES = {
  '1-1': {
    title: 'Prologue — Dawn Over Giza',
    bg: 'bg_giza',
    lines: [
      { speaker: 'Medjay Guard', portrait: 'card_medjay', text: 'The outer seals have cracked, Pharaoh. Tomb Scarabs are spilling out from the Duat rift.' },
      { speaker: 'Lotus Priestess', portrait: 'card_lotus', text: 'Hold steady. When two matching incantations meet in your hand, their hieroglyphs fuse into a higher seal.' },
      { speaker: 'Medjay Guard', portrait: 'card_medjay', text: 'Strike their weakness to shatter their guard and build Moxie. Let us reclaim the courtyard!' },
    ],
  },
  '1-5': {
    title: 'Chapter I Finale — The Sandstone Colossus',
    bg: 'splash_medjay',
    lines: [
      { speaker: 'Lotus Priestess', portrait: 'card_lotus', text: 'Wait—the temple pillars are moving! A Sandstone Colossus guards the inner gate.' },
      { speaker: 'Medjay Guard', portrait: 'card_medjay', text: 'Its armor hardens when cornered. Watch for its Phase 2 ward at half health and break its Duat core with Sun strikes.' },
      { speaker: 'Sandstone Colossus', portrait: 'enemy_colossus', text: 'INTRUDERS OF THE SANCTUARY... TURN TO DUST.' },
    ],
  },
  '2-5': {
    title: 'Chapter II Finale — Coils of Apophis',
    bg: 'splash_ra',
    lines: [
      { speaker: 'Anubis', portrait: 'card_anubis', text: 'Beyond this threshold coils the Devourer of the Sun. Every shadow in Giza answers to its hiss.' },
      { speaker: 'RA, SUN KING', portrait: 'card_ra', text: 'Apophis rises once more to swallow the horizon. Unleash every seal and every Ultimate—dawn will not yield.' },
      { speaker: 'Apophis, Chaos Serpent', portrait: 'enemy_apophis', text: 'THE ETERNAL SUN SHALL EXTINGUISH TONIGHT!' },
    ],
  },
};
