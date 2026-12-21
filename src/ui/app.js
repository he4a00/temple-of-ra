import {
  RARITY, ELEMENTS, DEITIES, DEITY_MAP, WEAPONS, WEAPON_MAP,
  SCROLLS, SCROLL_MAP, STAGES, STAGE_MAP, BANNERS, SHOP_ITEMS, QUESTS, OBELISK_MILESTONES, STAR_REQ
} from '../data/gameData.js';
import { STORY_ACTS, STORY_ACT_LIST, LORE_CODEX, LORE_MAP, STORY_GUESTS } from '../data/storyData.js';
import { REDEEM_CODES, normalizeCode } from '../data/redeemCodes.js';
import { INSIGHT_TIERS, PYRAMID_TIERS, GEAR_LEVEL, DEITY_LEVEL, COMBAT_BALANCE, TRIAL_FLOORS, GACHA_BALANCE } from '../data/balance.js';
import { CANOPIC_SETS, CANOPIC_SLOTS, CANOPIC_SET_MAP, STAT_META, fmtStatVal, calcCanopicStats, calcCanopicNextMainVal, calcCanopicEnhanceCost, calcCanopicEnhanceMultiCost, calcCanopicSalvageValue, canopicPieceArtKey } from '../data/canopics.js';
import {
  state, loadState, saveState, resetState, SAVE_KEY,
  getTributePending, claimTribute, calcDeityStats,
  calcSekhem, calcSquadSekhem, calcStageRecSekhem,
  grantDeityCopy, grantWeaponCopy, moveSquadSlot,
  getActiveResonances, ascendInsight, feedPyramidDupe, levelUpGear, levelUpGearMulti, previewGearEquip,
  forgeCanopic, equipCanopic, unequipCanopic, enhanceCanopic,
  toggleLockCanopic, salvageCanopic, salvageCanopicsBulk, previewCanopicEquip, autoEquipCanopics,
  unlockLoreTerms, exportSaveJson, importSaveJson
} from '../core/state.js';
import { sfx } from '../audio/sound.js';
import { getBanner, canPull, performSummon, canClaimBeginnerSelector, claimBeginnerSelector } from '../gacha/gacha.js';
import { getNetjerRevealFx, startNetjerRevealCanvas } from '../gacha/reveals.js';
import { SummonWarpCutscene } from '../gacha/cutscene.js';
import { CardBattleEngine, ELEMENTAL_REACTIONS, STATUS_META, getPendingReaction } from '../battle/engine.js';
import { elementIcon, roleIcon, skillEmblemSvg, uiIcon, obeliskMilestoneIcon, sekhemIcon, insightGemIcon, canopicSlotIcon, statIcon, lockIcon, starIcon, salvageIcon, checkIcon, rarityStarsHtml } from './icons.js';

