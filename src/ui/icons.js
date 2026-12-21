// =========================================================================
// TEMPLE OF RA — BESPOKE EGYPTIAN VECTOR ICON & EMBLEM LIBRARY
// Razor-sharp inline SVGs designed for 12–28px HUD, card, and nav badges
// =========================================================================

const WRAP = (size, inner, cls = '') =>
  `<svg class="ra-ico ${cls}" viewBox="0 0 24 24" width="${size}" height="${size}" fill="none" aria-hidden="true">${inner}</svg>`;

/**
 * 4 Sacred Element Crests (Sun, Duat, Nile, Flame)
 */
export function elementIcon(elId, size = 14) {
  switch (elId) {
    case 'sun':
      return WRAP(size, `
        <circle cx="12" cy="12" r="4.2" fill="currentColor"/>
        <circle cx="12" cy="12" r="6.8" stroke="currentColor" stroke-width="1.2" opacity="0.6"/>
        <path d="M12 1.8l1.2 3.2h-2.4L12 1.8zm0 20.4l-1.2-3.2h2.4L12 22.2zM1.8 12l3.2-1.2v2.4L1.8 12zm20.4 0l-3.2 1.2v-2.4L22.2 12z" fill="currentColor"/>
        <path d="M4.8 4.8l2.7 1.4-1.3 1.3-1.4-2.7zm14.4 14.4l-2.7-1.4 1.3-1.3 1.4 2.7zm0-14.4l-1.4 2.7-1.3-1.3 2.7-1.4zM4.8 19.2l1.4-2.7 1.3 1.3-2.7 1.4z" fill="currentColor" opacity="0.85"/>
      `, 'el-ico el-ico-sun');
    case 'duat':
      return WRAP(size, `
        <path d="M15.8 3.6A8.6 8.6 0 1 0 20.4 16a7 7 0 0 1-8.4-9.8 7 7 0 0 1 3.8-2.6z" fill="currentColor" opacity="0.92"/>
        <path d="M16.8 5.2l.8 2.2 2.2.8-2.2.8-.8 2.2-.8-2.2-2.2-.8 2.2-.8.8-2.2z" fill="currentColor"/>
        <circle cx="11" cy="13.5" r="1.1" fill="#0d0a07" opacity="0.65"/>
      `, 'el-ico el-ico-duat');
    case 'nile':
      return WRAP(size, `
        <path d="M12 3.2c2.2 3.1 3.4 6 3.4 8.5 0 2-1.5 3.3-3.4 3.3s-3.4-1.3-3.4-3.3c0-2.5 1.2-5.4 3.4-8.5z" fill="currentColor"/>
        <path d="M7.2 13.8C5.2 11.7 4.2 9.4 4.4 7c2.1.8 3.6 2.5 4.2 4.6M16.8 13.8c2-2.1 3-4.4 2.8-6.8-2.1.8-3.6 2.5-4.2 4.6" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>
        <path d="M3.2 18.2c2.2-1.5 4.4-1.5 6.6 0 2.2 1.5 4.4 1.5 6.6 0 1.6-1.1 3.2-1.4 4.4-.9" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/>
        <path d="M5.5 21.1c2-1.1 4-1.1 6 0 2 1.1 4 1.1 6 0" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" opacity="0.7"/>
      `, 'el-ico el-ico-nile');
    case 'flame':
      return WRAP(size, `
        <path d="M12.4 2.2c.6 3.4-2.5 5.4-2.5 8.1 0 1.4 1 2.4 2.2 2.4 1.5 0 2.5-1.4 2.3-3.4 2.4 1.8 4.1 4.5 4.1 7.4 0 3.2-2.8 5.3-6.5 5.3-3.8 0-6.5-2.3-6.5-5.8 0-3.3 2.3-6.1 4.6-8.4 1.1-1.1 2-2.6 2.3-5.6z" fill="currentColor"/>
        <path d="M12 14.2c1.4 1.2 2.2 2.4 2.2 3.7 0 1.3-1 2.2-2.2 2.2s-2.2-.9-2.2-2.2c0-1.3.8-2.5 2.2-3.7z" fill="#0d0a07" opacity="0.5"/>
      `, 'el-ico el-ico-flame');
    default:
      return WRAP(size, `<polygon points="12,2 22,12 12,22 2,12" fill="currentColor"/>`, 'el-ico');
  }
}

