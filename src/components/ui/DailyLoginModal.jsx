'use client';

import { useEffect, useState } from 'react';
import { WELCOME_TRACK, WEEKLY_TRACK } from '../../data/loginData';
import { DEITY_MAP } from '../../data/gameData';
import { state } from '../../core/state';
import {
  ensureLoginBonusState,
  canClaimTrackToday,
  markLoginPopupSeen,
  claimLoginBonusAsync,
} from '../../core/login';
import { useGame } from '../../context/GameContext';
import { sfx } from '../../audio/sound';

function rewardIcon(kind, assets) {
  if (kind === 'ankh') return assets.ico_ankh;
  if (kind === 'amber') return assets.ico_amber;
  if (kind === 'dust') return assets.ico_dust;
  return assets.ico_gold;
}

export default function DailyLoginModal() {
  const { assets, refresh } = useGame();
  const [open, setOpen] = useState(false);
  const [trackId, setTrackId] = useState('welcome');
  const [selectorOpen, setSelectorOpen] = useState(false);
  const [claiming, setClaiming] = useState(false);

  useEffect(() => {
    const opener = (preferredTrack) => {
      const lb = ensureLoginBonusState();
      if (preferredTrack) setTrackId(preferredTrack);
      else if ((lb.welcomeClaimedDays || 0) >= 7) setTrackId('weekly');
      else setTrackId('welcome');
      setSelectorOpen(false);
      setOpen(true);
    };
    window.__raOpenLoginModal = opener;
    return () => {
      if (window.__raOpenLoginModal === opener) delete window.__raOpenLoginModal;
    };
  }, []);

  if (!open) return null;

  const lb = ensureLoginBonusState();
  const welcomeDone = (lb.welcomeClaimedDays || 0) >= 7;
  const welcomeReady = canClaimTrackToday('welcome');
  const weeklyReady = canClaimTrackToday('weekly');

  const isWelcome = trackId === 'welcome';
  const track = isWelcome ? WELCOME_TRACK : WEEKLY_TRACK;
  const rawClaimed = isWelcome ? (lb.welcomeClaimedDays || 0) : (lb.weeklyClaimedDays || 0);
  const claimedCount = !isWelcome && rawClaimed >= 7 && weeklyReady ? 0 : rawClaimed;
  const canClaimToday = isWelcome ? welcomeReady : weeklyReady;
  const nextDayIndex = canClaimToday ? claimedCount : -1;
  const nextDayDef = nextDayIndex >= 0 ? track[nextDayIndex] : null;

  const handleClose = () => {
    markLoginPopupSeen();
    setSelectorOpen(false);
    setOpen(false);
    refresh();
  };

  const executeClaim = async (chosenDeityId = null) => {
    if (claiming || !canClaimToday) return;
    if (nextDayDef?.selectorOptions && !chosenDeityId) {
      setSelectorOpen(true);
      return;
    }
    setClaiming(true);
    const res = await claimLoginBonusAsync(trackId, chosenDeityId);
    setClaiming(false);
    if (!res.ok) return;

    sfx.reveal?.(nextDayDef?.isGrand ? 'legendary' : 'epic');
    setSelectorOpen(false);
    markLoginPopupSeen();
    window.__raBridge?.updateCurrencies?.();
    refresh();

    if (res.spotlightItem) {
      setOpen(false);
      window.__raBridge?.playShopReveal?.(res.spotlightItem);
    } else if (res.grantedItems?.length) {
      window.__raShowRewardModal?.({
        kicker: isWelcome ? "PHARAOH'S WELCOME" : 'WEEKLY BLESSING OF RA',
        title: `Day ${res.day} — ${res.title}`,
        subtitle: 'Daily sanctuary tribute has been added to your vault.',
        items: res.grantedItems,
      });
    }
  };

  const heroArt = isWelcome ? assets.splash_horus : assets.splash_ra;

  return (
    <div className="lab-overlay dl-overlay" onClick={handleClose}>
      <div className="dl-modal" onClick={(e) => e.stopPropagation()}>
        <div className="dl-hero" style={{ backgroundImage: `url(${heroArt})` }}>
          <div className="dl-hero-scrim" />
          <button type="button" className="dl-close-btn" onClick={handleClose} aria-label="Close">×</button>
          <div className="dl-hero-content">
            <div className="header-kicker">
              {isWelcome ? 'ONE-TIME 7-DAY NEWCOMER GIFT' : 'REPEATING 7-DAY SANCTUARY TRIBUTE'}
            </div>
            <h2 className="display-title dl-title">
              {isWelcome ? "Pharaoh's Welcome" : 'Weekly Blessing of Ra'}
            </h2>
            <p className="dl-sub">
              {isWelcome
                ? 'Sign in across 7 cumulative days to claim Royal Ankh Seals, Solar Amber, and a free 5★ Legendary Netjer.'
                : 'Return each UTC day to gather Gold, Solar Essence, Solar Amber, and Royal Ankh Seals.'}
            </p>
            <div className="dl-tabs">
              <button
                type="button"
                className={`dl-tab ${isWelcome ? 'is-active' : ''}`}
                onClick={() => { setTrackId('welcome'); setSelectorOpen(false); sfx.cardSelect(); }}
              >
                <span>Pharaoh&apos;s Welcome {welcomeDone ? '✓' : `(${lb.welcomeClaimedDays || 0}/7)`}</span>
                {welcomeReady && <i className="dl-dot" />}
              </button>
              <button
                type="button"
                className={`dl-tab ${!isWelcome ? 'is-active' : ''}`}
                onClick={() => { setTrackId('weekly'); setSelectorOpen(false); sfx.cardSelect(); }}
              >
                <span>Weekly Blessing ({lb.weeklyClaimedDays || 0}/7)</span>
                {weeklyReady && <i className="dl-dot" />}
              </button>
            </div>
          </div>
        </div>

        <div className="dl-body">
          {selectorOpen && nextDayDef?.selectorOptions ? (
            <div className="dl-selector-box">
              <div className="header-kicker">DAY 7 GRAND PRIZE • CHOOSE YOUR 5★ NETJER</div>
              <h3 className="display-title" style={{ margin: '4px 0 12px', fontSize: 22 }}>
                Select Your Legendary Sovereign
              </h3>
              <div className="dl-selector-grid">
                {nextDayDef.selectorOptions.map((did) => {
                  const d = DEITY_MAP[did];
                  if (!d) return null;
                  return (
                    <button
                      key={did}
                      type="button"
                      className="dl-sel-card"
                      disabled={claiming}
                      onClick={() => executeClaim(did)}
                    >
                      <img src={assets['card_' + did]} alt={d.name} />
                      <div className="dl-sel-meta">
                        <strong>{d.name}</strong>
                        <small>{d.role} • {d.title}</small>
                        <span className="brass-btn gold mini-btn" style={{ marginTop: 8 }}>
                          Invoke {d.name.split(',')[0]} + 5 Ankhs
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          ) : (
            <>
              <div className="dl-grid">
                {track.map((d, idx) => {
                  const isClaimed = idx < claimedCount;
                  const isToday = idx === nextDayIndex;
                  return (
                    <button
                      key={d.day}
                      type="button"
                      className={`dl-card ${d.isGrand ? 'is-grand' : ''} ${isClaimed ? 'is-claimed' : ''} ${isToday ? 'is-today' : ''}`}
                      disabled={!isToday || claiming}
                      onClick={() => isToday && executeClaim()}
                    >
                      <div className="dl-card-top">
                        <span className="dl-day-lbl">DAY {d.day}</span>
                        {isClaimed ? (
                          <span className="dl-status-pill is-done">CLAIMED ✓</span>
                        ) : isToday ? (
                          <span className="dl-status-pill is-ready">CLAIMABLE</span>
                        ) : null}
                      </div>
                      <div className="dl-card-rewards">
                        {d.rewards.map((r, ri) => (
                          <div key={ri} className="dl-rew-item">
                            {r.kind === 'selector' ? (
                              <div className="dl-sel-thumbs">
                                <img src={assets.card_bastet} alt="Bastet" />
                                <img src={assets.card_horus} alt="Horus" />
                              </div>
                            ) : (
                              <img src={rewardIcon(r.kind, assets)} alt={r.label} className="dl-rew-ico" />
                            )}
                            <div>
                              <strong>{r.kind === 'selector' ? '5★ Netjer' : `+${r.amount.toLocaleString()}`}</strong>
                              <small>{r.label}</small>
                            </div>
                          </div>
                        ))}
                      </div>
                    </button>
                  );
                })}
              </div>

              <div className="dl-footer">
                <span className="dl-hint">
                  {canClaimToday
                    ? `Day ${nextDayDef.day} (${nextDayDef.title}) is ready to claim!`
                    : 'Today’s blessing has been claimed. Return tomorrow (00:00 UTC) for the next reward.'}
                </span>
                {canClaimToday ? (
                  <button
                    type="button"
                    className="brass-btn gold"
                    disabled={claiming}
                    onClick={() => executeClaim()}
                  >
                    {claiming ? 'Claiming...' : `Claim Day ${nextDayDef.day}`}
                  </button>
                ) : (
                  <button type="button" className="brass-btn" onClick={handleClose}>
                    Close
                  </button>
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
