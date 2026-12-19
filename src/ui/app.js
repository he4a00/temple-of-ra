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
import { SummonSealCutscene } from '../gacha/cutscene.js';
import { CardBattleEngine } from '../battle/engine.js';

export function bootApp(ASSETS) {
  loadState();

  const IMG = {};
  for (const [k, uri] of Object.entries(ASSETS)) {
    const im = new Image(); im.src = uri; IMG[k] = im;
  }

  let currentScreen = 'hub';
  let rosterSubTab = 'overview'; // 'overview' | 'cards' | 'gear'
  let pendingPulls = [], lastPullN = 1;
  let quoteIdx = 0;

  // Interactive Break-the-Royal-Seal Cutscene
  const cutscene = new SummonSealCutscene(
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

  function showBattleToast(msg) {
    const el = document.getElementById('battleToast');
    el.textContent = msg; el.classList.add('show');
    clearTimeout(el._t);
    el._t = setTimeout(() => el.classList.remove('show'), 1800);
  }

  function showCutin(deity) {
    const el = document.getElementById('ultCutin');
    document.getElementById('ultCutinImg').src = ASSETS[deity.art];
    document.getElementById('ultCutinDeity').textContent = deity.name;
    document.getElementById('ultCutinSkill').textContent = deity.ult.name;
    el.classList.add('show');
    setTimeout(() => el.classList.remove('show'), 750);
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
     1. SANCTUARY HUB
  ========================================================= */
  function renderHub() {
    document.getElementById('hubBg').style.backgroundImage = `url(${ASSETS.bg_giza})`;
    const fav = DEITY_MAP[state.favoriteDeity] || DEITIES[0];
    document.getElementById('hubDeityImg').src = ASSETS[fav.art];
    document.getElementById('hubDeityName').textContent = `${fav.name} — ${fav.title}`;
    document.getElementById('hubDeityQuote').textContent = `"${fav.quotes[quoteIdx % fav.quotes.length]}"`;
    updateTributeUI();
  }

  function updateTributeUI() {
    const p = getTributePending();
    document.getElementById('tributeText').textContent = `+${p.gold} ☀ Gold  •  +${p.dust} ✦ Dust (${p.minutes}m ${p.seconds}s)`;
    document.getElementById('btnClaimTribute').disabled = (p.gold <= 0 && p.dust <= 0);
  }

  document.getElementById('hubHero').addEventListener('click', () => {
    sfx.unlock(); sfx.cardSelect(); quoteIdx++; renderHub();
  });
  document.getElementById('btnClaimTribute').addEventListener('click', () => {
    sfx.unlock();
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
              <strong class="serif">${s.id}</strong>
              <span style="color:var(--gold);font-size:12px">${'★'.repeat(stars)}${'☆'.repeat(3 - stars)}</span>
            </div>
            <div style="font-size:11.5px;font-weight:700;color:var(--ink)">${s.title}</div>
            <div style="font-size:10px;color:var(--ink-soft)">+${s.gold} ☀ • +${s.dust} ✦</div>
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
    document.getElementById('mapPrevEnemies').textContent = st.enemies.map(e => `${e.name} (${ELEMENTS[e.el].icon} ${ELEMENTS[e.el].label})`).join('  •  ');
    document.getElementById('mapPrevRewards').textContent = `Rewards: +${st.gold} ☀ Gold, +${st.dust} ✦ Dust` + (!state.stageStars[st.id] ? `, +${st.ankh} ☥ First Clear` : '');
  }

  document.getElementById('btnStartBattle').addEventListener('click', () => {
    openScreen('battle');
    engine.start(state.selectedStage);
  });

  /* =========================================================
     3. BATTLE VIEW (3D FOIL TAROT ACTION CARDS)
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
      ? `Cleared in ${sum.rounds} Rounds • ${sum.anyDied ? 'Ally Fallen' : 'No Deaths'} • +${sum.rewards.gold} ☀, +${sum.rewards.dust} ✦${sum.rewards.ankh ? `, +${sum.rewards.ankh} ☥` : ''}`
      : 'Strengthen your Deities in the Arsenal or summon Sacred Relics!';

    const maxStat = Math.max(1, ...sum.allies.map(a => Math.max(a.report.dmg, a.report.heal, a.report.taken)));
    document.getElementById('repBars').innerHTML = sum.allies.map(a => `
      <div style="display:flex;flex-direction:column;gap:4px;padding:9px;border-radius:8px;background:#efe1c1;border:1px solid var(--sand-border)">
        <div class="serif" style="font-weight:700;font-size:13.5px">${a.d.name}</div>
        <div class="rep-row"><span>Damage Dealt</span><div class="rep-track"><i style="width:${(a.report.dmg/maxStat)*100}%;background:#b53426"></i></div><span>${a.report.dmg}</span></div>
        <div class="rep-row"><span>Healing Done</span><div class="rep-track"><i style="width:${(a.report.heal/maxStat)*100}%;background:#1d7f7c"></i></div><span>${a.report.heal}</span></div>
        <div class="rep-row"><span>Damage Taken</span><div class="rep-track"><i style="width:${(a.report.taken/maxStat)*100}%;background:#c48417"></i></div><span>${a.report.taken}</span></div>
      </div>
    `).join('');

    const nextIdx = STAGES.findIndex(s => s.id === sum.stage.id) + 1;
    const btnNext = document.getElementById('btnRepNext');
    btnNext.style.display = (sum.won && nextIdx < STAGES.length) ? 'inline-block' : 'none';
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
     4. FULL-BLEED SPLASH SUMMON HALL + BREAK-THE-SEAL CUTSCENE
  ========================================================= */
  function renderSummonHall() {
    const rail = document.getElementById('bannerRail');
    rail.innerHTML = BANNERS.map(b => `
      <button class="banner-pill ${state.selectedBanner === b.id ? 'active' : ''}" data-bnr="${b.id}">
        <strong>${b.name}</strong>
        <span>${b.tag} • ${b.usesAnkh ? '☥ / ☀' : '☀ Gold'}</span>
      </button>
    `).join('');
    rail.querySelectorAll('button').forEach(btn => btn.addEventListener('click', () => {
      state.selectedBanner = btn.dataset.bnr; renderSummonHall();
    }));

    const b = getBanner(state.selectedBanner), pt = state.pity[b.id];
    const splashEl = document.getElementById('summonSplashBg');
    splashEl.style.backgroundImage = `url(${b.id === 'featured' ? ASSETS.splash_ra : ASSETS.bg_giza})`;

    document.getElementById('bnrKicker').textContent = b.sub;
    document.getElementById('bnrTitle').textContent = b.name;
    document.getElementById('bnrDesc').textContent = b.desc;
    document.getElementById('bnrEpicPity').textContent = `${pt.epic}/10`;
    document.getElementById('bnrHardPity').textContent = `${pt.hard}/40`;
    document.getElementById('bnrGuarWrap').style.display = b.id === 'featured' ? 'inline' : 'none';
    document.getElementById('bnrGuarVal').textContent = pt.guaranteed ? 'GUARANTEED RA' : '50/50';

    const sc = document.getElementById('bnrShowcase');
    if (b.id === 'featured') {
      sc.innerHTML = '';
    } else if (b.id === 'permanent') {
      sc.innerHTML = ['anubis', 'horus', 'bastet', 'lotus'].map(id => `<div class="showcase-tile"><img src="${ASSETS['deity_' + id]}" alt="" /><span>${DEITY_MAP[id].name}</span></div>`).join('');
    } else if (b.id === 'weapons') {
      sc.innerHTML = WEAPONS.map(w => `<div class="showcase-tile"><img src="${ASSETS[w.art]}" alt="" /><span>${w.name}</span></div>`).join('');
    } else {
      sc.innerHTML = SCROLLS.map(s => `<div class="showcase-tile"><img src="${ASSETS[s.art]}" alt="" /><span>${s.name}</span></div>`).join('');
    }

    document.getElementById('cost1').textContent = (b.usesAnkh && state.ankh >= 1) ? '1 ☥ ANKH' : `${b.costGold} ☀ GOLD`;
    document.getElementById('cost10').textContent = (b.usesAnkh && state.ankh >= 10) ? '10 ☥ ANKH' : `${(b.costGold * 10).toLocaleString()} ☀ GOLD`;
    document.getElementById('btnPull1').disabled = !canPull(b, 1);
    document.getElementById('btnPull10').disabled = !canPull(b, 10);
  }

  function triggerSummon(n) {
    sfx.unlock();
    const res = performSummon(state.selectedBanner, n);
    if (!res) return;
    lastPullN = n;
    pendingPulls = res.pulls;
    updateCurrencies(); renderSummonHall();

    cutscene.play(res.highest, () => openRevealModal());
  }

  function openRevealModal() {
    const grid = document.getElementById('cartoucheGrid');
    grid.className = 'cartouche-grid' + (pendingPulls.length === 1 ? ' single' : '');
    grid.innerHTML = '';
    document.getElementById('btnUnsealAll').style.display = 'inline-block';
    document.getElementById('btnPullAgain').style.display = 'none';
    document.getElementById('btnCloseReveal').style.display = 'none';

    pendingPulls.forEach((p, idx) => {
      const el = document.createElement('div');
      el.className = 'cartouche';
      el.innerHTML = `<div style="font-size:28px;color:var(--gold)">☥</div><div style="font-size:10px;font-weight:800;color:var(--ink-soft)">TAP TO UNSEAL</div>`;
      el.addEventListener('click', () => revealCard(idx, el));
      grid.appendChild(el);
    });
    document.getElementById('revealOverlay').classList.add('show');
  }

  function revealCard(idx, el) {
    const p = pendingPulls[idx];
    if (!p || p.revealed) return;
    p.revealed = true;
    const col = RARITY[p.rarity].color;
    el.className = `cartouche revealed r-${p.rarity}`;
    const tag = p.isNew ? '<span class="c-badge">NEW</span>' : (p.up ? `<span class="c-badge up">${p.kind === 'deity' ? '★ UP' : p.kind === 'weapon' ? 'REFINE +' : 'LV UP'}</span>` : '');
    el.innerHTML = `${tag}<img src="${ASSETS[p.item.art]}" alt="" /><div style="font-size:9.5px;font-weight:900;color:${col}">${RARITY[p.rarity].label}</div><div class="serif" style="font-size:12px;font-weight:700">${p.item.name}</div>`;
    sfx.reveal(p.rarity);
    if (pendingPulls.every(x => x.revealed)) {
      document.getElementById('btnUnsealAll').style.display = 'none';
      document.getElementById('btnCloseReveal').style.display = 'inline-block';
      const ag = document.getElementById('btnPullAgain');
      ag.style.display = canPull(getBanner(state.selectedBanner), lastPullN) ? 'inline-block' : 'none';
      ag.textContent = `SUMMON ×${lastPullN}`;
    }
  }

  document.getElementById('btnPull1').addEventListener('click', () => triggerSummon(1));
  document.getElementById('btnPull10').addEventListener('click', () => triggerSummon(10));
  document.getElementById('btnUnsealAll').addEventListener('click', () => {
    const els = document.querySelectorAll('#cartoucheGrid .cartouche');
    pendingPulls.forEach((p, i) => { if (!p.revealed) setTimeout(() => revealCard(i, els[i]), i * 65); });
  });
  document.getElementById('btnCloseReveal').addEventListener('click', () => document.getElementById('revealOverlay').classList.remove('show'));
  document.getElementById('btnPullAgain').addEventListener('click', () => { document.getElementById('revealOverlay').classList.remove('show'); triggerSummon(lastPullN); });

  document.getElementById('btnBannerDetails').addEventListener('click', () => {
    const b = getBanner(state.selectedBanner);
    document.getElementById('detailsRates').textContent = `${b.name} Rates — ${b.rates} (Soft pity starts at 30, guaranteed Top-Tier at 40).`;
    const body = document.getElementById('historyList');
    body.innerHTML = state.pullHistory.length
      ? state.pullHistory.map(h => `<div style="display:flex;justify-content:space-between;padding:7px 8px;border-bottom:1px solid var(--sand-border);font-size:12px"><span style="font-weight:800;color:${RARITY[h.rarity].color}">[${RARITY[h.rarity].label}] ${h.name}</span><span style="color:var(--ink-soft)">${h.banner} • ${h.time}</span></div>`).join('')
      : '<p style="font-size:12px;color:var(--ink-soft);padding:8px">No summons recorded yet.</p>';
    document.getElementById('detailsOverlay').classList.add('show');
  });
  document.getElementById('btnCloseDetails').addEventListener('click', () => document.getElementById('detailsOverlay').classList.remove('show'));

  /* =========================================================
     5. UNCLUTTERED DEITIES CHAMBER (3 INNER SUB-TABS)
  ========================================================= */
  function renderRoster() {
    const list = document.getElementById('rosterList');
    list.innerHTML = DEITIES.map(d => {
      const o = state.deities[d.id], inSq = state.squad.includes(d.id), el = ELEMENTS[d.element];
      return `
        <div class="deity-row ${state.selectedDeity === d.id ? 'selected' : ''} ${o ? '' : 'locked'}" data-did="${d.id}">
          <img src="${ASSETS[d.art]}" alt="" />
          <div style="flex:1;min-width:0">
            <div class="serif" style="font-size:13.5px;font-weight:700;color:${RARITY[d.rarity].color}">${d.name}</div>
            <div style="font-size:11px;color:var(--ink-soft)">${el.icon} ${el.label} • ${d.role} • ${o ? `Lv.${o.lvl} ${'★'.repeat(o.stars)}` : 'Locked'}</div>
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
            <img src="${ASSETS[d.art]}" style="${o ? '' : 'filter:grayscale(0.75) opacity(0.7)'}" alt="" />
            <div style="font-size:14px;font-weight:800;color:var(--gold)">${o ? '★'.repeat(o.stars) + ` (Lv.${o.lvl})` : 'NOT YET SUMMONED'}</div>
            ${o ? `<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;width:100%">
              <button class="btn ${inSq ? '' : 'primary'}" id="btnSqTog">${inSq ? 'REMOVE' : 'DEPLOY'}</button>
              <button class="btn ${isFav ? 'dark' : ''}" id="btnFavTog">${isFav ? '★ IN HUB' : '☆ SET HUB'}</button>
            </div>` : ''}
          </div>
          <div style="display:flex;flex-direction:column;gap:16px">
            <div>
              <div style="font-size:11.5px;font-weight:900;letter-spacing:0.12em;color:${RARITY[d.rarity].color}">${RARITY[d.rarity].label} • ${el.icon} ${el.label.toUpperCase()} • ${d.role.toUpperCase()}</div>
              <h2 class="serif" style="font-size:32px;color:var(--wood);margin-top:3px">${d.name}</h2>
              <p class="serif" style="font-style:italic;color:var(--ink-soft);margin-top:4px">"${d.quotes[0]}"</p>
            </div>
            <div style="display:grid;grid-template-columns:repeat(3,120px);gap:10px">
              <div style="padding:10px;border-radius:9px;background:var(--papyrus);border:1.5px solid var(--sand-border)"><span style="font-size:10px;color:var(--ink-soft);display:block">MAX HP</span><strong style="font-size:18px;color:var(--wood)">${st.hp}</strong></div>
              <div style="padding:10px;border-radius:9px;background:var(--papyrus);border:1.5px solid var(--sand-border)"><span style="font-size:10px;color:var(--ink-soft);display:block">ATTACK</span><strong style="font-size:18px;color:var(--wood)">${st.atk}</strong></div>
              <div style="padding:10px;border-radius:9px;background:var(--papyrus);border:1.5px solid var(--sand-border)"><span style="font-size:10px;color:var(--ink-soft);display:block">CRIT RATE</span><strong style="font-size:18px;color:var(--wood)">${Math.round(st.crit * 100)}%</strong></div>
            </div>
            <div style="padding:13px 15px;border-radius:10px;background:var(--papyrus);border:1.5px solid var(--sand-border);max-width:520px">
              <div style="font-size:10px;font-weight:900;color:var(--lapis);letter-spacing:0.08em">PASSIVE TRAIT — ${d.passive.name.toUpperCase()}</div>
              <p style="font-size:12.5px;color:var(--ink-soft);margin-top:4px">${d.passive.desc}</p>
            </div>
            ${o ? `<div style="display:flex;gap:10px">
              <button class="btn primary" id="btnLvl1" ${state.dust < dustCost ? 'disabled' : ''}>LEVEL UP (${dustCost} ✦)</button>
              <button class="btn" id="btnLvl5" ${state.dust < dustCost * 5 ? 'disabled' : ''}>+5 LEVELS</button>
            </div>` : ''}
          </div>
        </div>
      `;
    } else if (rosterSubTab === 'cards') {
      bodyHtml = `
        <div class="tarot-showcase" id="tarotShowcase">
          ${d.cards.map(c => `
            <div class="tarot-card el-${d.element} star2">
              <div class="tarot-art">
                <img src="${ASSETS['card_' + d.id]}" alt="" />
                <span class="tarot-crest" style="color:${el.color}">${el.icon} ${el.label}</span>
                <span class="tarot-rank">★1 → ★3</span>
              </div>
              <div class="tarot-body">
                <div class="tarot-name">${c.name}</div>
                <div class="tarot-desc"><b>★1:</b> ${c.desc[0]}<br><b>★3:</b> ${c.desc[2]}</div>
              </div>
            </div>
          `).join('')}
          <div class="tarot-card el-${d.element} ult">
            <div class="tarot-art">
              <img src="${ASSETS['card_' + d.id]}" alt="" />
              <span class="tarot-crest" style="color:var(--gold-bright)">5 MOXIE</span>
              <span class="tarot-rank">ULTIMATE</span>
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
        bodyHtml = `<p style="color:var(--ink-soft);font-size:13.5px">Summon ${d.name} first to equip Sacred Weapons & Divine Scrolls.</p>`;
      } else {
        const st = calcDeityStats(d.id);
        const eqW = o.weapon ? WEAPON_MAP[o.weapon] : null, eqS = o.scroll ? SCROLL_MAP[o.scroll] : null;
        const ownedW = WEAPONS.filter(w => state.weapons[w.id]), ownedS = SCROLLS.filter(s => state.scrolls[s.id]);
        bodyHtml = `
          <div class="gear-grid">
            <div class="gear-slot-box">
              <div class="engraved" style="font-size:11px;color:var(--wood)">Sacred Weapon</div>
              ${eqW ? `<div class="gear-equipped"><img src="${ASSETS[eqW.art]}" alt="" /><div><div style="font-size:13px;font-weight:800">${eqW.name} <span style="color:var(--gold)">R${state.weapons[eqW.id].refine}</span>${st.sigActive ? '<span class="sig-tag">SIGNATURE</span>' : ''}</div><div style="font-size:11px;color:var(--ink-soft);margin-top:3px">${eqW.desc}${st.sigActive ? ' • ' + eqW.sigDesc : ''}</div></div></div>` : '<div style="font-size:12px;color:var(--ink-soft)">None equipped. Summon in Sacred Armory!</div>'}
              <div class="gear-picker" id="wpnPick">${ownedW.map(w => `<button class="gear-pill ${o.weapon === w.id ? 'equipped' : ''}" data-wid="${w.id}">${w.name} R${state.weapons[w.id].refine}</button>`).join('')}</div>
            </div>
            <div class="gear-slot-box">
              <div class="engraved" style="font-size:11px;color:var(--wood)">Divine Scroll</div>
              ${eqS ? `<div class="gear-equipped"><img src="${ASSETS[eqS.art]}" alt="" /><div><div style="font-size:13px;font-weight:800">${eqS.name} <span style="color:var(--turquoise)">Lv.${state.scrolls[eqS.id].lvl}</span></div><div style="font-size:11px;color:var(--ink-soft);margin-top:3px">${eqS.desc}</div></div></div>` : '<div style="font-size:12px;color:var(--ink-soft)">None equipped. Summon in Divine Scrolls!</div>'}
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
     6. EXCHANGE SHOP & QUESTS
  ========================================================= */
  function renderShop() {
    const grid = document.getElementById('shopGrid');
    grid.innerHTML = SHOP_ITEMS.map(it => `
      <div class="item-card">
        <div>
          <h4 class="serif" style="font-size:14.5px;color:var(--wood)">${it.name}</h4>
          <p style="font-size:11.5px;color:var(--ink-soft);margin-top:3px">${it.desc}</p>
        </div>
        <button class="btn primary" data-sid="${it.id}" ${state.scarabDust < it.cost ? 'disabled' : ''}>${it.cost} ❖</button>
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
            <h4 class="serif" style="font-size:14px;color:var(--wood)">${q.title}</h4>
            <p style="font-size:11.5px;color:var(--ink-soft);margin-top:2px">${q.desc}</p>
            <div style="font-size:11px;font-weight:800;color:var(--lapis);margin-top:5px">+${q.gold} ☀ • +${q.ankh} ☥ • +${q.dust} ✦</div>
          </div>
          <button class="btn ${done && !claimed ? 'primary' : ''}" data-qid="${q.id}" ${!done || claimed ? 'disabled' : ''}>${claimed ? 'CLAIMED' : (done ? 'CLAIM' : 'ACTIVE')}</button>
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
  document.getElementById('btnResetSave').addEventListener('click', () => { resetState(); openScreen('hub'); });

  openScreen('hub');

  let last = performance.now(), tribT = 0;
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (currentScreen === 'battle') { engine.update(dt); engine.render(); }
    tribT += dt;
    if (tribT > 1 && currentScreen === 'hub') { tribT = 0; updateTributeUI(); }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