/**
 * 4 Deity Role Emblems (Vanguard, Priest, Striker, Mystic)
 */
export function roleIcon(role, size = 13) {
  switch (role) {
    case 'Vanguard':
      return WRAP(size, `
        <path d="M12 2.5L4.5 5.4v6.2c0 4.6 3.1 8.1 7.5 9.9 4.4-1.8 7.5-5.3 7.5-9.9V5.4L12 2.5z" stroke="currentColor" stroke-width="1.7" fill="currentColor" fill-opacity="0.16"/>
        <path d="M12 6.5v10M8.8 10.2h6.4" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>
      `, 'role-ico');
    case 'Priest':
      return WRAP(size, `
        <circle cx="12" cy="7.2" r="3.4" stroke="currentColor" stroke-width="1.7" fill="currentColor" fill-opacity="0.15"/>
        <path d="M12 10.6v10.2M7.5 14h9" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>
        <path d="M9.5 20.8h5" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" opacity="0.7"/>
      `, 'role-ico');
    case 'Striker':
      return WRAP(size, `
        <path d="M19.5 4.5l-4.2 1.2-6.8 6.8-2.3-.5-1.7 1.7 3.2 1.4 1.4 3.2 1.7-1.7-.5-2.3 6.8-6.8 2.4-3z" fill="currentColor" fill-opacity="0.2" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/>
        <path d="M5.5 18.5l2.8-2.8" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
      `, 'role-ico');
    case 'Mystic':
      return WRAP(size, `
        <path d="M2.5 12s3.8-5.5 9.5-5.5S21.5 12 21.5 12s-3.8 5.5-9.5 5.5S2.5 12 2.5 12z" stroke="currentColor" stroke-width="1.6" fill="currentColor" fill-opacity="0.14"/>
        <circle cx="12" cy="12" r="2.6" fill="currentColor"/>
        <path d="M12 17.5v3.2M15.5 16.5l2.2 2.6" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/>
      `, 'role-ico');
    default:
      return WRAP(size, `<circle cx="12" cy="12" r="5" stroke="currentColor" stroke-width="1.6"/>`, 'role-ico');
  }
}

/**
 * 5 Tarot Card Center Medallion Emblems (Strike, AoE, Heal, Ward, Ultimate)
 */
export function skillEmblemSvg(type, target, isUlt) {
  if (isUlt) {
    return WRAP(17, `
      <circle cx="12" cy="12" r="4" fill="currentColor"/>
      <path d="M2.5 12c2.5-3.2 5.2-4 7-3.2M21.5 12c-2.5-3.2-5.2-4-7-3.2M3.5 15c2.2-1.8 4.6-2.2 6.2-1.6M20.5 15c-2.2-1.8-4.6-2.2-6.2-1.6" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>
      <path d="M12 2.2v3.2M12 18.6v3.2" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>
    `, 'med-ico ult');
  }
  if (type === 'heal') {
    return WRAP(15, `
      <path d="M12 3.2c3 4 5.5 7.4 5.5 10.6a5.5 5.5 0 0 1-11 0c0-3.2 2.5-6.6 5.5-10.6z" stroke="currentColor" stroke-width="1.7" fill="currentColor" fill-opacity="0.18"/>
      <path d="M12 10.2v5.6M9.2 13h5.6" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>
    `, 'med-ico');
  }
  if (type === 'buff') {
    return WRAP(15, `
      <path d="M12 3l7 3v5.4c0 4.4-2.9 7.8-7 9.6-4.1-1.8-7-5.2-7-9.6V6l7-3z" stroke="currentColor" stroke-width="1.7" fill="currentColor" fill-opacity="0.18"/>
      <polygon points="12,8 15,12 12,16 9,12" fill="currentColor"/>
    `, 'med-ico');
  }
  if (target === 'all') {
    return WRAP(15, `
      <polygon points="12,2.5 14.4,9.6 21.5,12 14.4,14.4 12,21.5 9.6,14.4 2.5,12 9.6,9.6" fill="currentColor" fill-opacity="0.22" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/>
      <circle cx="12" cy="12" r="2.2" fill="currentColor"/>
    `, 'med-ico');
  }
  return WRAP(15, `
    <path d="M19.5 4.5l-9.5 9.5M14 4.5h5.5V10M5 19l4.5-4.5M7 12.5l4.5 4.5" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>
  `, 'med-ico');
}

