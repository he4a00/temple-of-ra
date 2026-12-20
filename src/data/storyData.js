// =========================================================================
// TEMPLE OF RA — STORY MODE: THE VOYAGE OF THE SOLAR BARQUE
// Faithful to Ancient Egyptian mythology (Amduat, Ma'at vs. Isfet, Heka)
// =========================================================================

export const LORE_CODEX = [
  {
    id: 'kemet',
    term: 'Kemet',
    hieroglyph: '𓆎𓅓𓏏𓊖',
    subtitle: 'The Black Land',
    summary: 'The ancient Egyptians’ own name for their homeland, meaning "the Black Land" — named for the dark, fertile silt deposited each year by the inundation of the Nile, in contrast to Deshret, the Red Land of the desert.',
  },
  {
    id: 'maat',
    term: "Ma'at",
    hieroglyph: '𓆄',
    subtitle: 'Cosmic Order, Truth & Harmony',
    summary: 'Both a goddess symbolized by the ostrich feather and the foundational principle of the universe: truth, justice, balance, and the unbroken cycle of sunrise and Nile flood. Every Pharaoh and Scribe swore to uphold Ma\'at.',
  },
  {
    id: 'isfet',
    term: 'Isfet',
    hieroglyph: '𓇋𓋴𓆑𓏏',
    subtitle: 'Chaos & Unmaking',
    summary: 'The primordial opposite of Ma\'at — disorder, injustice, and the constant threat of creation dissolving back into formless darkness. Apep (Apophis) is its fiercest manifestation.',
  },
  {
    id: 'heka',
    term: 'Heka',
    hieroglyph: '𓎛𓂓𓄿',
    subtitle: 'Sacred Word-Magic',
    summary: 'In Egyptian theology, Heka was not superstition but the creative force spoken by the gods at the dawn of time. Royal Scribes (Hierogrammates) inscribed sacred cartouches to channel Heka in defense of Ma\'at.',
  },
  {
    id: 'duat',
    term: 'Duat',
    hieroglyph: '𓇼𓄿𓏏𓉐',
    subtitle: 'The Underworld & Realm of Night',
    summary: 'The vast, starlit underworld beneath the western horizon through which the sun god Ra sails each night and where departed souls travel toward the Hall of Two Truths.',
  },
  {
    id: 'amduat',
    term: 'Amduat',
    hieroglyph: '𓇋𓅓𓇌𓇼𓄿𓏏',
    subtitle: 'That Which Is in the Underworld',
    summary: 'One of Egypt\'s oldest royal funerary texts, mapping the Twelve Hours of the Night through which Ra\'s solar barque must navigate — overcoming serpents and sandbanks — so dawn may break again.',
  },
  {
    id: 'mesektet',
    term: 'Mesektet',
    hieroglyph: '𓅓𓋴𓎢𓏏𓏏𓊛',
    subtitle: 'The Night Barque of Ra',
    summary: 'At sunset, Ra transfers from his morning boat (Mandjet) onto the Mesektet — the Night Barque — sailing the subterranean Nile of the Duat defended by Bastet, Horus, and the Ennead.',
  },
  {
    id: 'medjay',
    term: 'Medjay',
    hieroglyph: '𓌳𓂝𓍑𓄿𓇌',
    subtitle: 'Guardians of the Sanctuaries',
    summary: 'Historically renowned desert scouts and elite protectors of the New Kingdom who guarded Egypt\'s borders, temples, and the sacred royal necropolises.',
  },
  {
    id: 'wedjat',
    term: 'Wedjat',
    hieroglyph: '𓂀',
    subtitle: 'The Whole Eye of Horus',
    summary: 'The healed sky-eye of Horus, revered across Kemet as the supreme emblem of protection, royal clarity, and restoration of wholeness against darkness.',
  },
  {
    id: 'khepri',
    term: 'Khepri',
    hieroglyph: '𓆣',
    subtitle: 'The Rising Sun of Dawn',
    summary: 'The scarab-aspect of Ra who rolls the newborn sun above the eastern horizon at the end of the Twelfth Hour, proving that Ma\'at has triumphed over Isfet for another day.',
  },
];

