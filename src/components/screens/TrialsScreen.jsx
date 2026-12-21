'use client';

import { useEffect, useState } from 'react';
import { ELEMENTS, DEITY_MAP } from '../../data/gameData';
import { CONSTELLATION_FLOORS, TRIAL_FLOORS } from '../../data/balance';
import { CANOPIC_SET_MAP, CANOPIC_SLOT_MAP, STAT_META, fmtStatVal, canopicPieceArtKey } from '../../data/canopics';
import { STAMINA_CONFIG, CANOPIC_CRYPTS, CRYPT_MAP, CRYPT_TIERS, getCryptTier, getTreasuryYield } from '../../data/cryptData';
import { state, saveState, calcSquadSekhem, calcStageRecSekhem, toggleLockCanopic, salvageCanopic } from '../../core/state';
import { syncStamina, getStaminaNextTickSec, refillStaminaWithAmber, setCryptAttunement, selectCryptView, sweepCryptAsync, clearCryptPendingLoot } from '../../core/crypt';
import { useGame } from '../../context/GameContext';
import { sfx } from '../../audio/sound';
import { elementIcon, uiIcon, sekhemIcon, starIcon, lockIcon, salvageIcon } from '../../ui/icons';
import SvgIcon from '../resonators/SvgIcon';
import TempleModal from '../ui/TempleModal';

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
  const [refillOpen, setRefillOpen] = useState(false);
  const [notice, setNotice] = useState(null);

  useEffect(() => {
    syncStamina();
  }, []);

  const cryptState = state.crypts || {
    activeTab: 'trials',
    selectedCrypt: 'sun_king',
    selectedTier: 1,
    attune: { sun_king: 'horus', abyss: 'duat' },
    sweepUnlocked: { sun_king: 0, abyss: 0 },
    pendingLoot: null,
  };
  const isCrypts = cryptState.activeTab === 'crypts';
  const curStamina = typeof state.stamina === 'number' ? state.stamina : STAMINA_CONFIG.max;
  const nextTickMin = Math.ceil(getStaminaNextTickSec() / 60);

  const setMainTab = (tab) => {
    if (!state.crypts) state.crypts = { ...cryptState };
    state.crypts.activeTab = tab;
    saveState();
    refresh();
  };

  if (isCrypts) {
    const activeCrypt = CRYPT_MAP[cryptState.selectedCrypt] || CANOPIC_CRYPTS[0];
    const activeTier = getCryptTier(cryptState.selectedTier || 1);
    const attunedSet = cryptState.attune?.[activeCrypt.id] || activeCrypt.sets[0];
    const sweepMax = cryptState.sweepUnlocked?.[activeCrypt.id] || 0;
    const canSweep = sweepMax >= activeTier.tier;
    const sqSek = calcSquadSekhem();
    const sekRatio = activeTier.recSekhem > 0 ? sqSek / activeTier.recSekhem : 1.5;
    const sekStatus = sekRatio >= 1.0 ? { cls: 'ready', lbl: 'Ready' } : sekRatio >= 0.72 ? { cls: 'warn', lbl: 'Challenging' } : { cls: 'danger', lbl: 'Dangerous' };
    const pendingLoot = cryptState.pendingLoot;
    const lootRelics = pendingLoot
      ? (pendingLoot.relicUids || []).map((uid) => (state.canopics || []).find((c) => c.uid === uid)).filter(Boolean)
      : [];
    const unlockedLootCount = lootRelics.filter((r) => !r.locked).length;

    // Aggregate visual drop-rate bar segments from tier rolls
    const primaryWeights = activeTier.rolls[0]?.weights || { rare: 0, epic: 0, legendary: 1 };
    const rarePct = Math.round((primaryWeights.rare || 0) * 100);
    const epicPct = Math.round((primaryWeights.epic || 0) * 100);
    const legPct = Math.round((primaryWeights.legendary || 0) * 100);

    const handleEnterCrypt = () => {
      syncStamina();
      if (state.stamina < STAMINA_CONFIG.runCost) {
        setRefillOpen(true);
        return;
      }
      window.__raBridge?.startCryptBattle?.(activeCrypt.id, activeTier.tier);
    };

    const handleSweep = async (count) => {
      const res = await sweepCryptAsync(activeCrypt.id, activeTier.tier, count);
      if (!res.ok) {
        if ((state.stamina || 0) < STAMINA_CONFIG.runCost * count) setRefillOpen(true);
        else setNotice({ title: 'Quick-Sweep Locked', msg: res.msg });
        return;
      }
      sfx.victory?.();
      refresh();
    };

    const handleSalvageUnlocked = () => {
      const targets = lootRelics.filter((r) => !r.locked);
      let gold = 0;
      let dust = 0;
      let count = 0;
      targets.forEach((r) => {
        const val = salvageCanopic(r.uid);
        if (val) {
          gold += val.gold || 0;
          dust += val.dust || 0;
          count += 1;
        }
      });
      if (count > 0) {
        sfx.coin?.();
        window.__raBridge?.updateCurrencies?.();
        window.__raShowRewardModal?.({
          kicker: 'CANOPIC SALVAGE',
          title: `Salvaged ${count} Vessel${count > 1 ? 's' : ''}`,
          subtitle: 'Unlocked Canopic relics have been refined into Gold and Solar Essence.',
          items: [
            ...(gold ? [{ kind: 'gold', label: 'Solar Gold', amount: gold }] : []),
            ...(dust ? [{ kind: 'dust', label: 'Solar Essence', amount: dust }] : []),
          ],
        });
      }
      refresh();
    };

    return (
      <div className="crypt-chamber-screen">
        <div className="crypt-full-bg" style={{ backgroundImage: `url(${assets[activeCrypt.bannerKey]})` }} />
        <div className="crypt-full-vignette" />

        <div className="crypt-chamber-shell">
          {/* TOP BAR */}
          <div className="crypt-top-bar">
            <div className="trials-top-tabs">
              <button type="button" className="trials-mode-tab" onClick={() => setMainTab('trials')}>Star Trials</button>
              <button type="button" className="trials-mode-tab is-active" onClick={() => setMainTab('crypts')}>Canopic Crypts</button>
            </div>
            <div className="stamina-pill-bar">
              <img src={assets.ico_stamina} alt="Solar Stamina" className="stamina-ico" />
              <div className="stamina-nums">
                <strong>{curStamina} / {STAMINA_CONFIG.max}</strong>
                <small>{curStamina < STAMINA_CONFIG.max ? `+1 in ${nextTickMin}m` : 'Full'}</small>
              </div>
              <button type="button" className="stamina-plus-btn" onClick={() => setRefillOpen(true)} title="Refill Solar Stamina">+</button>
            </div>
          </div>

          {/* ZERO-SCROLL SPLIT-PANE CHAMBER */}
          <div className="crypt-split-layout">
            {/* LEFT RAIL: TOMB SWITCHER + TIERS I–V */}
            <aside className="crypt-left-rail">
              <div className="crypt-rail-label">Select Tomb</div>
              <div className="crypt-tomb-switcher">
                {CANOPIC_CRYPTS.map((c) => {
                  const selected = c.id === activeCrypt.id;
                  return (
                    <button
                      key={c.id}
                      type="button"
                      className={`crypt-tomb-btn ${selected ? 'is-selected' : ''}`}
                      style={{ '--crypt-col': c.accent }}
                      onClick={() => { selectCryptView(c.id); refresh(); }}
                    >
                      <img src={assets[c.bannerKey]} alt="" className="ctb-thumb" />
                      <div className="ctb-copy">
                        <strong>{c.name}</strong>
                        <small>{c.isResourceVault ? 'Gold • Dust • Amber' : c.sets.map((s) => CANOPIC_SET_MAP[s]?.short).join(' & ')}</small>
                      </div>
                    </button>
                  );
                })}
              </div>

              <div className="crypt-rail-label">Difficulty Tier</div>
              <div className="crypt-tier-rail">
                {CRYPT_TIERS.map((t) => {
                  const sel = t.tier === activeTier.tier;
                  const unlockedSweep = sweepMax >= t.tier;
                  return (
                    <button
                      key={t.tier}
                      type="button"
                      className={`crypt-tier-tablet ${sel ? 'is-selected' : ''}`}
                      onClick={() => { selectCryptView(activeCrypt.id, t.tier); refresh(); }}
                    >
                      <span className="ctt-roman">{t.roman}</span>
                      <div className="ctt-copy">
                        <strong>{t.name}</strong>
                        <small>
                          {activeCrypt.isResourceVault
                            ? `+${getTreasuryYield(t.tier).gold.toLocaleString()} Gold • +${getTreasuryYield(t.tier).dust.toLocaleString()} Dust`
                            : t.dropSummary}
                        </small>
                      </div>
                      {unlockedSweep && <span className="ctt-sweep">SWEEP</span>}
                    </button>
                  );
                })}
              </div>
            </aside>

            {/* RIGHT STAGE: OBSIDIAN BRIEFING STELE */}
            <section className="crypt-briefing-stele" style={{ '--crypt-col': activeCrypt.accent }}>
              <div className="cbs-head">
                <div>
                  <div className="header-kicker">{activeCrypt.subtitle.toUpperCase()} • TIER {activeTier.roman}</div>
                  <h2 className="display-title cbs-title">{activeCrypt.name}</h2>
                </div>
                <div className={`cbs-sekhem is-${sekStatus.cls}`}>
                  <span><SvgIcon html={sekhemIcon(11)} /> {sqSek.toLocaleString()} / {activeTier.recSekhem.toLocaleString()}</span>
                  <strong>{sekStatus.lbl}</strong>
                </div>
              </div>

              <div className="cbs-law-ribbon">
                <strong>{activeCrypt.lawName}:</strong> {activeCrypt.lawDesc}
              </div>

              {activeCrypt.isResourceVault ? (
                <div className="cbs-section cbs-drop-box">
                  <div className="cbs-sec-head">
                    <strong>Tier {activeTier.roman} Royal Vault Payout</strong>
                    <small>Guaranteed per clear</small>
                  </div>
                  <div className="grm-grid" style={{ marginTop: 10 }}>
                    <div className="grm-tile is-gold">
                      <img src={assets.ico_gold} alt="" />
                      <div>
                        <strong>+{getTreasuryYield(activeTier.tier).gold.toLocaleString()}</strong>
                        <span>Solar Gold</span>
                      </div>
                    </div>
                    <div className="grm-tile is-dust">
                      <img src={assets.ico_dust} alt="" />
                      <div>
                        <strong>+{getTreasuryYield(activeTier.tier).dust.toLocaleString()}</strong>
                        <span>Solar Essence</span>
                      </div>
                    </div>
                    <div className="grm-tile is-amber">
                      <span className="grm-gem">◆</span>
                      <div>
                        <strong>+{getTreasuryYield(activeTier.tier).amber}</strong>
                        <span>Solar Amber</span>
                      </div>
                    </div>
                  </div>
                </div>
              ) : (
                <>
                  {/* ATTUNEMENT SEAL (65% RATE-UP) */}
                  <div className="cbs-section">
                    <div className="cbs-sec-head">
                      <span className="cbs-attune-lbl">
                        <img src={assets.ico_attune_seal} alt="" />
                        Attunement Seal — 65% Set Rate-Up
                      </span>
                      <small>Click a vessel to attune</small>
                    </div>
                    <div className="crypt-attune-grid">
                      {activeCrypt.sets.map((sid) => {
                        const setObj = CANOPIC_SET_MAP[sid];
                        const isAttuned = attunedSet === sid;
                        return (
                          <button
                            key={sid}
                            type="button"
                            className={`crypt-set-card ${isAttuned ? 'is-attuned' : ''}`}
                            style={{ '--set-col': setObj?.color || '#f2c45a' }}
                            onClick={() => { setCryptAttunement(activeCrypt.id, sid); refresh(); }}
                          >
                            <img src={assets[setObj?.art]} alt={setObj?.name} className="crypt-set-jar" />
                            <div className="crypt-set-copy">
                              <div className="crypt-set-top">
                                <strong>{setObj?.name}</strong>
                                <span className={`crypt-rate-badge ${isAttuned ? 'is-up' : ''}`}>{isAttuned ? '65% ATTUNED' : '35%'}</span>
                              </div>
                              <small>2pc: {setObj?.bonus2}</small>
                              <small>4pc: {setObj?.bonus4}</small>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* VISUAL SEGMENTED DROP-RATE BAR */}
                  <div className="cbs-section cbs-drop-box">
                    <div className="cbs-sec-head">
                      <strong>Tier {activeTier.roman} Drop Yield — {activeTier.dropSummary}</strong>
                      <div className="cbs-bonus-pills">
                        <span><img src={assets.ico_gold} alt="" />+{activeTier.gold}</span>
                        <span><img src={assets.ico_dust} alt="" />+{activeTier.dust}</span>
                      </div>
                    </div>
                    <div className="drop-rate-bar">
                      {rarePct > 0 && <div className="drb-seg is-rare" style={{ width: `${rarePct}%` }} title={`Rare ${rarePct}%`} />}
                      {epicPct > 0 && <div className="drb-seg is-epic" style={{ width: `${epicPct}%` }} title={`Epic ${epicPct}%`} />}
                      {legPct > 0 && <div className="drb-seg is-leg" style={{ width: `${legPct}%` }} title={`Legendary ${legPct}%`} />}
                    </div>
                    <div className="drop-rate-legend">
                      {rarePct > 0 && <span className="drl-rare"><i /> Rare (3★) {rarePct}%</span>}
                      {epicPct > 0 && <span className="drl-epic"><i /> Epic (4★) {epicPct}%</span>}
                      {legPct > 0 && <span className="drl-leg"><i /> Legendary (5★) {legPct}%</span>}
                      <span className="drl-note">{activeTier.ratesLabel}</span>
                    </div>
                  </div>
                </>
              )}

              {/* PINNED LAUNCH & SWEEP FOOTER */}
              <div className="cbs-footer">
                <span className="crypt-action-hint">
                  {canSweep
                    ? `Tier ${activeTier.roman} Quick-Sweep unlocked.`
                    : `Clear Tier ${activeTier.roman} with 0 deaths to unlock Quick-Sweep.`}
                </span>
                <div className="crypt-action-btns">
                  <button type="button" className="brass-btn" disabled={!canSweep} onClick={() => handleSweep(1)}>
                    Sweep ×1 ({STAMINA_CONFIG.runCost})
                  </button>
                  <button type="button" className="brass-btn" disabled={!canSweep} onClick={() => handleSweep(3)}>
                    Sweep ×3 ({STAMINA_CONFIG.runCost * 3})
                  </button>
                  <button type="button" className="brass-btn gold" onClick={handleEnterCrypt}>
                    Enter Crypt ({STAMINA_CONFIG.runCost})
                  </button>
                </div>
              </div>
            </section>
          </div>
        </div>

        {/* SARCOPHAGUS LOOT REVEAL MODAL (IN-PLACE LOCK, SALVAGE UNLOCKED & SWEEP AGAIN) */}
        {pendingLoot && (
          <div className="lab-overlay" onClick={() => { clearCryptPendingLoot(); refresh(); }}>
            <div className="crypt-loot-modal" onClick={(e) => e.stopPropagation()}>
              <div className="lab-modal-banner" style={{ backgroundImage: `url(${assets.crypt_sarcophagus_reveal})` }}>
                <div className="lab-modal-banner-scrim" />
                <div className="lab-modal-banner-text is-row">
                  <div>
                    <div className="header-kicker">SARCOPHAGUS UNSEALED • {pendingLoot.runs > 1 ? `×${pendingLoot.runs} SWEEP` : 'CRYPT CLEARED'}</div>
                    <h2 className="display-title lab-draft-title">{pendingLoot.cryptName} {pendingLoot.tierRoman}</h2>
                  </div>
                  <div className="crypt-loot-currencies">
                    <span><img src={assets.ico_gold} alt="" />+{pendingLoot.gold}</span>
                    <span><img src={assets.ico_dust} alt="" />+{pendingLoot.dust}</span>
                  </div>
                </div>
              </div>

              <div className="crypt-loot-body">
                {pendingLoot.isResourceVault ? (
                  <div className="grm-grid" style={{ marginBottom: 14 }}>
                    <div className="grm-tile is-gold">
                      <img src={assets.ico_gold} alt="" />
                      <div>
                        <strong>+{pendingLoot.gold.toLocaleString()}</strong>
                        <span>Solar Gold</span>
                      </div>
                    </div>
                    <div className="grm-tile is-dust">
                      <img src={assets.ico_dust} alt="" />
                      <div>
                        <strong>+{pendingLoot.dust.toLocaleString()}</strong>
                        <span>Solar Essence</span>
                      </div>
                    </div>
                    {pendingLoot.amber > 0 && (
                      <div className="grm-tile is-amber">
                        <span className="grm-gem">◆</span>
                        <div>
                          <strong>+{pendingLoot.amber}</strong>
                          <span>Solar Amber</span>
                        </div>
                      </div>
                    )}
                  </div>
                ) : lootRelics.length === 0 ? (
                  <p className="modal-copy">All dropped relics have been salvaged into Gold &amp; Dust.</p>
                ) : (
                  <div className="crypt-loot-grid">
                    {lootRelics.map((rel) => {
                      const setObj = CANOPIC_SET_MAP[rel.setId];
                      const slotObj = CANOPIC_SLOT_MAP[rel.slot];
                      const art = assets[canopicPieceArtKey(rel.setId, rel.slot)] || assets[setObj?.art];
                      const stars = rel.rarity === 'legendary' ? 5 : rel.rarity === 'epic' ? 4 : 3;
                      return (
                        <div key={rel.uid} className={`crypt-relic-drop r-${rel.rarity}`}>
                          <div className="crd-top">
                            <img src={art} alt="" className="crd-img" />
                            <div className="crd-head">
                              <div className="crd-stars">
                                {Array.from({ length: stars }).map((_, i) => <SvgIcon key={i} html={starIcon(10, true)} />)}
                              </div>
                              <strong style={{ color: setObj?.color }}>{setObj?.name}</strong>
                              <small>{slotObj?.pieceType} • {slotObj?.name}</small>
                            </div>
                          </div>
                          <div className="crd-main">
                            <span>{STAT_META[rel.mainKey]?.label || rel.mainKey}</span>
                            <strong>{fmtStatVal(rel.mainKey, rel.mainBase)}</strong>
                          </div>
                          <div className="crd-subs">
                            {(rel.subs || []).map((s, si) => (
                              <span key={si}>{STAT_META[s.key]?.short || s.key} {fmtStatVal(s.key, s.val)}</span>
                            ))}
                          </div>
                          <div className="crd-actions">
                            <button
                              type="button"
                              className={`crd-btn ${rel.locked ? 'is-locked' : ''}`}
                              onClick={() => { toggleLockCanopic(rel.uid); refresh(); }}
                            >
                              <SvgIcon html={lockIcon(!!rel.locked, 12)} /> {rel.locked ? 'Locked' : 'Lock'}
                            </button>
                            <button
                              type="button"
                              className="crd-btn is-salvage"
                              disabled={!!rel.locked}
                              onClick={() => {
                                const val = salvageCanopic(rel.uid);
                                if (val) {
                                  sfx.coin?.();
                                  window.__raBridge?.updateCurrencies?.();
                                  window.__raShowRewardModal?.({
                                    kicker: 'CANOPIC SALVAGE',
                                    title: 'Vessel Salvaged',
                                    subtitle: 'The Canopic relic has been refined into Gold and Solar Essence.',
                                    items: [
                                      ...(val.gold ? [{ kind: 'gold', label: 'Solar Gold', amount: val.gold }] : []),
                                      ...(val.dust ? [{ kind: 'dust', label: 'Solar Essence', amount: val.dust }] : []),
                                    ],
                                  });
                                }
                                refresh();
                              }}
                            >
                              <SvgIcon html={salvageIcon(12)} /> Salvage
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}

                <div className="crypt-loot-footer">
                  {!pendingLoot.isResourceVault ? (
                    <button
                      type="button"
                      className="brass-btn danger-btn"
                      disabled={unlockedLootCount === 0}
                      onClick={handleSalvageUnlocked}
                    >
                      Salvage Unlocked ({unlockedLootCount})
                    </button>
                  ) : <span />}
                  <div className="crypt-loot-footer-right">
                    {canSweep && (
                      <button type="button" className="brass-btn" onClick={() => handleSweep(1)}>
                        Sweep Again ({STAMINA_CONFIG.runCost})
                      </button>
                    )}
                    <button type="button" className="brass-btn gold" onClick={() => { clearCryptPendingLoot(); refresh(); }}>
                      Confirm &amp; Collect
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* SOLAR STAMINA REFILL MODAL */}
        <TempleModal
          open={refillOpen}
          onClose={() => setRefillOpen(false)}
          kicker="SOLAR STAMINA"
          title="Restore Solar Stamina"
          size="sm"
          footer={
            <>
              <button type="button" className="brass-btn" onClick={() => setRefillOpen(false)}>Cancel</button>
              <button
                type="button"
                className="brass-btn gold"
                onClick={() => {
                  const res = refillStaminaWithAmber();
                  setRefillOpen(false);
                  if (!res.ok) setNotice({ title: 'Insufficient Solar Amber', msg: res.msg });
                  else refresh();
                }}
              >
                Refill +{STAMINA_CONFIG.refillAmount} ({STAMINA_CONFIG.refillAmberCost} Amber)
              </button>
            </>
          }
        >
          <p className="modal-copy">
            Current Solar Stamina: <strong>{curStamina} / {STAMINA_CONFIG.max}</strong>.
            Exchange <strong>{STAMINA_CONFIG.refillAmberCost} Solar Amber</strong> for <strong>+{STAMINA_CONFIG.refillAmount} Solar Stamina</strong>?
          </p>
        </TempleModal>

        <TempleModal
          open={!!notice}
          onClose={() => setNotice(null)}
          kicker="CANOPIC CRYPTS"
          title={notice?.title || 'Notice'}
          size="sm"
          footer={<button type="button" className="brass-btn gold" onClick={() => setNotice(null)}>Confirm</button>}
        >
          <p className="modal-copy">{notice?.msg}</p>
        </TempleModal>
      </div>
    );
  }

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
          <div className="trials-top-tabs" style={{ marginBottom: 8 }}>
            <button type="button" className="trials-mode-tab is-active" onClick={() => setMainTab('trials')}>Star Trials</button>
            <button type="button" className="trials-mode-tab" onClick={() => setMainTab('crypts')}>Canopic Crypts</button>
          </div>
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