/**
 * Combat, Boss, Navigation & Action Micro-Icons
 */
export function uiIcon(kind, size = 14) {
  switch (kind) {
    case 'boss':
      return WRAP(size, `
        <path d="M3.5 17.5L5.5 8l4 3.5L12 5l2.5 6.5 4-3.5 2 9.5H3.5z" fill="currentColor" fill-opacity="0.24" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/>
        <path d="M4.5 20h15" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/>
      `, 'ui-ico boss');
    case 'battle':
      return WRAP(size, `
        <path d="M5 19l14-14M14 5h5v5M19 19L5 5M10 5H5v5" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>
      `, 'ui-ico battle');
    case 'adv':
      return WRAP(size, `
        <path d="M12 4l7 7h-4.5v9h-5v-9H5l7-7z" fill="currentColor"/>
      `, 'ui-ico adv');
    case 'star':
      return WRAP(size, `
        <path d="M12 2.4l2.7 5.8 6.3.8-4.6 4.4 1.2 6.2L12 16.5l-5.6 3.1 1.2-6.2L3 9l6.3-.8L12 2.4z" fill="currentColor"/>
      `, 'ui-ico star');
    case 'star_empty':
      return WRAP(size, `
        <path d="M12 2.4l2.7 5.8 6.3.8-4.6 4.4 1.2 6.2L12 16.5l-5.6 3.1 1.2-6.2L3 9l6.3-.8L12 2.4z" stroke="currentColor" stroke-width="1.5" opacity="0.45"/>
      `, 'ui-ico star-empty');
    case 'settings':
      return WRAP(size, `
        <circle cx="12" cy="12" r="3.2" stroke="currentColor" stroke-width="1.7"/>
        <path d="M12 2.5v2.6M12 18.9v2.6M2.5 12h2.6M18.9 12h2.6M5.3 5.3l1.8 1.8M16.9 16.9l1.8 1.8M18.7 5.3l-1.8 1.8M7.1 16.9l-1.8 1.8" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/>
      `, 'ui-ico');
    case 'eye':
      return WRAP(size, `
        <path d="M2.2 12s3.7-6 9.8-6 9.8 6 9.8 6-3.7 6-9.8 6-9.8-6-9.8-6z" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/>
        <circle cx="12" cy="12" r="2.7" stroke="currentColor" stroke-width="1.6"/>
        <circle cx="12" cy="12" r="1.05" fill="currentColor"/>
      `, 'ui-ico eye');
    case 'target':
      return WRAP(size, `
        <circle cx="12" cy="12" r="7.5" stroke="currentColor" stroke-width="1.5"/>
        <circle cx="12" cy="12" r="2.2" fill="currentColor"/>
        <path d="M12 2.2v3M12 18.8v3M2.2 12h3M18.8 12h3" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>
      `, 'ui-ico target');
    case 'brand':
      return WRAP(size, `
        <circle cx="12" cy="12" r="3.6" fill="#f0d38c"/>
        <circle cx="12" cy="12" r="5.6" stroke="#c99a42" stroke-width="1.2"/>
        <path d="M1.5 11.2c3-2.6 5.6-3.2 7.2-2.2M22.5 11.2c-3-2.6-5.6-3.2-7.2-2.2M2.8 14.6c2.6-1.6 5-2 6.4-1.3M21.2 14.6c-2.6-1.6-5-2-6.4-1.3" stroke="#c99a42" stroke-width="1.5" stroke-linecap="round"/>
        <path d="M12 2.5v2.4M12 19.1v2.4" stroke="#f0d38c" stroke-width="1.4" stroke-linecap="round"/>
      `, 'brand-svg');
    default:
      return '';
  }
}

export function renderStars(filled, total = 3, size = 12) {
  let out = '';
  for (let i = 0; i < total; i++) {
    out += uiIcon(i < filled ? 'star' : 'star_empty', size);
  }
  return `<span class="star-row">${out}</span>`;
}