export const LORE_MAP = Object.fromEntries(LORE_CODEX.map(l => [l.id, l]));

// Story Trial Guest Resonators offered on key character debut stages if unowned
export const STORY_GUESTS = {
  '1-3': { deityId: 'bastet', lvl: 8, insight: 0, label: 'Story Guest: Bastet' },
  '1-4': { deityId: 'anubis', lvl: 10, insight: 0, label: 'Story Guest: Anubis' },
  '2-2': { deityId: 'horus',  lvl: 18, insight: 1, label: 'Story Guest: Horus' },
  '2-5': { deityId: 'ra',     lvl: 24, insight: 1, label: 'Story Guest: Ra, Sun King' },
};

/**
 * Complete 2-Chapter Story Mode Acts
 * Keys: '<stageId>' (Pre-Battle Act) and '<stageId>_post' (Post-Battle Epilogue)
 */
export const STORY_ACTS = {
  // ======================= CHAPTER I: DUSK OVER KEMET (HOURS I–VI) =======================
  '1-1': {
    id: '1-1', chapter: 1, hour: 'HOUR I', stageId: '1-1', phase: 'pre',
    title: 'Fractured Seals of Giza',
    bg: 'bg_giza',
    rewardGold: 80, rewardAnkh: 0,
    unlocksLore: ['kemet', 'maat', 'isfet', 'heka', 'medjay'],
    lines: [
      { speaker: 'Medjay Guard', side: 'left', portrait: 'card_medjay', other: 'card_lotus', text: 'Scribe of Ma\'at — look to the western horizon. The sun has fallen three hours before its time over Kemet.' },
      { speaker: 'Lotus Priestess', side: 'right', portrait: 'card_lotus', other: 'card_medjay', text: 'The temple braziers shiver without wind. A fissure of Isfet has torn open beneath the Courtyard Gates, spilling Duat scarabs onto sacred stone.' },
      { speaker: 'Medjay Guard', side: 'left', portrait: 'card_medjay', other: 'card_lotus', text: 'My bronze spear can hold the threshold, but mortal steel alone will not seal the rift. Raise your cartouches, Scribe — invoke Heka!' },
      {
        speaker: 'Scribe of Ma\'at', side: 'left', portrait: 'card_medjay', other: 'card_lotus',
        text: 'How do you answer the Medjay’s call?',
        choices: [
          {
            label: '“By the Feather of Ma\'at, our words shall hold the line.”',
            reply: { speaker: 'Lotus Priestess', side: 'right', portrait: 'card_lotus', other: 'card_medjay', text: 'Well spoken. When two matching incantations meet in your hand, their hieroglyphs fuse into a higher seal.' },
          },
          {
            label: '“Focus their Duat shells with Sun strikes — break their guard.”',
            reply: { speaker: 'Medjay Guard', side: 'left', portrait: 'card_medjay', other: 'card_lotus', text: 'Sharp instincts, Scribe. Sun counters Duat — shatter their guard and build Moxie. For Kemet!' },
          },
        ],
      },
    ],
  },
  '1-1_post': {
    id: '1-1_post', chapter: 1, hour: 'HOUR I', stageId: '1-1', phase: 'post',
    title: 'Echoes Beneath the Stone',
    bg: 'bg_giza',
    rewardGold: 60, rewardAnkh: 0,
    unlocksLore: ['duat'],
    lines: [
      { speaker: 'Lotus Priestess', side: 'right', portrait: 'card_lotus', other: 'card_medjay', text: 'The scarabs dissolve into golden ash… yet the sky above Giza remains bruised with twilight.' },
      { speaker: 'Medjay Guard', side: 'left', portrait: 'card_medjay', other: 'card_lotus', text: 'That tremor came from deeper within the colonnade. Something in the Duat is pulling the night upward. Forward, Scribe.' },
    ],
  },

  '1-2': {
    id: '1-2', chapter: 1, hour: 'HOUR II', stageId: '1-2', phase: 'pre',
    title: 'Columns of the Sun',
    bg: 'bg_giza',
    rewardGold: 80, rewardAnkh: 0,
    unlocksLore: ['kemet', 'maat'],
    lines: [
      { speaker: 'Lotus Priestess', side: 'right', portrait: 'card_lotus', other: 'card_medjay', text: 'Every pillar here bears the hymns of the morning sun. Yet the carved hieroglyphs are weeping dark sand.' },
      { speaker: 'Medjay Guard', side: 'left', portrait: 'card_medjay', other: 'card_lotus', text: 'Stay behind my shield, Priestess. More shadow-touched beasts prowl between the columns.' },
      { speaker: 'Lotus Priestess', side: 'right', portrait: 'card_lotus', other: 'card_medjay', text: 'The blue lotus blooms even in dark waters. Channel my Nile mist whenever our wounds deepen, Scribe.' },
    ],
  },
  '1-2_post': {
    id: '1-2_post', chapter: 1, hour: 'HOUR II', stageId: '1-2', phase: 'post',
    title: 'A Crimson Flash on the Eaves',
    bg: 'bg_giza',
    rewardGold: 60, rewardAnkh: 0,
    unlocksLore: [],
    lines: [
      { speaker: 'Medjay Guard', side: 'left', portrait: 'card_medjay', other: 'card_lotus', text: 'Did you see that? Golden sparks dancing across the high sandstone eaves — faster than any mortal scout.' },
      { speaker: 'Lotus Priestess', side: 'right', portrait: 'card_lotus', other: 'card_medjay', text: 'A familiar warmth… like hearth-fire and desert flame. We are no longer alone in this sanctuary.' },
    ],
  },

  '1-3': {
    id: '1-3', chapter: 1, hour: 'HOUR III', stageId: '1-3', phase: 'pre',
    title: 'The Great Cat of Heliopolis',
    bg: 'splash_bastet',
    rewardGold: 90, rewardAnkh: 0,
    unlocksLore: ['isfet', 'mesektet'],
    lines: [
      { speaker: 'Medjay Guard', side: 'left', portrait: 'card_medjay', other: 'card_bastet', text: 'Hold! Jackal Stalkers on both flanks — we are surrounded!' },
      { speaker: 'Bastet', side: 'right', portrait: 'card_bastet', other: 'card_medjay', text: 'Surrounded? By a pack of stray Isfet curs? Step aside, Medjay — you are blocking my landing.' },
      { speaker: 'Lotus Priestess', side: 'left', portrait: 'card_lotus', other: 'card_bastet', text: 'Lady Bastet! Protector of the Mesektet Barque and Blade of Bubastis!' },
      { speaker: 'Bastet', side: 'right', portrait: 'card_bastet', other: 'card_lotus', text: 'The serpent’s rot dares creep beneath the sacred Ished tree. Come, Scribe — show me how well your Heka keeps pace with my claws!' },
      {
        speaker: 'Scribe of Ma\'at', side: 'left', portrait: 'card_medjay', other: 'card_bastet',
        text: 'Bastet’s twin golden blades ignite with crimson flame.',
        choices: [
          {
            label: '“Honor to the Protector of Ra — strike at my signal!”',
            reply: { speaker: 'Bastet', side: 'right', portrait: 'card_bastet', other: 'card_medjay', text: 'Ha! A Scribe with spine. Keep the cartouches flowing and watch these shadows burn!' },
          },
          {
            label: '“Careful — their ambush carries Duat venom.”',
            reply: { speaker: 'Bastet', side: 'right', portrait: 'card_bastet', other: 'card_medjay', text: 'Then we end them before they draw breath. Ready your seals!' },
          },
        ],
      },
    ],
  },
  '1-3_post': {
    id: '1-3_post', chapter: 1, hour: 'HOUR III', stageId: '1-3', phase: 'post',
    title: 'Scent of the Underworld',
    bg: 'bg_giza',
    rewardGold: 60, rewardAnkh: 0,
    unlocksLore: [],
    lines: [
      { speaker: 'Bastet', side: 'right', portrait: 'card_bastet', other: 'card_medjay', text: 'Clean work, Scribe. Though my ears twitch — the Hall of Pillars ahead smells of myrrh and cold funerary stone.' },
      { speaker: 'Lotus Priestess', side: 'left', portrait: 'card_lotus', other: 'card_bastet', text: 'Only one Lord walks draped in the scent of Ta-Djeser… Anubis himself must be near.' },
    ],
  },

  '1-4': {
    id: '1-4', chapter: 1, hour: 'HOUR IV', stageId: '1-4', phase: 'pre',
    title: 'Keeper of the Sacred Land',
    bg: 'splash_anubis',
    rewardGold: 100, rewardAnkh: 0,
    unlocksLore: ['duat', 'maat', 'amduat'],
    lines: [
      { speaker: 'Anubis', side: 'right', portrait: 'card_anubis', other: 'card_bastet', text: 'Be still, Bastet. Lower your flames — these halls belong to the quiet dead.' },
      { speaker: 'Bastet', side: 'left', portrait: 'card_bastet', other: 'card_anubis', text: 'Inpu! You chose a dramatic hour to emerge from the Hall of Two Truths. Why are Duat creatures flooding Giza?' },
      { speaker: 'Anubis', side: 'right', portrait: 'card_anubis', other: 'card_bastet', text: 'Because the Scales of Ma\'at have trembled. Far below, in the deep hours of the Amduat, Apep coils around the river of night.' },
      { speaker: 'Anubis', side: 'right', portrait: 'card_anubis', other: 'card_lotus', text: 'Scribe of Ma\'at — your cartouches still ring true. Walk with me through these pillars; let us weigh the corrupted against the Feather.' },
    ],
  },
  '1-4_post': {
    id: '1-4_post', chapter: 1, hour: 'HOUR IV', stageId: '1-4', phase: 'post',
    title: 'Before the Inner Gate',
    bg: 'bg_giza',
    rewardGold: 70, rewardAnkh: 0,
    unlocksLore: [],
    lines: [
      { speaker: 'Anubis', side: 'right', portrait: 'card_anubis', other: 'card_medjay', text: 'Beyond this archway stands the Sandstone Colossus — once carved by Kemet\'s ancient masons to honor Ra.' },
      { speaker: 'Medjay Guard', side: 'left', portrait: 'card_medjay', other: 'card_anubis', text: 'If Isfet has hollowed its stone heart, we must put it to rest with dignity.' },
    ],
  },

  '1-5': {
    id: '1-5', chapter: 1, hour: 'HOUR VI', stageId: '1-5', phase: 'pre',
    title: 'Chapter I Finale — The Corrupted Guardian',
    bg: 'splash_medjay',
    rewardGold: 120, rewardAnkh: 1,
    unlocksLore: ['mesektet', 'isfet'],
    lines: [
      { speaker: 'Lotus Priestess', side: 'left', portrait: 'card_lotus', other: 'card_anubis', text: 'The temple pillars are trembling! The Sandstone Colossus has risen from its plinth!' },
      { speaker: 'Sandstone Colossus', side: 'right', portrait: 'enemy_colossus', other: 'card_medjay', text: 'NO MORTAL PASSES THE WESTERN THRESHOLD… TURN TO DUST.' },
      { speaker: 'Anubis', side: 'left', portrait: 'card_anubis', other: 'enemy_colossus', text: 'Its ancient oath has been twisted by Isfet. Watch for its stone Aegis at half health, Scribe — shatter its guard with Sun strikes!' },
    ],
  },
  '1-5_post': {
    id: '1-5_post', chapter: 1, hour: 'HOUR VI', stageId: '1-5', phase: 'post',
    title: 'Opening of the Western Horizon',
    bg: 'bg_apophis',
    rewardGold: 120, rewardAnkh: 1,
    unlocksLore: ['mesektet', 'amduat'],
    lines: [
      { speaker: 'Medjay Guard', side: 'left', portrait: 'card_medjay', other: 'card_anubis', text: 'Rest now, faithful sentinel of Giza. Your watch is fulfilled.' },
      { speaker: 'Anubis', side: 'right', portrait: 'card_anubis', other: 'card_bastet', text: 'The Western Gate stands open. Behold the subterranean river of the Duat — and moored upon its dark tide, the Mesektet, Ra\'s Night Barque.' },
      { speaker: 'Bastet', side: 'left', portrait: 'card_bastet', other: 'card_anubis', text: 'Six Hours of the Night have already slipped away. If we do not reach the Sanctum before the Twelfth Hour, the sun will never rise again. Board the Barque, Scribe!' },
    ],
  },

  // ======================= CHAPTER II: THE NIGHT HOURS OF THE DUAT (HOURS VII–XII) =======================
  '2-1': {
    id: '2-1', chapter: 2, hour: 'HOUR VII', stageId: '2-1', phase: 'pre',
    title: 'Boarding the Mesektet',
    bg: 'bg_apophis',
    rewardGold: 100, rewardAnkh: 0,
    unlocksLore: ['amduat', 'mesektet'],
    lines: [
      { speaker: 'Lotus Priestess', side: 'left', portrait: 'card_lotus', other: 'card_anubis', text: 'The waters beneath Kemet mirror stars no living eye has ever charted. The Mesektet glides without oar or wind.' },
      { speaker: 'Anubis', side: 'right', portrait: 'card_anubis', other: 'card_lotus', text: 'This is the Seventh Hour of the Amduat — the Cavern of Apep. Here the river narrows, and chaos tests every vessel that dares carry light.' },
      { speaker: 'Bastet', side: 'left', portrait: 'card_bastet', other: 'card_anubis', text: 'Shadows on the sandbank ahead! Keep your Heka steady, Scribe — we cut straight through!' },
    ],
  },
  '2-1_post': {
    id: '2-1_post', chapter: 2, hour: 'HOUR VII', stageId: '2-1', phase: 'post',
    title: 'A Cry Across the Starless Sky',
    bg: 'bg_apophis',
    rewardGold: 70, rewardAnkh: 0,
    unlocksLore: [],
    lines: [
      { speaker: 'Bastet', side: 'left', portrait: 'card_bastet', other: 'card_anubis', text: 'Listen… above the hiss of the Duat river. A falcon\'s cry piercing the dark!' },
      { speaker: 'Anubis', side: 'right', portrait: 'card_anubis', other: 'card_bastet', text: 'The Sky Sovereign has answered the call of Ma\'at. Horus comes to claim the prow.' },
    ],
  },

  '2-2': {
    id: '2-2', chapter: 2, hour: 'HOUR VIII', stageId: '2-2', phase: 'pre',
    title: 'The Spear at the Prow',
    bg: 'splash_horus',
    rewardGold: 110, rewardAnkh: 0,
    unlocksLore: ['wedjat', 'maat'],
    lines: [
      { speaker: 'Horus', side: 'right', portrait: 'card_horus', other: 'card_anubis', text: 'Peace to you, Inpu, and to the mortal Scribe who bears the cartouches of order.' },
      { speaker: 'Anubis', side: 'left', portrait: 'card_anubis', other: 'card_horus', text: 'Lord Horus. The sunken obelisk ahead is choked with chaos fog — even my lantern struggles to pierce it.' },
      { speaker: 'Horus', side: 'right', portrait: 'card_horus', other: 'card_anubis', text: 'No mist in the Duat can blind the Wedjat. My spear stands at the prow of the Mesektet, as it has since the First Time.' },
      {
        speaker: 'Scribe of Ma\'at', side: 'left', portrait: 'card_anubis', other: 'card_horus',
        text: 'Golden falcon wings unfurl above the bow of the Night Barque.',
        choices: [
          {
            label: '“Guide our aim, Sky Sovereign — let the Wedjat illuminate the path.”',
            reply: { speaker: 'Horus', side: 'right', portrait: 'card_horus', other: 'card_anubis', text: 'With honor, Scribe. Watch how a single falcon javelin shatters their ranks!' },
          },
          {
            label: '“Strike with Sun and Flame — leave no shadow standing.”',
            reply: { speaker: 'Horus', side: 'right', portrait: 'card_horus', other: 'card_bastet', text: 'Well commanded. Bastet, flank the left — I take the vanguard!' },
          },
        ],
      },
    ],
  },
  '2-2_post': {
    id: '2-2_post', chapter: 2, hour: 'HOUR VIII', stageId: '2-2', phase: 'post',
    title: 'Clear Skies Beneath the Earth',
    bg: 'bg_apophis',
    rewardGold: 70, rewardAnkh: 0,
    unlocksLore: [],
    lines: [
      { speaker: 'Horus', side: 'right', portrait: 'card_horus', other: 'card_medjay', text: 'The fog parts. You fight with discipline worthy of the old kingdoms, Medjay — and your Scribe\'s Heka never falters.' },
      { speaker: 'Medjay Guard', side: 'left', portrait: 'card_medjay', other: 'card_horus', text: 'To stand beside the Living Horus is an honor beyond any mortal chronicle.' },
    ],
  },

  '2-3': {
    id: '2-3', chapter: 2, hour: 'HOUR IX', stageId: '2-3', phase: 'pre',
    title: 'The Serpent’s Approach',
    bg: 'bg_apophis',
    rewardGold: 110, rewardAnkh: 0,
    unlocksLore: ['isfet'],
    lines: [
      { speaker: 'Bastet', side: 'left', portrait: 'card_bastet', other: 'card_horus', text: 'The river boils. Every brazier along the cavern wall just turned crimson — Apep knows we are close.' },
      { speaker: 'Horus', side: 'right', portrait: 'card_horus', other: 'card_bastet', text: 'It sends its vanguard to stall us until the Tenth Hour expires. Break through swiftly, Scribe!' },
    ],
  },
  '2-3_post': {
    id: '2-3_post', chapter: 2, hour: 'HOUR IX', stageId: '2-3', phase: 'post',
    title: 'Dawn Stirring in the Deep',
    bg: 'bg_apophis',
    rewardGold: 70, rewardAnkh: 0,
    unlocksLore: [],
    lines: [
      { speaker: 'Lotus Priestess', side: 'left', portrait: 'card_lotus', other: 'card_horus', text: 'Look ahead — beyond the crimson haze, a warm golden eclipse glows within the inner shrine!' },
      { speaker: 'Horus', side: 'right', portrait: 'card_horus', other: 'card_lotus', text: 'The Sovereign of the Sun stirs. We have reached the Sanctum Threshold.' },
    ],
  },

  '2-4': {
    id: '2-4', chapter: 2, hour: 'HOUR XI', stageId: '2-4', phase: 'pre',
    title: 'Threshold of the Eleventh Hour',
    bg: 'splash_ra',
    rewardGold: 120, rewardAnkh: 0,
    unlocksLore: ['maat', 'heka', 'khepri'],
    lines: [
      { speaker: 'Ra, Sun King', side: 'right', portrait: 'card_ra', other: 'card_horus', text: 'You have sailed far through the darkness, my children… and brought a mortal Scribe whose cartouches burn with true Heka.' },
      { speaker: 'Horus', side: 'left', portrait: 'card_horus', other: 'card_ra', text: 'Lord Ra! The Eleventh Hour is nearly spent. Apep\'s vanguard blocks the final gate before the Eastern Horizon.' },
      { speaker: 'Ra, Sun King', side: 'right', portrait: 'card_ra', other: 'card_horus', text: 'Every night since creation, Isfet dreams of ending the sunrise. Every night, Ma\'at answers. Clear the threshold — then we face the Serpent together.' },
    ],
  },
  '2-4_post': {
    id: '2-4_post', chapter: 2, hour: 'HOUR XI', stageId: '2-4', phase: 'post',
    title: 'The Twelfth Hour Begins',
    bg: 'bg_apophis',
    rewardGold: 80, rewardAnkh: 0,
    unlocksLore: [],
    lines: [
      { speaker: 'Anubis', side: 'left', portrait: 'card_anubis', other: 'card_ra', text: 'The final chamber opens. Apep coils across the entire river of night.' },
      { speaker: 'Ra, Sun King', side: 'right', portrait: 'card_ra', other: 'card_anubis', text: 'Ready your finest seals, Scribe of Ma\'at. The dawn of Khepri rests upon this battle.' },
    ],
  },

  '2-5': {
    id: '2-5', chapter: 2, hour: 'HOUR XII', stageId: '2-5', phase: 'pre',
    title: 'Chapter II Finale — The Twelfth Hour',
    bg: 'splash_ra',
    rewardGold: 180, rewardAnkh: 1,
    unlocksLore: ['khepri', 'maat', 'isfet'],
    lines: [
      { speaker: 'Apophis, Chaos Serpent', side: 'right', portrait: 'enemy_apophis', other: 'card_ra', text: 'AT LAST, LORD OF HELIOPOLIS… THE RIVER DRIES, THE SKY DARKENS, AND THE SUN SHALL NOT RISE!' },
      { speaker: 'Bastet', side: 'left', portrait: 'card_bastet', other: 'enemy_apophis', text: 'You hiss the same boast every night, serpent — and every night my claws answer!' },
      { speaker: 'Ra, Sun King', side: 'left', portrait: 'card_ra', other: 'enemy_apophis', text: 'Stand firm, Scribe of Ma\'at. Channel our Ultimates, shatter its coils, and call forth the morning of Khepri!' },
      {
        speaker: 'Scribe of Ma\'at', side: 'left', portrait: 'card_ra', other: 'enemy_apophis',
        text: 'The Sacred Cartouches blaze with golden light in your hand.',
        choices: [
          {
            label: '“By Ma\'at and the Ennead — let the Eternal Sun rise!”',
            reply: { speaker: 'Ra, Sun King', side: 'left', portrait: 'card_ra', other: 'enemy_apophis', text: 'When my wings unfurl, no shadow in Egypt can endure. Strike!' },
          },
          {
            label: '“Every seal, every Ultimate — cast Apep back into the abyss!”',
            reply: { speaker: 'Horus', side: 'left', portrait: 'card_horus', other: 'enemy_apophis', text: 'For Kemet! For the Dawn!' },
          },
        ],
      },
    ],
  },
  '2-5_post': {
    id: '2-5_post', chapter: 2, hour: 'DAWN OF KHEPRI', stageId: '2-5', phase: 'post',
    title: 'Epilogue — Sunrise Over Kemet',
    bg: 'bg_giza',
    rewardGold: 240, rewardAnkh: 2,
    unlocksLore: ['khepri', 'kemet', 'maat'],
    lines: [
      { speaker: 'Anubis', side: 'left', portrait: 'card_anubis', other: 'card_ra', text: 'Apep recedes into the unmade dark. The Scales of Ma\'at stand level once more.' },
      { speaker: 'Lotus Priestess', side: 'left', portrait: 'card_lotus', other: 'card_ra', text: 'Look above the Giza pyramids — the Eastern Horizon breaks gold! Khepri rolls the newborn sun across the sky!' },
      { speaker: 'Horus', side: 'right', portrait: 'card_horus', other: 'card_bastet', text: 'The Two Lands breathe in peace. Yet remember, Scribe — the Night Barque sails again at every sunset.' },
      { speaker: 'Ra, Sun King', side: 'right', portrait: 'card_ra', other: 'card_medjay', text: 'Your name is now inscribed upon the eternal ledger of the Sanctuary, Scribe of Ma\'at. Walk in my radiance — for Kemet endures.' },
    ],
  },
};

export const STORY_ACT_LIST = Object.values(STORY_ACTS);
