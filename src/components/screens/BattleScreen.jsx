'use client';

import { useEffect, useState } from 'react';
import TempleModal from '../ui/TempleModal';

export default function BattleScreen({ onMounted }) {
  const [exitOpen, setExitOpen] = useState(false);

  useEffect(() => {
    onMounted?.();
  }, [onMounted]);

  const confirmExit = () => {
    setExitOpen(false);
    if (window.__raBridge?.retreatBattle) {
      window.__raBridge.retreatBattle();
    } else {
      window.__raBridge?.openScreen('map');
    }
  };

  return (
    <>
      <div className="battle-stage">
        <canvas id="battleCanvas" />

        <div className="battle-top-hud">
          <div className="hud-left-group">
            <div className="round-pill" id="uiRound">STAGE 1-1 • ROUND 1</div>
            <div className="wave-pill" id="uiWave" style={{ display: 'none' }}>WAVE 1/2</div>
            <button type="button" className="nav-chip speed-chip" id="btnSpeed" title="Cycle 1× / 2× / 3× Speed">1× Speed</button>
          </div>
          <div className="queue-bar">
            <span id="uiAp" className="ap-label">AP 3/3</span>
            <div id="queueSlots" className="queue-slots" />
            <button type="button" className="clear-q-btn" id="btnClearQueue" style={{ display: 'none' }} title="Clear Queued Cards">✕</button>
          </div>
          <div className="hud-right-group">
            <div className="reserve-pill" id="uiReserve" style={{ display: 'none' }}>Reserve</div>
            <button type="button" className="nav-chip mini" id="btnInspectUnits" title="Inspect Units & Statuses (Right-click battlefield)">Inspect</button>
            <button type="button" className="nav-chip" onClick={() => setExitOpen(true)}>← Exit</button>
          </div>
        </div>

        <div className="battle-toast" id="battleToast" />
        <div className="battle-cast-banner" id="battleCastBanner" aria-live="polite" />

        <div className="coachmark-bar" id="battleCoachmark" style={{ display: 'none' }}>
          <span id="coachmarkText" />
          <button type="button" className="nav-chip mini" id="btnDismissCoachmark">Got it</button>
        </div>

        <div className="card-tooltip" id="cardTooltip" style={{ display: 'none' }}>
          <div className="tt-head">
            <span className="tt-name" id="ttName">Solar Lance</span>
            <span className="tt-rank" id="ttRank">★2</span>
          </div>
          <div className="tt-meta" id="ttMeta">☀ Sun • AoE Attack</div>
          <p className="tt-desc" id="ttDesc" />
        </div>

        <div className="boss-banner" id="bossBanner">
          <div className="boss-banner-kicker">WARNING • BOSS ENCOUNTER</div>
          <div className="boss-banner-name" id="bossBannerName">APOPHIS, CHAOS SERPENT</div>
        </div>

        <div className="ult-cutin" id="ultCutin">
          <div className="ult-cutin-bg" id="ultCutinBg" />
          <div className="ult-cutin-veil" />
          <div className="ult-cutin-sweep" />
          <div className="ult-cutin-content">
            <div id="ultCutinDeity" className="header-kicker" style={{ color: 'var(--gold-bright)' }}>RA, SUN KING</div>
            <div id="ultCutinSkill" className="display-title ult-title">Solar Eclipse Judgment</div>
            <div id="ultCutinQuote" className="ult-quote">&ldquo;When my wings unfurl, no shadow in Egypt can endure.&rdquo;</div>
          </div>
        </div>
      </div>

      <div className="card-dock">
        <div className="hand-row" id="handRow" />
        <div className="dock-side">
          <button type="button" className="brass-btn gold" id="btnExecuteTurn">Execute</button>
          <div className="dock-row-2">
            <button type="button" className="brass-btn mini-btn" id="btnShuffle" title="Tuned Shuffle (S) — 1× per round">Shuffle</button>
            <button type="button" className="brass-btn mini-btn" id="btnAutoTurn" title="Auto Turn (A)">Auto</button>
          </div>
          <div className="dock-hint">Drag to merge • Keys 1–7, Space, S, Q/E</div>
        </div>
      </div>

      {/* EXIT BATTLE CONFIRMATION MODAL */}
      <TempleModal
        open={exitOpen}
        onClose={() => setExitOpen(false)}
        kicker="RETREAT FROM BATTLE"
        title="Leave this Expedition?"
        size="sm"
        footer={
          <>
            <button type="button" className="brass-btn" onClick={() => setExitOpen(false)}>Stay &amp; Fight</button>
            <button type="button" className="brass-btn danger-btn" onClick={confirmExit}>Retreat</button>
          </>
        }
      >
        <p className="modal-copy">
          Any progress in the current battle will be forfeited, and you will return to the Campaign map.
        </p>
      </TempleModal>
    </>
  );
}