/**
 * Bespoke Obelisk of Favor Milestone Icons (25 / 50 / 75 / 100)
 */
export function obeliskMilestoneIcon(pts, size = 26) {
  switch (pts) {
    case 25:
      // Royal Cartouche Seal with carved winged scarab crest
      return WRAP(size, `
        <rect x="7" y="2.8" width="10" height="16.4" rx="5" stroke="currentColor" stroke-width="1.5" fill="currentColor" fill-opacity="0.16"/>
        <path d="M5.2 21h13.6" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/>
        <ellipse cx="12" cy="11.2" rx="2.6" ry="3.3" fill="currentColor"/>
        <path d="M9.6 10.6L5.5 9.2M14.4 10.6l4.1-1.4M9.8 12.6L6.4 13.8M14.2 12.6l3.4 1.2" stroke="currentColor" stroke-width="1.25" stroke-linecap="round"/>
        <circle cx="12" cy="6.6" r="1.2" fill="currentColor"/>
      `, 'ob-svg ob-svg-25');
    case 50:
      // Carved Egyptian Obelisk Pillar with Ankh keystone & sun rays
      return WRAP(size, `
        <path d="M12 2.2l3.1 4.2v13.2H8.9V6.4L12 2.2z" fill="currentColor" fill-opacity="0.18" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/>
        <path d="M6.5 21.2h11M8.2 19.6h7.6" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>
        <circle cx="12" cy="10.4" r="1.5" stroke="currentColor" stroke-width="1.25"/>
        <path d="M12 11.9v4.2M10.4 13.3h3.2" stroke="currentColor" stroke-width="1.25" stroke-linecap="round"/>
        <path d="M5.2 5.2l1.8.8M18.8 5.2l-1.8.8" stroke="currentColor" stroke-width="1.25" stroke-linecap="round" opacity="0.8"/>
      `, 'ob-svg ob-svg-50');
    case 75:
      // Faceted Egyptian Solar Prism Crystal framed by twin falcon wings
      return WRAP(size, `
        <polygon points="12,2.6 16.5,12 12,21.4 7.5,12" fill="currentColor" fill-opacity="0.24" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/>
        <path d="M12 2.6v18.8M7.5 12h9" stroke="currentColor" stroke-width="1.15" opacity="0.72"/>
        <path d="M7.8 9.2L2.4 7.4l2.2 3.2-2 1.2 4.6 1.4M16.2 9.2l5.4-1.8-2.2 3.2 2 1.2-4.6 1.4" stroke="currentColor" stroke-width="1.35" stroke-linecap="round" stroke-linejoin="round"/>
        <circle cx="12" cy="12" r="1.8" fill="currentColor"/>
      `, 'ob-svg ob-svg-75');
    case 100:
    default:
      // Imperial Golden Benben Pyramidion Crown with radiant Sun-Disc & Uraeus rays
      return WRAP(size, `
        <circle cx="12" cy="6.2" r="3" fill="currentColor"/>
        <path d="M12 1.6v1.4M6.8 3.6l1 1.1M17.2 3.6l-1 1.1M4.2 7.2l1.5-.3M19.8 7.2l-1.5-.3" stroke="currentColor" stroke-width="1.35" stroke-linecap="round"/>
        <path d="M12 8.8l8.8 11.8H3.2L12 8.8z" fill="currentColor" fill-opacity="0.24" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/>
        <path d="M7.8 15.2h8.4M12 10.6v10" stroke="currentColor" stroke-width="1.2" opacity="0.75"/>
        <path d="M2.6 21.8h18.8" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>
      `, 'ob-svg ob-svg-100');
  }
}

/**
 * Bespoke Egyptian Sekhem Power Scepter (replaces raw Unicode hieroglyphs)
 */
export function sekhemIcon(size = 15) {
  return WRAP(size, `
    <circle cx="12" cy="6.2" r="3.8" stroke="currentColor" stroke-width="1.35" opacity="0.55"/>
    <path d="M9.6 6.2L12 2.4l2.4 3.8v4.2a2.4 2.4 0 0 1-4.8 0V6.2z" fill="currentColor" fill-opacity="0.28" stroke="currentColor" stroke-width="1.45" stroke-linejoin="round"/>
    <path d="M12 12.8v9M9.2 15h5.6M10 21.4h4" stroke="currentColor" stroke-width="1.65" stroke-linecap="round"/>
    <path d="M5.5 6.2h2M16.5 6.2h2" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" opacity="0.75"/>
  `, 'sekhem-svg');
}

