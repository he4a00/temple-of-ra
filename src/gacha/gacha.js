import { BANNERS, DEITIES, DEITY_MAP, WEAPONS, SCROLLS, RARITY } from '../data/gameData.js';
import { GACHA_BALANCE } from '../data/balance.js';
import { state, saveState, grantDeityCopy, grantWeaponCopy, grantScrollCopy } from '../core/state.js';

export function getBanner(id) {
  const b = BANNERS.find(x => x.id === id) || BANNERS[0];
  if (b.id === 'featured') {
    const target = DEITY_MAP[state.featuredTarget] || DEITY_MAP.ra;
    return {
      ...b,
      name: `Solar Sanctum: ${target.name.split(',')[0]}`,
      sub: `${RARITY[target.rarity].label} Rate-Up • 50/50 Guarantee`,
      desc: `Invoke ${target.name}. Soft pity begins at 65 pulls with guaranteed Top-Tier at 80. Classic 50/50 guarantee applies.`,
      featuredId: target.id,
    };
  }
  return b;
}

export const AMBER_PER_ANKH = 160;

export function getAmberNeededForPull(n) {
  const short = Math.max(0, n - (state.ankh || 0));
  return { shortAnkh: short, amberCost: short * AMBER_PER_ANKH };
}

export function convertAmberToAnkh(count) {
  const qty = Math.max(0, Math.floor(count || 0));
  if (qty <= 0) return false;
  const cost = qty * AMBER_PER_ANKH;
  if ((state.solarAmber || 0) < cost) return false;
  state.solarAmber -= cost;
  state.ankh = (state.ankh || 0) + qty;
  saveState();
  return true;
}

export function canPull(_banner, n) {
  if ((state.ankh || 0) >= n) return true;
  const { amberCost } = getAmberNeededForPull(n);
  return (state.solarAmber || 0) >= amberCost;
}

export function canClaimBeginnerSelector() {
  return !state.beginnerSelectorClaimed && state.stats.pulls >= GACHA_BALANCE.beginnerSelectorPulls;
}

export function claimBeginnerSelector(deityId) {
  if (!canClaimBeginnerSelector()) return null;
  if (!DEITY_MAP[deityId]) return null;
  state.beginnerSelectorClaimed = true;
  const res = grantDeityCopy(deityId);
  saveState();
  return { item: DEITY_MAP[deityId], ...res };
}

function rollSingle(banner) {
    if (!state.pity[banner.id]) state.pity[banner.id] = { epic: 0, hard: 0, guaranteed: false };
    const pt = state.pity[banner.id];
  pt.epic++;
  pt.hard++;
  state.stats.pulls++;

  const softBonus = pt.hard >= GACHA_BALANCE.softPityStart
    ? (pt.hard - (GACHA_BALANCE.softPityStart - 1)) * GACHA_BALANCE.softPityStep
    : 0;
  const r = Math.random() * 100;
  let result;

  if (banner.type === 'deity') {
    let rarity = 'common';
    let item = null;
    const isFeat = banner.id === 'featured';
    const topRate = (GACHA_BALANCE.baseTopRate || 1.5) + softBonus;

    if (pt.hard >= GACHA_BALANCE.hardPity || r < topRate) {
      if (isFeat) {
        const target = DEITY_MAP[state.featuredTarget] || DEITY_MAP.ra;
        if (pt.guaranteed || Math.random() < 0.5) {
          item = target;
          rarity = target.rarity;
          pt.guaranteed = false;
        } else {
          const others = DEITIES.filter(d => d.rarity === 'legendary' && d.id !== target.id);
          item = others[Math.floor(Math.random() * others.length)] || target;
          rarity = item.rarity;
          pt.guaranteed = true;
        }
      } else {
        rarity = banner.excludeMythic ? 'legendary' : (Math.random() < 0.18 ? 'mythic' : 'legendary');
      }
    } else if (pt.epic >= GACHA_BALANCE.epicPity || r < topRate + 20) {
      rarity = 'epic';
    } else if (r < topRate + 50) {
      rarity = 'rare';
    }

    if (RARITY[rarity].order >= 2) pt.epic = 0;
    if (RARITY[rarity].order >= 3) pt.hard = 0;

    if (!item) {
      const pool = DEITIES.filter(d => d.rarity === rarity);
      item = pool[Math.floor(Math.random() * pool.length)];
    }
    const { isNew, up, overflowDust = 0 } = grantDeityCopy(item.id);
    result = { kind: 'deity', item, rarity, isNew, up, overflowDust };
  } else {
    const rawList = banner.type === 'weapon' ? WEAPONS : SCROLLS;
    const list = banner.featuredOnly
      ? rawList.filter(x => x.featuredOnly || x.rarity !== 'mythic')
      : banner.excludeMythic
        ? rawList.filter(x => !x.featuredOnly && x.rarity !== 'mythic')
        : rawList;
    let rarity = 'rare';
    const topRate = (GACHA_BALANCE.baseTopRate || 1.5) + softBonus;
    if (pt.hard >= GACHA_BALANCE.hardPity || r < topRate) {
      rarity = banner.excludeMythic ? 'legendary' : banner.featuredOnly ? 'mythic' : (Math.random() < 0.28 ? 'mythic' : 'legendary');
    } else if (pt.epic >= GACHA_BALANCE.epicPity || r < topRate + 28) {
      rarity = 'epic';
    }

    if (RARITY[rarity].order >= 2) pt.epic = 0;
    if (RARITY[rarity].order >= 3) pt.hard = 0;

    const pool = list.filter(x => x.rarity === rarity);
    const item = pool[Math.floor(Math.random() * pool.length)] || list[0];
    if (item && RARITY[item.rarity]?.order >= 3) {
      rarity = item.rarity;
      pt.hard = 0;
      pt.epic = 0;
    }
    const { isNew, up, overflowDust = 0 } = banner.type === 'weapon' ? grantWeaponCopy(item.id) : grantScrollCopy(item.id);
    result = { kind: banner.type, item, rarity, isNew, up, overflowDust };
  }

  const baseDust = RARITY[result.rarity].dust;
  state.scarabDust += baseDust;
  state.pullHistory.unshift({
    banner: banner.name,
    name: result.item.name,
    rarity: result.rarity,
    kind: result.kind,
    time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
  });
  if (state.pullHistory.length > 50) state.pullHistory.length = 50;

  return {
    ...result,
    dust: baseDust + (result.overflowDust || 0),
    fakeout: RARITY[result.rarity].order >= 2 && Math.random() < 0.3,
    revealed: false,
  };
}

export function performSummon(bannerId, n, opts = {}) {
  const banner = getBanner(bannerId);
  if ((state.ankh || 0) < n) {
    if (!opts.autoConvertAmber) return null;
    const { shortAnkh } = getAmberNeededForPull(n);
    if (!convertAmberToAnkh(shortAnkh)) return null;
  }
  state.ankh -= n;

  const pulls = [];
  for (let i = 0; i < n; i++) pulls.push(rollSingle(banner));

  const highest = pulls.reduce((best, p) => (RARITY[p.rarity].order > RARITY[best].order ? p.rarity : best), 'common');
  saveState();
  return { banner, pulls, highest };
}
