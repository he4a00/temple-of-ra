'use client';

import { useEffect, useState } from 'react';
import { BANNERS, DEITIES, DEITY_MAP, ELEMENTS, WEAPONS, SCROLLS, RARITY } from '../../data/gameData';
import { GACHA_BALANCE } from '../../data/balance';
import { state, saveState } from '../../core/state';
import { getBanner, canPull, canClaimBeginnerSelector, getAmberNeededForPull, AMBER_PER_ANKH } from '../../gacha/gacha';
import { getNetjerRevealFx } from '../../gacha/reveals';
import { useGame } from '../../context/GameContext';
import { sfx } from '../../audio/sound';
import { elementIcon, rarityStarsHtml } from '../../ui/icons';
import SvgIcon from '../resonators/SvgIcon';
import TempleModal from '../ui/TempleModal';

const rarityColor = (r) => (r === 'mythic' ? '#ff8a5b' : r === 'legendary' ? '#f6d57a' : r === 'epic' ? '#c084fc' : r === 'rare' ? '#5eead4' : '#b7a387');

function getHistoryAvatar(h, assets) {
  if (!h?.name) return null;
  const d = DEITIES.find((x) => x.name === h.name || x.id === h.id);
  if (d) return assets['avatar_' + d.id] || assets['card_' + d.id];
  const w = WEAPONS.find((x) => x.name === h.name || x.id === h.id);
  if (w) return assets[w.art];
  const s = SCROLLS.find((x) => x.name === h.name || x.id === h.id);
  if (s) return assets[s.art];
  return null;
}