/**
 * Bespoke Carved Egyptian Insight Gem Pip (I1 - I3)
 */
export function insightGemIcon(lit = false, size = 13) {
  return WRAP(size, lit
    ? `
      <polygon points="12,1.8 20.2,12 12,22.2 3.8,12" fill="currentColor" fill-opacity="0.32" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/>
      <polygon points="12,6.2 15.8,12 12,17.8 8.2,12" fill="currentColor"/>
    `
    : `
      <polygon points="12,2.4 19.6,12 12,21.6 4.4,12" stroke="currentColor" stroke-width="1.45" opacity="0.45" stroke-linejoin="round"/>
      <circle cx="12" cy="12" r="1.4" fill="currentColor" opacity="0.35"/>
    `, `ins-gem-svg ${lit ? 'lit' : 'unlit'}`);
}

/**
 * 4 Bespoke Egyptian Canopic Jar Vessel Silhouettes
 */
export function canopicSlotIcon(slot, size = 18) {
  switch (slot) {
    case 'imsety':
      // Human-headed Life Vessel (tall royal jar + crown lid)
      return WRAP(size, `
        <path d="M8.5 9.2h7l1.3 11.4H7.2l1.3-11.4z" fill="currentColor" fill-opacity="0.2" stroke="currentColor" stroke-width="1.45" stroke-linejoin="round"/>
        <path d="M8.2 9.2c0-2.8 1.7-5.6 3.8-5.6s3.8 2.8 3.8 5.6H8.2z" fill="currentColor" fill-opacity="0.36" stroke="currentColor" stroke-width="1.4"/>
        <path d="M9.8 13.5h4.4M12 11.6v4.6" stroke="currentColor" stroke-width="1.3" stroke-linecap="round"/>
        <path d="M6.2 21.2h11.6" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>
      `, 'canopic-svg c-imsety');
    case 'hapi':
      // Baboon-headed Breath Vessel (broad shoulders + solar crest)
      return WRAP(size, `
        <path d="M7.8 9.6h8.4l-1.2 11H9l-1.2-11z" fill="currentColor" fill-opacity="0.2" stroke="currentColor" stroke-width="1.45" stroke-linejoin="round"/>
        <path d="M7.2 9.6c.4-3.2 2.2-5 4.8-5s4.4 1.8 4.8 5H7.2z" fill="currentColor" fill-opacity="0.36" stroke="currentColor" stroke-width="1.4"/>
        <circle cx="12" cy="3.6" r="1.4" fill="currentColor"/>
        <path d="M9.4 14.5c1.6-1 3.6-1 5.2 0" stroke="currentColor" stroke-width="1.3" stroke-linecap="round"/>
        <path d="M6.5 21.2h11" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>
      `, 'canopic-svg c-hapi');
    case 'duamutef':
      // Jackal-headed Wrath Vessel (pointed ears silhouette)
      return WRAP(size, `
        <path d="M8.5 9.8h7l1.2 10.8H7.3l1.2-10.8z" fill="currentColor" fill-opacity="0.2" stroke="currentColor" stroke-width="1.45" stroke-linejoin="round"/>
        <path d="M8.2 9.8L9.6 2.6l2.4 4.2 2.4-4.2 1.4 7.2H8.2z" fill="currentColor" fill-opacity="0.38" stroke="currentColor" stroke-width="1.35" stroke-linejoin="round"/>
        <polygon points="12,12 14.6,15 12,18 9.4,15" fill="currentColor" fill-opacity="0.65"/>
        <path d="M6.2 21.2h11.6" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>
      `, 'canopic-svg c-duamutef');
    case 'qebehsenuef':
    default:
      // Falcon-headed Mastery Vessel (winged crest lid)
      return WRAP(size, `
        <path d="M8.4 9.8h7.2l-1 10.8H9.4L8.4 9.8z" fill="currentColor" fill-opacity="0.2" stroke="currentColor" stroke-width="1.45" stroke-linejoin="round"/>
        <path d="M5 7.4l4.2-.8L12 3.2l2.8 3.4L19 7.4l-2.6 2.4H7.6L5 7.4z" fill="currentColor" fill-opacity="0.36" stroke="currentColor" stroke-width="1.35" stroke-linejoin="round"/>
        <circle cx="12" cy="14.6" r="2.1" stroke="currentColor" stroke-width="1.3"/>
        <circle cx="12" cy="14.6" r="0.8" fill="currentColor"/>
        <path d="M6.5 21.2h11" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>
      `, 'canopic-svg c-qebehsenuef');
  }
}