import { completeLabyrinthCombat } from '../core/labyrinth.js';
import { PATRON_PATHS } from '../data/labyrinthData.js';
import { completeCryptBattleAsync, focusCryptForSet } from '../core/crypt.js';
export function bootApp(ASSETS) {
  window.__raBridge = {
    openScreen: (name) => openScreen(name),
    showToast: (msg) => showToast(msg),
    updateCurrencies: () => updateCurrencies(),
    openSettings: () => openSettings(),
    openSquadPicker: (slotIdx) => openSquadPicker(slotIdx),
    goBanner: (bannerId) => { state.selectedBanner = bannerId; openScreen('summon'); },
    startCampaignBattle: (stageId, mode) => {
      playStoryIfUnseen(stageId, () => {
        openScreen('battle');
        engine.start(stageId, { mode });
      });
    },
    startTrialBattle: (floor, constellation = 'sah') => {
      openScreen('battle');
      engine.start('trial', { mode: 'trial', floor: floor || 1, constellation });
    },
    startCryptBattle: (cryptId, tier = 1) => {
      openScreen('battle');
      engine.start('crypt', { mode: 'crypt', cryptId, tier });
    },
    openCryptForSet: (setId) => {
      focusCryptForSet(setId);
      openScreen('trials');
    },
    startLabyrinthBattle: (node) => {
      const run = state.labyrinth?.activeRun;
      if (!run || !node) return;
      openScreen('battle');
      engine.start('labyrinth', { mode: 'labyrinth', labyrinthNode: node, labyrinthRun: run });
    },
    castLabyrinthResonance: () => engine.castResonance(),
    replayStoryAct: (actId) => playStoryAct(actId, { force: true }),
    runSummon: (count, opts = {}) => triggerSummon(count, opts),
    retreatBattle: () => {
      engine.autoMode = false;
      clearTimeout(engine._autoTimer);
      openScreen(engine.mode === 'trial' || engine.mode === 'crypt' ? 'trials' : engine.mode === 'labyrinth' ? 'labyrinth' : 'map');
    },
    openBannerDetails: () => {
      // Handled by React SummonScreen TempleModal
    },
    openBeginnerSelector: () => {
      const grid = document.getElementById('selectorGrid');
      grid.innerHTML = DEITIES.map(d => `
        <button class="sel-card" data-did="${d.id}">
          <img src="${ASSETS['card_' + d.id]}" alt="" />
          <strong style="font-family:var(--font-display);font-size:16px">${d.name.split(',')[0]}</strong>
          <span style="font-size:10px;color:${rarityColor(d.rarity)}">${RARITY[d.rarity].label}</span>
        </button>
      `).join('');
      grid.querySelectorAll('.sel-card').forEach(btn => btn.onclick = () => {
        const got = claimBeginnerSelector(btn.dataset.did);
        if (!got) return;
        document.getElementById('selectorOverlay').classList.remove('show');
        sfx.reveal('mythic');
        updateCurrencies();
        renderSummonHall();
      });
      document.getElementById('selectorOverlay').classList.add('show');
    },
    playShopReveal: (item) => { pendingPulls = [item]; startOneByOneReveal(); },
  };

  loadState();
  sfx.setOn(state.audioOn);
  sfx.setMusicVolume(state.musicVol);
  sfx.setSfxVolume(state.sfxVol);

  const IMG = {};

  // Clean enclosed & edge flat-white background polygon on deity_medjay sprite
  function cleanMedjaySprite(im) {
    try {
      const w = im.naturalWidth, h = im.naturalHeight;
      if (!w || !h) return;
      const c = document.createElement('canvas');
      c.width = w; c.height = h;
      const cx = c.getContext('2d');
      cx.drawImage(im, 0, 0);
      const imgData = cx.getImageData(0, 0, w, h);
      const d = imgData.data;
      const visited = new Uint8Array(w * h);

      const isPureWhite = (i) => {
        const p = i * 4;
        return d[p + 3] > 20 && d[p] >= 244 && d[p + 1] >= 244 && d[p + 2] >= 244;
      };

      for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
          const start = y * w + x;
          if (visited[start] || !isPureWhite(start)) continue;
          const comp = [];
          const stack = [start];
          let touchesBorder = false;
          let sumX = 0, sumY = 0;
          while (stack.length) {
            const i = stack.pop();
            if (visited[i]) continue;
            visited[i] = 1;
            if (!isPureWhite(i)) continue;
            comp.push(i);
            const px = i % w, py = (i / w) | 0;
            sumX += px; sumY += py;
            if (px === 0 || px === w - 1 || py === 0 || py === h - 1) touchesBorder = true;
            if (px > 0 && !visited[i - 1]) stack.push(i - 1);
            if (px < w - 1 && !visited[i + 1]) stack.push(i + 1);
            if (py > 0 && !visited[i - w]) stack.push(i - w);
            if (py < h - 1 && !visited[i + w]) stack.push(i + w);
          }
          const avgX = sumX / Math.max(1, comp.length);
          const avgY = sumY / Math.max(1, comp.length);
          // Strip exterior white OR large enclosed flat-white background gap on right/lower side
          if (touchesBorder || (comp.length >= 160 && avgX > w * 0.50 && avgY > h * 0.36)) {
            for (const i of comp) d[i * 4 + 3] = 0;
          }
        }
      }
      cx.putImageData(imgData, 0, 0);
      const cleaned = new Image();
      cleaned.src = c.toDataURL('image/png');
      IMG.deity_medjay = cleaned;
    } catch {}
  }

  for (const [k, uri] of Object.entries(ASSETS)) {
    const im = new Image();
    im.src = uri;
    IMG[k] = im;
  }

  const HD_DEITY_SPLASHES = {
    ra: ASSETS.splash_ra,
    anubis: ASSETS.splash_anubis,
    medjay: ASSETS.splash_medjay,
    lotus: ASSETS.splash_lotus,
    bastet: ASSETS.splash_bastet,
    horus: ASSETS.splash_horus,
    scribe: ASSETS.splash_scribe,
    archer: ASSETS.splash_archer,
    sobek: ASSETS.splash_sobek,
    neith: ASSETS.splash_neith,
    isis: ASSETS.splash_isis,
  };

  // Ambient Gold-Dust Particles
  const ambCanvas = document.getElementById('ambientCanvas');
  const actx = ambCanvas.getContext('2d');
  let aW = window.innerWidth, aH = window.innerHeight;
  function resizeAmb() { aW = window.innerWidth; aH = window.innerHeight; ambCanvas.width = aW; ambCanvas.height = aH; }
  window.addEventListener('resize', resizeAmb);
  resizeAmb();
  const embers = Array.from({ length: 34 }, () => ({
    x: Math.random() * aW, y: Math.random() * aH,
    r: 0.9 + Math.random() * 1.8, vy: -8 - Math.random() * 16, vx: (Math.random() - 0.5) * 9,
    a: 0.16 + Math.random() * 0.38, col: Math.random() < 0.8 ? '#e5be6d' : '#f5ead3'
  }));
  function renderAmbient(dt) {
    actx.clearRect(0, 0, aW, aH);
    if (currentScreen === 'battle') return;
    embers.forEach(e => {
      e.x += e.vx * dt; e.y += e.vy * dt;
      if (e.y < -10) { e.y = aH + 10; e.x = Math.random() * aW; }
      if (e.x < -10) e.x = aW + 10;
      if (e.x > aW + 10) e.x = -10;
      actx.globalAlpha = e.a; actx.fillStyle = e.col;
      actx.beginPath(); actx.arc(e.x, e.y, e.r, 0, Math.PI * 2); actx.fill();
    });
    actx.globalAlpha = 1;
  }

  let currentScreen = 'title';
  let rosterSubTab = 'overview';
  let selectedWeaponPreview = WEAPONS[3].id;
  let selectedScrollPreview = SCROLLS[3].id;
  let pendingPulls = [], revealIdx = 0, lastPullN = 1;
  let quoteIdx = 0;
  let activeStory = null, storyIdx = 0, storyCallback = null;

  document.addEventListener('pointerover', (e) => {
    if (e.target.closest('button, .deity-row, .stage-card, .trial-card, .relic-tab')) sfx.uiHover();
  });
  document.addEventListener('pointerdown', (e) => {
    if (e.target.closest('button')) { sfx.unlock(); sfx.uiClick(); }
  });

  // Summon Cutscene
  const cutscene = new SummonWarpCutscene(
    document.getElementById('cutsceneOverlay'),
    document.getElementById('cutsceneCanvas'),
    document.getElementById('btnSkipCutscene'),
    document.getElementById('cutsceneHint'),
    document.getElementById('cutsceneVideo')
  );

  // Battle Engine
  const battleCanvas = document.getElementById('battleCanvas');
  const engine = new CardBattleEngine(battleCanvas, IMG, {
    onUpdateUI: () => renderBattleUI(),
    onCutin: (deity) => showCutin(deity),
    onResonanceCutin: (path, tier) => showResonanceCutin(path, tier),
    onHoverUnit: (info) => showUnitHoverTooltip(info),
    onBossWave: (boss) => showBossBanner(boss),
    onCastBanner: (info) => showCastBanner(info),
    onToast: (msg) => showBattleToast(msg),
    onFinish: (summary) => showBattleReport(summary),
  });
  new ResizeObserver(() => engine.resize()).observe(battleCanvas.parentElement);
  battleCanvas.addEventListener('pointerdown', (e) => { if (e.button === 0) engine.handleCanvasClick(e); });
  battleCanvas.addEventListener('pointermove', (e) => engine.handleCanvasHover(e));
  battleCanvas.addEventListener('pointerleave', () => { engine.hoveredEnemyIdx = -1; battleCanvas.style.cursor = 'default'; showUnitHoverTooltip(null); });
  battleCanvas.addEventListener('contextmenu', (e) => { e.preventDefault(); openUnitInspector(); });

  function updateAudioBtn() {
    const btn = document.getElementById('btnAudio');
    if (btn) btn.textContent = state.audioOn ? '♪ ON' : '♪ OFF';
  }
  updateAudioBtn();

  function updateSpeedBtn() {
    const btn = document.getElementById('btnSpeed');
    if (!btn) return;
    btn.textContent = `${engine.speed}× Speed`;
    btn.classList.toggle('fast', engine.speed > 1);
  }
  updateSpeedBtn();

  function rarityColor(r) {
    return r === 'mythic' ? '#e27866' : r === 'legendary' ? '#edd08c' : r === 'epic' ? '#b997df' : '#52bab4';
  }

  function showBattleToast(msg) {
    const el = document.getElementById('battleToast');
    el.textContent = msg; el.classList.add('show');
    clearTimeout(el._t); el._t = setTimeout(() => el.classList.remove('show'), 2000);
  }

  function showCastBanner(info) {
    const el = document.getElementById('battleCastBanner');
    if (!el || !info) return;
    const eInfo = ELEMENTS[info.element] || ELEMENTS.sun;
    const rankTxt = info.isSurge ? '3× CHAIN' : info.isUlt ? 'ULTIMATE' : info.star > 0 ? '★'.repeat(info.star) : '';
    el.style.setProperty('--cast-accent', info.isEnemy ? '#e06653' : eInfo.color);
    el.className = `battle-cast-banner${info.isEnemy ? ' is-enemy' : ''}${info.isSurge ? ' is-surge' : ''}${info.isUlt ? ' is-ult' : ''}`;
    el.innerHTML = `
      <span class="bcb-el">${elementIcon(info.element, 14)}</span>
      <div class="bcb-text">
        <div class="bcb-actor">${info.actorName}${rankTxt ? ` <span class="bcb-rank">${rankTxt}</span>` : ''}</div>
        <div class="bcb-skill">${info.skillName}</div>
      </div>
    `;
    void el.offsetWidth;
    el.classList.add('show');
    clearTimeout(el._t);
    el._t = setTimeout(() => el.classList.remove('show'), Math.max(380, Math.round(850 / engine.speed)));
  }

  let lastDealRendered = -1;

  function skillArtFor(cardId, deityId) {
    return ASSETS['skill_' + cardId] || ASSETS['card_' + deityId];
  }

  function showBossBanner(boss) {
    const el = document.getElementById('bossBanner');
    document.getElementById('bossBannerName').textContent = boss.name.toUpperCase();
    el.classList.remove('show');
    void el.offsetWidth;
    el.classList.add('show');
    clearTimeout(el._t);
    el._t = setTimeout(() => el.classList.remove('show'), 1150);
  }

  let inspectTab = 'units';
  function showUnitHoverTooltip(info) {
    const tip = document.getElementById('unitHoverTooltip');
    if (!tip) return;
    if (!info || !info.unit || engine.phase !== 'planning') {
      tip.style.display = 'none';
      return;
    }
    const u = info.unit;
    const isEnemy = info.kind === 'enemy';
    const elKey = isEnemy ? u.el : u.d.element;
    const el = ELEMENTS[elKey] || ELEMENTS.sun;
    const name = isEnemy ? u.name : u.d.name;
    const hpPct = Math.max(0, Math.min(100, Math.round((u.hp / Math.max(1, u.maxHp)) * 100)));
    const statusEntries = Object.entries(u.statuses || {}).filter(([, v]) => v > 0);
    const statusHtml = statusEntries.length
      ? statusEntries.map(([k, v]) => {
          const m = STATUS_META[k] || { label: k.replace('_', ' '), col: '#f2c45a', desc: '' };
          return `<div class="uht-st-row"><span class="uht-st-name" style="color:${m.col}">${m.label.toUpperCase()} ${v}T</span><small>${m.desc}</small></div>`;
        }).join('')
      : '<div class="uht-clear">No active statuses</div>';

    let intentHtml = '';
    if (isEnemy && u.intent) {
      const warn = u.chargingUlt
        ? `<div class="uht-interrupt">CHARGING ULT — Break or Stun to INTERRUPT & inflict Vulnerable +35%!</div>`
        : '';
      intentHtml = `<div class="uht-intent ${u.intent.isUlt ? 'is-ult' : ''}"><span>Next Intent:</span> <strong>${u.intent.label || 'Idle'}</strong></div>${warn}`;
    }

    tip.innerHTML = `
      <div class="uht-head">
        <strong>${name}</strong>
        <span style="color:${el.color}">${elementIcon(elKey, 12)} ${el.label}</span>
      </div>
      <div class="uht-stats">
        <span>HP ${Math.ceil(u.hp).toLocaleString()} / ${u.maxHp.toLocaleString()} (${hpPct}%)</span>
        ${u.shield > 0 ? `<span class="uht-shd">+${u.shield.toLocaleString()} SHD</span>` : ''}
      </div>
      ${isEnemy
        ? `<div class="uht-sub">Break Gauge: <b>${u.broken ? 'BROKEN (+35% DMG)' : `${u.breakVal ?? 0} / ${u.breakMax ?? 3}`}</b></div>`
        : `<div class="uht-sub">Moxie: <b>${u.moxie ?? 0} / 5</b> • ATK: <b>${u.atk.toLocaleString()}</b></div>`}
      ${intentHtml}
      <div class="uht-statuses">${statusHtml}</div>
    `;
    tip.style.display = 'block';
    const stageRect = tip.parentElement?.getBoundingClientRect();
    if (stageRect) {
      const tx = Math.min(stageRect.width - 282, Math.max(12, info.x - stageRect.left + 16));
      const ty = Math.min(stageRect.height - 210, Math.max(54, info.y - stageRect.top - 18));
      tip.style.left = `${tx}px`;
      tip.style.top = `${ty}px`;
    }
  }

  function openUnitInspector() {
    if (currentScreen !== 'battle') return;
    const body = document.getElementById('inspectBody');
    const renderStatusPills = (st = {}) => {
      const entries = Object.entries(st).filter(([, v]) => v > 0);
      if (!entries.length) return '<span class="ti-clear-lbl">Clear</span>';
      return entries.map(([k, v]) => {
        const cls = `st-${k}`;
        const meta = STATUS_META[k];
        const label = (meta?.label || k.replace('_', ' ')).toUpperCase();
        return `<span class="ti-st-pill ${cls}" title="${meta?.desc || ''}">${label} <b>${v}T</b></span>`;
      }).join('');
    };

    const allyHtml = engine.allies.filter(a => a.alive).map(a => {
      const el = ELEMENTS[a.d.element] || ELEMENTS.sun;
      const hpPct = Math.max(0, Math.min(100, Math.round((a.hp / Math.max(1, a.maxHp)) * 100)));
      const shPct = Math.max(0, Math.min(100, Math.round(((a.shield || 0) / Math.max(1, a.maxHp)) * 100)));
      const moxiePips = Array.from({ length: 5 }, (_, i) =>
        `<i class="ti-mx-pip ${i < (a.moxie || 0) ? 'lit' : ''}"></i>`
      ).join('');
      const passiveHtml = a.d.passive
        ? `<div class="ti-passive"><strong>${a.d.passive.name}:</strong> ${a.d.passive.desc}</div>`
        : '';
      return `
        <div class="ti-card">
          <div class="ti-head">
            <img src="${ASSETS['card_' + a.d.id]}" class="ti-thumb" alt="" />
            <div class="ti-title-wrap">
              <div class="ti-name">${a.d.name}</div>
              <div class="ti-meta">
                <span style="color:${el.color}">${elementIcon(a.d.element, 12)} ${el.label}</span>
                <span>•</span>
                <span>${roleIcon(a.d.role, 11)} ${a.d.role}</span>
              </div>
            </div>
            <div class="ti-moxie" title="Moxie ${a.moxie || 0}/5">
              <small>MOXIE</small>
              <div class="ti-mx-row">${moxiePips}</div>
            </div>
          </div>
          <div class="ti-bars">
            <div class="ti-bar-lbl">
              <span>HP ${Math.ceil(a.hp).toLocaleString()} / ${a.maxHp.toLocaleString()}${a.shield ? ` <em>+${a.shield.toLocaleString()} SHD</em>` : ''}</span>
              <span>${hpPct}%</span>
            </div>
            <div class="ti-bar-track">
              <div class="ti-bar-fill hp" style="width:${hpPct}%"></div>
              ${shPct > 0 ? `<div class="ti-bar-fill shd" style="width:${shPct}%"></div>` : ''}
            </div>
          </div>
          <div class="ti-chips">
            <span class="ti-chip">ATK <b>${a.atk.toLocaleString()}</b></span>
            <span class="ti-chip">CRIT <b>${Math.round((a.crit || 0) * 100)}%</b></span>
          </div>
          ${passiveHtml}
          <div class="ti-statuses">${renderStatusPills(a.statuses)}</div>
        </div>
      `;
    }).join('');

    const enemyHtml = engine.enemies.filter(e => e.alive).map(e => {
      const el = ELEMENTS[e.el] || ELEMENTS.sun;
      const weakKey = Object.keys(ELEMENTS).find(k => ELEMENTS[k].beats === e.el);
      const weakTo = weakKey ? ELEMENTS[weakKey] : null;
      const hpPct = Math.max(0, Math.min(100, Math.round((e.hp / Math.max(1, e.maxHp)) * 100)));
      const bMax = Math.max(1, e.breakMax || 3);
      const bVal = e.broken ? 0 : (e.breakVal ?? bMax);
      const bPct = Math.max(0, Math.min(100, Math.round((bVal / bMax) * 100)));
      const p2Note = e.isBoss ? (e.type === 'colossus' ? 'Phase II (50% HP): Raises 28% Max HP Shield' : 'Phase II (50% HP): +15% ATK & AoE Burn') : '';
      return `
        <div class="ti-card ${e.isBoss ? 'is-boss' : ''}">
          <div class="ti-head">
            <div class="ti-crest ${e.isBoss ? 'is-boss' : ''}" style="color:${el.color}">${elementIcon(e.el, 22)}</div>
            <div class="ti-title-wrap">
              <div class="ti-name">${e.name}${e.isBoss ? ' <span class="ti-boss-tag">BOSS</span>' : ''}</div>
              <div class="ti-meta">
                <span style="color:${el.color}">${el.label}</span>
                ${weakTo ? `<span>• Weak to</span><span class="ti-weak-pill" style="color:${weakTo.color}">${elementIcon(weakKey, 11)} ${weakTo.label}</span>` : ''}
              </div>
            </div>
            <span class="ti-chip">ATK <b>${e.atk.toLocaleString()}</b></span>
          </div>
          <div class="ti-bars">
            <div class="ti-bar-lbl">
              <span>HP ${Math.ceil(e.hp).toLocaleString()} / ${e.maxHp.toLocaleString()}${e.shield ? ` <em>+${e.shield.toLocaleString()} SHD</em>` : ''}</span>
              <span>${hpPct}%</span>
            </div>
            <div class="ti-bar-track"><div class="ti-bar-fill enemy-hp" style="width:${hpPct}%"></div></div>
            <div class="ti-bar-lbl" style="margin-top:4px">
              <span>${e.broken ? '<em class="ti-brk-lbl">BROKEN</em>' : `BREAK ${e.breakVal ?? 0} / ${bMax}`}</span>
              <span>${e.broken ? '+35% DMG' : `${bPct}%`}</span>
            </div>
            <div class="ti-bar-track sm"><div class="ti-bar-fill brk ${e.broken ? 'is-broken' : ''}" style="width:${bPct}%"></div></div>
          </div>
          ${p2Note ? `<div class="ti-boss-note">${p2Note}</div>` : ''}
          <div class="ti-statuses">${renderStatusPills(e.statuses)}</div>
        </div>
      `;
    }).join('');

    const reactHtml = `
      <div class="react-cheat-grid">
        ${ELEMENTAL_REACTIONS.map(r => {
          const el = ELEMENTS[r.triggerEl] || ELEMENTS.sun;
          return `
            <div class="react-cheat-card" style="--react-col:${r.col}">
              <div class="rc-top">
                <span class="rc-name" style="color:${r.col2}">✦ ${r.name}</span>
                <span class="rc-mult">+${Math.round(r.pct * 100)}%</span>
              </div>
              <div class="rc-formula">
                <span class="rc-pill" style="color:${el.color}">${elementIcon(r.triggerEl, 12)} ${el.label}</span>
                <span class="rc-plus">+</span>
                <span class="rc-pill is-req">${r.reqLabel}</span>
              </div>
              <p class="rc-desc">${r.desc}</p>
            </div>
          `;
        }).join('')}
      </div>
      <div class="react-boss-tip">
        <strong>Tactical Boss Interrupt:</strong> When a Boss displays <em>CHARGING ULT</em>, break its Toughness Bar or Stun it to cancel the Ultimate and inflict <strong>Vulnerable (+35% DMG for 2T)</strong>.
      </div>
    `;

    body.innerHTML = `
      <div class="inspect-tabs">
        <button type="button" class="inspect-tab ${inspectTab === 'units' ? 'active' : ''}" data-itab="units">Battlefield Units</button>
        <button type="button" class="inspect-tab ${inspectTab === 'reactions' ? 'active' : ''}" data-itab="reactions">Elemental Reactions</button>
      </div>
      ${inspectTab === 'reactions' ? reactHtml : `
      <div class="ti-grid">
        <div class="ti-col">
          <div class="ti-col-head"><span>ALLIED NETJER</span><em>${engine.allies.filter(a => a.alive).length}</em></div>
          ${allyHtml || '<p class="ti-empty">No living allies.</p>'}
        </div>
        <div class="ti-col">
          <div class="ti-col-head enemy"><span>HOSTILE FORCES</span><em>${engine.enemies.filter(e => e.alive).length}</em></div>
          ${enemyHtml || '<p class="ti-empty">No living enemies.</p>'}
        </div>
      </div>`}
    `;
    body.querySelectorAll('.inspect-tab').forEach(btn => {
      btn.onclick = () => { inspectTab = btn.dataset.itab; openUnitInspector(); };
    });
    document.getElementById('inspectOverlay').classList.add('show');
  }

  document.getElementById('btnInspectUnits').addEventListener('click', openUnitInspector);
  document.getElementById('btnCloseInspect').addEventListener('click', () => document.getElementById('inspectOverlay').classList.remove('show'));
  document.getElementById('btnClearQueue').addEventListener('click', () => engine.clearQueue());

  function showResonanceCutin(path, tier = 3) {
    const ov = document.getElementById('ultCutInOverlay');
    if (!ov || !path) return;
    const art = ASSETS[`bless_${path.id}_3`] || ASSETS[`lab_path_${path.id}`] || '';
    const tierLbl = tier >= 9 ? 'III' : tier >= 6 ? 'II' : 'I';
    document.getElementById('ultCutInArt').style.backgroundImage = `url(${art})`;
    document.getElementById('ultCutInDeity').textContent = `${path.name.toUpperCase()} • RESONANCE TIER ${tierLbl}`;
    document.getElementById('ultCutInName').textContent = (path.resonanceName || 'PATH RESONANCE').toUpperCase();
    document.getElementById('ultCutInQuote').textContent = `"${path.tiers?.[tier] || path.tiers?.[3] || path.desc}"`;
    ov.classList.remove('show');
    void ov.offsetWidth;
    ov.classList.add('show');
    sfx.ultCutIn();
    clearTimeout(ov._t);
    ov._t = setTimeout(() => ov.classList.remove('show'), Math.round(980 / engine.speed));
  }

  function showCutin(deity) {
    const ov = document.getElementById('ultCutInOverlay');
    if (!ov) return;
    document.getElementById('ultCutInArt').style.backgroundImage = `url(${HD_DEITY_SPLASHES[deity.id] || ASSETS['card_' + deity.id]})`;
    document.getElementById('ultCutInDeity').textContent = `${deity.name.toUpperCase()} • ULTIMATE`;
    document.getElementById('ultCutInName').textContent = deity.ult.name.toUpperCase();
    document.getElementById('ultCutInQuote').textContent = `"${deity.quotes[0]}"`;
    ov.classList.remove('show');
    void ov.offsetWidth;
    ov.classList.add('show');
    sfx.ultCutIn();
    clearTimeout(ov._t);
    ov._t = setTimeout(() => ov.classList.remove('show'), Math.round(900 / engine.speed));
  }

  function showToast(msg) {
    const host = document.getElementById('toastHost');
    if (!host) return;
    const t = document.createElement('div');
    t.className = 'obsidian-toast';
    t.textContent = msg;
    host.appendChild(t);
    sfx.toastChime();
    requestAnimationFrame(() => t.classList.add('show'));
    setTimeout(() => {
      t.classList.remove('show');
      setTimeout(() => t.remove(), 260);
    }, 2400);
  }

  const prevCur = { gold: null, amber: null, ankh: null, dust: null, scarab: null };
  function animateCounter(selector, key, targetVal, fmt) {
    const els = document.querySelectorAll(selector);
    const from = prevCur[key];
    prevCur[key] = targetVal;
    if (from === null || from === targetVal) {
      els.forEach(el => el.textContent = fmt(targetVal));
      return;
    }
    const start = performance.now();
    const dur = 360;
    const step = (now) => {
      const t = Math.min(1, (now - start) / dur);
      const eased = 1 - Math.pow(1 - t, 3);
      const val = Math.round(from + (targetVal - from) * eased);
      els.forEach(el => el.textContent = fmt(val));
      if (t < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }

  function updateCurrencies() {
    animateCounter('.js-gold', 'gold', Math.floor(state.gold), v => v.toLocaleString());
    animateCounter('.js-amber', 'amber', Math.floor(state.solarAmber || 0), v => v.toLocaleString());
    animateCounter('.js-ankh', 'ankh', state.ankh, v => String(v));
    animateCounter('.js-dust', 'dust', state.dust, v => v.toLocaleString());
    animateCounter('.js-scarab', 'scarab', state.scarabDust, v => v.toLocaleString());

    const claimable = QUESTS.filter(q => q.check(state) && !state.claimedQuests.includes(q.id)).length;
    const dot = document.getElementById('questDot');
    if (dot) dot.className = 'quest-dot' + (claimable > 0 ? ' show' : '');

    // Subtle burnished-gold notification pips on persistent Quick Nav
    const qnav = document.getElementById('quickNav');
    if (qnav) {
      const can10 = state.ankh >= 10 || canClaimBeginnerSelector();
      const tribPending = getTributePending().gold >= 60;
      qnav.querySelector('.qnav-link[data-goto="quests"]')?.classList.toggle('has-pip', claimable > 0);
      qnav.querySelector('.qnav-link[data-goto="summon"]')?.classList.toggle('has-pip', can10);
      qnav.querySelector('.qnav-link[data-goto="hub"]')?.classList.toggle('has-pip', tribPending);
    }
  }

  function renderSquadStrip(containerId, compact = false, onChanged = () => {}) {
    const wrap = document.getElementById(containerId);
    if (!wrap) return;
    wrap.innerHTML = state.squad.map((id, i) => {
      const d = DEITY_MAP[id], o = state.deities[id];
      if (!d || !o) return '';
      const el = ELEMENTS[d.element];
      const isRes = i === 3;
      return `
        <div class="squad-slot ${isRes ? 'reserve' : ''}">
          <img src="${ASSETS['card_' + id]}" alt="" />
          <div class="squad-slot-info">
            <div class="squad-slot-name">${isRes ? 'RES' : i + 1}. ${d.name.split(',')[0]}</div>
            <div class="squad-slot-sub"><span style="color:${el.color}">${elementIcon(d.element, 12)}</span> Lv.${o.lvl}${o.insight ? ` I${o.insight}` : ''} • ${roleIcon(d.role, 11)} ${d.role}</div>
          </div>
          <div class="squad-move-btns">
            <button class="sq-arrow" data-dir="-1" data-idx="${i}" ${i === 0 ? 'disabled' : ''}>←</button>
            <button class="sq-arrow" data-dir="1" data-idx="${i}" ${i === state.squad.length - 1 ? 'disabled' : ''}>→</button>
          </div>
        </div>
      `;
    }).join('');
    wrap.querySelectorAll('.sq-arrow').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const idx = +btn.dataset.idx, dir = +btn.dataset.dir;
        if (moveSquadSlot(idx, idx + dir)) { sfx.cardSwap(); onChanged(); }
      });
    });
  }

  function openScreen(name) {
    sfx.unlock();
    const prev = currentScreen;
    const useGate = (prev !== name) && (name === 'battle' || prev === 'battle') && prev !== 'title';
    const commit = () => {
      currentScreen = name;
      sfx.setMood(name === 'battle' ? 'battle' : 'hub');
      document.querySelectorAll('.screen').forEach(s => {
        s.classList.toggle('show', s.id === 'screen-' + name);
        s.classList.remove('clean-view');
      });

      const qnav = document.getElementById('quickNav');
      const showNav = ['map', 'trials', 'labyrinth', 'roster', 'summon', 'shop', 'quests'].includes(name);
      qnav.classList.toggle('show', showNav);
      qnav.classList.remove('drawer-open');
      const drawerBtn = document.getElementById('btnToggleNavDrawer');
      if (drawerBtn) drawerBtn.setAttribute('aria-expanded', 'false');
      qnav.querySelectorAll('.qnav-link').forEach(b => b.classList.toggle('active', b.dataset.goto === name));
      const titleMap = { map: 'Campaign', trials: 'Star Trials', labyrinth: 'Labyrinth', roster: 'Netjer', summon: 'Invocation', shop: 'Temple Exchange', quests: 'Sacred Tablets' };
      const curTitleEl = document.getElementById('qnavCurrentTitle');
      if (curTitleEl) curTitleEl.textContent = titleMap[name] || '';

      updateCurrencies();
      if (name === 'hub') renderHub();
      if (name === 'map') renderMap();
      if (name === 'trials') renderTrials();
      if (name === 'summon') renderSummonHall();
      if (name === 'roster') renderRoster();
      if (name === 'shop') renderShop();
      if (name === 'quests') renderQuests();
      if (name === 'battle') { engine.resize(); renderBattleUI(); updateSpeedBtn(); }
    };

    if (useGate) {
      const gw = document.getElementById('gateWipe');
      if (gw) {
        gw.classList.remove('open');
        gw.classList.add('active', 'close');
        sfx.gateWipe();
        setTimeout(() => {
          commit();
          gw.classList.remove('close');
          gw.classList.add('open');
          setTimeout(() => gw.classList.remove('active', 'open'), 240);
        }, 180);
        return;
      }
    }
    commit();
  }

  // Subtle Sanctuary Hub Mouse Parallax (no extra zoom)
  document.addEventListener('pointermove', (e) => {
    if (currentScreen !== 'hub') return;
    const bg = document.getElementById('hubBg');
    if (!bg) return;
    const nx = (e.clientX / window.innerWidth - 0.5) * -8;
    const ny = (e.clientY / window.innerHeight - 0.5) * -5;
    bg.style.transform = `translate3d(${nx.toFixed(1)}px, ${ny.toFixed(1)}px, 0)`;
  });

  /* =========================================================
     STORY MODE PLAYER — DUAL-PORTRAIT VN, CHOICES, LORE & LOG
  ========================================================= */
  let storyQueue = [];
  let storyLog = [];
  let storyAuto = false;
  let storyAutoTimer = null;
  let storyTypeTimer = null;
  let storyFullText = '';
  let storyTyping = false;
  let storyWaitingChoice = false;

  // Build regex for clickable golden Egyptian Lore Terms
  const loreTermsSorted = [...LORE_CODEX].sort((a, b) => b.term.length - a.term.length);
  const escapeRx = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const LORE_RX = new RegExp(`\\b(${loreTermsSorted.map(l => escapeRx(l.term)).join('|')})\\b`, 'gi');
  const LORE_BY_LOWER = Object.fromEntries(LORE_CODEX.map(l => [l.term.toLowerCase(), l]));

  function escapeHtml(s) {
    return String(s).replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
  }

  function highlightLoreHtml(raw) {
    return escapeHtml(raw).replace(LORE_RX, (match) => {
      const entry = LORE_BY_LOWER[match.toLowerCase()];
      if (!entry) return match;
      return `<button type="button" class="lore-link" data-lore="${entry.id}">${match}</button>`;
    });
  }

  function stopStoryTimers() {
    clearInterval(storyTypeTimer);
    storyTypeTimer = null;
    clearTimeout(storyAutoTimer);
    storyAutoTimer = null;
  }

  function openLorePopover(loreId) {
    const entry = LORE_MAP[loreId];
    if (!entry) return;
    unlockLoreTerms([loreId]);
    document.getElementById('loreGlyph').textContent = entry.hieroglyph;
    document.getElementById('loreTerm').textContent = entry.term;
    document.getElementById('loreSub').textContent = entry.subtitle;
    document.getElementById('loreSummary').textContent = entry.summary;
    document.getElementById('lorePopover').style.display = 'flex';
    sfx.cardSelect();
  }

  function closeLorePopover() {
    const lp = document.getElementById('lorePopover');
    if (lp) lp.style.display = 'none';
  }

  function finishStoryAct() {
    stopStoryTimers();
    closeLorePopover();
    const lm = document.getElementById('storyLogModal');
    if (lm) lm.style.display = 'none';
    document.getElementById('storyOverlay').classList.remove('show');

    const act = activeStory;
    const cb = storyCallback;
    activeStory = null;
    storyCallback = null;
    storyQueue = [];

    if (act) {
      if (!state.seenStories.includes(act.id)) state.seenStories.push(act.id);
      const newlyUnlocked = unlockLoreTerms(act.unlocksLore || []);
      let rewardMsg = '';
      if (!state.claimedStoryActs.includes(act.id)) {
        state.claimedStoryActs.push(act.id);
        if (act.rewardGold) state.gold += act.rewardGold;
        if (act.rewardAnkh) state.ankh += act.rewardAnkh;
        const parts = [];
        if (act.rewardGold) parts.push(`+${act.rewardGold} Gold`);
        if (act.rewardAnkh) parts.push(`+${act.rewardAnkh} Ankh`);
        if (newlyUnlocked.length) parts.push(`+${newlyUnlocked.length} Lore`);
        if (parts.length) rewardMsg = `Chronicle Unlocked: ${parts.join(' • ')}`;
      }
      saveState();
      updateCurrencies();
      if (rewardMsg) showToast(rewardMsg);
    }
    if (cb) cb();
  }

  function playStoryAct(actId, opts = {}) {
    const { force = false, onDone = null } = opts;
    const act = STORY_ACTS[actId];
    if (!act || (!force && state.seenStories.includes(act.id))) {
      if (onDone) onDone();
      return;
    }
    stopStoryTimers();
    closeLorePopover();
    document.getElementById('storyLogModal').style.display = 'none';
    activeStory = act;
    storyQueue = [...act.lines];
    storyLog = [];
    storyIdx = 0;
    storyCallback = onDone;
    storyWaitingChoice = false;

    const bgSrc = ASSETS[act.bg] || ASSETS.bg_giza;
    document.getElementById('storyBg').style.backgroundImage = `url(${bgSrc})`;
    document.getElementById('storyHour').textContent = act.hour || 'CHRONICLE';
    document.getElementById('storyTitle').textContent = act.title;
    const autoBtn = document.getElementById('btnStoryAuto');
    if (autoBtn) {
      autoBtn.textContent = storyAuto ? 'Auto: ON' : 'Auto: OFF';
      autoBtn.classList.toggle('active', storyAuto);
    }
    document.getElementById('storyOverlay').classList.add('show');
    renderStoryLine();
  }

  function playStoryIfUnseen(stageId, onDone) {
    playStoryAct(stageId, { force: false, onDone });
  }

  function scheduleStoryAuto() {
    clearTimeout(storyAutoTimer);
    if (!storyAuto || storyTyping || storyWaitingChoice || !activeStory) return;
    storyAutoTimer = setTimeout(() => {
      if (storyAuto && !storyTyping && !storyWaitingChoice && activeStory) {
        storyIdx++;
        renderStoryLine();
      }
    }, 2400);
  }

  let selectedPyramidTier = null;
  let decreeCategory = 'all';
  let arsenalTab = 'weapon';
  let selectedCanopicSlot = 'imsety';
  let canopicSetFilter = 'all';
  let selectedCanopicUid = null;
  let canopicEnhanceMode = false;
  let selectedWeaponId = null;
  let weaponEnhanceMode = false;
  let selectedScrollId = null;
  let scrollEnhanceMode = false;
  let lastRosterViewKey = '';
  let showFullStats = true;

  function setPortraitSlot(slotId, imgId, assetKey, isActive) {
    const slot = document.getElementById(slotId);
    const img = document.getElementById(imgId);
    if (!slot || !img) return;
    if (!assetKey || !ASSETS[assetKey]) {
      slot.classList.add('empty');
      return;
    }
    slot.classList.remove('empty');
    if (img.dataset.key !== assetKey) {
      img.dataset.key = assetKey;
      img.src = ASSETS[assetKey];
    }
    slot.classList.toggle('speaking', isActive);
    slot.classList.toggle('listening', !isActive);
  }

  function findDeityBySpeaker(name) {
    const low = String(name || '').toLowerCase();
    return DEITIES.find(d => low.startsWith(d.name.split(',')[0].toLowerCase()) || low.includes(d.id));
  }

  function renderStoryLine() {
    stopStoryTimers();
    closeLorePopover();
    if (!activeStory || storyIdx >= storyQueue.length) {
      finishStoryAct();
      return;
    }
    const line = storyQueue[storyIdx];
    const side = line.side === 'right' ? 'right' : 'left';
    const leftKey = side === 'left' ? line.portrait : line.other;
    const rightKey = side === 'right' ? line.portrait : line.other;
    setPortraitSlot('storySlotLeft', 'storyCharLeft', leftKey, side === 'left');
    setPortraitSlot('storySlotRight', 'storyCharRight', rightKey, side === 'right');

    const spEl = document.getElementById('storySpeakerEl');
    const spTitle = document.getElementById('storySpeakerTitle');
    const matched = findDeityBySpeaker(line.speaker);
    if (spEl) {
      if (matched) {
        const elInfo = ELEMENTS[matched.element];
        spEl.style.display = 'inline-flex';
        spEl.style.color = elInfo.color;
        spEl.innerHTML = elementIcon(matched.element, 14);
      } else {
        spEl.style.display = 'none';
      }
    }
    if (spTitle) {
      spTitle.textContent = matched ? `• ${matched.title}` : (line.speaker.includes('Scribe') ? '• Royal Hierogrammate' : '');
    }
    const storyOv = document.getElementById('storyOverlay');
    if (storyOv) {
      storyOv.style.setProperty('--story-accent', matched ? ELEMENTS[matched.element].color : '#f6d57a');
      const isDramatic = /apophis|tremor|eclipse|shatter|wrath/i.test(line.text || '');
      if (isDramatic) {
        storyOv.classList.remove('story-tremor');
        void storyOv.offsetWidth;
        storyOv.classList.add('story-tremor');
        setTimeout(() => storyOv.classList.remove('story-tremor'), 360);
      }
    }
    sfx.cardSelect();
    document.getElementById('storySpeaker').textContent = line.speaker;
    const textEl = document.getElementById('storyText');
    const choicesEl = document.getElementById('storyChoices');
    const nextHint = document.getElementById('storyNextHint');

    storyLog.push({ speaker: line.speaker, text: line.text });
    storyFullText = line.text;
    storyWaitingChoice = Array.isArray(line.choices) && line.choices.length > 0;
    choicesEl.style.display = 'none';
    choicesEl.innerHTML = '';

    // Smooth typewriter reveal
    let pos = 0;
    storyTyping = true;
    textEl.textContent = '';
    nextHint.style.opacity = '0.35';
    storyTypeTimer = setInterval(() => {
      pos += 2;
      if (pos >= storyFullText.length) {
        completeStoryTyping(line);
      } else {
        textEl.textContent = storyFullText.slice(0, pos);
      }
    }, 18);
  }

  function completeStoryTyping(line) {
    clearInterval(storyTypeTimer);
    storyTypeTimer = null;
    storyTyping = false;
    const textEl = document.getElementById('storyText');
    textEl.innerHTML = highlightLoreHtml(storyFullText);
    textEl.querySelectorAll('.lore-link').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        openLorePopover(btn.dataset.lore);
      });
    });

    const choicesEl = document.getElementById('storyChoices');
    const nextHint = document.getElementById('storyNextHint');
    if (line && Array.isArray(line.choices) && line.choices.length) {
      choicesEl.innerHTML = line.choices.map((ch, idx) =>
        `<button type="button" class="story-choice-btn" data-ci="${idx}">${escapeHtml(ch.label)}</button>`
      ).join('');
      choicesEl.style.display = 'flex';
      nextHint.textContent = 'Choose a response';
      nextHint.style.opacity = '0.75';
      choicesEl.querySelectorAll('.story-choice-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
          e.stopPropagation();
          const chosen = line.choices[+btn.dataset.ci];
          storyLog.push({ speaker: 'Scribe of Ma\'at', text: chosen.label });
          if (chosen && chosen.reply) {
            storyQueue.splice(storyIdx + 1, 0, chosen.reply);
          }
          storyWaitingChoice = false;
          sfx.cardSelect();
          storyIdx++;
          renderStoryLine();
        });
      });
    } else {
      choicesEl.style.display = 'none';
      nextHint.textContent = storyIdx + 1 >= storyQueue.length ? 'Click to complete act ▸' : 'Click anywhere to continue ▸';
      nextHint.style.opacity = '0.85';
      scheduleStoryAuto();
    }
  }

  document.getElementById('storyOverlay').addEventListener('click', (e) => {
    if (e.target.closest('#btnSkipStory, #btnStoryAuto, #btnStoryLog, #lorePopover, #storyLogModal, .story-choice-btn, .lore-link')) return;
    if (!activeStory) return;
    if (storyTyping) {
      completeStoryTyping(storyQueue[storyIdx]);
      return;
    }
    if (storyWaitingChoice) return;
    storyIdx++;
    renderStoryLine();
  });
  document.getElementById('btnSkipStory').addEventListener('click', (e) => {
    e.stopPropagation();
    finishStoryAct();
  });
  document.getElementById('btnStoryAuto').addEventListener('click', (e) => {
    e.stopPropagation();
    storyAuto = !storyAuto;
    e.currentTarget.textContent = storyAuto ? 'Auto: ON' : 'Auto: OFF';
    e.currentTarget.classList.toggle('active', storyAuto);
    if (storyAuto) scheduleStoryAuto();
    else clearTimeout(storyAutoTimer);
  });
  document.getElementById('btnStoryLog').addEventListener('click', (e) => {
    e.stopPropagation();
    const lm = document.getElementById('storyLogModal');
    const body = document.getElementById('storyLogBody');
    body.innerHTML = storyLog.length
      ? storyLog.map(item => `<div class="story-log-row"><strong>${escapeHtml(item.speaker)}</strong><p>${escapeHtml(item.text)}</p></div>`).join('')
      : '<p style="font-size:12px;color:var(--ivory-dim)">No dialogue recorded yet.</p>';
    lm.style.display = 'flex';
  });
  document.getElementById('btnCloseStoryLog').addEventListener('click', (e) => {
    e.stopPropagation();
    document.getElementById('storyLogModal').style.display = 'none';
  });
  document.getElementById('btnCloseLore').addEventListener('click', (e) => {
    e.stopPropagation();
    closeLorePopover();
  });

  /* =========================================================
     0. TITLE SCREEN & 1. SANCTUARY HUB
  ========================================================= */
  document.getElementById('titleBg').style.backgroundImage = `url(${ASSETS.title_welcome || ASSETS.splash_ra})`;
  document.getElementById('screen-title').addEventListener('click', () => {
    sfx.unlock();
    sfx.reveal('legendary');
    openScreen('hub');
  });

  function renderHub() {
    if (typeof window !== 'undefined' && window.__raReactHub) {
      window.__raNotifyState?.();
      return;
    }
    const fav = DEITY_MAP[state.favoriteDeity] || DEITIES[0];
    const el = ELEMENTS[fav.element];
    const qList = fav.quotes || [''];
    const qi = quoteIdx % qList.length;
    document.getElementById('hubBg').style.backgroundImage = `url(${HD_DEITY_SPLASHES[fav.id] || ASSETS.splash_ra})`;
    const nameEl = document.getElementById('hubDeityName');
    nameEl.innerHTML = `<span style="color:${el.color};display:inline-flex;align-items:center;vertical-align:middle;margin-right:4px">${elementIcon(fav.element, 13)}</span>${fav.name} — ${fav.title}`;
    const gsEl = document.getElementById('hubGuardianSekhem');
    if (gsEl) {
      gsEl.innerHTML = `${sekhemIcon(12)} <span>${calcSekhem(fav.id).toLocaleString()}</span>`;
    }
    const qIdxEl = document.getElementById('hubQuoteIdx');
    if (qIdxEl) qIdxEl.textContent = `${qi + 1}/${qList.length}`;
    const qEl = document.getElementById('hubDeityQuote');
    const nextQuote = `"${qList[qi]}"`;
    if (qEl.textContent !== nextQuote) {
      qEl.classList.remove('quote-fade');
      void qEl.offsetWidth;
      qEl.textContent = nextQuote;
      qEl.classList.add('quote-fade');
    }
    const campSub = document.getElementById('hubCampaignSub');
    if (campSub) {
      const nextSt = STAGES.find(s => !(state.stageStars[s.id] > 0));
      campSub.textContent = nextSt ? `NEXT: ${nextSt.id} • ${nextSt.title.toUpperCase()}` : 'ALL CHAPTERS CLEARED';
    }
    updateTributeUI();
  }

  const toggleCleanScreen = (screenId, forceVal) => {
    const scr = document.getElementById(screenId);
    if (!scr) return;
    const next = typeof forceVal === 'boolean' ? forceVal : !scr.classList.contains('clean-view');
    scr.classList.toggle('clean-view', next);
    if (screenId === 'screen-roster') {
      document.getElementById('quickNav')?.classList.toggle('art-hidden', next);
    }
    sfx.cardSelect();
  };
  document.getElementById('btnToggleCleanHub')?.addEventListener('click', (e) => { e.stopPropagation(); toggleCleanScreen('screen-hub', true); });
  document.getElementById('btnExitCleanHub')?.addEventListener('click', (e) => { e.stopPropagation(); toggleCleanScreen('screen-hub', false); });
  document.getElementById('btnToggleCleanRoster')?.addEventListener('click', (e) => { e.stopPropagation(); toggleCleanScreen('screen-roster', true); });
  document.getElementById('btnExitCleanRoster')?.addEventListener('click', (e) => { e.stopPropagation(); toggleCleanScreen('screen-roster', false); });

  function updateTributeUI() {
    if (typeof window !== 'undefined' && window.__raReactHub) return;
    const p = getTributePending();
    const el = document.getElementById('tributeLabel');
    if (el) el.textContent = p.gold > 0 ? `Tribute +${p.gold.toLocaleString()}` : 'Tribute';
  }

  document.getElementById('hubHero')?.addEventListener('click', () => { quoteIdx++; renderHub(); });
  document.getElementById('btnClaimTribute')?.addEventListener('click', () => {
    const got = claimTribute();
    if (got) { sfx.heal(); updateCurrencies(); updateTributeUI(); }
  });
  document.querySelectorAll('[data-goto]').forEach(b => b.addEventListener('click', () => openScreen(b.dataset.goto)));

  /* =========================================================
     2. CAMPAIGN MAP (ILLUSTRATED CHAPTERS + RIGHT INSPECTOR)
  ========================================================= */
  function buildEnemyMatchups(wavesArr) {
    const squadEls = state.squad.slice(0, 3).map(id => DEITY_MAP[id]?.element).filter(Boolean);
    const byKey = new Map();
    wavesArr.forEach((wave, wi) => {
      wave.forEach(e => {
        const key = `${e.name}|${e.el}`;
        if (!byKey.has(key)) byKey.set(key, { name: e.name, el: e.el, isBoss: !!e.isBoss, waves: new Set() });
        byKey.get(key).waves.add(wi + 1);
      });
    });
    return [...byKey.values()].map(item => {
      const eInfo = ELEMENTS[item.el] || ELEMENTS.sun;
      const counterEl = squadEls.find(se => ELEMENTS[se]?.beats === item.el);
      const waveTxt = wavesArr.length > 1 ? `Wave ${[...item.waves].join(' & ')}` : 'Wave 1';
      return `
        <div class="matchup-row">
          <div class="matchup-left">
            <span class="matchup-el" style="color:${eInfo.color}">${elementIcon(item.el, 16)}</span>
            <div>
              <div class="matchup-name">${item.name}${item.isBoss ? ' (Boss)' : ''}</div>
              <div class="matchup-sub">${waveTxt} • ${eInfo.label}</div>
            </div>
          </div>
          <span class="matchup-tag ${counterEl ? 'adv' : ''}">${counterEl ? `${ELEMENTS[counterEl].label} +30%` : 'Neutral'}</span>
        </div>
      `;
    }).join('');
  }

  function renderChronicleView() {
    const cList = document.getElementById('chronicleList');
    const codexGrid = document.getElementById('codexGrid');
    if (!cList || !codexGrid) return;

    const normalCleared = Object.keys(state.stageStars);
    const renderActCard = (act) => {
      const stageCleared = normalCleared.includes(act.stageId);
      const isRead = state.seenStories.includes(act.id);
      const stageIdx = STAGES.findIndex(s => s.id === act.stageId);
      const unlocked = act.phase === 'pre'
        ? (stageIdx <= normalCleared.length || isRead)
        : (stageCleared || isRead);
      return `
        <div class="chron-card ${unlocked ? '' : 'locked'} ${isRead ? 'read' : ''}">
          <div class="chron-meta">
            <span class="story-hour-pill sm">${act.hour}</span>
            <span class="chron-phase">${act.phase === 'pre' ? 'Pre-Battle' : 'Epilogue'} • Stage ${act.stageId}</span>
            ${isRead ? '<span class="chron-read">✓ Read</span>' : (unlocked ? '<span class="chron-new">Unread</span>' : '')}
          </div>
          <div class="chron-row">
            <div>
              <div class="chron-title">${act.title}</div>
              ${!state.claimedStoryActs.includes(act.id) && (act.rewardGold || act.rewardAnkh)
                ? `<div class="chron-reward">First Read: ${act.rewardGold ? `+${act.rewardGold}G` : ''}${act.rewardAnkh ? ` • +${act.rewardAnkh} Ankh` : ''}</div>`
                : `<div class="chron-reward done">${unlocked ? 'Available to replay anytime' : `Clear Stage ${act.phase === 'post' ? act.stageId : 'previous stages'} to unlock`}</div>`}
            </div>
            <button class="brass-btn ${unlocked && !isRead ? 'gold' : ''} mini-btn" data-act="${act.id}" ${!unlocked ? 'disabled' : ''}>
              ${unlocked ? (isRead ? 'Replay ▸' : 'Read ▸') : 'Locked'}
            </button>
          </div>
        </div>
      `;
    };

    const ch1 = STORY_ACT_LIST.filter(a => a.chapter === 1);
    const ch2 = STORY_ACT_LIST.filter(a => a.chapter === 2);
    cList.innerHTML = `
      <div class="chron-ch-label">Chapter I — Dusk Over Kemet (Hours I–VI)</div>
      ${ch1.map(renderActCard).join('')}
      <div class="chron-ch-label" style="margin-top:12px">Chapter II — Night Hours of the Duat (Hours VII–XII)</div>
      ${ch2.map(renderActCard).join('')}
    `;
    cList.querySelectorAll('button[data-act]').forEach(btn => {
      btn.addEventListener('click', () => {
        playStoryAct(btn.dataset.act, { force: true, onDone: () => renderChronicleView() });
      });
    });

    const unlockedSet = new Set(state.unlockedLore || []);
    const countEl = document.getElementById('codexCount');
    if (countEl) countEl.textContent = `${unlockedSet.size} / ${LORE_CODEX.length} Unlocked`;

    codexGrid.innerHTML = LORE_CODEX.map(entry => {
      const open = unlockedSet.has(entry.id);
      return `
        <div class="codex-card ${open ? '' : 'locked'}">
          <div class="codex-glyph">${open ? entry.hieroglyph : '𓋹'}</div>
          <div class="codex-body">
            <div class="codex-term">${open ? entry.term : '???'}</div>
            <div class="codex-sub">${open ? entry.subtitle : 'Read Chronicle Acts to unlock'}</div>
            ${open ? `<p class="codex-desc">${entry.summary}</p>` : ''}
          </div>
        </div>
      `;
    }).join('');
  }

  function openSquadPicker(slotIdx) {
    const ov = document.getElementById('squadPickerOverlay');
    if (!ov) return;
    const titleEl = document.getElementById('squadPickerTitle');
    if (titleEl) titleEl.textContent = slotIdx === 3 ? 'Assign Reserve Resonator (Slot 4)' : `Deploy Resonator — Slot ${slotIdx + 1}`;
    const closeSqBtn = document.getElementById('btnCloseSquadPicker');
    if (closeSqBtn) closeSqBtn.onclick = () => ov.classList.remove('show');
    const grid = document.getElementById('squadPickerGrid');
    if (!grid) return;

    const st = STAGE_MAP[state.selectedStage] || STAGES[0];
    const stWaves = st?.waves || (st?.enemies ? [st.enemies] : []);
    const stageEnemyEls = currentScreen === 'map' ? new Set(stWaves.flat().map(e => e.el)) : new Set();

    const curId = state.squad[slotIdx];
    const ownedList = DEITIES.filter(d => !!state.deities[d.id]).map(d => ({
      d,
      o: state.deities[d.id],
      el: ELEMENTS[d.element],
      sek: calcSekhem(d.id),
      hasAdv: stageEnemyEls.has(ELEMENTS[d.element]?.beats),
    })).sort((a, b) => (b.hasAdv - a.hasAdv) || (b.sek - a.sek));

    let toolbar = document.getElementById('sqPickerToolbar');
    if (!toolbar) {
      toolbar = document.createElement('div');
      toolbar.id = 'sqPickerToolbar';
      toolbar.className = 'sq-picker-toolbar';
      grid.parentNode.insertBefore(toolbar, grid);
    }
    toolbar.innerHTML = `
      <span class="sq-tb-lbl">Quick Squad</span>
      <div class="sq-tb-btns">
        <button type="button" class="brass-btn mini-btn" id="btnAutoSquadAdv">Auto: Advantage</button>
        <button type="button" class="brass-btn gold mini-btn" id="btnAutoSquadPower">Auto: Max Sekhem</button>
      </div>
    `;
    const applyAutoSquad = (mode) => {
      const sorted = [...ownedList].sort((a, b) =>
        mode === 'adv'
          ? (b.hasAdv - a.hasAdv) || (b.sek - a.sek)
          : (b.sek - a.sek)
      );
      state.squad = sorted.slice(0, 4).map(x => x.d.id);
      saveState();
      sfx.levelUp();
      ov.classList.remove('show');
      if (currentScreen === 'map') renderMap();
      if (currentScreen === 'labyrinth' || window.__raReactRefresh) window.__raReactRefresh?.();
    };
    const btnAdv = document.getElementById('btnAutoSquadAdv');
    const btnPow = document.getElementById('btnAutoSquadPower');
    if (btnAdv) btnAdv.onclick = () => applyAutoSquad('adv');
    if (btnPow) btnPow.onclick = () => applyAutoSquad('power');

    grid.innerHTML = ownedList.map(({ d, o, el, sek, hasAdv }) => {
      const curSlot = state.squad.indexOf(d.id);
      return `
        <button class="sq-pick-card ${curId === d.id ? 'active' : ''} ${hasAdv ? 'adv' : ''}" data-did="${d.id}">
          <img src="${ASSETS['card_' + d.id]}" alt="" />
          <div class="sq-pick-meta">
            <div class="sq-pick-name">${d.name.split(',')[0]}</div>
            <div class="sq-pick-sub"><span style="color:${el.color}">${elementIcon(d.element, 12)}</span> ${el.label} • Lv.${o.lvl}${o.insight ? ` I${o.insight}` : ''}</div>
            <div class="sq-pick-sek">${sekhemIcon(11)} ${sek.toLocaleString()} Sekhem ${hasAdv ? `<span class="sq-pick-adv">+30% ADV</span>` : ''}</div>
          </div>
          ${curSlot >= 0 ? `<span class="sq-pick-tag">${curSlot === 3 ? 'RES' : `SLOT ${curSlot + 1}`}</span>` : ''}
        </button>
      `;
    }).join('') + (curId && state.squad.length > 1 ? `<button class="sq-pick-card remove" data-did="__remove"><span>✕ Remove from Slot ${slotIdx + 1}</span></button>` : '');

    grid.querySelectorAll('.sq-pick-card').forEach(btn => btn.onclick = () => {
      const chosen = btn.dataset.did;
      if (chosen === '__remove') {
        state.squad.splice(slotIdx, 1);
      } else {
        const existingIdx = state.squad.indexOf(chosen);
        if (existingIdx >= 0 && existingIdx !== slotIdx) {
          if (slotIdx < state.squad.length) {
            const tmp = state.squad[slotIdx];
            state.squad[slotIdx] = chosen;
            state.squad[existingIdx] = tmp;
          } else {
            state.squad.splice(existingIdx, 1);
            state.squad.push(chosen);
          }
        } else if (existingIdx === -1) {
          if (slotIdx < state.squad.length) state.squad[slotIdx] = chosen;
          else state.squad.push(chosen);
        }
      }
      saveState();
      sfx.cardSwap();
      ov.classList.remove('show');
      if (currentScreen === 'map') renderMap();
      if (currentScreen !== 'labyrinth') {
        showToast(chosen === '__remove' ? 'Removed from squad' : `${DEITY_MAP[chosen].name.split(',')[0]} deployed to ${slotIdx === 3 ? 'Reserve' : `Slot ${slotIdx + 1}`}`);
      }
    });
    ov.classList.add('show');
  }

  function renderMap() {
    if (typeof window !== 'undefined' && window.__raReactMap) {
      window.__raNotifyState?.();
      return;
    }
    const mode = state.campaignMode || 'normal';
    const isChronicle = mode === 'chronicle';
    const isHard = mode === 'hard';
    const sqBar = document.querySelector('#screen-map .unified-squad-bar');
    const cSplit = document.querySelector('#screen-map .campaign-split');
    const chronView = document.getElementById('chronicleView');

    document.querySelectorAll('#campaignModeToggle .mode-btn').forEach(b => {
      b.classList.toggle('active', b.dataset.mode === mode);
    });

    if (sqBar) sqBar.style.display = isChronicle ? 'none' : '';
    if (cSplit) cSplit.style.display = isChronicle ? 'none' : '';
    if (chronView) chronView.style.display = isChronicle ? 'grid' : 'none';
    if (isChronicle) {
      renderChronicleView();
      return;
    }

    const starsMap = isHard ? state.stageStarsHard : state.stageStars;
    const st = STAGE_MAP[state.selectedStage] || STAGES[0];
    const stWaves = st.waves || [st.enemies];
    const stageEnemyEls = new Set(stWaves.flat().map(e => e.el));

    // Render Unified 4-Slot Squad Bar with Live Advantage badges & 1-Click Quick-Deploy Picker
    const closeSqBtn = document.getElementById('btnCloseSquadPicker');
    if (closeSqBtn) closeSqBtn.onclick = () => document.getElementById('squadPickerOverlay').classList.remove('show');

    const sqWrap = document.getElementById('mapSquadStrip');
    sqWrap.innerHTML = [0, 1, 2, 3].map(i => {
      const id = state.squad[i];
      if (!id || !DEITY_MAP[id] || !state.deities[id]) {
        return `<div class="sq4-card empty clickable" data-slot="${i}" title="Click to deploy Resonator">${i === 3 ? '+ Slot 4 Reserve (Click to Assign)' : `+ Slot ${i + 1} (Click to Deploy)`}</div>`;
      }
      const d = DEITY_MAP[id], o = state.deities[id], el = ELEMENTS[d.element];
      const isRes = i === 3;
      const hasAdv = !isRes && stageEnemyEls.has(el.beats);
      return `
        <div class="sq4-card clickable ${hasAdv ? 'advantage' : ''} ${isRes ? 'reserve' : ''}" data-slot="${i}" title="Click to swap Resonator">
          <img src="${ASSETS['card_' + id]}" alt="" />
          <div class="sq4-info">
            <div class="sq4-name">${i + 1}. ${d.name.split(',')[0]}</div>
            <div class="sq4-role">${isRes ? 'Reserve • ' : ''}Lv.${o.lvl}${o.insight ? ` I${o.insight}` : ''} • ${roleIcon(d.role, 11)} ${d.role}</div>
            <div class="sq4-el" style="color:${el.color}">${elementIcon(d.element, 12)} ${el.label}${hasAdv ? ` • ${uiIcon('adv', 10)} Advantage` : ''}</div>
          </div>
          ${state.squad.length > 1 ? `<button class="sq4-swap" data-si="${i}" title="Rotate slot order">⇄</button>` : ''}
        </div>
      `;
    }).join('');
    sqWrap.querySelectorAll('.sq4-card.clickable').forEach(card => {
      card.addEventListener('click', (e) => {
        if (e.target.closest('.sq4-swap')) return;
        openSquadPicker(+card.dataset.slot);
      });
    });
    sqWrap.querySelectorAll('.sq4-swap').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const i = +btn.dataset.si;
        const next = (i + 1) % state.squad.length;
        if (moveSquadSlot(i, next)) { sfx.cardSwap(); renderMap(); }
      });
    });

    // Resonance pill
    const res = getActiveResonances();
    const resPill = document.getElementById('mapResonanceBadge');
    if (res.length) {
      resPill.style.display = 'inline-block';
      resPill.textContent = `${res[0].name} Active`;
      resPill.title = res.map(r => `${r.name}: ${r.desc}`).join('\n');
    } else {
      resPill.style.display = 'none';
    }

    document.querySelectorAll('#campaignModeToggle .mode-btn').forEach(b => {
      b.classList.toggle('active', b.dataset.mode === state.campaignMode);
    });

    const normalCleared = Object.keys(state.stageStars).length;
    const hardUnlocked = normalCleared >= 5;
    const maxUnlocked = isHard
      ? (hardUnlocked ? Object.keys(state.stageStarsHard).length : -1)
      : normalCleared;

    const ch1Cleared = STAGES.filter(s => s.ch === 1 && (starsMap[s.id] || 0) > 0).length;
    const ch2Cleared = STAGES.filter(s => s.ch === 2 && (starsMap[s.id] || 0) > 0).length;
    document.getElementById('ch1Status').textContent = `CHAPTER I • CLEARED ${ch1Cleared}/5`;
    document.getElementById('ch2Status').textContent = ch2Cleared > 0 ? `CHAPTER II • CLEARED ${ch2Cleared}/5` : 'CHAPTER II • UNEXPLORED';
    const ch1Prog = document.getElementById('ch1TabProg');
    const ch2Prog = document.getElementById('ch2TabProg');
    if (ch1Prog) ch1Prog.textContent = `${ch1Cleared}/5`;
    if (ch2Prog) ch2Prog.textContent = `${ch2Cleared}/5`;

    const activeCh = st?.ch || 1;
    document.querySelectorAll('#chapterTabs .chapter-tab').forEach(tab => {
      const ch = +tab.dataset.ch;
      tab.classList.toggle('active', ch === activeCh);
      tab.onclick = () => {
        if (ch === activeCh) return;
        const firstInCh = STAGES.find(s => s.ch === ch);
        if (firstInCh) {
          state.selectedStage = firstInCh.id;
          saveState();
          renderMap();
        }
      };
    });
    document.querySelectorAll('#screen-map .chapter-card[data-chapter]').forEach(card => {
      card.classList.toggle('is-active-ch', +card.dataset.chapter === activeCh);
    });

    const renderChap = (ch, elId, offset) => {
      const arr = STAGES.filter(s => s.ch === ch);
      const wrap = document.getElementById(elId);
      wrap.innerHTML = arr.map((s, i) => {
        const unlocked = (offset + i) <= maxUnlocked;
        const stars = starsMap[s.id] || 0;
        const g = isHard ? Math.round(s.gold * COMBAT_BALANCE.hardModeRewardMult) : s.gold;
        const d = isHard ? Math.round(s.dust * COMBAT_BALANCE.hardModeRewardMult) : s.dust;
        return `
          <button class="stage-card ${s.isBoss ? 'boss' : ''} ${state.selectedStage === s.id ? 'selected' : ''}" data-st="${s.id}" ${!unlocked ? 'disabled' : ''}>
            <div class="stage-head">
              <strong class="stage-id">${s.id}${s.waves ? ' • 2W' : ''}</strong>
              ${s.isBoss ? `<span class="boss-pill">${uiIcon('boss', 11)} Boss</span>` : `<span class="stage-stars">${'★'.repeat(stars)}${'☆'.repeat(3 - stars)}</span>`}
            </div>
            <div>
              <div class="stage-title">${s.title}</div>
              <div class="stage-rewards">+${g} Gold • +${d} Dust</div>
            </div>
          </button>
        `;
      }).join('');
      wrap.querySelectorAll('button[data-st]').forEach(b => b.addEventListener('click', () => {
        state.selectedStage = b.dataset.st; saveState(); renderMap();
      }));
    };
    renderChap(1, 'ch1Row', 0);
    renderChap(2, 'ch2Row', 5);

    // Right-Hand Selected Expedition Inspector
    const stStars = starsMap[st.id] || 0;
    const g = isHard ? Math.round(st.gold * COMBAT_BALANCE.hardModeRewardMult) : st.gold;
    const d = isHard ? Math.round(st.dust * COMBAT_BALANCE.hardModeRewardMult) : st.dust;
    document.getElementById('mapPrevKicker').textContent = isHard ? 'HARD MODE EXPEDITION' : 'SELECTED EXPEDITION';
    const wPill = document.getElementById('mapPrevWaves');
    wPill.style.display = st.waves ? 'inline-block' : 'none';
    wPill.textContent = st.waves ? `${st.waves.length} Waves` : '1 Wave';
    document.getElementById('mapPrevTitle').textContent = `Stage ${st.id} • ${st.title}`;
    const uniqueFoes = [...new Set(st.enemies.map(e => e.name.toLowerCase()))].slice(0, 2);
    document.getElementById('mapPrevDesc').textContent = st.isBoss
      ? `Sanctuary Boss encounter in ${st.ch === 1 ? 'Courtyard of Giza' : 'Sanctum of Apophis'}. Watch for Phase II enrage at 50% HP.`
      : `${st.ch === 1 ? 'Sunlit Giza temple grounds' : 'Shadowed Apophis chambers'} patrolled by ${uniqueFoes.join(' and ')}.`;

    document.getElementById('mapMatchupList').innerHTML = buildEnemyMatchups(stWaves);

    // Story Trial Guest banner for debut stages when unowned
    const guestBadge = document.getElementById('mapGuestBadge');
    const gSpec = (!isHard && STORY_GUESTS[st.id] && !state.deities[STORY_GUESTS[st.id].deityId]) ? STORY_GUESTS[st.id] : null;
    if (guestBadge) {
      if (gSpec) {
        const gd = DEITY_MAP[gSpec.deityId];
        guestBadge.style.display = 'flex';
        guestBadge.innerHTML = `<img src="${ASSETS['card_' + gd.id]}" alt="" /><div><strong>★ Story Guest Joins: ${gd.name.split(',')[0]}</strong><span>Lv.${gSpec.lvl}${gSpec.insight ? ` I${gSpec.insight}` : ''} joins your frontline for this chapter.</span></div>`;
      } else {
        guestBadge.style.display = 'none';
      }
    }

    const replayBtn = document.getElementById('btnReplayStory');
    if (replayBtn) {
      const hasPre = !!STORY_ACTS[st.id] && state.seenStories.includes(st.id);
      replayBtn.style.display = hasPre ? 'inline-flex' : 'none';
      replayBtn.onclick = () => playStoryAct(st.id, { force: true });
    }

    // Sekhem Power Level Comparison Bar
    const sekBar = document.getElementById('mapSekhemBar');
    if (sekBar) {
      const sqSek = calcSquadSekhem();
      const recSek = calcStageRecSekhem(stWaves.flat(), isHard ? COMBAT_BALANCE.hardModeHpMult : 1.0);
      const ratio = recSek > 0 ? sqSek / recSek : 1.5;
      const tierCls = ratio >= 1.05 ? 'ready' : (ratio >= 0.78 ? 'warn' : 'danger');
      const tierLbl = ratio >= 1.05 ? 'Ready' : (ratio >= 0.78 ? 'Challenging' : 'Dangerous');
      sekBar.innerHTML = `
        <div class="sk-side"><small>SQUAD SEKHEM ${sekhemIcon(11)}</small><strong>${sqSek.toLocaleString()}</strong></div>
        <span class="sk-verdict ${tierCls}">${tierLbl}</span>
        <div class="sk-side right"><small>RECOMMENDED</small><strong>${recSek.toLocaleString()}</strong></div>
      `;
    }

    document.getElementById('mapRewardTiles').innerHTML = `
      <div class="reward-tile"><img src="${ASSETS.ico_gold}" alt="" /><div><strong>+${g.toLocaleString()}</strong><span>Solar Gold</span></div></div>
      <div class="reward-tile"><img src="${ASSETS.ico_dust}" alt="" /><div><strong>+${d.toLocaleString()}</strong><span>Sun Dust</span></div></div>
      ${!stStars ? `<div class="reward-tile" style="grid-column:span 2;border-color:var(--gold-line-strong)"><img src="${ASSETS.ico_ankh}" alt="" /><div><strong>+${isHard ? st.ankh + 1 : st.ankh} Royal Ankh</strong><span>First Clear Bonus</span></div></div>` : ''}
    `;

    const sweepBtn = document.getElementById('btnSweepStage');
    sweepBtn.style.display = stStars >= 3 ? 'inline-flex' : 'none';
    const startBtn = document.getElementById('btnStartBattle');
    startBtn.disabled = isHard && !hardUnlocked;
    startBtn.innerHTML = (isHard && !hardUnlocked) ? 'Clear Ch. I First' : `${uiIcon('battle', 14)} Enter Battle`;
  }

  document.querySelectorAll('#campaignModeToggle .mode-btn').forEach(b => {
    b.addEventListener('click', () => {
      state.campaignMode = b.dataset.mode;
      saveState();
      renderMap();
    });
  });

  document.getElementById('btnSweepStage')?.addEventListener('click', () => {
    const st = STAGE_MAP[state.selectedStage];
    if (!st) return;
    const isHard = state.campaignMode === 'hard';
    const g = isHard ? Math.round(st.gold * COMBAT_BALANCE.hardModeRewardMult) : st.gold;
    const d = isHard ? Math.round(st.dust * COMBAT_BALANCE.hardModeRewardMult) : st.dust;
    state.gold += g; state.dust += d;
    saveState(); updateCurrencies(); sfx.victory();
    const k = document.getElementById('mapPrevKicker');
    if (k) k.textContent = `SWEPT! +${g} GOLD, +${d} DUST`;
  });

  document.getElementById('btnStartBattle')?.addEventListener('click', () => {
    const stageId = state.selectedStage;
    const mode = state.campaignMode;
    playStoryIfUnseen(stageId, () => {
      openScreen('battle');
      engine.start(stageId, { mode });
    });
  });

  /* =========================================================
     2B. TRIALS OF MA'AT (10-FLOOR ENDGAME TOWER)
  ========================================================= */
  function renderTrials() {
    if (typeof window !== 'undefined' && window.__raReactTrials) {
      window.__raNotifyState?.();
      return;
    }
    const cleared = state.trialFloor || 0;
    document.getElementById('trialProgressPill').textContent = `Cleared Floor ${cleared} / 10`;
    const grid = document.getElementById('trialsGrid');
    grid.innerHTML = TRIAL_FLOORS.map(fl => {
      const unlocked = fl.floor <= cleared + 1;
      const isCleared = fl.floor <= cleared;
      const sel = state.selectedTrialFloor === fl.floor;
      return `
        <button class="trial-card ${fl.isBoss ? 'boss' : ''} ${sel ? 'selected' : ''} ${isCleared ? 'cleared' : ''}" data-fl="${fl.floor}" ${!unlocked ? 'disabled' : ''}>
          <div class="stage-head">
            <strong class="stage-id">Floor ${fl.floor}</strong>
            ${fl.isBoss
              ? `<span class="boss-pill ${!unlocked ? 'locked' : ''}">${uiIcon('boss', 10)} ${!unlocked ? 'Locked' : 'Boss'}</span>`
              : `<span style="font-size:10px;color:${isCleared ? 'var(--nile)' : (!unlocked ? 'var(--ivory-dim)' : 'var(--gold-bright)')}">${isCleared ? '✓ Cleared' : (!unlocked ? 'Locked' : 'Open')}</span>`}
          </div>
          <div class="trial-card-body">
            <div class="stage-title">${fl.title}</div>
            <div class="stage-rewards">+${fl.gold.toLocaleString()}G • +${fl.ankh} Ankh</div>
          </div>
        </button>
      `;
    }).join('');
    grid.querySelectorAll('button[data-fl]').forEach(b => b.addEventListener('click', () => {
      state.selectedTrialFloor = +b.dataset.fl;
      saveState();
      renderTrials();
    }));

    const fl = TRIAL_FLOORS.find(f => f.floor === state.selectedTrialFloor) || TRIAL_FLOORS[0];
    document.getElementById('trialPrevKicker').textContent = `FLOOR ${fl.floor} OF 10`;
    document.getElementById('trialPrevTag').textContent = fl.waves ? `${fl.waves.length} Waves` : (fl.isBoss ? 'Boss Floor' : '1 Wave');
    document.getElementById('trialPrevTitle').textContent = fl.title;
    document.getElementById('trialPrevMod').textContent = fl.mod;
    document.getElementById('trialMatchupList').innerHTML = buildEnemyMatchups(fl.waves || [fl.enemies]);
    const tSekBar = document.getElementById('trialSekhemBar');
    if (tSekBar) {
      const sqSek = calcSquadSekhem();
      const recSek = calcStageRecSekhem((fl.waves || [fl.enemies]).flat(), fl.hpM || 1.0);
      const ratio = recSek > 0 ? sqSek / recSek : 1.5;
      const tierCls = ratio >= 1.05 ? 'ready' : (ratio >= 0.78 ? 'warn' : 'danger');
      const tierLbl = ratio >= 1.05 ? 'Ready' : (ratio >= 0.78 ? 'Challenging' : 'Dangerous');
      tSekBar.innerHTML = `
        <div class="sk-side"><small>SQUAD SEKHEM ${sekhemIcon(11)}</small><strong>${sqSek.toLocaleString()}</strong></div>
        <span class="sk-verdict ${tierCls}">${tierLbl}</span>
        <div class="sk-side right"><small>RECOMMENDED</small><strong>${recSek.toLocaleString()}</strong></div>
      `;
    }
    document.getElementById('trialRewardTiles').innerHTML = `
      <div class="reward-tile"><img src="${ASSETS.ico_gold}" alt="" /><div><strong>+${fl.gold.toLocaleString()}</strong><span>Solar Gold</span></div></div>
      <div class="reward-tile"><img src="${ASSETS.ico_dust}" alt="" /><div><strong>+${fl.dust.toLocaleString()}</strong><span>Sun Dust</span></div></div>
      <div class="reward-tile"><img src="${ASSETS.ico_ankh}" alt="" /><div><strong>+${fl.ankh}</strong><span>Royal Ankh</span></div></div>
      <div class="reward-tile"><img src="${ASSETS.ico_scarab}" alt="" /><div><strong>+${fl.scarab}</strong><span>Scarab Dust</span></div></div>
    `;
    const trStart = document.getElementById('btnStartTrial');
    if (trStart) trStart.innerHTML = `${uiIcon('battle', 14)} Challenge Floor ${fl.floor}`;
  }

  document.getElementById('btnStartTrial')?.addEventListener('click', () => {
    openScreen('battle');
    engine.start('trial', { mode: 'trial', floor: state.selectedTrialFloor || 1 });
  });

  /* =========================================================
     3. BATTLE VIEW (ICON-FIRST CARDS + POINTER DRAG-MERGE + TOOLTIP)
  ========================================================= */
  function cardShortTag(c) {
    const s = c.star - 1;
    if (c.isUlt) {
      if (c.type === 'heal') return `HEAL ${Math.round((c.tmpl.healPct || 0.5) * 100)}%`;
      return `ULT ${Math.round((c.tmpl.mult || 3) * 100)}%`;
    }
    if (c.type === 'heal') return `HEAL ${Math.round(c.tmpl.healPct[s] * 100)}%`;
    if (c.type === 'buff') return `WARD ${Math.round(c.tmpl.shieldPct[s] * 100)}%`;
    const pct = Math.round(c.tmpl.mult[s] * 100);
    const eff = c.tmpl.effect?.[c.star];
    if (eff) return `${pct}% • ${eff.status.replace('_', ' ').toUpperCase()}`;
    return `${c.target === 'all' ? 'AOE' : 'DMG'} ${pct}%`;
  }

  function showCardTooltip(c) {
    const tt = document.getElementById('cardTooltip');
    if (!c) { tt.style.display = 'none'; return; }
    const el = ELEMENTS[c.element];
    const desc = c.isUlt ? c.tmpl.desc : c.tmpl.desc[c.star - 1];
    document.getElementById('ttName').textContent = c.name;
    document.getElementById('ttRank').textContent = c.isUlt ? 'ULTIMATE' : '★'.repeat(c.star);
    document.getElementById('ttMeta').innerHTML = `<span style="color:${el.color}">${elementIcon(c.element, 13)}</span> ${el.label} • ${c.type.toUpperCase()} (${c.target === 'all' ? 'All Enemies' : c.target === 'allies' ? 'All Allies' : 'Single Enemy'})`;
    document.getElementById('ttDesc').textContent = desc;
    tt.style.display = 'block';
  }

  function updateCoachmark() {
    const bar = document.getElementById('battleCoachmark');
    if (engine.stage?.id !== '1-1' || engine.phase !== 'planning') { bar.style.display = 'none'; return; }
    let tipId = null, tipText = '';
    if (!state.seenCoachmarks.includes('merge') && engine.round === 1) {
      tipId = 'merge';
      tipText = 'Tip: Drag a card onto a matching card (or click ⇄) to merge ★1 → ★2 and gain +1 Moxie!';
    } else if (!state.seenCoachmarks.includes('execute') && engine.queue.length >= 2) {
      tipId = 'execute';
      tipText = 'Tip: Click Execute (or press Space) to unleash your queued incantations. Click any queued slot to undo.';
    } else if (!state.seenCoachmarks.includes('ult') && engine.hand.some(c => c.isUlt)) {
      tipId = 'ult';
      tipText = 'Tip: At 5 Moxie, your Resonator draws their Ultimate card — unleash it for massive impact!';
    }
    if (!tipId) { bar.style.display = 'none'; return; }
    bar.dataset.tipId = tipId;
    document.getElementById('coachmarkText').textContent = tipText;
    bar.style.display = 'flex';
  }

  document.getElementById('btnDismissCoachmark').addEventListener('click', () => {
    const bar = document.getElementById('battleCoachmark');
    const id = bar.dataset.tipId;
    if (id && !state.seenCoachmarks.includes(id)) { state.seenCoachmarks.push(id); saveState(); }
    bar.style.display = 'none';
  });

  function renderBattleUI() {
    const modeLabel = engine.mode === 'crypt'
      ? `CRYPT ${engine.cryptData?.roman || 'I'}`
      : engine.mode === 'labyrinth'
      ? `DUAT GATE ${(engine.labyrinthNode?.col ?? 0) + 1}`
      : (engine.mode === 'trial' ? 'FLOOR ' + engine.trialData?.floor : 'STAGE ' + (engine.stage?.id || '1-1'));
    document.getElementById('uiRound').textContent = `${modeLabel} • ROUND ${engine.round}`;
    document.getElementById('uiAp').textContent = `AP ${engine.apLeft}/${engine.apMax}`;

    const labBuffBtn = document.getElementById('btnLabyrinthBuffs');
    if (labBuffBtn) labBuffBtn.style.display = engine.mode === 'labyrinth' ? 'inline-flex' : 'none';
    const resBtn = document.getElementById('btnResonance');
    if (resBtn) {
      if (engine.mode === 'labyrinth' && engine.labResonance) {
        const p = PATRON_PATHS[engine.labResonance.pathId];
        const pct = Math.min(100, Math.round((engine.labResonance.charge / engine.labResonance.maxCharge) * 100));
        resBtn.style.display = 'flex';
        resBtn.classList.toggle('is-ready', pct >= 100 && engine.phase === 'planning');
        resBtn.style.setProperty('--res-col', p?.color || '#f2c45a');
        resBtn.style.setProperty('--res-pct', `${pct}%`);
        const pctEl = document.getElementById('labResPct');
        const nameEl = document.getElementById('labResName');
        const artEl = document.getElementById('labResArt');
        if (pctEl) pctEl.textContent = pct >= 100 ? 'READY' : `${pct}%`;
        if (nameEl) nameEl.textContent = p?.resonanceName || 'Resonance';
        if (artEl && p?.id && ASSETS[`lab_path_${p.id}`]) artEl.src = ASSETS[`lab_path_${p.id}`];
        resBtn.onclick = () => engine.castResonance();
      } else {
        resBtn.style.display = 'none';
      }
    }

    const waveEl = document.getElementById('uiWave');
    if (engine.waves.length > 1) {
      waveEl.style.display = 'inline-block';
      waveEl.textContent = `WAVE ${engine.waveIdx + 1}/${engine.waves.length}`;
    } else {
      waveEl.style.display = 'none';
    }

    const resEl = document.getElementById('uiReserve');
    if (engine.reserve) {
      resEl.style.display = 'inline-block';
      resEl.textContent = `Reserve: ${DEITY_MAP[engine.reserve.id]?.name.split(',')[0]}`;
    } else {
      resEl.style.display = 'none';
    }

    const qb = document.getElementById('queueSlots');
    qb.innerHTML = [0, 1, 2].map(i => {
      const c = engine.queue[i];
      if (!c) return `<div class="q-slot">${i + 1}</div>`;
      const firing = engine.phase === 'resolving' && engine.resolvingIdx === i;
      const elCol = (ELEMENTS[c.element] || ELEMENTS.sun).color;
      return `<div class="q-slot filled ${firing ? 'active-fire' : ''}" data-qi="${i}" title="Click to undo"><img src="${skillArtFor(c.cardId, c.deityId)}" alt="" /><img class="q-owner" src="${ASSETS['card_' + c.deityId]}" alt="" style="border-color:${elCol}" /><span class="q-star">${c.isUlt ? 'ULT' : '★'.repeat(c.star)}</span></div>`;
    }).join('');
    qb.querySelectorAll('.q-slot.filled').forEach(s => {
      const qi = +s.dataset.qi;
      s.addEventListener('click', () => engine.undoQueued(qi));
      s.addEventListener('pointerenter', () => { if (engine.queue[qi]) showCardTooltip(engine.queue[qi]); });
      s.addEventListener('pointerleave', () => showCardTooltip(null));
    });
    const clrBtn = document.getElementById('btnClearQueue');
    if (clrBtn) clrBtn.style.display = (engine.phase === 'planning' && engine.queue.length > 0) ? 'grid' : 'none';

    const isFreshDeal = lastDealRendered !== engine.dealStamp;
    lastDealRendered = engine.dealStamp;

    document.querySelector('.card-dock')?.classList.toggle('resolving', engine.phase === 'resolving');
    if (engine.phase === 'resolving' || engine.phase === 'ended') {
      showCardTooltip(null);
    }
    if (engine.phase === 'planning') {
      const cb = document.getElementById('battleCastBanner');
      if (cb) { clearTimeout(cb._t); cb.classList.remove('show'); }
    }

    const selEnemy = engine.enemies[engine.selectedEnemyIdx]?.alive
      ? engine.enemies[engine.selectedEnemyIdx]
      : engine.enemies.find(e => e.alive);
    const livingEnemyEls = new Set(engine.enemies.filter(e => e.alive).map(e => e.el));

    const mergeHighlight = engine.swapIdx !== null ? engine.getMergeTargets(engine.swapIdx) : new Set();
    const hr = document.getElementById('handRow');
    hr.innerHTML = engine.hand.map((c, i) => {
      const el = ELEMENTS[c.element];
      const hasCustomSkill = !!ASSETS['skill_' + c.cardId];
      const isAdvCard = c.type === 'attack' && (c.target === 'all' ? livingEnemyEls.has(el.beats) : (selEnemy && el.beats === selEnemy.el));
      const reactObj = c.type === 'attack'
        ? (c.target === 'all'
            ? engine.enemies.filter(e => e.alive).map(e => getPendingReaction(c.element, e)).find(Boolean)
            : getPendingReaction(c.element, selEnemy))
        : null;
      const slotCls = c.isUlt ? '' : (c.cardId.endsWith('_2') ? 'slot-s2' : 'slot-s1');
      const cls = [
        'tarot-card',
        `el-${c.element}`,
        c.isUlt ? 'ult' : `star${c.star}`,
        slotCls,
        hasCustomSkill ? 'has-skill-art' : '',
        isAdvCard ? 'is-adv' : '',
        reactObj ? 'is-react-ready' : '',
        engine.swapIdx === i ? 'swapping' : '',
        mergeHighlight.has(i) ? 'merge-hint' : '',
        c.justMerged ? 'merge-pop' : '',
        isFreshDeal ? 'deal-in' : '',
      ].filter(Boolean).join(' ');
      c.justMerged = false;
      const styleParts = [];
      if (isFreshDeal) styleParts.push(`animation-delay:${i * 42}ms`);
      if (reactObj) styleParts.push(`--react-col:${reactObj.col}`);
      const delayStyle = styleParts.length ? `style="${styleParts.join(';')}"` : '';
      const ownerName = (DEITY_MAP[c.deityId]?.name || '').split(',')[0].split(' ')[0];
      return `
        <div class="${cls}" data-hi="${i}" ${delayStyle}>
          <span class="card-corner tl"></span><span class="card-corner tr"></span>
          <span class="card-corner bl"></span><span class="card-corner br"></span>
          ${!c.isUlt ? `<button class="swap-mini" data-sw="${i}" title="Swap & Merge (1 AP)">⇄</button>` : ''}
          <div class="tarot-art">
            <img src="${skillArtFor(c.cardId, c.deityId)}" alt="" draggable="false" />
            <span class="tarot-crest" style="color:${el.color}">${elementIcon(c.element, 11)} ${c.type === 'heal' ? 'HEAL' : c.type === 'buff' ? 'WARD' : (c.target === 'all' ? 'AOE' : 'STRIKE')}</span>
            ${reactObj ? `<span class="tarot-react-pill" style="--react-col:${reactObj.col}">✦ ${reactObj.name}</span>` : (isAdvCard ? `<span class="tarot-adv-pill">${uiIcon('adv', 9)} ADV</span>` : '')}
            <span class="tarot-owner" style="--owner-col:${el.color}" title="${DEITY_MAP[c.deityId]?.name || ''}">
              <img src="${ASSETS['card_' + c.deityId]}" alt="${ownerName}" draggable="false" />
            </span>
            <span class="tarot-rank">${c.isUlt ? 'ULT' : ['I', 'II', 'III'][c.star - 1]}</span>
          </div>
          <div class="tarot-medallion">${skillEmblemSvg(c.type, c.target, c.isUlt)}</div>
          <div class="tarot-body">
            <div class="tarot-name">${c.name}</div>
            <div class="tarot-owner-name" style="color:${el.color}">${ownerName}</div>
            <span class="tarot-tag">${cardShortTag(c)}</span>
          </div>
        </div>
      `;
    }).join('');

    // Pointer-Event drag-to-merge (smooth on BOTH mouse & touch) + hover tooltip
    hr.querySelectorAll('.tarot-card').forEach(el => {
      const idx = +el.dataset.hi;
      el.addEventListener('pointerenter', () => {
        if (engine.phase === 'planning') {
          sfx.cardHover?.();
          const c = engine.hand[idx];
          engine.hoveredCard = c || null;
          showCardTooltip(c);
        }
      });
      el.addEventListener('pointerleave', () => {
        engine.hoveredCard = null;
        showCardTooltip(null);
      });

      el.addEventListener('pointerdown', (ev) => {
        if (ev.target.closest('.swap-mini') || engine.phase !== 'planning') return;
        const startX = ev.clientX, startY = ev.clientY;
        let dragged = false;
        let overIdx = null;
        let ghost = null;
        const targets = engine.getMergeTargets(idx);
        const srcCard = engine.hand[idx];
        const nextRoman = srcCard ? (['', 'II', 'III'][srcCard.star] || 'III') : 'II';

        const onMove = (me) => {
          if (!dragged && Math.hypot(me.clientX - startX, me.clientY - startY) > 12) {
            dragged = true;
            el.classList.add('dragging');
            showCardTooltip(null);
            // Spawn physical tilted drag ghost following pointer
            ghost = el.cloneNode(true);
            ghost.classList.remove('dragging', 'deal-in', 'merge-pop');
            ghost.classList.add('drag-ghost');
            ghost.style.left = `${me.clientX}px`;
            ghost.style.top = `${me.clientY}px`;
            document.body.appendChild(ghost);
            hr.querySelectorAll('.tarot-card').forEach(other => {
              if (targets.has(+other.dataset.hi)) {
                other.classList.add('merge-hint');
                if (!other.querySelector('.merge-badge')) {
                  const b = document.createElement('span');
                  b.className = 'merge-badge';
                  b.textContent = `MERGE → ${nextRoman}`;
                  other.appendChild(b);
                }
              }
            });
          }
          if (!dragged) return;
          if (ghost) {
            ghost.style.left = `${me.clientX}px`;
            ghost.style.top = `${me.clientY}px`;
          }
          const under = document.elementFromPoint(me.clientX, me.clientY)?.closest('.tarot-card');
          hr.querySelectorAll('.tarot-card').forEach(c => c.classList.remove('drag-over'));
          if (under && +under.dataset.hi !== idx) {
            overIdx = +under.dataset.hi;
            under.classList.add('drag-over');
          } else {
            overIdx = null;
          }
        };

        const onUp = () => {
          window.removeEventListener('pointermove', onMove);
          window.removeEventListener('pointerup', onUp);
          if (ghost) { ghost.remove(); ghost = null; }
          el.classList.remove('dragging');
          hr.querySelectorAll('.tarot-card').forEach(c => {
            c.classList.remove('drag-over', 'merge-hint');
            c.querySelector('.merge-badge')?.remove();
          });
          if (dragged) {
            if (overIdx !== null && overIdx !== idx) engine.moveHandCard(idx, overIdx);
          } else {
            engine.clickHandCard(idx);
          }
        };

        window.addEventListener('pointermove', onMove);
        window.addEventListener('pointerup', onUp);
      });
    });

    hr.querySelectorAll('.swap-mini').forEach(btn => btn.addEventListener('click', (ev) => {
      ev.stopPropagation();
      engine.toggleSwap(+btn.dataset.sw);
    }));

    document.getElementById('btnExecuteTurn').disabled = (engine.phase !== 'planning' || engine.queue.length === 0);
    const autoBtn = document.getElementById('btnAutoTurn');
    autoBtn.disabled = false;
    autoBtn.classList.toggle('auto-active', !!engine.autoMode);
    autoBtn.textContent = engine.autoMode ? 'Auto: ON' : 'Auto';
    const shufBtn = document.getElementById('btnShuffle');
    shufBtn.disabled = (engine.phase !== 'planning' || engine.shufflesLeft <= 0);
    shufBtn.textContent = engine.shufflesLeft > 0 ? 'Shuffle' : 'Used';
    updateCoachmark();
  }

  document.getElementById('btnExecuteTurn').addEventListener('click', () => { showCardTooltip(null); engine.executeTurn(); });
  document.getElementById('btnAutoTurn').addEventListener('click', () => engine.toggleAutoMode());
  document.getElementById('btnShuffle').addEventListener('click', () => engine.shuffleHand());
  const btnRetreatEl = document.getElementById('btnRetreat');
  if (btnRetreatEl) {
    btnRetreatEl.addEventListener('click', () => {
      engine.autoMode = false;
      clearTimeout(engine._autoTimer);
      openScreen(engine.mode === 'trial' ? 'trials' : 'map');
    });
  }
  document.getElementById('btnSpeed').addEventListener('click', () => {
    const next = engine.speed === 1 ? 2 : engine.speed === 2 ? 3 : 1;
    engine.setSpeed(next);
    updateSpeedBtn();
  });

  function showBattleReport(sum) {
    if (sum.mode === 'crypt') {
      showCardTooltip(null);
      completeCryptBattleAsync({
        won: sum.won,
        anyDied: sum.anyDied,
        cryptId: sum.cryptData?.cryptId || 'sun_king',
        tier: sum.cryptData?.tier || 1,
      }).finally(() => openScreen('trials'));
      return;
    }
    if (sum.mode === 'labyrinth') {
      showCardTooltip(null);
      const outcome = completeLabyrinthCombat({
        won: sum.won,
        allies: sum.allies,
        rounds: sum.rounds,
        node: sum.labyrinthNode,
      });
      if (outcome?.revivedByCurio) {
        showToast('Ankh of False Dawn shattered — Squad revived at 60% HP!');
      }
      openScreen('labyrinth');
      return;
    }
    // Play unseen Post-Battle Epilogue seamlessly before displaying Victory report
    if (sum.won && sum.mode === 'normal' && sum.stage && STORY_ACTS[sum.stage.id + '_post'] && !state.seenStories.includes(sum.stage.id + '_post')) {
      playStoryAct(sum.stage.id + '_post', {
        force: false,
        onDone: () => showBattleReport(sum),
      });
      return;
    }
    showCardTooltip(null);
    const label = sum.mode === 'trial' ? `FLOOR ${sum.trialFloor}` : `STAGE ${sum.stage.id}`;
    document.getElementById('repTitle').textContent = sum.won ? `Victory — ${label}` : `Defeat — ${label}`;

    // MVP deity HD splash backdrop framing inside Victory modal
    const mvp = [...sum.allies].sort((a, b) => (b.report.dmg + b.report.heal) - (a.report.dmg + a.report.heal))[0];
    const mvpBg = document.getElementById('repMvpBg');
    if (mvpBg) {
      mvpBg.style.backgroundImage = (sum.won && mvp) ? `url(${HD_DEITY_SPLASHES[mvp.id] || ASSETS['card_' + mvp.id]})` : 'none';
      mvpBg.style.opacity = sum.won ? '0.26' : '0';
    }

    // Staggered 1-by-1 star slam with chime SFX (custom SVG gilded stars)
    const starsEl = document.getElementById('repStars');
    if (sum.won) {
      starsEl.innerHTML = [0, 1, 2].map(i =>
        `<span class="rep-star ${i < sum.stars ? 'lit' : 'dim'}" style="animation-delay:${i * 150}ms">${starIcon(24, i < sum.stars)}</span>`
      ).join('');
      for (let i = 0; i < sum.stars; i++) {
        setTimeout(() => sfx.starSlam(i), 140 + i * 150);
      }
    } else {
      starsEl.innerHTML = '<span class="rep-defeat-tag">THE SUN WILL RISE AGAIN</span>';
    }

    const repSubEl = document.getElementById('repSub');
    if (sum.won) {
      const amberSvg = `<svg viewBox="0 0 24 24" width="14" height="14" style="display:inline-block;flex-shrink:0" aria-hidden="true"><polygon points="12,1.5 21,9 17.5,22 6.5,22 3,9" fill="#f6b942" stroke="#fff4cc" stroke-width="1.2"/><polygon points="12,4 17,9.5 12,19 7,9.5" fill="rgba(255,250,224,0.36)"/></svg>`;
      const chips = [
        `<span class="rep-rew-chip"><img src="${ASSETS.ico_gold}" alt="" /><b>+${sum.rewards.gold.toLocaleString()}</b><span>Gold</span></span>`,
        `<span class="rep-rew-chip"><img src="${ASSETS.ico_dust}" alt="" /><b>+${sum.rewards.dust.toLocaleString()}</b><span>Essence</span></span>`,
      ];
      if (sum.rewards.ankh) {
        chips.push(`<span class="rep-rew-chip"><img src="${ASSETS.ico_ankh}" alt="" /><b>+${sum.rewards.ankh}</b><span>Ankh</span></span>`);
      }
      if (sum.rewards.amber) {
        chips.push(`<span class="rep-rew-chip amber">${amberSvg}<b>+${sum.rewards.amber}</b><span>Amber</span></span>`);
      }
      if (sum.rewards.canopicDrop) {
        const cDrop = sum.rewards.canopicDrop;
        const relicArt = ASSETS[canopicPieceArtKey(cDrop.setId, cDrop.slot)] || ASSETS[CANOPIC_SET_MAP[cDrop.setId]?.art] || '';
        const imgTag = relicArt ? `<img src="${relicArt}" class="rep-relic-ico" alt="" />` : '★ ';
        chips.push(`<span class="rep-rew-chip relic">${imgTag}${CANOPIC_SET_MAP[cDrop.setId]?.short || ''} ${cDrop.slot.toUpperCase()}</span>`);
      }
      repSubEl.innerHTML = `
        <div class="rep-meta-line">CLEARED IN ${sum.rounds} ROUND${sum.rounds === 1 ? '' : 'S'} • ${sum.anyDied ? 'ALLY FALLEN' : 'NO DEATHS'}</div>
        <div class="rep-reward-strip">${chips.join('')}</div>
      `;
    } else {
      repSubEl.innerHTML = '<div class="rep-meta-line defeat">Your squad fell before the enemy could be vanquished.</div>';
    }

    const tipEl = document.getElementById('repTip');
    const rosterBtn = document.getElementById('btnRepRoster');
    if (tipEl && rosterBtn) {
      if (!sum.won) {
        const lowest = [...sum.allies].sort((a, b) => a.o.lvl - b.o.lvl)[0];
        tipEl.style.display = 'block';
        tipEl.textContent = `Tactical Tip: Try ascending ${lowest ? lowest.d.name.split(',')[0] : 'your Netjer'}'s level/Insight, merging matching Tarot cards to ★2/★3, or exploiting Elemental Advantage (+30% DMG & Break).`;
        rosterBtn.style.display = 'inline-flex';
        rosterBtn.onclick = () => {
          document.getElementById('reportOverlay').classList.remove('show');
          openScreen('roster');
        };
      } else {
        tipEl.style.display = 'none';
        rosterBtn.style.display = 'none';
      }
    }

    const maxStat = Math.max(1, ...sum.allies.map(a => Math.max(a.report.dmg, a.report.heal, a.report.taken)));
    document.getElementById('repBars').innerHTML = sum.allies.map(a => {
      const isMvp = sum.won && mvp && a.id === mvp.id;
      const el = ELEMENTS[a.d.element] || ELEMENTS.sun;
      return `
      <div class="rep-ally-card ${isMvp ? 'is-mvp' : ''}">
        <div class="rep-ally-head">
          <div class="rep-ally-id">
            <img src="${ASSETS['card_' + a.id]}" class="rep-ally-thumb" alt="" />
            <div>
              <div class="rep-ally-name">${a.d.name}</div>
              <div class="rep-ally-sub" style="color:${el.color}">${elementIcon(a.d.element, 11)} ${el.label} • ${a.d.role}</div>
            </div>
          </div>
          ${isMvp ? `<span class="mvp-crown-pill">${uiIcon('boss', 11)} MVP</span>` : ''}
        </div>
        <div class="rep-metrics">
          <div class="rep-row"><span>DMG</span><div class="rep-track"><i style="width:${(a.report.dmg / maxStat) * 100}%;background:linear-gradient(90deg,#dc6551,#f59a86)"></i></div><span class="rep-num">${a.report.dmg.toLocaleString()}</span></div>
          <div class="rep-row"><span>HEAL</span><div class="rep-track"><i style="width:${(a.report.heal / maxStat) * 100}%;background:linear-gradient(90deg,#2bb3a9,#7eeae1)"></i></div><span class="rep-num">${a.report.heal.toLocaleString()}</span></div>
          <div class="rep-row"><span>TAKEN</span><div class="rep-track"><i style="width:${(a.report.taken / maxStat) * 100}%;background:linear-gradient(90deg,#b88328,#f6d57a)"></i></div><span class="rep-num">${a.report.taken.toLocaleString()}</span></div>
        </div>
      </div>
    `;
    }).join('');

    const btnNext = document.getElementById('btnRepNext');
    if (sum.mode === 'trial') {
      const cKey = engine.trialConstellation || 'sah';
      const nextFl = (sum.trialFloor || 1) + 1;
      btnNext.style.display = (sum.won && nextFl <= TRIAL_FLOORS.length) ? 'inline-flex' : 'none';
      btnNext.textContent = `Star ${nextFl} →`;
      btnNext.onclick = () => {
        document.getElementById('reportOverlay').classList.remove('show');
        state.selectedTrialFloor = nextFl; saveState();
        engine.start('trial', { mode: 'trial', floor: nextFl, constellation: cKey });
      };
      document.getElementById('btnRepRetry').onclick = () => {
        document.getElementById('reportOverlay').classList.remove('show');
        engine.start('trial', { mode: 'trial', floor: sum.trialFloor, constellation: cKey });
      };
    } else {
      const nextIdx = STAGES.findIndex(s => s.id === sum.stage.id) + 1;
      btnNext.style.display = (sum.won && nextIdx < STAGES.length) ? 'inline-flex' : 'none';
      btnNext.textContent = 'Next Stage →';
      btnNext.onclick = () => {
        document.getElementById('reportOverlay').classList.remove('show');
        state.selectedStage = STAGES[nextIdx].id; saveState();
        playStoryIfUnseen(state.selectedStage, () => engine.start(state.selectedStage, { mode: sum.mode }));
      };
      document.getElementById('btnRepRetry').onclick = () => {
        document.getElementById('reportOverlay').classList.remove('show');
        engine.start(sum.stage.id, { mode: sum.mode });
      };
    }

    document.getElementById('btnRepHub').onclick = () => {
      document.getElementById('reportOverlay').classList.remove('show');
      openScreen(sum.mode === 'trial' ? 'trials' : 'hub');
    };
    updateCurrencies();
    document.getElementById('reportOverlay').classList.add('show');
  }

  /* =========================================================
     4. SUMMON HALL (POSTER-GRADE + FEATURED SELECTOR + BEGINNER BONUS)
  ========================================================= */
  function renderSummonHall() {
    if (typeof window !== 'undefined' && window.__raReactSummon) {
      window.__raNotifyState?.();
      return;
    }
    const featSplash = HD_DEITY_SPLASHES[state.featuredTarget] || ASSETS.splash_ra;
    const splashMap = {
      featured: featSplash,
      permanent: ASSETS.splash_anubis,
      weapons: ASSETS.splash_weapons,
      scrolls: ASSETS.splash_scrolls,
    };

    const rail = document.getElementById('bannerRail');
    rail.innerHTML = BANNERS.map(raw => {
      const b = getBanner(raw.id);
      return `
        <button class="banner-pill ${state.selectedBanner === b.id ? 'active' : ''}" data-bnr="${b.id}" style="background-image:url(${splashMap[b.id]})">
          <span class="bp-inner">
            <span class="bp-tag">${b.tag}</span>
            <strong>${b.name}</strong>
          </span>
        </button>
      `;
    }).join('');
    rail.querySelectorAll('button').forEach(btn => btn.addEventListener('click', () => {
      state.selectedBanner = btn.dataset.bnr; renderSummonHall();
    }));

    const b = getBanner(state.selectedBanner), pt = state.pity[b.id];
    const splashBgEl = document.getElementById('summonSplashBg');
    splashBgEl.classList.toggle('relic-mode', b.id === 'weapons' || b.id === 'scrolls');
    const nextSplash = splashMap[b.id];
    if (splashBgEl.dataset.curSplash !== nextSplash) {
      splashBgEl.dataset.curSplash = nextSplash;
      splashBgEl.style.backgroundImage = `url(${nextSplash})`;
      splashBgEl.classList.remove('splash-fade');
      void splashBgEl.offsetWidth;
      splashBgEl.classList.add('splash-fade');
      const ed = document.querySelector('.banner-editorial-float');
      if (ed) { ed.classList.remove('editorial-slide'); void ed.offsetWidth; ed.classList.add('editorial-slide'); }
    }
    document.getElementById('bnrKicker').textContent = b.sub;
    document.getElementById('bnrTitle').textContent = b.name;
    document.getElementById('bnrDesc').textContent = b.desc;
    document.getElementById('bnrEpicPity').textContent = `${pt.epic}/${GACHA_BALANCE.epicPity}`;
    document.getElementById('bnrHardPity').textContent = `${pt.hard}/${GACHA_BALANCE.hardPity}`;
    const pityFill = document.getElementById('bnrPityFill');
    pityFill.style.width = `${Math.min(100, (pt.hard / GACHA_BALANCE.hardPity) * 100)}%`;
    pityFill.classList.toggle('soft-pity', pt.hard >= GACHA_BALANCE.softPity);
    document.getElementById('bnrGuarWrap').style.display = b.id === 'featured' ? 'inline' : 'none';
    document.getElementById('bnrGuarSep').style.display = b.id === 'featured' ? 'inline' : 'none';
    const targetName = (DEITY_MAP[state.featuredTarget]?.name || 'RA').split(',')[0].toUpperCase();
    document.getElementById('bnrGuarVal').textContent = pt.guaranteed ? `GUARANTEED ${targetName}` : '50/50';

    // Featured target picker (Ra / Anubis / Horus)
    const fp = document.getElementById('featuredPicker');
    fp.style.display = b.id === 'featured' ? 'inline-flex' : 'none';
    fp.querySelectorAll('.fp-chip').forEach(c => {
      c.classList.toggle('active', c.dataset.ft === state.featuredTarget);
      c.onclick = () => { state.featuredTarget = c.dataset.ft; saveState(); renderSummonHall(); };
    });

    // Beginner 10-Pull Selector button
    const selBtn = document.getElementById('btnBeginnerSelector');
    selBtn.style.display = canClaimBeginnerSelector() ? 'flex' : 'none';

    const sw = document.getElementById('relicSwitcher');
    if (b.id === 'weapons' || b.id === 'scrolls') {
      sw.style.display = 'flex';
      const list = b.id === 'weapons' ? [...WEAPONS].reverse() : [...SCROLLS].reverse();
      const curId = b.id === 'weapons' ? selectedWeaponPreview : selectedScrollPreview;
      const cur = list.find(x => x.id === curId) || list[0];
      // Dynamically switch the full-bleed banner splash to the selected Weapon/Scroll splash!
      if (ASSETS['splash_' + cur.id]) {
        const rUrl = ASSETS['splash_' + cur.id];
        if (splashBgEl.dataset.curSplash !== rUrl) {
          splashBgEl.dataset.curSplash = rUrl;
          splashBgEl.style.backgroundImage = `url(${rUrl})`;
          splashBgEl.classList.remove('splash-fade');
          void splashBgEl.offsetWidth;
          splashBgEl.classList.add('splash-fade');
        }
      }
      const tabsEl = document.getElementById('relicTabs');
      tabsEl.innerHTML = list.map(it => `<button class="relic-tab ${it.id === cur.id ? 'active' : ''}" data-rid="${it.id}" title="${it.name}"><img src="${ASSETS[it.art]}" alt="" /></button>`).join('');
      tabsEl.querySelectorAll('button').forEach(btn => btn.addEventListener('click', () => {
        if (b.id === 'weapons') selectedWeaponPreview = btn.dataset.rid;
        else selectedScrollPreview = btn.dataset.rid;
        renderSummonHall();
      }));
      const col = rarityColor(cur.rarity);
      document.getElementById('relicFocus').innerHTML = `
        <img src="${ASSETS[cur.art]}" alt="" />
        <div>
          <div style="font-size:10px;font-weight:700;letter-spacing:0.12em;color:${col}">${RARITY[cur.rarity].label}${cur.sigFor ? ` • Signature: ${DEITY_MAP[cur.sigFor].name}` : ''}</div>
          <div style="font-family:var(--font-display);font-size:18px;font-weight:700;color:var(--ivory)">${cur.name}</div>
          <div style="font-size:11.5px;color:var(--ivory-soft);margin-top:2px">${cur.desc}${cur.sigDesc ? ` <span style="color:var(--gold-bright)">${cur.sigDesc}</span>` : ''}</div>
        </div>
      `;
    } else {
      sw.style.display = 'none';
    }

    document.getElementById('cost1').innerHTML = (b.usesAnkh && state.ankh >= 1)
      ? `<img src="${ASSETS.ico_ankh}" class="cur-img sm"/> 1 Ankh`
      : `<img src="${ASSETS.ico_gold}" class="cur-img sm"/> ${b.costGold} Gold`;
    document.getElementById('cost10').innerHTML = (b.usesAnkh && state.ankh >= 10)
      ? `<img src="${ASSETS.ico_ankh}" class="cur-img sm"/> 10 Ankh`
      : `<img src="${ASSETS.ico_gold}" class="cur-img sm"/> ${(b.costGold * 10).toLocaleString()} Gold`;
    document.getElementById('btnPull1').disabled = !canPull(b, 1);
    document.getElementById('btnPull10').disabled = !canPull(b, 10);
  }

  document.getElementById('btnBeginnerSelector')?.addEventListener('click', () => {
    const grid = document.getElementById('selectorGrid');
    grid.innerHTML = DEITIES.map(d => `
      <button class="sel-card" data-did="${d.id}">
        <img src="${ASSETS['card_' + d.id]}" alt="" />
        <strong style="font-family:var(--font-display);font-size:16px">${d.name.split(',')[0]}</strong>
        <span style="font-size:10px;color:${rarityColor(d.rarity)}">${RARITY[d.rarity].label}</span>
      </button>
    `).join('');
    grid.querySelectorAll('.sel-card').forEach(btn => btn.onclick = () => {
      const got = claimBeginnerSelector(btn.dataset.did);
      if (!got) return;
      document.getElementById('selectorOverlay').classList.remove('show');
      sfx.reveal('mythic');
      updateCurrencies();
      renderSummonHall();
    });
    document.getElementById('selectorOverlay').classList.add('show');
  });
  document.getElementById('btnCloseSelector').addEventListener('click', () => document.getElementById('selectorOverlay').classList.remove('show'));

  /* =========================================================
     5. SPOTLIGHT REVEAL (3-BEAT LEGENDARY/MYTHIC + FAKEOUT) & SUMMARY
  ========================================================= */
  let dramaTimers = [];
  let dramaInProgress = false;
  let spotFxRaf = null;
  let spotParticles = [];
  let stopDramaCanvas = null;

  function clearDramaTimers() {
    dramaTimers.forEach(id => clearTimeout(id));
    dramaTimers = [];
    dramaInProgress = false;
    if (stopDramaCanvas) { stopDramaCanvas(); stopDramaCanvas = null; }
  }

  function stopSpotlightFx() {
    if (spotFxRaf) { cancelAnimationFrame(spotFxRaf); spotFxRaf = null; }
    spotParticles = [];
    const cv = document.getElementById('spotlightFxCanvas');
    if (cv) {
      const cx = cv.getContext('2d');
      cx.clearRect(0, 0, cv.width, cv.height);
    }
  }

  function burstSpotlightEmbers(isMythic) {
    const cv = document.getElementById('spotlightFxCanvas');
    if (!cv) return;
    const r = cv.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    cv.width = Math.max(300, Math.round(r.width * dpr));
    cv.height = Math.max(200, Math.round(r.height * dpr));
    const cx = cv.getContext('2d');
    cx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const W = r.width, H = r.height;
    const cols = isMythic
      ? ['#fff2cc', '#f0c45c', '#e65a44', '#c99a42']
      : ['#fff6dc', '#f5d27a', '#c99a42', '#e8b954'];
    spotParticles = Array.from({ length: isMythic ? 72 : 52 }, () => {
      const ang = Math.random() * Math.PI * 2;
      const spd = 90 + Math.random() * 440;
      return {
        x: W * 0.5, y: H * 0.48,
        vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd - 40,
        size: 1.8 + Math.random() * 4.2,
        life: 0.75 + Math.random() * 0.9,
        maxLife: 1.4,
        col: cols[Math.floor(Math.random() * cols.length)],
        rot: Math.random() * Math.PI,
      };
    });
    let last = performance.now();
    const tick = (now) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      cx.clearRect(0, 0, W, H);
      let alive = 0;
      for (const pt of spotParticles) {
        pt.life -= dt;
        if (pt.life <= 0) continue;
        alive++;
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        pt.vx *= 0.965;
        pt.vy = pt.vy * 0.965 + 115 * dt;
        const a = Math.max(0, Math.min(1, pt.life / 0.65));
        cx.save();
        cx.globalAlpha = a;
        cx.translate(pt.x, pt.y);
        cx.rotate(pt.rot + pt.life * 3);
        cx.fillStyle = pt.col;
        cx.shadowColor = pt.col;
        cx.shadowBlur = 10;
        cx.beginPath();
        cx.moveTo(0, -pt.size);
        cx.lineTo(pt.size * 0.65, 0);
        cx.lineTo(0, pt.size);
        cx.lineTo(-pt.size * 0.65, 0);
        cx.closePath();
        cx.fill();
        cx.restore();
      }
      if (alive > 0) spotFxRaf = requestAnimationFrame(tick);
      else spotFxRaf = null;
    };
    if (spotFxRaf) cancelAnimationFrame(spotFxRaf);
    spotFxRaf = requestAnimationFrame(tick);
  }

  function startOneByOneReveal() { revealIdx = 0; showRevealStep(); }

  function completeSpotlightReveal(p, isHighTier) {
    const ov = document.getElementById('spotlightOverlay');
    const bgEl = document.getElementById('spotlightBg');
    const drama = document.getElementById('spotlightDrama');
    const info = document.getElementById('spotlightInfo');
    const isMythic = p.rarity === 'mythic';
    clearDramaTimers();
    drama.classList.remove('phase-fakeout', 'phase-sigil', 'phase-silhouette');
    if (isHighTier) {
      drama.classList.add('phase-burst');
      ov.classList.remove('spot-shake');
      void ov.offsetWidth;
      ov.classList.add('spot-shake');
      burstSpotlightEmbers(isMythic);
      sfx.mythicBurst(isMythic);
      const tEnd = setTimeout(() => drama.classList.remove('active', 'phase-burst', 'tier-mythic', 'tier-legendary'), 920);
      dramaTimers.push(tEnd);
    } else {
      drama.classList.remove('active', 'phase-burst', 'tier-mythic', 'tier-legendary');
      sfx.reveal(p.rarity);
    }
    bgEl.classList.remove('silhouette-mode', 'anim');
    void bgEl.offsetWidth;
    bgEl.classList.add('anim');
    info.classList.remove('hidden-for-drama');
    // Staggered star slam animation
    const starsEl = document.getElementById('spotlightStars');
    const starCount = p.rarity === 'mythic' ? 5 : p.rarity === 'legendary' ? 5 : p.rarity === 'epic' ? 4 : 3;
    starsEl.innerHTML = Array.from({ length: starCount }, (_, idx) =>
      `<span class="spot-star-pop" style="animation-delay:${idx * 75}ms">★</span>`
    ).join('');
  }

  function showRevealStep() {
    clearDramaTimers();
    stopSpotlightFx();
    const ov = document.getElementById('spotlightOverlay');
    if (revealIdx >= pendingPulls.length) {
      ov.classList.remove('show', 'spot-shake');
      if (pendingPulls.length > 1) openSummaryStrip();
      return;
    }
    const p = pendingPulls[revealIdx];
    const col = rarityColor(p.rarity);
    const bgEl = document.getElementById('spotlightBg');
    const relicWrap = document.getElementById('spotlightRelicWrap');
    const fakeEl = document.getElementById('spotlightFakeout');
    const drama = document.getElementById('spotlightDrama');
    const info = document.getElementById('spotlightInfo');
    const isHighTier = p.rarity === 'legendary' || p.rarity === 'mythic';
    const isMythic = p.rarity === 'mythic';

    bgEl.classList.remove('anim', 'blurred-ambient', 'relic-mode', 'silhouette-mode');
    if (p.kind !== 'deity') bgEl.classList.add('relic-mode');

    const rfx = getNetjerRevealFx(p.kind === 'deity' ? p.item.id : null, p.rarity);
    // Permanently hide the cheap floating orange "Seal Shattered" pill
    fakeEl.style.display = 'none';

    const quoteTxt = p.kind === 'deity' ? `"${p.item.quotes[0]}"` : p.item.desc;
    if (p.kind === 'deity') {
      bgEl.style.backgroundImage = `url(${HD_DEITY_SPLASHES[p.item.id] || ASSETS['card_' + p.item.id]})`;
      relicWrap.style.display = 'none';
      document.getElementById('spotlightRarity').innerHTML = `${RARITY[p.rarity].label} Netjer • ${elementIcon(p.item.element, 13)} ${ELEMENTS[p.item.element].label}`;
      document.getElementById('spotlightSub').textContent = quoteTxt;
    } else {
      const relicSplash = ASSETS['splash_' + p.item.id];
      if (relicSplash) {
        bgEl.style.backgroundImage = `url(${relicSplash})`;
        relicWrap.style.display = 'none';
      } else {
        bgEl.style.backgroundImage = `url(${p.kind === 'weapon' ? ASSETS.splash_weapons : ASSETS.splash_scrolls})`;
        relicWrap.style.display = 'grid';
        document.getElementById('spotlightRelicImg').src = ASSETS[p.item.art];
      }
      document.getElementById('spotlightRarity').textContent = `${RARITY[p.rarity].label} ${p.kind === 'weapon' ? 'Sacred Weapon' : 'Divine Scroll'}`;
      document.getElementById('spotlightSub').textContent = quoteTxt;
    }

    document.getElementById('spotlightBeam').style.background = `linear-gradient(180deg, transparent, ${col}, transparent)`;
    document.getElementById('spotlightRarity').style.color = col;
    document.getElementById('spotlightName').textContent = p.item.name;
    document.getElementById('spotlightCounter').textContent = `${revealIdx + 1} / ${pendingPulls.length}`;

    const badge = document.getElementById('spotlightBadge');
    if (p.isNew) { badge.style.display = 'inline-block'; badge.textContent = 'NEW'; }
    else if (p.up) { badge.style.display = 'inline-block'; badge.textContent = p.kind === 'deity' ? '★ ASCENDED' : (p.kind === 'weapon' ? 'REFINE +' : 'LV UP'); }
    else { badge.style.display = 'none'; }

    ov.classList.add('show');

    // Trigger custom procedural Canvas reveal right on Legendary/Mythic pulls!
    if (isHighTier) {
      dramaInProgress = true;
      info.classList.add('hidden-for-drama');
      bgEl.classList.add('silhouette-mode');
      drama.className = `spotlight-drama active custom-canvas ${isMythic ? 'tier-mythic' : 'tier-legendary'} sigil-${rfx.sigil}`;
      drama.style.setProperty('--drama-col', rfx.primary);
      drama.style.setProperty('--drama-col-2', rfx.secondary);
      drama.style.setProperty('--drama-glow', rfx.glow);
      drama.style.background = 'transparent';
      const glyphHtml = Array.from(rfx.hieroglyphs)
        .map((ch, idx) => ch === ' '
          ? '<span class="hiero-space"> </span>'
          : `<span class="hiero-char" style="animation-delay:${idx * 55}ms">${ch}</span>`)
        .join('');
      document.getElementById('dramaQuote').innerHTML = `<span class="drama-hiero">${glyphHtml}</span><span class="drama-en">${quoteTxt}</span>`;
      document.getElementById('dramaSealLabel').textContent = rfx.sealTitle;

      stopDramaCanvas = startNetjerRevealCanvas(
        document.getElementById('spotlightFxCanvas'),
        p.kind === 'deity' ? p.item.id : null,
        p.rarity,
      );

      drama.classList.add('phase-sigil', 'phase-silhouette');
      sfx.silhouetteHum(isMythic);
      dramaTimers.push(setTimeout(() => {
        completeSpotlightReveal(p, true);
      }, 1150));
    } else {
      completeSpotlightReveal(p, false);
    }
  }

  document.getElementById('spotlightOverlay').addEventListener('click', (e) => {
    if (e.target.closest('#btnSkipReveal')) return;
    if (dramaInProgress) {
      const p = pendingPulls[revealIdx];
      if (p) completeSpotlightReveal(p, p.rarity === 'legendary' || p.rarity === 'mythic');
      return;
    }
    revealIdx++; showRevealStep();
  });
  document.getElementById('btnSkipReveal').addEventListener('click', (e) => {
    e.stopPropagation();
    clearDramaTimers();
    stopSpotlightFx();
    document.getElementById('spotlightOverlay').classList.remove('show', 'spot-shake');
    openSummaryStrip();
  });

  function openSummaryStrip() {
    const grid = document.getElementById('cartoucheGrid');
    grid.className = 'summary-strip' + (pendingPulls.length === 1 ? ' single' : '');
    let totalScarab = 0, totalUps = 0;
    grid.innerHTML = pendingPulls.map((p, idx) => {
      const imgSrc = p.kind === 'deity' ? ASSETS['card_' + p.item.id] : ASSETS[p.item.art];
      const isDupe = !p.isNew;
      const isOverflow = isDupe && !p.up;
      const dustVal = typeof p.dust === 'number' ? p.dust : (RARITY[p.rarity]?.dust || 5);
      const tag = p.isNew
        ? '<span class="c-badge">NEW</span>'
        : (p.up
          ? `<span class="c-badge up">${p.kind === 'deity' ? '★ UP' : '+1'}</span>`
          : '<span class="c-badge converted">MAX</span>');
      const starCount = p.rarity === 'mythic' ? 5 : p.rarity === 'legendary' ? 5 : p.rarity === 'epic' ? 4 : 3;
      const el = p.kind === 'deity' ? ELEMENTS[p.item.element] : null;
      const dealDelay = idx * 60;
      const convertDelay = dealDelay + 280;
      if (isDupe) {
        totalScarab += dustVal;
        if (p.up) totalUps++;
      }
      const isHighWin = p.rarity === 'legendary' || p.rarity === 'mythic';
      const fireFx = isHighWin ? `
        <span class="sum-fire-border" aria-hidden="true"></span>
        <span class="sum-embers" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i><i></i></span>
      ` : '';
      const dupeFx = isDupe ? `
        <span class="sum-convert-flash" style="animation-delay:${convertDelay}ms"></span>
        <div class="sum-dust-pill ${isOverflow ? 'is-overflow' : ''}" style="animation-delay:${convertDelay}ms" title="Converted to +${dustVal} Scarab Shards">
          <img src="${ASSETS.ico_scarab}" alt="" class="sum-dust-ico" />
          <span class="sum-dust-amt">+${dustVal}</span>
        </div>
      ` : '';
      return `
        <div class="sum-card sum-deal r-${p.rarity} ${p.kind !== 'deity' ? 'is-item' : ''} ${isDupe ? 'is-dupe' : ''} ${isOverflow ? 'is-overflow' : ''}" style="animation-delay:${dealDelay}ms">
          ${fireFx}
          <span class="card-corner tl"></span><span class="card-corner tr"></span>
          <span class="card-corner bl"></span><span class="card-corner br"></span>
          ${el ? `<span class="sum-el" style="color:${el.color}">${elementIcon(p.item.element, 14)}</span>` : ''}
          ${tag}
          <img src="${imgSrc}" alt="" />
          ${dupeFx}
          <div class="sum-foot">
            <div class="sum-stars" style="color:${rarityColor(p.rarity)}">${'★'.repeat(starCount)}</div>
            <div class="sum-rarity" style="color:${rarityColor(p.rarity)}">${RARITY[p.rarity].label}</div>
            <div class="sum-name">${p.item.name}</div>
          </div>
        </div>
      `;
    }).join('');
    const bonusBar = document.getElementById('summaryBonusBar');
    if (bonusBar) {
      if (totalScarab > 0 || totalUps > 0) {
        bonusBar.style.display = 'flex';
        bonusBar.innerHTML = `
          <span class="micro-label">DUPLICATE CONVERSION BONUS</span>
          <span class="cost-inline"><img src="${ASSETS.ico_scarab}" class="cur-img sm"/> +${totalScarab} Scarab Shards</span>
          ${totalUps > 0 ? `<span class="bonus-up-pill">★ ${totalUps} Ascension / Refine Upgrade${totalUps > 1 ? 's' : ''}</span>` : ''}
        `;
      } else {
        bonusBar.style.display = 'none';
      }
    }
    const ag = document.getElementById('btnPullAgain');
    ag.style.display = canPull(getBanner(state.selectedBanner), lastPullN) ? 'inline-flex' : 'none';
    ag.textContent = `Invoke ×${lastPullN}`;
    document.getElementById('revealOverlay').classList.add('show');
  }

  async function triggerSummon(n, opts = {}) {
    sfx.unlock();
    let res = null;
    if (typeof window !== 'undefined' && window.__raSignedIn) {
      try {
        const resp = await fetch('/api/summon', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            bannerId: state.selectedBanner,
            count: n,
            featuredTarget: state.featuredTarget,
            fallbackState: state,
          }),
        });
        const data = await resp.json();
        if (resp.ok && data?.state && Array.isArray(data?.results)) {
          localStorage.setItem(SAVE_KEY, JSON.stringify(data.state));
          loadState();
          saveState();
          const highest = data.results.reduce((best, p) => (RARITY[p.rarity].order > RARITY[best].order ? p.rarity : best), 'common');
          res = { pulls: data.results, highest };
        }
      } catch {
        // Fallback to local roller if offline
      }
    }
    if (!res) res = performSummon(state.selectedBanner, n, opts);
    if (!res) return;
    lastPullN = n;
    pendingPulls = res.pulls;
    updateCurrencies(); renderSummonHall();
    if (state.cutscenesOn) cutscene.play(res.highest, () => startOneByOneReveal());
    else startOneByOneReveal();
  }

  document.getElementById('btnPull1')?.addEventListener('click', () => triggerSummon(1));
  document.getElementById('btnPull10')?.addEventListener('click', () => triggerSummon(10));
  document.getElementById('btnCloseReveal').addEventListener('click', () => document.getElementById('revealOverlay').classList.remove('show'));
  document.getElementById('btnPullAgain').addEventListener('click', () => {
    document.getElementById('revealOverlay').classList.remove('show');
    if (window.__raRequestPull) window.__raRequestPull(lastPullN);
    else triggerSummon(lastPullN);
  });

  document.getElementById('btnCloseDetails')?.addEventListener('click', () => document.getElementById('detailsOverlay').classList.remove('show'));

  /* =========================================================
     6. RESONATORS (CLEAN RAIL + SEKHEM + GIZA PYRAMID + ARSENAL)
  ========================================================= */
  function renderRoster() {
    if (typeof window !== 'undefined' && window.__raReactRoster) {
      window.__raNotifyState?.();
      return;
    }
    const ownedCount = DEITIES.filter(d => !!state.deities[d.id]).length;
    const ocEl = document.getElementById('rosterOwnedCount');
    if (ocEl) ocEl.textContent = `${ownedCount} / ${DEITIES.length}`;

    const list = document.getElementById('rosterList');
    const prevListScroll = list ? list.scrollTop : 0;
    list.innerHTML = DEITIES.map(d => {
      const o = state.deities[d.id], el = ELEMENTS[d.element];
      const sek = o ? calcSekhem(d.id) : 0;
      const hasDupe = o && (o.dups || 0) > 0 && (o.pyramidTier || 0) < 5;
      return `
        <div class="deity-row ${state.selectedDeity === d.id ? 'selected' : ''} ${o ? '' : 'locked'}" data-did="${d.id}">
          <img src="${ASSETS['card_' + d.id]}" alt="" />
          <div style="flex:1;min-width:0">
            <div class="roster-row-name">${d.name}</div>
            <div class="roster-row-sub"><span style="color:${el.color}">${elementIcon(d.element, 12)}</span> ${el.label} • ${o ? `Lv.${o.lvl}${o.insight ? ` I${o.insight}` : ''}` : 'Locked'}</div>
            ${o ? `<div class="roster-row-sekhem">${sekhemIcon(11)} ${sek.toLocaleString()}</div>` : ''}
          </div>
          ${hasDupe ? `<span class="dupe-pip" title="${o.dups} Duplicate Cartouche(s) ready to feed">+${o.dups}</span>` : ''}
        </div>
      `;
    }).join('');
    list.querySelectorAll('.deity-row').forEach(r => r.addEventListener('click', () => {
      state.selectedDeity = r.dataset.did;
      selectedPyramidTier = null;
      selectedWeaponId = null;
      weaponEnhanceMode = false;
      selectedScrollId = null;
      scrollEnhanceMode = false;
      selectedCanopicUid = null;
      canopicEnhanceMode = false;
      renderRoster();
    }));
    if (list) list.scrollTop = prevListScroll;

    const d = DEITY_MAP[state.selectedDeity], o = state.deities[d.id], el = ELEMENTS[d.element];
    const rosterScreenEl = document.getElementById('screen-roster');
    if (rosterScreenEl) rosterScreenEl.style.setProperty('--deity-accent', el.color);
    const backdrop = document.getElementById('rosterBackdrop');
    if (backdrop) {
      const nextBg = HD_DEITY_SPLASHES[d.id] || ASSETS['card_' + d.id];
      if (backdrop.dataset.curBg !== nextBg) {
        backdrop.dataset.curBg = nextBg;
        backdrop.style.backgroundImage = `url(${nextBg})`;
        backdrop.classList.remove('splash-fade');
        void backdrop.offsetWidth;
        backdrop.classList.add('splash-fade');
      }
    }

    const det = document.getElementById('deityDetail');
    const prevDetScroll = det ? det.scrollTop : 0;
    const prevVaultScroll = document.getElementById('canopicPick')?.scrollTop || 0;
    const prevWpnScroll = document.getElementById('wpnPick')?.scrollTop || 0;
    const prevScrScroll = document.getElementById('scrPick')?.scrollTop || 0;
    const viewKey = `${state.selectedDeity}|${rosterSubTab}|${rosterSubTab === 'gear' ? arsenalTab : ''}`;
    const shouldAnimate = viewKey !== lastRosterViewKey;
    lastRosterViewKey = viewKey;
    const animCls = shouldAnimate ? 'editorial-slide' : '';
    const canFeedCount = o && (o.pyramidTier || 0) < 5 ? (o.dups || 0) : 0;
  const pieceArtFor = (setId, slotId) => {
    const k = canopicPieceArtKey(setId, slotId);
    if (ASSETS[k]) return ASSETS[k];
    const sInfo = CANOPIC_SET_MAP[setId];
    return sInfo && ASSETS[sInfo.art] ? ASSETS[sInfo.art] : null;
  };
    const tabsHtml = `
      <div class="subtab-bar">
        <button class="subtab-btn ${rosterSubTab === 'overview' ? 'active' : ''}" data-rtab="overview">Overview</button>
        <button class="subtab-btn ${rosterSubTab === 'pyramid' ? 'active' : ''}" data-rtab="pyramid">Pyramid${canFeedCount > 0 ? `<span class="tab-badge">${canFeedCount}</span>` : ''}</button>
        <button class="subtab-btn ${rosterSubTab === 'cards' ? 'active' : ''}" data-rtab="cards">Incantations</button>
        <button class="subtab-btn ${rosterSubTab === 'gear' ? 'active' : ''}" data-rtab="gear">Arsenal</button>
      </div>
    `;

    let bodyHtml = '';
    if (rosterSubTab === 'overview') {
      const st = calcDeityStats(d.id);
      const sek = o ? calcSekhem(d.id) : 0;
      const inSq = state.squad.includes(d.id), isFav = state.favoriteDeity === d.id;
      const dustCost = o ? DEITY_LEVEL.dustCost(o.lvl) : 0;
      const atCap = o && o.lvl >= st.lvlCap;
      const curIns = o ? (o.insight || 0) : 0;
      const curPyr = o ? (o.pyramidTier || 0) : 0;
      const nextIns = o && curIns < 3 ? INSIGHT_TIERS[curIns + 1] : null;
      const canAscend = o && nextIns && o.lvl >= nextIns.minLvl && state.gold >= nextIns.gold && state.dust >= nextIns.dust;
      const eqW = o && o.weapon ? WEAPON_MAP[o.weapon] : null;
      const eqS = o && o.scroll ? SCROLL_MAP[o.scroll] : null;
      const insDiamonds = [1, 2, 3].map(n => `<span class="ins-dia ${curIns >= n ? 'lit' : ''}">${insightGemIcon(curIns >= n, 13)}</span>`).join('');

      const bd = st.breakdown || { base: st, gear: {} };
      const fVal = (k, v) => (k === 'hp' || k === 'atk' || k === 'def') ? Math.round(v).toLocaleString() : `${Math.round(v * 100)}%`;
      const fGear = (k, v) => {
        if (!v || Math.abs(v) < 0.001) return '';
        const s = (k === 'hp' || k === 'atk' || k === 'def') ? Math.round(v).toLocaleString() : `${Math.round(v * 100)}%`;
        return v > 0 ? `+${s}` : s;
      };
      const coreKeys = [
        { k: 'hp', lbl: 'Max HP' },
        { k: 'atk', lbl: 'Attack' },
        { k: 'def', lbl: 'Defense' },
        { k: 'crit', lbl: 'Crit Rate' },
        { k: 'critDmg', lbl: 'Crit DMG' },
        { k: 'elemDmg', lbl: 'Elem DMG' },
        { k: 'breakEff', lbl: 'Break Eff.' },
        { k: 'effPotency', lbl: 'Potency' },
      ];
      const allRelics = Array.isArray(state.canopics) ? state.canopics : [];

      bodyHtml = `
        <div class="hsr-workshop-shell ${animCls}">
          <div class="hsr-overview-grid">
            <section class="hsr-panel hsr-ov-left">
              <div class="hsr-ov-head">
                <div>
                  <div class="header-kicker">${RARITY[d.rarity].label} • <span style="color:${el.color}">${elementIcon(d.element, 13)}</span> ${el.label} • ${roleIcon(d.role, 12)} ${d.role}</div>
                  <h2 class="dossier-name">${d.name}</h2>
                </div>
                <div class="hsr-ov-badges">
                  ${o ? `<div class="dossier-level-pill"><span class="ins-dias" title="Insight Tier ${curIns}/3">${insDiamonds}</span><span>Lv.${o.lvl}/${st.lvlCap}</span></div>` : '<span class="dossier-stars">LOCKED</span>'}
                  ${o ? `<div class="sekhem-crest compact" id="sekhemBadge"><span class="sekhem-glyph">${sekhemIcon(14)}</span><span class="sekhem-lbl">SEKHEM</span><strong class="sekhem-val">${sek.toLocaleString()}</strong></div>` : ''}
                </div>
              </div>
              <p class="dossier-quote">"${d.quotes[0]}"</p>

              <div class="full-stats-grid hsr-ov-stats">
                ${coreKeys.map(({ k, lbl }) => {
                  const gStr = fGear(k, bd.gear?.[k] || 0);
                  const tip = STAT_META[k]?.desc || '';
                  return `
                    <div class="fstat-cell" title="${tip}">
                      <span class="fs-lbl">${statIcon(k, 12)} ${lbl}</span>
                      <strong>${fVal(k, st[k])}</strong>
                      <small class="fstat-split"><span>${fVal(k, bd.base?.[k] ?? st[k])}</span>${gStr ? ` <em class="${(bd.gear?.[k] || 0) >= 0 ? 'pos' : 'neg'}">${gStr}</em>` : ''}</small>
                    </div>
                  `;
                }).join('')}
                <div class="fstat-cell" title="Bonus damage multiplier applied to this deity's Ultimate Incantation.">
                  <span class="fs-lbl">${statIcon('atkPct', 12)} Ult Bonus</span>
                  <strong>+${Math.round((st.ultMult - 1) * 100)}%</strong>
                  <small class="fstat-split"><span>Base + Gear</span></small>
                </div>
                <div class="fstat-cell" title="Starting Moxie orbs when entering battle (5 orbs unlocks Ultimate).">
                  <span class="fs-lbl">${statIcon('crit', 12)} Start Moxie</span>
                  <strong>${st.startMoxie}</strong>
                  <small class="fstat-split"><span>Max 5 Orbs</span></small>
                </div>
              </div>

              ${st.activeSets?.length ? `
                <div class="set-pill-row">
                  ${st.activeSets.map(as => `<span class="set-pill" style="--set-col:${as.color}" title="2pc: ${as.bonus2}&#10;4pc: ${as.bonus4}">${as.name} (${as.count >= 4 ? '4pc' : '2pc'})</span>`).join('')}
                </div>
              ` : `<div class="set-empty-hint">Equip 2+ matching Canopic vessels in Arsenal → Canopic to awaken set bonuses.</div>`}
            </section>

            <section class="hsr-panel hsr-ov-right">
              ${o ? `
                <div class="hsr-ov-card">
                  <div class="hsr-col-head"><span>Level &amp; Insight</span><span>Tier ${curIns} / 3</span></div>
                  <div class="prog-row">
                    <div class="prog-meta">
                      ${atCap && !nextIns
                        ? `<span class="prog-max-badge">✦ MAXED • INSIGHT III</span>`
                        : (nextIns && atCap
                          ? `<span class="prog-hint">${nextIns.label}: ${nextIns.bonusDesc}</span>`
                          : `<span class="prog-hint">Lv.${o.lvl} / ${st.lvlCap}${nextIns ? ` • Next: ${nextIns.label} at Lv.${nextIns.minLvl}` : ''}</span>`)}
                    </div>
                    <div class="prog-btns">
                      ${!atCap ? `
                        <button class="brass-btn gold mini-btn" id="btnLvl1" ${state.dust < dustCost ? 'disabled' : ''}>
                          <span>Level Up</span>
                          <small class="cost-inline"><img src="${ASSETS.ico_dust}" class="cur-img sm"/> ${dustCost}</small>
                        </button>
                        <button class="brass-btn mini-btn" id="btnLvl5" ${state.dust < dustCost ? 'disabled' : ''}>+5</button>
                      ` : (nextIns ? `
                        <button class="brass-btn gold mini-btn" id="btnAscendInsight" ${!canAscend ? 'disabled' : ''}>
                          <span>Ascend ${nextIns.label.split(' ')[1] || ''}</span>
                          <small class="cost-inline"><img src="${ASSETS.ico_gold}" class="cur-img sm"/>${nextIns.gold} <img src="${ASSETS.ico_dust}" class="cur-img sm"/>${nextIns.dust}</small>
                        </button>
                      ` : '')}
                    </div>
                  </div>
                  <div class="prog-divider"></div>
                  <div class="prog-row compact">
                    <div class="prog-meta">
                      <span class="prog-label">GIZA PYRAMID AWAKENING</span>
                      <span class="prog-hint">Tier ${curPyr} / 5 • ${canFeedCount > 0 ? `<b style="color:#f5d073">${canFeedCount} Duplicate${canFeedCount > 1 ? 's' : ''} Ready</b>` : 'Convene duplicates to awaken'}</span>
                    </div>
                    <button class="brass-btn ${canFeedCount > 0 ? 'gold' : ''} mini-btn" data-jump-pyramid="1">${canFeedCount > 0 ? 'Feed →' : 'Open →'}</button>
                  </div>
                </div>

                <div class="hsr-ov-card">
                  <div class="hsr-col-head"><span>Equipped Arsenal</span></div>
                  <div class="loadout-mini-row">
                    <button class="loadout-chip" data-jump-gear="weapon" title="Manage Sacred Weapon">
                      ${eqW ? `<img src="${ASSETS[eqW.art]}" alt="" />` : '<span class="lc-empty">+</span>'}
                      <div class="lc-text">
                        <small>WEAPON${st.sigActive ? ' • ★ SIG' : ''}</small>
                        <strong>${eqW ? `${eqW.name} (Lv.${state.weapons[eqW.id]?.lvl || 1})` : 'Equip Weapon →'}</strong>
                      </div>
                    </button>
                    <button class="loadout-chip" data-jump-gear="scroll" title="Manage Divine Scroll">
                      ${eqS ? `<img src="${ASSETS[eqS.art]}" alt="" />` : '<span class="lc-empty">+</span>'}
                      <div class="lc-text">
                        <small>SCROLL</small>
                        <strong>${eqS ? `${eqS.name} (Lv.${state.scrolls[eqS.id]?.gearLvl || 1})` : 'Equip Scroll →'}</strong>
                      </div>
                    </button>
                  </div>
                  <div class="hsr-ov-canopics">
                    ${CANOPIC_SLOTS.map(sl => {
                      const uid = o.canopics?.[sl.id];
                      const r = uid ? allRelics.find(c => c.uid === uid) : null;
                      const sInfo = r ? CANOPIC_SET_MAP[r.setId] : null;
                      return `
                        <button type="button" class="hsr-ov-jar ${r ? `r-${r.rarity}` : 'empty'}" data-jump-gear="canopic" data-jump-cslot="${sl.id}" style="--jar-col:${sInfo?.color || 'rgba(201,154,66,0.3)'}" title="${r ? `${sInfo.name} ${sl.pieceType} +${r.lvl || 1}` : `Empty ${sl.name}`}">
                          ${r && pieceArtFor(r.setId, sl.id) ? `<img src="${pieceArtFor(r.setId, sl.id)}" alt="${sInfo.short}" />` : canopicSlotIcon(sl.id, 16)}
                          ${r ? `<span>+${r.lvl || 1}</span>` : ''}
                        </button>
                      `;
                    }).join('')}
                  </div>
                </div>
              ` : `
                <div class="locked-cta-box">
                  <div style="font-size:12.5px;color:var(--ivory-soft)">Convene ${d.name} in the Summon Hall to unlock leveling, Insight ascension, Arsenal, and the Giza Pyramid.</div>
                  <button class="brass-btn gold" id="btnGoConvene">Go to Convene →</button>
                </div>
              `}

              <div class="passive-box">
                <div class="passive-title">Passive — ${d.passive.name}</div>
                <p class="passive-desc">${d.passive.desc}</p>
              </div>

              ${o ? `
                <div class="dossier-actions" style="margin-top:auto">
                  <button class="brass-btn ${inSq ? '' : 'gold'}" id="btnSqTog">${inSq ? 'In Squad (Edit in Campaign)' : (state.squad.length < 4 ? 'Deploy to Squad' : 'Squad Full')}</button>
                  <button class="brass-btn" id="btnFavTog">${isFav ? `${starIcon(12)} Sanctuary Guardian` : 'Set as Guardian'}</button>
                </div>
              ` : ''}
            </section>
          </div>
        </div>
      `;
    } else if (rosterSubTab === 'pyramid') {
      if (!o) {
        bodyHtml = `<div class="locked-cta-box"><p style="color:var(--ivory-soft);font-size:13.5px">Convene ${d.name} first to awaken their Giza Pyramid.</p><button class="brass-btn gold" id="btnGoConvene">Go to Convene →</button></div>`;
      } else {
        const curTier = o.pyramidTier || 0;
        const dupes = o.dups || 0;
        const nextTier = curTier < 5 ? curTier + 1 : 5;
        const focusTier = selectedPyramidTier || nextTier;
        const focusInfo = PYRAMID_TIERS[focusTier - 1];
        const sek = calcSekhem(d.id);
        const canFeed = curTier < 5 && dupes > 0;

        bodyHtml = `
          <div class="hsr-workshop-shell ${animCls}">
            <div class="hsr-pyramid-grid">
              <section class="hsr-panel hsr-pyr-left">
                <div class="pyr-head">
                  <div>
                    <div class="header-kicker">GIZA PYRAMID OF ${d.name.split(',')[0].toUpperCase()}</div>
                    <h2 class="dossier-name" style="font-size:24px">Monument of Ascension</h2>
                  </div>
                  <div class="sekhem-crest compact" id="sekhemBadge"><span class="sekhem-glyph">${sekhemIcon(14)}</span><span class="sekhem-lbl">SEKHEM</span><strong class="sekhem-val">${sek.toLocaleString()}</strong></div>
                </div>

                <div class="giza-pyramid hsr-pyr-stage" id="gizaPyramidStage" data-lit-tier="${curTier}" role="list" aria-label="Giza Pyramid Tiers">
                  <div class="pyr-benben-halo ${curTier >= 5 ? 'apex' : (curTier > 0 ? 'warm' : '')}" aria-hidden="true"></div>
                  <div class="pyr-conduit" style="--conduit-pct:${Math.round((curTier / 5) * 100)}%" aria-hidden="true"></div>
                  ${[5, 4, 3, 2, 1].map(t => {
                    const info = PYRAMID_TIERS[t - 1];
                    const lit = curTier >= t;
                    const isNext = t === curTier + 1;
                    const isSel = focusTier === t;
                    return `
                      <button type="button" class="pyr-tier t-${t} ${lit ? 'lit' : ''} ${isNext ? 'next' : ''} ${isSel ? 'selected' : ''}" data-ptier="${t}">
                        <span class="pyr-roman">${lit ? `<span class="pyr-check">${checkIcon(11)}</span>` : ''}${info.roman}</span>
                        <span class="pyr-short">${info.short}</span>
                      </button>
                    `;
                  }).join('')}
                  <div class="pyr-vfx-layer" id="pyrVfxLayer" aria-hidden="true"></div>
                </div>
              </section>

              <section class="hsr-panel hsr-pyr-right">
                <div class="pyr-detail-card">
                  <div class="pyr-detail-top">
                    <span class="story-hour-pill sm">TIER ${focusInfo.roman}${focusTier === 5 ? ' • BENBEN APEX' : ''}</span>
                    <span class="pyr-state ${curTier >= focusTier ? 'lit' : (focusTier === curTier + 1 ? 'next' : '')}">
                      ${curTier >= focusTier ? '✓ Awakened' : (focusTier === curTier + 1 ? 'Next Tier' : 'Locked')}
                    </span>
                  </div>
                  <div class="pyr-detail-name">${focusInfo.name}</div>
                  <div class="pyr-detail-eff">${focusInfo.effect}</div>

                  <div class="pyr-feed-bar">
                    <div class="pyr-dupes">
                      <small>DUPLICATE CARTOUCHES</small>
                      <strong>${dupes} Available</strong>
                    </div>
                    ${curTier >= 5
                      ? '<span class="prog-max-badge">✦ PYRAMID COMPLETE</span>'
                      : `<button class="brass-btn gold" id="btnFeedPyramid" ${canFeed ? '' : 'disabled'}>Feed 1 Duplicate → Tier ${PYRAMID_TIERS[curTier].roman}</button>`}
                  </div>
                </div>

                <div class="hsr-pyr-checklist">
                  <div class="hsr-col-head"><span>All Ascension Tiers</span><span>${curTier}/5 Awakened</span></div>
                  ${PYRAMID_TIERS.map((ti, idx) => {
                    const tn = idx + 1;
                    const lit = curTier >= tn;
                    const sel = focusTier === tn;
                    return `
                      <button type="button" class="hsr-pyr-row ${lit ? 'lit' : ''} ${sel ? 'selected' : ''}" data-ptier="${tn}">
                        <span class="hsr-pr-num">${lit ? checkIcon(12) : ti.roman}</span>
                        <div class="hsr-pr-meta">
                          <strong>${ti.name}</strong>
                          <span>${ti.short}</span>
                        </div>
                        <span class="hsr-pr-state">${lit ? 'ACTIVE' : (tn === curTier + 1 ? 'NEXT' : 'LOCKED')}</span>
                      </button>
                    `;
                  }).join('')}
                </div>
              </section>
            </div>
          </div>
        `;
      }
    } else if (rosterSubTab === 'cards') {
      bodyHtml = `
        <div class="hsr-workshop-shell ${animCls}">
          <div class="hsr-cards-grid" id="tarotShowcase">
            ${d.cards.map((c, idx) => {
              const typeTag = c.type === 'heal' ? 'HEAL' : c.type === 'buff' ? 'WARD' : (c.target === 'all' ? 'AOE' : 'STRIKE');
              const hasSkill = !!ASSETS['skill_' + c.id];
              return `
                <section class="hsr-panel hsr-skill-pillar">
                  <div class="hsr-skill-top">
                    <div class="tarot-card el-${d.element} star2 ${hasSkill ? 'has-skill-art' : 'slot-s' + (idx + 1)}">
                      <span class="card-corner tl"></span><span class="card-corner tr"></span>
                      <span class="card-corner bl"></span><span class="card-corner br"></span>
                      <div class="tarot-art">
                        <img src="${skillArtFor(c.id, d.id)}" alt="" />
                        <span class="tarot-crest" style="color:${el.color}">${elementIcon(d.element, 11)} ${typeTag}</span>
                        <span class="tarot-rank">I → III</span>
                      </div>
                      <div class="tarot-medallion">${skillEmblemSvg(c.type, c.target, false)}</div>
                      <div class="tarot-body">
                        <div class="tarot-name">${c.name}</div>
                        <div class="tarot-desc">${el.label} • ${c.target === 'all' ? 'All Targets' : 'Single Target'}</div>
                      </div>
                    </div>
                  </div>
                  <div class="hsr-rank-list">
                    <div class="hsr-rank-row"><span class="hsr-rr-badge">★ I</span><p>${c.desc[0]}</p></div>
                    <div class="hsr-rank-row"><span class="hsr-rr-badge r2">★★ II</span><p>${c.desc[1]}</p></div>
                    <div class="hsr-rank-row"><span class="hsr-rr-badge r3">★★★ III</span><p>${c.desc[2]}</p></div>
                  </div>
                </section>
              `;
            }).join('')}
            <section class="hsr-panel hsr-skill-pillar ult-pillar">
              <div class="hsr-skill-top">
                <div class="tarot-card el-${d.element} ult">
                  <span class="card-corner tl"></span><span class="card-corner tr"></span>
                  <span class="card-corner bl"></span><span class="card-corner br"></span>
                  <div class="tarot-art">
                    <img src="${HD_DEITY_SPLASHES[d.id] || ASSETS['card_' + d.id]}" alt="" />
                    <span class="tarot-crest" style="color:var(--gold-bright)">5 MOXIE</span>
                    <span class="tarot-rank">ULT</span>
                  </div>
                  <div class="tarot-medallion">${skillEmblemSvg(d.ult.type, d.ult.target, true)}</div>
                  <div class="tarot-body">
                    <div class="tarot-name">${d.ult.name}</div>
                    <div class="tarot-desc">Ultimate Incantation</div>
                  </div>
                </div>
              </div>
              <div class="hsr-rank-list">
                <div class="hsr-rank-row"><span class="hsr-rr-badge ult">ULT</span><p>${d.ult.desc}</p></div>
                <div class="hsr-rank-row passive"><span class="hsr-rr-badge">PAS</span><p><strong>${d.passive.name}:</strong> ${d.passive.desc}</p></div>
              </div>
            </section>
          </div>
        </div>
      `;
    } else {
      if (!o) {
        bodyHtml = `<div class="locked-cta-box"><p style="color:var(--ivory-soft);font-size:13.5px">Convene ${d.name} first to equip Sacred Weapons &amp; Divine Scrolls.</p><button class="brass-btn gold" id="btnGoConvene">Go to Convene →</button></div>`;
      } else {
        const st = calcDeityStats(d.id);
        const eqW = o.weapon ? WEAPON_MAP[o.weapon] : null, eqS = o.scroll ? SCROLL_MAP[o.scroll] : null;
        const wRec = eqW ? state.weapons[eqW.id] : null;
        const sRec = eqS ? state.scrolls[eqS.id] : null;
        const ownedW = WEAPONS.filter(w => state.weapons[w.id]).reverse();
        const ownedS = SCROLLS.filter(s => state.scrolls[s.id]).reverse();
        const wLvl = wRec ? (wRec.lvl || 1) : 1;
        const sLvl = sRec ? (sRec.gearLvl || 1) : 1;

        const wornBy = (field, itemId) => {
          const entry = Object.entries(state.deities).find(([did, rec]) => did !== d.id && rec[field] === itemId);
          return entry ? DEITY_MAP[entry[0]]?.name.split(',')[0] : null;
        };

        const sek = calcSekhem(d.id);
        const wSectionHtml = (() => {
          const holderOfW = (wid) => {
            const ent = Object.entries(state.deities).find(([, rec]) => rec.weapon === wid);
            return ent ? { id: ent[0], name: DEITY_MAP[ent[0]]?.name.split(',')[0], card: DEITY_MAP[ent[0]]?.card } : null;
          };
          let selW = selectedWeaponId ? ownedW.find(w => w.id === selectedWeaponId) : null;
          if (!selW) selW = eqW || ownedW[0] || null;
          selectedWeaponId = selW ? selW.id : null;
          const isSelEq = !!(selW && o.weapon === selW.id);
          const selRec = selW ? state.weapons[selW.id] : null;
          const selLvl = selRec ? (selRec.lvl || 1) : 1;
          const selRef = selRec ? (selRec.refine || 1) : 1;
          const selHolder = selW ? holderOfW(selW.id) : null;
          const rM = 1 + (selRef - 1) * 0.25;
          const gM = GEAR_LEVEL.statMult(selLvl);
          const gMNext = GEAR_LEVEL.statMult(Math.min(GEAR_LEVEL.maxLvl, selLvl + 1));
          const gM5 = GEAR_LEVEL.statMult(Math.min(GEAR_LEVEL.maxLvl, selLvl + 5));
          const wAtk = selW ? Math.round(selW.atk * rM * gM) : 0;
          const wHp = selW ? Math.round(selW.hp * rM * gM) : 0;
          const cost1G = GEAR_LEVEL.costGold(selLvl), cost1D = GEAR_LEVEL.costDust(selLvl);
          let cost5G = 0, cost5D = 0;
          for (let i = 0; i < 5 && selLvl + i < GEAR_LEVEL.maxLvl; i++) {
            cost5G += GEAR_LEVEL.costGold(selLvl + i);
            cost5D += GEAR_LEVEL.costDust(selLvl + i);
          }
          const starsMap = { rare: '★★★', epic: '★★★★', legendary: '★★★★★' };
          const showEnh = selW && (isSelEq || weaponEnhanceMode);
          const pv = selW && !showEnh ? previewGearEquip(d.id, 'weapon', selW.id) : null;

          return `
            <div class="hsr-canopic-grid">
              <section class="hsr-panel hsr-vault-col">
                <div class="hsr-col-head">
                  <span>Sacred Armory <em>(${ownedW.length})</em></span>
                  <button type="button" class="brass-btn gold mini-btn" data-go-banner="weapons">Convene</button>
                </div>
                <div class="hsr-vault-grid hsr-vault-3" id="wpnPick">
                  ${ownedW.length ? ownedW.map(w => {
                    const rec = state.weapons[w.id];
                    const holder = holderOfW(w.id);
                    const isSig = w.sigFor === d.id;
                    return `
                      <button type="button" class="hsr-tile r-${w.rarity} ${selW?.id === w.id ? 'selected' : ''}" data-wid="${w.id}" title="${w.name} Lv.${rec.lvl || 1} R${rec.refine}">
                        <img src="${ASSETS[w.art]}" alt="${w.name}" class="hsr-tile-art" />
                        <span class="hsr-tile-scrim"></span>
                        ${isSig ? `<span class="hsr-tile-sig">${starIcon(9)} SIG</span>` : ''}
                        ${holder && ASSETS['card_' + holder.id] ? `<span class="hsr-tile-owner ${holder.id === d.id ? 'is-self' : ''}" title="Equipped on ${holder.name}"><img src="${ASSETS['card_' + holder.id]}" alt="${holder.name}" /></span>` : ''}
                        <span class="hsr-tile-main">R${rec.refine}</span>
                        <span class="hsr-tile-lvl">+${rec.lvl || 1}</span>
                      </button>
                    `;
                  }).join('') : `<div class="hsr-empty-vault">No Sacred Weapons owned yet.<br/>Click <strong>Convene</strong> to summon one.</div>`}
                </div>
              </section>

              <section class="hsr-panel hsr-sheet-col ${selW ? `r-${selW.rarity}` : ''}">
                ${selW ? `
                  <div class="hsr-sheet-head">
                    <div class="hsr-sheet-art"><img src="${ASSETS[selW.art]}" alt="${selW.name}" /></div>
                    <div class="hsr-sheet-title">
                      <div class="hsr-sheet-set">${selW.name}</div>
                      <div class="hsr-sheet-sub">Sacred Weapon • Refine R${selRef}/5</div>
                      <div class="hsr-sheet-stars-row">
                        ${rarityStarsHtml(selW.rarity, 11)}
                        <span class="hsr-lvl-pill">Lv.${selLvl} / ${GEAR_LEVEL.maxLvl}</span>
                      </div>
                    </div>
                  </div>
                  <div class="hsr-main-stat"><span class="hsr-ms-lbl">${statIcon('atk', 15)} Base Attack</span><strong class="hsr-ms-val">+${wAtk.toLocaleString()}</strong></div>
                  <div class="hsr-sub-table">
                    <div class="hsr-sub-row"><span class="hsr-sr-lbl">${statIcon('hp', 13)} Bonus Max HP</span><strong>+${wHp.toLocaleString()}</strong></div>
                    <div class="hsr-sub-row"><span class="hsr-sr-lbl">Refinement Tier</span><strong>R${selRef} (+${Math.round((rM - 1) * 100)}%)</strong></div>
                  </div>
                  <div class="hsr-set-box">
                    <div class="hsr-set-head"><span>Weapon Effect</span>${selW.sigFor === d.id ? '<span class="sig-tag">★ SIGNATURE</span>' : ''}</div>
                    <div class="hsr-set-line on">${selW.desc}</div>
                    ${selW.sigDesc ? `<div class="hsr-set-line ${selW.sigFor === d.id ? 'on' : ''}"><strong>Sig (${DEITY_MAP[selW.sigFor]?.name.split(',')[0] || ''})</strong> ${selW.sigDesc}</div>` : ''}
                  </div>
                ` : `<div class="hsr-empty-vault">Select a weapon to inspect its stats.</div>`}
              </section>

              <section class="hsr-panel hsr-work-col">
                ${!selW ? `<div class="hsr-empty-vault">Convene a weapon to compare &amp; enhance.</div>` : (!showEnh ? `
                  <div class="hsr-col-head"><span>${eqW ? 'Compare vs Equipped' : 'Empty Slot Preview'}</span></div>
                  <div class="hsr-sekhem-hero ${!pv ? 'neu' : (pv.sekhemDelta > 0 ? 'pos' : (pv.sekhemDelta < 0 ? 'neg' : 'neu'))}">
                    <small>SEKHEM IMPACT</small>
                    <strong>${pv ? `${pv.sekhemDelta > 0 ? '+' : ''}${pv.sekhemDelta.toLocaleString()}` : '0'}</strong>
                    ${pv ? `<span>${pv.beforeSekhem.toLocaleString()} → ${pv.afterSekhem.toLocaleString()}</span>` : ''}
                  </div>
                  <div class="hsr-cmp-list">
                    ${pv ? Object.entries(pv.statDeltas).filter(([, v]) => Math.abs(v) >= (Math.abs(v) < 2 ? 0.009 : 1)).map(([k, v]) => {
                      const isPct = k !== 'hp' && k !== 'atk' && k !== 'def';
                      const bVal = isPct ? `${Math.round(pv.beforeStats[k] * 100)}%` : Math.round(pv.beforeStats[k]).toLocaleString();
                      const aVal = isPct ? `${Math.round(pv.afterStats[k] * 100)}%` : Math.round(pv.afterStats[k]).toLocaleString();
                      const dStr = isPct ? `${v > 0 ? '+' : ''}${Math.round(v * 100)}%` : `${v > 0 ? '+' : ''}${Math.round(v)}`;
                      return `<div class="hsr-cmp-row"><span class="hsr-cmp-lbl">${STAT_META[k].short}</span><span class="hsr-cmp-vals">${bVal} → <strong>${aVal}</strong></span><span class="hsr-cmp-delta ${v > 0 ? 'pos' : 'neg'}">${dStr}</span></div>`;
                    }).join('') || `<div class="cds-hint">No net stat change</div>` : ''}
                  </div>
                  <div class="hsr-work-actions">
                    <button type="button" class="brass-btn gold" id="btnEquipSelWpn">${selHolder && selHolder.id !== d.id ? `Swap from ${selHolder.name}` : (eqW ? 'Equip & Replace' : 'Equip Weapon')}</button>
                    <button type="button" class="brass-btn mini-btn" id="btnOpenWpnEnh">Enhance (Lv.${selLvl})</button>
                  </div>
                ` : `
                  <div class="hsr-col-head"><span>Enhance Weapon</span>${!isSelEq ? `<button type="button" class="hsr-link-btn" id="btnBackWpnCmp">← Compare</button>` : `<span class="hsr-lvl-mini">Lv.${selLvl}/${GEAR_LEVEL.maxLvl}</span>`}</div>
                  <div class="hsr-enh-preview">
                    <div class="hsr-ep-row"><span>ATK (+1 Lv)</span><strong>+${wAtk} ${selLvl < GEAR_LEVEL.maxLvl ? `→ <em>+${Math.round(selW.atk * rM * gMNext)}</em>` : '(MAX)'}</strong></div>
                    <div class="hsr-ep-row"><span>HP (+1 Lv)</span><strong>+${wHp} ${selLvl < GEAR_LEVEL.maxLvl ? `→ <em>+${Math.round(selW.hp * rM * gMNext)}</em>` : '(MAX)'}</strong></div>
                    ${selLvl <= GEAR_LEVEL.maxLvl - 5 ? `<div class="hsr-ep-row"><span>ATK (+5 Lv)</span><strong>+${wAtk} → <em>+${Math.round(selW.atk * rM * gM5)}</em></strong></div>` : ''}
                  </div>
                  <div class="hsr-work-actions">
                    <div class="hsr-enh-btns">
                      <button type="button" class="brass-btn gold" id="btnLvlWpn" ${selLvl >= GEAR_LEVEL.maxLvl || state.gold < cost1G || state.dust < cost1D ? 'disabled' : ''}>${selLvl >= GEAR_LEVEL.maxLvl ? 'MAX LEVEL' : `Enhance +1 (${cost1G}G • ${cost1D}D)`}</button>
                      ${selLvl < GEAR_LEVEL.maxLvl ? `<button type="button" class="brass-btn gold mini-btn" id="btnLvlWpn5" ${state.gold < cost5G || state.dust < cost5D ? 'disabled' : ''}>+5 (${cost5G}G • ${cost5D}D)</button>` : ''}
                    </div>
                    ${isSelEq ? `<button type="button" class="brass-btn mini-btn" id="btnUnequipWpn">Unequip Weapon</button>` : `<button type="button" class="brass-btn mini-btn" id="btnEquipSelWpn">Equip Weapon</button>`}
                  </div>
                `)}
              </section>
            </div>
          `;
        })();

        const sSectionHtml = (() => {
          const holderOfS = (sid) => {
            const ent = Object.entries(state.deities).find(([, rec]) => rec.scroll === sid);
            return ent ? { id: ent[0], name: DEITY_MAP[ent[0]]?.name.split(',')[0], card: DEITY_MAP[ent[0]]?.card } : null;
          };
          let selS = selectedScrollId ? ownedS.find(s => s.id === selectedScrollId) : null;
          if (!selS) selS = eqS || ownedS[0] || null;
          selectedScrollId = selS ? selS.id : null;
          const isSelEq = !!(selS && o.scroll === selS.id);
          const selRec = selS ? state.scrolls[selS.id] : null;
          const selLvl = selRec ? (selRec.gearLvl || 1) : 1;
          const selP = selRec ? (selRec.lvl || 1) : 1;
          const selHolder = selS ? holderOfS(selS.id) : null;
          const gM = GEAR_LEVEL.statMult(selLvl);
          const gMNext = GEAR_LEVEL.statMult(Math.min(GEAR_LEVEL.maxLvl, selLvl + 1));
          const gM5 = GEAR_LEVEL.statMult(Math.min(GEAR_LEVEL.maxLvl, selLvl + 5));
          const sHp = Math.round(45 * gM), sAtk = Math.round(8 * gM);
          const cost1G = GEAR_LEVEL.costGold(selLvl), cost1D = GEAR_LEVEL.costDust(selLvl);
          let cost5G = 0, cost5D = 0;
          for (let i = 0; i < 5 && selLvl + i < GEAR_LEVEL.maxLvl; i++) {
            cost5G += GEAR_LEVEL.costGold(selLvl + i);
            cost5D += GEAR_LEVEL.costDust(selLvl + i);
          }
          const starsMap = { rare: '★★★', epic: '★★★★', legendary: '★★★★★' };
          const showEnh = selS && (isSelEq || scrollEnhanceMode);
          const pv = selS && !showEnh ? previewGearEquip(d.id, 'scroll', selS.id) : null;

          return `
            <div class="hsr-canopic-grid">
              <section class="hsr-panel hsr-vault-col">
                <div class="hsr-col-head">
                  <span>Divine Scrolls <em>(${ownedS.length})</em></span>
                  <button type="button" class="brass-btn gold mini-btn" data-go-banner="scrolls">Convene</button>
                </div>
                <div class="hsr-vault-grid hsr-vault-3" id="scrPick">
                  ${ownedS.length ? ownedS.map(s => {
                    const rec = state.scrolls[s.id];
                    const holder = holderOfS(s.id);
                    return `
                      <button type="button" class="hsr-tile r-${s.rarity} ${selS?.id === s.id ? 'selected' : ''}" data-sid="${s.id}" title="${s.name} Lv.${rec.gearLvl || 1} P${rec.lvl}">
                        <img src="${ASSETS[s.art]}" alt="${s.name}" class="hsr-tile-art" />
                        <span class="hsr-tile-scrim"></span>
                        ${holder && ASSETS['card_' + holder.id] ? `<span class="hsr-tile-owner ${holder.id === d.id ? 'is-self' : ''}" title="Equipped on ${holder.name}"><img src="${ASSETS['card_' + holder.id]}" alt="${holder.name}" /></span>` : ''}
                        <span class="hsr-tile-main">P${rec.lvl}</span>
                        <span class="hsr-tile-lvl">+${rec.gearLvl || 1}</span>
                      </button>
                    `;
                  }).join('') : `<div class="hsr-empty-vault">No Divine Scrolls owned yet.<br/>Click <strong>Convene</strong> to summon one.</div>`}
                </div>
              </section>

              <section class="hsr-panel hsr-sheet-col ${selS ? `r-${selS.rarity}` : ''}">
                ${selS ? `
                  <div class="hsr-sheet-head">
                    <div class="hsr-sheet-art"><img src="${ASSETS[selS.art]}" alt="${selS.name}" /></div>
                    <div class="hsr-sheet-title">
                      <div class="hsr-sheet-set">${selS.name}</div>
                      <div class="hsr-sheet-sub">Divine Scroll • Blessing P${selP}/5</div>
                      <div class="hsr-sheet-stars-row">
                        ${rarityStarsHtml(selS.rarity, 11)}
                        <span class="hsr-lvl-pill">Lv.${selLvl} / ${GEAR_LEVEL.maxLvl}</span>
                      </div>
                    </div>
                  </div>
                  <div class="hsr-main-stat"><span class="hsr-ms-lbl">${statIcon('hp', 15)} Blessing Max HP</span><strong class="hsr-ms-val">+${sHp.toLocaleString()}</strong></div>
                  <div class="hsr-sub-table">
                    <div class="hsr-sub-row"><span class="hsr-sr-lbl">${statIcon('atk', 13)} Bonus Attack</span><strong>+${sAtk.toLocaleString()}</strong></div>
                    <div class="hsr-sub-row"><span class="hsr-sr-lbl">Blessing Level</span><strong>P${selP} / 5</strong></div>
                  </div>
                  <div class="hsr-set-box">
                    <div class="hsr-set-head"><span>Combat Blessing</span></div>
                    <div class="hsr-set-line on">${selS.desc}</div>
                  </div>
                ` : `<div class="hsr-empty-vault">Select a scroll to inspect its blessing.</div>`}
              </section>

              <section class="hsr-panel hsr-work-col">
                ${!selS ? `<div class="hsr-empty-vault">Convene a scroll to compare &amp; enhance.</div>` : (!showEnh ? `
                  <div class="hsr-col-head"><span>${eqS ? 'Compare vs Equipped' : 'Empty Slot Preview'}</span></div>
                  <div class="hsr-sekhem-hero ${!pv ? 'neu' : (pv.sekhemDelta > 0 ? 'pos' : (pv.sekhemDelta < 0 ? 'neg' : 'neu'))}">
                    <small>SEKHEM IMPACT</small>
                    <strong>${pv ? `${pv.sekhemDelta > 0 ? '+' : ''}${pv.sekhemDelta.toLocaleString()}` : '0'}</strong>
                    ${pv ? `<span>${pv.beforeSekhem.toLocaleString()} → ${pv.afterSekhem.toLocaleString()}</span>` : ''}
                  </div>
                  <div class="hsr-cmp-list">
                    ${pv ? Object.entries(pv.statDeltas).filter(([, v]) => Math.abs(v) >= (Math.abs(v) < 2 ? 0.009 : 1)).map(([k, v]) => {
                      const isPct = k !== 'hp' && k !== 'atk' && k !== 'def';
                      const bVal = isPct ? `${Math.round(pv.beforeStats[k] * 100)}%` : Math.round(pv.beforeStats[k]).toLocaleString();
                      const aVal = isPct ? `${Math.round(pv.afterStats[k] * 100)}%` : Math.round(pv.afterStats[k]).toLocaleString();
                      const dStr = isPct ? `${v > 0 ? '+' : ''}${Math.round(v * 100)}%` : `${v > 0 ? '+' : ''}${Math.round(v)}`;
                      return `<div class="hsr-cmp-row"><span class="hsr-cmp-lbl">${STAT_META[k].short}</span><span class="hsr-cmp-vals">${bVal} → <strong>${aVal}</strong></span><span class="hsr-cmp-delta ${v > 0 ? 'pos' : 'neg'}">${dStr}</span></div>`;
                    }).join('') || `<div class="cds-hint">No net stat change</div>` : ''}
                  </div>
                  <div class="hsr-work-actions">
                    <button type="button" class="brass-btn gold" id="btnEquipSelScr">${selHolder && selHolder.id !== d.id ? `Swap from ${selHolder.name}` : (eqS ? 'Equip & Replace' : 'Equip Scroll')}</button>
                    <button type="button" class="brass-btn mini-btn" id="btnOpenScrEnh">Enhance (Lv.${selLvl})</button>
                  </div>
                ` : `
                  <div class="hsr-col-head"><span>Enhance Scroll</span>${!isSelEq ? `<button type="button" class="hsr-link-btn" id="btnBackScrCmp">← Compare</button>` : `<span class="hsr-lvl-mini">Lv.${selLvl}/${GEAR_LEVEL.maxLvl}</span>`}</div>
                  <div class="hsr-enh-preview">
                    <div class="hsr-ep-row"><span>HP (+1 Lv)</span><strong>+${sHp} ${selLvl < GEAR_LEVEL.maxLvl ? `→ <em>+${Math.round(45 * gMNext)}</em>` : '(MAX)'}</strong></div>
                    <div class="hsr-ep-row"><span>ATK (+1 Lv)</span><strong>+${sAtk} ${selLvl < GEAR_LEVEL.maxLvl ? `→ <em>+${Math.round(8 * gMNext)}</em>` : '(MAX)'}</strong></div>
                    ${selLvl <= GEAR_LEVEL.maxLvl - 5 ? `<div class="hsr-ep-row"><span>HP (+5 Lv)</span><strong>+${sHp} → <em>+${Math.round(45 * gM5)}</em></strong></div>` : ''}
                  </div>
                  <div class="hsr-work-actions">
                    <div class="hsr-enh-btns">
                      <button type="button" class="brass-btn gold" id="btnLvlScr" ${selLvl >= GEAR_LEVEL.maxLvl || state.gold < cost1G || state.dust < cost1D ? 'disabled' : ''}>${selLvl >= GEAR_LEVEL.maxLvl ? 'MAX LEVEL' : `Enhance +1 (${cost1G}G • ${cost1D}D)`}</button>
                      ${selLvl < GEAR_LEVEL.maxLvl ? `<button type="button" class="brass-btn gold mini-btn" id="btnLvlScr5" ${state.gold < cost5G || state.dust < cost5D ? 'disabled' : ''}>+5 (${cost5G}G • ${cost5D}D)</button>` : ''}
                    </div>
                    ${isSelEq ? `<button type="button" class="brass-btn mini-btn" id="btnUnequipScr">Unequip Scroll</button>` : `<button type="button" class="brass-btn mini-btn" id="btnEquipSelScr">Equip Scroll</button>`}
                  </div>
                `)}
              </section>
            </div>
          `;
        })();

        const canMap = o.canopics || {};
        const setPillHtml = st.activeSets?.length
          ? `<div class="set-pill-row compact">${st.activeSets.map(as => `<span class="set-pill" style="--set-col:${as.color}" title="2pc: ${as.bonus2}${as.count >= 4 ? ` | 4pc: ${as.bonus4}` : ''}">${as.short} ${as.count >= 4 ? '4pc' : '2pc'}</span>`).join('')}</div>`
          : `<span class="set-empty-hint inline">No Active Set</span>`;

        const canSectionHtml = (() => {
          const allRelics = Array.isArray(state.canopics) ? state.canopics : [];
          const holderEntryOf = (uid) => {
            const ent = Object.entries(state.deities).find(([, rec]) => rec.canopics && Object.values(rec.canopics).includes(uid));
            return ent ? { id: ent[0], name: DEITY_MAP[ent[0]]?.name.split(',')[0], card: DEITY_MAP[ent[0]]?.card } : null;
          };
          const selSlotObj = CANOPIC_SLOTS.find(s => s.id === selectedCanopicSlot) || CANOPIC_SLOTS[0];
          const eqUid = canMap[selSlotObj.id] || null;
          const slotRelicsAll = allRelics.filter(c => c.slot === selSlotObj.id);
          const slotRelics = canopicSetFilter === 'all' ? slotRelicsAll : slotRelicsAll.filter(c => c.setId === canopicSetFilter);
          const salvageableCount = slotRelics.filter(r => !r.locked && !holderEntryOf(r.uid)).length;

          // Ensure selectedCanopicUid points at a valid vessel in this slot
          let selRelic = selectedCanopicUid ? slotRelicsAll.find(c => c.uid === selectedCanopicUid) : null;
          if (!selRelic) selRelic = eqUid ? slotRelicsAll.find(c => c.uid === eqUid) : (slotRelics[0] || slotRelicsAll[0] || null);
          selectedCanopicUid = selRelic ? selRelic.uid : null;

          const isSelEqHere = !!(selRelic && eqUid === selRelic.uid);
          const selHolder = selRelic ? holderEntryOf(selRelic.uid) : null;
          const selSet = selRelic ? CANOPIC_SET_MAP[selRelic.setId] : null;
          const selStats = selRelic ? calcCanopicStats(selRelic) : null;
          const selLvl = selRelic ? (selRelic.lvl || 1) : 1;
          const rarityStars = { rare: '★★★', epic: '★★★★', legendary: '★★★★★' };
          const targetSetObj = canopicSetFilter !== 'all' ? CANOPIC_SET_MAP[canopicSetFilter] : null;
          const forgeCost = targetSetObj ? 240 : 180;
          const forgeLbl = targetSetObj ? `Forge ${targetSetObj.short} • ${forgeCost}G` : `Forge • ${forgeCost}G`;

          // Count how many pieces of selRelic's set are equipped on this deity
          const eqSetCount = selRelic ? Object.values(canMap).filter(u => u && allRelics.find(x => x.uid === u)?.setId === selRelic.setId).length : 0;

          // Top 4-Slot Horizontal Bar
          const slotStripHtml = `
            <div class="hsr-slot-strip">
              ${CANOPIC_SLOTS.map(sl => {
                const r = canMap[sl.id] ? allRelics.find(c => c.uid === canMap[sl.id]) : null;
                const sInfo = r ? CANOPIC_SET_MAP[r.setId] : null;
                const cs = r ? calcCanopicStats(r) : null;
                const thumb = sInfo && ASSETS[sInfo.art] ? ASSETS[sInfo.art] : null;
                const cnt = slotRelicsAll.length;
                return `
                  <button type="button" class="hsr-slot-card ${selectedCanopicSlot === sl.id ? 'active' : ''} ${r ? `r-${r.rarity}` : 'empty'}" data-cslot="${sl.id}" style="--jar-col:${sInfo?.color || 'rgba(201,154,66,0.45)'}">
                    <span class="hsr-slot-thumb">
                      ${r && pieceArtFor(r.setId, sl.id) ? `<img src="${pieceArtFor(r.setId, sl.id)}" alt="${sInfo.short}" />` : `<span class="cj-ico">${canopicSlotIcon(sl.id, 18)}</span>`}
                      ${r ? `<span class="hsr-slot-lvl">+${r.lvl || 1}</span>` : ''}
                    </span>
                    <div class="hsr-slot-meta">
                      <small>${sl.name}</small>
                      <strong>${r ? `${STAT_META[cs.mainKey].short} ${fmtStatVal(cs.mainKey, cs.mainVal)}` : 'Empty Slot'}</strong>
                      <span>${r ? sInfo.short : sl.title}</span>
                    </div>
                  </button>
                `;
              }).join('')}
            </div>
          `;

          // Column 1: Square HSR Relic Icon Vault Grid
          const vaultColHtml = `
            <section class="hsr-panel hsr-vault-col">
              <div class="hsr-col-head">
                <span>${selSlotObj.name} Vault <em>(${slotRelics.length})</em></span>
                <div class="hsr-vault-btns">
                  ${salvageableCount > 0 ? `<button type="button" class="ci-salvage-bulk" id="btnSalvageBulk" title="Salvage unlocked, unequipped vessels in this view">Salvage (${salvageableCount})</button>` : ''}
                  <button type="button" class="brass-btn gold mini-btn" id="btnForgeCanopic" ${state.gold < forgeCost ? 'disabled' : ''}>${forgeLbl}</button>
                </div>
              </div>
              <div class="canopic-set-pills hsr-filter-row">
                <button type="button" class="canopic-set-pill ${canopicSetFilter === 'all' ? 'active' : ''}" data-cfilter="all">All</button>
                ${CANOPIC_SETS.map(s => `<button type="button" class="canopic-set-pill ${canopicSetFilter === s.id ? 'active' : ''}" data-cfilter="${s.id}" style="--pill-col:${s.color}">${ASSETS[s.art] ? `<img src="${ASSETS[s.art]}" alt="" />` : ''}${s.short}</button>`).join('')}
              </div>
              <div class="hsr-vault-grid" id="canopicPick">
                ${slotRelics.length ? slotRelics.map(r => {
                  const sInfo = CANOPIC_SET_MAP[r.setId];
                  const cs = calcCanopicStats(r);
                  const holder = holderEntryOf(r.uid);
                  const isSel = selRelic && selRelic.uid === r.uid;
                  return `
                    <button type="button" class="hsr-tile r-${r.rarity} ${isSel ? 'selected' : ''}" data-cuid="${r.uid}" style="--jar-col:${sInfo.color}" title="${sInfo.name} +${r.lvl || 1} — ${STAT_META[cs.mainKey].label} ${fmtStatVal(cs.mainKey, cs.mainVal)}">
                      ${pieceArtFor(r.setId, r.slot) ? `<img src="${pieceArtFor(r.setId, r.slot)}" alt="${sInfo.short}" class="hsr-tile-art" />` : ''}
                      <span class="hsr-tile-scrim"></span>
                      ${r.locked ? `<span class="hsr-tile-lock">${lockIcon(true, 11)}</span>` : ''}
                      ${holder && holder.card && ASSETS[holder.card] ? `<span class="hsr-tile-owner ${holder.id === d.id ? 'is-self' : ''}" title="Equipped on ${holder.name}"><img src="${ASSETS[holder.card]}" alt="${holder.name}" /></span>` : ''}
                      <span class="hsr-tile-main">${STAT_META[cs.mainKey].short}</span>
                      <span class="hsr-tile-lvl">+${r.lvl || 1}</span>
                    </button>
                  `;
                }).join('') : `<div class="hsr-empty-vault">No ${targetSetObj ? targetSetObj.short + ' ' : ''}${selSlotObj.name} vessels.<br/>Click <strong>${forgeLbl}</strong> to create one.</div>`}
              </div>
            </section>
          `;

          // Column 2: Spacious HSR Relic Stat Sheet
          const sheetColHtml = selRelic ? `
            <section class="hsr-panel hsr-sheet-col r-${selRelic.rarity}" style="--jar-col:${selSet.color}">
              <div class="hsr-sheet-head">
                <div class="hsr-sheet-art">
                  ${pieceArtFor(selRelic.setId, selRelic.slot) ? `<img src="${pieceArtFor(selRelic.setId, selRelic.slot)}" alt="${selSet.short}" />` : canopicSlotIcon(selRelic.slot, 30)}
                </div>
                <div class="hsr-sheet-title">
                  <div class="hsr-sheet-set">${selSet.name}</div>
                  <div class="hsr-sheet-sub">${selSlotObj.name} • ${selSlotObj.pieceType}</div>
                  <div class="hsr-sheet-stars-row">
                    ${rarityStarsHtml(selRelic.rarity, 11)}
                    <span class="hsr-lvl-pill">+${selLvl} / 15</span>
                    <button type="button" class="ci-mini-btn ${selRelic.locked ? 'is-locked' : ''}" id="btnLockSelCanopic" title="${selRelic.locked ? 'Unlock vessel' : 'Lock vessel (protects from salvage)'}">${lockIcon(!!selRelic.locked, 12)}</button>
                  </div>
                </div>
              </div>

              <div class="hsr-main-stat" title="${STAT_META[selStats.mainKey]?.desc || ''}">
                <span class="hsr-ms-lbl">${statIcon(selStats.mainKey, 15)} ${STAT_META[selStats.mainKey].label}</span>
                <strong class="hsr-ms-val">${fmtStatVal(selStats.mainKey, selStats.mainVal)}</strong>
              </div>

              <div class="hsr-sub-table">
                <div class="hsr-sub-cap">SUB-STATS <span>${selStats.subs.length}/4</span></div>
                ${[0, 1, 2, 3].map(idx => {
                  const sb = selStats.subs[idx];
                  if (!sb) {
                    const unlockLvl = idx === 2 ? 3 : 6;
                    return `<div class="hsr-sub-row empty"><span>Unlocks at milestone Lv.${unlockLvl}</span><span>—</span></div>`;
                  }
                  const rolls = selRelic.subs[idx]?.rolls || 0;
                  return `
                    <div class="hsr-sub-row" title="${STAT_META[sb.key]?.desc || ''}">
                      <span class="hsr-sr-lbl">${statIcon(sb.key, 12)} ${STAT_META[sb.key].label}</span>
                      <span class="hsr-sr-right">
                        ${rolls > 0 ? `<em class="hsr-roll-tag">+${rolls}</em>` : ''}
                        <strong>${fmtStatVal(sb.key, sb.val)}</strong>
                      </span>
                    </div>
                  `;
                }).join('')}
              </div>

              <div class="hsr-set-box">
                <div class="hsr-set-preview-row">
                  ${ASSETS[selSet.art] ? `<img src="${ASSETS[selSet.art]}" alt="${selSet.short} Set" class="hsr-set-preview-img" />` : ''}
                  <div class="hsr-set-preview-meta">
                    <div class="hsr-set-head">
                      <span>Set Preview: ${selSet.short}</span>
                      <span class="hsr-set-cnt ${eqSetCount >= 2 ? 'on' : ''}">${eqSetCount}/4</span>
                    </div>
                    <div class="hsr-set-line ${eqSetCount >= 2 ? 'on' : ''}"><strong>2-Pc</strong> ${selSet.bonus2}</div>
                    <div class="hsr-set-line ${eqSetCount >= 4 ? 'on' : ''}"><strong>4-Pc</strong> ${selSet.bonus4}</div>
                  </div>
                </div>
              </div>
            </section>
          ` : `
            <section class="hsr-panel hsr-sheet-col">
              <div class="hsr-empty-vault">Select or forge a <strong>${selSlotObj.name}</strong> vessel to inspect its stats.</div>
            </section>
          `;

          // Column 3: HSR Compare OR Enhance Workbench
          const showEnhance = selRelic && (isSelEqHere || canopicEnhanceMode);
          const workColHtml = (() => {
            if (!selRelic) {
              return `<section class="hsr-panel hsr-work-col"><div class="hsr-empty-vault">Equip or forge a vessel to compare &amp; enhance.</div></section>`;
            }
            if (!showEnhance) {
              const pv = previewCanopicEquip(d.id, selRelic.uid);
              const sv = calcCanopicSalvageValue(selRelic);
              const canSalv = !selHolder && !selRelic.locked;
              const statRows = pv ? Object.entries(pv.statDeltas)
                .filter(([, v]) => Math.abs(v) >= (Math.abs(v) < 2 ? 0.009 : 1))
                .map(([k, v]) => {
                  const isPct = k !== 'hp' && k !== 'atk' && k !== 'def';
                  const bVal = isPct ? `${Math.round(pv.beforeStats[k] * 100)}%` : Math.round(pv.beforeStats[k]).toLocaleString();
                  const aVal = isPct ? `${Math.round(pv.afterStats[k] * 100)}%` : Math.round(pv.afterStats[k]).toLocaleString();
                  const dStr = isPct ? `${v > 0 ? '+' : ''}${Math.round(v * 100)}%` : `${v > 0 ? '+' : ''}${Math.round(v)}`;
                  return `
                    <div class="hsr-cmp-row">
                      <span class="hsr-cmp-lbl">${STAT_META[k].short}</span>
                      <span class="hsr-cmp-vals">${bVal} → <strong>${aVal}</strong></span>
                      <span class="hsr-cmp-delta ${v > 0 ? 'pos' : 'neg'}">${dStr}</span>
                    </div>
                  `;
                }).join('') : '';
              const setShiftHtml = pv && (pv.gainedSets.length || pv.lostSets.length) ? `
                <div class="hsr-set-shifts">
                  ${pv.gainedSets.map(s => `<span class="cds-pill pos">+ ${s.short} (${s.tier}pc)</span>`).join('')}
                  ${pv.lostSets.map(s => `<span class="cds-pill neg">- ${s.short} (${s.tier}pc)</span>`).join('')}
                </div>
              ` : '';
              const skCls = !pv ? 'neu' : (pv.sekhemDelta > 0 ? 'pos' : (pv.sekhemDelta < 0 ? 'neg' : 'neu'));
              return `
                <section class="hsr-panel hsr-work-col">
                  <div class="hsr-col-head"><span>${eqUid ? 'Compare vs Equipped' : 'Empty Slot Preview'}</span></div>
                  <div class="hsr-sekhem-hero ${skCls}">
                    <small>SEKHEM IMPACT</small>
                    <strong>${pv ? `${pv.sekhemDelta > 0 ? '+' : ''}${pv.sekhemDelta.toLocaleString()}` : '0'}</strong>
                    ${pv ? `<span>${pv.beforeSekhem.toLocaleString()} → ${pv.afterSekhem.toLocaleString()}</span>` : ''}
                  </div>
                  <div class="hsr-cmp-list">${statRows || `<div class="cds-hint">No net stat change</div>`}</div>
                  ${setShiftHtml}
                  <div class="hsr-work-actions">
                    <button type="button" class="brass-btn gold" id="btnEquipSelCanopic">${selHolder && selHolder.id !== d.id ? `Swap from ${selHolder.name}` : (eqUid ? 'Equip & Replace' : 'Equip Vessel')}</button>
                    <div class="hsr-work-subbtns">
                      <button type="button" class="brass-btn mini-btn" id="btnOpenEnhanceMode">Enhance (+${selLvl})</button>
                      ${canSalv ? `<button type="button" class="brass-btn mini-btn is-salvage-btn" id="btnSalvageSelCanopic">${salvageIcon(11)} Salvage (+${sv.gold}G • ${sv.dust}D)</button>` : ''}
                    </div>
                  </div>
                </section>
              `;
            }

            // Enhance Workbench Mode
            const cost1 = calcCanopicEnhanceCost(selLvl);
            const cost3 = calcCanopicEnhanceMultiCost(selLvl, 3);
            const nextMain1 = calcCanopicNextMainVal(selRelic);
            const lvl3Target = Math.min(15, selLvl + 3);
            const nextMain3 = (selRelic.mainBase || 0.08) * (1 + (lvl3Target - 1) * 0.12);
            const crosses3 = [3, 6, 9, 12, 15].filter(m => m > selLvl && m <= lvl3Target);
            const crosses1 = crosses3.includes(selLvl + 1);
            return `
              <section class="hsr-panel hsr-work-col">
                <div class="hsr-col-head">
                  <span>Enhance Vessel</span>
                  ${!isSelEqHere ? `<button type="button" class="hsr-link-btn" id="btnBackToCompare">← Compare</button>` : `<span class="hsr-lvl-mini">Lv.${selLvl}/15</span>`}
                </div>
                <div class="hsr-milestone-track">
                  ${[3, 6, 9, 12, 15].map(m => {
                    const done = selLvl >= m;
                    const next = !done && m === [3, 6, 9, 12, 15].find(x => x > selLvl);
                    return `<div class="hsr-ms-node ${done ? 'done' : ''} ${next ? 'next' : ''}"><span class="hsr-ms-dot"></span><small>Lv.${m}</small></div>`;
                  }).join('')}
                </div>
                <div class="hsr-enh-preview">
                  <div class="hsr-ep-row">
                    <span>${STAT_META[selStats.mainKey].short} (+1 Lv)</span>
                    <strong>${fmtStatVal(selStats.mainKey, selStats.mainVal)} ${selLvl < 15 ? `→ <em>${fmtStatVal(selStats.mainKey, nextMain1)}</em>` : '(MAX)'}</strong>
                  </div>
                  ${selLvl <= 12 ? `
                    <div class="hsr-ep-row">
                      <span>${STAT_META[selStats.mainKey].short} (+3 Lv)</span>
                      <strong>${fmtStatVal(selStats.mainKey, selStats.mainVal)} → <em>${fmtStatVal(selStats.mainKey, nextMain3)}</em></strong>
                    </div>
                  ` : ''}
                </div>
                ${crosses3.length ? `<div class="hsr-milestone-alert">★ ${crosses1 ? `Lv.${selLvl + 1}` : `Lv.${crosses3[0]}`} triggers a <strong>${selStats.subs.length < 4 ? 'new sub-stat unlock' : 'sub-stat upgrade roll'}</strong>!</div>` : `<div class="hsr-milestone-alert muted">${selLvl >= 15 ? 'All enhancement milestones reached.' : 'Next sub-stat roll unlocks every 3 levels.'}</div>`}
                <div class="hsr-work-actions">
                  <div class="hsr-enh-btns">
                    <button type="button" class="brass-btn gold" id="btnEnhCanopic" ${selLvl >= 15 || state.gold < cost1.gold || state.dust < cost1.dust ? 'disabled' : ''}>
                      ${selLvl >= 15 ? 'MAX LEVEL' : `Enhance +1 (${cost1.gold}G • ${cost1.dust}D)`}
                    </button>
                    ${selLvl <= 12 ? `
                      <button type="button" class="brass-btn gold mini-btn" id="btnEnhCanopic3" ${state.gold < cost3.gold || state.dust < cost3.dust ? 'disabled' : ''} title="Enhance 3 levels (${cost3.gold}G • ${cost3.dust}D)">+3 (${cost3.gold}G • ${cost3.dust}D)</button>
                    ` : ''}
                  </div>
                  <div class="hsr-work-subbtns">
                    ${isSelEqHere
                      ? `<button type="button" class="brass-btn mini-btn" id="btnUnequipCanopic">Unequip Vessel</button>`
                      : `<button type="button" class="brass-btn mini-btn" id="btnEquipSelCanopic">Equip Vessel</button>`}
                  </div>
                </div>
              </section>
            `;
          })();

          return `
            <div class="hsr-canopic-workshop">
              ${slotStripHtml}
              <div class="hsr-canopic-grid">
                ${vaultColHtml}
                ${sheetColHtml}
                ${workColHtml}
              </div>
            </div>
          `;
        })();

        bodyHtml = `
          <div class="arsenal-drawer canopic-wide ${animCls}">
            <div class="arsenal-drawer-top">
              <div class="arsenal-tabs" role="tablist" aria-label="Arsenal Category">
                <button type="button" class="arsenal-tab ${arsenalTab === 'weapon' ? 'active' : ''}" data-atab="weapon">Weapon</button>
                <button type="button" class="arsenal-tab ${arsenalTab === 'scroll' ? 'active' : ''}" data-atab="scroll">Scroll</button>
                <button type="button" class="arsenal-tab ${arsenalTab === 'canopic' ? 'active' : ''}" data-atab="canopic">Canopic</button>
              </div>
              <div class="arsenal-top-right">
                ${arsenalTab === 'canopic' ? `${setPillHtml}<button type="button" class="brass-btn mini-btn" id="btnAutoEquipCanopic" title="Automatically equip the highest-Sekhem available vessels">Auto-Equip</button>` : ''}
                <div class="sekhem-crest compact" id="sekhemBadge"><span class="sekhem-glyph">${sekhemIcon(14)}</span><span class="sekhem-lbl">SEKHEM</span><strong class="sekhem-val">${sek.toLocaleString()}</strong></div>
              </div>
            </div>
            ${arsenalTab === 'weapon' ? wSectionHtml : (arsenalTab === 'scroll' ? sSectionHtml : canSectionHtml)}
          </div>
        `;
      }
    }

    det.innerHTML = tabsHtml + bodyHtml;
    if (!shouldAnimate && det) det.scrollTop = prevDetScroll;
    if (!shouldAnimate) {
      const vp = document.getElementById('canopicPick'); if (vp) vp.scrollTop = prevVaultScroll;
      const wp = document.getElementById('wpnPick'); if (wp) wp.scrollTop = prevWpnScroll;
      const sp = document.getElementById('scrPick'); if (sp) sp.scrollTop = prevScrScroll;
    }
    det.querySelectorAll('.subtab-btn').forEach(b => b.addEventListener('click', () => { rosterSubTab = b.dataset.rtab; renderRoster(); }));
    det.querySelectorAll('[data-jump-gear]').forEach(b => b.addEventListener('click', () => {
      rosterSubTab = 'gear';
      const tgt = b.dataset.jumpGear;
      if (tgt === 'weapon' || tgt === 'scroll' || tgt === 'canopic') arsenalTab = tgt;
      if (b.dataset.jumpCslot) { selectedCanopicSlot = b.dataset.jumpCslot; selectedCanopicUid = null; canopicEnhanceMode = false; }
      renderRoster();
    }));
    det.querySelectorAll('[data-jump-pyramid]').forEach(b => b.addEventListener('click', () => { rosterSubTab = 'pyramid'; renderRoster(); }));
    const goConv = det.querySelector('#btnGoConvene');
    if (goConv) goConv.onclick = () => openScreen('summon');
    det.querySelectorAll('[data-go-banner]').forEach(b => b.onclick = () => { state.selectedBanner = b.dataset.goBanner; openScreen('summon'); });

    const spawnSekhemPop = (beforeSek, afterSek) => {
      const diff = afterSek - beforeSek;
      if (!diff) return;
      const badge = det.querySelector('#sekhemBadge') || det.querySelector('.subtab-bar');
      if (badge) {
        const pop = document.createElement('div');
        pop.className = `sekhem-delta-pop ${diff > 0 ? 'up' : 'down'}`;
        pop.textContent = `${diff > 0 ? '+' : ''}${diff.toLocaleString()} SEKHEM`;
        badge.appendChild(pop);
        setTimeout(() => pop.remove(), 1250);
      }
      showToast(`Sekhem ${diff > 0 ? '+' : ''}${diff.toLocaleString()} (Now ${afterSek.toLocaleString()})`);
    };

    if (o && rosterSubTab === 'pyramid') {
      det.querySelectorAll('.pyr-tier, .hsr-pyr-row').forEach(btn => btn.onclick = () => {
        selectedPyramidTier = +btn.dataset.ptier;
        sfx.cardSelect();
        renderRoster();
      });
      const triggerPyramidAwakenVfx = (tierNum) => {
        const stage = det.querySelector('#gizaPyramidStage');
        const vfx = det.querySelector('#pyrVfxLayer');
        const tierEl = det.querySelector(`.pyr-tier.t-${tierNum}`);
        if (tierEl) {
          tierEl.classList.remove('just-awakened');
          void tierEl.offsetWidth;
          tierEl.classList.add('just-awakened');
          setTimeout(() => tierEl.classList.remove('just-awakened'), 1050);
        }
        if (vfx) {
          // Vertical solar light beam rising through the apex
          const beam = document.createElement('div');
          beam.className = 'pyr-beam';
          vfx.appendChild(beam);
          setTimeout(() => beam.remove(), 1100);

          // Expanding golden shockwave ring
          const ring = document.createElement('div');
          ring.className = 'pyr-shockwave';
          vfx.appendChild(ring);
          setTimeout(() => ring.remove(), 980);

          // 24 golden diamond ember burst
          const cols = tierNum === 5
            ? ['#fff8d8', '#ffd86b', '#f5a642', '#fff2be']
            : ['#fff4cc', '#f5d073', '#c99a42', '#ffd984'];
          for (let i = 0; i < 24; i++) {
            const em = document.createElement('span');
            em.className = 'pyr-ember';
            const ang = (Math.PI * 2 * i) / 24 + (Math.random() - 0.5) * 0.25;
            const dist = 62 + Math.random() * 128;
            const tx = Math.round(Math.cos(ang) * dist);
            const ty = Math.round(Math.sin(ang) * dist - 42);
            const sz = 4 + Math.random() * 6;
            em.style.setProperty('--tx', `${tx}px`);
            em.style.setProperty('--ty', `${ty}px`);
            em.style.setProperty('--dur', `${0.68 + Math.random() * 0.45}s`);
            em.style.setProperty('--delay', `${Math.random() * 0.08}s`);
            em.style.width = `${sz}px`;
            em.style.height = `${sz}px`;
            em.style.background = cols[i % cols.length];
            em.style.boxShadow = `0 0 10px ${cols[i % cols.length]}`;
            vfx.appendChild(em);
            setTimeout(() => em.remove(), 1250);
          }
        }
        if (stage) {
          stage.classList.remove('awaken-pulse');
          void stage.offsetWidth;
          stage.classList.add('awaken-pulse');
          setTimeout(() => stage.classList.remove('awaken-pulse'), 900);
        }
      };
      const feedBtn = document.getElementById('btnFeedPyramid');
      if (feedBtn) feedBtn.onclick = () => {
        const beforeSek = calcSekhem(d.id);
        const res = feedPyramidDupe(d.id);
        if (res) {
          sfx.mythicBurst(res.tier === 5);
          selectedPyramidTier = res.tier;
          updateCurrencies();
          renderRoster();
          triggerPyramidAwakenVfx(res.tier);
          const afterSek = calcSekhem(d.id);
          spawnSekhemPop(beforeSek, afterSek);
          const panel = det.querySelector('.pyramid-panel');
          if (panel) { panel.classList.add('insight-flash'); setTimeout(() => panel.classList.remove('insight-flash'), 900); }
        }
      };
    }

    if (o && rosterSubTab === 'overview') {
      const fTog = document.getElementById('btnToggleFullStats');
      if (fTog) fTog.onclick = () => { showFullStats = !showFullStats; sfx.cardSelect(); renderRoster(); };
      const st = calcDeityStats(d.id);
      const dustCost = DEITY_LEVEL.dustCost(o.lvl);
      const inSq = state.squad.includes(d.id);
      document.getElementById('btnSqTog').onclick = () => {
        if (inSq) { openScreen('map'); return; }
        if (state.squad.length < 4) state.squad.push(d.id);
        saveState(); renderRoster();
        showToast(`${d.name.split(',')[0]} deployed to Squad`);
      };
      document.getElementById('btnFavTog').onclick = () => { state.favoriteDeity = d.id; saveState(); renderRoster(); showToast(`${d.name.split(',')[0]} set as Sanctuary Guardian`); };
      const spawnStatDelta = (before, beforeSek) => {
        const after = calcDeityStats(d.id);
        const dHp = after.hp - before.hp, dAtk = after.atk - before.atk;
        const row = det.querySelector('.stat-row');
        if (row && (dHp > 0 || dAtk > 0)) {
          const pop = document.createElement('div');
          pop.className = 'stat-delta-pop';
          pop.textContent = `+${dHp} HP • +${dAtk} ATK`;
          row.appendChild(pop);
          setTimeout(() => pop.remove(), 1100);
        }
        spawnSekhemPop(beforeSek, calcSekhem(d.id));
      };
      const btnL1 = document.getElementById('btnLvl1');
      if (btnL1) btnL1.onclick = () => {
        if (o.lvl < st.lvlCap && state.dust >= dustCost) {
          const before = calcDeityStats(d.id), beforeSek = calcSekhem(d.id);
          state.dust -= dustCost; o.lvl++; saveState(); sfx.levelUp(); updateCurrencies(); renderRoster();
          spawnStatDelta(before, beforeSek);
        }
      };
      const btnL5 = document.getElementById('btnLvl5');
      if (btnL5) btnL5.onclick = () => {
        const before = calcDeityStats(d.id), beforeSek = calcSekhem(d.id);
        let gained = 0;
        for (let i = 0; i < 5; i++) {
          const cap = DEITY_LEVEL.lvlCapForInsight(o.insight || 0);
          const c = DEITY_LEVEL.dustCost(o.lvl);
          if (o.lvl < cap && state.dust >= c) { state.dust -= c; o.lvl++; gained++; }
        }
        if (gained > 0) { saveState(); sfx.levelUp(); updateCurrencies(); renderRoster(); spawnStatDelta(before, beforeSek); }
      };
      const ascBtn = document.getElementById('btnAscendInsight');
      if (ascBtn) ascBtn.onclick = () => {
        const before = calcDeityStats(d.id), beforeSek = calcSekhem(d.id);
        if (ascendInsight(d.id)) {
          sfx.insightAscend(); updateCurrencies(); renderRoster(); spawnStatDelta(before, beforeSek);
          const dFloat = det.querySelector('.dossier-float');
          if (dFloat) { dFloat.classList.add('insight-flash'); setTimeout(() => dFloat.classList.remove('insight-flash'), 900); }
          showToast(`${d.name.split(',')[0]} ascended to Insight I${o.insight}!`);
        }
      };
    }
    if (o && rosterSubTab === 'gear') {
      det.querySelectorAll('.arsenal-tab').forEach(b => b.onclick = () => {
        arsenalTab = b.dataset.atab;
        sfx.cardSelect();
        renderRoster();
      });
      det.querySelectorAll('#wpnPick .hsr-tile[data-wid]').forEach(b => b.onclick = () => {
        selectedWeaponId = b.dataset.wid;
        weaponEnhanceMode = (o.weapon === selectedWeaponId);
        sfx.cardSelect();
        renderRoster();
      });
      det.querySelectorAll('#scrPick .hsr-tile[data-sid]').forEach(b => b.onclick = () => {
        selectedScrollId = b.dataset.sid;
        scrollEnhanceMode = (o.scroll === selectedScrollId);
        sfx.cardSelect();
        renderRoster();
      });
      const eqWBtn = document.getElementById('btnEquipSelWpn');
      if (eqWBtn && selectedWeaponId) eqWBtn.onclick = () => {
        const beforeSek = calcSekhem(d.id);
        Object.values(state.deities).forEach(x => { if (x.weapon === selectedWeaponId) x.weapon = null; });
        o.weapon = selectedWeaponId; weaponEnhanceMode = false; saveState(); sfx.cardSwap(); renderRoster();
        spawnSekhemPop(beforeSek, calcSekhem(d.id));
      };
      const eqSBtn = document.getElementById('btnEquipSelScr');
      if (eqSBtn && selectedScrollId) eqSBtn.onclick = () => {
        const beforeSek = calcSekhem(d.id);
        Object.values(state.deities).forEach(x => { if (x.scroll === selectedScrollId) x.scroll = null; });
        o.scroll = selectedScrollId; scrollEnhanceMode = false; saveState(); sfx.cardSwap(); renderRoster();
        spawnSekhemPop(beforeSek, calcSekhem(d.id));
      };
      const owEnh = document.getElementById('btnOpenWpnEnh');
      if (owEnh) owEnh.onclick = () => { weaponEnhanceMode = true; renderRoster(); };
      const bwCmp = document.getElementById('btnBackWpnCmp');
      if (bwCmp) bwCmp.onclick = () => { weaponEnhanceMode = false; renderRoster(); };
      const osEnh = document.getElementById('btnOpenScrEnh');
      if (osEnh) osEnh.onclick = () => { scrollEnhanceMode = true; renderRoster(); };
      const bsCmp = document.getElementById('btnBackScrCmp');
      if (bsCmp) bsCmp.onclick = () => { scrollEnhanceMode = false; renderRoster(); };
      const uw = document.getElementById('btnUnequipWpn');
      if (uw) uw.onclick = () => { const bs = calcSekhem(d.id); o.weapon = null; weaponEnhanceMode = false; saveState(); renderRoster(); spawnSekhemPop(bs, calcSekhem(d.id)); };
      const us = document.getElementById('btnUnequipScr');
      if (us) us.onclick = () => { const bs = calcSekhem(d.id); o.scroll = null; scrollEnhanceMode = false; saveState(); renderRoster(); spawnSekhemPop(bs, calcSekhem(d.id)); };
      const bw = document.getElementById('btnLvlWpn');
      if (bw && selectedWeaponId) bw.onclick = () => {
        const bs = calcSekhem(d.id);
        if (levelUpGear('weapon', selectedWeaponId)) { sfx.levelUp(); updateCurrencies(); renderRoster(); spawnSekhemPop(bs, calcSekhem(d.id)); }
      };
      const bw5 = document.getElementById('btnLvlWpn5');
      if (bw5 && selectedWeaponId) bw5.onclick = () => {
        const bs = calcSekhem(d.id);
        if (levelUpGearMulti('weapon', selectedWeaponId, 5) > 0) { sfx.levelUp(); updateCurrencies(); renderRoster(); spawnSekhemPop(bs, calcSekhem(d.id)); }
      };
      const bsBtn = document.getElementById('btnLvlScr');
      if (bsBtn && selectedScrollId) bsBtn.onclick = () => {
        const bs = calcSekhem(d.id);
        if (levelUpGear('scroll', selectedScrollId)) { sfx.levelUp(); updateCurrencies(); renderRoster(); spawnSekhemPop(bs, calcSekhem(d.id)); }
      };
      const bs5Btn = document.getElementById('btnLvlScr5');
      if (bs5Btn && selectedScrollId) bs5Btn.onclick = () => {
        const bs = calcSekhem(d.id);
        if (levelUpGearMulti('scroll', selectedScrollId, 5) > 0) { sfx.levelUp(); updateCurrencies(); renderRoster(); spawnSekhemPop(bs, calcSekhem(d.id)); }
      };
      // HSR-Style Canopic Relics Workshop Events
      det.querySelectorAll('.hsr-slot-card').forEach(btn => btn.onclick = () => {
        selectedCanopicSlot = btn.dataset.cslot;
        selectedCanopicUid = o.canopics?.[selectedCanopicSlot] || null;
        canopicEnhanceMode = false;
        sfx.cardSelect();
        renderRoster();
      });
      det.querySelectorAll('.canopic-set-pill').forEach(btn => btn.onclick = () => {
        canopicSetFilter = btn.dataset.cfilter;
        sfx.cardSelect();
        renderRoster();
      });
      det.querySelectorAll('#canopicPick .hsr-tile[data-cuid]').forEach(tile => tile.onclick = () => {
        selectedCanopicUid = tile.dataset.cuid;
        canopicEnhanceMode = (o.canopics?.[selectedCanopicSlot] === selectedCanopicUid);
        sfx.cardSelect();
        renderRoster();
      });
      const autoEqBtn = document.getElementById('btnAutoEquipCanopic');
      if (autoEqBtn) autoEqBtn.onclick = () => {
        const res = autoEquipCanopics(d.id);
        if (res.changed) {
          selectedCanopicUid = o.canopics?.[selectedCanopicSlot] || null;
          sfx.levelUp();
          renderRoster();
          spawnSekhemPop(res.beforeSekhem, res.afterSekhem);
          showToast(`Auto-Equipped optimal vessels (${res.afterSekhem >= res.beforeSekhem ? '+' : ''}${res.afterSekhem - res.beforeSekhem} Sekhem)`);
        } else {
          showToast('Optimal available vessels are already equipped.');
        }
      };
      const forgeBtn = document.getElementById('btnForgeCanopic');
      if (forgeBtn) forgeBtn.onclick = () => {
        const pref = canopicSetFilter !== 'all' ? canopicSetFilter : null;
        const r = forgeCanopic(pref);
        if (r) {
          selectedCanopicSlot = r.slot;
          selectedCanopicUid = r.uid;
          canopicEnhanceMode = false;
          sfx.reveal(r.rarity);
          updateCurrencies();
          renderRoster();
          showToast(`Forged ${CANOPIC_SET_MAP[r.setId].name} ${r.slot.toUpperCase()} (${RARITY[r.rarity].label})!`);
        }
      };
      const lockSelBtn = document.getElementById('btnLockSelCanopic');
      if (lockSelBtn) lockSelBtn.onclick = () => {
        if (!selectedCanopicUid) return;
        const locked = toggleLockCanopic(selectedCanopicUid);
        sfx.cardSelect();
        renderRoster();
        showToast(locked ? 'Vessel locked (protected from salvage).' : 'Vessel unlocked.');
      };
      const bulkBtn = document.getElementById('btnSalvageBulk');
      if (bulkBtn) bulkBtn.onclick = () => {
        const res = salvageCanopicsBulk(selectedCanopicSlot, canopicSetFilter);
        if (res.count > 0) {
          selectedCanopicUid = o.canopics?.[selectedCanopicSlot] || null;
          sfx.coin();
          updateCurrencies();
          renderRoster();
          showToast(`Salvaged ${res.count} vessel${res.count > 1 ? 's' : ''}: +${res.gold}G & +${res.dust}D`);
        }
      };
      const eqSelBtn = document.getElementById('btnEquipSelCanopic');
      if (eqSelBtn && selectedCanopicUid) eqSelBtn.onclick = () => {
        const bs = calcSekhem(d.id);
        if (equipCanopic(d.id, selectedCanopicUid)) {
          canopicEnhanceMode = false;
          sfx.cardSwap();
          renderRoster();
          spawnSekhemPop(bs, calcSekhem(d.id));
        }
      };
      const salvSelBtn = document.getElementById('btnSalvageSelCanopic');
      if (salvSelBtn && selectedCanopicUid) salvSelBtn.onclick = () => {
        const val = salvageCanopic(selectedCanopicUid);
        if (val) {
          selectedCanopicUid = o.canopics?.[selectedCanopicSlot] || null;
          sfx.coin();
          updateCurrencies();
          renderRoster();
          showToast(`Salvaged vessel: +${val.gold}G & +${val.dust}D`);
        }
      };
      const openEnhBtn = document.getElementById('btnOpenEnhanceMode');
      if (openEnhBtn) openEnhBtn.onclick = () => { canopicEnhanceMode = true; renderRoster(); };
      const backCmpBtn = document.getElementById('btnBackToCompare');
      if (backCmpBtn) backCmpBtn.onclick = () => { canopicEnhanceMode = false; renderRoster(); };
      const unCan = document.getElementById('btnUnequipCanopic');
      if (unCan) unCan.onclick = () => {
        const bs = calcSekhem(d.id);
        if (unequipCanopic(d.id, selectedCanopicSlot)) {
          canopicEnhanceMode = false;
          renderRoster();
          spawnSekhemPop(bs, calcSekhem(d.id));
        }
      };
      const doEnhance = (steps) => {
        const uid = selectedCanopicUid || o.canopics?.[selectedCanopicSlot];
        if (!uid) return;
        const bs = calcSekhem(d.id);
        const res = enhanceCanopic(uid, steps);
        if (res) {
          sfx.levelUp(); updateCurrencies(); renderRoster();
          spawnSekhemPop(bs, calcSekhem(d.id));
          const notes = [];
          if (res.unlockedSubs?.length) notes.push(`New sub-stat: ${res.unlockedSubs.map(k => STAT_META[k].label).join(', ')}`);
          if (res.boostedSubs?.length) notes.push(`Boosted: ${res.boostedSubs.map(k => STAT_META[k].label).join(', ')}`);
          if (notes.length) showToast(`Lv.${res.relic.lvl}! ${notes.join(' • ')}`);
        }
      };
      const enhCan = document.getElementById('btnEnhCanopic');
      if (enhCan) enhCan.onclick = () => doEnhance(1);
      const enhCan3 = document.getElementById('btnEnhCanopic3');
      if (enhCan3) enhCan3.onclick = () => doEnhance(3);
    }
  }

  /* =========================================================
     7. EXCHANGE SHOP & ROYAL DECREES
  ========================================================= */
  function renderShop() {
    if (typeof window !== 'undefined' && window.__raReactShop) {
      window.__raNotifyState?.();
      return;
    }
    const grid = document.getElementById('shopGrid');
    const ambEl = document.getElementById('exchangeAmbient');
    const featured = SHOP_ITEMS.find(x => x.id === 'shop_ra') || SHOP_ITEMS.find(x => x.kind === 'deity');
    const sideRelics = SHOP_ITEMS.filter(x => x.id !== featured?.id && (x.kind === 'deity' || x.kind === 'weapon'));
    const supplies = SHOP_ITEMS.filter(x => x.kind === 'ankh' || x.kind === 'dust');

    if (ambEl && featured?.kind === 'deity') {
      ambEl.style.backgroundImage = `url(${HD_DEITY_SPLASHES[featured.itemId] || ASSETS['card_' + featured.itemId]})`;
    }

    const ownedBadge = (it) => {
      if (it.kind === 'deity') {
        const o = state.deities[it.itemId];
        if (!o) return '<span class="exch-status is-new">NOT RECRUITED</span>';
        const p = (o.pyramidTier || 0) + (o.dups || 0);
        if (p >= 5) return '<span class="exch-status is-max">MAX • P5</span>';
        return `<span class="exch-status is-owned">OWNED • P${o.pyramidTier || 0}${o.dups ? ` (+${o.dups})` : ''}</span>`;
      }
      if (it.kind === 'weapon') {
        const w = state.weapons[it.itemId];
        if (!w) return '<span class="exch-status is-new">UNFORGED</span>';
        if (w.refine >= 5) return '<span class="exch-status is-max">MAX • R5</span>';
        return `<span class="exch-status is-owned">OWNED • R${w.refine}</span>`;
      }
      if (it.kind === 'ankh') return `<span class="exch-status is-owned">IN VAULT • ${state.ankh.toLocaleString()}</span>`;
      if (it.kind === 'dust') return `<span class="exch-status is-owned">IN VAULT • ${state.dust.toLocaleString()}</span>`;
      return '';
    };

    const buyBtn = (it, label = 'Exchange', extraCls = '') => {
      const canBuy = state.scarabDust >= it.cost;
      return `
        <button class="brass-btn exch-buy-btn ${canBuy ? 'gold' : ''} ${extraCls}" data-sid="${it.id}" ${!canBuy ? 'disabled' : ''}>
          <span>${label}</span>
          <span class="exch-cost"><img src="${ASSETS.ico_scarab}" class="cur-img sm" alt=""/> ${it.cost.toLocaleString()}</span>
        </button>
      `;
    };

    let featuredHtml = '';
    if (featured) {
      const d = featured.kind === 'deity' ? DEITY_MAP[featured.itemId] : null;
      const artUrl = d ? (HD_DEITY_SPLASHES[d.id] || ASSETS['card_' + d.id]) : ASSETS.splash_ra;
      const el = d ? ELEMENTS[d.element] : null;
      const rarityKey = d?.rarity || 'mythic';
      featuredHtml = `
        <article class="exch-featured r-${rarityKey}">
          <div class="exch-featured-bg" style="background-image:url(${artUrl})"></div>
          <div class="exch-featured-scrim"></div>
          <div class="exch-featured-shimmer"></div>
          <span class="card-corner tl"></span><span class="card-corner tr"></span>
          <span class="card-corner bl"></span><span class="card-corner br"></span>
          <div class="exch-featured-top">
            <span class="exch-kicker">GRAND SOVEREIGN OFFERING</span>
            ${ownedBadge(featured)}
          </div>
          <div class="exch-featured-body">
            <div class="exch-meta-row">
              <span class="exch-rarity" style="color:${rarityColor(rarityKey)}">${RARITY[rarityKey].label}</span>
              ${el ? `<span class="exch-el" style="color:${el.color}">${elementIcon(d.element, 14)} ${el.label}</span>` : ''}
              ${d ? `<span class="exch-role">${d.role}</span>` : ''}
            </div>
            <div class="exch-stars" style="color:${rarityColor(rarityKey)}">${'★'.repeat(5)}</div>
            <h3 class="exch-featured-name">${featured.name}</h3>
            ${d?.quotes?.[0] ? `<p class="exch-quote">“${d.quotes[0]}”</p>` : ''}
            <p class="exch-featured-desc">${featured.desc}</p>
            <div class="exch-featured-actions">
              ${buyBtn(featured, d ? 'Invoke Sovereign' : 'Exchange', 'is-hero')}
              <span class="exch-note">Plays full splash reveal on exchange</span>
            </div>
          </div>
        </article>
      `;
    }

    const sideHtml = sideRelics.map(it => {
      const isDeity = it.kind === 'deity';
      const meta = isDeity ? DEITY_MAP[it.itemId] : WEAPON_MAP[it.itemId];
      const rarityKey = meta?.rarity || 'legendary';
      const artUrl = isDeity
        ? (HD_DEITY_SPLASHES[it.itemId] || ASSETS['card_' + it.itemId])
        : (ASSETS['splash_' + it.itemId] || ASSETS[meta?.art || 'wpn_scepter']);
      const el = isDeity && meta ? ELEMENTS[meta.element] : null;
      return `
        <article class="exch-banner r-${rarityKey} ${isDeity ? 'is-deity' : 'is-weapon'}">
          <div class="exch-banner-bg" style="background-image:url(${artUrl})"></div>
          <div class="exch-banner-scrim"></div>
          <span class="card-corner tl"></span><span class="card-corner tr"></span>
          <span class="card-corner bl"></span><span class="card-corner br"></span>
          <div class="exch-banner-content">
            <div class="exch-banner-top">
              <div class="exch-meta-row">
                <span class="exch-rarity" style="color:${rarityColor(rarityKey)}">${RARITY[rarityKey].label}</span>
                ${el ? `<span class="exch-el" style="color:${el.color}">${elementIcon(meta.element, 13)} ${el.label}</span>` : `<span class="exch-role">SIGNATURE RELIC</span>`}
              </div>
              ${ownedBadge(it)}
            </div>
            <div class="exch-banner-mid">
              <div class="exch-stars sm" style="color:${rarityColor(rarityKey)}">${'★'.repeat(5)}</div>
              <h4 class="exch-banner-name">${it.name}</h4>
              <p class="exch-banner-desc">${it.desc}</p>
            </div>
            <div class="exch-banner-foot">
              ${buyBtn(it, isDeity ? 'Recruit' : 'Forge Relic')}
            </div>
          </div>
        </article>
      `;
    }).join('');

    const suppliesHtml = supplies.map(it => {
      const isAnkh = it.kind === 'ankh';
      const artUrl = isAnkh ? ASSETS.shop_ankh_bundle : ASSETS.shop_dust_coffer;
      return `
        <article class="exch-supply-card ${isAnkh ? 'is-ankh' : 'is-dust'}">
          <div class="exch-supply-art">
            <img src="${artUrl}" alt="" />
          </div>
          <div class="exch-supply-info">
            <div class="exch-supply-head">
              <span class="exch-supply-tag">${isAnkh ? 'SUMMONING SEAL' : 'ASCENSION MATERIAL'}</span>
              ${ownedBadge(it)}
            </div>
            <h4 class="exch-supply-name">${it.name}</h4>
            <p class="exch-supply-desc">${it.desc}</p>
          </div>
          <div class="exch-supply-cta">
            ${buyBtn(it, 'Exchange')}
          </div>
        </article>
      `;
    }).join('');

    grid.innerHTML = `
      <div class="exchange-hero-grid">
        ${featuredHtml}
        <div class="exch-side-stack">
          ${sideHtml}
        </div>
      </div>
      <div class="exch-section-head">
        <span class="exch-section-kicker">SACRED SUPPLIES & SEALS</span>
        <span class="exch-section-line"></span>
      </div>
      <div class="exch-supplies-grid">
        ${suppliesHtml}
      </div>
    `;

    grid.querySelectorAll('button[data-sid]').forEach(b => b.onclick = () => {
      const it = SHOP_ITEMS.find(x => x.id === b.dataset.sid);
      if (!it || state.scarabDust < it.cost) return;
      state.scarabDust -= it.cost;

      let spotlightItem = null;
      if (it.kind === 'ankh') {
        state.ankh += it.amount;
        sfx.reveal('legendary');
      } else if (it.kind === 'dust') {
        state.dust += it.amount;
        sfx.reveal('epic');
      } else if (it.kind === 'deity') {
        const res = grantDeityCopy(it.itemId);
        const deity = DEITY_MAP[it.itemId];
        if (deity) {
          spotlightItem = {
            kind: 'deity',
            item: deity,
            rarity: deity.rarity,
            isNew: res.isNew,
            up: res.up,
            overflowDust: res.overflowDust || 0,
            dust: res.overflowDust || 0,
            fakeout: false,
            revealed: false,
          };
        }
      } else if (it.kind === 'weapon') {
        const res = grantWeaponCopy(it.itemId);
        const weapon = WEAPON_MAP[it.itemId];
        if (weapon) {
          spotlightItem = {
            kind: 'weapon',
            item: weapon,
            rarity: weapon.rarity,
            isNew: res.isNew,
            up: res.up,
            overflowDust: res.overflowDust || 0,
            dust: res.overflowDust || 0,
            fakeout: false,
            revealed: false,
          };
        }
      }

      saveState();
      updateCurrencies();
      renderShop();

      if (spotlightItem) {
        pendingPulls = [spotlightItem];
        startOneByOneReveal();
      } else {
        showToast(`Exchanged: ${it.name}`);
      }
    });
  }

  function renderQuests() {
    if (typeof window !== 'undefined' && window.__raReactQuests) {
      window.__raNotifyState?.();
      return;
    }
    const grid = document.getElementById('questGrid');
    const romans = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII'];
    const totalPts = QUESTS.filter(q => state.claimedQuests.includes(q.id)).reduce((s, q) => s + (q.pts || 10), 0);

    // Obelisk of Favor Milestone Track (safe symmetric inset positions so nothing clips!)
    const NODE_POS = { 25: 12.5, 50: 37.5, 75: 62.5, 100: 87.5 };
    const ptsToBarPct = (pts) => {
      const clamped = Math.max(0, Math.min(100, pts));
      if (clamped === 0) return 0;
      if (clamped <= 25) return (clamped / 25) * 12.5;
      if (clamped <= 50) return 12.5 + ((clamped - 25) / 25) * 25;
      if (clamped <= 75) return 37.5 + ((clamped - 50) / 25) * 25;
      return 62.5 + ((clamped - 75) / 25) * 25;
    };
    const curPtsEl = document.getElementById('obeliskCurPts');
    if (curPtsEl) curPtsEl.textContent = Math.min(100, totalPts);
    const fillEl = document.getElementById('obeliskFill');
    if (fillEl) fillEl.style.width = `${ptsToBarPct(totalPts)}%`;
    const nodesEl = document.getElementById('obeliskNodes');
    if (nodesEl) {
      nodesEl.innerHTML = OBELISK_MILESTONES.map(m => {
        const claimed = (state.claimedMilestones || []).includes(m.pts);
        const ready = totalPts >= m.pts && !claimed;
        const posPct = NODE_POS[m.pts] ?? m.pts;
        return `
          <button type="button" class="ob-node ${claimed ? 'claimed' : (ready ? 'ready' : '')}" data-mpts="${m.pts}" style="left:${posPct}%" ${!ready ? 'disabled' : ''} title="${m.label}: +${m.gold}G • +${m.ankh} Ankh • +${m.scarab} Scarab">
            <span class="ob-medallion">
              ${obeliskMilestoneIcon(m.pts, 24)}
              ${claimed ? '<span class="ob-check-ribbon" aria-label="Claimed">✓</span>' : ''}
            </span>
            <span class="ob-pts">${m.pts}</span>
            <span class="ob-lbl">${m.label}</span>
            <span class="ob-rew">+${m.ankh} Ankh</span>
          </button>
        `;
      }).join('');
      nodesEl.querySelectorAll('button[data-mpts]').forEach(btn => btn.onclick = () => {
        const pts = +btn.dataset.mpts;
        const m = OBELISK_MILESTONES.find(x => x.pts === pts);
        if (!m || totalPts < pts || (state.claimedMilestones || []).includes(pts)) return;
        if (!Array.isArray(state.claimedMilestones)) state.claimedMilestones = [];
        state.claimedMilestones.push(pts);
        state.gold += m.gold; state.ankh += m.ankh; state.scarabDust += m.scarab;
        sfx.insightAscend(); saveState(); updateCurrencies(); renderQuests();
        showToast(`Obelisk Coffer (${m.label}): +${m.gold.toLocaleString()}G • +${m.ankh} Ankh • +${m.scarab} Scarab`);
      });
    }

    // Category filter tabs
    document.querySelectorAll('#decreeCatTabs button').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.qcat === decreeCategory);
      btn.onclick = () => { decreeCategory = btn.dataset.qcat; sfx.cardSelect(); renderQuests(); };
    });

    const readyList = QUESTS.filter(q => q.check(state) && !state.claimedQuests.includes(q.id));
    const claimAllBtn = document.getElementById('btnClaimAllDecrees');
    if (claimAllBtn) {
      claimAllBtn.style.display = readyList.length > 0 ? 'inline-flex' : 'none';
      claimAllBtn.textContent = `Claim All (${readyList.length})`;
      claimAllBtn.onclick = () => {
        if (!readyList.length) return;
        let tg = 0, ta = 0, td = 0;
        readyList.forEach(q => {
          state.claimedQuests.push(q.id);
          state.gold += q.gold; state.ankh += q.ankh; state.dust += q.dust;
          tg += q.gold; ta += q.ankh; td += q.dust;
        });
        sfx.reveal('legendary'); saveState(); updateCurrencies(); renderQuests();
        showToast(`Claimed ${readyList.length} Decrees: +${tg.toLocaleString()}G • +${ta} Ankh • +${td} Dust`);
      };
    }

    const filtered = decreeCategory === 'all' ? QUESTS : QUESTS.filter(q => q.cat === decreeCategory);
    grid.innerHTML = filtered.map((q, i) => {
      const done = q.check(state), claimed = state.claimedQuests.includes(q.id);
      const pr = q.progress ? q.progress(state) : { cur: done ? 1 : 0, max: 1 };
      const pct = Math.min(100, Math.round((pr.cur / Math.max(1, pr.max)) * 100));
      const cls = claimed ? 'claimed' : (done ? 'ready' : '');
      const sealArt = i % 2 === 0 ? ASSETS.decree_solar_seal : ASSETS.decree_maat_scales;
      const catLabel = (q.cat || 'commission').toUpperCase();
      return `
        <div class="stele-card ${cls}">
          <div class="stele-top">
            <div class="decree-seal has-art"><img src="${sealArt}" alt="" /><span>${claimed ? '✓' : romans[i] || (i + 1)}</span></div>
            <div class="stele-head">
              <div class="stele-cat-row">
                <span class="stele-cat">${catLabel}</span>
                <span class="stele-pts">+${q.pts || 10} PTS</span>
              </div>
              <h4 class="decree-title">${q.title}</h4>
              <p class="decree-desc">${q.desc}</p>
            </div>
          </div>
          <div class="stele-progress">
            <div class="stele-prog-track"><i style="width:${pct}%"></i></div>
            <span class="stele-prog-num">${pr.cur} / ${pr.max}</span>
          </div>
          <div class="stele-foot">
            <div class="decree-rewards">
              <span class="cost-inline"><img src="${ASSETS.ico_gold}" class="cur-img sm"/> +${q.gold.toLocaleString()}</span>
              <span class="cost-inline"><img src="${ASSETS.ico_ankh}" class="cur-img sm"/> +${q.ankh}</span>
              <span class="cost-inline"><img src="${ASSETS.ico_dust}" class="cur-img sm"/> +${q.dust.toLocaleString()}</span>
            </div>
            ${claimed
              ? '<span class="decree-stamp">CLAIMED</span>'
              : `<button class="brass-btn ${done ? 'gold' : ''} mini-btn" data-qid="${q.id}" ${!done ? 'disabled' : ''}>${done ? 'Claim' : 'In Progress'}</button>`}
          </div>
        </div>
      `;
    }).join('');
    grid.querySelectorAll('button[data-qid]').forEach(b => b.onclick = () => {
      const q = QUESTS.find(x => x.id === b.dataset.qid);
      if (!q || state.claimedQuests.includes(q.id) || !q.check(state)) return;
      state.claimedQuests.push(q.id);
      state.gold += q.gold; state.ankh += q.ankh; state.dust += q.dust;
      sfx.reveal('epic'); saveState(); updateCurrencies(); renderQuests();
      showToast(`Decree Claimed: +${q.gold.toLocaleString()}G • +${q.ankh} Ankh • +${q.dust.toLocaleString()} Dust`);
    });
  }

  /* =========================================================
     8. SETTINGS MODAL, SAVE EXPORT/IMPORT & KEYBOARD SHORTCUTS
  ========================================================= */
  function openSettings() {
    const mv = Math.round(state.musicVol * 100);
    const sv = Math.round(state.sfxVol * 100);
    const audioEl = document.getElementById('setAudioOn');
    if (audioEl) audioEl.checked = !!state.audioOn;
    document.getElementById('setMusicVol').value = mv;
    document.getElementById('setSfxVol').value = sv;
    const mvEl = document.getElementById('setMusicVal'); if (mvEl) mvEl.textContent = `${mv}%`;
    const svEl = document.getElementById('setSfxVal'); if (svEl) svEl.textContent = `${sv}%`;
    document.getElementById('setCutscenes').checked = !!state.cutscenesOn;
    document.querySelectorAll('#setSpeedPills button').forEach(b => {
      b.classList.add('speed-chip');
      b.classList.toggle('fast', +b.dataset.sp === state.battleSpeed);
    });
    document.getElementById('saveStatusMsg').textContent = '';

    let redeemBox = document.getElementById('redeemCodeSection');
    if (!redeemBox) {
      const saveMsg = document.getElementById('saveStatusMsg');
      if (saveMsg && saveMsg.parentNode) {
        redeemBox = document.createElement('div');
        redeemBox.id = 'redeemCodeSection';
        redeemBox.className = 'redeem-box';
        redeemBox.innerHTML = `
          <div class="redeem-head">
            <span class="micro-label">REDEEM ROYAL CODE</span>
            <small>One claim per account</small>
          </div>
          <div class="redeem-row">
            <input type="text" id="redeemCodeInput" class="redeem-input" placeholder="Enter code (e.g. TEMPLEOFRA)" autocomplete="off" spellcheck="false" />
            <button type="button" id="btnRedeemCode" class="brass-btn gold mini-btn">Redeem</button>
          </div>
          <div id="redeemStatusMsg" class="redeem-status"></div>
        `;
        saveMsg.parentNode.insertBefore(redeemBox, saveMsg);

        const inputEl = document.getElementById('redeemCodeInput');
        const btnEl = document.getElementById('btnRedeemCode');
        const statusEl = document.getElementById('redeemStatusMsg');
        const doRedeem = async () => {
          const code = normalizeCode(inputEl?.value);
          if (!code) {
            if (statusEl) { statusEl.className = 'redeem-status is-err'; statusEl.textContent = 'Please enter a Royal Code.'; }
            return;
          }
          if (btnEl) { btnEl.disabled = true; btnEl.textContent = 'Checking...'; }
          if (statusEl) { statusEl.className = 'redeem-status'; statusEl.textContent = ''; }

          let result = null;
          if (window.__raSignedIn) {
            try {
              const resp = await fetch('/api/redeem', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ code, fallbackState: state }),
              });
              const data = await resp.json();
              if (!resp.ok) {
                result = { ok: false, msg: data?.error || 'Could not redeem code.' };
              } else {
                if (data?.state) {
                  localStorage.setItem(SAVE_KEY, JSON.stringify(data.state));
                  loadState();
                  saveState();
                }
                result = { ok: true, code: data.code, title: data.title, rewards: data.rewards || [] };
              }
            } catch {
              result = { ok: false, msg: 'Network error while verifying code.' };
            }
          } else {
            const entry = REDEEM_CODES[code];
            if (!entry) {
              result = { ok: false, msg: 'Invalid or inactive Royal Code.' };
            } else {
              if (!Array.isArray(state.redeemedCodes)) state.redeemedCodes = [];
              if (state.redeemedCodes.includes(entry.code)) {
                result = { ok: false, msg: 'You have already redeemed this code.' };
              } else {
                state.redeemedCodes.push(entry.code);
                for (const r of entry.rewards) {
                  if (r.kind === 'gold') state.gold = (state.gold || 0) + r.amount;
                  else if (r.kind === 'dust') state.dust = (state.dust || 0) + r.amount;
                  else if (r.kind === 'ankh') state.ankh = (state.ankh || 0) + r.amount;
                  else if (r.kind === 'amber') state.solarAmber = (state.solarAmber || 0) + r.amount;
                }
                saveState();
                result = { ok: true, code: entry.code, title: entry.title, rewards: entry.rewards };
              }
            }
          }

          if (btnEl) { btnEl.disabled = false; btnEl.textContent = 'Redeem'; }
          if (!result?.ok) {
            if (statusEl) { statusEl.className = 'redeem-status is-err'; statusEl.textContent = result?.msg || 'Redeem failed.'; }
            return;
          }
          if (inputEl) inputEl.value = '';
          if (statusEl) { statusEl.className = 'redeem-status is-ok'; statusEl.textContent = `Redeemed ${result.code}!`; }
          sfx.reveal('legendary');
          updateCurrencies();
          window.__raReactRefresh?.();
          window.__raShowRewardModal?.({
            kicker: `ROYAL CODE • ${result.code}`,
            title: result.title || 'Code Redeemed',
            subtitle: 'Your Royal Code tribute has been delivered to your vault.',
            items: result.rewards,
          });
        };
        if (btnEl) btnEl.onclick = doRedeem;
        if (inputEl) inputEl.onkeydown = (ev) => { if (ev.key === 'Enter') doRedeem(); };
      }
    } else {
      const statusEl = document.getElementById('redeemStatusMsg');
      if (statusEl) statusEl.textContent = '';
    }

    document.getElementById('settingsOverlay').classList.add('show');
  }

  document.querySelectorAll('.js-open-settings').forEach(b => b.addEventListener('click', openSettings));
  document.getElementById('btnCloseSettings').addEventListener('click', () => document.getElementById('settingsOverlay').classList.remove('show'));

  document.getElementById('setMusicVol').addEventListener('input', (e) => {
    state.musicVol = +e.target.value / 100;
    const mvEl = document.getElementById('setMusicVal'); if (mvEl) mvEl.textContent = `${e.target.value}%`;
    sfx.setMusicVolume(state.musicVol);
    saveState();
  });
  document.getElementById('setSfxVol').addEventListener('input', (e) => {
    state.sfxVol = +e.target.value / 100;
    const svEl = document.getElementById('setSfxVal'); if (svEl) svEl.textContent = `${e.target.value}%`;
    sfx.setSfxVolume(state.sfxVol);
    saveState();
  });
  document.getElementById('setCutscenes').addEventListener('change', (e) => {
    state.cutscenesOn = e.target.checked;
    saveState();
  });
  document.querySelectorAll('#setSpeedPills button').forEach(b => b.addEventListener('click', () => {
    engine.setSpeed(+b.dataset.sp);
    updateSpeedBtn();
    openSettings();
  }));

  document.getElementById('btnExportSave').addEventListener('click', async () => {
    const json = exportSaveJson();
    try {
      await navigator.clipboard.writeText(json);
      document.getElementById('saveStatusMsg').textContent = 'Save JSON copied to clipboard!';
    } catch {
      window.prompt('Copy your Save JSON:', json);
    }
  });
  document.getElementById('btnImportSave').addEventListener('click', () => {
    const raw = window.prompt('Paste Save JSON to import:');
    if (!raw) return;
    if (importSaveJson(raw)) {
      document.getElementById('saveStatusMsg').textContent = 'Save imported! Reloading sanctuary...';
      updateCurrencies();
      openScreen('hub');
    } else {
      document.getElementById('saveStatusMsg').textContent = 'Invalid Save JSON.';
    }
  });

  document.getElementById('btnOpenResetFromSettings').addEventListener('click', () => {
    document.getElementById('settingsOverlay').classList.remove('show');
    document.getElementById('confirmResetOverlay').classList.add('show');
  });
  document.getElementById('btnCancelReset').addEventListener('click', () => document.getElementById('confirmResetOverlay').classList.remove('show'));
  document.getElementById('btnConfirmReset').addEventListener('click', () => {
    document.getElementById('confirmResetOverlay').classList.remove('show');
    resetState();
    sfx.setOn(state.audioOn);
    sfx.setMusicVolume(state.musicVol);
    sfx.setSfxVolume(state.sfxVol);
    updateAudioBtn();
    engine.setSpeed(1);
    updateSpeedBtn();
    openScreen('title');
  });

  const setAudioEl = document.getElementById('setAudioOn');
  if (setAudioEl) {
    setAudioEl.addEventListener('change', (e) => {
      sfx.unlock();
      state.audioOn = e.target.checked;
      sfx.setOn(state.audioOn);
      saveState();
      updateAudioBtn();
    });
  }

  const btnAudioEl = document.getElementById('btnAudio');
  if (btnAudioEl) {
    btnAudioEl.addEventListener('click', () => {
      sfx.unlock();
      state.audioOn = !state.audioOn;
      sfx.setOn(state.audioOn);
      saveState();
      updateAudioBtn();
    });
  }

  // Quick-jump Menu Drawer toggle & click-outside close
  const navDrawerBtn = document.getElementById('btnToggleNavDrawer');
  if (navDrawerBtn) {
    navDrawerBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      const qnav = document.getElementById('quickNav');
      const open = qnav.classList.toggle('drawer-open');
      navDrawerBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
    document.addEventListener('click', (e) => {
      const qnav = document.getElementById('quickNav');
      if (qnav && qnav.classList.contains('drawer-open') && !e.target.closest('#qnavDrawer') && !e.target.closest('#btnToggleNavDrawer')) {
        qnav.classList.remove('drawer-open');
        navDrawerBtn.setAttribute('aria-expanded', 'false');
      }
    });
  }

  // PC Keyboard Shortcuts
  window.addEventListener('keydown', (e) => {
    if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;
    if (e.key === 'Escape') {
      const qnav = document.getElementById('quickNav');
      if (qnav && qnav.classList.contains('drawer-open')) {
        qnav.classList.remove('drawer-open');
        navDrawerBtn?.setAttribute('aria-expanded', 'false');
        return;
      }
      const cleanScr = document.querySelector('.screen.clean-view');
      if (cleanScr) {
        cleanScr.classList.remove('clean-view');
        document.getElementById('quickNav')?.classList.remove('art-hidden');
        return;
      }
      const openModals = document.querySelectorAll('.overlay.show');
      if (openModals.length) { openModals.forEach(m => m.classList.remove('show')); return; }
      if (currentScreen !== 'hub' && currentScreen !== 'title' && currentScreen !== 'battle') openScreen('hub');
      return;
    }
    if (currentScreen === 'roster' && !document.querySelector('.overlay.show')) {
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault();
        const curIdx = Math.max(0, DEITIES.findIndex(x => x.id === state.selectedDeity));
        const nextIdx = (curIdx + (e.key === 'ArrowDown' ? 1 : -1) + DEITIES.length) % DEITIES.length;
        state.selectedDeity = DEITIES[nextIdx].id;
        selectedPyramidTier = null;
        sfx.cardSelect();
        renderRoster();
        return;
      }
      const tabMap = { '1': 'overview', '2': 'pyramid', '3': 'cards', '4': 'gear' };
      if (tabMap[e.key]) {
        rosterSubTab = tabMap[e.key];
        sfx.cardSelect();
        renderRoster();
        return;
      }
    }
    if (e.key.toLowerCase() === 'a' && currentScreen === 'battle') {
      engine.toggleAutoMode();
      return;
    }
    if (currentScreen !== 'battle' || engine.phase !== 'planning') return;
    if (e.key === 'Tab') {
      e.preventDefault();
      engine.cycleTarget(1);
    } else if (e.key >= '1' && e.key <= '7') {
      const idx = +e.key - 1;
      if (idx < engine.hand.length) engine.clickHandCard(idx);
    } else if (e.code === 'Space') {
      e.preventDefault();
      if (engine.queue.length > 0) engine.executeTurn();
    } else if (e.key.toLowerCase() === 's') {
      engine.shuffleHand();
    } else if (e.key.toLowerCase() === 'q') {
      engine.cycleTarget(-1);
    } else if (e.key.toLowerCase() === 'e') {
      engine.cycleTarget(1);
    }
  });

  updateCurrencies();

  let last = performance.now(), tribT = 0;
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    renderAmbient(dt);
    if (currentScreen === 'battle') { engine.update(dt); engine.render(); }
    tribT += dt;
    if (tribT > 1 && currentScreen === 'hub') { tribT = 0; updateTributeUI(); }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
