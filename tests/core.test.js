import { describe, it, expect, beforeEach } from 'vitest';
import { freshState, state, calcDeityStats, calcSekhem, grantDeityCopy, resetState } from '../src/core/state.js';
import { getPendingReaction, ELEMENTAL_REACTIONS } from '../src/battle/engine.js';
import { CRYPT_TIERS, getCryptForSet } from '../src/data/cryptData.js';
import { generateLabyrinthMap, computeLabyrinthMods, startLabyrinthRun } from '../src/core/labyrinth.js';
import { GACHA_BALANCE } from '../src/data/balance.js';

// Minimal localStorage polyfill for Node test environment
const store = new Map();
globalThis.localStorage = {
  getItem: (k) => (store.has(k) ? store.get(k) : null),
  setItem: (k, v) => store.set(k, String(v)),
  removeItem: (k) => store.delete(k),
  clear: () => store.clear(),
};

describe('Temple of Ra — Core Systems', () => {
  beforeEach(() => {
    store.clear();
    resetState();
  });

  it('initializes freshState with starter squad, stamina, and labyrinth state', () => {
    const s = freshState();
    expect(s.squad).toEqual(['medjay', 'lotus']);
    expect(s.stamina).toBe(180);
    expect(s.labyrinth.unlockedDiff).toBe(1);
    expect(s.canopics.length).toBeGreaterThan(0);
  });

  it('computes deity stats and Sekhem cleanly and scales with dupes/level', () => {
    const base = calcDeityStats('medjay');
    const sek1 = calcSekhem('medjay');
    expect(base.hp).toBeGreaterThan(0);
    expect(base.atk).toBeGreaterThan(0);
    expect(sek1).toBeGreaterThan(0);

    state.deities.medjay.lvl = 20;
    const sek2 = calcSekhem('medjay');
    expect(sek2).toBeGreaterThan(sek1);
  });

  it('triggers all 4 signature Egyptian Elemental Reactions accurately', () => {
    expect(ELEMENTAL_REACTIONS.length).toBe(4);
    const enemyBurn = { alive: true, statuses: { burn: 2 } };
    expect(getPendingReaction('sun', enemyBurn)?.id).toBe('solar_flare');
    expect(getPendingReaction('nile', enemyBurn)?.id).toBe('scalding_mist');
    expect(getPendingReaction('duat', { alive: true, statuses: { armor_break: 1 } })?.id).toBe('soul_fracture');
    expect(getPendingReaction('flame', { alive: true, statuses: { curse: 2 } })?.id).toBe('eclipse_meltdown');
    expect(getPendingReaction('sun', { alive: true, statuses: {} })).toBeNull();
  });

  it('generates valid 8-column Duat Labyrinth maps and aggregates Patron Path Resonance', () => {
    const map = generateLabyrinthMap(1);
    expect(map.nodes.length).toBeGreaterThanOrEqual(12);
    expect(map.nodes.some((n) => n.type === 'boss')).toBe(true);
    expect(map.nodes.some((n) => n.type === 'elite')).toBe(true);

    const run = startLabyrinthRun(1, 'ra');
    expect(run.obols).toBeGreaterThanOrEqual(120);
    expect(run.blessings.length).toBe(1);
    const mods = computeLabyrinthMods(run);
    expect(mods.pathCounts.ra).toBe(1);
  });

  it('validates Canopic Crypt drop tables and set routing', () => {
    expect(CRYPT_TIERS.length).toBe(5);
    expect(CRYPT_TIERS[4].rolls[0].weights.legendary).toBe(1.0);
    expect(getCryptForSet('horus').id).toBe('sun_king');
    expect(getCryptForSet('duat').id).toBe('abyss');
  });

  it('keeps gacha pity thresholds and duplicate conversion consistent', () => {
    expect(GACHA_BALANCE.epicPity).toBe(10);
    expect(GACHA_BALANCE.softPityStart).toBe(65);
    expect(GACHA_BALANCE.hardPity).toBe(80);
    expect(GACHA_BALANCE.baseTopRate).toBe(1.5);
    const dup = grantDeityCopy('medjay');
    expect(dup.isNew).toBe(false);
    expect(state.deities.medjay.dups).toBe(1);
  });
});
