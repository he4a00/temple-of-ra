'use client';

import { ELEMENTS, DEITY_MAP } from '../../data/gameData';
import { CONSTELLATION_FLOORS, TRIAL_FLOORS } from '../../data/balance';
import { state, saveState, calcSquadSekhem, calcStageRecSekhem } from '../../core/state';
import { useGame } from '../../context/GameContext';
import { sfx } from '../../audio/sound';
import { elementIcon, uiIcon, sekhemIcon } from '../../ui/icons';
import SvgIcon from '../resonators/SvgIcon';

const CONSTELLATIONS = [
  {
    id: 'sah',
    name: 'Sah (Orion)',
    sub: 'Solar Amber & Gold',
    kicker: 'CONSTELLATION I • PLAYABLE',
    bgKey: 'bg_const_sah',
    accent: '#f6d57a',
    stars: [
      { x: 10, y: 74 }, { x: 21, y: 58 }, { x: 31, y: 69 },
      { x: 40, y: 48 }, { x: 48, y: 44 }, { x: 56, y: 40 },
      { x: 64, y: 24 }, { x: 74, y: 58 }, { x: 83, y: 34 }, { x: 91, y: 18 },
    ],
  },
  {
    id: 'sopdet',
    name: 'Sopdet (Sirius)',
    sub: 'Elemental & Essence',
    kicker: 'CONSTELLATION II • PLAYABLE',
    bgKey: 'bg_const_sopdet',
    accent: '#5eead4',
    stars: [
      { x: 11, y: 56 }, { x: 22, y: 34 }, { x: 33, y: 46 },
      { x: 43, y: 22 }, { x: 52, y: 62 }, { x: 61, y: 48 },
      { x: 70, y: 26 }, { x: 79, y: 54 }, { x: 87, y: 38 }, { x: 92, y: 19 },
    ],
  },
  {
    id: 'meskhetiu',
    name: 'Meskhetiu',
    sub: 'Boss Gauntlet',
    kicker: 'CONSTELLATION III • PLAYABLE',
    bgKey: 'bg_const_meskhetiu',
    accent: '#ff8a5b',
    stars: [
      { x: 10, y: 42 }, { x: 20, y: 30 }, { x: 32, y: 46 },
      { x: 43, y: 56 }, { x: 53, y: 68 }, { x: 64, y: 58 },
      { x: 73, y: 38 }, { x: 81, y: 24 }, { x: 89, y: 34 }, { x: 93, y: 16 },
    ],
  },
];

// 4-point (normal) or 8-point (boss) luminous celestial star path
function starPath(cx, cy, outerR, innerR, points = 4) {
  let d = '';
  const step = Math.PI / points;
  for (let i = 0; i < points * 2; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const a = i * step - Math.PI / 2;
    d += `${i === 0 ? 'M' : 'L'}${(cx + Math.cos(a) * r).toFixed(2)},${(cy + Math.sin(a) * r).toFixed(2)}`;
  }
  return d + 'Z';
}