/**
 * Bespoke Mini Icons for the 8 Combat Attributes
 */
export function statIcon(key, size = 13) {
  switch (key) {
    case 'hp':
    case 'hpPct':
      return WRAP(size, `<path d="M12 20.5s-7-4.5-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10.5c0 5.5-7 10-7 10z" fill="currentColor" fill-opacity="0.28" stroke="currentColor" stroke-width="1.5"/>`, 'stat-svg');
    case 'atk':
    case 'atkPct':
      return WRAP(size, `<path d="M19.5 4.5l-9.5 9.5M14 4.5h5.5V10M5 19l4.5-4.5M7 12.5l4.5 4.5" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/>`, 'stat-svg');
    case 'def':
    case 'defPct':
      return WRAP(size, `<path d="M12 2.8l7 2.8v5.6c0 4.6-3 8.1-7 10-4-1.9-7-5.4-7-10V5.6l7-2.8z" fill="currentColor" fill-opacity="0.25" stroke="currentColor" stroke-width="1.5"/>`, 'stat-svg');
    case 'crit':
      return WRAP(size, `<polygon points="12,2.5 14.5,9.5 21.5,12 14.5,14.5 12,21.5 9.5,14.5 2.5,12 9.5,9.5" fill="currentColor"/>`, 'stat-svg');
    case 'critDmg':
      return WRAP(size, `<path d="M13 2.2L4.8 13h5.6l-1.4 8.8L19.2 11h-5.6L13 2.2z" fill="currentColor" fill-opacity="0.3" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"/>`, 'stat-svg');
    case 'elemDmg':
      return WRAP(size, `<circle cx="12" cy="12" r="4" fill="currentColor"/><circle cx="12" cy="12" r="8" stroke="currentColor" stroke-width="1.4" stroke-dasharray="3 2.5"/>`, 'stat-svg');
    case 'breakEff':
      return WRAP(size, `<path d="M4.5 12L12 3.5l7.5 8.5L12 20.5 4.5 12z" stroke="currentColor" stroke-width="1.5" fill="currentColor" fill-opacity="0.2"/><path d="M9.5 9.5l5 5M14.5 9.5l-2 2.5" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>`, 'stat-svg');
    case 'effPotency':
      return WRAP(size, `<path d="M12 3c3.2 4.5 6 7.8 6 11a6 6 0 0 1-12 0c0-3.2 2.8-6.5 6-11z" fill="currentColor" fill-opacity="0.28" stroke="currentColor" stroke-width="1.5"/>`, 'stat-svg');
    default:
      return WRAP(size, `<polygon points="12,3 20,12 12,21 4,12" fill="currentColor"/>`, 'stat-svg');
  }
}

/**
 * Bespoke Egyptian Cartouche Padlock (locked / unlocked)
 */
export function lockIcon(locked = false, size = 12) {
  return locked
    ? WRAP(size, `
        <path d="M7.5 10.5V7.8a4.5 4.5 0 0 1 9 0v2.7" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>
        <rect x="5" y="10.2" width="14" height="10.5" rx="2.5" fill="currentColor" fill-opacity="0.28" stroke="currentColor" stroke-width="1.6"/>
        <circle cx="12" cy="14.6" r="1.4" fill="currentColor"/>
        <path d="M12 16v2.1" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>
      `, 'ui-ico lock-ico is-locked')
    : WRAP(size, `
        <path d="M7.5 10.5V7.8a4.5 4.5 0 0 1 8.4-2.2" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/>
        <rect x="5" y="10.2" width="14" height="10.5" rx="2.5" fill="currentColor" fill-opacity="0.1" stroke="currentColor" stroke-width="1.5"/>
        <circle cx="12" cy="14.8" r="1.2" fill="currentColor" opacity="0.75"/>
      `, 'ui-ico lock-ico');
}

