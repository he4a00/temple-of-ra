import { DEITY_MAP, ELEMENTS, STAGE_MAP } from '../data/gameData.js';
import { state, calcDeityStats, saveState } from '../core/state.js';
import { sfx } from '../audio/sound.js';

const wait = ms => new Promise(r => setTimeout(r, ms));

export class CardBattleEngine {
  constructor(canvas, imgMap, callbacks) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.IMG = imgMap;
    this.cb = callbacks; // { onUpdateUI, onCutin, onFinish, onToast }

    this.W = 960;
    this.H = 520;
    this.stage = null;
    this.round = 1;
    this.apMax = 3;
    this.apLeft = 3;
    this.phase = 'idle'; // 'planning' | 'resolving' | 'ended'
    this.allies = [];
    this.enemies = [];
    this.selectedEnemyIdx = 0;
    this.hand = [];    // { uid, deityId, cardId, star, isUlt, name, type, target, desc }
    this.queue = [];   // queued card objects
    this.swapIdx = null;
    this.effects = [];
    this.particles = [];
    this.floats = [];
    this.shake = 0;
    this.sunFlash = 0;
    this.time = 0;
    this.uidCounter = 1;
    this.anyDied = false;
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

  start(stageId) {
    this.stage = STAGE_MAP[stageId] || STAGE_MAP['1-1'];
    this.round = 1;
    this.phase = 'planning';
    this.anyDied = false;
    this.effects = [];
    this.particles = [];
    this.floats = [];
    this.queue = [];
    this.hand = [];
    this.swapIdx = null;

    const hasRa = state.squad.includes('ra');
    const hasScarab = state.squad.some(id => state.deities[id]?.scroll === 'scr_scarab');

    this.allies = state.squad.map((id, i) => {
      const d = DEITY_MAP[id];
      const o = state.deities[id];
      const st = calcDeityStats(id);
      let atk = st.atk;
      if (hasRa) atk = Math.round(atk * 1.18);
      if (hasScarab) atk = Math.round(atk * 1.10);
      const startShield = (id === 'medjay' && st.sigActive) ? Math.round(st.hp * 0.30) : 0;
      return {
        id, d, o, idx: i,
        hp: st.hp, maxHp: st.hp, shield: startShield,
        atk, crit: st.crit, ultMult: st.ultMult, sigActive: st.sigActive,
        moxie: Math.min(5, st.startMoxie),
        statuses: {}, // burn, armor_break, weaken, stun
        sandShieldUsed: false,
        alive: true, lunge: 0, hitFlash: 0,
        report: { dmg: 0, heal: 0, taken: 0 },
      };
    });

    this.enemies = this.stage.enemies.map((e, i) => ({
      ...e, idx: i, maxHp: e.hp, shield: 0,
      art: 'enemy_' + e.type,
      moxie: e.isBoss ? 1 : 0,
      maxMoxie: e.isBoss ? 3 : 4,
      statuses: {}, alive: true, lunge: 0, hitFlash: 0,
      intent: { type: 'attack', dmg: e.atk, label: `⚔ ${e.atk}` },
    }));

    this.selectedEnemyIdx = 0;
    this.beginRound();
  }