export default function TrialsScreen() {
  const { assets, refresh } = useGame();
  const activeConstId = CONSTELLATIONS.some((c) => c.id === state.selectedConstellation)
    ? state.selectedConstellation
    : 'sah';
  const activeConst = CONSTELLATIONS.find((c) => c.id === activeConstId) || CONSTELLATIONS[0];
  const progressMap = state.trialProgress || { sah: state.trialFloor || 0, sopdet: 0, meskhetiu: 0 };
  const cleared = progressMap[activeConst.id] || 0;
  const floorPool = CONSTELLATION_FLOORS[activeConst.id] || TRIAL_FLOORS;
  const fl = floorPool.find((f) => f.floor === state.selectedTrialFloor) || floorPool[0];

  const squadEls = state.squad.map((id) => DEITY_MAP[id]?.element).filter(Boolean);
  const waves = fl.waves || [fl.enemies];

  const uniqueEnemies = [];
  const seen = new Set();
  waves.forEach((w, wi) => {
    w.forEach((e) => {
      const k = `${e.type}_${e.el}`;
      if (!seen.has(k)) {
        seen.add(k);
        uniqueEnemies.push({ ...e, waveLabel: waves.length > 1 ? `Wave ${wi + 1}` : 'Wave 1' });
      }
    });
  });

  const sqSek = calcSquadSekhem();
  const recSek = calcStageRecSekhem(waves.flat(), fl.hpM || 1.0);
  const ratio = recSek > 0 ? sqSek / recSek : 1.5;
  const tierCls = ratio >= 1.05 ? 'ready' : ratio >= 0.78 ? 'warn' : 'danger';
  const tierLbl = ratio >= 1.05 ? 'Ready' : ratio >= 0.78 ? 'Challenging' : 'Dangerous';

  const bgUrl = assets[activeConst.bgKey] || assets.bg_trials;
  const totalCleared = (progressMap.sah || 0) + (progressMap.sopdet || 0) + (progressMap.meskhetiu || 0);

  return (
    <div className="trials-body">
      <div className="map-header-strip">
        <div>
          <div className="header-kicker">CELESTIAL ASCENSION • {totalCleared}/30 STARS</div>
          <h2 className="section-hero-title">Star Trials</h2>
        </div>
        <div className="trial-progress-pill" id="trialProgressPill">
          {activeConst.name}: {cleared} / 10
        </div>
      </div>

      {/* 3 Playable Kemetic Constellation Switchers */}
      <div className="const-tabs" role="tablist" aria-label="Star Trial Constellations">
        {CONSTELLATIONS.map((c) => {
          const cCleared = progressMap[c.id] || 0;
          return (
            <button
              key={c.id}
              type="button"
              role="tab"
              className={`const-tab ${activeConst.id === c.id ? 'active' : ''}`}
              style={{ '--const-col': c.accent }}
              onClick={() => {
                state.selectedConstellation = c.id;
                state.selectedTrialFloor = Math.min(10, cCleared + 1);
                saveState();
                sfx.cardSelect();
                refresh();
              }}
            >
              <span className="const-tab-star">✦</span>
              <div className="const-tab-meta">
                <strong>{c.name}</strong>
                <small>{cCleared}/10 • {c.sub}</small>
              </div>
            </button>
          );
        })}
      </div>

      <div className="campaign-split">
        <div
          className="const-sky-card is-painted"
          style={{ '--const-col': activeConst.accent }}
        >
          <div
            className="const-sky-art"
            style={{ backgroundImage: `url(${bgUrl})` }}
            aria-hidden="true"
          />
          <div className="const-sky-veil" aria-hidden="true" />

          <div className="const-sky-head">
            <div>
              <div className="chapter-kicker" style={{ color: activeConst.accent }}>{activeConst.kicker}</div>
              <h3 className="chapter-title">{activeConst.name}</h3>
            </div>
            <span className="chapter-count">{cleared} / 10 LIT</span>
          </div>

          <div className="const-sky-stage">
            <svg viewBox="0 0 100 90" className="const-svg" preserveAspectRatio="xMidYMid meet">
              <defs>
                <filter id="starGlow" x="-80%" y="-80%" width="260%" height="260%">
                  <feGaussianBlur stdDeviation="1.4" result="blur" />
                  <feMerge>
                    <feMergeNode in="blur" />
                    <feMergeNode in="SourceGraphic" />
                  </feMerge>
                </filter>
                <radialGradient id="starHaloActive" cx="50%" cy="50%" r="50%">
                  <stop offset="0%" stopColor={activeConst.accent} stopOpacity="0.65" />
                  <stop offset="50%" stopColor={activeConst.accent} stopOpacity="0.18" />
                  <stop offset="100%" stopColor={activeConst.accent} stopOpacity="0" />
                </radialGradient>
              </defs>

              {/* Connecting Constellation Beams */}
              {activeConst.stars.slice(0, -1).map((pt, i) => {
                const next = activeConst.stars[i + 1];
                const lit = (i + 1) <= cleared;
                return (
                  <g key={i}>
                    {lit && (
                      <line
                        x1={pt.x}
                        y1={pt.y}
                        x2={next.x}
                        y2={next.y}
                        stroke={activeConst.accent}
                        strokeWidth="1.4"
                        opacity="0.28"
                      />
                    )}
                    <line
                      x1={pt.x}
                      y1={pt.y}
                      x2={next.x}
                      y2={next.y}
                      stroke={lit ? '#fff6dc' : 'rgba(240,204,117,0.34)'}
                      strokeWidth={lit ? '0.45' : '0.28'}
                      strokeDasharray={lit ? undefined : '1.2 1.4'}
                    />
                  </g>
                );
              })}

              {/* 10 Luminous Celestial Star Nodes */}
              {activeConst.stars.map((pt, idx) => {
                const floorNum = idx + 1;
                const floorData = floorPool[idx];
                const isUnlocked = floorNum <= cleared + 1;
                const isCleared = floorNum <= cleared;
                const isNext = floorNum === cleared + 1;
                const isSelected = fl.floor === floorNum;
                const isBoss = floorData?.isBoss || floorNum === 5 || floorNum === 10;
                const outerR = isBoss ? 4.4 : 3.2;
                const innerR = isBoss ? 1.35 : 0.9;
                const starFill = isCleared ? '#8cf5e6' : isSelected ? '#fffdf0' : isUnlocked ? activeConst.accent : 'rgba(200,185,160,0.32)';

                return (
                  <g
                    key={floorNum}
                    className={`const-star-node ${isCleared ? 'cleared' : ''} ${isNext ? 'next' : ''} ${isSelected ? 'selected' : ''} ${!isUnlocked ? 'locked' : ''}`}
                    onClick={() => {
                      if (!isUnlocked) return;
                      state.selectedTrialFloor = floorNum;
                      saveState();
                      sfx.cardSelect();
                      refresh();
                    }}
                    style={{ cursor: isUnlocked ? 'pointer' : 'not-allowed' }}
                  >
                    {/* Soft radial nebula halo */}
                    {(isSelected || isNext || isCleared) && (
                      <circle cx={pt.x} cy={pt.y} r={isBoss ? 8.2 : 6.2} fill="url(#starHaloActive)" opacity={isSelected ? 0.95 : 0.55} />
                    )}
                    {/* Pulsing ring on selected / next frontier */}
                    {(isSelected || isNext) && (
                      <circle cx={pt.x} cy={pt.y} r={isBoss ? 6.2 : 4.8} fill="none" stroke={isSelected ? '#fff6dc' : activeConst.accent} strokeWidth="0.35" className="const-pulse-ring" />
                    )}
                    {/* Subtle diffraction cross-rays for bosses & selected */}
                    {(isBoss || isSelected) && (
                      <g stroke={isSelected ? '#fff6dc' : activeConst.accent} strokeWidth="0.22" opacity="0.72">
                        <line x1={pt.x - outerR * 1.55} y1={pt.y} x2={pt.x + outerR * 1.55} y2={pt.y} />
                        <line x1={pt.x} y1={pt.y - outerR * 1.55} x2={pt.x} y2={pt.y + outerR * 1.55} />
                      </g>
                    )}
                    {/* Faceted radiant star */}
                    <path
                      d={starPath(pt.x, pt.y, outerR, innerR, isBoss ? 8 : 4)}
                      fill={starFill}
                      stroke={isSelected ? '#ffffff' : isBoss ? '#ffb49a' : 'rgba(255,248,224,0.85)'}
                      strokeWidth="0.24"
                      filter={isUnlocked || isCleared ? 'url(#starGlow)' : undefined}
                    />
                    <text
                      x={pt.x}
                      y={pt.y + (isBoss ? 7.8 : 6.8)}
                      textAnchor="middle"
                      fontSize="2.7"
                      fontWeight="800"
                      fill={isSelected ? '#fffdf0' : isCleared ? '#8ce4d9' : isUnlocked ? '#f6d57a' : 'rgba(215,200,175,0.48)'}
                      style={{ textShadow: '0 1px 4px rgba(0,0,0,0.95)' }}
                    >
                      {isBoss ? `★ ${floorNum}` : floorNum}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>
        </div>

        <aside className="expedition-inspector">
          <div className="ei-top">
            <span className="preview-kicker" id="trialPrevKicker">{activeConst.name.toUpperCase()} • STAR {fl.floor}/10</span>
            <span className="waves-pill" id="trialPrevTag">{fl.waves ? `${fl.waves.length} Waves` : fl.isBoss ? 'Boss Star' : '1 Wave'}</span>
          </div>
          <h3 className="ei-title" id="trialPrevTitle">{fl.title}</h3>
          <p className="ei-desc" id="trialPrevMod">{fl.mod}</p>

          <div className="ei-section">
            <div className="micro-label">ENEMY LINEUP &amp; MATCHUPS</div>
            <div className="matchup-list" id="trialMatchupList">
              {uniqueEnemies.map((e, i) => {
                const el = ELEMENTS[e.el] || ELEMENTS.sun;
                const counterEl = squadEls.find((se) => ELEMENTS[se]?.beats === e.el);
                return (
                  <div key={i} className="matchup-row">
                    <span className="mu-el" style={{ color: el.color }}><SvgIcon html={elementIcon(e.el, 15)} /></span>
                    <div className="mu-meta" style={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
                      <strong>{e.name}</strong>
                      <span>{e.waveLabel} • {el.label}</span>
                    </div>
                    <span className={`mu-badge ${counterEl ? 'adv' : ''}`}>
                      {counterEl ? `${ELEMENTS[counterEl].label} +30%` : 'Neutral'}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="sekhem-compare-bar" id="trialSekhemBar">
            <div className="sk-side"><small>SQUAD SEKHEM <SvgIcon html={sekhemIcon(11)} /></small><strong>{sqSek.toLocaleString()}</strong></div>
            <span className={`sk-verdict ${tierCls}`}>{tierLbl}</span>
            <div className="sk-side right"><small>RECOMMENDED</small><strong>{recSek.toLocaleString()}</strong></div>
          </div>

          <div className="ei-section">
            <div className="micro-label">FIRST-CLEAR REWARDS</div>
            <div className="reward-tiles" id="trialRewardTiles">
              <div className="reward-tile"><img src={assets.ico_gold} alt="" /><div><strong>+{fl.gold.toLocaleString()}</strong><span>Solar Gold</span></div></div>
              <div className="reward-tile"><img src={assets.ico_dust} alt="" /><div><strong>+{fl.dust.toLocaleString()}</strong><span>Solar Essence</span></div></div>
              <div className="reward-tile"><img src={assets.ico_ankh} alt="" /><div><strong>+{fl.ankh}</strong><span>Royal Ankh</span></div></div>
              <div className="reward-tile"><span className="amber-gem-ico lg" aria-hidden="true">◆</span><div><strong>+{fl.scarab * 8}</strong><span>Solar Amber</span></div></div>
            </div>
          </div>

          <div className="ei-actions">
            <button
              type="button"
              className="brass-btn gold"
              id="btnStartTrial"
              style={{ flex: 1 }}
              onClick={() => window.__raBridge?.startTrialBattle(fl.floor, activeConst.id)}
            >
              <SvgIcon html={uiIcon('battle', 14)} /> Challenge Star {fl.floor}
            </button>
          </div>
        </aside>
      </div>
    </div>
  );
}
