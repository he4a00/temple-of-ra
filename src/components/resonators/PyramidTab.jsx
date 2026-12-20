'use client';

import { useState } from 'react';
import { PYRAMID_TIERS } from '../../data/balance';
import { calcSekhem, feedPyramidDupe } from '../../core/state';
import { sfx } from '../../audio/sound';
import { sekhemIcon, checkIcon, starIcon } from '../../ui/icons';
import SvgIcon from './SvgIcon';

// 5 stacked geometric trapezoid tiers (SVG coordinate system: 420 x 290)
const PYR_POLYS = {
  5: { pts: '210,20 174,68 246,68', cx: 210, cy: 52 },
  4: { pts: '169,74 251,74 282,120 138,120', cx: 210, cy: 97 },
  3: { pts: '133,126 287,126 318,172 102,172', cx: 210, cy: 149 },
  2: { pts: '97,178 323,178 354,224 66,224', cx: 210, cy: 201 },
  1: { pts: '61,230 359,230 390,274 30,274', cx: 210, cy: 252 },
};

export default function PyramidTab({ deity, owned, sekhemPop, onSekhemChange, onGoConvene }) {
  const [selectedTier, setSelectedTier] = useState(null);
  const [justAwakened, setJustAwakened] = useState(null);

  if (!owned) {
    return (
      <div className="locked-cta-box">
        <p style={{ color: 'var(--ivory-soft)', fontSize: 13.5 }}>Invoke {deity.name} first to awaken their Ascension Pyramid.</p>
        <button type="button" className="brass-btn gold" onClick={onGoConvene}>Go to Invocation →</button>
      </div>
    );
  }

  const curTier = owned.pyramidTier || 0;
  const dupes = owned.dups || 0;
  const nextTier = curTier < 5 ? curTier + 1 : 5;
  const focusTier = selectedTier || nextTier;
  const focusInfo = PYRAMID_TIERS[focusTier - 1];
  const sek = calcSekhem(deity.id);
  const canFeed = curTier < 5 && dupes > 0;

  const handleFeed = () => {
    const before = calcSekhem(deity.id);
    if (feedPyramidDupe(deity.id)) {
      const newTier = owned.pyramidTier;
      setSelectedTier(newTier);
      setJustAwakened(newTier);
      setTimeout(() => setJustAwakened(null), 1100);
      sfx.pyramidAwaken ? sfx.pyramidAwaken() : sfx.insightAscend();
      onSekhemChange(before, calcSekhem(deity.id));
      window.__raBridge?.showToast(`${deity.name.split(',')[0]} awakened Ascension Seal ${PYRAMID_TIERS[newTier - 1].roman}!`);
    }
  };

  return (
    <div className="hsr-workshop-shell">
      <div className="hsr-pyramid-grid">
        <section className="hsr-panel hsr-pyr-left pyr-altar-panel">
          <div className="pyr-head">
            <div>
              <div className="header-kicker">ASCENSION SEALS • {deity.name.split(',')[0].toUpperCase()}</div>
              <h2 className="dossier-name" style={{ fontSize: 24 }}>Golden Step-Pyramid Altar</h2>
            </div>
            <div className="sekhem-crest compact" id="sekhemBadge">
              <span className="sekhem-glyph"><SvgIcon html={sekhemIcon(14)} /></span>
              <span className="sekhem-lbl">SEKHEM</span>
              <strong className="sekhem-val">{sek.toLocaleString()}</strong>
              {sekhemPop && (
                <div className={`sekhem-delta-pop ${sekhemPop.diff > 0 ? 'up' : 'down'}`} key={sekhemPop.id}>
                  {sekhemPop.diff > 0 ? '+' : ''}{sekhemPop.diff.toLocaleString()} SEKHEM
                </div>
              )}
            </div>
          </div>

          <div className="pyr-svg-wrap" id="gizaPyramidStage" data-lit-tier={curTier}>
            <svg viewBox="0 0 420 294" className="pyr-svg" role="img" aria-label="Ascension Pyramid Altar">
              <defs>
                <radialGradient id="pyrHaloGrad" cx="50%" cy="22%" r="60%">
                  <stop offset="0%" stopColor={curTier >= 5 ? '#ff9d66' : '#f6d57a'} stopOpacity={curTier > 0 ? 0.38 : 0.1} />
                  <stop offset="100%" stopColor="#0b0805" stopOpacity="0" />
                </radialGradient>
                <linearGradient id="pyrLitGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#f8df96" stopOpacity="0.45" />
                  <stop offset="100%" stopColor="#a06f1e" stopOpacity="0.28" />
                </linearGradient>
                <linearGradient id="pyrDimGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#261c12" stopOpacity="0.88" />
                  <stop offset="100%" stopColor="#120d08" stopOpacity="0.96" />
                </linearGradient>
              </defs>

              {/* Solar halo behind apex */}
              <circle cx="210" cy="48" r={curTier >= 5 ? 86 : 64} fill="url(#pyrHaloGrad)" className="pyr-svg-halo" />

              {/* Central constellation energy spine */}
              <line x1="210" y1="16" x2="210" y2="278" stroke="rgba(240,204,117,0.18)" strokeWidth="1" strokeDasharray="4 4" />
              {curTier > 0 && (
                <line
                  x1="210"
                  y1={274}
                  x2="210"
                  y2={PYR_POLYS[curTier].cy}
                  stroke="#f6d57a"
                  strokeWidth="2"
                  opacity="0.8"
                />
              )}

              {/* 5 Interactive Geometric Tiers */}
              {[1, 2, 3, 4, 5].map((t) => {
                const info = PYRAMID_TIERS[t - 1];
                const g = PYR_POLYS[t];
                const lit = curTier >= t;
                const isNext = t === curTier + 1;
                const isSel = focusTier === t;
                const isJust = justAwakened === t;
                return (
                  <g
                    key={t}
                    className={`pyr-svg-tier ${lit ? 'lit' : ''} ${isNext ? 'next' : ''} ${isSel ? 'selected' : ''} ${isJust ? 'just-awakened' : ''}`}
                    onClick={() => { setSelectedTier(t); sfx.cardSelect(); }}
                    style={{ cursor: 'pointer' }}
                  >
                    <polygon
                      points={g.pts}
                      fill={lit ? 'url(#pyrLitGrad)' : 'url(#pyrDimGrad)'}
                      stroke={isSel ? '#fff4c8' : lit ? '#f6d57a' : isNext ? 'rgba(246,213,122,0.58)' : 'rgba(201,154,66,0.24)'}
                      strokeWidth={isSel ? 2.2 : lit ? 1.5 : 1}
                    />
                    <text
                      x={g.cx}
                      y={g.cy + (t === 5 ? 4 : -4)}
                      textAnchor="middle"
                      className="pyr-svg-roman"
                      fill={lit ? '#fff6dc' : isNext ? '#f6d57a' : 'rgba(235,224,202,0.5)'}
                    >
                      {lit ? '✦ ' : ''}{info.roman}
                    </text>
                    {t < 5 && (
                      <text
                        x={g.cx}
                        y={g.cy + 14}
                        textAnchor="middle"
                        className="pyr-svg-short"
                        fill={lit ? 'rgba(255,244,214,0.88)' : 'rgba(200,185,160,0.45)'}
                      >
                        {info.short}
                      </text>
                    )}
                  </g>
                );
              })}
            </svg>
            <div className="pyr-altar-foot">
              <span>{curTier} / 5 SEALS AWAKENED</span>
              <span className="pyr-altar-dup">{dupes} SEAL{dupes === 1 ? '' : 'S'} READY</span>
            </div>
          </div>
        </section>

        <section className="hsr-panel hsr-pyr-right">
          <div className="pyr-detail-card">
            <div className="pyr-detail-top">
              <span className="story-hour-pill sm">SEAL {focusInfo.roman}{focusTier === 5 ? ' • BENBEN APEX' : ''}</span>
              <span className={`pyr-state ${curTier >= focusTier ? 'lit' : focusTier === curTier + 1 ? 'next' : ''}`}>
                {curTier >= focusTier ? <><SvgIcon html={checkIcon(10)} /> Awakened</> : focusTier === curTier + 1 ? 'Next Seal' : 'Locked'}
              </span>
            </div>
            <div className="pyr-detail-name">{focusInfo.name}</div>
            <div className="pyr-detail-eff">{focusInfo.effect}</div>

            <div className="pyr-feed-bar">
              <div className="pyr-dupes">
                <small>ASCENSION SEALS</small>
                <strong>{dupes} Available</strong>
              </div>
              {curTier >= 5 ? (
                <span className="prog-max-badge"><SvgIcon html={starIcon(10)} /> ALTAR COMPLETE</span>
              ) : (
                <button type="button" className="brass-btn gold" id="btnFeedPyramid" disabled={!canFeed} onClick={handleFeed}>
                  Offer Seal → Tier {PYRAMID_TIERS[curTier].roman}
                </button>
              )}
            </div>
          </div>

          <div className="hsr-pyr-checklist">
            <div className="hsr-col-head"><span>All Ascension Seals</span><span>{curTier}/5 Awakened</span></div>
            {PYRAMID_TIERS.map((ti, idx) => {
              const tn = idx + 1;
              const lit = curTier >= tn;
              const sel = focusTier === tn;
              return (
                <button
                  key={tn}
                  type="button"
                  className={`hsr-pyr-row ${lit ? 'lit' : ''} ${sel ? 'selected' : ''}`}
                  onClick={() => { setSelectedTier(tn); sfx.cardSelect(); }}
                >
                  <span className="hsr-pr-num">{lit ? <SvgIcon html={checkIcon(12)} /> : ti.roman}</span>
                  <div className="hsr-pr-meta">
                    <strong>{ti.name}</strong>
                    <span>{ti.short}</span>
                  </div>
                  <span className="hsr-pr-state">{lit ? 'ACTIVE' : tn === curTier + 1 ? 'NEXT' : 'LOCKED'}</span>
                </button>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
}
