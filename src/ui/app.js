import {
  RARITY, ELEMENTS, DEITIES, DEITY_MAP, WEAPONS, WEAPON_MAP,
  SCROLLS, SCROLL_MAP, STAGES, STAGE_MAP, BANNERS, SHOP_ITEMS, QUESTS
} from '../data/gameData.js';
import {
  state, loadState, saveState, resetState,
  getTributePending, claimTribute, calcDeityStats,
  grantDeityCopy, grantWeaponCopy
} from '../core/state.js';
import { sfx } from '../audio/sound.js';
import { getBanner, canPull, performSummon } from '../gacha/gacha.js';
import { SummonWarpCutscene } from '../gacha/cutscene.js';
import { CardBattleEngine } from '../battle/engine.js';

export function bootApp(ASSETS) {
  loadState();

  const IMG = {};
  for (const [k, uri] of Object.entries(ASSETS)) {
    const im = new Image(); im.src = uri; IMG[k] = im;
  }

  // Live Ambient Gold-Ember & Starlight Particle Canvas
  const ambCanvas = document.getElementById('ambientCanvas');
  const actx = ambCanvas.getContext('2d');
  let aW = window.innerWidth, aH = window.innerHeight;
  function resizeAmb() { aW = window.innerWidth; aH = window.innerHeight; ambCanvas.width = aW; ambCanvas.height = aH; }
  window.addEventListener('resize', resizeAmb);
  resizeAmb();
  const embers = Array.from({ length: 44 }, () => ({
    x: Math.random() * aW, y: Math.random() * aH,
    r: 1 + Math.random() * 2.2, vy: -10 - Math.random() * 22, vx: (Math.random() - 0.5) * 14,
    a: 0.22 + Math.random() * 0.55, col: Math.random() < 0.72 ? '#f5c25b' : '#38bdf8'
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
  let selectedWeaponPreview = WEAPONS[3].id; // Solar Winged Scepter first
  let selectedScrollPreview = SCROLLS[3].id; // Sun Eclipse first
  let pendingPulls = [], revealIdx = 0, lastPullN = 1;
  let quoteIdx = 0;

  // Global subtle UI hover/click micro-SFX
  document.addEventListener('pointerover', (e) => {
    if (e.target.closest('button, .tarot-card, .deity-row, .stage-card, .relic-tab')) sfx.uiHover();
  });
  document.addEventListener('pointerdown', (e) => {
    if (e.target.closest('button')) { sfx.unlock(); sfx.uiClick(); }
  });

  // Cinematic Warp Cutscene
  const cutscene = new SummonWarpCutscene(
    document.getElementById('cutsceneOverlay'),
    document.getElementById('cutsceneCanvas'),
    document.getElementById('btnSkipCutscene'),
    document.getElementById('cutsceneHint')
  );

  // Battle Engine
  const battleCanvas = document.getElementById('battleCanvas');
  const engine = new CardBattleEngine(battleCanvas, IMG, {
    onUpdateUI: () => renderBattleUI(),
    onCutin: (deity) => showCutin(deity),
    onToast: (msg) => showBattleToast(msg),
    onFinish: (summary) => showBattleReport(summary),
  });
  new ResizeObserver(() => engine.resize()).observe(battleCanvas.parentElement);
  battleCanvas.addEventListener('pointerdown', (e) => engine.handleCanvasClick(e));

  function attachTilt(el) {
    el.addEventListener('pointermove', (e) => {
      const r = el.getBoundingClientRect();
      const px = (e.clientX - r.left) / r.width - 0.5;
      const py = (e.clientY - r.top) / r.height - 0.5;
      el.style.transform = `translateY(-10px) rotateX(${(-py * 16).toFixed(1)}deg) rotateY(${(px * 18).toFixed(1)}deg)`;
    });
    el.addEventListener('pointerleave', () => { el.style.transform = ''; });
  }

  const HD_DEITY_SPLASHES = {
    ra: ASSETS.splash_ra,
    anubis: ASSETS.splash_anubis,
    medjay: ASSETS.splash_medjay,
    lotus: ASSETS.splash_lotus,
  };

  function splashForDeity(id) {
    return HD_DEITY_SPLASHES[id] || ASSETS['card_' + id] || ASSETS.splash_ra;
  }

  function rarityColor(r) {
    return r === 'mythic' ? '#ff4d79' : r === 'legendary' ? '#f5c25b' : r === 'epic' ? '#c084fc' : '#38bdf8';
  }

  function showBattleToast(msg) {
    const el = document.getElementById('battleToast');
    el.textContent = msg; el.classList.add('show');
    clearTimeout(el._t); el._t = setTimeout(() => el.classList.remove('show'), 1800);
  }

  function showCutin(deity) {
    const el = document.getElementById('ultCutin');
    document.getElementById('ultCutinImg').src = ASSETS[deity.art];
    document.getElementById('ultCutinDeity').textContent = deity.name;
    document.getElementById('ultCutinSkill').textContent = deity.ult.name;
    el.classList.add('show');
    setTimeout(() => el.classList.remove('show'), 780);
  }

  function updateCurrencies() {
    const g = Math.floor(state.gold).toLocaleString();
    document.querySelectorAll('.js-gold').forEach(el => el.textContent = g);
    document.querySelectorAll('.js-ankh').forEach(el => el.textContent = state.ankh);
    document.querySelectorAll('.js-dust').forEach(el => el.textContent = state.dust);
    document.querySelectorAll('.js-scarab').forEach(el => el.textContent = state.scarabDust);
    const claimable = QUESTS.filter(q => q.check(state) && !state.claimedQuests.includes(q.id)).length;
    document.getElementById('questDot').className = 'quest-dot' + (claimable > 0 ? ' show' : '');
  }

  function openScreen(name) {
    sfx.unlock();
    currentScreen = name;
    document.querySelectorAll('.screen').forEach(s => s.classList.toggle('show', s.id === 'screen-' + name));
    updateCurrencies();
    if (name === 'hub') renderHub();
    if (name === 'map') renderMap();
    if (name === 'summon') renderSummonHall();
    if (name === 'roster') renderRoster();
    if (name === 'shop') renderShop();
    if (name === 'quests') renderQuests();
    if (name === 'battle') { engine.resize(); renderBattleUI(); }
  }

  /* =========================================================
     0. WELCOME TITLE SCREEN
  ========================================================= */
  document.getElementById('titleBg').style.backgroundImage = `url(${ASSETS.splash_ra})`;
  document.getElementById('screen-title').addEventListener('click', () => {
    sfx.unlock();
    sfx.reveal('legendary');
    openScreen('hub');
  });

  /* =========================================================
     1. SANCTUARY HUB (FLOATING MEDALLIONS)
  ========================================================= */
  function renderHub() {
    const fav = DEITY_MAP[state.favoriteDeity] || DEITIES[0];
    const bgUrl = HD_DEITY_SPLASHES[fav.id] || ASSETS.splash_ra;
    document.getElementById('hubBg').style.backgroundImage = `url(${bgUrl})`;
    document.getElementById('hubDeityName').textContent = `${fav.name} — ${fav.title}`;
    document.getElementById('hubDeityQuote').textContent = `"${fav.quotes[quoteIdx % fav.quotes.length]}"`;
    updateTributeUI();
  }

  function updateTributeUI() {
    const p = getTributePending();
    document.getElementById('tributeLabel').textContent = p.gold > 0 ? `TRIBUTE (+${p.gold})` : 'TRIBUTE';
  }

  document.getElementById('hubHero').addEventListener('click', () => { quoteIdx++; renderHub(); });
  document.getElementById('btnClaimTribute').addEventListener('click', () => {
    const got = claimTribute();
    if (got) { sfx.heal(); updateCurrencies(); updateTributeUI(); }
  });
  document.querySelectorAll('[data-goto]').forEach(b => b.addEventListener('click', () => openScreen(b.dataset.goto)));

  /* =========================================================
     2. CAMPAIGN MAP
  ========================================================= */
  function renderMap() {
    const maxUnlocked = Object.keys(state.stageStars).length;
    const renderChap = (ch, elId, offset) => {
      const arr = STAGES.filter(s => s.ch === ch);
      const wrap = document.getElementById(elId);
      wrap.innerHTML = arr.map((s, i) => {
        const unlocked = (offset + i) <= maxUnlocked;
        const stars = state.stageStars[s.id] || 0;
        return `
          <button class="stage-card ${s.isBoss ? 'boss' : ''} ${state.selectedStage === s.id ? 'selected' : ''}" data-st="${s.id}" ${!unlocked ? 'disabled' : ''}>
            <div style="display:flex;justify-content:space-between;align-items:center">
              <strong class="display-sub" style="font-size:13px">${s.id}</strong>
              <span style="color:#f5c25b;font-size:12px">${'★'.repeat(stars)}${'☆'.repeat(3 - stars)}</span>
            </div>
            <div style="font-size:11.5px;font-weight:700">${s.title}</div>
            <div style="font-size:10px;color:var(--muted)">+${s.gold} Gold • +${s.dust} Dust</div>
          </button>
        `;
      }).join('');
      wrap.querySelectorAll('button[data-st]').forEach(b => b.addEventListener('click', () => {
        state.selectedStage = b.dataset.st; saveState(); renderMap();
      }));
    };
    renderChap(1, 'ch1Row', 0);
    renderChap(2, 'ch2Row', 5);

    const st = STAGE_MAP[state.selectedStage] || STAGES[0];
    document.getElementById('mapPrevTitle').textContent = `Stage ${st.id} — ${st.title}`;
    document.getElementById('mapPrevEnemies').textContent = st.enemies.map(e => `${e.name} (${ELEMENTS[e.el].label})`).join('  •  ');
    document.getElementById('mapPrevRewards').innerHTML = `Rewards: <img src="${ASSETS.ico_gold}" class="cur-img sm"/> +${st.gold} &nbsp; <img src="${ASSETS.ico_dust}" class="cur-img sm"/> +${st.dust}` + (!state.stageStars[st.id] ? ` &nbsp; <img src="${ASSETS.ico_ankh}" class="cur-img sm"/> +${st.ankh} First Clear` : '');
  }

  document.getElementById('btnStartBattle').addEventListener('click', () => {
    openScreen('battle');
    engine.start(state.selectedStage);
  });

  /* =========================================================
     3. BATTLE VIEW (3D ANIME FOIL INCANTATION CARDS)
  ========================================================= */
  function renderBattleUI() {
    document.getElementById('uiRound').textContent = `STAGE ${engine.stage?.id || '1-1'} • ROUND ${engine.round}`;
    document.getElementById('uiAp').textContent = `AP ${engine.apLeft}/${engine.apMax}`;

    const qb = document.getElementById('queueSlots');
    qb.innerHTML = [0, 1, 2].map(i => {
      const c = engine.queue[i];
      if (!c) return `<div class="q-slot">${i + 1}</div>`;
      return `<div class="q-slot filled" data-qi="${i}" title="Click to undo"><img src="${ASSETS['card_' + c.deityId]}" alt="" /><span class="q-star">${c.isUlt ? 'ULT' : '★'.repeat(c.star)}</span></div>`;
    }).join('');
    qb.querySelectorAll('.q-slot.filled').forEach(s => s.addEventListener('click', () => engine.undoQueued(+s.dataset.qi)));

    const hr = document.getElementById('handRow');
    hr.innerHTML = engine.hand.map((c, i) => {
      const el = ELEMENTS[c.element];
      const desc = c.isUlt ? c.tmpl.desc : c.tmpl.desc[c.star - 1];
      const cls = `tarot-card el-${c.element} ${c.isUlt ? 'ult' : 'star' + c.star} ${engine.swapIdx === i ? 'swapping' : ''}`;
      return `
        <div class="${cls}" data-hi="${i}" title="${desc}">
          ${!c.isUlt ? `<button class="swap-mini" data-sw="${i}" title="Move & Merge (1 AP)">⇄</button>` : ''}
          <div class="tarot-art">
            <img src="${ASSETS['card_' + c.deityId]}" alt="" />
            <span class="tarot-crest" style="color:${el.color}">${el.icon} ${el.label}</span>
            <span class="tarot-rank">${c.isUlt ? 'ULTIMATE' : '★'.repeat(c.star)}</span>
          </div>
          <div class="tarot-body">
            <div class="tarot-name">${c.name}</div>
            <div class="tarot-desc">${desc}</div>
          </div>
        </div>
      `;
    }).join('');

    hr.querySelectorAll('.tarot-card').forEach(el => {
      attachTilt(el);
      el.addEventListener('click', (ev) => {
        if (ev.target.classList.contains('swap-mini')) return;
        engine.clickHandCard(+el.dataset.hi);
      });
    });
    hr.querySelectorAll('.swap-mini').forEach(btn => btn.addEventListener('click', (ev) => {
      ev.stopPropagation();
      engine.toggleSwap(+btn.dataset.sw);
    }));

    document.getElementById('btnExecuteTurn').disabled = (engine.phase !== 'planning' || engine.queue.length === 0);
    document.getElementById('btnAutoTurn').disabled = (engine.phase !== 'planning');
  }

  document.getElementById('btnExecuteTurn').addEventListener('click', () => engine.executeTurn());
  document.getElementById('btnAutoTurn').addEventListener('click', () => engine.autoPickTurn());
  document.getElementById('btnRetreat').addEventListener('click', () => openScreen('map'));

  function showBattleReport(sum) {
    document.getElementById('repTitle').textContent = sum.won ? `VICTORY — STAGE ${sum.stage.id}` : `DEFEAT — STAGE ${sum.stage.id}`;
    document.getElementById('repStars').textContent = sum.won ? ('★'.repeat(sum.stars) + '☆'.repeat(3 - sum.stars)) : 'TRY MERGING ★2/★3 CARDS OR LEVELING UP';
    document.getElementById('repSub').textContent = sum.won
      ? `Cleared in ${sum.rounds} Rounds • ${sum.anyDied ? 'Ally Fallen' : 'No Deaths'} • +${sum.rewards.gold} Gold, +${sum.rewards.dust} Dust${sum.rewards.ankh ? `, +${sum.rewards.ankh} Ankh` : ''}`
      : 'Strengthen your Resonators in the Arsenal or convene Sacred Relics!';

    const maxStat = Math.max(1, ...sum.allies.map(a => Math.max(a.report.dmg, a.report.heal, a.report.taken)));
    document.getElementById('repBars').innerHTML = sum.allies.map(a => `
      <div style="display:flex;flex-direction:column;gap:5px;padding:10px;background:rgba(255,255,255,0.04);border:1px solid var(--border)">
        <div class="display-sub" style="font-size:13px">${a.d.name}</div>
        <div class="rep-row"><span>Damage Dealt</span><div class="rep-track"><i style="width:${(a.report.dmg/maxStat)*100}%;background:#fb7185"></i></div><span>${a.report.dmg}</span></div>
        <div class="rep-row"><span>Healing Done</span><div class="rep-track"><i style="width:${(a.report.heal/maxStat)*100}%;background:#38bdf8"></i></div><span>${a.report.heal}</span></div>
        <div class="rep-row"><span>Damage Taken</span><div class="rep-track"><i style="width:${(a.report.taken/maxStat)*100}%;background:#f5c25b"></i></div><span>${a.report.taken}</span></div>
      </div>
    `).join('');

    const nextIdx = STAGES.findIndex(s => s.id === sum.stage.id) + 1;
    const btnNext = document.getElementById('btnRepNext');
    btnNext.style.display = (sum.won && nextIdx < STAGES.length) ? 'inline-flex' : 'none';
    btnNext.onclick = () => {
      document.getElementById('reportOverlay').classList.remove('show');
      state.selectedStage = STAGES[nextIdx].id; saveState();
      engine.start(state.selectedStage);
    };
    document.getElementById('btnRepRetry').onclick = () => {
      document.getElementById('reportOverlay').classList.remove('show');
      engine.start(sum.stage.id);
    };
    document.getElementById('btnRepHub').onclick = () => {
      document.getElementById('reportOverlay').classList.remove('show');
      openScreen('hub');
    };
    updateCurrencies();
    document.getElementById('reportOverlay').classList.add('show');
  }

  /* =========================================================
     4. FULL-HD CONVENE HALL (WITH WEAPON / SCROLL SWITCHER!)
  ========================================================= */
  function renderSummonHall() {
    const splashMap = {
      featured: ASSETS.splash_ra,
      permanent: ASSETS.splash_anubis,
      weapons: ASSETS.splash_weapons,
      scrolls: ASSETS.splash_scrolls,
    };

    const rail = document.getElementById('bannerRail');
    rail.innerHTML = BANNERS.map(b => `
      <button class="banner-pill ${state.selectedBanner === b.id ? 'active' : ''}" data-bnr="${b.id}" style="background-image:url(${splashMap[b.id]})">
        <span class="bp-inner">
          <span class="bp-tag">${b.tag}</span>
          <strong>${b.name}</strong>
        </span>
      </button>
    `).join('');
    rail.querySelectorAll('button').forEach(btn => btn.addEventListener('click', () => {
      state.selectedBanner = btn.dataset.bnr; renderSummonHall();
    }));

    const b = getBanner(state.selectedBanner), pt = state.pity[b.id];
    document.getElementById('summonSplashBg').style.backgroundImage = `url(${splashMap[b.id]})`;
    document.getElementById('bnrKicker').textContent = b.sub;
    document.getElementById('bnrTitle').textContent = b.name;
    document.getElementById('bnrDesc').textContent = b.desc;
    document.getElementById('bnrEpicPity').textContent = `${pt.epic}/10`;
    document.getElementById('bnrHardPity').textContent = `${pt.hard}/40`;
    document.getElementById('bnrGuarWrap').style.display = b.id === 'featured' ? 'inline' : 'none';
    document.getElementById('bnrGuarSep').style.display = b.id === 'featured' ? 'inline' : 'none';
    document.getElementById('bnrGuarVal').textContent = pt.guaranteed ? 'GUARANTEED RA' : '50/50';

    // Interactive Weapon / Scroll Switcher (Zero Characters!)
    const sw = document.getElementById('relicSwitcher');
    if (b.id === 'weapons' || b.id === 'scrolls') {
      sw.style.display = 'flex';
      const list = b.id === 'weapons' ? [...WEAPONS].reverse() : [...SCROLLS].reverse();
      const curId = b.id === 'weapons' ? selectedWeaponPreview : selectedScrollPreview;
      const cur = list.find(x => x.id === curId) || list[0];

      const tabsEl = document.getElementById('relicTabs');
      tabsEl.innerHTML = list.map(it => `
        <button class="relic-tab ${it.id === cur.id ? 'active' : ''}" data-rid="${it.id}" title="${it.name}">
          <img src="${ASSETS[it.art]}" alt="" />
        </button>
      `).join('');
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
          <div class="display-sub" style="font-size:18px;margin-top:2px">${cur.name}</div>
          <div style="font-size:12px;color:#cbd5e1;margin-top:4px;line-height:1.45">${cur.desc}${cur.sigDesc ? ` <span style="color:#f5c25b">${cur.sigDesc}</span>` : ''}</div>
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

  /* =========================================================
     5. WUWA / HSR ONE-BY-ONE FULL-SCREEN REVEAL FLOW
  ========================================================= */
  function startOneByOneReveal() {
    revealIdx = 0;
    showRevealStep();
  }

  function showRevealStep() {
    if (revealIdx >= pendingPulls.length) {
      document.getElementById('spotlightOverlay').classList.remove('show');
      if (pendingPulls.length > 1) openSummaryStrip();
      return;
    }
    const p = pendingPulls[revealIdx];
    const col = rarityColor(p.rarity);
    const ov = document.getElementById('spotlightOverlay');
    const bgEl = document.getElementById('spotlightBg');
    const relicWrap = document.getElementById('spotlightRelicWrap');

    // Reset zoom & framing state cleanly
    bgEl.classList.remove('anim', 'blurred-ambient');
    relicWrap.classList.remove('portrait-card');
    void bgEl.offsetWidth;
    bgEl.classList.add('anim');

    if (p.kind === 'deity') {
      const hdSplash = HD_DEITY_SPLASHES[p.item.id];
      if (hdSplash) {
        bgEl.style.backgroundImage = `url(${hdSplash})`;
        relicWrap.style.display = 'none';
      } else {
        // Keep native card art sharp inside a framed portrait over a softly blurred backdrop
        const cardArt = ASSETS['card_' + p.item.id] || ASSETS.splash_ra;
        bgEl.style.backgroundImage = `url(${cardArt})`;
        bgEl.classList.add('blurred-ambient');
        relicWrap.style.display = 'grid';
        relicWrap.classList.add('portrait-card');
        document.getElementById('spotlightRelicImg').src = cardArt;
      }
      document.getElementById('spotlightRarity').textContent = `${RARITY[p.rarity].label} Resonator • ${ELEMENTS[p.item.element].label}`;
      document.getElementById('spotlightSub').textContent = `"${p.item.quotes[0]}"`;
    } else {
      bgEl.style.backgroundImage = `url(${p.kind === 'weapon' ? ASSETS.splash_weapons : ASSETS.splash_scrolls})`;
      relicWrap.style.display = 'grid';
      document.getElementById('spotlightRelicImg').src = ASSETS[p.item.art];
      document.getElementById('spotlightRarity').textContent = `${RARITY[p.rarity].label} ${p.kind === 'weapon' ? 'Sacred Weapon' : 'Divine Scroll'}`;
      document.getElementById('spotlightSub').textContent = p.item.desc;
    }

    document.getElementById('spotlightBeam').style.background = `linear-gradient(180deg, transparent, ${col}, transparent)`;
    document.getElementById('spotlightRarity').style.color = col;
    document.getElementById('spotlightName').textContent = p.item.name;
    const starCount = p.rarity === 'mythic' ? 5 : p.rarity === 'legendary' ? 5 : p.rarity === 'epic' ? 4 : 3;
    document.getElementById('spotlightStars').textContent = '★'.repeat(starCount);
    document.getElementById('spotlightCounter').textContent = `${revealIdx + 1} / ${pendingPulls.length}`;

    const badge = document.getElementById('spotlightBadge');
    if (p.isNew) { badge.style.display = 'inline-block'; badge.textContent = 'NEW'; }
    else if (p.up) { badge.style.display = 'inline-block'; badge.textContent = p.kind === 'deity' ? '★ ASCENDED' : (p.kind === 'weapon' ? 'REFINE +' : 'LV UP'); }
    else { badge.style.display = 'none'; }

    sfx.reveal(p.rarity);
    ov.classList.add('show');
  }

  document.getElementById('spotlightOverlay').addEventListener('click', (e) => {
    if (e.target.closest('#btnSkipReveal')) return;
    revealIdx++;
    showRevealStep();
  });
  document.getElementById('btnSkipReveal').addEventListener('click', (e) => {
    e.stopPropagation();
    document.getElementById('spotlightOverlay').classList.remove('show');
    openSummaryStrip();
  });

  function openSummaryStrip() {
    const grid = document.getElementById('cartoucheGrid');
    grid.className = 'summary-strip' + (pendingPulls.length === 1 ? ' single' : '');
    grid.innerHTML = pendingPulls.map(p => {
      const imgSrc = p.kind === 'deity' ? (HD_DEITY_SPLASHES[p.item.id] || ASSETS['card_' + p.item.id]) : ASSETS[p.item.art];
      const tag = p.isNew ? '<span class="c-badge">NEW</span>' : (p.up ? `<span class="c-badge up">${p.kind === 'deity' ? '★ UP' : '+1'}</span>` : '');
      const starCount = p.rarity === 'mythic' ? 5 : p.rarity === 'legendary' ? 5 : p.rarity === 'epic' ? 4 : 3;
      const el = p.kind === 'deity' ? ELEMENTS[p.item.element] : null;
      return `
        <div class="sum-card r-${p.rarity} ${p.kind !== 'deity' ? 'is-item' : ''}">
          <span class="card-corner tl"></span><span class="card-corner tr"></span>
          <span class="card-corner bl"></span><span class="card-corner br"></span>
          ${el ? `<span class="sum-el" style="color:${el.color}">${el.icon}</span>` : ''}
          ${tag}
          <img src="${imgSrc}" alt="" />
          <div class="sum-holo"></div>
          <div class="sum-foot">
            <div class="sum-stars" style="color:${rarityColor(p.rarity)}">${'★'.repeat(starCount)}</div>
            <div class="sum-rarity" style="color:${rarityColor(p.rarity)}">${RARITY[p.rarity].label}</div>
            <div class="sum-name">${p.item.name}</div>
          </div>
        </div>
      `;
    }).join('');
    const ag = document.getElementById('btnPullAgain');
    ag.style.display = canPull(getBanner(state.selectedBanner), lastPullN) ? 'inline-flex' : 'none';
    ag.textContent = `CONVENE ×${lastPullN}`;
    document.getElementById('revealOverlay').classList.add('show');
  }

  function triggerSummon(n) {
    sfx.unlock();
    const res = performSummon(state.selectedBanner, n);
    if (!res) return;
    lastPullN = n;
    pendingPulls = res.pulls;
    updateCurrencies(); renderSummonHall();
    cutscene.play(res.highest, () => startOneByOneReveal());
  }

  document.getElementById('btnPull1').addEventListener('click', () => triggerSummon(1));
  document.getElementById('btnPull10').addEventListener('click', () => triggerSummon(10));
  document.getElementById('btnCloseReveal').addEventListener('click', () => document.getElementById('revealOverlay').classList.remove('show'));
  document.getElementById('btnPullAgain').addEventListener('click', () => { document.getElementById('revealOverlay').classList.remove('show'); triggerSummon(lastPullN); });

  document.getElementById('btnBannerDetails').addEventListener('click', () => {
    const b = getBanner(state.selectedBanner);
    document.getElementById('detailsRates').textContent = `${b.name} Rates — ${b.rates} (Soft pity starts at 30, guaranteed Top-Tier at 40).`;
    const body = document.getElementById('historyList');
    body.innerHTML = state.pullHistory.length
      ? state.pullHistory.map(h => `<div style="display:flex;justify-content:space-between;padding:8px;border-bottom:1px solid var(--border);font-size:12px"><span style="font-weight:700;color:${rarityColor(h.rarity)}">[${RARITY[h.rarity].label}] ${h.name}</span><span style="color:var(--muted)">${h.banner} • ${h.time}</span></div>`).join('')
      : '<p style="font-size:12px;color:var(--muted);padding:8px">No summons recorded yet.</p>';
    document.getElementById('detailsOverlay').classList.add('show');
  });
  document.getElementById('btnCloseDetails').addEventListener('click', () => document.getElementById('detailsOverlay').classList.remove('show'));

  /* =========================================================
     6. RESONATORS & ARSENAL (3 INNER TABS)
  ========================================================= */
  function renderRoster() {
    const list = document.getElementById('rosterList');
    list.innerHTML = DEITIES.map(d => {
      const o = state.deities[d.id], inSq = state.squad.includes(d.id), el = ELEMENTS[d.element];
      return `
        <div class="deity-row ${state.selectedDeity === d.id ? 'selected' : ''} ${o ? '' : 'locked'}" data-did="${d.id}">
          <img src="${ASSETS['card_' + d.id]}" alt="" />
          <div style="flex:1;min-width:0">
            <div class="display-sub" style="font-size:13px">${d.name}</div>
            <div style="font-size:11px;color:var(--muted)">${el.icon} ${el.label} • ${d.role} • ${o ? `Lv.${o.lvl} ${'★'.repeat(o.stars)}` : 'Locked'}</div>
          </div>
          ${inSq ? '<span class="in-squad-badge">SQUAD</span>' : ''}
        </div>
      `;
    }).join('');
    list.querySelectorAll('.deity-row').forEach(r => r.addEventListener('click', () => { state.selectedDeity = r.dataset.did; renderRoster(); }));

    const d = DEITY_MAP[state.selectedDeity], o = state.deities[d.id], el = ELEMENTS[d.element];
    const det = document.getElementById('deityDetail');
    const tabsHtml = `
      <div class="subtab-bar">
        <button class="subtab-btn ${rosterSubTab === 'overview' ? 'active' : ''}" data-rtab="overview">Overview & Leveling</button>
        <button class="subtab-btn ${rosterSubTab === 'cards' ? 'active' : ''}" data-rtab="cards">Incantation Cards</button>
        <button class="subtab-btn ${rosterSubTab === 'gear' ? 'active' : ''}" data-rtab="gear">Weapons & Scrolls</button>
      </div>
    `;

    let bodyHtml = '';
    if (rosterSubTab === 'overview') {
      const st = calcDeityStats(d.id);
      const inSq = state.squad.includes(d.id), isFav = state.favoriteDeity === d.id;
      const dustCost = o ? (35 + (o.lvl - 1) * 20) : 0;
      bodyHtml = `
        <div class="overview-grid">
          <div class="portrait-plinth">
            <img src="${ASSETS['card_' + d.id]}" style="${o ? '' : 'filter:grayscale(0.8) opacity(0.65)'}" alt="" />
            <div class="plinth-foot">
              <div style="font-size:14px;font-weight:800;color:var(--gold)">${o ? '★'.repeat(o.stars) + ` (Lv.${o.lvl})` : 'NOT YET CONVENED'}</div>
              ${o ? `<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;width:100%">
                <button class="chamfer-btn ${inSq ? '' : 'gold'}" id="btnSqTog">${inSq ? 'REMOVE' : 'DEPLOY'}</button>
                <button class="chamfer-btn" id="btnFavTog">${isFav ? '★ IN HUB' : '☆ SET HUB'}</button>
              </div>` : ''}
            </div>
          </div>
          <div style="display:flex;flex-direction:column;gap:16px">
            <div>
              <div class="micro-label" style="color:var(--gold)">${RARITY[d.rarity].label} • ${el.icon} ${el.label} • ${d.role}</div>
              <h2 class="display-title" style="font-size:34px;margin-top:4px">${d.name}</h2>
              <p style="font-style:italic;color:var(--muted);margin-top:4px;font-size:13.5px">"${d.quotes[0]}"</p>
            </div>
            <div style="display:grid;grid-template-columns:repeat(3,128px);gap:10px">
              <div style="padding:11px;background:var(--surface);border:1px solid var(--border)"><span class="micro-label" style="display:block">MAX HP</span><strong style="font-size:19px">${st.hp}</strong></div>
              <div style="padding:11px;background:var(--surface);border:1px solid var(--border)"><span class="micro-label" style="display:block">ATTACK</span><strong style="font-size:19px">${st.atk}</strong></div>
              <div style="padding:11px;background:var(--surface);border:1px solid var(--border)"><span class="micro-label" style="display:block">CRIT RATE</span><strong style="font-size:19px">${Math.round(st.crit * 100)}%</strong></div>
            </div>
            <div style="padding:14px 16px;background:var(--surface);border-left:3px solid var(--gold);max-width:520px">
              <div class="micro-label" style="color:var(--gold)">PASSIVE — ${d.passive.name}</div>
              <p style="font-size:12.5px;color:var(--muted);margin-top:4px">${d.passive.desc}</p>
            </div>
            ${o ? `<div style="display:flex;gap:10px">
              <button class="chamfer-btn gold" id="btnLvl1" ${state.dust < dustCost ? 'disabled' : ''}><span>LEVEL UP</span><small class="cost-inline"><img src="${ASSETS.ico_dust}" class="cur-img sm"/> ${dustCost}</small></button>
              <button class="chamfer-btn" id="btnLvl5" ${state.dust < dustCost * 5 ? 'disabled' : ''}>+5 LEVELS</button>
            </div>` : ''}
          </div>
        </div>
      `;
    } else if (rosterSubTab === 'cards') {
      bodyHtml = `
        <div class="tarot-showcase" id="tarotShowcase">
          ${d.cards.map((c, idx) => {
            const typeTag = c.type === 'heal' ? '✚ MEND' : c.type === 'buff' ? '⛨ WARD' : (c.target === 'all' ? '❖ AOE' : '⚔ STRIKE');
            return `
            <div class="tarot-card el-${d.element} slot-s${idx + 1} star2">
              <span class="card-corner tl"></span><span class="card-corner tr"></span>
              <span class="card-corner bl"></span><span class="card-corner br"></span>
              <div class="tarot-art">
                <img src="${ASSETS['card_' + d.id]}" alt="" />
                <div class="tarot-fx"></div>
                <span class="tarot-crest" style="color:${el.color}">${el.icon} ${typeTag}</span>
                <span class="tarot-rank">★1 → ★3</span>
              </div>
              <div class="tarot-body">
                <div class="tarot-name">${c.name}</div>
                <div class="tarot-desc"><b>★1:</b> ${c.desc[0]}<br><b>★3:</b> ${c.desc[2]}</div>
              </div>
            </div>
          `;
          }).join('')}
          <div class="tarot-card el-${d.element} slot-ult ult">
            <span class="card-corner tl"></span><span class="card-corner tr"></span>
            <span class="card-corner bl"></span><span class="card-corner br"></span>
            <div class="tarot-art">
              <img src="${HD_DEITY_SPLASHES[d.id] || ASSETS['card_' + d.id]}" alt="" />
              <div class="tarot-fx"></div>
              <span class="tarot-crest" style="color:var(--gold-bright)">✦ 5 MOXIE</span>
              <span class="tarot-rank">✦ ULTIMATE</span>
            </div>
            <div class="tarot-body">
              <div class="tarot-name">${d.ult.name}</div>
              <div class="tarot-desc">${d.ult.desc}</div>
            </div>
          </div>
        </div>
      `;
    } else {
      if (!o) {
        bodyHtml = `<p style="color:var(--muted);font-size:13.5px">Convene ${d.name} first to equip Sacred Weapons & Divine Scrolls.</p>`;
      } else {
        const st = calcDeityStats(d.id);
        const eqW = o.weapon ? WEAPON_MAP[o.weapon] : null, eqS = o.scroll ? SCROLL_MAP[o.scroll] : null;
        const ownedW = WEAPONS.filter(w => state.weapons[w.id]), ownedS = SCROLLS.filter(s => state.scrolls[s.id]);
        bodyHtml = `
          <div class="gear-grid">
            <div class="gear-slot-box">
              <div class="micro-label" style="color:var(--gold)">SACRED WEAPON</div>
              ${eqW ? `<div class="gear-equipped"><img src="${ASSETS[eqW.art]}" alt="" /><div><div style="font-size:13px;font-weight:700">${eqW.name} <span style="color:var(--gold)">R${state.weapons[eqW.id].refine}</span>${st.sigActive ? '<span class="sig-tag">SIGNATURE</span>' : ''}</div><div style="font-size:11px;color:var(--muted);margin-top:3px">${eqW.desc}${st.sigActive ? ' • ' + eqW.sigDesc : ''}</div></div></div>` : '<div style="font-size:12px;color:var(--muted)">None equipped. Convene in Sacred Armory!</div>'}
              <div class="gear-picker" id="wpnPick">${ownedW.map(w => `<button class="gear-pill ${o.weapon === w.id ? 'equipped' : ''}" data-wid="${w.id}">${w.name} R${state.weapons[w.id].refine}</button>`).join('')}</div>
            </div>
            <div class="gear-slot-box">
              <div class="micro-label" style="color:var(--gold)">DIVINE SCROLL</div>
              ${eqS ? `<div class="gear-equipped"><img src="${ASSETS[eqS.art]}" alt="" /><div><div style="font-size:13px;font-weight:700">${eqS.name} <span style="color:var(--nile)">Lv.${state.scrolls[eqS.id].lvl}</span></div><div style="font-size:11px;color:var(--muted);margin-top:3px">${eqS.desc}</div></div></div>` : '<div style="font-size:12px;color:var(--muted)">None equipped. Convene in Divine Scrolls!</div>'}
              <div class="gear-picker" id="scrPick">${ownedS.map(s => `<button class="gear-pill ${o.scroll === s.id ? 'equipped' : ''}" data-sid="${s.id}">${s.name} Lv.${state.scrolls[s.id].lvl}</button>`).join('')}</div>
            </div>
          </div>
        `;
      }
    }

    det.innerHTML = tabsHtml + bodyHtml;
    det.querySelectorAll('.subtab-btn').forEach(b => b.addEventListener('click', () => { rosterSubTab = b.dataset.rtab; renderRoster(); }));
    det.querySelectorAll('#tarotShowcase .tarot-card').forEach(attachTilt);

    if (o && rosterSubTab === 'overview') {
      const dustCost = 35 + (o.lvl - 1) * 20;
      const inSq = state.squad.includes(d.id);
      document.getElementById('btnSqTog').onclick = () => {
        if (inSq) { if (state.squad.length > 1) state.squad = state.squad.filter(x => x !== d.id); }
        else if (state.squad.length < 3) state.squad.push(d.id);
        saveState(); renderRoster();
      };
      document.getElementById('btnFavTog').onclick = () => { state.favoriteDeity = d.id; saveState(); renderRoster(); };
      document.getElementById('btnLvl1').onclick = () => { if (state.dust >= dustCost) { state.dust -= dustCost; o.lvl++; saveState(); updateCurrencies(); renderRoster(); } };
      document.getElementById('btnLvl5').onclick = () => {
        for (let i = 0; i < 5; i++) { const c = 35 + (o.lvl - 1) * 20; if (state.dust >= c) { state.dust -= c; o.lvl++; } }
        saveState(); updateCurrencies(); renderRoster();
      };
    }
    if (o && rosterSubTab === 'gear') {
      document.querySelectorAll('#wpnPick button').forEach(b => b.onclick = () => {
        const wid = b.dataset.wid; Object.values(state.deities).forEach(x => { if (x.weapon === wid) x.weapon = null; });
        o.weapon = o.weapon === wid ? null : wid; saveState(); renderRoster();
      });
      document.querySelectorAll('#scrPick button').forEach(b => b.onclick = () => {
        const sid = b.dataset.sid; Object.values(state.deities).forEach(x => { if (x.scroll === sid) x.scroll = null; });
        o.scroll = o.scroll === sid ? null : sid; saveState(); renderRoster();
      });
    }
  }

  /* =========================================================
     7. EXCHANGE SHOP & QUESTS
  ========================================================= */
  function renderShop() {
    const grid = document.getElementById('shopGrid');
    grid.innerHTML = SHOP_ITEMS.map(it => `
      <div class="item-card">
        <div>
          <h4 class="display-sub" style="font-size:14px">${it.name}</h4>
          <p style="font-size:11.5px;color:var(--muted);margin-top:4px">${it.desc}</p>
        </div>
        <button class="chamfer-btn gold" data-sid="${it.id}" ${state.scarabDust < it.cost ? 'disabled' : ''}>
          <span class="cost-inline"><img src="${ASSETS.ico_scarab}" class="cur-img sm"/> ${it.cost}</span>
        </button>
      </div>
    `).join('');
    grid.querySelectorAll('button[data-sid]').forEach(b => b.onclick = () => {
      const it = SHOP_ITEMS.find(x => x.id === b.dataset.sid);
      if (!it || state.scarabDust < it.cost) return;
      state.scarabDust -= it.cost;
      if (it.kind === 'ankh') state.ankh += it.amount;
      else if (it.kind === 'dust') state.dust += it.amount;
      else if (it.kind === 'deity') grantDeityCopy(it.itemId);
      else if (it.kind === 'weapon') grantWeaponCopy(it.itemId);
      sfx.reveal('legendary'); saveState(); updateCurrencies(); renderShop();
    });
  }

  function renderQuests() {
    const grid = document.getElementById('questGrid');
    grid.innerHTML = QUESTS.map(q => {
      const done = q.check(state), claimed = state.claimedQuests.includes(q.id);
      return `
        <div class="item-card">
          <div>
            <h4 class="display-sub" style="font-size:14px">${q.title}</h4>
            <p style="font-size:11.5px;color:var(--muted);margin-top:3px">${q.desc}</p>
            <div style="font-size:11px;font-weight:700;color:var(--gold);margin-top:6px;display:flex;align-items:center;gap:10px">
              <span class="cost-inline"><img src="${ASSETS.ico_gold}" class="cur-img sm"/> +${q.gold}</span>
              <span class="cost-inline"><img src="${ASSETS.ico_ankh}" class="cur-img sm"/> +${q.ankh}</span>
              <span class="cost-inline"><img src="${ASSETS.ico_dust}" class="cur-img sm"/> +${q.dust}</span>
            </div>
          </div>
          <button class="chamfer-btn ${done && !claimed ? 'gold' : ''}" data-qid="${q.id}" ${!done || claimed ? 'disabled' : ''}>${claimed ? 'CLAIMED' : (done ? 'CLAIM' : 'ACTIVE')}</button>
        </div>
      `;
    }).join('');
    grid.querySelectorAll('button[data-qid]').forEach(b => b.onclick = () => {
      const q = QUESTS.find(x => x.id === b.dataset.qid);
      if (!q || state.claimedQuests.includes(q.id) || !q.check(state)) return;
      state.claimedQuests.push(q.id);
      state.gold += q.gold; state.ankh += q.ankh; state.dust += q.dust;
      sfx.reveal('epic'); saveState(); updateCurrencies(); renderQuests();
    });
  }

  document.getElementById('btnAudio').addEventListener('click', (e) => {
    sfx.unlock(); sfx.on = !sfx.on; e.currentTarget.textContent = sfx.on ? '♪ ON' : '♪ OFF';
  });
  document.getElementById('btnResetSave').addEventListener('click', () => { resetState(); openScreen('title'); });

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