/**
 * Gilded Egyptian Solar Star (replaces raw ★ and ✦ symbols)
 */
export function starIcon(size = 11, filled = true) {
  return WRAP(size, filled
    ? `<polygon points="12,2 14.6,9.2 22,12 14.6,14.8 12,22 9.4,14.8 2,12 9.4,9.2" fill="currentColor"/>`
    : `<polygon points="12,2.5 14.4,9.4 21.5,12 14.4,14.6 12,21.5 9.6,14.6 2.5,12 9.6,9.4" stroke="currentColor" stroke-width="1.5" fill="none"/>`,
    'ui-ico star-svg'
  );
}

/**
 * Rarity Star Strip Helper (3★ rare, 4★ epic, 5★ legendary)
 */
export function rarityStarsHtml(rarity, size = 11) {
  const n = rarity === 'legendary' ? 5 : (rarity === 'epic' ? 4 : 3);
  return `<span class="hsr-stars-svg r-${rarity}" aria-label="${n} stars">${starIcon(size, true).repeat(n)}</span>`;
}

/**
 * Egyptian Alchemy Shatter / Salvage Icon
 */
export function salvageIcon(size = 12) {
  return WRAP(size, `
    <path d="M5 7h14M9.5 7V4.8h5V7M7.2 7l1 12.6a1.5 1.5 0 0 0 1.5 1.4h4.6a1.5 1.5 0 0 0 1.5-1.4L16.8 7" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M10.5 11.2v5.4M13.5 11.2v5.4" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" opacity="0.8"/>
  `, 'ui-ico salvage-ico');
}

/**
 * Crisp Gilded Checkmark (replaces raw ✓)
 */
export function checkIcon(size = 11) {
  return WRAP(size, `<path d="M4.5 12.6l5 5 10-10.4" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>`, 'ui-ico check-ico');
}

/**
 * Custom Egyptian Patron Path Emblems for The Duat Labyrinth
 */
export function labyrinthPathIcon(pathId, size = 18) {
  switch (pathId) {
    case 'ra':
      return WRAP(size, `
        <circle cx="12" cy="12" r="4.6" fill="currentColor" fill-opacity="0.32" stroke="currentColor" stroke-width="1.6"/>
        <path d="M12 2.2v3.1M12 18.7v3.1M2.2 12h3.1M18.7 12h3.1M5.1 5.1l2.2 2.2M16.7 16.7l2.2 2.2M18.9 5.1l-2.2 2.2M7.3 16.7l-2.2 2.2" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>
      `, 'lab-path-svg');
    case 'thoth':
      return WRAP(size, `
        <path d="M6 4h11.5a2 2 0 0 1 2 2v12.5a1.5 1.5 0 0 1-1.5 1.5H6.5A2.5 2.5 0 0 1 4 17.5V6a2 2 0 0 1 2-2z" fill="currentColor" fill-opacity="0.16" stroke="currentColor" stroke-width="1.6"/>
        <path d="M8.5 9h7M8.5 12.5h5.5M8.5 16h4" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>
        <circle cx="17" cy="16" r="1.2" fill="currentColor"/>
      `, 'lab-path-svg');
    case 'anubis':
      return WRAP(size, `
        <path d="M12 3.5v16.5M8.5 20h7M5.5 7.5h13" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>
        <path d="M5.5 7.5L3.4 13h4.2L5.5 7.5zM18.5 7.5L16.4 13h4.2l-2.1-5.5z" fill="currentColor" fill-opacity="0.28" stroke="currentColor" stroke-width="1.3" stroke-linejoin="round"/>
        <circle cx="12" cy="4.2" r="1.6" fill="currentColor"/>
      `, 'lab-path-svg');
    case 'sekhmet':
      return WRAP(size, `
        <path d="M12 2.8c2.6 4.2 6.8 6.4 6.8 11.4a6.8 6.8 0 0 1-13.6 0c0-3 1.7-5.6 3.5-7.4-.2 1.9.6 3.1 1.7 3.7.3-2.6.8-5.1 1.6-7.7z" fill="currentColor" fill-opacity="0.3" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/>
        <path d="M12 12.2c1.2 1.5 2.4 2.5 2.4 4.2a2.4 2.4 0 0 1-4.8 0c0-1.4 1.1-2.8 2.4-4.2z" fill="currentColor"/>
      `, 'lab-path-svg');
    case 'khnum':
      return WRAP(size, `
        <path d="M12 2.8l7.5 3.1v6.2c0 4.4-3.1 7.8-7.5 9.4-4.4-1.6-7.5-5-7.5-9.4V5.9L12 2.8z" fill="currentColor" fill-opacity="0.22" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/>
        <path d="M12 7.2v9.6M8.2 11h7.6" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/>
      `, 'lab-path-svg');
    default:
      return WRAP(size, `<polygon points="12,3 20,12 12,21 4,12" fill="currentColor"/>`, 'lab-path-svg');
  }
}

