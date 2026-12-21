// The Duat Labyrinth — Procedural Map, Run State, Buff Aggregator & Rewards Engine
import { state, saveState, grantCanopicDrop } from './state.js';
import {
  LABYRINTH_DIFFICULTIES,
  PATRON_PATHS,
  LABYRINTH_BLESSINGS,
  BLESSING_MAP,
  LABYRINTH_CURIOS,
  CURIO_MAP,
  LABYRINTH_EVENTS,
  LABYRINTH_ENEMY_POOLS,
  LABYRINTH_NODE_META,
  OSIRIS_NODE_MAP,
  LABYRINTH_WEEKLY_MILESTONES,
} from '../data/labyrinthData.js';

function pickRandom(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

function shuffle(arr) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function getDifficultySpec(tier) {
  return LABYRINTH_DIFFICULTIES.find((d) => d.tier === tier) || LABYRINTH_DIFFICULTIES[0];
}

function pickEncounter(type, colIdx) {
  if (type === 'boss') return pickRandom(LABYRINTH_ENEMY_POOLS.boss);
  if (type === 'elite') return pickRandom(LABYRINTH_ENEMY_POOLS.elite);
  if (colIdx <= 2) return pickRandom(LABYRINTH_ENEMY_POOLS.normalEarly);
  return pickRandom(LABYRINTH_ENEMY_POOLS.normalLate);
}

/**
 * Generates an 8-column branching Duat node graph with explicit nextIds edges
 * and normalized SVG coordinates (viewBox 0 0 1000 360).
 */
export function generateLabyrinthMap(difficulty = 1) {
  // Columns:
  // 0: Combat start (1)
  // 1: Combat / Event (2)
  // 2: Combat / Event / Combat (3)
  // 3: Mid-Gate Elite (1)
  // 4: Combat / Bazaar / Event (3)
  // 5: Combat / Event (2)
  // 6: Rest Oasis (1)
  // 7: Final Boss (1)
  const columns = [
    ['combat'],
    shuffle(['combat', 'event']),
    shuffle(['combat', 'event', 'combat']),
    ['elite'],
    shuffle(['combat', 'merchant', 'event']),
    shuffle(['combat', 'event']),
    ['oasis'],
    ['boss'],
  ];

  const colXs = [70, 200, 335, 470, 605, 740, 865, 955];
  const nodes = [];
  const colIds = [];

  columns.forEach((types, col) => {
    const ids = [];
    const n = types.length;
    types.forEach((type, row) => {
      const id = `g${col}_${row}`;
      ids.push(id);
      const y = n === 1 ? 180 : (n === 2 ? (row === 0 ? 115 : 245) : (row === 0 ? 75 : row === 1 ? 180 : 285));
      const enc = (type === 'combat' || type === 'elite' || type === 'boss')
        ? pickEncounter(type, col)
        : null;
      nodes.push({
        id,
        col,
        row,
        x: colXs[col],
        y,
        type,
        title: enc ? enc.title : LABYRINTH_NODE_META[type].label,
        encounter: enc,
        nextIds: [],
      });
    });
    colIds.push(ids);
  });

  // Connect adjacent columns cleanly so every node is reachable and leads to Boss
  const nodeById = Object.fromEntries(nodes.map((nd) => [nd.id, nd]));
  for (let col = 0; col < colIds.length - 1; col++) {
    const cur = colIds[col];
    const nxt = colIds[col + 1];
    if (cur.length === 1) {
      nodeById[cur[0]].nextIds = [...nxt];
    } else if (nxt.length === 1) {
      cur.forEach((id) => { nodeById[id].nextIds = [nxt[0]]; });
    } else if (cur.length === 2 && nxt.length === 3) {
      nodeById[cur[0]].nextIds = [nxt[0], nxt[1]];
      nodeById[cur[1]].nextIds = [nxt[1], nxt[2]];
    } else if (cur.length === 3 && nxt.length === 2) {
      nodeById[cur[0]].nextIds = [nxt[0]];
      nodeById[cur[1]].nextIds = [nxt[0], nxt[1]];
      nodeById[cur[2]].nextIds = [nxt[1]];
    } else {
      cur.forEach((id, i) => {
        nodeById[id].nextIds = [nxt[Math.min(i, nxt.length - 1)]];
      });
    }
  }

  return { difficulty, nodes };
}

export function getReachableNodeIds(run) {
  if (!run || !run.map) return [];
  if (run.pendingDraft || run.pendingEvent || run.pendingMerchant || run.runSummary) return [];
  if (!run.currentNodeId) {
    return run.map.nodes.filter((n) => n.col === 0).map((n) => n.id);
  }
  const cur = run.map.nodes.find((n) => n.id === run.currentNodeId);
  return cur ? cur.nextIds : [];
}

/**
 * Aggregates every owned Blessing + Curio into flat combat modifiers
 * and calculates Patron Path counts + active Resonance tier (0 / 3 / 6 / 9).
 */
export function computeLabyrinthMods(run) {
  const mods = {
    atkPct: 0,
    hpPct: 0,
    critAdd: 0,
    critDmgAdd: 0,
    elemDmgAdd: 0,
    startMoxie: 0,
    startShieldPct: 0,
    shieldPowerPct: 0,
    bonusAp: 0,
    bonusShuffle: 0,
    ultDmgPct: 0,
    mergeDmgPct: 0,
    mergeMoxie: 0,
    reactionDmgPct: 0,
    counterPct: 0,
    healTurnPct: 0,
    resChargeMult: 1,
    rank3DmgPct: 0,
    killMoxie: 0,
    enemyAtkMult: 1,
    obolsMult: 1,
    entryHpMult: 1,
    postBattleHeal: 0,
    doubleUlt: false,
    mergeBolt: false,
    cheatDeath: false,
    allPathBonus: 0,
    startResCharge: 0,
    pathCounts: { ra: 0, thoth: 0, anubis: 0, sekhmet: 0, khnum: 0 },
    resonance: { pathId: run?.patronPath || 'ra', tier: 0, count: 0, nextThreshold: 3 },
  };

  if (!run) return mods;

  const osiris = computeOsirisPerks();
  mods.hpPct += osiris.hpPct || 0;
  mods.atkPct += osiris.atkPct || 0;
  mods.critAdd += osiris.critAdd || 0;
  mods.critDmgAdd += osiris.critDmgAdd || 0;
  mods.startMoxie += osiris.startMoxie || 0;
  mods.startShieldPct += osiris.startShieldPct || 0;
  mods.postBattleHeal += osiris.postBattleHeal || 0;
  mods.resChargeMult += osiris.resChargeMult || 0;
  mods.startResCharge += osiris.startResCharge || 0;

  const addEffect = (eff) => {
    if (!eff) return;
    if (eff.atkPct) mods.atkPct += eff.atkPct;
    if (eff.hpPct) mods.hpPct += eff.hpPct;
    if (eff.critAdd) mods.critAdd += eff.critAdd;
    if (eff.critDmgAdd) mods.critDmgAdd += eff.critDmgAdd;
    if (eff.elemDmgAdd) mods.elemDmgAdd += eff.elemDmgAdd;
    if (eff.startMoxie) mods.startMoxie += eff.startMoxie;
    if (eff.startShieldPct) mods.startShieldPct += eff.startShieldPct;
    if (eff.shieldPowerPct) mods.shieldPowerPct += eff.shieldPowerPct;
    if (eff.bonusAp) mods.bonusAp += eff.bonusAp;
    if (eff.bonusShuffle) mods.bonusShuffle += eff.bonusShuffle;
    if (eff.ultDmgPct) mods.ultDmgPct += eff.ultDmgPct;
    if (eff.mergeDmgPct) mods.mergeDmgPct += eff.mergeDmgPct;
    if (eff.mergeMoxie) mods.mergeMoxie += eff.mergeMoxie;
    if (eff.reactionDmgPct) mods.reactionDmgPct += eff.reactionDmgPct;
    if (eff.counterPct) mods.counterPct += eff.counterPct;
    if (eff.healTurnPct) mods.healTurnPct += eff.healTurnPct;
    if (eff.resChargeMult) mods.resChargeMult += eff.resChargeMult;
    if (eff.rank3DmgPct) mods.rank3DmgPct += eff.rank3DmgPct;
    if (eff.killMoxie) mods.killMoxie += eff.killMoxie;
    if (eff.enemyAtkMult) mods.enemyAtkMult *= eff.enemyAtkMult;
    if (eff.obolsMult) mods.obolsMult *= eff.obolsMult;
    if (eff.entryHpMult) mods.entryHpMult = Math.min(mods.entryHpMult, eff.entryHpMult);
    if (eff.postBattleHeal) mods.postBattleHeal += eff.postBattleHeal;
    if (eff.doubleUlt) mods.doubleUlt = true;
    if (eff.mergeBolt) mods.mergeBolt = true;
    if (eff.cheatDeath) mods.cheatDeath = true;
    if (eff.allPathBonus) mods.allPathBonus += eff.allPathBonus;
  };

  (run.curios || []).forEach((cid) => {
    const c = CURIO_MAP[cid];
    if (!c) return;
    addEffect(c.effect);
    if (c.effect?.obolsToAtk) {
      const stacks = Math.floor((run.obols || 0) / 100);
      mods.atkPct += stacks * c.effect.obolsToAtk;
    }
  });

  (run.blessings || []).forEach((entry) => {
    const b = BLESSING_MAP[entry.id];
    if (!b) return;
    mods.pathCounts[b.path] = (mods.pathCounts[b.path] || 0) + 1;
    addEffect(entry.upgraded ? b.upgradedEffect : b.effect);
  });

  if (mods.allPathBonus > 0) {
    Object.keys(mods.pathCounts).forEach((pid) => {
      mods.pathCounts[pid] += mods.allPathBonus;
    });
  }

  // Pick the highest-count Path for Active Resonance (tiebreak: chosen patronPath)
  let bestPath = run.patronPath || 'ra';
  let bestCount = mods.pathCounts[bestPath] || 0;
  Object.entries(mods.pathCounts).forEach(([pid, cnt]) => {
    if (cnt > bestCount) {
      bestPath = pid;
      bestCount = cnt;
    }
  });

  const tier = bestCount >= 9 ? 9 : bestCount >= 6 ? 6 : bestCount >= 3 ? 3 : 0;
  const nextThreshold = tier === 0 ? 3 : tier === 3 ? 6 : tier === 6 ? 9 : 9;
  mods.resonance = { pathId: bestPath, tier, count: bestCount, nextThreshold };

  return mods;
}

function rollBlessingDraft(run, opts = {}) {
  const ownedIds = new Set((run.blessings || []).map((b) => b.id));
  const minRarity = opts.minRarity || 1;
  const maxRarity = opts.maxRarity || 3;
  const candidates = LABYRINTH_BLESSINGS.filter(
    (b) => !ownedIds.has(b.id) && b.rarity >= minRarity && b.rarity <= maxRarity
  );
  const pool = candidates.length >= 3 ? candidates : LABYRINTH_BLESSINGS.filter((b) => !ownedIds.has(b.id));
  if (!pool.length) return [];

  const picked = [];
  const remaining = [...pool];
  for (let i = 0; i < 3 && remaining.length > 0; i++) {
    // 50% bias toward chosen patronPath
    const pathPool = remaining.filter((b) => b.path === run.patronPath);
    const usePath = pathPool.length > 0 && Math.random() < 0.50;
    const source = usePath ? pathPool : remaining;
    const choice = pickRandom(source);
    picked.push(choice.id);
    const idx = remaining.findIndex((b) => b.id === choice.id);
    if (idx >= 0) remaining.splice(idx, 1);
  }
  return picked;
}

function pickRandomUnownedCurio(run) {
  const owned = new Set(run.curios || []);
  const pool = LABYRINTH_CURIOS.filter((c) => !owned.has(c.id));
  if (!pool.length) return null;
  return pickRandom(pool).id;
}

export function getCurrentWeekKey(now = new Date()) {
  const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
  const dayNum = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil((((d - yearStart) / 86400000) + 1) / 7);
  return `${d.getUTCFullYear()}-W${String(weekNo).padStart(2, '0')}`;
}

function ensureLabState() {
  if (!state.labyrinth || typeof state.labyrinth !== 'object') {
    state.labyrinth = { activeRun: null, essence: 0, unlockedDiff: 1, runsCleared: 0, bestScore: 0, skillTree: [], weekly: { weekKey: '', points: 0, claimed: [] } };
  }
  if (!Array.isArray(state.labyrinth.skillTree)) state.labyrinth.skillTree = [];
  if (!state.labyrinth.weekly || typeof state.labyrinth.weekly !== 'object') {
    state.labyrinth.weekly = { weekKey: '', points: 0, claimed: [] };
  }
  const wk = getCurrentWeekKey();
  if (state.labyrinth.weekly.weekKey !== wk) {
    state.labyrinth.weekly = { weekKey: wk, points: 0, claimed: [] };
  }
  return state.labyrinth;
}

export function computeOsirisPerks() {
  const lab = ensureLabState();
  const perks = {
    hpPct: 0,
    atkPct: 0,
    critAdd: 0,
    critDmgAdd: 0,
    startMoxie: 0,
    startShieldPct: 0,
    postBattleHeal: 0,
    startResCharge: 0,
    resChargeMult: 0,
    startObols: 0,
    bonusRerolls: 0,
    startCurio: 0,
    merchantDiscount: 0,
    scoreMultAdd: 0,
  };
  (lab.skillTree || []).forEach((nid) => {
    const node = OSIRIS_NODE_MAP[nid];
    if (!node?.effect) return;
    Object.entries(node.effect).forEach(([k, v]) => {
      perks[k] = (perks[k] || 0) + v;
    });
  });
  return perks;
}

export function unlockOsirisNode(nodeId) {
  const lab = ensureLabState();
  const node = OSIRIS_NODE_MAP[nodeId];
  if (!node) return { ok: false, msg: 'Unknown star node', node: null };
  if (lab.skillTree.includes(nodeId)) return { ok: false, msg: 'Already unlocked', node };
  const reqsMet = (node.requires || []).every((rid) => lab.skillTree.includes(rid));
  if (!reqsMet) return { ok: false, msg: 'Unlock the prerequisite star first.', node };
  if ((lab.essence || 0) < node.cost) return { ok: false, msg: `Requires ${node.cost} Duat Essence.`, node };
  lab.essence -= node.cost;
  lab.skillTree.push(nodeId);
  saveState();
  return { ok: true, msg: `Illuminated ${node.name}!`, node, outcome: { kind: 'star', nodeId, title: node.name, subtitle: node.desc } };
}

export function claimWeeklyMilestone(milestoneId) {
  const lab = ensureLabState();
  const m = LABYRINTH_WEEKLY_MILESTONES.find((x) => x.id === milestoneId);
  if (!m) return { ok: false, msg: 'Invalid milestone' };
  if (lab.weekly.points < m.pts) return { ok: false, msg: `Requires ${m.pts} Weekly Points.` };
  if (lab.weekly.claimed.includes(m.id)) return { ok: false, msg: 'Already claimed.' };

  lab.weekly.claimed.push(m.id);
  const r = m.rewards || {};
  if (r.gold) state.gold += r.gold;
  if (r.dust) state.dust += r.dust;
  if (r.amber) state.solarAmber = (state.solarAmber || 0) + r.amber;
  if (r.ankh) state.ankh += r.ankh;
  if (r.essence) lab.essence = (lab.essence || 0) + r.essence;
  let relic = null;
  if (r.canopicRarity) relic = grantCanopicDrop(r.canopicRarity);
  saveState();
  return {
    ok: true,
    msg: `Claimed ${m.label}!`,
    rewards: r,
    relics: relic ? [relic] : [],
    outcome: { kind: 'weekly', title: m.label, rewards: r, relics: relic ? [relic] : [] },
  };
}

export function claimAllWeeklyMilestones() {
  const lab = ensureLabState();
  let count = 0;
  const totals = { gold: 0, dust: 0, amber: 0, ankh: 0, essence: 0 };
  const relics = [];
  LABYRINTH_WEEKLY_MILESTONES.forEach((m) => {
    if (lab.weekly.points >= m.pts && !lab.weekly.claimed.includes(m.id)) {
      const res = claimWeeklyMilestone(m.id);
      if (res.ok) {
        count++;
        const r = res.rewards || {};
        totals.gold += r.gold || 0;
        totals.dust += r.dust || 0;
        totals.amber += r.amber || 0;
        totals.ankh += r.ankh || 0;
        totals.essence += r.essence || 0;
        if (res.relics?.length) relics.push(...res.relics);
      }
    }
  });
  return {
    ok: count > 0,
    count,
    msg: count > 0 ? `Claimed ${count} Weekly Milestone${count > 1 ? 's' : ''}!` : 'No milestones ready to claim.',
    outcome: count > 0 ? { kind: 'weekly', title: `${count} Milestones Claimed`, rewards: totals, relics } : null,
  };
}

export function startLabyrinthRun(difficulty = 1, patronPathId = 'ra') {
  const lab = ensureLabState();
  const perks = computeOsirisPerks();
  const safeDiff = Math.min(Math.max(1, difficulty), lab.unlockedDiff || 1);
  const diffSpec = getDifficultySpec(safeDiff);
  const safePath = PATRON_PATHS[patronPathId] ? patronPathId : 'ra';
  const starterBlessings = LABYRINTH_BLESSINGS.filter((b) => b.path === safePath && b.rarity === 1);
  const starter = pickRandom(starterBlessings);

  const startCurios = [];
  if (perks.startCurio > 0) {
    const pool = LABYRINTH_CURIOS.filter((c) => c.rarity === 'common' || c.rarity === 'rare');
    const c = pickRandom(pool);
    if (c) startCurios.push(c.id);
  }

  const allyHp = {};
  (state.squad || []).forEach((id) => { allyHp[id] = 1.0; });

  lab.activeRun = {
    id: `run_${Date.now()}`,
    difficulty: safeDiff,
    patronPath: safePath,
    obols: 120 + (diffSpec.obolsBonus || 0) + (perks.startObols || 0),
    allyHp,
    blessings: starter ? [{ id: starter.id, upgraded: false }] : [],
    curios: startCurios,
    map: generateLabyrinthMap(safeDiff),
    currentNodeId: null,
    clearedNodeIds: [],
    pendingDraft: null,
    pendingEvent: null,
    pendingMerchant: null,
    runSummary: null,
    rerollsLeft: 2 + (perks.bonusRerolls || 0),
    cheatDeathUsed: false,
    startedAt: Date.now(),
    stats: { battlesWon: 0, elitesWon: 0, totalRounds: 0, merges: 0 },
  };
  saveState();
  return lab.activeRun;
}

export function buildMerchantStock(run, isOasis = false) {
  const disc = computeOsirisPerks().merchantDiscount || 0;
  const applyDisc = (c) => Math.max(10, Math.round(c * (1 - disc)));
  const blessingIds = rollBlessingDraft(run, { minRarity: 1, maxRarity: 3 });
  const curioId = pickRandomUnownedCurio(run);
  const items = [];
  blessingIds.forEach((id) => {
    const b = BLESSING_MAP[id];
    const cost = applyDisc(b.rarity === 3 ? 150 : b.rarity === 2 ? 95 : 60);
    items.push({ id: `buy_b_${id}`, kind: 'blessing', refId: id, name: b.name, rarity: b.rarity, cost, bought: false });
  });
  if (curioId) {
    const c = CURIO_MAP[curioId];
    const cost = applyDisc(c.rarity === 'mythic' ? 170 : c.rarity === 'rare' ? 120 : 85);
    items.push({ id: `buy_c_${curioId}`, kind: 'curio', refId: curioId, name: c.name, rarity: c.rarity, cost, bought: false });
  }
  return { isOasis, items, healed: false, revived: false };
}

export function selectLabyrinthNode(nodeId) {
  const lab = ensureLabState();
  const run = lab.activeRun;
  if (!run) return { ok: false, reason: 'No active run' };
  const reachable = getReachableNodeIds(run);
  if (!reachable.includes(nodeId)) return { ok: false, reason: 'Node unreachable' };
  const node = run.map.nodes.find((n) => n.id === nodeId);
  if (!node) return { ok: false, reason: 'Node missing' };

  if (node.type === 'event') {
    const ev = pickRandom(LABYRINTH_EVENTS);
    run.pendingEvent = { nodeId: node.id, eventId: ev.id };
    saveState();
    return { ok: true, action: 'event', node };
  }
  if (node.type === 'merchant' || node.type === 'oasis') {
    run.pendingMerchant = { nodeId: node.id, ...buildMerchantStock(run, node.type === 'oasis') };
    saveState();
    return { ok: true, action: 'merchant', node };
  }
  return { ok: true, action: 'battle', node };
}

function advanceNodeCleared(run, nodeId) {
  run.currentNodeId = nodeId;
  if (!run.clearedNodeIds.includes(nodeId)) run.clearedNodeIds.push(nodeId);
}

export function finalizeLabyrinthRun(won) {
  const lab = ensureLabState();
  const run = lab.activeRun;
  if (!run) return null;
  const diffSpec = getDifficultySpec(run.difficulty);
  const progressRatio = Math.max(0.15, (run.clearedNodeIds.length) / 8);

  const perks = computeOsirisPerks();
  const score = Math.round(
    (run.stats.battlesWon * 180 + run.stats.elitesWon * 350 + (run.blessings.length * 80) + (run.curios.length * 140) + (won ? 800 : 0))
    * diffSpec.scoreMult
    * (1 + (perks.scoreMultAdd || 0))
  );
  const grade = score >= 2800 ? 'SSS' : score >= 2100 ? 'SS' : score >= 1450 ? 'S' : score >= 900 ? 'A' : 'B';

  const rewards = {
    gold: Math.round(diffSpec.goldReward * (won ? 1 : progressRatio * 0.5)),
    dust: Math.round(diffSpec.dustReward * (won ? 1 : progressRatio * 0.5)),
    amber: Math.round(diffSpec.amberReward * (won ? 1 : progressRatio * 0.35)),
    essence: Math.round(diffSpec.essenceReward * (won ? 1 : progressRatio * 0.55)),
    ankh: won ? diffSpec.ankhReward : 0,
    canopicDrop: won ? grantCanopicDrop(diffSpec.canopicMinRarity) : null,
  };

  state.gold += rewards.gold;
  state.dust += rewards.dust;
  state.solarAmber = (state.solarAmber || 0) + rewards.amber;
  state.ankh += rewards.ankh;
  lab.essence = (lab.essence || 0) + rewards.essence;
  lab.weekly.points = (lab.weekly.points || 0) + score;
  lab.bestScore = Math.max(lab.bestScore || 0, score);
  if (won) {
    lab.runsCleared = (lab.runsCleared || 0) + 1;
    if (run.difficulty >= (lab.unlockedDiff || 1) && lab.unlockedDiff < LABYRINTH_DIFFICULTIES.length) {
      lab.unlockedDiff += 1;
    }
  }

  run.runSummary = {
    won,
    score,
    weeklyPointsGained: score,
    grade,
    difficulty: run.difficulty,
    patronPath: run.patronPath,
    stats: { ...run.stats, blessings: run.blessings.length, curios: run.curios.length, chambers: run.clearedNodeIds.length },
    rewards,
  };
  run.pendingDraft = null;
  run.pendingEvent = null;
  run.pendingMerchant = null;
  saveState();
  return run.runSummary;
}

export function completeLabyrinthCombat({ won, allies, rounds, node }) {
  const lab = ensureLabState();
  const run = lab.activeRun;
  if (!run || !node) return null;

  const mods = computeLabyrinthMods(run);

  if (!won) {
    if (mods.cheatDeath && !run.cheatDeathUsed) {
      run.cheatDeathUsed = true;
      run.curios = (run.curios || []).filter((cid) => cid !== 'ankh_false_dawn');
      (state.squad || []).forEach((id) => { run.allyHp[id] = 0.60; });
      saveState();
      return { revivedByCurio: true };
    }
    return finalizeLabyrinthRun(false);
  }

  // Persist surviving HP ratios + post-battle heal curio
  if (Array.isArray(allies)) {
    allies.forEach((a) => {
      if (!a || !a.id) return;
      const ratio = a.alive ? Math.max(0.05, Math.min(1, a.hp / Math.max(1, a.maxHp) + (mods.postBattleHeal || 0))) : 0;
      run.allyHp[a.id] = Number(ratio.toFixed(3));
    });
  }

  run.stats.battlesWon += 1;
  run.stats.totalRounds += rounds || 1;
  if (node.type === 'elite') run.stats.elitesWon += 1;

  const baseObols = LABYRINTH_NODE_META[node.type]?.obols || 50;
  const gainedObols = Math.round(baseObols * mods.obolsMult);
  run.obols += gainedObols;
  advanceNodeCleared(run, node.id);

  if (node.type === 'boss') {
    return finalizeLabyrinthRun(true);
  }

  let bonusCurioId = null;
  if (node.type === 'elite') {
    bonusCurioId = pickRandomUnownedCurio(run);
    if (bonusCurioId) run.curios.push(bonusCurioId);
  }

  const options = rollBlessingDraft(run, { minRarity: node.type === 'elite' ? 2 : 1, maxRarity: 3 });
  run.pendingDraft = {
    nodeId: node.id,
    obolsGained: gainedObols,
    bonusCurioId,
    options,
  };
  saveState();
  return run.pendingDraft;
}

export function pickLabyrinthBlessing(blessingId) {
  const lab = ensureLabState();
  const run = lab.activeRun;
  if (!run || !run.pendingDraft) return false;
  if (!BLESSING_MAP[blessingId]) return false;
  if (!run.blessings.some((b) => b.id === blessingId)) {
    run.blessings.push({ id: blessingId, upgraded: false });
  }
  run.pendingDraft = null;
  saveState();
  return true;
}

export function rerollLabyrinthDraft() {
  const lab = ensureLabState();
  const run = lab.activeRun;
  if (!run || !run.pendingDraft) return false;
  if (run.rerollsLeft > 0) {
    run.rerollsLeft -= 1;
  } else if (run.obols >= 40) {
    run.obols -= 40;
  } else {
    return false;
  }
  run.pendingDraft.options = rollBlessingDraft(run, { minRarity: 1, maxRarity: 3 });
  saveState();
  return true;
}

export function resolveLabyrinthEvent(choiceIdx) {
  const lab = ensureLabState();
  const run = lab.activeRun;
  if (!run || !run.pendingEvent) return { ok: false, msg: 'No active event', outcome: null };
  const ev = LABYRINTH_EVENTS.find((e) => e.id === run.pendingEvent.eventId);
  const choice = ev?.choices?.[choiceIdx];
  if (!choice) return { ok: false, msg: 'Invalid choice', outcome: null };

  let msg = '';
  let outcome = null;
  const healAll = (pct) => {
    (state.squad || []).forEach((id) => {
      const cur = run.allyHp[id] ?? 1;
      if (cur > 0) run.allyHp[id] = Math.min(1, cur + pct);
    });
  };
  const dmgAll = (pct) => {
    (state.squad || []).forEach((id) => {
      const cur = run.allyHp[id] ?? 1;
      if (cur > 0) run.allyHp[id] = Math.max(0.15, cur - pct);
    });
  };
  const upgradeRandom = () => {
    const upg = run.blessings.filter((b) => !b.upgraded);
    if (!upg.length) return null;
    const pick = pickRandom(upg);
    pick.upgraded = true;
    return BLESSING_MAP[pick.id] || null;
  };
  const grantBlessing = (minR = 1, maxR = 3, onlyPath = false) => {
    const owned = new Set(run.blessings.map((b) => b.id));
    let pool = LABYRINTH_BLESSINGS.filter((b) => !owned.has(b.id) && b.rarity >= minR && b.rarity <= maxR && (!onlyPath || b.path === run.patronPath));
    if (!pool.length) pool = LABYRINTH_BLESSINGS.filter((b) => !owned.has(b.id));
    if (!pool.length) return null;
    const pick = pickRandom(pool);
    run.blessings.push({ id: pick.id, upgraded: false });
    return pick;
  };

  if (choice.type === 'hp_for_blessing') {
    dmgAll(choice.hpCost || 0.15);
    const b = grantBlessing(choice.minRarity || 2, 3);
    msg = b ? `Received Blessing: ${b.name}` : 'All Blessings already owned';
    outcome = b
      ? { kind: 'blessing', blessingId: b.id, title: 'Blessing Bestowed', subtitle: `Sacrificed ${Math.round((choice.hpCost || 0.15) * 100)}% HP at ${ev.title}` }
      : { kind: 'notice', title: 'Shrine Complete', subtitle: msg };
  } else if (choice.type === 'obols_for_upgrade') {
    if (run.obols < choice.obolCost) return { ok: false, msg: `Requires ${choice.obolCost} Duat Obols.`, outcome: null };
    run.obols -= choice.obolCost;
    const b = upgradeRandom();
    msg = b ? `Upgraded: ${b.name} (+1)` : 'No un-upgraded Blessings';
    outcome = b
      ? { kind: 'upgrade', blessingId: b.id, cost: choice.obolCost, title: 'Blessing Enhanced', subtitle: `Enhanced at ${ev.title}` }
      : { kind: 'notice', title: 'Shrine Complete', subtitle: msg };
  } else if (choice.type === 'heal_pct') {
    const pct = choice.healPct || 0.25;
    healAll(pct);
    msg = `Squad restored +${Math.round(pct * 100)}% HP`;
    outcome = { kind: 'heal', healPct: pct, title: 'Vitality Restored', subtitle: msg };
  } else if (choice.type === 'revive_one') {
    const deadId = (state.squad || []).find((id) => (run.allyHp[id] ?? 1) <= 0);
    if (deadId) {
      run.allyHp[deadId] = choice.revivePct || 0.5;
      msg = 'Fallen ally revived at 50% HP';
      outcome = { kind: 'revive', deityId: deadId, title: 'Ally Revived', subtitle: msg };
    } else {
      healAll(0.30);
      msg = 'All allies standing — healed +30% HP instead';
      outcome = { kind: 'heal', healPct: 0.30, title: 'Vitality Restored', subtitle: msg };
    }
  } else if (choice.type === 'gain_curio') {
    const cid = pickRandomUnownedCurio(run);
    if (cid) {
      run.curios.push(cid);
      msg = `Claimed Curio: ${CURIO_MAP[cid].name}`;
      outcome = { kind: 'curio', curioId: cid, title: 'Curio Acquired', subtitle: `Unsealed at ${ev.title}` };
    } else {
      run.obols += 90;
      msg = 'All Curios owned — gained +90 Duat Obols';
      outcome = { kind: 'obols', obols: 90, title: 'Duat Obols Gained', subtitle: msg };
    }
  } else if (choice.type === 'obols_for_curio') {
    if (run.obols < choice.obolCost) return { ok: false, msg: `Requires ${choice.obolCost} Duat Obols.`, outcome: null };
    run.obols -= choice.obolCost;
    const cid = pickRandomUnownedCurio(run);
    if (cid) {
      run.curios.push(cid);
      msg = `Claimed Curio: ${CURIO_MAP[cid].name}`;
      outcome = { kind: 'curio', curioId: cid, cost: choice.obolCost, title: 'Curio Acquired', subtitle: `Claimed at ${ev.title}` };
    } else {
      run.obols += choice.obolCost;
      return { ok: false, msg: 'You already own every Curio.', outcome: null };
    }
  } else if (choice.type === 'obols_for_path_blessing') {
    if (run.obols < choice.obolCost) return { ok: false, msg: `Requires ${choice.obolCost} Duat Obols.`, outcome: null };
    run.obols -= choice.obolCost;
    const b = grantBlessing(1, 3, true);
    msg = b ? `Received Path Blessing: ${b.name}` : 'Path complete';
    outcome = b
      ? { kind: 'blessing', blessingId: b.id, cost: choice.obolCost, title: 'Patron Blessing Bestowed', subtitle: `Granted at ${ev.title}` }
      : { kind: 'notice', title: 'Shrine Complete', subtitle: msg };
  } else if (choice.type === 'gain_obols') {
    const amt = choice.amount || 80;
    run.obols += amt;
    msg = `Gained +${amt} Duat Obols`;
    outcome = { kind: 'obols', obols: amt, title: 'Duat Obols Claimed', subtitle: `Collected at ${ev.title}` };
  } else if (choice.type === 'gain_blessing') {
    const b = grantBlessing(choice.minRarity || 1, choice.maxRarity || 3);
    msg = b ? `Received Blessing: ${b.name}` : 'All Blessings owned';
    outcome = b
      ? { kind: 'blessing', blessingId: b.id, title: 'Blessing Bestowed', subtitle: `Granted at ${ev.title}` }
      : { kind: 'notice', title: 'Shrine Complete', subtitle: msg };
  } else if (choice.type === 'upgrade_random') {
    const b = upgradeRandom();
    msg = b ? `Upgraded: ${b.name} (+1)` : 'All Blessings already upgraded';
    outcome = b
      ? { kind: 'upgrade', blessingId: b.id, title: 'Blessing Enhanced', subtitle: `Enhanced at ${ev.title}` }
      : { kind: 'notice', title: 'Shrine Complete', subtitle: msg };
  } else if (choice.type === 'obols_and_blessing') {
    const amt = choice.amount || 100;
    run.obols += amt;
    const b = grantBlessing(1, 1);
    msg = `+${amt} Obols & ${b?.name || 'Wisdom'}`;
    outcome = b
      ? { kind: 'blessing', blessingId: b.id, obols: amt, title: 'Ambition Rewarded', subtitle: `Also claimed +${amt} Duat Obols` }
      : { kind: 'obols', obols: amt, title: 'Ambition Rewarded', subtitle: `Claimed +${amt} Duat Obols` };
  } else if (choice.type === 'upgrade_and_heal') {
    const b = upgradeRandom();
    const pct = choice.healPct || 0.15;
    healAll(pct);
    msg = `${b ? `Upgraded ${b.name} & ` : ''}Healed +${Math.round(pct * 100)}% HP`;
    outcome = b
      ? { kind: 'upgrade', blessingId: b.id, healPct: pct, title: 'Wisdom Rewarded', subtitle: `Also restored +${Math.round(pct * 100)}% Squad HP` }
      : { kind: 'heal', healPct: pct, title: 'Wisdom Rewarded', subtitle: `Restored +${Math.round(pct * 100)}% Squad HP` };
  }

  advanceNodeCleared(run, run.pendingEvent.nodeId);
  run.pendingEvent = null;
  saveState();
  return { ok: true, msg, outcome };
}

export function buyMerchantItem(itemId) {
  const lab = ensureLabState();
  const run = lab.activeRun;
  if (!run || !run.pendingMerchant) return { ok: false, msg: 'No Bazaar is open.', outcome: null };
  const item = run.pendingMerchant.items.find((i) => i.id === itemId);
  if (!item || item.bought) return { ok: false, msg: 'This item is already sold out.', outcome: null };
  if (run.obols < item.cost) return { ok: false, msg: `Requires ${item.cost} Duat Obols.`, outcome: null };

  run.obols -= item.cost;
  item.bought = true;
  if (item.kind === 'blessing') {
    if (!run.blessings.some((b) => b.id === item.refId)) {
      run.blessings.push({ id: item.refId, upgraded: false });
    }
    saveState();
    return {
      ok: true,
      msg: `Purchased ${item.name}`,
      outcome: { kind: 'blessing', blessingId: item.refId, cost: item.cost, title: 'Blessing Purchased', subtitle: `Acquired from the Bazaar for ${item.cost} Obols` },
    };
  }
  if (item.kind === 'curio') {
    if (!run.curios.includes(item.refId)) run.curios.push(item.refId);
    saveState();
    return {
      ok: true,
      msg: `Purchased ${item.name}`,
      outcome: { kind: 'curio', curioId: item.refId, cost: item.cost, title: 'Curio Purchased', subtitle: `Acquired from the Bazaar for ${item.cost} Obols` },
    };
  }
  saveState();
  return { ok: true, msg: `Acquired ${item.name}`, outcome: null };
}

export function upgradeLabyrinthBlessing(blessingId) {
  const lab = ensureLabState();
  const run = lab.activeRun;
  if (!run) return { ok: false, msg: 'No active run.', outcome: null };
  const disc = computeOsirisPerks().merchantDiscount || 0;
  const cost = Math.max(10, Math.round(55 * (1 - disc)));
  if (run.obols < cost) return { ok: false, msg: `Requires ${cost} Duat Obols.`, outcome: null };
  const target = run.blessings.find((b) => b.id === blessingId && !b.upgraded);
  if (!target) return { ok: false, msg: 'This Blessing is already upgraded.', outcome: null };
  run.obols -= cost;
  target.upgraded = true;
  saveState();
  return {
    ok: true,
    msg: `Upgraded ${BLESSING_MAP[blessingId]?.name}`,
    outcome: { kind: 'upgrade', blessingId, cost, title: 'Blessing Enhanced', subtitle: `Upgraded for ${cost} Duat Obols` },
  };
}

export function healLabyrinthSquad(mode = 'heal') {
  const lab = ensureLabState();
  const run = lab.activeRun;
  if (!run || !run.pendingMerchant) return { ok: false, msg: 'Not at Bazaar.', outcome: null };
  const disc = computeOsirisPerks().merchantDiscount || 0;
  if (mode === 'heal') {
    const cost = run.pendingMerchant.isOasis ? 0 : Math.max(10, Math.round(45 * (1 - disc)));
    if (run.obols < cost) return { ok: false, msg: `Requires ${cost} Duat Obols.`, outcome: null };
    if (run.pendingMerchant.healed) return { ok: false, msg: 'Your squad has already rested here.', outcome: null };
    run.obols -= cost;
    run.pendingMerchant.healed = true;
    (state.squad || []).forEach((id) => {
      const cur = run.allyHp[id] ?? 1;
      if (cur > 0) run.allyHp[id] = Math.min(1, cur + 0.45);
    });
    saveState();
    return {
      ok: true,
      msg: 'Restored +45% HP to all standing allies',
      outcome: { kind: 'heal', healPct: 0.45, cost, title: 'Squad Restored', subtitle: 'All standing deities recovered +45% Max HP.' },
    };
  }
  if (mode === 'revive') {
    const deadId = (state.squad || []).find((id) => (run.allyHp[id] ?? 1) <= 0);
    if (!deadId) return { ok: false, msg: 'All deities in your squad are currently standing.', outcome: null };
    const cost = Math.max(10, Math.round(60 * (1 - disc)));
    if (run.obols < cost) return { ok: false, msg: `Requires ${cost} Duat Obols.`, outcome: null };
    run.obols -= cost;
    run.allyHp[deadId] = 0.65;
    run.pendingMerchant.revived = true;
    saveState();
    return {
      ok: true,
      msg: 'Revived fallen ally at 65% HP',
      outcome: { kind: 'revive', deityId: deadId, cost, title: 'Ally Revived', subtitle: 'Restored from the Duat at 65% Max HP.' },
    };
  }
  return { ok: false, msg: 'Unknown action.', outcome: null };
}

export function closeMerchantNode() {
  const lab = ensureLabState();
  const run = lab.activeRun;
  if (!run || !run.pendingMerchant) return false;
  advanceNodeCleared(run, run.pendingMerchant.nodeId);
  run.pendingMerchant = null;
  saveState();
  return true;
}

export function closeLabyrinthSummary() {
  const lab = ensureLabState();
  lab.activeRun = null;
  saveState();
}

export function abandonLabyrinthRun() {
  const lab = ensureLabState();
  lab.activeRun = null;
  saveState();
}