  beginRound() {
    this.phase = 'planning';
    this.apLeft = this.apMax;
    this.queue = [];
    this.swapIdx = null;

    // Roll enemy intents
    this.enemies.forEach(e => {
      if (!e.alive) return;
      if (e.statuses.stun > 0) {
        e.intent = { type: 'stunned', label: '💫 STUNNED' };
        return;
      }
      const wMult = e.statuses.weaken > 0 ? 0.75 : 1;
      if (e.isBoss && e.moxie >= e.maxMoxie) {
        const dmg = Math.round(e.atk * 1.45 * wMult);
        e.intent = { type: 'aoe', dmg, isUlt: true, label: `🔥 BOSS ULT ${dmg}` };
      } else if (e.isBoss && this.round % 2 === 0) {
        const dmg = Math.round(e.atk * 0.95 * wMult);
        e.intent = { type: 'aoe', dmg, label: `☠ AoE ${dmg}` };
      } else {
        const dmg = Math.round(e.atk * wMult);
        e.intent = { type: 'attack', dmg, label: `⚔ ${dmg}` };
      }
    });

    // Add Ultimate cards for any ally at 5 Moxie (if not already in hand)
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
    };
  }

  resolveAutoMerges(grantMoxie = true) {
    let merged = true;
    while (merged) {
      merged = false;
      for (let i = 0; i < this.hand.length - 1; i++) {
        const a = this.hand[i], b = this.hand[i + 1];
        if (!a.isUlt && !b.isUlt && a.cardId === b.cardId && a.star === b.star && a.star < 3) {
          a.star++;
          this.hand.splice(i + 1, 1);
          merged = true;
          if (grantMoxie) {
            state.stats.merges++;
            const al = this.allies.find(x => x.id === a.deityId && x.alive);
            if (al) {
              const bonus = state.squad.some(id => state.deities[id]?.scroll === 'scr_scarab') ? 2 : 1;
              al.moxie = Math.min(5, al.moxie + bonus);
            }
            sfx.cardMerge();
            this.cb.onToast(`MERGED ★${a.star} ${a.name}! (+1 Moxie)`);
          }
          break;
        }
      }
    }
  }

  clickHandCard(idx) {
    if (this.phase !== 'planning') return;
    sfx.unlock();

    // Swap mode active: swap two cards to trigger a merge (costs 1 AP)
    if (this.swapIdx !== null) {
      if (this.swapIdx === idx) { this.swapIdx = null; this.cb.onUpdateUI(); return; }
      if (this.apLeft <= 0) { this.cb.onToast('No AP left to move cards!'); this.swapIdx = null; this.cb.onUpdateUI(); return; }
      const tmp = this.hand[this.swapIdx];
      this.hand[this.swapIdx] = this.hand[idx];
      this.hand[idx] = tmp;
      this.swapIdx = null;
      this.apLeft--;
      this.resolveAutoMerges(true);
      this.cb.onUpdateUI();
      if (this.apLeft <= 0 && this.queue.length > 0) this.executeTurn();
      return;
    }

    if (this.apLeft <= 0) return;
    const card = this.hand[idx];
    const owner = this.allies.find(a => a.id === card.deityId);
    if (!owner || !owner.alive) { this.cb.onToast('That Deity has fallen!'); return; }

    this.hand.splice(idx, 1);
    this.queue.push(card);
    this.apLeft--;
    sfx.cardSelect();
    this.resolveAutoMerges(true);
    this.cb.onUpdateUI();

    if (this.apLeft === 0) {
      setTimeout(() => { if (this.phase === 'planning' && this.apLeft === 0) this.executeTurn(); }, 260);
    }
  }

  toggleSwap(idx) {
    if (this.phase !== 'planning') return;
    this.swapIdx = this.swapIdx === idx ? null : idx;
    this.cb.onUpdateUI();
  }

  undoQueued(qIdx) {
    if (this.phase !== 'planning') return;
    const [card] = this.queue.splice(qIdx, 1);
    if (card) {
      this.hand.push(card);
      this.apLeft++;
      this.cb.onUpdateUI();
    }
  }

  autoPickTurn() {
    if (this.phase !== 'planning') return;
    sfx.unlock();
    while (this.apLeft > 0 && this.hand.length > 0) {
      // Prioritize Ultimates, then highest star, then heals if someone < 65% HP
      const needHeal = this.allies.some(a => a.alive && a.hp / a.maxHp < 0.65);
      let bestIdx = 0, bestScore = -1;
      this.hand.forEach((c, i) => {
        const owner = this.allies.find(a => a.id === c.deityId);
        if (!owner || !owner.alive) return;
        let sc = c.star * 10 + (c.isUlt ? 50 : 0);
        if (needHeal && (c.type === 'heal' || c.type === 'buff')) sc += 30;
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
    if (this.phase !== 'planning') return;
    this.phase = 'resolving';
    this.swapIdx = null;
    this.cb.onUpdateUI();

    // 1. Resolve Player Queued Cards
    for (const card of this.queue) {
      if (this.enemies.every(e => !e.alive)) break;
      const actor = this.allies.find(a => a.id === card.deityId);
      if (!actor || !actor.alive) continue;

      if (card.isUlt) {
        actor.moxie = 0;
        sfx.ult();
        this.cb.onCutin(actor.d);
        await wait(680);
        // Scroll of the Oasis self-heal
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
      this.cb.onUpdateUI();
      await wait(430);
    }

    if (this.checkEnd()) return;

    // 2. End-of-Player-Phase Passives & Enemy Burn DoT
    this.allies.forEach(a => {
      if (a.alive && a.id === 'lotus') {
        const low = this.allies.filter(x => x.alive).sort((u, v) => (u.hp/u.maxHp) - (v.hp/v.maxHp))[0];
        if (low && low.hp < low.maxHp) this.healAlly(a, low, Math.round(low.maxHp * 0.08));
      }
    });
    for (const e of this.enemies) {
      if (e.alive && e.statuses.burn > 0) {
        const bdmg = Math.round(e.maxHp * 0.07);
        e.hp = Math.max(0, e.hp - bdmg);
        const pos = this.enemyPos(e.idx);
        this.floats.push({ x: pos.x, y: pos.y - 68, text: `🔥 -${bdmg}`, col: '#b53426', life: 0.75, size: 13 });
        if (e.hp <= 0) this.onEnemyKilled(e);
      }
      this.tickStatuses(e);
    }
    if (this.checkEnd()) return;

    // 3. Enemy Turn
    await wait(240);
    for (const e of this.enemies) {
      if (!e.alive) continue;
      if (e.intent.type === 'stunned') {
        const pos = this.enemyPos(e.idx);
        this.floats.push({ x: pos.x, y: pos.y - 72, text: 'STUNNED!', col: '#8f5f10', life: 0.7, size: 13 });
        await wait(320);
        continue;
      }
      e.lunge = 1;
      if (e.intent.type === 'aoe') {
        if (e.intent.isUlt) { e.moxie = 0; this.shake = 10; }
        this.allies.filter(a => a.alive).forEach(a => this.damageAlly(a, e.intent.dmg));
      } else {
        // Vanguard draws attacks first if alive
        const target = this.allies.find(a => a.alive && a.d.role === 'Vanguard')
          || this.allies.filter(a => a.alive)[0];
        if (target) this.damageAlly(target, e.intent.dmg);
      }
      if (e.isBoss && !e.intent.isUlt) e.moxie = Math.min(e.maxMoxie, e.moxie + 1);
      this.cb.onUpdateUI();
      await wait(420);
      if (this.checkEnd()) return;
    }

    this.allies.forEach(a => this.tickStatuses(a));
    this.round++;
    this.beginRound();
  }

  async resolveCardEffect(actor, card) {
    const sIdx = card.star - 1;
    const livingEnemies = this.enemies.filter(e => e.alive);
    if (!livingEnemies.length) return;

    if (card.type === 'heal' || card.type === 'buff') {
      sfx.heal();
      const healPct = card.isUlt ? (card.tmpl.healPct || 0) : (card.tmpl.healPct ? card.tmpl.healPct[sIdx] : 0);
      const shPct = card.isUlt ? (card.tmpl.shieldPct || 0) : (card.tmpl.shieldPct ? card.tmpl.shieldPct[sIdx] : 0);
      const shMult = actor.o.weapon === 'wpn_spear' ? 1.15 : 1;
      this.allies.filter(a => a.alive).forEach(al => {
        const pos = this.allyPos(al.idx);
        if (healPct > 0) this.healAlly(actor, al, Math.round(al.maxHp * healPct));
        if (shPct > 0) {
          al.shield += Math.round(al.maxHp * shPct * shMult);
          this.effects.push({ kind: 'wave', x: pos.x, y: pos.y, r: 64, col: '#c99228', life: 0.42, maxLife: 0.42 });
          this.floats.push({ x: pos.x, y: pos.y - 78, text: 'SHIELD!', col: '#8f5f10', life: 0.75, size: 12 });
        }
        if (card.star >= 2 && card.type === 'heal') al.statuses = {};
        if (card.star === 3 && (card.cardId === 'medjay_2' || card.cardId === 'lotus_2')) al.moxie = Math.min(5, al.moxie + 1);
      });
      return;
    }

    // Attack Card / Attack Ultimate
    let targets = [];
    if (card.target === 'all') {
      targets = livingEnemies;
    } else {
      const sel = this.enemies[this.selectedEnemyIdx];
      targets = [sel && sel.alive ? sel : livingEnemies[0]];
    }

    const mult = card.isUlt ? card.tmpl.mult * actor.ultMult : card.tmpl.mult[sIdx];
    const critAdd = card.tmpl.critBonus || 0;

    if (card.isUlt && actor.id === 'medjay' && card.tmpl.shieldPct) {
      this.allies.filter(a => a.alive).forEach(al => { al.shield += Math.round(al.maxHp * card.tmpl.shieldPct); });
    }
    if (card.isUlt && actor.id === 'ra') {
      this.sunFlash = 0.42; this.shake = 11;
    }

    targets.forEach(e => {
      const pos = this.enemyPos(e.idx);
      const isWeak = ELEMENTS[actor.d.element].beats === e.el;
      let dmg = actor.atk * mult * (isWeak ? 1.30 : 1.0);
      if (e.statuses.armor_break > 0) dmg *= 1.25;
      if (card.cardId === 'horus_1' && e.statuses.armor_break > 0) dmg *= 1.30;

      const isCrit = Math.random() < (actor.crit + critAdd);
      if (isCrit) {
        let cm = actor.id === 'horus' ? 1.95 : 1.60;
        if (actor.id === 'bastet' && card.isUlt && actor.sigActive) cm += 0.25;
        if (actor.o.scroll === 'scr_eclipse') {
          const sl = state.scrolls.scr_eclipse?.lvl || 1;
          cm += 0.30 + (sl - 1) * 0.08;
          e.statuses.burn = Math.max(e.statuses.burn || 0, 2);
        }
        dmg *= cm;
      }
      dmg = Math.round(dmg);
      e.hp = Math.max(0, e.hp - dmg);
      e.hitFlash = 0.16;
      actor.report.dmg += dmg;

      if (isWeak) actor.moxie = Math.min(5, actor.moxie + 1);

      // Apply card status effects
      const eff = card.tmpl.effect?.[card.star];
      if (eff) e.statuses[eff.status] = Math.max(e.statuses[eff.status] || 0, eff.dur);
      if (card.cardId === 'horus_1' && card.star === 3) e.statuses.stun = 1;
      if (card.cardId === 'anubis_2' && card.star >= 2 && e.moxie > 0) e.moxie = Math.max(0, e.moxie - 1);
      if (card.isUlt && actor.id === 'ra') { e.statuses.burn = 2; e.statuses.armor_break = 2; }
      if (card.isUlt && actor.id === 'medjay') e.statuses.weaken = 2;
      if (card.isUlt && actor.id === 'bastet') e.statuses.burn = 3;

      // Execute check for Anubis
      const execPct = (card.isUlt && actor.id === 'anubis') ? (actor.sigActive ? 0.30 : 0.22) : 0;
      if (execPct && e.hp > 0 && e.hp / e.maxHp <= execPct) {
        e.hp = 0;
        this.floats.push({ x: pos.x, y: pos.y - 96, text: 'JUDGED!', col: '#b53426', life: 0.9, size: 16 });
      }

      sfx.hit(isWeak);
      this.effects.push({ kind: 'sunbeam', x: pos.x, y: pos.y, w: card.isUlt ? 54 : 26, life: 0.34, maxLife: 0.34 });
      this.dust(pos.x, pos.y - 26, '#e5c172', card.isUlt ? 16 : 8, 100);
      this.floats.push({
        x: pos.x + (Math.random() - 0.5) * 16, y: pos.y - 72,
        text: `${dmg}${isCrit ? '!' : ''}${isWeak ? ' WEAK' : ''}`,
        col: isCrit ? '#b53426' : (isWeak ? '#9a6408' : '#241811'),
        life: 0.85, size: isCrit ? 18 : 15,
      });

      if (e.hp <= 0) this.onEnemyKilled(e);
    });
  }

  onEnemyKilled(e) {
    e.alive = false;
    const pos = this.enemyPos(e.idx);
    this.dust(pos.x, pos.y - 24, '#c99228', e.isBoss ? 28 : 14, 130);
    this.shake = Math.max(this.shake, e.isBoss ? 11 : 4);
    const anubis = this.allies.find(a => a.alive && a.id === 'anubis');
    if (anubis) anubis.moxie = Math.min(5, anubis.moxie + 1);
  }

  healAlly(healer, target, amount) {
    target.hp = Math.min(target.maxHp, target.hp + amount);
    healer.report.heal += amount;
    const pos = this.allyPos(target.idx);
    this.effects.push({ kind: 'wave', x: pos.x, y: pos.y, r: 58, col: '#1d7f7c', life: 0.38, maxLife: 0.38 });
    this.floats.push({ x: pos.x, y: pos.y - 72, text: `+${amount}`, col: '#1d7f7c', life: 0.8, size: 15 });
  }

  damageAlly(ally, rawDmg) {
    let dmg = ally.id === 'medjay' ? Math.round(rawDmg * 0.8) : rawDmg;
    ally.report.taken += dmg;
    if (ally.shield > 0) {
      const abs = Math.min(ally.shield, dmg);
      ally.shield -= abs; dmg -= abs;
    }
    ally.hp = Math.max(0, ally.hp - dmg);
    ally.hitFlash = 0.16;
    const pos = this.allyPos(ally.idx);
    sfx.hit(false);
    this.dust(pos.x, pos.y - 24, '#b53426', 6, 80);
    this.floats.push({ x: pos.x, y: pos.y - 68, text: `-${dmg}`, col: '#b53426', life: 0.75, size: 15 });

    if (ally.hp > 0 && ally.hp / ally.maxHp < 0.5 && ally.o.scroll === 'scr_sands' && !ally.sandShieldUsed) {
      ally.sandShieldUsed = true;
      ally.shield += Math.round(ally.maxHp * 0.35);
      this.floats.push({ x: pos.x, y: pos.y - 88, text: 'SAND SHIELD!', col: '#8f5f10', life: 0.85, size: 13 });
    }
    if (ally.hp <= 0) { ally.alive = false; this.anyDied = true; }
  }

  tickStatuses(unit) {
    for (const k of Object.keys(unit.statuses)) {
      unit.statuses[k]--;
      if (unit.statuses[k] <= 0) delete unit.statuses[k];
    }
  }

  checkEnd() {
    const won = this.enemies.every(e => !e.alive);
    const lost = this.allies.every(a => !a.alive);
    if (!won && !lost) return false;
    this.phase = 'ended';

    let stars = 0;
    let rewards = null;
    if (won) {
      stars = 1 + (!this.anyDied ? 1 : 0) + (this.round <= 8 ? 1 : 0);
      const prev = state.stageStars[this.stage.id] || 0;
      const firstClear = prev === 0;
      state.stageStars[this.stage.id] = Math.max(prev, stars);
      state.stats.wins++;
      rewards = {
        gold: this.stage.gold,
        dust: this.stage.dust,
        ankh: firstClear ? (this.stage.ankh || 1) : 0,
      };
      state.gold += rewards.gold;
      state.dust += rewards.dust;
      state.ankh += rewards.ankh;
      saveState();
      sfx.victory();
    }
    this.cb.onFinish({ won, stars, rounds: this.round, anyDied: this.anyDied, rewards, allies: this.allies, stage: this.stage });
    return true;
  }

  dust(x, y, col, n, spd) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, v = (0.3 + Math.random() * 0.8) * spd;
      this.particles.push({ x, y, vx: Math.cos(a)*v, vy: Math.sin(a)*v - 20, life: 0.35 + Math.random()*0.25, maxLife: 0.6, size: 4 + Math.random()*4, col });
    }
  }

  allyPos(i) {
    const n = this.allies.length;
    const xs = [this.W * 0.28, this.W * 0.20, this.W * 0.13];
    const ys = n === 1 ? [this.H * 0.68] : n === 2 ? [this.H * 0.64, this.H * 0.74] : [this.H * 0.61, this.H * 0.70, this.H * 0.78];
    return { x: xs[i] || this.W * 0.2, y: ys[i] || this.H * 0.7 };
  }

  enemyPos(i) {
    const n = this.enemies.length;
    const xs = [this.W * 0.69, this.W * 0.80, this.W * 0.88];
    const ys = n === 1 ? [this.H * 0.68] : n === 2 ? [this.H * 0.65, this.H * 0.75] : [this.H * 0.61, this.H * 0.70, this.H * 0.78];
    return { x: xs[i] || this.W * 0.74, y: ys[i] || this.H * 0.7 };
  }

  handleCanvasClick(ev) {
    if (this.phase !== 'planning') return;
    const r = this.canvas.getBoundingClientRect();
    const mx = ev.clientX - r.left, my = ev.clientY - r.top;
    this.enemies.forEach((e, i) => {
      if (!e.alive) return;
      const p = this.enemyPos(i);
      if (Math.hypot(mx - p.x, my - (p.y - 45)) < 68) {
        this.selectedEnemyIdx = i;
        sfx.cardSelect();
      }
    });
  }

  update(dt) {
    this.time += dt;
    this.shake = Math.max(0, this.shake - dt * 26);
    this.sunFlash = Math.max(0, this.sunFlash - dt * 1.4);
    this.allies.forEach(a => { a.lunge = Math.max(0, a.lunge - dt * 4); a.hitFlash = Math.max(0, a.hitFlash - dt); });
    this.enemies.forEach(e => { e.lunge = Math.max(0, e.lunge - dt * 4); e.hitFlash = Math.max(0, e.hitFlash - dt); });
    for (let i = this.effects.length - 1; i >= 0; i--) { this.effects[i].life -= dt; if (this.effects[i].life <= 0) this.effects.splice(i, 1); }
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i]; p.x += p.vx*dt; p.y += p.vy*dt; p.vy += 80*dt; p.life -= dt;
      if (p.life <= 0) this.particles.splice(i, 1);
    }
    for (let i = this.floats.length - 1; i >= 0; i--) { this.floats[i].y -= 28*dt; this.floats[i].life -= dt; if (this.floats[i].life <= 0) this.floats.splice(i, 1); }
  }

  render() {
    const ctx = this.ctx;
    ctx.save();
    if (this.shake > 0.2) ctx.translate((Math.random()-0.5)*this.shake, (Math.random()-0.5)*this.shake);

    const bg = this.IMG.bg_giza;
    if (bg && bg.complete && bg.naturalWidth) {
      const sc = Math.max(this.W / bg.naturalWidth, this.H / bg.naturalHeight);
      const dw = bg.naturalWidth * sc, dh = bg.naturalHeight * sc;
      ctx.drawImage(bg, (this.W - dw) * 0.4, (this.H - dh) * 0.45, dw, dh);
    } else { ctx.fillStyle = '#dec089'; ctx.fillRect(0, 0, this.W, this.H); }

    // Draw Allies
    this.allies.forEach((a, i) => {
      if (!a.alive) return;
      const p = this.allyPos(i), im = this.IMG[a.d.art];
      const bob = Math.sin(this.time * 3.2 + i * 1.4) * 2.5;
      const dx = p.x + a.lunge * 48;
      const h = a.id === 'ra' ? 156 : 138;
      const w = im && im.naturalHeight ? h * (im.naturalWidth / im.naturalHeight) : h * 0.8;

      ctx.fillStyle = 'rgba(36,24,17,0.34)';
      ctx.beginPath(); ctx.ellipse(dx, p.y + 4, 38, 9, 0, 0, Math.PI*2); ctx.fill();
      if (a.shield > 0) {
        ctx.strokeStyle = 'rgba(201,146,40,0.8)'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.ellipse(dx, p.y - h*0.44, 46, h*0.5, 0, 0, Math.PI*2); ctx.stroke();
      }
      if (im && im.complete) {
        ctx.save();
        if (a.hitFlash > 0) ctx.filter = 'brightness(1.7)';
        ctx.drawImage(im, dx - w/2, p.y - h + 8 + bob, w, h);
        ctx.restore();
      }
      this.drawUnitBars(dx, p.y + 14, a.hp, a.maxHp, a.shield, a.moxie, 5, a.d.element, a.statuses, true);
    });

    // Draw Enemies
    this.enemies.forEach((e, i) => {
      if (!e.alive) return;
      const p = this.enemyPos(i), im = this.IMG[e.art];
      const bob = Math.sin(this.time * 3.5 + i * 1.8) * 2.5;
      const dx = p.x - e.lunge * 48;
      const h = e.isBoss ? 196 : 118;
      const w = im && im.naturalHeight ? h * (im.naturalWidth / im.naturalHeight) : h;

      // Target reticle
      if (i === this.selectedEnemyIdx && this.phase === 'planning') {
        ctx.strokeStyle = '#c48417'; ctx.lineWidth = 2.5;
        ctx.beginPath(); ctx.ellipse(dx, p.y + 5, e.isBoss ? 68 : 44, e.isBoss ? 16 : 11, 0, 0, Math.PI*2); ctx.stroke();
      }
      ctx.fillStyle = 'rgba(36,24,17,0.36)';
      ctx.beginPath(); ctx.ellipse(dx, p.y + 5, e.isBoss ? 60 : 36, e.isBoss ? 13 : 8, 0, 0, Math.PI*2); ctx.fill();

      if (im && im.complete) {
        ctx.save();
        if (e.hitFlash > 0) ctx.filter = 'brightness(1.8)';
        ctx.drawImage(im, dx - w/2, p.y - h + 10 + bob, w, h);
        ctx.restore();
      }

      // Next Turn Intent Pill above enemy head
      ctx.save();
      ctx.font = '800 11px -apple-system, sans-serif';
      const txt = e.intent.label;
      const tw = ctx.measureText(txt).width + 16;
      const iy = p.y - h - 14;
      ctx.fillStyle = e.intent.isUlt ? 'rgba(181,52,38,0.92)' : 'rgba(36,24,17,0.85)';
      ctx.strokeStyle = '#e5b84b'; ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.roundRect(dx - tw/2, iy - 12, tw, 22, 6); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#f7eed9'; ctx.textAlign = 'center'; ctx.fillText(txt, dx, iy + 3);
      ctx.restore();

      this.drawUnitBars(dx, p.y + 16, e.hp, e.maxHp, e.shield, e.moxie, e.maxMoxie, e.el, e.statuses, false);
    });

    // Sunbeams & Ripples
    this.effects.forEach(ef => {
      const a = Math.max(0, ef.life / ef.maxLife);
      ctx.save();
      if (ef.kind === 'sunbeam') {
        const g = ctx.createLinearGradient(ef.x, 0, ef.x, ef.y + 12);
        g.addColorStop(0, `rgba(255,244,205,${a * 0.65})`);
        g.addColorStop(1, `rgba(235,192,89,${a * 0.08})`);
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.moveTo(ef.x - ef.w*0.35, 0); ctx.lineTo(ef.x + ef.w*0.35, 0);
        ctx.lineTo(ef.x + ef.w, ef.y + 12); ctx.lineTo(ef.x - ef.w, ef.y + 12);
        ctx.closePath(); ctx.fill();
      } else if (ef.kind === 'wave') {
        ctx.globalAlpha = a * 0.72;
        ctx.strokeStyle = ef.col; ctx.lineWidth = 3.5;
        ctx.beginPath(); ctx.ellipse(ef.x, ef.y, ef.r*(1 - a*0.6), ef.r*0.38*(1 - a*0.6), 0, 0, Math.PI*2); ctx.stroke();
      }
      ctx.restore();
    });

    this.particles.forEach(p => {
      ctx.save(); ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.fillStyle = p.col; ctx.beginPath(); ctx.arc(p.x, p.y, p.size*0.6, 0, Math.PI*2); ctx.fill(); ctx.restore();
    });
    this.floats.forEach(f => {
      ctx.save(); ctx.globalAlpha = Math.min(1, f.life * 2);
      ctx.font = `900 ${f.size}px -apple-system, sans-serif`; ctx.textAlign = 'center';
      ctx.strokeStyle = '#f7eed9'; ctx.lineWidth = 3.5; ctx.strokeText(f.text, f.x, f.y);
      ctx.fillStyle = f.col; ctx.fillText(f.text, f.x, f.y); ctx.restore();
    });
    if (this.sunFlash > 0.01) { ctx.fillStyle = `rgba(255,244,205,${this.sunFlash})`; ctx.fillRect(0, 0, this.W, this.H); }
    ctx.restore();
  }

  drawUnitBars(x, y, hp, maxHp, shield, moxie, maxMoxie, el, statuses, isAlly) {
    const ctx = this.ctx, bw = 72;
    // Element badge
    const eInfo = ELEMENTS[el] || ELEMENTS.sun;
    ctx.fillStyle = eInfo.color;
    ctx.beginPath(); ctx.arc(x - bw/2 - 10, y + 3, 8, 0, Math.PI*2); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.font = 'bold 10px sans-serif'; ctx.textAlign = 'center';
    ctx.fillText(eInfo.icon, x - bw/2 - 10, y + 7);

    // HP Bar
    ctx.fillStyle = 'rgba(36,24,17,0.82)'; ctx.fillRect(x - bw/2, y, bw, 7);
    ctx.fillStyle = isAlly ? '#3da37d' : '#b53426';
    ctx.fillRect(x - bw/2, y, bw * Math.max(0, hp / maxHp), 7);
    if (shield > 0) {
      ctx.fillStyle = '#f0c965';
      ctx.fillRect(x - bw/2, y, bw * Math.min(1, shield / maxHp), 3);
    }

    // Moxie Pips (5 for allies, maxMoxie for enemies)
    const pipW = (bw - (maxMoxie - 1) * 2) / maxMoxie;
    for (let i = 0; i < maxMoxie; i++) {
      ctx.fillStyle = i < moxie ? '#f0c965' : 'rgba(36,24,17,0.45)';
      ctx.fillRect(x - bw/2 + i * (pipW + 2), y + 9, pipW, 4);
    }

    // Status icons
    const icons = { burn: '🔥', armor_break: '🛡✕', weaken: '↓ATK', stun: '💫' };
    const activeSt = Object.keys(statuses).map(k => icons[k] || '').filter(Boolean).join(' ');
    if (activeSt) {
      ctx.font = 'bold 10px sans-serif'; ctx.fillStyle = '#241811';
      ctx.fillText(activeSt, x, y + 25);
    }
  }
}