export default function SummonScreen() {
  const { assets, refresh } = useGame();
  const [relicIdx, setRelicIdx] = useState(0);
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [detailsTab, setDetailsTab] = useState('featured');
  const [loreOpen, setLoreOpen] = useState(false);
  const [confirmPullCount, setConfirmPullCount] = useState(null);

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key !== 'x' && e.key !== 'X') return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const tag = document.activeElement?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;
      const el = document.getElementById('screen-summon');
      if (!el || !el.classList.contains('active')) return;
      e.preventDefault();
      sfx.cardSelect();
      window.__raBridge?.openScreen?.('exchange');
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const b = getBanner(state.selectedBanner);
  const featuredDeity = b.id === 'featured' ? (DEITY_MAP[state.featuredTarget] || DEITY_MAP.ra) : DEITY_MAP.anubis;
  const featSplash = assets['splash_' + state.featuredTarget] || assets.splash_ra;
  const splashMap = {
    featured: featSplash,
    featured_weapons: assets.splash_wpn_isis_wings || assets.splash_wpn_scepter,
    permanent: assets.splash_anubis,
    weapons: assets.splash_weapons,
    scrolls: assets.splash_scrolls,
  };
  const isRelic = b.id === 'weapons' || b.id === 'scrolls' || b.id === 'featured_weapons';
  const relicList = b.id === 'featured_weapons'
    ? WEAPONS.filter((w) => w.featuredOnly)
    : b.id === 'weapons'
      ? WEAPONS.filter((w) => !w.featuredOnly)
      : b.id === 'scrolls'
        ? SCROLLS
        : [];
  const basePoolDeities = b.excludeMythic ? DEITIES.filter((d) => d.rarity !== 'mythic') : DEITIES;
  const poolDeities = [...basePoolDeities].sort((a, bItem) => {
    const aFeat = b.id === 'featured' && a.id === state.featuredTarget ? 1 : 0;
    const bFeat = b.id === 'featured' && bItem.id === state.featuredTarget ? 1 : 0;
    if (aFeat !== bFeat) return bFeat - aFeat;
    return (RARITY[bItem.rarity]?.order || 0) - (RARITY[a.rarity]?.order || 0);
  });
  const activeRelic = isRelic && relicList.length ? relicList[relicIdx % relicList.length] : null;
  const bgUrl = activeRelic && assets['splash_' + activeRelic.id]
    ? assets['splash_' + activeRelic.id]
    : (splashMap[b.id] || featSplash);

  const pityRec = (state.pity && state.pity[b.id]) || { epic: 0, hard: 0, guaranteed: false };
  const hardMax = GACHA_BALANCE.hardPity || 80;
  const hardPct = Math.min(100, Math.round(((pityRec.hard || 0) / hardMax) * 100));
  const showBeginner = canClaimBeginnerSelector();

  const requestPull = (n) => {
    if (!canPull(b, n)) return;
    if ((state.ankh || 0) >= n) {
      window.__raBridge?.runSummon(n);
    } else {
      setConfirmPullCount(n);
    }
  };

  const confirmAmberPull = () => {
    if (!confirmPullCount) return;
    const n = confirmPullCount;
    setConfirmPullCount(null);
    window.__raBridge?.runSummon(n, { autoConvertAmber: true });
    refresh();
  };

  const pendingShortfall = confirmPullCount ? getAmberNeededForPull(confirmPullCount) : { shortAnkh: 0, amberCost: 0 };
  const rateRows = isRelic
    ? [
        { key: 'mythic', label: 'Mythic Relic', rate: '0.6%' },
        { key: 'legendary', label: 'Legendary Relic', rate: '0.9%' },
        { key: 'epic', label: 'Epic Relic', rate: '12.5%' },
        { key: 'rare', label: 'Rare Relic', rate: '86.0%' },
      ]
    : [
        { key: 'mythic', label: b.id === 'featured' ? 'Mythic (Rate-Up)' : 'Mythic Netjer', rate: '0.6%' },
        { key: 'legendary', label: b.id === 'featured' ? 'Legendary (50/50)' : 'Legendary Netjer', rate: '0.9%' },
        { key: 'epic', label: 'Epic Netjer', rate: '12.5%' },
        { key: 'rare', label: 'Rare Netjer', rate: '34.0%' },
        { key: 'common', label: 'Common Netjer', rate: '52.0%' },
      ];

  const featuredFx = featuredDeity ? getNetjerRevealFx(featuredDeity.id, featuredDeity.rarity) : null;

  return (
    <div className="summon-full">
      <div
        className={`summon-splash-bg ${isRelic ? 'relic-mode' : ''}`}
        id="summonSplashBg"
        style={{ backgroundImage: `url(${bgUrl})` }}
      />
      <div className="summon-splash-veil" />

      <div className="summon-overlay-ui">
        <div className="summon-top-row">
          <aside className="banner-rail-float" id="bannerRail">
            {BANNERS.map((bn) => (
              <button
                key={bn.id}
                type="button"
                className={`banner-pill ${bn.id === b.id ? 'active' : ''}`}
                style={{ backgroundImage: `url(${splashMap[bn.id] || featSplash})` }}
                onClick={() => { state.selectedBanner = bn.id; setRelicIdx(0); saveState(); sfx.cardSelect(); refresh(); }}
              >
                <div className="bp-inner">
                  <span className="bp-tag">{bn.tag || 'BANNER'}</span>
                  <strong>{bn.id === 'featured' ? `Solar Sanctum: ${state.featuredTarget[0].toUpperCase() + state.featuredTarget.slice(1)}` : bn.name}</strong>
                </div>
              </button>
            ))}
          </aside>

          <div className="summon-top-right">
            <button
              type="button"
              className="lore-fab-btn is-exchange"
              onClick={() => { sfx.cardSelect(); window.__raBridge?.openScreen?.('exchange'); }}
              title="Open Sacred Exchange (Hotkey: X)"
            >
              <span>Exchange →</span>
              <kbd className="hotkey-kbd">X</kbd>
            </button>
            {!isRelic && featuredDeity && (
              <button type="button" className="lore-fab-btn" onClick={() => { sfx.cardSelect(); setLoreOpen(true); }} title={`View ${featuredDeity.name} Lore`}>
                <span className="lore-fab-ico">𓁹</span>
                <span>{featuredDeity.name.split(',')[0]} Lore</span>
              </button>
            )}
            {showBeginner && (
              <button type="button" className="selector-banner-btn" id="btnBeginnerSelector" onClick={() => window.__raBridge?.openBeginnerSelector()}>
                <span className="header-kicker" style={{ color: '#1b1207' }}>10-PULL BONUS</span>
                <strong>Claim Free Netjer</strong>
              </button>
            )}
          </div>
        </div>

        <div className="summon-bottom-area">
          <div className="banner-editorial-float">
            <div className="banner-kicker-row">
              <span className="kicker-badge" id="bnrKicker">{b.tag || 'FEATURED'}</span>
              {b.id === 'featured' && (
                <div className="featured-picker" id="featuredPicker" style={{ display: 'flex' }}>
                  {['ra', 'isis'].map((ft) => (
                    <button
                      key={ft}
                      type="button"
                      className={`fp-chip ${state.featuredTarget === ft ? 'active' : ''}`}
                      onClick={() => { state.featuredTarget = ft; saveState(); sfx.cardSelect(); refresh(); }}
                    >
                      {ft[0].toUpperCase() + ft.slice(1)}
                    </button>
                  ))}
                </div>
              )}
            </div>
            <h2 className="banner-headline" id="bnrTitle">
              {b.id === 'featured' ? `Solar Sanctum: ${state.featuredTarget[0].toUpperCase() + state.featuredTarget.slice(1)}` : b.name}
            </h2>
            {!isRelic && featuredDeity?.quotes?.[0] && (
              <div className="banner-char-quote">
                {featuredFx && <span className="banner-hiero">{featuredFx.hieroglyphs}</span>}
                <span>&ldquo;{featuredDeity.quotes[0]}&rdquo;</span>
              </div>
            )}
            <p className="banner-copy" id="bnrDesc">{b.desc}</p>

            {isRelic && activeRelic && (
              <div className="relic-switcher" id="relicSwitcher" style={{ display: 'flex' }}>
                <div className="relic-tabs" id="relicTabs">
                  {relicList.map((rl, idx) => (
                    <button
                      key={rl.id}
                      type="button"
                      className={`relic-tab ${idx === (relicIdx % relicList.length) ? 'active' : ''}`}
                      onClick={() => { setRelicIdx(idx); sfx.cardSelect(); }}
                    >
                      <img src={assets[rl.art]} alt={rl.name} />
                    </button>
                  ))}
                </div>
                <div className={`relic-focus-card r-${activeRelic.rarity}`} id="relicFocus">
                  <div className="rfc-thumb">
                    <img src={assets[activeRelic.art]} alt={activeRelic.name} />
                  </div>
                  <div className="rfc-body">
                    <div className="rfc-head">
                      <span className="rfc-pill" style={{ color: rarityColor(activeRelic.rarity), borderColor: rarityColor(activeRelic.rarity) }}>
                        {RARITY[activeRelic.rarity]?.label || ''}
                      </span>
                      <strong>{activeRelic.name}</strong>
                    </div>
                    <p>{activeRelic.desc}</p>
                  </div>
                </div>
              </div>
            )}
          </div>

          <div className="summon-bottom-bar">
            <div className="pity-plaque">
              <div className="pity-stats">
                <span>Epic+ <b id="bnrEpicPity">{pityRec.epic || 0}/10</b></span>
                <span className="sep">|</span>
                <span>Top-Tier <b id="bnrHardPity">{pityRec.hard || 0}/{hardMax}</b></span>
                {b.id === 'featured' && (
                  <>
                    <span className="sep">|</span>
                    <span>Guarantee <b id="bnrGuarVal">{pityRec.guaranteed ? '100%' : '50/50'}</b></span>
                  </>
                )}
                <button
                  type="button"
                  className="nav-chip mini"
                  id="btnBannerDetails"
                  onClick={() => { setDetailsTab('featured'); setDetailsOpen(true); sfx.cardSelect(); }}
                >
                  Banner Details
                </button>
              </div>
              <div className="pity-track" title={`Hard Pity Progress (${hardMax})`}>
                <i id="bnrPityFill" style={{ width: `${hardPct}%` }} />
              </div>
            </div>

            <div className="summon-actions">
              <button type="button" className="brass-btn big" id="btnPull1" disabled={!canPull(b, 1)} onClick={() => requestPull(1)}>
                <span>Invoke ×1</span>
                <small className="cost-inline">
                  {(state.ankh || 0) >= 1 ? (
                    <><img src={assets.ico_ankh} className="cur-img sm" alt="" /> 1 Ankh</>
                  ) : (
                    <><img src={assets.ico_amber} className="cur-img sm" alt="" /> {AMBER_PER_ANKH} Amber</>
                  )}
                </small>
              </button>
              <button type="button" className="brass-btn gold big" id="btnPull10" disabled={!canPull(b, 10)} onClick={() => requestPull(10)}>
                <span>Invoke ×10</span>
                <small className="cost-inline">
                  {(state.ankh || 0) >= 10 ? (
                    <><img src={assets.ico_ankh} className="cur-img sm" alt="" /> 10 Ankh</>
                  ) : (
                    <><img src={assets.ico_amber} className="cur-img sm" alt="" /> {getAmberNeededForPull(10).amberCost.toLocaleString()} Amber</>
                  )}
                </small>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* UNIFIED BANNER DETAILS MODAL (Featured + Rates + History) */}
      <TempleModal
        open={detailsOpen}
        onClose={() => setDetailsOpen(false)}
        kicker="INVOCATION ARCHIVE"
        title={b.name}
        size="lg"
      >
        <div className="bd-tabs">
          <button type="button" className={`mode-btn ${detailsTab === 'featured' ? 'active' : ''}`} onClick={() => setDetailsTab('featured')}>Featured Pool</button>
          <button type="button" className={`mode-btn ${detailsTab === 'rates' ? 'active' : ''}`} onClick={() => setDetailsTab('rates')}>Drop Rates &amp; Pity</button>
          <button type="button" className={`mode-btn ${detailsTab === 'history' ? 'active' : ''}`} onClick={() => setDetailsTab('history')}>Pull History ({state.pullHistory.length})</button>
        </div>

        {detailsTab === 'featured' && (
          <div className="bd-featured-grid">
            {(isRelic ? relicList : poolDeities).map((it) => {
              const isDeity = !isRelic;
              const imgSrc = isDeity ? assets['card_' + it.id] : assets[it.art];
              const isTarget = !isRelic && b.id === 'featured' && it.id === state.featuredTarget;
              return (
                <div key={it.id} className={`bd-unit-card r-${it.rarity} ${isTarget ? 'is-rateup' : ''}`}>
                  {isTarget && <span className="bd-rateup-tag">RATE UP</span>}
                  <img src={imgSrc} alt={it.name} />
                  <div className="bd-unit-meta">
                    <span className="bd-unit-rar" style={{ color: rarityColor(it.rarity) }}>{RARITY[it.rarity]?.label}</span>
                    <strong>{it.name}</strong>
                    {isDeity ? (
                      <small style={{ color: ELEMENTS[it.element]?.color }}>
                        <SvgIcon html={elementIcon(it.element, 11)} /> {ELEMENTS[it.element]?.label} • {it.role}
                      </small>
                    ) : (
                      <small>{it.desc}</small>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {detailsTab === 'rates' && (
          <div className="bd-rates-wrap">
            <div className="bd-rate-list">
              {rateRows.map((row) => (
                <div key={row.key} className="bd-rate-row">
                  <span style={{ color: rarityColor(row.key), fontWeight: 700 }}>{row.label}</span>
                  <strong>{row.rate}</strong>
                </div>
              ))}
            </div>
            <div className="bd-pity-info">
              <div><strong>Base Top-Tier Rate:</strong> {GACHA_BALANCE.baseTopRate}% combined Mythic &amp; Legendary chance.</div>
              <div><strong>Soft Pity:</strong> Starts at pull {GACHA_BALANCE.softPityStart} (+{GACHA_BALANCE.softPityStep}% Top-Tier probability per pull).</div>
              <div><strong>Hard Pity:</strong> Guaranteed Legendary or Mythic at pull {hardMax}.</div>
              <div><strong>Epic+ Guarantee:</strong> Guaranteed Epic or higher every {GACHA_BALANCE.epicPity} pulls.</div>
              <div><strong>50/50 Rule:</strong> Featured banner guarantees your selected Netjer on the next Top-Tier pull if you lose the 50/50.</div>
            </div>
          </div>
        )}

        {detailsTab === 'history' && (
          <div className="bd-history-list">
            {state.pullHistory.length ? state.pullHistory.map((h, i) => {
              const av = getHistoryAvatar(h, assets);
              return (
                <div key={i} className="bd-hist-row">
                  <div className="bd-hist-left">
                    {av && <img src={av} alt="" className={`bd-hist-av r-${h.rarity}`} />}
                    <span style={{ fontWeight: 700, color: rarityColor(h.rarity) }}>[{RARITY[h.rarity]?.label}] {h.name}</span>
                  </div>
                  <span style={{ color: 'var(--ivory-dim)' }}>{h.banner} • {h.time}</span>
                </div>
              );
            }) : <p style={{ fontSize: 13, color: 'var(--ivory-dim)', padding: 12 }}>No Invocations recorded yet.</p>}
          </div>
        )}
      </TempleModal>

      {/* FEATURED NETJER LORE MODAL */}
      <TempleModal
        open={loreOpen && !!featuredDeity}
        onClose={() => setLoreOpen(false)}
        kicker={featuredDeity ? `${RARITY[featuredDeity.rarity]?.label} NETJER • ${featuredDeity.role.toUpperCase()}` : ''}
        title={featuredDeity?.name || ''}
        size="md"
      >
        {featuredDeity && (
          <div className="lore-modal-wrap">
            <div className="lore-modal-hero" style={{ backgroundImage: `url(${assets['splash_' + featuredDeity.id] || assets['card_' + featuredDeity.id]})` }}>
              <div className="lore-modal-scrim" />
              <div className="lore-modal-stars"><SvgIcon html={rarityStarsHtml(featuredDeity.rarity, 14)} /></div>
            </div>
            {featuredFx && <div className="lore-hiero-band">{featuredFx.hieroglyphs}</div>}
            <p className="lore-modal-title-line">{featuredDeity.title}</p>
            <div className="lore-quotes">
              {(featuredDeity.quotes || []).map((q, i) => (
                <blockquote key={i}>&ldquo;{q}&rdquo;</blockquote>
              ))}
            </div>
          </div>
        )}
      </TempleModal>

      {/* SOLAR AMBER -> ROYAL ANKH CONVERSION CONFIRMATION MODAL */}
      <TempleModal
        open={!!confirmPullCount}
        onClose={() => setConfirmPullCount(null)}
        kicker="CURRENCY CONVERSION"
        title="Convert Solar Amber to Ankhs?"
        size="sm"
        footer={
          <>
            <button type="button" className="brass-btn" onClick={() => setConfirmPullCount(null)}>Cancel</button>
            <button type="button" className="brass-btn gold" onClick={confirmAmberPull}>Convert &amp; Invoke ×{confirmPullCount}</button>
          </>
        }
      >
        <p className="modal-copy">
          You need <strong>{pendingShortfall.shortAnkh}</strong> more Royal Ankh Seal{pendingShortfall.shortAnkh > 1 ? 's' : ''} to perform this Invocation.
        </p>
        <div className="amber-convert-box">
          <div><img src={assets.ico_amber} className="cur-img sm" alt="" /> <strong>{pendingShortfall.amberCost.toLocaleString()}</strong> Solar Amber</div>
          <span className="amber-arrow">→</span>
          <div><img src={assets.ico_ankh} className="cur-img sm" alt="" /> <strong>{pendingShortfall.shortAnkh}</strong> Royal Ankh Seal{pendingShortfall.shortAnkh > 1 ? 's' : ''}</div>
        </div>
        <p style={{ fontSize: 11.5, color: 'var(--ivory-dim)', marginTop: 10 }}>
          Regular Solar Gold is never used for Invocations and stays safe for upgrades.
        </p>
      </TempleModal>
    </div>
  );
}
