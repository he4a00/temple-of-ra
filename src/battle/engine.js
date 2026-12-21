import { DEITY_MAP, ELEMENTS, STAGE_MAP } from '../data/gameData.js';
import { STORY_GUESTS } from '../data/storyData.js';
import { COMBAT_BALANCE, TRIAL_FLOORS, CONSTELLATION_FLOORS } from '../data/balance.js';
import { state, calcDeityStats, saveState, getActiveResonances, grantCanopicDrop } from '../core/state.js';
import { computeLabyrinthMods, getDifficultySpec } from '../core/labyrinth.js';
import { PATRON_PATHS } from '../data/labyrinthData.js';
import { CRYPT_MAP, getCryptTier } from '../data/cryptData.js';
import { sfx } from '../audio/sound.js';
import { getSkillChoreography, getEnemyChoreography, drawProjectile, drawImpactEffect, drawStatusAuras, getProjectilePos } from './choreography.js';
import {
  drawSolarBeamEffect,
  drawFlameBurstEffect,
  drawFlameClawEffect,
  drawNileRippleEffect,
  drawDuatSlashEffect,
  drawBreakShatterEffect,
  drawUnitStatusOverlays,
} from './vfx.js';

export const ELEMENTAL_REACTIONS = [
  {
    id: 'solar_flare',
    name: 'SOLAR FLARE',
    triggerEl: 'sun',
    reqStatuses: ['burn'],
    reqLabel: 'Burn',
    col: '#fb923c',
    col2: '#fff4c2',
    pct: 0.45,
    splash: false,
    consumeBurn: true,
    desc: 'Detonates Burn for +45% bonus Sun DMG and consumes 1T Burn.',
  },
  {
    id: 'scalding_mist',
    name: 'SCALDING MIST',
    triggerEl: 'nile',
    reqStatuses: ['burn'],
    reqLabel: 'Burn',
    col: '#5eead4',
    col2: '#f0f9ff',
    pct: 0.30,
    splash: false,
    applyWeaken: 2,
    desc: 'Deals +30% bonus Nile DMG and inflicts Weaken (2T).',
  },
  {
    id: 'soul_fracture',
    name: 'SOUL FRACTURE',
    triggerEl: 'duat',
    reqStatuses: ['armor_break', 'weaken'],
    reqLabel: 'Armor Break / Weaken',
    col: '#a855f7',
    col2: '#fde68a',
    pct: 0.35,
    splash: false,
    applyCurse: 2,
    bonusBreak: 1,
    desc: 'Deals +35% bonus Duat DMG, inflicts Curse (2T) & +1 Break.',
  },
  {
    id: 'eclipse_meltdown',
    name: 'ECLIPSE MELTDOWN',
    triggerEl: 'flame',
    reqStatuses: ['curse'],
    reqLabel: 'Curse',
    col: '#f43f5e',
    col2: '#d8b4fe',
    pct: 0.40,
    splash: true,
    desc: 'Deals +40% bonus Flame DMG and splashes 50% DMG to all other foes.',
  },
];

export const STATUS_META = {
  burn:        { label: 'Burn',        col: '#fb923c', desc: 'Takes Flame DoT each round. Triggers Solar Flare (Sun) or Scalding Mist (Nile).' },
  curse:       { label: 'Curse',       col: '#c084fc', desc: 'Takes +20% DMG. Triggers Eclipse Meltdown when struck by Flame.' },
  armor_break: { label: 'Armor Break', col: '#f5d073', desc: 'Takes increased DMG. Triggers Soul Fracture when struck by Duat.' },
  weaken:      { label: 'Weaken',      col: '#5eead4', desc: 'Outgoing DMG reduced. Triggers Soul Fracture when struck by Duat.' },
  stun:        { label: 'Stunned',     col: '#72d4e8', desc: 'Cannot act on their next turn.' },
  vulnerable:  { label: 'Vulnerable',  col: '#fb7185', desc: 'Interrupted! Takes +35% bonus DMG from all attacks.' },
  regen:       { label: 'Regen',       col: '#6bd69c', desc: 'Restores HP at the start of each round.' },
  atk_up:      { label: 'ATK Up',      col: '#f2c45a', desc: 'Deals +25% bonus Attack DMG.' },
  crit_up:     { label: 'Crit Up',     col: '#ffe59e', desc: 'Gains +20% Critical Rate.' },
  bleed:       { label: 'Bleed',       col: '#f87171', desc: 'Takes damage over time each round.' },
};

export function getPendingReaction(attackerEl, enemy) {
  if (!enemy || !enemy.alive || !enemy.statuses) return null;
  for (const r of ELEMENTAL_REACTIONS) {
    if (r.triggerEl === attackerEl && r.reqStatuses.some((st) => (enemy.statuses[st] || 0) > 0)) {
      return r;
    }
  }
  return null;
}

export class CardBattleEngine {
  constructor(canvas, imgMap, callbacks) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.IMG = imgMap;
    this.cb = callbacks; // { onUpdateUI, onCutin, onFinish, onToast }