/**
 * Custom Egyptian Map Chamber Icons for The Duat Labyrinth
 */
export function labyrinthNodeIcon(type, size = 18) {
  switch (type) {
    case 'combat':
      return WRAP(size, `
        <path d="M5 19l11.5-11.5M14.5 5l4.5 4.5M4.5 14.5l5 5M19 19L7.5 7.5M5 9.5L9.5 5" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/>
      `, 'lab-node-svg');
    case 'elite':
      return WRAP(size, `
        <path d="M4.5 17.5h15l-1.5-9.5-3.8 3.2L12 6.2l-2.2 5-3.8-3.2-1.5 9.5z" fill="currentColor" fill-opacity="0.28" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/>
        <circle cx="12" cy="4.2" r="1.3" fill="currentColor"/>
      `, 'lab-node-svg');
    case 'event':
      return WRAP(size, `
        <path d="M12 3.5v17M7.5 20.5h9M5 8.5h14M5 8.5l-2 5h4l-2-5zM19 8.5l-2 5h4l-2-5z" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>
      `, 'lab-node-svg');
    case 'merchant':
      return WRAP(size, `
        <ellipse cx="12" cy="13" rx="5.2" ry="6.2" fill="currentColor" fill-opacity="0.25" stroke="currentColor" stroke-width="1.6"/>
        <path d="M12 6.8v12.4M7 10.5l-2.8-2M17 10.5l2.8-2M6.8 15l-3 1.4M17.2 15l3 1.4" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>
      `, 'lab-node-svg');
    case 'oasis':
      return WRAP(size, `
        <path d="M12 5.2c2.2 3.3 2.9 6.6 0 11.4-2.9-4.8-2.2-8.1 0-11.4z" fill="currentColor" fill-opacity="0.32" stroke="currentColor" stroke-width="1.5"/>
        <path d="M12 16.6c-3.8-.5-6.6-2.9-7.4-6.4 3.2.5 5.6 2.1 7.4 6.4zM12 16.6c3.8-.5 6.6-2.9 7.4-6.4-3.2.5-5.6 2.1-7.4 6.4z" fill="currentColor" fill-opacity="0.18" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/>
      `, 'lab-node-svg');
    case 'boss':
      return WRAP(size, `
        <path d="M2.8 12s3.7-6 9.2-6 9.2 6 9.2 6-3.7 6-9.2 6-9.2-6-9.2-6z" fill="currentColor" fill-opacity="0.2" stroke="currentColor" stroke-width="1.6"/>
        <path d="M12 8.2L13.5 12 12 15.8 10.5 12 12 8.2z" fill="currentColor"/>
      `, 'lab-node-svg');
    default:
      return WRAP(size, `<circle cx="12" cy="12" r="6" fill="currentColor"/>`, 'lab-node-svg');
  }
}

export function curioIcon(size = 15) {
  return WRAP(size, `
    <polygon points="12,2.5 19.5,7.5 19.5,16.5 12,21.5 4.5,16.5 4.5,7.5" fill="currentColor" fill-opacity="0.22" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/>
    <polygon points="12,6.5 15.5,12 12,17.5 8.5,12" fill="currentColor" fill-opacity="0.7"/>
  `, 'lab-curio-svg');
}
