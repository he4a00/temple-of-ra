import { BANNERS, DEITIES, WEAPONS, SCROLLS, RARITY } from '../data/gameData.js';
import { state, saveState, grantDeityCopy, grantWeaponCopy, grantScrollCopy } from '../core/state.js';

export function getBanner(id) {
  return BANNERS.find(b => b.id === id) || BANNERS[0];
}

export function canPull(banner, n) {
  if (banner.usesAnkh && state.ankh >= n) return true;
  return state.gold >= banner.costGold * n;
}

function rollSingle(banner) {
  const pt = state.pity[banner.id];
  pt.epic++;
  pt.hard++;
  state.stats.pulls++;

  const softBonus = pt.hard >= 30 ? (pt.hard - 29) * 8 : 0;
  const r = Math.random() * 100;
  let result;

  if (banner.type === 'deity') {
    let rarity = 'common';
    const isFeat = banner.id === 'featured';
    const topRate = (isFeat ? 8.0 : 6.0) + softBonus;

    if (pt.hard >= 40 || r < topRate) {
      if (isFeat) {
        if (pt.guaranteed || Math.random() < 0.5) { rarity = 'mythic'; pt.guaranteed = false; }
        else { rarity = 'legendary'; pt.guaranteed = true; }
      } else {
        rarity = Math.random() < 0.18 ? 'mythic' : 'legendary';
      }
    } else if (pt.epic >= 10 || r < topRate + 20) {
      rarity = 'epic';
    } else if (r < topRate + 50) {
      rarity = 'rare';
    }

    if (RARITY[rarity].order >= 2) pt.epic = 0;
    if (RARITY[rarity].order >= 3) pt.hard = 0;

    const pool = DEITIES.filter(d => d.rarity === rarity);
    const item = pool[Math.floor(Math.random() * pool.length)];
    const { isNew, up } = grantDeityCopy(item.id);
    result = { kind: 'deity', item, rarity, isNew, up };
  } else {
    const list = banner.type === 'weapon' ? WEAPONS : SCROLLS;
    let rarity = 'rare';
    const topRate = 12.0 + softBonus;
    if (pt.hard >= 40 || r < topRate) rarity = Math.random() < 0.28 ? 'mythic' : 'legendary';
    else if (pt.epic >= 10 || r < topRate + 28) rarity = 'epic';

    if (RARITY[rarity].order >= 2) pt.epic = 0;
    if (RARITY[rarity].order >= 3) pt.hard = 0;

    const pool = list.filter(x => x.rarity === rarity);
    const item = pool[Math.floor(Math.random() * pool.length)];
    const { isNew, up } = banner.type === 'weapon' ? grantWeaponCopy(item.id) : grantScrollCopy(item.id);
    result = { kind: banner.type, item, rarity, isNew, up };
  }

  state.scarabDust += RARITY[result.rarity].dust;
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
    fakeout: RARITY[result.rarity].order >= 2 && Math.random() < 0.3,
    revealed: false,
  };
}

export function performSummon(bannerId, n) {
  const banner = getBanner(bannerId);
  if (!canPull(banner, n)) return null;
  if (banner.usesAnkh && state.ankh >= n) state.ankh -= n;
  else state.gold -= banner.costGold * n;

  const pulls = [];
  for (let i = 0; i < n; i++) pulls.push(rollSingle(banner));
  if (n > 1) pulls.sort((a, b) => RARITY[a.rarity].order - RARITY[b.rarity].order);

  const highest = pulls.reduce((best, p) => (RARITY[p.rarity].order > RARITY[best].order ? p.rarity : best), 'common');
  saveState();
  return { banner, pulls, highest };
}
