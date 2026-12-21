'use client';

import { useEffect, useState } from 'react';
import { DEITIES, DEITY_MAP, ELEMENTS, QUESTS, STAGES } from '../../data/gameData';
import { LABYRINTH_WEEKLY_MILESTONES, OSIRIS_SKILL_NODES } from '../../data/labyrinthData';
import { state, calcSekhem } from '../../core/state';
import { hasAnyLoginClaimable, shouldAutoPopupLogin } from '../../core/login';
import { useGame } from '../../context/GameContext';
import { sfx } from '../../audio/sound';
import { elementIcon, sekhemIcon } from '../../ui/icons';
import SvgIcon from '../resonators/SvgIcon';
import { AccountBadge } from '../CloudSync';

export default function SanctuaryScreen() {
  const { assets } = useGame();
  const [quoteIdx, setQuoteIdx] = useState(0);
  const [cleanView, setCleanView] = useState(false);

  const fav = DEITY_MAP[state.favoriteDeity] || DEITIES[0];
  const el = ELEMENTS[fav.element];
  const qList = fav.quotes || [''];
  const qi = quoteIdx % qList.length;
  const splashUrl = assets['splash_' + fav.id] || assets.splash_ra;
  const nextSt = STAGES.find((s) => !(state.stageStars[s.id] > 0));
  const hasReadyQuest = QUESTS.some((q) => q.check(state) && !state.claimedQuests.includes(q.id));
  const lab = state.labyrinth || {};
  const hasActiveLabRun = !!lab.activeRun;
  const hasClaimableWeekly = LABYRINTH_WEEKLY_MILESTONES.some(
    (m) => (lab.weekly?.points || 0) >= m.pts && !(lab.weekly?.claimed || []).includes(m.id)
  );
  const unlockedStars = new Set(lab.skillTree || []);
  const hasUnlockableStar = OSIRIS_SKILL_NODES.some(
    (n) => !unlockedStars.has(n.id) && (n.requires || []).every((r) => unlockedStars.has(r)) && (lab.essence || 0) >= n.cost
  );
  const hasLabAlert = hasClaimableWeekly || hasUnlockableStar;
  const hasLoginReward = hasAnyLoginClaimable();

  useEffect(() => {
    const checkAutoPopup = () => {
      const hub = document.getElementById('screen-hub');
      if (hub && hub.classList.contains('active') && shouldAutoPopupLogin()) {
        window.__raOpenLoginModal?.();
      }
    };
    const timer = setTimeout(checkAutoPopup, 450);
    const hubEl = document.getElementById('screen-hub');
    let obs = null;
    if (hubEl && typeof MutationObserver !== 'undefined') {
      obs = new MutationObserver(() => checkAutoPopup());
      obs.observe(hubEl, { attributes: true, attributeFilter: ['class'] });
    }
    return () => {
      clearTimeout(timer);
      obs?.disconnect();
    };
  }, []);

  useEffect(() => {
    const scr = document.getElementById('screen-hub');
    if (scr) scr.classList.toggle('clean-view', cleanView);
  }, [cleanView]);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape' && cleanView) setCleanView(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [cleanView]);

  return (
    <>
      <div className="hub-bg" id="hubBg" style={{ backgroundImage: `url(${splashUrl})` }} />
      <div className="hub-vignette" />

      <div className="hub-top">
        <div className="hub-brand">
          <svg className="ra-ico brand-svg" viewBox="0 0 24 24" width="34" height="34" fill="none" aria-hidden="true">
            <circle cx="12" cy="12" r="3.6" fill="#f0d38c" />
            <circle cx="12" cy="12" r="5.6" stroke="#c99a42" strokeWidth="1.2" />
            <path d="M1.5 11.2c3-2.6 5.6-3.2 7.2-2.2M22.5 11.2c-3-2.6-5.6-3.2-7.2-2.2M2.8 14.6c2.6-1.6 5-2 6.4-1.3M21.2 14.6c-2.6-1.6-5-2-6.4-1.3" stroke="#c99a42" strokeWidth="1.5" strokeLinecap="round" />
            <path d="M12 2.5v2.4M12 19.1v2.4" stroke="#f0d38c" strokeWidth="1.4" strokeLinecap="round" />
          </svg>
          <div>
            <h1 className="brand-title">Temple of Ra</h1>
            <div className="brand-sub">SANCTUARY OF GIZA</div>
          </div>
        </div>
        <div className="cur-row">
          <div className="cur-pill" title="Solar Gold (Upgrades & Leveling)"><img src={assets.ico_gold} className="cur-img" alt="" /><span>{state.gold.toLocaleString()}</span></div>
          <div className="cur-pill cur-amber" title="Solar Amber (160 = 1 Royal Ankh Seal)"><img src={assets.ico_amber} className="cur-img" alt="" /><span>{(state.solarAmber || 0).toLocaleString()}</span></div>
          <div className="cur-pill" title="Royal Ankh Seals"><img src={assets.ico_ankh} className="cur-img" alt="" /><span>{state.ankh.toLocaleString()}</span></div>
          <div className="cur-pill" title="Solar Essence (EXP for Netjer & Weapons)"><img src={assets.ico_dust} className="cur-img" alt="" /><span>{state.dust.toLocaleString()}</span></div>
          <button
            type="button"
            className={`nav-chip dl-trigger-btn ${hasLoginReward ? 'has-alert' : ''}`}
            title="Daily Blessings of Ra (7-Day Login Rewards)"
            onClick={() => { sfx.cardSelect(); window.__raOpenLoginModal?.(); }}
          >
            <img src={assets.ico_amber} className="cur-img sm" alt="" />
            <span>Blessings</span>
            {hasLoginReward && <i className="dl-dot" />}
          </button>
          <AccountBadge />
          <button type="button" className="nav-chip icon-chip" title="Inspect Art (Hide UI)" onClick={(e) => { e.stopPropagation(); sfx.cardSelect(); setCleanView(true); }}>
            <svg className="ra-ico ui-ico eye" viewBox="0 0 24 24" width="15" height="15" fill="none" aria-hidden="true">
              <path d="M2.2 12s3.7-6 9.8-6 9.8 6 9.8 6-3.7 6-9.8 6-9.8-6-9.8-6z" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
              <circle cx="12" cy="12" r="2.7" stroke="currentColor" strokeWidth="1.6" />
              <circle cx="12" cy="12" r="1.05" fill="currentColor" />
            </svg>
          </button>
          <button type="button" className="nav-chip icon-chip" title="Settings" onClick={() => window.__raBridge?.openSettings()}>
            <svg className="ra-ico" viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round">
              <circle cx="12" cy="12" r="3.2" />
              <path d="M12 2.5v2.6M12 18.9v2.6M2.5 12h2.6M18.9 12h2.6M5.3 5.3l1.8 1.8M16.9 16.9l1.8 1.8M18.7 5.3l-1.8 1.8M7.1 16.9l-1.8 1.8" />
            </svg>
          </button>
        </div>
      </div>

      <div className="hub-quote-wrap">
        <div className="hub-quote" id="hubHero" title="Click to hear another line" onClick={() => setQuoteIdx((i) => i + 1)}>
          <div className="quote-meta">
            <span className="quote-tag" id="hubDeityName">
              <span style={{ color: el.color, display: 'inline-flex', alignItems: 'center', verticalAlign: 'middle', marginRight: 4 }}>
                <SvgIcon html={elementIcon(fav.element, 13)} />
              </span>
              {fav.name} — {fav.title}
            </span>
            <span className="hub-guardian-sekhem" id="hubGuardianSekhem">
              <SvgIcon html={sekhemIcon(12)} /> <span>{calcSekhem(fav.id).toLocaleString()}</span>
            </span>
            <span className="hub-quote-idx" id="hubQuoteIdx">{qi + 1}/{qList.length}</span>
            <span className="quote-line" />
          </div>
          <p id="hubDeityQuote" key={`${fav.id}_${qi}`} className="quote-fade">&ldquo;{qList[qi]}&rdquo;</p>
        </div>
      </div>

      <button className="exit-art-pill" type="button" onClick={(e) => { e.stopPropagation(); setCleanView(false); }}>Exit Art View (Esc)</button>

      <nav className="hub-rail" aria-label="Sanctuary Menu">
        <button type="button" className="rail-item" data-goto="summon" onClick={() => window.__raBridge?.openScreen('summon')}>
          <span className="rail-idx">I</span>
          <span className="rail-label">Invocation</span>
          <span className="rail-icon"><img src={assets.ico_ankh} alt="" /></span>
        </button>
        <button type="button" className="rail-item" data-goto="roster" onClick={() => window.__raBridge?.openScreen('roster')}>
          <span className="rail-idx">II</span>
          <span className="rail-label">Netjer</span>
          <span className="rail-icon"><img src={assets.ico_nav_netjer} alt="" /></span>
        </button>
        <button type="button" className="rail-item" data-goto="trials" onClick={() => window.__raBridge?.openScreen('trials')}>
          <span className="rail-idx">III</span>
          <span className="rail-label">Star Trials</span>
          <span className="rail-icon"><img src={assets.ico_nav_trials} alt="" /></span>
        </button>
        <button type="button" className="rail-item" data-goto="labyrinth" onClick={() => window.__raBridge?.openScreen('labyrinth')}>
          <span className="rail-idx">IV</span>
          <span className="rail-label">Duat Labyrinth{hasActiveLabRun ? <em className="rail-live-tag">LIVE</em> : null}</span>
          <span className="rail-icon">
            <img src={assets.lab_path_ra} alt="" className="rail-medallion-ico" />
            <span className={`quest-dot ${hasLabAlert ? 'show' : ''}`} />
          </span>
        </button>
        <button type="button" className="rail-item" data-goto="shop" onClick={() => window.__raBridge?.openScreen('shop')}>
          <span className="rail-idx">V</span>
          <span className="rail-label">Exchange</span>
          <span className="rail-icon"><img src={assets.ico_scarab} alt="" /></span>
        </button>
        <button type="button" className="rail-item" data-goto="quests" onClick={() => window.__raBridge?.openScreen('quests')}>
          <span className="rail-idx">VI</span>
          <span className="rail-label">Tablets</span>
          <span className="rail-icon">
            <img src={assets.ico_nav_tablets} alt="" />
            <span className={`quest-dot ${hasReadyQuest ? 'show' : ''}`} id="questDot" />
          </span>
        </button>
      </nav>

      <button type="button" className="campaign-launch" onClick={() => window.__raBridge?.openScreen('map')}>
        <div className="launch-emblem">
          <svg viewBox="0 0 32 32" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2"><path d="M6 26L26 6M19 6h7v7M6 6l20 20" /></svg>
        </div>
        <div>
          <div className="launch-kicker" id="hubCampaignSub">
            {nextSt ? `NEXT: ${nextSt.id} • ${nextSt.title.toUpperCase()}` : 'ALL CHAPTERS CLEARED'}
          </div>
          <div className="launch-title">Campaign</div>
        </div>
      </button>
    </>
  );
}