    this.W = 960;
    this.H = 520;
    this.stage = null;
    this.mode = 'normal'; // 'normal' | 'hard' | 'trial' | 'labyrinth' | 'crypt'
    this.trialData = null;
    this.cryptData = null;
    this.cryptLaw = null;
    this.labyrinthNode = null;
    this.labMods = null;
    this.labResonance = null;
    this.labNextUltBonus = false;
    this.labRank3Buff = false;
    this.waves = [];
    this.waveIdx = 0;
    this.round = 1;
    this.apMax = 3;
    this.apLeft = 3;
    this.shufflesLeft = COMBAT_BALANCE.shufflePerRound;
    this.speed = [1, 2, 3].includes(state.battleSpeed) ? state.battleSpeed : 1;
    this.phase = 'idle'; // 'planning' | 'resolving' | 'ended'
    this.allies = [];
    this.reserve = null; // 4th squad slot waiting in reserve
    this.activeResonances = [];
    this.enemies = [];
    this.selectedEnemyIdx = 0;
    this.hoveredEnemyIdx = -1;
    this.hoveredCard = null;
    this.hand = [];
    this.queue = [];
    this.resolvingIdx = -1;
    this.dealStamp = 0;
    this.swapIdx = null;
    this.effects = [];
    this.projectiles = [];
    this.particles = [];
    this.floats = [];
    this.arenaMotes = Array.from({ length: 22 }, () => ({
      x: Math.random(), y: Math.random(),
      r: 0.9 + Math.random() * 1.7,
      vx: -0.008 - Math.random() * 0.012,
      vy: -0.012 - Math.random() * 0.016,
      a: 0.16 + Math.random() * 0.34,
    }));
    this.shake = 0;
    this.sunFlash = 0;
    this.bloomAlpha = 0;
    this.bloomCol = '#f5d073';
    this.hitStop = 0;
    this.focusDim = 0;
    this.targetFocusDim = 0;
    this.camZoom = 1;
    this.targetZoom = 1;
    this.time = 0;
    this.uidCounter = 1;
    this.anyDied = false;
  }

  wait(ms) {
    return new Promise(r => setTimeout(r, Math.max(45, Math.round(ms / this.speed))));
  }

  setSpeed(sp) {
    this.speed = [1, 2, 3].includes(sp) ? sp : 1;
    state.battleSpeed = this.speed;
    saveState();
  }

  resize() {
    const r = this.canvas.parentElement.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.W = Math.max(480, r.width);
    this.H = Math.max(300, r.height);
    this.canvas.width = Math.round(this.W * dpr);
    this.canvas.height = Math.round(this.H * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  makeAllyUnit(id, slotIdx, hasRa, hasScarab, resMods, guestSpec = null) {
    const d = DEITY_MAP[id];
    const o = guestSpec
      ? { lvl: guestSpec.lvl || 1, stars: guestSpec.stars || 1, insight: guestSpec.insight || 0, weapon: null, scroll: null, isGuest: true }
      : state.deities[id];
    const st = calcDeityStats(id, guestSpec);
    let hp = Math.round(st.hp * resMods.hpMult);
    let atk = Math.round(st.atk * resMods.atkMult);
    if (hasRa) atk = Math.round(atk * 1.18);
    if (hasScarab) atk = Math.round(atk * 1.10);
    const activeSets = st.activeSets || [];
    const hasSet4 = (sid) => activeSets.some(s => s.id === sid && s.count >= 4);
    const lm = this.labMods;
    if (lm) {
      hp = Math.round(hp * (1 + (lm.hpPct || 0)));
      atk = Math.round(atk * (1 + (lm.atkPct || 0)));
    }
    let startShield = (id === 'medjay' && st.sigActive) ? Math.round(hp * 0.30) : 0;
    if (hasSet4('giza')) startShield += Math.round(hp * 0.20);
    if (lm && lm.startShieldPct > 0) startShield += Math.round(hp * lm.startShieldPct * (1 + (lm.shieldPowerPct || 0)));
    const startHpRatio = lm && this.labyrinthRun?.allyHp && typeof this.labyrinthRun.allyHp[id] === 'number'
      ? this.labyrinthRun.allyHp[id]
      : 1;
    const entryHp = lm ? Math.max(1, Math.round(hp * startHpRatio * (lm.entryHpMult || 1))) : hp;
    return {
      id, d, o, idx: slotIdx,
      isGuest: !!guestSpec,
      hp: startHpRatio <= 0 ? 0 : entryHp, maxHp: hp, displayHp: startHpRatio <= 0 ? 0 : entryHp, shield: startShield,
      atk,
      def: st.def || 90,
      crit: st.crit + resMods.critAdd + (lm?.critAdd || 0),
      critDmg: (st.critDmg || 1.55) + (lm?.critDmgAdd || 0),
      elemDmg: (st.elemDmg || 0) + (lm?.elemDmgAdd || 0),
      breakEff: st.breakEff || 0,
      effPotency: st.effPotency || 0,
      activeSets,
      critMoxieUsed: false,
      ultMult: st.ultMult + resMods.ultMult,
      sigActive: st.sigActive,
      moxie: Math.min(5, st.startMoxie + (lm?.startMoxie || 0)),
      statuses: {},
      sandShieldUsed: false,
      alive: startHpRatio > 0, lunge: 0, dashX: 0, dashY: 0, hitFlash: 0, deathFade: 0,
      report: { dmg: 0, heal: 0, taken: 0 },
    };
  }

  buildEnemyList(rawList, slideIn = false) {
    const isHard = this.mode === 'hard';
    const labDiff = this.mode === 'labyrinth' ? getDifficultySpec(this.labyrinthRun?.difficulty || 1) : null;
    const cryptTier = this.mode === 'crypt' ? getCryptTier(this.cryptData?.tier || 1) : null;
    const hpM = this.mode === 'crypt'
      ? (cryptTier.hpMult || 1)
      : this.mode === 'labyrinth'
      ? (labDiff.hpMult || 1)
      : (this.mode === 'trial' ? (this.trialData.hpM || 1) : (isHard ? COMBAT_BALANCE.hardModeHpMult : 1));
    const atkM = this.mode === 'crypt'
      ? (cryptTier.atkMult || 1)
      : this.mode === 'labyrinth'
      ? (labDiff.atkMult || 1) * (this.labMods?.enemyAtkMult || 1)
      : (this.mode === 'trial' ? (this.trialData.atkM || 1) : (isHard ? COMBAT_BALANCE.hardModeAtkMult : 1));
    const startShPct = this.mode === 'trial' ? (this.trialData.startShield || 0) : 0;

    return rawList.map((e, i) => {
      const maxHp = Math.round(e.hp * hpM);
      const atk = Math.round(e.atk * atkM);
      return {
        ...e, idx: i, hp: maxHp, maxHp, displayHp: maxHp, atk,
        shield: startShPct > 0 ? Math.round(maxHp * startShPct) : 0,
        art: 'enemy_' + e.type,
        moxie: e.isBoss ? 1 : 0,
        maxMoxie: e.isBoss ? 3 : 4,
        breakVal: 0,
        breakMax: COMBAT_BALANCE.enemyBreakMax(!!e.isBoss),
        broken: false,
        phase2: false,
        statuses: {}, alive: true, lunge: 0, dashX: 0, dashY: 0, hitFlash: 0,
        deathFade: 0, enterX: slideIn ? 120 + i * 36 : 0,
        intent: { type: 'attack', dmg: atk, label: `${atk}` },
      };
    });
  }

  start(stageId, opts = {}) {
    this.mode = opts.mode || 'normal';
    this.trialData = null;
    this.cryptData = null;
    this.cryptLaw = null;
    this.labyrinthNode = null;
    this.labyrinthRun = null;
    this.labMods = null;
    this.labResonance = null;
    this.labNextUltBonus = false;
    this.labRank3Buff = false;

    if (this.mode === 'crypt') {
      const crypt = CRYPT_MAP[opts.cryptId] || CRYPT_MAP.sun_king;
      const tierSpec = getCryptTier(opts.tier || 1);
      this.cryptData = { cryptId: crypt.id, tier: tierSpec.tier, roman: tierSpec.roman, name: crypt.name };
      this.cryptLaw = crypt.lawId;
      this.stage = {
        id: `CRYPT-${tierSpec.roman}`,
        title: `${crypt.name} ${tierSpec.roman}`,
        gold: tierSpec.gold,
        dust: tierSpec.dust,
        ankh: 0,
        scarab: 0,
        isBoss: true,
        waves: [crypt.enemies],
        enemies: crypt.enemies,
      };
    } else if (this.mode === 'labyrinth') {
      const node = opts.labyrinthNode;
      const run = opts.labyrinthRun;
      this.labyrinthNode = node;
      this.labyrinthRun = run;
      this.labMods = computeLabyrinthMods(run);
      if (this.labMods.resonance.tier >= 3) {
        this.labResonance = {
          ...this.labMods.resonance,
          charge: Math.min(100, 45 + (this.labMods.startResCharge || 0)),
          maxCharge: 100,
        };
      }
      const enc = node?.encounter || { title: 'Duat Gate', enemies: [{ type: 'scarab', name: 'Duat Scarab', el: 'duat', hp: 520, atk: 84 }] };
      this.stage = {
        id: `LAB-${node?.id || '0'}`,
        title: enc.title || 'Duat Chamber',
        gold: 0,
        dust: 0,
        ankh: 0,
        scarab: 0,
        isBoss: node?.type === 'boss' || node?.type === 'elite',
        waves: enc.waves || [enc.enemies],
        enemies: enc.enemies,
      };
    } else if (this.mode === 'trial') {
      const constKey = opts.constellation && CONSTELLATION_FLOORS[opts.constellation] ? opts.constellation : 'sah';
      this.trialConstellation = constKey;
      const pool = CONSTELLATION_FLOORS[constKey] || TRIAL_FLOORS;
      const fl = pool.find(f => f.floor === (opts.floor || 1)) || pool[0];
      this.trialData = fl;
      this.stage = {
        id: `T-${fl.floor}`,
        title: fl.title,
        gold: fl.gold,
        dust: fl.dust,
        ankh: fl.ankh,
        scarab: fl.scarab || 0,
        isBoss: !!fl.isBoss,
        waves: fl.waves || [fl.enemies],
        enemies: fl.enemies,
      };
    } else {
      this.stage = STAGE_MAP[stageId] || STAGE_MAP['1-1'];
    }

    this.waves = this.stage.waves ? this.stage.waves : [this.stage.enemies];
    this.waveIdx = 0;
    this.round = 1;
    this.phase = 'planning';
    this.anyDied = false;
    this.effects = [];
    this.projectiles = [];
    this.particles = [];
    this.floats = [];
    this.queue = [];
    this.hand = [];
    this.swapIdx = null;
    this.hoveredCard = null;
    this.camZoom = 1;
    this.targetZoom = 1;

    const squad = state.squad.slice(0, 4);
    const guestMap = {};
    let guestToast = null;
    if (this.mode === 'normal' && STORY_GUESTS[stageId]) {
      const g = STORY_GUESTS[stageId];
      if (!state.deities[g.deityId] && !squad.includes(g.deityId)) {
        guestMap[g.deityId] = g;
        if (squad.length < 3) {
          squad.push(g.deityId);
        } else if (squad.length === 3) {
          squad.splice(2, 0, g.deityId); // Place Guest in Slot 3 frontline, shift 3rd to Reserve
        } else {
          squad[2] = g.deityId; // Spotlight Guest in Slot 3 for this story battle
        }
        guestToast = `Story Guest Joined: ${DEITY_MAP[g.deityId].name}`;
      }
    }

    this.activeResonances = getActiveResonances(squad);
    const resMods = { hpMult: 1, atkMult: 1, critAdd: 0, ultMult: 0 };
    this.activeResonances.forEach(r => r.apply(resMods));

    const hasRa = squad.includes('ra');
    const hasScarab = squad.some(id => !guestMap[id] && state.deities[id]?.scroll === 'scr_scarab');

    const frontline = squad.slice(0, 3);
    this.allies = frontline.map((id, i) => this.makeAllyUnit(id, i, hasRa, hasScarab, resMods, guestMap[id] || null));
    this.reserve = squad[3] ? { id: squad[3], hasRa, hasScarab, resMods, guestSpec: guestMap[squad[3]] || null } : null;
    if (this.labMods && this.allies.every(a => !a.alive) && this.allies[0]) {
      this.allies[0].alive = true;
      this.allies[0].hp = Math.max(1, Math.round(this.allies[0].maxHp * 0.25));
    }
    this.apMax = 3 + (this.labMods?.bonusAp || 0);
    if (guestToast && this.cb.onToast) setTimeout(() => this.cb.onToast(guestToast), 260);

    this.enemies = this.buildEnemyList(this.waves[0]);
    this.selectedEnemyIdx = 0;
    const boss = this.enemies.find(e => e.isBoss);
    if (boss) {
      sfx.setMood('boss');
      sfx.bossHorn();
      if (this.cb.onBossWave) this.cb.onBossWave(boss);
    }
    this.beginRound();
  }

  computeEnemyIntent(e) {
    if (!e.alive) return { type: 'dead', label: '' };
    if (e.statuses.stun > 0) {
      return { type: 'stunned', label: e.broken ? 'BROKEN' : 'STUNNED' };
    }
    const wMult = e.statuses.weaken > 0 ? COMBAT_BALANCE.weakenMult : 1;
    const p2Mult = e.phase2 ? 1.18 : 1;
    if (e.isBoss && e.moxie >= e.maxMoxie) {
      e.chargingUlt = true;
      const dmg = Math.round(e.atk * 1.45 * wMult * p2Mult);
      return { type: 'aoe', dmg, isUlt: true, charging: true, label: `CHARGING ULT ${dmg}` };
    }
    e.chargingUlt = false;
    if (e.isBoss && this.round % 2 === 0) {
      const dmg = Math.round(e.atk * 0.95 * wMult * p2Mult);
      return { type: 'aoe', dmg, label: `AOE ${dmg}` };
    }
    const dmg = Math.round(e.atk * wMult * p2Mult);
    return { type: 'attack', dmg, label: `${dmg}` };
  }

  beginRound() {
    this.phase = 'planning';
    this.apLeft = this.apMax;
    this.shufflesLeft = COMBAT_BALANCE.shufflePerRound + (this.labMods?.bonusShuffle || 0);
    this.labRank3Buff = false;
    if (this.labMods?.healTurnPct > 0 && this.round > 1) {
      this.allies.filter(a => a.alive).forEach(al => {
        const amt = Math.round(al.maxHp * this.labMods.healTurnPct);
        if (amt > 0 && al.hp < al.maxHp) this.healAlly(al, al, amt);
      });
    }
    if (this.labResonance) this.addResonanceCharge(this.round === 1 ? 0 : 10);
    this.queue = [];
    this.resolvingIdx = -1;
    this.dealStamp++;
    this.swapIdx = null;
    this.hoveredCard = null;
    this.targetFocusDim = 0;
    this.allies.forEach(a => { a.critMoxieUsed = false; a.dashAnim = null; a.dashX = 0; a.dashY = 0; });
    this.enemies.forEach(e => { e.dashAnim = null; e.dashX = 0; e.dashY = 0; });

    this.enemies.forEach(e => {
      if (e.alive) e.intent = this.computeEnemyIntent(e);
    });

    // Ensure selected enemy is alive
    if (!this.enemies[this.selectedEnemyIdx]?.alive) {
      const firstAlive = this.enemies.findIndex(e => e.alive);
      this.selectedEnemyIdx = firstAlive >= 0 ? firstAlive : 0;
    }

    // Add Ultimate cards for any living ally at 5 Moxie
    this.allies.forEach(a => {
      if (a.alive && a.moxie >= 5 && !this.hand.some(c => c.isUlt && c.deityId === a.id)) {
        this.hand.unshift(this.makeUltCard(a));
      }
    });

    // Refill hand up to 7 cards from living allies
    const living = this.allies.filter(a => a.alive);
    while (this.hand.length < 7 && living.length > 0) {
      const a = living[Math.floor(Math.random() * living.length)];
      const tmpl = a.d.cards[Math.floor(Math.random() * a.d.cards.length)];
      this.hand.push(this.makeCard(a, tmpl, 1));
    }

    this.resolveAutoMerges(false);
    sfx.cardDeal?.();
    this.cb.onUpdateUI();
    if (this.autoMode && this.phase === 'planning') {
      clearTimeout(this._autoTimer);
      this._autoTimer = setTimeout(() => {
        if (this.autoMode && this.phase === 'planning') this.autoPickTurn();
      }, Math.round(420 / this.speed));
    }
  }

  shuffleHand() {
    if (this.phase !== 'planning') return false;
    if (this.shufflesLeft <= 0) {
      this.cb.onToast('Tuned Shuffle already used this round');
      return false;
    }
    sfx.unlock();
    const living = this.allies.filter(a => a.alive);
    if (!living.length) return false;
    const ults = this.hand.filter(c => c.isUlt);
    const keepCount = Math.max(0, 7 - ults.length);
    const fresh = [];
    for (let i = 0; i < keepCount; i++) {
      const a = living[Math.floor(Math.random() * living.length)];
      const tmpl = a.d.cards[Math.floor(Math.random() * a.d.cards.length)];
      fresh.push(this.makeCard(a, tmpl, 1));
    }
    this.hand = [...ults, ...fresh];
    this.shufflesLeft--;
    this.swapIdx = null;
    sfx.cardSwap();
    this.resolveAutoMerges(true);
    this.cb.onToast('Tuned Shuffle — Fresh Incantations Drawn');
    this.cb.onUpdateUI();
    return true;
  }

  cycleTarget(dir = 1) {
    if (this.phase !== 'planning') return;
    const aliveIdxs = this.enemies.map((e, i) => e.alive ? i : -1).filter(i => i >= 0);
    if (aliveIdxs.length <= 1) return;
    const curPos = Math.max(0, aliveIdxs.indexOf(this.selectedEnemyIdx));
    const nextPos = (curPos + dir + aliveIdxs.length) % aliveIdxs.length;
    this.selectedEnemyIdx = aliveIdxs[nextPos];
    sfx.cardSelect();
    this.cb.onUpdateUI();
  }

  makeCard(ally, tmpl, star = 1) {
    return {
      uid: this.uidCounter++,
      deityId: ally.id,
      cardId: tmpl.id,
      star,
      isUlt: false,
      name: tmpl.name,
      type: tmpl.type,
      target: tmpl.target,
      element: ally.d.element,
      tmpl,
      justMerged: false,
    };
  }

  makeUltCard(ally) {
    return {
      uid: this.uidCounter++,
      deityId: ally.id,
      cardId: ally.id + '_ult',
      star: 3,
      isUlt: true,
      name: ally.d.ult.name,
      type: ally.d.ult.type,
      target: ally.d.ult.target,
      element: ally.d.element,
      tmpl: ally.d.ult,
      justMerged: false,
    };
  }

  canPairMerge(a, b) {
    return !!(a && b && !a.isUlt && !b.isUlt && a.cardId === b.cardId && a.star === b.star && a.star < 3);
  }

  getMergeTargets(fromIdx) {
    const src = this.hand[fromIdx];
    const set = new Set();
    if (!src || src.isUlt || src.star >= 3) return set;
    this.hand.forEach((c, i) => {
      if (i !== fromIdx && this.canPairMerge(src, c)) set.add(i);
    });
    return set;
  }

  resolveAutoMerges(grantMoxie = true) {
    let merged = true;
    let count = 0;
    while (merged) {
      merged = false;
      for (let i = 0; i < this.hand.length - 1; i++) {
        const a = this.hand[i], b = this.hand[i + 1];
        if (this.canPairMerge(a, b)) {
          a.star++;
          a.justMerged = true;
          this.hand.splice(i + 1, 1);
          merged = true;
          count++;
          if (grantMoxie) {
            state.stats.merges++;
            const al = this.allies.find(x => x.id === a.deityId && x.alive);
            const bonus = (state.squad.some(id => state.deities[id]?.scroll === 'scr_scarab') ? 2 : 1) + (this.labMods?.mergeMoxie || 0);
            if (al) al.moxie = Math.min(5, al.moxie + bonus);
            if (this.labResonance) this.addResonanceCharge(18);
            if (this.labMods?.mergeBolt) this.fireCurioMergeBolt(al || this.allies.find(x => x.alive));
            sfx.cardMerge();
            this.cb.onToast(`MERGED ★${a.star} ${a.name}  •  +${bonus} Moxie`);
          }
          break;
        }
      }
    }
    return count;
  }

  moveHandCard(fromIdx, toIdx) {
    if (this.phase !== 'planning') return false;
    if (fromIdx === toIdx || fromIdx < 0 || toIdx < 0 || fromIdx >= this.hand.length || toIdx >= this.hand.length) return false;
    if (this.apLeft <= 0) {
      this.cb.onToast('No AP left to reposition cards');
      return false;
    }
    sfx.unlock();
    const [moved] = this.hand.splice(fromIdx, 1);
    this.hand.splice(toIdx, 0, moved);
    this.swapIdx = null;
    this.apLeft--;
    const merges = this.resolveAutoMerges(true);
    if (!merges) sfx.cardSwap();
    this.cb.onUpdateUI();
    return true;
  }

  clickHandCard(idx) {
    if (this.phase !== 'planning') return;
    sfx.unlock();

    if (this.swapIdx !== null) {
      if (this.swapIdx === idx) { this.swapIdx = null; this.cb.onUpdateUI(); return; }
      if (this.apLeft <= 0) { this.cb.onToast('No AP left to move cards'); this.swapIdx = null; this.cb.onUpdateUI(); return; }
      const tmp = this.hand[this.swapIdx];
      this.hand[this.swapIdx] = this.hand[idx];
      this.hand[idx] = tmp;
      this.swapIdx = null;
      this.apLeft--;
      const merges = this.resolveAutoMerges(true);
      if (!merges) sfx.cardSwap();
      this.cb.onUpdateUI();
      return;
    }

    if (this.apLeft <= 0) {
      this.cb.onToast('Press Execute (Space) to unleash queued cards');
      return;
    }
    const card = this.hand[idx];
    if (!card) return;
    const owner = this.allies.find(a => a.id === card.deityId);
    if (!owner || !owner.alive) { this.cb.onToast('That Resonator has fallen'); return; }

    this.hand.splice(idx, 1);
    this.queue.push(card);
    this.apLeft--;
    this.hoveredCard = null;
    sfx.cardSelect();
    this.resolveAutoMerges(true);
    this.cb.onUpdateUI();
  }

  toggleSwap(idx) {
    if (this.phase !== 'planning') return;
    if (this.apLeft <= 0 && this.swapIdx !== idx) {
      this.cb.onToast('No AP left to move cards');
      return;
    }
    this.swapIdx = this.swapIdx === idx ? null : idx;
    sfx.cardSelect();
    this.cb.onUpdateUI();
  }

  undoQueued(qIdx) {
    if (this.phase !== 'planning') return;
    const [card] = this.queue.splice(qIdx, 1);
    if (card) {
      this.hand.push(card);
      this.apLeft++;
      sfx.cardSwap();
      this.cb.onUpdateUI();
    }
  }

  clearQueue() {
    if (this.phase !== 'planning' || this.queue.length === 0) return;
    while (this.queue.length > 0) {
      this.hand.push(this.queue.pop());
      this.apLeft++;
    }
    sfx.cardSwap();
    this.cb.onUpdateUI();
  }

  toggleAutoMode() {
    this.autoMode = !this.autoMode;
    clearTimeout(this._autoTimer);
    sfx.cardSelect();
    this.cb.onToast(this.autoMode ? 'Auto-Battle Enabled' : 'Auto-Battle Paused');
    this.cb.onUpdateUI();
    if (this.autoMode && this.phase === 'planning') {
      this.autoPickTurn();
    }
  }

  autoPickTurn() {
    if (this.phase !== 'planning') return;
    sfx.unlock();
    const selE = this.enemies[this.selectedEnemyIdx]?.alive
      ? this.enemies[this.selectedEnemyIdx]
      : this.enemies.find(e => e.alive);
    while (this.apLeft > 0 && this.hand.length > 0) {
      const needHeal = this.allies.some(a => a.alive && a.hp / a.maxHp < 0.62);
      let bestIdx = 0, bestScore = -1;
      this.hand.forEach((c, i) => {
        const owner = this.allies.find(a => a.id === c.deityId);
        if (!owner || !owner.alive) return;
        let sc = c.star * 12 + (c.isUlt ? 58 : 0);
        if (c.type === 'attack' && selE && ELEMENTS[c.element]?.beats === selE.el) sc += 18;
        if (c.target === 'all' && this.enemies.filter(e => e.alive).length >= 2) sc += 10;
        if (needHeal && (c.type === 'heal' || c.type === 'buff')) sc += 36;
        if (sc > bestScore) { bestScore = sc; bestIdx = i; }
      });
      if (bestScore < 0) break;
      const [card] = this.hand.splice(bestIdx, 1);
      this.queue.push(card);
      this.apLeft--;
      this.resolveAutoMerges(true);
    }
    this.cb.onUpdateUI();
    if (this.queue.length > 0) this.executeTurn();
  }

  async executeTurn() {
    if (this.phase !== 'planning' || this.queue.length === 0) return;
    this.phase = 'resolving';
    this.swapIdx = null;
    this.hoveredCard = null;
    this.turnAttackChain = 0;
    this.cb.onUpdateUI();

    for (let qi = 0; qi < this.queue.length; qi++) {
      const card = this.queue[qi];
      this.resolvingIdx = qi;
      this.cb.onUpdateUI();
      if (this.enemies.every(e => !e.alive)) break;
      const actor = this.allies.find(a => a.id === card.deityId);
      if (!actor || !actor.alive) continue;

      if (card.isUlt) {
        actor.moxie = 0;
        this.targetZoom = 1.09;
        sfx.ult();
        this.cb.onCutin(actor.d);
        await this.wait(820);
        this.targetZoom = 1.0;
        if (actor.o.scroll === 'scr_oasis') {
          const sl = state.scrolls.scr_oasis?.lvl || 1;
          const h = Math.round(actor.maxHp * (0.18 + (sl - 1) * 0.04));
          this.healAlly(actor, actor, h);
        }
      } else {
        actor.moxie = Math.min(5, actor.moxie + 1 + (card.tmpl.bonusMoxie ? card.tmpl.bonusMoxie[card.star - 1] : 0));
      }

      actor.lunge = 1;
      await this.resolveCardEffect(actor, card);
      this.enemies.forEach(e => { if (e.alive) e.intent = this.computeEnemyIntent(e); });
      this.cb.onUpdateUI();
      await this.wait(280);
    }

    // 3-Card Chain Resonance Finisher ("Solar Surge")
    if (this.turnAttackChain >= 3 && this.enemies.some(e => e.alive)) {
      await this.triggerSolarSurge();
    }
    this.resolvingIdx = -1;

    if (await this.checkWaveOrEnd()) return;

    // End-of-Player-Phase Passives & Enemy Burn / Bleed / Curse DoT + Ally Regen
    this.allies.forEach(a => {
      if (!a.alive) return;
      if (a.id === 'lotus') {
        const low = this.allies.filter(x => x.alive).sort((u, v) => (u.hp / u.maxHp) - (v.hp / v.maxHp))[0];
        if (low && low.hp < low.maxHp) this.healAlly(a, low, Math.round(low.maxHp * 0.08 * (1 + (a.effPotency || 0) * 0.5)));
      }
      if (a.statuses.regen > 0 && a.hp < a.maxHp) {
        this.healAlly(a, a, Math.round(a.maxHp * 0.08));
      }
    });
    for (const e of this.enemies) {
      if (!e.alive) continue;
      if (e.statuses.burn > 0) {
        const rate = e.isBoss ? COMBAT_BALANCE.bossBurnPct : COMBAT_BALANCE.normalBurnPct;
        const bdmg = Math.max(14, Math.round(e.maxHp * rate));
        e.hp = Math.max(0, e.hp - bdmg);
        const pos = this.enemyPos(e.idx);
        this.pushFloat({ x: pos.x, y: pos.y - 74, text: `BURN -${bdmg}`, col: '#fb923c', life: 0.85, size: 13, lane: 'dmg' });
      }
      if (e.alive && e.hp > 0 && e.statuses.bleed > 0) {
        const ldmg = Math.max(12, Math.round(e.maxHp * 0.05));
        e.hp = Math.max(0, e.hp - ldmg);
        const pos = this.enemyPos(e.idx);
        this.pushFloat({ x: pos.x, y: pos.y - 90, text: `BLEED -${ldmg}`, col: '#fb7185', life: 0.85, size: 12, lane: 'dmg' });
      }
      if (e.alive && e.hp <= 0) this.onEnemyKilled(e);
      else if (e.alive) this.checkBossPhase2(e);
    }
    if (await this.checkWaveOrEnd()) return;

    // Enemy Turn
    await this.wait(250);
    for (const e of this.enemies) {
      if (!e.alive) continue;
      e.intent = this.computeEnemyIntent(e);

      if (e.intent.type === 'stunned') {
        const pos = this.enemyPos(e.idx);
        this.pushFloat({ x: pos.x, y: pos.y - 102, text: e.broken ? 'BROKEN' : 'STUNNED', col: '#f5d073', life: 0.85, size: 11, lane: 'tag' });
        this.tickStatuses(e);
        if (e.broken && !e.statuses.stun) {
          e.broken = false;
          e.breakVal = 0;
        }
        await this.wait(320);
        continue;
      }

      await this.resolveEnemyAttack(e);
      if (e.isBoss && !e.intent.isUlt) e.moxie = Math.min(e.maxMoxie, e.moxie + 1);

      this.tickStatuses(e);
      this.cb.onUpdateUI();
      await this.wait(290);
      if (await this.checkWaveOrEnd()) return;
    }

    // Ally burn ticks (e.g., from Apophis Phase 2)
    this.allies.forEach(a => {
      if (a.alive && a.statuses.burn > 0) {
        const bdmg = Math.max(10, Math.round(a.maxHp * 0.05));
        this.damageAlly(a, bdmg);
      }
      this.tickStatuses(a);
    });
    if (await this.checkWaveOrEnd()) return;

    this.round++;
    this.beginRound();
  }

  checkBossPhase2(e) {
    if (!e.isBoss || e.phase2 || !e.alive || e.hp / e.maxHp > 0.5) return;
    e.phase2 = true;
    this.shake = 14;
    this.sunFlash = 0.35;
    this.crimsonPulse = 0.78;
    const pos = this.enemyPos(e.idx);
    if (e.type === 'colossus') {
      const sh = Math.round(e.maxHp * 0.28);
      e.shield += sh;
      this.effects.push({ kind: 'wave', x: pos.x, y: pos.y, r: 92, col: '#e5be6d', life: 0.5, maxLife: 0.5 });
      this.pushFloat({ x: pos.x, y: pos.y - 118, text: 'PHASE II: AEGIS', col: '#f5d073', life: 1.1, size: 12, lane: 'tag' });
      this.cb.onToast('PHASE II — Sandstone Colossus raises an Ancient Shield!');
    } else {
      e.atk = Math.round(e.atk * 1.15);
      this.effects.push({ kind: 'flame', x: pos.x, y: pos.y - 30, r: 96, col: '#df7462', life: 0.55, maxLife: 0.55 });
      this.pushFloat({ x: pos.x, y: pos.y - 118, text: 'PHASE II: CHAOS', col: '#fb7185', life: 1.1, size: 12, lane: 'tag' });
      this.cb.onToast('PHASE II — Apophis awakens Coils of Chaos (+ATK & Burn)!');
    }
    sfx.bossHorn();
  }

  spawnElementVfx(element, x, y, isUlt) {
    if (element === 'sun') {
      this.effects.push({ kind: 'sunbeam', x, y, w: isUlt ? 76 : 36, life: 0.42, maxLife: 0.42 });
      this.effects.push({ kind: 'wave', x, y: y - 16, r: isUlt ? 115 : 68, col: '#f5d073', life: 0.38, maxLife: 0.38 });
      this.dust(x, y - 26, '#f5d073', isUlt ? 26 : 12, 130);
    } else if (element === 'duat') {
      this.effects.push({ kind: 'duat', x, y: y - 40, r: isUlt ? 105 : 64, life: 0.4, maxLife: 0.4 });
      this.effects.push({ kind: 'wave', x, y: y - 18, r: isUlt ? 105 : 60, col: '#b692f6', life: 0.38, maxLife: 0.38 });
      this.dust(x, y - 28, '#c4a0e8', isUlt ? 24 : 12, 120);
    } else if (element === 'nile') {
      this.effects.push({ kind: 'wave', x, y, r: isUlt ? 110 : 72, col: '#5eead4', life: 0.45, maxLife: 0.45 });
      this.effects.push({ kind: 'nile_arc', x, y: y - 34, r: isUlt ? 88 : 54, life: 0.42, maxLife: 0.42 });
      this.dust(x, y - 24, '#7dd3fc', isUlt ? 22 : 11, 105);
    } else {
      this.effects.push({ kind: 'flame_claw', x, y: y - 36, r: isUlt ? 98 : 60, life: 0.38, maxLife: 0.38 });
      this.effects.push({ kind: 'flame', x, y: y - 34, r: isUlt ? 96 : 58, col: '#df7462', life: 0.42, maxLife: 0.42 });
      this.dust(x, y - 28, '#fb923c', isUlt ? 26 : 14, 145);
    }
  }

  pushFloat(opts) {
    const lane = opts.lane || 'dmg';
    let x = opts.x;
    let y = Math.max(30, opts.y);
    if (lane === 'tag') {
      // Dedicated upper pill lane: stack cleanly upward with zero overlap
      y = Math.max(34, Math.min(y, this.H * 0.48));
      let guard = 0;
      while (guard < 6 && this.floats.some(f => f.lane === 'tag' && Math.abs(f.x - x) < 118 && Math.abs(f.y - y) < 22)) {
        y = Math.max(30, y - 23);
        guard++;
      }
    } else {
      // Damage lane: fan horizontally first, then step upward if still crowded
      const offsets = [0, 30, -30, 56, -56];
      let placed = false;
      for (const off of offsets) {
        const cx = x + off;
        if (!this.floats.some(f => (f.lane || 'dmg') === 'dmg' && Math.abs(f.x - cx) < 46 && Math.abs(f.y - y) < 22)) {
          x = cx;
          placed = true;
          break;
        }
      }
      if (!placed) y = Math.max(34, y - 22);
    }
    this.floats.push({ isPill: lane === 'tag', lane, age: 0, ...opts, x, y });
  }

  sparks(x, y, col, n = 10, spd = 220, dirAngle = null) {
    for (let i = 0; i < n; i++) {
      const a = dirAngle !== null ? (dirAngle + (Math.random() - 0.5) * 1.1) : (Math.random() * Math.PI * 2);
      const v = (0.45 + Math.random() * 0.75) * spd;
      this.particles.push({
        x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 18,
        life: 0.22 + Math.random() * 0.18, maxLife: 0.4,
        size: 3 + Math.random() * 3, col, spark: true,
      });
    }
  }

  spawnSkillImpact(visual, element, x, y, isHeavy = false) {
    if (visual === 'dash_claw' || visual === 'claw_flurry' || visual === 'flame_crescent' || visual === 'jackal_pounce') {
      this.effects.push({ kind: 'claw_cross', x, y, r: isHeavy ? 68 : 52, col: visual === 'jackal_pounce' ? '#fb7185' : '#f97316', life: 0.34, maxLife: 0.34 });
      this.sparks(x, y - 34, '#fde68a', isHeavy ? 14 : 9, 250);
    } else if (visual === 'dash_spear' || visual === 'falcon_javelin' || visual === 'solar_lance' || visual === 'spear_rain') {
      this.effects.push({ kind: 'pierce_cone', x, y, col: '#f5d073', heavy: isHeavy, life: 0.32, maxLife: 0.32 });
      this.sparks(x, y - 34, '#fff2be', isHeavy ? 14 : 9, 260, 0);
    } else if (visual === 'water_tendril') {
      this.effects.push({ kind: 'nile_splash', x, y, life: 0.38, maxLife: 0.38 });
      this.sparks(x, y - 30, '#99f6e4', isHeavy ? 12 : 8, 190);
    } else if (visual === 'duat_bolt' || visual === 'scales_beam' || visual === 'maat_judgment' || visual === 'scarab_orb') {
      this.effects.push({ kind: 'duat_fracture', x, y, life: 0.38, maxLife: 0.38 });
      this.sparks(x, y - 34, '#d8b4fe', isHeavy ? 14 : 9, 220);
    } else if (visual === 'giza_wall_slam' || visual === 'colossus_quake' || visual === 'colossus_boulder') {
      this.effects.push({ kind: 'giza_debris', x, y, life: 0.44, maxLife: 0.44 });
      this.sparks(x, y - 16, '#f5d073', 12, 210, -Math.PI / 2);
    } else {
      this.spawnElementVfx(element, x, y, isHeavy);
      this.sparks(x, y - 32, ELEMENTS[element]?.color || '#f5d073', isHeavy ? 14 : 8, 220);
    }
  }

  startUnitDash(unit, fromX, fromY, toX, toY, rushMs, col = '#f5d073') {
    const dur = Math.max(0.07, rushMs / 1000 / this.speed);
    unit.dashAnim = { phase: 'rush', t: 0, dur, x0: 0, y0: 0, x1: toX - fromX, y1: toY - fromY, arc: 0 };
    // Spawn 3 translucent sprite-ghost afterimages along the rush path
    const im = this.IMG[unit.d ? unit.d.art : unit.art];
    const h = unit.d ? (unit.id === 'ra' ? 158 : 138) : (unit.isBoss ? 196 : 118);
    const w = im && im.naturalHeight ? h * (im.naturalWidth / im.naturalHeight) : h * 0.8;
    [0.25, 0.52, 0.78].forEach((f, idx) => {
      this.spawnProjectile({
        visual: 'sprite_ghost', im, w, h, col,
        x0: fromX + (toX - fromX) * f, y0: fromY + (toY - fromY) * f,
        x1: fromX + (toX - fromX) * f, y1: fromY + (toY - fromY) * f,
        durMs: rushMs + 120 + idx * 45, alpha: 0.24 + idx * 0.08,
      });
    });
  }

  returnUnitDash(unit, returnMs = 210) {
    const dur = Math.max(0.09, returnMs / 1000 / this.speed);
    unit.dashAnim = { phase: 'return', t: 0, dur, x0: unit.dashX || 0, y0: unit.dashY || 0, x1: 0, y1: 0, arc: 28 };
  }

  spawnProjectile(opts) {
    this.projectiles.push({
      elapsed: 0,
      dur: Math.max(0.08, (opts.durMs || 260) / 1000 / this.speed),
      seed: Math.random() * 100,
      ...opts,
    });
  }

  async resolveEnemyAttack(e) {
    const ch = getEnemyChoreography(e);
    const ePos = this.enemyPos(e.idx);
    const eH = e.isBoss ? 196 : 118;
    const livingAllies = this.allies.filter(a => a.alive);
    if (!livingAllies.length) return;

    this.cb.onCastBanner?.({
      actorName: e.name,
      skillName: ch.skillName,
      star: 0,
      isUlt: !!e.intent.isUlt,
      element: e.el,
      isEnemy: true,
    });

    const targets = e.intent.type === 'aoe'
      ? livingAllies
      : [this.allies.find(a => a.alive && a.d.role === 'Vanguard') || livingAllies[0]];

    if (e.intent.isUlt) { e.moxie = 0; this.shake = 10; }
    sfx[ch.sfxLaunch]?.();

    const firstPos = this.allyPos(targets[0].idx);
    this.targetFocusDim = 0.14;
    if (ch.mode === 'dash') {
      this.startUnitDash(e, ePos.x, ePos.y, firstPos.x + 68, firstPos.y, ch.travelMs, '#fb7185');
    } else if (ch.mode === 'aoe_slam') {
      this.spawnProjectile({ visual: ch.visual, x0: ePos.x, y0: ePos.y - 60, x1: this.W * 0.21, y1: this.H * 0.72, durMs: ch.travelMs });
    } else {
      targets.forEach(a => {
        const aPos = this.allyPos(a.idx);
        this.spawnProjectile({
          visual: ch.visual,
          x0: ePos.x - 24, y0: ePos.y - eH * 0.55,
          x1: aPos.x, y1: aPos.y - 62,
          arc: ch.visual === 'colossus_boulder' ? 70 : 18,
          durMs: ch.travelMs,
        });
      });
    }

    await this.wait(ch.travelMs);
    targets.forEach(a => {
      if (!a.alive) return;
      const ap = this.allyPos(a.idx);
      this.spawnSkillImpact(ch.visual, e.el, ap.x, ap.y, !!e.intent.isUlt);
      this.damageAlly(a, e.intent.dmg);
      if (e.type === 'apophis' && e.phase2) {
        a.statuses.burn = Math.max(a.statuses.burn || 0, 2);
      }
    });
    if (ch.mode === 'dash') this.returnUnitDash(e, 200);
    if (e.intent.type === 'aoe') this.shake = Math.max(this.shake, 7);
    this.targetFocusDim = 0;
  }

  async triggerSolarSurge() {
    const livingEnemies = this.enemies.filter(e => e.alive);
    const livingAllies = this.allies.filter(a => a.alive);
    if (!livingEnemies.length || !livingAllies.length) return;

    this.cb.onCastBanner?.({
      actorName: 'TRIPLE CHAIN',
      skillName: 'Solar Surge',
      star: 3,
      isUlt: false,
      element: 'sun',
      isSurge: true,
    });
    sfx.solarSurge();
    this.targetZoom = 1.045;
    this.sunFlash = Math.max(this.sunFlash, 0.22);

    const avgAtk = livingAllies.reduce((sum, a) => sum + a.atk, 0) / livingAllies.length;
    const targets = livingEnemies.length >= 2 ? livingEnemies : [livingEnemies[0]];
    const perTarget = Math.max(30, Math.round((avgAtk * (livingEnemies.length >= 2 ? 0.45 : 0.72))));
    const originX = this.W * 0.28, originY = this.H * 0.48;

    targets.forEach((e, i) => {
      const ep = this.enemyPos(e.idx);
      this.spawnProjectile({
        visual: 'solar_surge',
        x0: originX, y0: originY,
        x1: ep.x, y1: ep.y - (e.isBoss ? 86 : 56),
        arc: 40 + i * 16,
        durMs: 310,
      });
    });

    await this.wait(310);
    targets.forEach(e => {
      if (!e.alive) return;
      const pos = this.enemyPos(e.idx);
      let hpDmg = perTarget;
      if (e.shield > 0) {
        const abs = Math.min(e.shield, hpDmg);
        e.shield -= abs; hpDmg -= abs;
      }
      e.hp = Math.max(0, e.hp - hpDmg);
      e.hitFlash = 0.18;
      e.recoil = 20;
      livingAllies[0].report.dmg += perTarget;
      this.effects.push({ kind: 'sunbeam', x: pos.x, y: pos.y, w: 54, life: 0.4, maxLife: 0.4 });
      this.effects.push({ kind: 'wave', x: pos.x, y: pos.y - 14, r: 95, col: '#f5d073', life: 0.42, maxLife: 0.42 });
      this.dust(pos.x, pos.y - 34, '#fff2be', 20, 155);
      this.pushFloat({ x: pos.x, y: pos.y - 84, text: `${perTarget}!`, col: '#fff2be', life: 1.0, size: 19, lane: 'dmg' });
      this.pushFloat({ x: pos.x, y: pos.y - 118, text: 'SOLAR SURGE', col: '#f5d073', life: 1.05, size: 11, lane: 'tag' });
      if (e.hp <= 0) this.onEnemyKilled(e);
      else this.checkBossPhase2(e);
    });
    sfx.hit(true);
    this.shake = Math.max(this.shake, 9);
    this.hitStop = 0.055;
    await this.wait(220);
    this.targetZoom = 1.0;
  }

  async resolveCardEffect(actor, card) {
    const sIdx = card.star - 1;
    const livingEnemies = this.enemies.filter(e => e.alive);
    if (!livingEnemies.length) return;

    const choreo = getSkillChoreography(card);
    const rank = card.isUlt ? 3 : (card.star || 1);
    const aPos = this.allyPos(actor.idx);
    const aH = actor.id === 'ra' ? 158 : 138;

    this.cb.onCastBanner?.({
      actorName: actor.d.name.split(',')[0],
      skillName: card.name,
      star: rank,
      isUlt: !!card.isUlt,
      element: card.element,
      isEnemy: false,
    });

    // Subtle battlefield focus dim + 185ms Cast Wind-Up with spinning Egyptian sigil
    this.targetFocusDim = 0.19;
    this.spawnProjectile({
      visual: 'cast_sigil',
      x0: aPos.x + 12, y0: aPos.y - aH * 0.52,
      x1: aPos.x + 12, y1: aPos.y - aH * 0.52,
      durMs: 260, rank,
      col: ELEMENTS[card.element]?.color || '#f5d073',
    });
    this.sparks(aPos.x + 12, aPos.y - aH * 0.52, ELEMENTS[card.element]?.color || '#f5d073', 8, 120);
    await this.wait(185);

    if (card.type === 'heal' || card.type === 'buff') {
      sfx[choreo.sfxLaunch]?.();
      const livingAllies = this.allies.filter(a => a.alive);
      if (choreo.visual === 'phalanx_wall') {
        this.spawnProjectile({ visual: 'phalanx_wall', x0: aPos.x, y0: aPos.y, x1: this.W * 0.24, y1: this.H * 0.72, durMs: 520, rank });
      } else if (choreo.visual === 'nile_tide') {
        this.spawnProjectile({ visual: 'nile_tide', x0: this.W * 0.04, y0: this.H * 0.68, x1: this.W * 0.36, y1: this.H * 0.72, durMs: 620, rank });
      } else {
        livingAllies.forEach(al => {
          const pos = this.allyPos(al.idx);
          this.spawnProjectile({ visual: 'lotus_bloom', x0: pos.x, y0: pos.y, x1: pos.x, y1: pos.y, durMs: 540, rank });
        });
      }
      await this.wait(choreo.travelMs);
      sfx.heal();
      const potMult = 1 + (actor.effPotency || 0) * 0.5;
      const hasNile4 = (actor.activeSets || []).some(s => s.id === 'nile' && s.count >= 4);
      const healPct = card.isUlt ? (card.tmpl.healPct || 0) : (card.tmpl.healPct ? card.tmpl.healPct[sIdx] : 0);
      const shPct = card.isUlt ? (card.tmpl.shieldPct || 0) : (card.tmpl.shieldPct ? card.tmpl.shieldPct[sIdx] : 0);
      const shMult = (actor.o.weapon === 'wpn_spear' ? 1.15 : 1) * potMult;
      livingAllies.forEach(al => {
        const pos = this.allyPos(al.idx);
        if (healPct > 0) this.healAlly(actor, al, Math.round(al.maxHp * healPct * potMult));
        if (shPct > 0) {
          al.shield += Math.round(al.maxHp * shPct * shMult);
          this.effects.push({ kind: 'wave', x: pos.x, y: pos.y, r: 68, col: '#e5be6d', life: 0.45, maxLife: 0.45 });
          this.pushFloat({ x: pos.x, y: pos.y - 98, text: 'WARDED', col: '#f5d073', life: 0.85, size: 11, lane: 'tag' });
        }
        if (card.type === 'heal' && card.star >= 2) al.statuses.regen = Math.max(al.statuses.regen || 0, 2);
        if (hasNile4) {
          al.statuses.atk_up = Math.max(al.statuses.atk_up || 0, 2);
          al.statuses.crit_up = Math.max(al.statuses.crit_up || 0, 2);
          this.pushFloat({ x: pos.x, y: pos.y - 118, text: 'NILE BLESSING', col: '#5eead4', life: 0.9, size: 11, lane: 'tag' });
        }
        if ((card.star >= 2 && card.type === 'heal') || (card.isUlt && actor.id === 'lotus')) {
          delete al.statuses.burn; delete al.statuses.bleed; delete al.statuses.curse; delete al.statuses.weaken; delete al.statuses.armor_break; delete al.statuses.stun;
        }
        if (card.star === 3 && (card.cardId === 'medjay_2' || card.cardId === 'lotus_2')) al.moxie = Math.min(5, al.moxie + 1);
      });
      if (hasNile4) sfx.buffChime();
      this.targetFocusDim = 0;
      return;
    }

    let targets = [];
    if (card.target === 'all') {
      targets = livingEnemies;
    } else {
      const sel = this.enemies[this.selectedEnemyIdx];
      targets = [sel && sel.alive ? sel : livingEnemies[0]];
    }

    const mult = card.isUlt ? card.tmpl.mult * actor.ultMult : card.tmpl.mult[sIdx];
    const critAdd = card.tmpl.critBonus || 0;
    this.turnAttackChain = (this.turnAttackChain || 0) + 1;
    const chainMult = this.turnAttackChain >= 3 ? 1.16 : this.turnAttackChain === 2 ? 1.08 : 1.0;
    if (this.turnAttackChain >= 2) {
      this.pushFloat({
        x: aPos.x, y: aPos.y - 122,
        text: `${this.turnAttackChain}× CHAIN +${Math.round((chainMult - 1) * 100)}%`,
        col: '#f5d073', life: 0.95, size: 11, lane: 'tag',
      });
    }

    if (card.isUlt && actor.id === 'medjay' && card.tmpl.shieldPct) {
      const shMult = actor.o.weapon === 'wpn_spear' ? 1.15 : 1;
      this.allies.filter(a => a.alive).forEach(al => {
        al.shield += Math.round(al.maxHp * card.tmpl.shieldPct * shMult);
      });
    }
    if (card.isUlt && actor.id === 'ra') {
      this.sunFlash = 0.44; this.shake = 12;
    }
    if (rank === 3 && !card.isUlt) {
      this.targetZoom = 1.05;
    }

    // Precompute exact per-target combat outcome (8-Stat Engine + Canopic Sets + Duat Labyrinth)
    const hasSet4 = (sid) => (actor.activeSets || []).some(s => s.id === sid && s.count >= 4);
    const khnumTier9Atk = (this.labResonance?.pathId === 'khnum' && this.labResonance.tier >= 9 && actor.shield > 0) ? 1.28 : 1.0;
    const atkBuffMult = (actor.statuses.atk_up > 0 ? 1.25 : 1.0) * (hasSet4('giza') && actor.shield > 0 ? 1.20 : 1.0) * khnumTier9Atk;
    const critBuffAdd = actor.statuses.crit_up > 0 ? 0.20 : 0;
    const elemMult = 1 + (actor.elemDmg || 0);
    let labCardMult = 1.0;
    if (this.labMods) {
      if (card.isUlt) {
        labCardMult *= 1 + (this.labMods.ultDmgPct || 0) + (this.labNextUltBonus ? 0.50 : 0);
        this.labNextUltBonus = false;
      } else {
        if (rank >= 2) labCardMult *= 1 + (this.labMods.mergeDmgPct || 0);
        if (rank === 3) labCardMult *= 1 + (this.labMods.rank3DmgPct || 0) + (this.labRank3Buff ? 0.45 : 0);
      }
    }
    if (this.labResonance) {
      this.addResonanceCharge(12);
      if (card.isUlt && this.labResonance.pathId === 'anubis' && this.labResonance.tier >= 9) {
        this.addResonanceCharge(25);
      }
    }

    const plans = targets.map(e => {
      const isWeak = ELEMENTS[actor.d.element].beats === e.el;
      let dmg = actor.atk * atkBuffMult * mult * chainMult * elemMult * labCardMult * (isWeak ? COMBAT_BALANCE.weakDmgMult : 1.0);
      if (e.statuses.armor_break > 0) dmg *= COMBAT_BALANCE.armorBreakMult;
      if (e.statuses.curse > 0) dmg *= 1.20;
      if (e.statuses.vulnerable > 0) dmg *= 1.35;
      if (e.broken) dmg *= COMBAT_BALANCE.staggerDmgMult;
      if (card.cardId === 'horus_1' && e.statuses.armor_break > 0) dmg *= 1.30;

      const isCrit = Math.random() < (actor.crit + critAdd + critBuffAdd);
      let applyEclipseBurn = false;
      if (isCrit) {
        let cm = actor.critDmg || (actor.id === 'horus' ? 1.85 : 1.55);
        if (this.cryptLaw === 'sun_king' && actor.shield > 0) cm += 0.25;
        if (actor.id === 'bastet' && card.isUlt && actor.sigActive) cm += 0.25;
        if (actor.o.scroll === 'scr_eclipse') {
          const sl = state.scrolls.scr_eclipse?.lvl || 1;
          cm += 0.30 + (sl - 1) * 0.08;
          applyEclipseBurn = true;
        }
        dmg *= cm;
      }
      const totalDmg = Math.max(1, Math.round(dmg));
      return { e, isWeak, isCrit, totalDmg, applyEclipseBurn, hitSum: 0 };
    });

    const hits = Math.max(1, choreo.hits || 1);
    const hadCrit = plans.some(pl => pl.isCrit);

    // Launch signature visual + audio per hit wave
    const applyHitWave = (hi) => {
      const isFinal = hi === hits - 1;
      plans.forEach(pl => {
        const e = pl.e;
        if (!e.alive) return;
        const pos = this.enemyPos(e.idx);
        const chunk = isFinal ? (pl.totalDmg - pl.hitSum) : Math.max(1, Math.floor(pl.totalDmg / hits));
        pl.hitSum += chunk;

        let hpDmg = chunk;
        if (e.shield > 0) {
          const abs = Math.min(e.shield, hpDmg);
          e.shield -= abs;
          hpDmg -= abs;
        }
        e.hp = Math.max(0, e.hp - hpDmg);
        e.hitFlash = 0.14;
        e.recoil = (pl.isCrit || card.isUlt || rank === 3) ? (isFinal ? 24 : 12) : 13;
        actor.report.dmg += chunk;

        sfx.hit(pl.isWeak);
        this.spawnSkillImpact(choreo.visual, actor.d.element, pos.x, pos.y, card.isUlt || rank === 3 || pl.isCrit);

        this.pushFloat({
          x: pos.x, y: pos.y - 72,
          text: `${chunk}${pl.isCrit && isFinal ? '!' : ''}`,
          col: pl.isCrit ? '#fb7185' : (pl.isWeak ? '#f5d073' : '#fbf3e0'),
          life: 0.88, size: (pl.isCrit && isFinal) ? 22 : (hits > 1 ? 16 : 18), lane: 'dmg',
        });

        if (isFinal) {
          if (pl.isWeak) {
            this.pushFloat({ x: pos.x, y: pos.y - 106, text: 'WEAK +30%', col: '#f5d073', life: 0.92, size: 10.5, lane: 'tag' });
          }
          if (hits >= 2 && pl.hitSum > 0) {
            this.pushFloat({ x: pos.x, y: pos.y - 128, text: `TOTAL ${pl.hitSum}`, col: '#fff4c4', life: 1.05, size: 11.5, lane: 'tag' });
          }
          // Horus 4pc Set: first critical hit each round restores +1 Moxie!
          if (pl.isCrit && hasSet4('horus') && !actor.critMoxieUsed) {
            actor.critMoxieUsed = true;
            actor.moxie = Math.min(5, actor.moxie + 1);
            this.pushFloat({ x: aPos.x, y: aPos.y - 126, text: '+1 MOXIE (HORUS)', col: '#f5d073', life: 0.95, size: 10.5, lane: 'tag' });
          }

          // 4 Signature Egyptian Elemental Reactions (shared helper!)
          const aEl = actor.d.element;
          const react = getPendingReaction(aEl, e);
          if (react && e.hp > 0) {
            if (react.consumeBurn) {
              e.statuses.burn = Math.max(0, e.statuses.burn - 1);
              if (e.statuses.burn <= 0) delete e.statuses.burn;
            }
            if (react.applyWeaken) e.statuses.weaken = Math.max(e.statuses.weaken || 0, react.applyWeaken);
            if (react.applyCurse) e.statuses.curse = Math.max(e.statuses.curse || 0, react.applyCurse);
            if (react.bonusBreak) e.breakVal = Math.min(e.breakMax, e.breakVal + react.bonusBreak);

            const reactBonus = 1 + (this.labMods?.reactionDmgPct || 0) + (this.labResonance?.pathId === 'sekhmet' && this.labResonance.tier >= 6 ? 0.60 : 0) + (this.cryptLaw === 'abyss' ? 0.40 : 0);
            const rDmg = Math.max(18, Math.round(pl.totalDmg * react.pct * (1 + (actor.effPotency || 0) * 0.4) * reactBonus));
            e.hp = Math.max(0, e.hp - rDmg);
            actor.report.dmg += rDmg;
            if (this.labResonance?.pathId === 'sekhmet' && this.labResonance.tier >= 6) {
              e.statuses.armor_break = Math.max(e.statuses.armor_break || 0, 2);
            }
            this.spawnProjectile({ visual: 'reaction_burst', x0: pos.x, y0: pos.y - 44, x1: pos.x, y1: pos.y - 44, durMs: 560, col: react.col, col2: react.col2 });
            this.effects.push({ kind: 'wave', x: pos.x, y: pos.y - 18, r: 108, col: react.col, life: 0.48, maxLife: 0.48 });
            this.dust(pos.x, pos.y - 42, react.col2, 18, 165);
            this.pushFloat({ x: pos.x, y: pos.y - 118, text: `✦ ${react.name}! +${rDmg}`, col: react.col2, life: 1.2, size: 12, lane: 'tag' });
            this.cb.onToast(`${react.name}! — Elemental Reaction`);
            sfx.reactionBurst();
            this.hitStop = Math.max(this.hitStop, 0.055);
            this.sunFlash = Math.max(this.sunFlash, 0.22);
            this.bloomAlpha = Math.max(this.bloomAlpha || 0, 0.28);
            this.bloomCol = react.col;
            this.shake = Math.max(this.shake, 11);
            if (react.splash || (this.labResonance?.pathId === 'sekhmet' && this.labResonance.tier >= 9)) {
              const sDmg = Math.round(rDmg * 0.45);
              this.enemies.filter(o => o.alive && o !== e).forEach(o => {
                o.hp = Math.max(0, o.hp - sDmg);
                const op = this.enemyPos(o.idx);
                this.pushFloat({ x: op.x, y: op.y - 84, text: `${sDmg}`, col: '#d8b4fe', life: 0.9, size: 15, lane: 'dmg' });
                if (o.hp <= 0) this.onEnemyKilled(o);
              });
            }
          }

          if (pl.applyEclipseBurn) e.statuses.burn = Math.max(e.statuses.burn || 0, 2);
          if (pl.isWeak) {
            const prevMox = actor.moxie;
            actor.moxie = Math.min(5, actor.moxie + 1);
            if (prevMox < 5 && actor.moxie === 5) {
              this.pushFloat({ x: aPos.x, y: aPos.y - 112, text: 'ULTIMATE READY', col: '#f5d073', life: 1.05, size: 11, lane: 'tag' });
            }
            if (!e.broken) {
              e.breakVal = Math.min(e.breakMax, e.breakVal + (card.isUlt ? COMBAT_BALANCE.breakPerUltWeakHit : COMBAT_BALANCE.breakPerWeakHit));
              if (e.breakVal >= e.breakMax && e.hp > 0) {
                e.broken = true;
                e.statuses.stun = Math.max(e.statuses.stun || 0, 1);
                this.shake = Math.max(this.shake, 11);
                this.sunFlash = Math.max(this.sunFlash, 0.24);
                this.effects.push({ kind: 'shatter', x: pos.x, y: pos.y - 44, r: 82, life: 0.52, maxLife: 0.52 });
                this.dust(pos.x, pos.y - 40, '#99f6e4', 24, 175);
                sfx.staggerBreak();

                // Tactical Boss Charge Interrupt -> Vulnerable (+35% DMG taken)!
                if (e.chargingUlt && e.hp > 0) {
                  e.chargingUlt = false;
                  e.moxie = 0;
                  e.statuses.vulnerable = 2;
                  e.intent = this.computeEnemyIntent(e);
                  sfx.bossInterrupt?.();
                  this.bloomAlpha = 0.34;
                  this.bloomCol = '#fb7185';
                  this.shake = Math.max(this.shake, 14);
                  this.effects.push({ kind: 'wave', x: pos.x, y: pos.y - 24, r: 124, col: '#fb7185', life: 0.55, maxLife: 0.55 });
                  this.pushFloat({ x: pos.x, y: pos.y - 152, text: 'INTERRUPTED! VULNERABLE +35%', col: '#ffe4e6', life: 1.45, size: 12, lane: 'tag' });
                  this.cb.onToast(`✦ ${e.name} INTERRUPTED — Vulnerable +35% DMG!`);
                }

                // Element-Specific Weakness Break Bonus (scaled by actor.breakEff + Crypt Abyss Law)
                const bScale = (1 + (actor.breakEff || 0)) * (this.cryptLaw === 'abyss' ? 1.30 : 1.0);
                const brkBurst = Math.round(actor.atk * (hasSet4('duat') ? 1.1 : 0.55) * bScale);
                if (aEl === 'sun') {
                  e.hp = Math.max(0, e.hp - brkBurst);
                  this.pushFloat({ x: pos.x, y: pos.y - 130, text: `SOLAR DAZE ${brkBurst}`, col: '#f5d073', life: 1.05, size: 11, lane: 'tag' });
                } else if (aEl === 'duat') {
                  e.statuses.curse = Math.max(e.statuses.curse || 0, 2);
                  if (e.moxie > 0) e.moxie = Math.max(0, e.moxie - 1);
                  this.pushFloat({ x: pos.x, y: pos.y - 130, text: 'SOUL ENTANGLE', col: '#c084fc', life: 1.05, size: 11, lane: 'tag' });
                } else if (aEl === 'nile') {
                  const low = this.allies.filter(x => x.alive).sort((u, v) => (u.hp / u.maxHp) - (v.hp / v.maxHp))[0];
                  if (low) this.healAlly(actor, low, Math.round(low.maxHp * 0.15));
                  this.pushFloat({ x: pos.x, y: pos.y - 130, text: 'TIDAL FREEZE', col: '#5eead4', life: 1.05, size: 11, lane: 'tag' });
                } else {
                  e.statuses.burn = Math.max(e.statuses.burn || 0, 2);
                  e.hp = Math.max(0, e.hp - brkBurst);
                  this.pushFloat({ x: pos.x, y: pos.y - 130, text: `SCORCH ${brkBurst}`, col: '#fb923c', life: 1.05, size: 11, lane: 'tag' });
                }
                if (hasSet4('duat')) {
                  e.statuses.curse = Math.max(e.statuses.curse || 0, 2);
                  e.hp = Math.max(0, e.hp - Math.round(brkBurst * 0.5));
                }

                this.pushFloat({ x: pos.x, y: pos.y - 108, text: 'WEAKNESS BROKEN!', col: '#5eead4', life: 1.15, size: 11.5, lane: 'tag' });
                this.cb.onToast(`WEAKNESS BROKEN — ${e.name} is Staggered (+35% DMG taken)!`);
              }
            }
          }
          const eff = card.tmpl.effect?.[card.star];
          if (eff) e.statuses[eff.status] = Math.max(e.statuses[eff.status] || 0, eff.dur);
          if (card.cardId === 'bastet_1' && card.star >= 2) e.statuses.bleed = Math.max(e.statuses.bleed || 0, 2);
          if (card.cardId === 'horus_1' && card.star === 3) e.statuses.stun = Math.max(e.statuses.stun || 0, 1);
          if (card.cardId === 'anubis_2' && card.star >= 2 && e.moxie > 0) e.moxie = Math.max(0, e.moxie - 1);
          if (card.isUlt && actor.id === 'ra') { e.statuses.burn = 2; e.statuses.armor_break = 2; }
          if (card.isUlt && actor.id === 'medjay') e.statuses.weaken = 2;
          if (card.isUlt && actor.id === 'bastet') { e.statuses.burn = 3; e.statuses.bleed = 3; }
          if (rank === 3) {
            this.effects.push({ kind: 'wave', x: pos.x, y: pos.y - 14, r: 108, col: '#fff2be', life: 0.45, maxLife: 0.45 });
          }

          const execPct = (card.isUlt && actor.id === 'anubis') ? (actor.sigActive ? 0.30 : 0.22) : 0;
          if (execPct && e.hp > 0 && e.hp / e.maxHp <= execPct) {
            e.hp = 0;
            this.pushFloat({ x: pos.x, y: pos.y - 108, text: 'JUDGED', col: '#f87171', life: 0.95, size: 12, lane: 'tag' });
          }
        }

        if (e.hp <= 0) this.onEnemyKilled(e);
        else if (isFinal) this.checkBossPhase2(e);
      });
    };

    const spawnWaveVisual = (hi) => {
      sfx[choreo.sfxLaunch]?.();
      const firstE = plans.find(pl => pl.e.alive)?.e || targets[0];
      const fPos = this.enemyPos(firstE.idx);
      const fH = firstE.isBoss ? 196 : 118;

      if (choreo.mode === 'dash') {
        const sideY = choreo.visual === 'claw_flurry' ? ((hi % 2 === 0 ? -24 : 20)) : 0;
        const fromX = aPos.x + (actor.dashX || 0);
        const fromY = aPos.y + (actor.dashY || 0);
        this.startUnitDash(actor, fromX, fromY, fPos.x - 76, fPos.y + sideY, hi === 0 ? choreo.travelMs : 110, ELEMENTS[actor.d.element]?.color || '#f5d073');
      } else if (choreo.mode === 'aoe_rain') {
        // Horus Rain of the Sky King: diagonal golden spears per wave!
        const spears = 4;
        for (let k = 0; k < spears; k++) {
          const te = plans[k % plans.length].e;
          const tp = this.enemyPos(te.idx);
          const offX = (Math.random() - 0.5) * 68;
          this.spawnProjectile({
            visual: 'spear_rain',
            x0: tp.x - 165 + offX, y0: -20,
            x1: tp.x + offX * 0.4, y1: tp.y - 46,
            durMs: choreo.travelMs, rank,
          });
        }
      } else if (choreo.mode === 'aoe_sky') {
        const centerX = plans.reduce((s, pl) => s + this.enemyPos(pl.e.idx).x, 0) / plans.length;
        plans.forEach(pl => {
          const tp = this.enemyPos(pl.e.idx);
          this.spawnProjectile({
            visual: choreo.visual,
            x0: choreo.visual === 'eclipse_disc' ? tp.x : centerX,
            y0: 76,
            x1: tp.x, y1: tp.y - (pl.e.isBoss ? 70 : 40),
            durMs: choreo.travelMs + 120, rank,
          });
        });
      } else if (choreo.mode === 'aoe_slam') {
        const centerX = plans.reduce((s, pl) => s + this.enemyPos(pl.e.idx).x, 0) / plans.length;
        this.spawnProjectile({
          visual: choreo.visual, x0: aPos.x, y0: aPos.y, x1: centerX, y1: this.H * 0.72,
          durMs: choreo.travelMs + 140, rank,
        });
      } else if (choreo.mode === 'beam') {
        this.spawnProjectile({
          visual: choreo.visual,
          x0: aPos.x + 28, y0: aPos.y - aH * 0.6,
          x1: fPos.x, y1: fPos.y - fH * 0.48,
          durMs: choreo.travelMs + 110, rank,
        });
      } else {
        plans.forEach((pl, idx) => {
          const tp = this.enemyPos(pl.e.idx);
          const th = pl.e.isBoss ? 196 : 118;
          this.spawnProjectile({
            visual: choreo.visual,
            x0: aPos.x + 24, y0: aPos.y - aH * 0.56 + (hi % 2 === 0 ? -12 : 12),
            x1: tp.x, y1: tp.y - th * 0.46,
            arc: choreo.visual === 'falcon_javelin' ? 28 + idx * 10 : (choreo.visual === 'solar_lance' ? 18 : 8),
            durMs: choreo.travelMs, rank,
          });
        });
      }
    };

    for (let hi = 0; hi < hits; hi++) {
      if (plans.every(pl => !pl.e.alive)) break;
      spawnWaveVisual(hi);
      await this.wait(hi === 0 ? choreo.travelMs : choreo.hitIntervalMs);
      applyHitWave(hi);
      if (hi < hits - 1 && plans.some(pl => pl.e.alive)) {
        await this.wait(Math.round(choreo.hitIntervalMs * 0.45));
      }
    }

    if (choreo.mode === 'dash') {
      this.returnUnitDash(actor, 210);
    }

    if (hadCrit || card.isUlt || rank === 3) {
      this.hitStop = Math.max(0.045, COMBAT_BALANCE.hitStopMs / 1000);
      this.shake = Math.max(this.shake, card.isUlt ? 12 : (rank === 3 ? 8 : (hadCrit ? 6 : 4.5)));
    }
    if (card.isUlt && this.labMods?.doubleUlt && this.enemies.some(e => e.alive)) {
      await this.wait(220);
      this.enemies.filter(e => e.alive).forEach(e => {
        const echo = Math.max(10, Math.round(actor.atk * mult * 0.75));
        e.hp = Math.max(0, e.hp - echo);
        actor.report.dmg += echo;
        const tp = this.enemyPos(e.idx);
        this.pushFloat({ x: tp.x, y: tp.y - 96, text: `ECHO ${echo}`, col: '#d8b4fe', life: 0.95, size: 15, lane: 'dmg' });
        if (e.hp <= 0) this.onEnemyKilled(e);
      });
      this.cb.onToast('Eye of Apophis — Ultimate Echo!');
    }
    if (rank === 3 && !card.isUlt) {
      this.targetZoom = 1.0;
    }
    this.targetFocusDim = 0;
  }

  addResonanceCharge(baseAmt) {
    if (!this.labResonance || baseAmt <= 0) return;
    const gain = Math.round(baseAmt * (this.labMods?.resChargeMult || 1));
    this.labResonance.charge = Math.min(this.labResonance.maxCharge, this.labResonance.charge + gain);
  }

  fireCurioMergeBolt(caster) {
    const alive = this.enemies.filter(e => e.alive);
    if (!caster || !alive.length) return;
    const target = alive[Math.floor(Math.random() * alive.length)];
    const dmg = Math.max(15, Math.round(caster.atk * 0.75));
    target.hp = Math.max(0, target.hp - dmg);
    caster.report.dmg += dmg;
    const aPos = this.allyPos(caster.idx);
    const tPos = this.enemyPos(target.idx);
    this.spawnProjectile({ visual: 'solar_lance', x0: aPos.x + 24, y0: aPos.y - 60, x1: tPos.x, y1: tPos.y - 48, arc: 16, durMs: 260, rank: 1 });
    this.pushFloat({ x: tPos.x, y: tPos.y - 88, text: `REED ${dmg}`, col: '#f2c45a', life: 0.9, size: 14, lane: 'dmg' });
    if (target.hp <= 0) this.onEnemyKilled(target);
  }

  async castResonance() {
    if (this.phase !== 'planning' || !this.labResonance || this.labResonance.charge < 100) return false;
    const res = this.labResonance;
    const path = PATRON_PATHS[res.pathId];
    if (!path) return false;
    res.charge = 0;
    this.phase = 'resolving';
    this.sunFlash = 0.42;
    this.bloomAlpha = 0.36;
    this.bloomCol = path.color || '#f2c45a';
    this.shake = 12;
    sfx.pathResonance ? sfx.pathResonance() : sfx.ult?.();
    const livingAllies = this.allies.filter(a => a.alive);
    const livingEnemies = this.enemies.filter(e => e.alive);
    const avgAtk = livingAllies.length ? livingAllies.reduce((s, a) => s + a.atk, 0) / livingAllies.length : 120;

    this.cb.onCastBanner?.({
      actorName: path.name,
      skillName: path.resonanceName,
      star: 3,
      isUlt: true,
      element: res.pathId === 'sekhmet' ? 'flame' : res.pathId === 'anubis' ? 'duat' : res.pathId === 'khnum' ? 'nile' : 'sun',
      isEnemy: false,
    });
    if (state.cutscenesOn && this.cb.onResonanceCutin) {
      this.cb.onResonanceCutin(path, res.tier);
      await this.wait(650);
    }
    this.cb.onToast(`✦ ${path.name}: ${path.resonanceName}!`);
    await this.wait(320);

    if (res.pathId === 'ra') {
      const casts = res.tier >= 9 ? 2 : 1;
      for (let c = 0; c < casts; c++) {
        const mult = c === 0 ? (res.tier >= 6 ? 3.2 : 2.5) : 1.75;
        let killedAny = false;
        this.enemies.filter(e => e.alive).forEach(e => {
          const dmg = Math.round(avgAtk * mult);
          e.hp = Math.max(0, e.hp - dmg);
          e.hitFlash = 0.2;
          const tp = this.enemyPos(e.idx);
          this.effects.push({ kind: 'sunbeam', x: tp.x, y: tp.y, w: 68, life: 0.45, maxLife: 0.45 });
          this.pushFloat({ x: tp.x, y: tp.y - 82, text: `${dmg}!`, col: '#f2c45a', life: 1.0, size: 22, lane: 'dmg' });
          if (e.hp <= 0) { killedAny = true; this.onEnemyKilled(e); }
        });
        if (killedAny && res.tier >= 6) res.charge = Math.min(100, res.charge + 35);
        if (c === 0 && casts > 1) await this.wait(280);
      }
    } else if (res.pathId === 'thoth') {
      this.hand.forEach(c => { if (!c.isUlt && c.star < 3) c.star++; });
      if (res.tier >= 6) this.apLeft += 1;
      if (res.tier >= 9) this.labRank3Buff = true;
      const r3Count = this.hand.filter(c => c.star === 3).length;
      const dmg = Math.round(avgAtk * (1.2 + r3Count * 0.55));
      livingEnemies.forEach(e => {
        e.hp = Math.max(0, e.hp - dmg);
        const tp = this.enemyPos(e.idx);
        this.pushFloat({ x: tp.x, y: tp.y - 82, text: `${dmg}`, col: '#72d4e8', life: 1.0, size: 19, lane: 'dmg' });
        if (e.hp <= 0) this.onEnemyKilled(e);
      });
    } else if (res.pathId === 'anubis') {
      livingAllies.forEach(a => { a.moxie = Math.min(5, a.moxie + 2); });
      if (res.tier >= 6) this.labNextUltBonus = true;
      livingEnemies.forEach(e => {
        const exec = e.hp / Math.max(1, e.maxHp) <= 0.20;
        const dmg = exec ? e.hp : Math.round(avgAtk * 2.1);
        e.hp = Math.max(0, e.hp - dmg);
        const tp = this.enemyPos(e.idx);
        this.pushFloat({ x: tp.x, y: tp.y - 86, text: exec ? 'EXECUTED!' : `${dmg}`, col: '#b48cff', life: 1.05, size: 20, lane: 'dmg' });
        if (e.hp <= 0) this.onEnemyKilled(e);
      });
    } else if (res.pathId === 'sekhmet') {
      const dmg = Math.round(avgAtk * (res.tier >= 6 ? 2.6 : 1.9));
      livingEnemies.forEach(e => {
        e.statuses.burn = Math.max(e.statuses.burn || 0, 2);
        e.statuses.curse = Math.max(e.statuses.curse || 0, 2);
        if (res.tier >= 6) e.statuses.armor_break = Math.max(e.statuses.armor_break || 0, 2);
        e.hp = Math.max(0, e.hp - dmg);
        const tp = this.enemyPos(e.idx);
        this.spawnProjectile({ visual: 'reaction_burst', x0: tp.x, y0: tp.y - 44, x1: tp.x, y1: tp.y - 44, durMs: 480, col: '#f0704a', col2: '#fde68a' });
        this.pushFloat({ x: tp.x, y: tp.y - 84, text: `BLAST ${dmg}`, col: '#f0704a', life: 1.05, size: 19, lane: 'dmg' });
        if (e.hp <= 0) this.onEnemyKilled(e);
      });
    } else if (res.pathId === 'khnum') {
      const shMult = 1 + (this.labMods?.shieldPowerPct || 0);
      livingAllies.forEach(a => {
        a.shield += Math.round(a.maxHp * 0.45 * shMult);
        delete a.statuses.burn; delete a.statuses.curse; delete a.statuses.weaken; delete a.statuses.armor_break;
        const ap = this.allyPos(a.idx);
        this.effects.push({ kind: 'wave', x: ap.x, y: ap.y, r: 82, col: '#6bd69c', life: 0.5, maxLife: 0.5 });
        this.pushFloat({ x: ap.x, y: ap.y - 96, text: 'BULWARK!', col: '#6bd69c', life: 1.0, size: 12, lane: 'tag' });
      });
    }

    await this.wait(280);
    const ended = await this.checkWaveOrEnd();
    if (!ended) {
      this.phase = 'planning';
      this.cb.onUpdateUI();
    }
    return true;
  }

  onEnemyKilled(e) {
    e.alive = false;
    e.deathFade = 0.45;
    const pos = this.enemyPos(e.idx);
    this.dust(pos.x, pos.y - 34, '#e5be6d', e.isBoss ? 34 : 18, 135);
    this.shake = Math.max(this.shake, e.isBoss ? 11 : 4);
    const anubis = this.allies.find(a => a.alive && a.id === 'anubis');
    if (anubis) anubis.moxie = Math.min(5, anubis.moxie + 1);
    if (this.labMods?.killMoxie > 0) {
      const first = this.allies.find(a => a.alive);
      if (first) first.moxie = Math.min(5, first.moxie + this.labMods.killMoxie);
    }
    if (this.labResonance?.pathId === 'ra' && this.labResonance.tier >= 6) {
      this.labResonance.charge = Math.min(100, this.labResonance.charge + 18);
    }
  }

  healAlly(healer, target, amount) {
    target.hp = Math.min(target.maxHp, target.hp + amount);
    healer.report.heal += amount;
    const pos = this.allyPos(target.idx);
    this.effects.push({ kind: 'wave', x: pos.x, y: pos.y, r: 60, col: '#4fd1c5', life: 0.4, maxLife: 0.4 });
    this.pushFloat({ x: pos.x, y: pos.y - 76, text: `+${amount}`, col: '#5eead4', life: 0.85, size: 16, lane: 'dmg' });
  }

  damageAlly(ally, rawDmg) {
    const hasGiza4 = (ally.activeSets || []).some(s => s.id === 'giza' && s.count >= 4);
    const effDef = (ally.def || 90) * (hasGiza4 && ally.shield > 0 ? 1.20 : 1.0);
    const defMult = 100 / (100 + effDef * 0.45);
    let dmg = Math.max(1, Math.round(rawDmg * defMult * (ally.id === 'medjay' ? 0.8 : 1.0)));
    ally.report.taken += dmg;
    if (ally.shield > 0) {
      const abs = Math.min(ally.shield, dmg);
      ally.shield -= abs; dmg -= abs;
      const counterPct = (this.labMods?.counterPct || 0) + (this.labResonance?.pathId === 'khnum' && this.labResonance.tier >= 6 ? 1.50 : 0) + (this.cryptLaw === 'sun_king' ? 0.40 : 0);
      if (counterPct > 0) {
        const atkEnemy = this.enemies.find(e => e.alive);
        if (atkEnemy) {
          const cDmg = Math.max(12, Math.round(ally.atk * counterPct));
          atkEnemy.hp = Math.max(0, atkEnemy.hp - cDmg);
          const ep = this.enemyPos(atkEnemy.idx);
          this.pushFloat({ x: ep.x, y: ep.y - 78, text: `COUNTER ${cDmg}`, col: '#6bd69c', life: 0.9, size: 13, lane: 'dmg' });
          if (atkEnemy.hp <= 0) this.onEnemyKilled(atkEnemy);
        }
      }
    }
    ally.hp = Math.max(0, ally.hp - dmg);
    ally.hitFlash = 0.16;
    const pos = this.allyPos(ally.idx);
    sfx.hit(false);
    this.dust(pos.x, pos.y - 24, '#c24136', 6, 80);
    this.pushFloat({ x: pos.x, y: pos.y - 74, text: `-${dmg}`, col: '#f87171', life: 0.82, size: 16, lane: 'dmg' });

    if (ally.hp > 0 && ally.hp / ally.maxHp < 0.5 && ally.o.scroll === 'scr_sands' && !ally.sandShieldUsed) {
      ally.sandShieldUsed = true;
      ally.shield += Math.round(ally.maxHp * 0.35);
      this.pushFloat({ x: pos.x, y: pos.y - 100, text: 'SAND WARD', col: '#f5d073', life: 0.9, size: 11, lane: 'tag' });
    }
    if (ally.hp <= 0) {
      ally.alive = false;
      this.anyDied = true;
      // 4th Reserve/Assist ally steps in immediately!
      if (this.reserve) {
        const res = this.reserve;
        this.reserve = null;
        const replacement = this.makeAllyUnit(res.id, ally.idx, res.hasRa, res.hasScarab, res.resMods, res.guestSpec || null);
        this.allies[ally.idx] = replacement;
        const rPos = this.allyPos(ally.idx);
        this.effects.push({ kind: 'wave', x: rPos.x, y: rPos.y, r: 75, col: '#f0d38c', life: 0.5, maxLife: 0.5 });
        this.pushFloat({ x: rPos.x, y: rPos.y - 106, text: 'RESERVE ENTERED!', col: '#f5d073', life: 1.0, size: 11, lane: 'tag' });
        this.cb.onToast(`${replacement.d.name} enters from Reserve!`);
        sfx.heal();
      }
    }
  }

  tickStatuses(unit) {
    for (const k of Object.keys(unit.statuses)) {
      unit.statuses[k]--;
      if (unit.statuses[k] <= 0) delete unit.statuses[k];
    }
  }

  async checkWaveOrEnd() {
    const enemiesDead = this.enemies.every(e => !e.alive);
    const alliesDead = this.allies.every(a => !a.alive);
    if (!enemiesDead && !alliesDead) return false;

    // Advance to next wave if available!
    if (enemiesDead && this.waveIdx + 1 < this.waves.length) {
      this.waveIdx++;
      this.cb.onToast(`WAVE ${this.waveIdx + 1} / ${this.waves.length} — REINFORCEMENTS ARRIVING`);
      this.sunFlash = 0.28;
      await this.wait(560);
      this.enemies = this.buildEnemyList(this.waves[this.waveIdx], true);
      this.selectedEnemyIdx = 0;
      const boss = this.enemies.find(e => e.isBoss);
      if (boss) {
        sfx.setMood('boss');
        sfx.bossHorn();
        if (this.cb.onBossWave) this.cb.onBossWave(boss);
      }
      this.round++;
      this.beginRound();
      return true;
    }

    this.phase = 'ended';
    if (enemiesDead) {
      this.slowMo = 0.6;
      this.sunFlash = Math.max(this.sunFlash, 0.25);
      await new Promise(r => setTimeout(r, 600));
    }
    let stars = 0;
    let rewards = null;

    if (this.mode === 'crypt') {
      if (enemiesDead) {
        state.stats.wins++;
        saveState();
        sfx.victory();
      }
      this.cb.onFinish({
        won: enemiesDead, stars: enemiesDead ? 3 : 0, rounds: this.round, anyDied: this.anyDied,
        rewards: null, allies: this.allies, stage: this.stage, mode: 'crypt',
        cryptData: this.cryptData,
      });
      return true;
    }

    if (this.mode === 'labyrinth') {
      if (enemiesDead) {
        state.stats.wins++;
        saveState();
        sfx.victory();
      }
      this.cb.onFinish({
        won: enemiesDead, stars: enemiesDead ? 3 : 0, rounds: this.round, anyDied: this.anyDied,
        rewards: null, allies: this.allies, stage: this.stage, mode: 'labyrinth',
        labyrinthNode: this.labyrinthNode,
      });
      return true;
    }

    if (enemiesDead) {
      stars = 1 + (!this.anyDied ? 1 : 0) + (this.round <= 10 ? 1 : 0);
      state.stats.wins++;
      if (this.mode === 'trial') {
        const fl = this.trialData;
        const cKey = this.trialConstellation || 'sah';
        if (!state.trialProgress || typeof state.trialProgress !== 'object') {
          state.trialProgress = { sah: state.trialFloor || 0, sopdet: 0, meskhetiu: 0 };
        }
        const prevCleared = state.trialProgress[cKey] || 0;
        const firstClear = fl.floor > prevCleared;
        if (firstClear) state.trialProgress[cKey] = fl.floor;
        state.trialFloor = state.trialProgress.sah || 0;
        rewards = {
          gold: fl.gold,
          dust: fl.dust,
          ankh: firstClear ? fl.ankh : 0,
          amber: firstClear ? (fl.scarab || 0) * 8 : 0,
          scarab: 0,
        };
      } else if (this.mode === 'hard') {
        const prev = state.stageStarsHard[this.stage.id] || 0;
        const firstClear = prev === 0;
        state.stageStarsHard[this.stage.id] = Math.max(prev, stars);
        rewards = {
          gold: Math.round(this.stage.gold * COMBAT_BALANCE.hardModeRewardMult),
          dust: Math.round(this.stage.dust * COMBAT_BALANCE.hardModeRewardMult),
          ankh: firstClear ? (this.stage.ankh || 1) + 1 : 0,
          amber: firstClear ? 120 : 20,
          scarab: 0,
        };
      } else {
        const prev = state.stageStars[this.stage.id] || 0;
        const firstClear = prev === 0;
        state.stageStars[this.stage.id] = Math.max(prev, stars);
        rewards = {
          gold: this.stage.gold,
          dust: this.stage.dust,
          ankh: firstClear ? (this.stage.ankh || 1) : 0,
          amber: firstClear ? 80 : 10,
          scarab: 0,
        };
      }
      state.gold += rewards.gold;
      state.dust += rewards.dust;
      state.ankh += rewards.ankh;
      state.solarAmber = (state.solarAmber || 0) + (rewards.amber || 0);
      if (this.stage.isBoss || this.mode === 'trial') {
        rewards.canopicDrop = grantCanopicDrop(this.stage.isBoss ? 'legendary' : null);
      }
      saveState();
      sfx.victory();
    }

    this.cb.onFinish({
      won: enemiesDead, stars, rounds: this.round, anyDied: this.anyDied,
      rewards, allies: this.allies, stage: this.stage, mode: this.mode, trialFloor: this.trialData?.floor,
    });
    return true;
  }

  dust(x, y, col, n, spd) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, v = (0.3 + Math.random() * 0.8) * spd;
      this.particles.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 20, life: 0.35 + Math.random() * 0.25, maxLife: 0.6, size: 4 + Math.random() * 4, col });
    }
  }

  allyPos(i) {
    const n = this.allies.length;
    const xs = [this.W * 0.29, this.W * 0.20, this.W * 0.12];
    const ys = n === 1 ? [this.H * 0.67] : n === 2 ? [this.H * 0.63, this.H * 0.74] : [this.H * 0.59, this.H * 0.69, this.H * 0.79];
    return { x: xs[i] || this.W * 0.2, y: ys[i] || this.H * 0.69 };
  }

  enemyPos(i) {
    const n = this.enemies.length;
    const xs = [this.W * 0.68, this.W * 0.80, this.W * 0.90];
    const ys = n === 1 ? [this.H * 0.67] : n === 2 ? [this.H * 0.64, this.H * 0.75] : [this.H * 0.59, this.H * 0.69, this.H * 0.79];
    return { x: xs[i] || this.W * 0.74, y: ys[i] || this.H * 0.69 };
  }

  hitTestEnemy(ev) {
    const r = this.canvas.getBoundingClientRect();
    const mx = (ev.clientX - r.left) * (this.W / Math.max(1, r.width));
    const my = (ev.clientY - r.top) * (this.H / Math.max(1, r.height));
    let bestIdx = -1, bestScore = Infinity;
    this.enemies.forEach((e, i) => {
      if (!e.alive) return;
      const p = this.enemyPos(i);
      const im = this.IMG[e.art];
      const h = e.isBoss ? 196 : 118;
      const w = im && im.naturalHeight ? h * (im.naturalWidth / im.naturalHeight) : h;
      const halfW = Math.max(46, w * 0.52);
      if (Math.abs(mx - p.x) <= halfW + 22 && my >= p.y - h - 38 && my <= p.y + 38) {
        const score = Math.hypot(mx - p.x, my - (p.y - h * 0.45));
        if (score < bestScore) { bestScore = score; bestIdx = i; }
      }
    });
    return bestIdx;
  }

  hitTestAlly(ev) {
    const r = this.canvas.getBoundingClientRect();
    const mx = (ev.clientX - r.left) * (this.W / Math.max(1, r.width));
    const my = (ev.clientY - r.top) * (this.H / Math.max(1, r.height));
    let bestIdx = -1, bestScore = Infinity;
    this.allies.forEach((a, i) => {
      if (!a.alive) return;
      const p = this.allyPos(i);
      const h = a.id === 'ra' ? 158 : 138;
      if (Math.abs(mx - p.x) <= 58 && my >= p.y - h - 22 && my <= p.y + 30) {
        const score = Math.hypot(mx - p.x, my - (p.y - h * 0.45));
        if (score < bestScore) { bestScore = score; bestIdx = i; }
      }
    });
    return bestIdx;
  }

  handleCanvasHover(ev) {
    if (this.phase !== 'planning') {
      this.hoveredEnemyIdx = -1;
      this.canvas.style.cursor = 'default';
      this.cb.onHoverUnit?.(null);
      return;
    }
    const idx = this.hitTestEnemy(ev);
    this.hoveredEnemyIdx = idx;
    this.canvas.style.cursor = idx >= 0 ? 'pointer' : 'default';
    if (idx >= 0 && this.enemies[idx]?.alive) {
      this.cb.onHoverUnit?.({ kind: 'enemy', unit: this.enemies[idx], x: ev.clientX, y: ev.clientY });
      return;
    }
    const aIdx = this.hitTestAlly(ev);
    if (aIdx >= 0 && this.allies[aIdx]?.alive) {
      this.cb.onHoverUnit?.({ kind: 'ally', unit: this.allies[aIdx], x: ev.clientX, y: ev.clientY });
      return;
    }
    this.cb.onHoverUnit?.(null);
  }

  handleCanvasClick(ev) {
    if (this.phase !== 'planning') return;
    const bestIdx = this.hitTestEnemy(ev);
    if (bestIdx >= 0) {
      this.selectedEnemyIdx = bestIdx;
      const p = this.enemyPos(bestIdx);
      this.effects.push({ kind: 'wave', x: p.x, y: p.y + 2, r: 78, col: '#f5d073', life: 0.36, maxLife: 0.36 });
      this.sparks(p.x, p.y - 26, '#f5d073', 6, 130);
      sfx.cardSelect();
      this.cb.onUpdateUI();
    }
  }

  update(dt) {
    if (this.hitStop > 0) {
      this.hitStop = Math.max(0, this.hitStop - dt);
      return;
    }
    if (this.slowMo > 0) {
      this.slowMo = Math.max(0, this.slowMo - dt);
      dt *= 0.34;
    }
    this.time += dt;
    this.camZoom += (this.targetZoom - this.camZoom) * Math.min(1, dt * 8);
    this.focusDim += (this.targetFocusDim - this.focusDim) * Math.min(1, dt * 9);
    this.shake = Math.max(0, this.shake - dt * 26);
    this.sunFlash = Math.max(0, this.sunFlash - dt * 1.4);
    if (this.bloomAlpha > 0) this.bloomAlpha = Math.max(0, this.bloomAlpha - dt * 1.15);
    this.crimsonPulse = Math.max(0, (this.crimsonPulse || 0) - dt * 1.15);

    const stepUnitDash = (u) => {
      if (u.dashAnim) {
        u.dashAnim.t += dt / Math.max(0.05, u.dashAnim.dur);
        const f = Math.min(1, u.dashAnim.t);
        const e = u.dashAnim.phase === 'rush' ? (1 - Math.pow(1 - f, 3)) : f;
        u.dashX = u.dashAnim.x0 + (u.dashAnim.x1 - u.dashAnim.x0) * e;
        u.dashY = u.dashAnim.y0 + (u.dashAnim.y1 - u.dashAnim.y0) * e + (u.dashAnim.arc ? -Math.sin(f * Math.PI) * u.dashAnim.arc : 0);
        if (f >= 1) {
          u.dashX = u.dashAnim.x1;
          u.dashY = u.dashAnim.y1;
          u.dashAnim = null;
        }
      }
    };

    this.allies.forEach(a => {
      a.lunge = Math.max(0, a.lunge - dt * 4);
      stepUnitDash(a);
      a.hitFlash = Math.max(0, a.hitFlash - dt);
      if (a.displayHp > a.hp) a.displayHp = Math.max(a.hp, a.displayHp - Math.max(a.maxHp * 0.9, (a.displayHp - a.hp) * 5.2) * dt);
      else a.displayHp = a.hp;
    });
    this.enemies.forEach(e => {
      e.lunge = Math.max(0, e.lunge - dt * 4);
      stepUnitDash(e);
      e.hitFlash = Math.max(0, e.hitFlash - dt);
      e.recoil = Math.max(0, (e.recoil || 0) - dt * 130);
      if (e.enterX > 0) e.enterX = Math.max(0, e.enterX - dt * 360);
      if (!e.alive && e.deathFade > 0) e.deathFade = Math.max(0, e.deathFade - dt);
      if (e.displayHp > e.hp) e.displayHp = Math.max(e.hp, e.displayHp - Math.max(e.maxHp * 0.9, (e.displayHp - e.hp) * 5.2) * dt);
      else e.displayHp = e.hp;
    });

    const trailColors = {
      falcon_javelin: '#f5d073', solar_lance: '#fb923c', spear_rain: '#fde68a',
      flame_crescent: '#fb923c', water_tendril: '#5eead4', duat_bolt: '#c084fc',
      solar_surge: '#fff2be', scarab_orb: '#c084fc', apophis_flame: '#fb7185',
    };
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const pr = this.projectiles[i];
      pr.elapsed += dt;
      const tCol = trailColors[pr.visual];
      if (tCol && pr.elapsed < pr.dur && Math.random() < 0.72) {
        const { cx, cy } = getProjectilePos(pr);
        this.particles.push({
          x: cx + (Math.random() - 0.5) * 8,
          y: cy + (Math.random() - 0.5) * 8,
          vx: (Math.random() - 0.5) * 48,
          vy: (Math.random() - 0.5) * 48 - 10,
          life: 0.2 + Math.random() * 0.14, maxLife: 0.34,
          size: 2.5 + Math.random() * 2.5, col: tCol, spark: true,
        });
      }
      if (pr.elapsed >= pr.dur) {
        this.projectiles.splice(i, 1);
      }
    }
    this.arenaMotes.forEach(m => {
      m.x += m.vx * dt; m.y += m.vy * dt;
      if (m.x < 0) m.x += 1;
      if (m.y < 0) { m.y += 1; m.x = Math.random(); }
    });
    for (let i = this.effects.length - 1; i >= 0; i--) { this.effects[i].life -= dt; if (this.effects[i].life <= 0) this.effects.splice(i, 1); }
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i]; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 80 * dt; p.life -= dt;
      if (p.life <= 0) this.particles.splice(i, 1);
    }
    for (let i = this.floats.length - 1; i >= 0; i--) {
      const f = this.floats[i];
      f.age = (f.age || 0) + dt;
      f.y -= (f.age < 0.14 ? 52 : 24) * dt;
      f.life -= dt;
      if (f.life <= 0) this.floats.splice(i, 1);
    }
  }

  render() {
    const ctx = this.ctx;
    ctx.save();
    if (Math.abs(this.camZoom - 1) > 0.002) {
      ctx.translate(this.W / 2, this.H / 2);
      ctx.scale(this.camZoom, this.camZoom);
      ctx.translate(-this.W / 2, -this.H / 2);
    }
    if (this.shake > 0.2) ctx.translate((Math.random() - 0.5) * this.shake, (Math.random() - 0.5) * this.shake);

    const bgKey = this.mode === 'trial' ? 'bg_trials' : (this.stage?.ch === 2 ? 'bg_apophis' : 'bg_giza');
    const bg = this.IMG[bgKey] || this.IMG.bg_giza;
    if (bg && bg.complete && bg.naturalWidth) {
      const sc = Math.max(this.W / bg.naturalWidth, this.H / bg.naturalHeight);
      const dw = bg.naturalWidth * sc, dh = bg.naturalHeight * sc;
      ctx.drawImage(bg, (this.W - dw) * 0.4, (this.H - dh) * 0.45, dw, dh);
    } else {
      ctx.fillStyle = '#2d2318';
      ctx.fillRect(0, 0, this.W, this.H);
    }

    const vig = ctx.createLinearGradient(0, 0, 0, this.H);
    vig.addColorStop(0, 'rgba(15, 11, 8, 0.46)');
    vig.addColorStop(0.5, 'rgba(15, 11, 8, 0.04)');
    vig.addColorStop(1, 'rgba(12, 9, 6, 0.78)');
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, this.W, this.H);

    // Arena-specific atmospheric particles (Giza gold dust / Apophis embers / Trials turquoise mist)
    const moteColor = bgKey === 'bg_apophis' ? '#f07c5a' : bgKey === 'bg_trials' ? '#79d9d0' : '#edd08c';
    ctx.save();
    this.arenaMotes.forEach(m => {
      ctx.globalAlpha = m.a;
      ctx.fillStyle = moteColor;
      ctx.beginPath();
      ctx.arc(m.x * this.W, m.y * this.H, m.r, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.restore();

    const hov = this.hoveredCard;
    const isHovAoe = hov && hov.type === 'attack' && hov.target === 'all';
    const isHovAlly = hov && (hov.type === 'heal' || hov.type === 'buff');
    const isHovSingle = hov && hov.type === 'attack' && hov.target === 'single';
    const pulse = 0.65 + 0.35 * Math.sin(this.time * 6);

    // Enemy Intent Target Lines (dashed crimson-gold arcs during planning)
    if (this.phase === 'planning') {
      const livingAllies = this.allies.filter(a => a.alive);
      const defaultTarget = this.allies.find(a => a.alive && a.d.role === 'Vanguard') || livingAllies[0];
      if (defaultTarget) {
        ctx.save();
        ctx.setLineDash([7, 7]);
        ctx.lineDashOffset = -this.time * 28;
        this.enemies.forEach(e => {
          if (!e.alive || !e.intent || e.intent.type === 'stunned' || e.intent.type === 'dead') return;
          const ep = this.enemyPos(e.idx);
          const eh = e.isBoss ? 196 : 118;
          const tList = e.intent.type === 'aoe' ? livingAllies : [defaultTarget];
          tList.forEach(al => {
            const ap = this.allyPos(al.idx);
            const isDanger = e.intent.isUlt || e.intent.type === 'aoe';
            const mx = (ep.x + ap.x) / 2;
            const my = Math.min(ep.y, ap.y) - (isDanger ? 165 : 120);
            ctx.beginPath();
            ctx.moveTo(ep.x - 18, ep.y - eh * 0.56);
            ctx.quadraticCurveTo(mx, my, ap.x + 14, ap.y - 68);
            ctx.strokeStyle = 'rgba(13, 9, 6, 0.52)';
            ctx.lineWidth = isDanger ? 4.2 : 3.4;
            ctx.stroke();
            ctx.strokeStyle = isDanger ? 'rgba(255, 122, 134, 0.78)' : 'rgba(245, 192, 102, 0.64)';
            ctx.lineWidth = isDanger ? 2.2 : 1.7;
            ctx.stroke();
          });
        });
        ctx.restore();
      }
    }

    // Draw Allies (breathing + squash-stretch lunge + dash + live status auras)
    this.allies.forEach((a, i) => {
      if (!a.alive) return;
      const p = this.allyPos(i), im = this.IMG[a.d.art];
      const breathe = 1 + Math.sin(this.time * 2.6 + i * 1.4) * 0.018;
      const stretchX = 1 + a.lunge * 0.12;
      const stretchY = breathe - a.lunge * 0.06;
      const dx = p.x + (a.dashX || 0) + Math.sin(a.lunge * Math.PI * 0.5) * 42;
      const dy = p.y + (a.dashY || 0);
      const h = a.id === 'ra' ? 158 : 138;
      const w = im && im.naturalHeight ? h * (im.naturalWidth / im.naturalHeight) : h * 0.8;

      // Glowing 5-Moxie Ultimate-Ready Aura Halo
      if (a.moxie >= 5) {
        const aura = ctx.createRadialGradient(dx, dy - h * 0.45, 10, dx, dy - h * 0.45, h * 0.65);
        aura.addColorStop(0, `rgba(240, 211, 140, ${0.28 + 0.14 * Math.sin(this.time * 5)})`);
        aura.addColorStop(1, 'rgba(201, 154, 66, 0)');
        ctx.fillStyle = aura;
        ctx.beginPath(); ctx.arc(dx, dy - h * 0.45, h * 0.65, 0, Math.PI * 2); ctx.fill();
      }
      if (isHovAlly) {
        ctx.strokeStyle = `rgba(94, 234, 212, ${pulse})`; ctx.lineWidth = 2.5;
        ctx.beginPath(); ctx.ellipse(dx, dy + 4, 48, 12, 0, 0, Math.PI * 2); ctx.stroke();
      }
      ctx.fillStyle = 'rgba(14, 10, 6, 0.48)';
      ctx.beginPath(); ctx.ellipse(dx, dy + 4, 40, 10, 0, 0, Math.PI * 2); ctx.fill();
      if (im && im.complete) {
        ctx.save();
        ctx.translate(dx, dy + 8);
        ctx.scale(stretchX, stretchY);
        if (a.hitFlash > 0) ctx.filter = 'brightness(1.7)';
        ctx.drawImage(im, -w / 2, -h, w, h);
        ctx.restore();
      }
      drawStatusAuras(ctx, a, dx, dy, h, this.time, true);

      // Live Heal / Shield Hover Preview above allies
      if (isHovAlly && hov) {
        const sIdx = (hov.star || 1) - 1;
        const hpct = hov.isUlt ? (hov.tmpl.healPct || 0) : (hov.tmpl.healPct ? hov.tmpl.healPct[sIdx] : 0);
        const spct = hov.isUlt ? (hov.tmpl.shieldPct || 0) : (hov.tmpl.shieldPct ? hov.tmpl.shieldPct[sIdx] : 0);
        const actor = this.allies.find(x => x.id === hov.deityId && x.alive);
        const shM = actor?.o.weapon === 'wpn_spear' ? 1.15 : 1;
        const parts = [];
        if (hpct > 0) parts.push(`+${Math.round(a.maxHp * hpct)} HP`);
        if (spct > 0) parts.push(`+${Math.round(a.maxHp * spct * shM)} WARD`);
        if (parts.length) {
          ctx.save();
          ctx.font = '800 10.5px "Plus Jakarta Sans", sans-serif';
          const txt = parts.join(' • ');
          const pw = ctx.measureText(txt).width + 14;
          const py = dy - h - 18;
          ctx.fillStyle = hpct > 0 ? 'rgba(17, 94, 89, 0.94)' : 'rgba(140, 92, 18, 0.94)';
          ctx.strokeStyle = hpct > 0 ? '#99f6e4' : '#fff0bd';
          ctx.beginPath(); ctx.roundRect(dx - pw / 2, py - 10, pw, 19, 4); ctx.fill(); ctx.stroke();
          ctx.fillStyle = '#fff9ec'; ctx.textAlign = 'center';
          ctx.fillText(txt, dx, py + 3.5);
          ctx.restore();
        }
      }

      this.drawUnitBars(p.x, p.y + 16, a.d.name.split(',')[0], a.hp, a.displayHp, a.maxHp, a.shield, a.moxie, 5, a.d.element, a.statuses, true, null);
      drawUnitStatusOverlays(ctx, p.x, p.y - 12, a, this.time || 0);
    });

    // Draw Enemies (breathing + squash-stretch lunge + dash + live status auras)
    this.enemies.forEach((e, i) => {
      if (!e.alive && e.deathFade <= 0) return;
      const p = this.enemyPos(i), im = this.IMG[e.art];
      const breathe = 1 + Math.sin(this.time * 2.9 + i * 1.8) * 0.02;
      const stretchX = 1 + e.lunge * 0.12;
      const stretchY = breathe - e.lunge * 0.06;
      const wobble = e.broken ? Math.sin(this.time * 18) * 3.5 : 0;
      const dx = p.x + (e.enterX || 0) + (e.recoil || 0) + (e.dashX || 0) + wobble - Math.sin(e.lunge * Math.PI * 0.5) * 42;
      const dy = p.y + (e.dashY || 0);
      const h = e.isBoss ? 196 : 118;
      const w = im && im.naturalHeight ? h * (im.naturalWidth / im.naturalHeight) : h;
      const fadeAlpha = e.alive ? 1 : Math.max(0, e.deathFade / 0.45);

      // Rotating Egyptian gold diamond target reticle + Mouse Hover "CLICK TO LOCK" ring
      const isSelected = e.alive && i === this.selectedEnemyIdx && this.phase === 'planning';
      const isMouseHov = e.alive && i === this.hoveredEnemyIdx && this.phase === 'planning' && !isSelected;
      if (e.alive && (isSelected || isHovAoe || isMouseHov)) {
        ctx.save();
        ctx.translate(p.x, p.y + 5);
        ctx.scale(1, 0.28);
        ctx.rotate(this.time * (isMouseHov ? 2.1 : 1.15));
        const rad = e.isBoss ? 68 : 46;
        ctx.strokeStyle = isHovAoe ? `rgba(226, 120, 102, ${pulse})` : (isMouseHov ? `rgba(255, 240, 189, ${0.7 + 0.3 * pulse})` : (isHovSingle ? `rgba(245, 208, 115, ${pulse})` : '#f0b84e'));
        ctx.lineWidth = (isHovAoe || isHovSingle || isMouseHov) ? 3.6 : 2.6;
        ctx.beginPath(); ctx.arc(0, 0, rad, 0, Math.PI * 2); ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(0, -rad); ctx.lineTo(rad, 0); ctx.lineTo(0, rad); ctx.lineTo(-rad, 0);
        ctx.closePath(); ctx.stroke();
        ctx.restore();
      }
      if (isSelected && !isHovAoe) {
        ctx.save();
        ctx.font = '800 9px "Plus Jakarta Sans", sans-serif';
        const lTxt = 'LOCKED';
        const lw = ctx.measureText(lTxt).width + 12;
        const ly = p.y - h - 34;
        ctx.fillStyle = 'rgba(145, 36, 26, 0.94)';
        ctx.strokeStyle = '#f5d073';
        ctx.lineWidth = 1.2;
        ctx.beginPath(); ctx.roundRect(p.x - lw / 2, ly - 8, lw, 15, 999); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#fff6dc'; ctx.textAlign = 'center';
        ctx.fillText(lTxt, p.x, ly + 3);
        ctx.restore();
      } else if (isMouseHov) {
        ctx.save();
        ctx.font = '800 9.5px "Plus Jakarta Sans", sans-serif';
        const hTxt = 'CLICK TO LOCK';
        const hw = ctx.measureText(hTxt).width + 14;
        const hy = p.y - h - 36;
        ctx.fillStyle = 'rgba(22, 16, 10, 0.94)';
        ctx.strokeStyle = '#fff2be';
        ctx.lineWidth = 1.3;
        ctx.beginPath(); ctx.roundRect(p.x - hw / 2, hy - 9, hw, 17, 999); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#fff6dc'; ctx.textAlign = 'center';
        ctx.fillText(hTxt, p.x, hy + 3);
        ctx.restore();
      }
      ctx.save();
      ctx.globalAlpha = fadeAlpha;
      const isPrestige = e.isBoss && (e.type === 'ammit' || e.type === 'set' || e.type === 'apophis');
      if (isPrestige && e.alive) {
        // Radiant Golden-Obsidian Prestige Boss Aura Halo
        const auraR = 96 + Math.sin(this.time * 2.4) * 6;
        const auraCol = e.type === 'ammit' ? '168, 85, 247' : e.type === 'set' ? '239, 68, 68' : '242, 196, 90';
        const gAura = ctx.createRadialGradient(dx, dy - h * 0.48, 12, dx, dy - h * 0.48, auraR);
        gAura.addColorStop(0, `rgba(${auraCol}, ${e.phase2 ? 0.42 : 0.24})`);
        gAura.addColorStop(0.55, `rgba(242, 196, 90, ${e.phase2 ? 0.18 : 0.1})`);
        gAura.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = gAura;
        ctx.beginPath(); ctx.arc(dx, dy - h * 0.48, auraR, 0, Math.PI * 2); ctx.fill();
      }
      ctx.fillStyle = 'rgba(14, 10, 6, 0.5)';
      ctx.beginPath(); ctx.ellipse(dx, dy + 5, e.isBoss ? 62 : 38, e.isBoss ? 13 : 9, 0, 0, Math.PI * 2); ctx.fill();

      if (im && im.complete) {
        ctx.save();
        ctx.translate(dx, dy + 10 - (1 - fadeAlpha) * 26);
        ctx.scale(stretchX, stretchY);
        if (isPrestige) ctx.filter = `drop-shadow(0 0 ${e.phase2 ? 18 : 10}px rgba(242, 196, 90, 0.72))`;
        else if (e.phase2) ctx.filter = 'drop-shadow(0 0 12px rgba(217, 93, 76, 0.8))';
        if (e.hitFlash > 0 || !e.alive) ctx.filter = 'brightness(1.85)';
        ctx.drawImage(im, -w / 2, -h, w, h);
        ctx.restore();
      }
      ctx.restore();

      if (!e.alive) return;
      drawStatusAuras(ctx, e, dx, dy, h, this.time, false);

      if (e.intent && e.intent.label) {
        ctx.save();
        ctx.font = '700 11px "Plus Jakarta Sans", sans-serif';
        const isDanger = e.intent.isUlt || e.intent.type === 'aoe';
        const prefix = e.intent.type === 'stunned' ? '✦ ' : e.intent.type === 'aoe' ? '◈ AOE ' : '⚔ ';
        const txt = prefix + e.intent.label;
        const tw = ctx.measureText(txt).width + 20;
        const iy = p.y - h - 14;
        ctx.fillStyle = e.intent.isUlt ? 'rgba(153, 36, 28, 0.95)' : e.intent.type === 'aoe' ? 'rgba(92, 24, 18, 0.94)' : e.intent.type === 'stunned' ? 'rgba(34, 114, 110, 0.94)' : 'rgba(18, 13, 9, 0.92)';
        ctx.strokeStyle = isDanger ? `rgba(253, 164, 175, ${0.65 + 0.35 * pulse})` : e.intent.type === 'stunned' ? '#5eead4' : '#d9ad52';
        ctx.lineWidth = isDanger ? 1.8 : 1.2;
        ctx.beginPath(); ctx.roundRect(p.x - tw / 2, iy - 12, tw, 22, 4); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#fbf3e0'; ctx.textAlign = 'center'; ctx.fillText(txt, p.x, iy + 4);
        if (e.chargingUlt && this.phase === 'planning') {
          const warnTxt = 'BREAK TO INTERRUPT';
          ctx.font = '800 9px "Plus Jakarta Sans", sans-serif';
          const ww = ctx.measureText(warnTxt).width + 12;
          ctx.fillStyle = `rgba(190, 18, 60, ${0.72 + 0.25 * pulse})`;
          ctx.strokeStyle = '#fecdd3';
          ctx.lineWidth = 1.2;
          ctx.beginPath(); ctx.roundRect(p.x - ww / 2, iy + 13, ww, 15, 3); ctx.fill(); ctx.stroke();
          ctx.fillStyle = '#fff1f2';
          ctx.fillText(warnTxt, p.x, iy + 23.5);
        }

        // Live Estimated Damage, Weakness, BREAK & LETHAL Preview when hovering an attack card
        if (hov && hov.type === 'attack' && (isHovAoe || (isHovSingle && isSelected))) {
          const actor = this.allies.find(a => a.id === hov.deityId && a.alive);
          if (actor) {
            const mult = hov.isUlt ? hov.tmpl.mult * actor.ultMult : hov.tmpl.mult[hov.star - 1];
            const isWeak = ELEMENTS[actor.d.element].beats === e.el;
            const est = Math.round(
              actor.atk * mult * (isWeak ? COMBAT_BALANCE.weakDmgMult : 1.0)
              * (e.statuses.armor_break > 0 ? COMBAT_BALANCE.armorBreakMult : 1.0)
              * (e.statuses.vulnerable > 0 ? 1.35 : 1.0)
              * (e.broken ? COMBAT_BALANCE.staggerDmgMult : 1.0)
            );
            const willLethal = est >= (e.hp + e.shield);
            const breakGain = isWeak ? (hov.isUlt ? COMBAT_BALANCE.breakPerUltWeakHit : COMBAT_BALANCE.breakPerWeakHit) : 0;
            const willBreak = !e.broken && isWeak && (e.breakVal + breakGain >= e.breakMax);
            const tags = [`~${est}`];
            if (willLethal) tags.push('LETHAL');
            else if (willBreak) tags.push(e.chargingUlt ? 'INTERRUPT!' : 'BREAK!');
            else if (isWeak) tags.push('WEAK +30%');
            const pTxt = tags.join(' • ');
            ctx.font = '800 10.5px "Plus Jakarta Sans", sans-serif';
            const pw = ctx.measureText(pTxt).width + 14;
            const py = (isSelected && !isHovAoe) ? (iy - 46) : (iy - 28);
            ctx.fillStyle = willLethal ? 'rgba(153, 27, 27, 0.96)' : willBreak ? 'rgba(17, 94, 89, 0.96)' : isWeak ? 'rgba(140, 92, 18, 0.95)' : 'rgba(20, 15, 11, 0.92)';
            ctx.strokeStyle = willLethal ? '#fecaca' : willBreak ? '#99f6e4' : isWeak ? '#fff2cf' : '#c99a42';
            ctx.beginPath(); ctx.roundRect(p.x - pw / 2, py - 10, pw, 19, 3); ctx.fill(); ctx.stroke();
            ctx.fillStyle = '#fff9ec';
            ctx.fillText(pTxt, p.x, py + 3.5);

            // Live Elemental Reaction Preview Pill stacked cleanly above ~DMG
            const pendingReact = getPendingReaction(actor.d.element, e);
            if (pendingReact) {
              const rTxt = `✦ ${pendingReact.name}`;
              ctx.font = '800 10px "Plus Jakarta Sans", sans-serif';
              const rw = ctx.measureText(rTxt).width + 16;
              const ry = py - 24;
              ctx.fillStyle = 'rgba(16, 11, 8, 0.96)';
              ctx.strokeStyle = pendingReact.col;
              ctx.lineWidth = 1.6;
              ctx.beginPath(); ctx.roundRect(p.x - rw / 2, ry - 9, rw, 18, 9); ctx.fill(); ctx.stroke();
              ctx.fillStyle = pendingReact.col2;
              ctx.fillText(rTxt, p.x, ry + 3.5);
            }
          }
        }
        ctx.restore();
      }

      this.drawUnitBars(p.x, p.y + 18, e.name, e.hp, e.displayHp, e.maxHp, e.shield, e.moxie, e.maxMoxie, e.el, e.statuses, false, { val: e.breakVal, max: e.breakMax, broken: e.broken });
      drawUnitStatusOverlays(ctx, p.x, p.y - 12, e, this.time || 0);
      if (e.isBoss && e.alive && (e.type === 'ammit' || e.type === 'set' || e.type === 'apophis')) {
        // Overhead Prestige Boss Health Bar with 50% Phase II Enrage Marker
        const bw = Math.min(360, this.W * 0.44);
        const bx = (this.W - bw) / 2;
        const by = 18;
        const hpPct = Math.max(0, Math.min(1, e.hp / Math.max(1, e.maxHp)));
        ctx.save();
        ctx.fillStyle = 'rgba(12, 9, 6, 0.88)';
        ctx.strokeStyle = e.phase2 ? 'rgba(239, 68, 68, 0.85)' : 'rgba(242, 196, 90, 0.7)';
        ctx.lineWidth = 1.4;
        ctx.beginPath(); ctx.roundRect(bx - 12, by - 6, bw + 24, 38, 8); ctx.fill(); ctx.stroke();
        ctx.font = '800 10.5px "Cinzel", serif';
        ctx.fillStyle = '#f6d57a';
        ctx.textAlign = 'left';
        ctx.fillText(`★ ${e.name.toUpperCase()}`, bx, by + 6);
        ctx.textAlign = 'right';
        ctx.fillStyle = e.phase2 ? '#ff7b6b' : '#d6c6a8';
        ctx.fillText(e.phase2 ? 'PHASE II • ENRAGED' : `PHASE I • ${Math.ceil(hpPct * 100)}%`, bx + bw, by + 6);
        ctx.fillStyle = 'rgba(255,255,255,0.1)';
        ctx.beginPath(); ctx.roundRect(bx, by + 13, bw, 9, 4); ctx.fill();
        const bGrad = ctx.createLinearGradient(bx, 0, bx + bw, 0);
        bGrad.addColorStop(0, e.phase2 ? '#b91c1c' : '#b87314');
        bGrad.addColorStop(1, e.phase2 ? '#f97316' : '#f6d57a');
        ctx.fillStyle = bGrad;
        ctx.beginPath(); ctx.roundRect(bx, by + 13, bw * hpPct, 9, 4); ctx.fill();
        // 50% Phase II Notch
        ctx.fillStyle = '#fff6dc';
        ctx.fillRect(bx + bw * 0.5 - 1, by + 11, 2, 13);
        ctx.restore();
      }
    });

    if (this.bloomAlpha > 0.01) {
      ctx.save();
      const bg = ctx.createRadialGradient(this.W * 0.5, this.H * 0.48, 30, this.W * 0.5, this.H * 0.48, this.W * 0.65);
      bg.addColorStop(0, 'rgba(0,0,0,0)');
      bg.addColorStop(1, this.bloomCol || '#f5d073');
      ctx.globalAlpha = this.bloomAlpha * 0.42;
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, this.W, this.H);
      ctx.restore();
    }

    // Subtle battlefield focus dim during active skill wind-up & strike
    if (this.focusDim > 0.005) {
      ctx.fillStyle = `rgba(8, 6, 4, ${this.focusDim.toFixed(3)})`;
      ctx.fillRect(0, 0, this.W, this.H);
    }

    // Active Signature Projectiles, Beams, Spear Rain, Scales, Eclipse & Walls
    this.projectiles.forEach(pr => drawProjectile(ctx, pr));

    // Element & Signature Impact VFX
    this.effects.forEach(ef => {
      if (['pierce_cone', 'claw_cross', 'nile_splash', 'duat_fracture', 'giza_debris'].includes(ef.kind)) {
        drawImpactEffect(ctx, ef);
        return;
      }
      if (ef.kind === 'sunbeam') {
        drawSolarBeamEffect(ctx, ef);
        return;
      }
      if (ef.kind === 'duat') {
        drawDuatSlashEffect(ctx, ef);
        return;
      }
      if (ef.kind === 'nile' || ef.kind === 'nile_arc') {
        drawNileRippleEffect(ctx, ef);
        return;
      }
      if (ef.kind === 'flame') {
        drawFlameBurstEffect(ctx, ef);
        return;
      }
      if (ef.kind === 'flame_claw') {
        drawFlameClawEffect(ctx, ef);
        return;
      }
      if (ef.kind === 'shatter') {
        drawBreakShatterEffect(ctx, ef);
        return;
      }
      const a = Math.max(0, ef.life / ef.maxLife);
      ctx.save();
      if (ef.kind === 'wave') {
        ctx.globalAlpha = a * 0.78;
        ctx.strokeStyle = ef.col; ctx.lineWidth = 3.5;
        ctx.beginPath(); ctx.ellipse(ef.x, ef.y, ef.r * (1 - a * 0.6), ef.r * 0.38 * (1 - a * 0.6), 0, 0, Math.PI * 2); ctx.stroke();
      }
      ctx.restore();
    });

    this.particles.forEach(p => {
      const a = Math.max(0, p.life / p.maxLife);
      ctx.save();
      ctx.globalAlpha = a;
      if (p.spark) {
        ctx.globalCompositeOperation = 'lighter';
        ctx.strokeStyle = p.col;
        ctx.lineWidth = Math.max(1.5, p.size * 0.55);
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(p.x, p.y);
        ctx.lineTo(p.x - p.vx * 0.04, p.y - p.vy * 0.04);
        ctx.stroke();
      } else {
        ctx.fillStyle = p.col;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.size * 0.6, 0, Math.PI * 2); ctx.fill();
      }
      ctx.restore();
    });

    // Dedicated Lanes: Damage Numbers + Gilded Upper-Lane Callout Pills
    this.floats.forEach(f => {
      const age = f.age || 0;
      const pop = age < 0.14 ? 0.68 + (age / 0.14) * 0.46 : Math.max(1, 1.14 - (age - 0.14) * 1.15);
      const drawY = Math.max(24, f.y);
      ctx.save();
      ctx.globalAlpha = Math.min(1, f.life * 2);
      ctx.translate(f.x, drawY);
      ctx.scale(pop, pop);
      ctx.font = `800 ${f.size}px "Plus Jakarta Sans", sans-serif`;
      ctx.textAlign = 'center';
      if (f.isPill) {
        const tw = ctx.measureText(f.text).width + 14;
        const th = f.size + 8;
        ctx.fillStyle = 'rgba(14, 10, 7, 0.92)';
        ctx.strokeStyle = f.col || '#f5d073';
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.roundRect(-tw / 2, -th / 2 - 2, tw, th, 999);
        ctx.fill(); ctx.stroke();
        ctx.fillStyle = f.col || '#fff6dc';
        ctx.fillText(f.text, 0, f.size * 0.34 - 2);
      } else {
        ctx.strokeStyle = '#120b05'; ctx.lineWidth = 4.2; ctx.lineJoin = 'round';
        ctx.strokeText(f.text, 0, 0);
        ctx.fillStyle = f.col; ctx.fillText(f.text, 0, 0);
      }
      ctx.restore();
    });

    if (this.sunFlash > 0.01) { ctx.fillStyle = `rgba(255,244,205,${this.sunFlash})`; ctx.fillRect(0, 0, this.W, this.H); }
    if ((this.crimsonPulse || 0) > 0.01) {
      const cg = ctx.createRadialGradient(this.W / 2, this.H / 2, this.W * 0.25, this.W / 2, this.H / 2, this.W * 0.68);
      cg.addColorStop(0, 'rgba(180, 30, 24, 0)');
      cg.addColorStop(1, `rgba(180, 30, 24, ${this.crimsonPulse * 0.55})`);
      ctx.fillStyle = cg; ctx.fillRect(0, 0, this.W, this.H);
    }
    ctx.restore();
  }

  drawElementGlyph(ctx, el, cx, cy, col) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.fillStyle = col;
    ctx.strokeStyle = col;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    if (el === 'sun') {
      ctx.beginPath(); ctx.arc(0, 0, 2.7, 0, Math.PI * 2); ctx.fill();
      ctx.lineWidth = 1.2;
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * 4.1, Math.sin(a) * 4.1);
        ctx.lineTo(Math.cos(a) * 6.0, Math.sin(a) * 6.0);
        ctx.stroke();
      }
    } else if (el === 'duat') {
      ctx.beginPath(); ctx.arc(0, 0, 4.8, 0.4, Math.PI * 1.75);
      ctx.arc(2.1, -0.8, 3.8, Math.PI * 1.75, 0.4, true);
      ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.arc(2.8, -2.4, 1.2, 0, Math.PI * 2); ctx.fill();
    } else if (el === 'nile') {
      ctx.beginPath();
      ctx.moveTo(0, -5.2); ctx.quadraticCurveTo(3.2, -1.2, 0, 1.5); ctx.quadraticCurveTo(-3.2, -1.2, 0, -5.2);
      ctx.fill();
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.moveTo(-4.8, 3.6); ctx.quadraticCurveTo(-2.4, 1.8, 0, 3.6); ctx.quadraticCurveTo(2.4, 5.4, 4.8, 3.6);
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.moveTo(0, -5.5);
      ctx.bezierCurveTo(3.8, -1.8, 4.2, 2.8, 0, 5.2);
      ctx.bezierCurveTo(-4.2, 2.8, -3.8, -1.8, 0, -5.5);
      ctx.fill();
    }
    ctx.restore();
  }

  drawUnitBars(x, y, name, hp, displayHp, maxHp, shield, moxie, maxMoxie, el, statuses, isAlly, brk) {
    const ctx = this.ctx, bw = 96;
    const eInfo = ELEMENTS[el] || ELEMENTS.sun;

    ctx.save();
    ctx.font = '600 10.5px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    const dispName = name.length > 16 ? name.slice(0, 15) + '…' : name;
    ctx.fillStyle = 'rgba(18, 12, 7, 0.78)';
    const nw = ctx.measureText(dispName).width + 12;
    ctx.beginPath(); ctx.roundRect(x - nw / 2, y - 16, nw, 14, 3); ctx.fill();
    ctx.fillStyle = '#f5ead3';
    ctx.fillText(dispName, x, y - 6);

    // Element medallion (crisp Canvas2D vector crest matching SVG icons)
    ctx.fillStyle = 'rgba(16, 11, 7, 0.95)';
    ctx.beginPath(); ctx.arc(x - bw / 2 - 14, y + 4.5, 9.5, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = eInfo.color; ctx.lineWidth = 1.6;
    ctx.stroke();
    this.drawElementGlyph(ctx, el, x - bw / 2 - 14, y + 4.5, eInfo.color);

    // HP Bar backing
    ctx.fillStyle = 'rgba(16, 11, 6, 0.92)';
    ctx.beginPath(); ctx.roundRect(x - bw / 2 - 1, y - 1, bw + 2, 11, 3); ctx.fill();
    ctx.strokeStyle = 'rgba(217, 173, 82, 0.35)'; ctx.lineWidth = 1; ctx.stroke();

    // Smooth trailing gold damage drain bar
    const trailPct = Math.max(0, Math.min(1, (displayHp ?? hp) / maxHp));
    if (trailPct > hp / maxHp) {
      ctx.fillStyle = '#f5e1a4';
      ctx.beginPath(); ctx.roundRect(x - bw / 2, y, bw * trailPct, 9, 2); ctx.fill();
    }

    ctx.fillStyle = isAlly ? '#2c8a7d' : '#b83d32';
    ctx.beginPath(); ctx.roundRect(x - bw / 2, y, bw * Math.max(0, hp / maxHp), 9, 2); ctx.fill();
    if (shield > 0) {
      ctx.fillStyle = '#f5d073';
      ctx.fillRect(x - bw / 2, y, bw * Math.min(1, shield / maxHp), 3);
    }

    ctx.font = '700 8.5px "Plus Jakarta Sans", sans-serif';
    ctx.fillStyle = '#fff9ec';
    ctx.fillText(`${Math.ceil(hp)}/${maxHp}`, x, y + 7.5);

    // Moxie Diamond Gems
    const gap = bw / maxMoxie;
    const isFullMox = isAlly && moxie >= maxMoxie;
    for (let i = 0; i < maxMoxie; i++) {
      const gx = x - bw / 2 + gap * (i + 0.5);
      const gy = y + 14.5;
      const lit = i < moxie;
      ctx.save();
      ctx.translate(gx, gy);
      ctx.beginPath();
      ctx.moveTo(0, -3.6); ctx.lineTo(5.2, 0); ctx.lineTo(0, 3.6); ctx.lineTo(-5.2, 0);
      ctx.closePath();
      ctx.fillStyle = lit ? (isFullMox ? '#fff0bd' : '#f5c762') : 'rgba(20, 14, 9, 0.72)';
      ctx.strokeStyle = lit ? '#c99a42' : 'rgba(201, 154, 66, 0.35)';
      ctx.lineWidth = 1;
      ctx.fill(); ctx.stroke();
      ctx.restore();
    }

    let nextY = y + 18;
    // Weakness Break / Stagger pips for enemies
    if (brk && brk.max > 0) {
      const bW = (bw - (brk.max - 1) * 2) / brk.max;
      for (let i = 0; i < brk.max; i++) {
        ctx.fillStyle = brk.broken ? '#5eead4' : (i < brk.val ? '#38bdf8' : 'rgba(20, 14, 9, 0.65)');
        ctx.fillRect(x - bw / 2 + i * (bW + 2), nextY, bW, 3);
      }
      nextY += 6;
    }

    // Status Badges (all 10 buffs & debuffs)
    const meta = {
      burn:        { label: 'BURN', bg: '#7c2d12', fg: '#fdba74' },
      armor_break: { label: 'BRK',  bg: '#4c1d95', fg: '#ddd6fe' },
      weaken:      { label: 'WEAK', bg: '#334155', fg: '#cbd5e1' },
      stun:        { label: 'STUN', bg: '#115e59', fg: '#99f6e4' },
      curse:       { label: 'CURSE',bg: '#581c87', fg: '#f0abfc' },
      bleed:       { label: 'BLEED',bg: '#881337', fg: '#fda4af' },
      atk_up:      { label: 'ATK+', bg: '#78350f', fg: '#fde68a' },
      crit_up:     { label: 'CRT+', bg: '#713f12', fg: '#fef08a' },
      regen:       { label: 'REGEN',bg: '#134e4a', fg: '#99f6e4' },
    };
    const entries = Object.entries(statuses).filter(([k, v]) => meta[k] && v > 0);
    if (entries.length) {
      ctx.font = '700 8.5px "Plus Jakarta Sans", sans-serif';
      const totalW = entries.reduce((sum, [k, v]) => sum + ctx.measureText(`${meta[k].label} ${v}`).width + 10, 0) + (entries.length - 1) * 4;
      let cx = x - totalW / 2;
      entries.forEach(([k, v]) => {
        const m = meta[k];
        const t = `${m.label} ${v}`;
        const tw = ctx.measureText(t).width + 8;
        ctx.fillStyle = m.bg;
        ctx.beginPath(); ctx.roundRect(cx, nextY, tw, 12, 2); ctx.fill();
        ctx.fillStyle = m.fg; ctx.textAlign = 'left';
        ctx.fillText(t, cx + 4, nextY + 9.5);
        cx += tw + 4;
      });
    }
    ctx.restore();
  }
}
