'use client';

import { useEffect, useState } from 'react';
import { useGame } from '../../context/GameContext';
import { DEITY_MAP } from '../../data/gameData';
import { ASSETS } from '../../data/assets';
import {
  CANOPIC_SET_MAP,
  CANOPIC_SLOT_MAP,
  STAT_META,
  fmtStatVal,
  canopicPieceArtKey,
} from '../../data/canopics';
import {
  LABYRINTH_DIFFICULTIES,
  PATRON_PATHS,
  PATRON_PATH_LIST,
  BLESSING_MAP,
  CURIO_MAP,
  LABYRINTH_EVENTS,
  LABYRINTH_NODE_META,
  OSIRIS_SKILL_NODES,
  OSIRIS_NODE_MAP,
  LABYRINTH_WEEKLY_MILESTONES,
} from '../../data/labyrinthData';
import {
  getDifficultySpec,
  getReachableNodeIds,
  computeLabyrinthMods,
  computeOsirisPerks,
  unlockOsirisNode,
  claimWeeklyMilestone,
  claimAllWeeklyMilestones,
  startLabyrinthRun,
  selectLabyrinthNode,
  pickLabyrinthBlessing,
  rerollLabyrinthDraft,
  resolveLabyrinthEvent,
  buyMerchantItem,
  upgradeLabyrinthBlessing,
  healLabyrinthSquad,
  closeMerchantNode,
  closeLabyrinthSummary,
  abandonLabyrinthRun,
} from '../../core/labyrinth';
import { starIcon, checkIcon, sekhemIcon } from '../../ui/icons';
import TempleModal from '../ui/TempleModal';
import SvgIcon from '../resonators/SvgIcon';

const RARITY_STARS = (r) => (r === 3 ? 3 : r === 2 ? 2 : 1);
const RARITY_LABEL = (r) => (r === 3 ? 'MYTHIC' : r === 2 ? 'RARE' : 'COMMON');
const blessingArt = (b) => ASSETS[`bless_${b.path}_${b.rarity}`] || ASSETS.lab_path_ra;
const curioArt = (cid) => ASSETS[`curio_${cid}`] || ASSETS.ico_obol;
const pathArt = (pid) => ASSETS[`lab_path_${pid}`] || ASSETS.lab_path_ra;
const nodeArt = (type) => ASSETS[`lab_node_${type}`] || ASSETS.lab_node_combat;

function formatRelicCard(relic) {
  if (!relic) return null;
  const setObj = CANOPIC_SET_MAP[relic.setId];
  const slotObj = CANOPIC_SLOT_MAP[relic.slot];
  const artKey = canopicPieceArtKey(relic.setId, relic.slot);
  const starCount = relic.rarity === 'legendary' ? 5 : relic.rarity === 'epic' ? 4 : 3;
  return {
    art: ASSETS[artKey] || ASSETS.canopic_giza_imsety,
    rarity: relic.rarity || 'rare',
    starCount,
    title: setObj && slotObj ? `${setObj.name} — ${slotObj.pieceType}` : 'Sacred Canopic Relic',
    sub: slotObj ? `${slotObj.name} • ${slotObj.title}` : 'Canopic Vessel',
    mainText: `${STAT_META[relic.mainKey]?.label || relic.mainKey} ${fmtStatVal(relic.mainKey, relic.mainBase)}`,
    setColor: setObj?.color || '#f2c45a',
  };
}

export default function LabyrinthScreen() {
  const { state } = useGame();
  const lab = state.labyrinth || { activeRun: null, essence: 0, unlockedDiff: 1, runsCleared: 0, bestScore: 0, skillTree: [], weekly: { weekKey: '', points: 0, claimed: [] } };
  const activeRun = lab.activeRun;
  const unlockedStars = new Set(lab.skillTree || []);
  const weekly = lab.weekly || { weekKey: '', points: 0, claimed: [] };
  const claimableWeeklyCount = LABYRINTH_WEEKLY_MILESTONES.filter(
    (m) => (weekly.points || 0) >= m.pts && !(weekly.claimed || []).includes(m.id)
  ).length;
  const osirisPerks = computeOsirisPerks();

  const [subTab, setSubTab] = useState('expedition'); // 'expedition' | 'osiris' | 'weekly'
  const [pathPickerOpen, setPathPickerOpen] = useState(false);
  const [lbEntries, setLbEntries] = useState([]);
  const [lbLoading, setLbLoading] = useState(false);

  useEffect(() => {
    if (subTab !== 'weekly') return;
    let cancelled = false;
    setLbLoading(true);
    fetch(`/api/leaderboard${weekly.weekKey ? `?week=${encodeURIComponent(weekly.weekKey)}` : ''}`)
      .then((r) => (r.ok ? r.json() : { entries: [] }))
      .then((d) => { if (!cancelled) setLbEntries(Array.isArray(d.entries) ? d.entries : []); })
      .catch(() => { if (!cancelled) setLbEntries([]); })
      .finally(() => { if (!cancelled) setLbLoading(false); });
    return () => { cancelled = true; };
  }, [subTab, weekly.weekKey]);
  const [selectedStarId, setSelectedStarId] = useState('osiris_root');
  const [selectedDiff, setSelectedDiff] = useState(1);
  const [selectedPath, setSelectedPath] = useState('ra');
  const [loadoutOpen, setLoadoutOpen] = useState(false);
  const [abandonOpen, setAbandonOpen] = useState(false);
  const [upgradeOpen, setUpgradeOpen] = useState(false);
  const [acquisition, setAcquisition] = useState(null);

  const showOutcome = (res, fallbackTitle = 'Notice') => {
    if (!res) return;
    if (!res.ok) {
      setAcquisition({ kind: 'notice', title: fallbackTitle, subtitle: res.msg || 'Action unavailable.', isError: true });
      return;
    }
    if (res.outcome) {
      setAcquisition(res.outcome);
    }
  };

  const acquisitionModalEl = acquisition ? (
    <div className="lab-overlay lab-acq-overlay" onClick={() => setAcquisition(null)}>
      <div className={`lab-acq-card is-${acquisition.kind} ${acquisition.isError ? 'is-error' : ''}`} onClick={(e) => e.stopPropagation()}>
        <div className="lab-acq-kicker">
          {acquisition.isError ? 'NOTICE' : acquisition.kind === 'curio' ? 'CURIO REVEALED' : acquisition.kind === 'blessing' ? 'DIVINE BLESSING' : acquisition.kind === 'upgrade' ? 'ENHANCEMENT COMPLETE' : acquisition.kind === 'star' ? 'CONSTELLATION ILLUMINATED' : acquisition.kind === 'weekly' ? 'MILESTONE CLAIMED' : 'EXPEDITION UPDATE'}
        </div>

        {/* CURIO ACQUIRED */}
        {acquisition.kind === 'curio' && CURIO_MAP[acquisition.curioId] && (() => {
          const c = CURIO_MAP[acquisition.curioId];
          return (
            <>
              <div className={`lab-acq-art-frame is-curio r-${c.rarity}`}>
                <img src={curioArt(c.id)} alt={c.name} />
              </div>
              <span className={`lab-acq-rarity r-${c.rarity}`}>{(c.rarity || 'rare').toUpperCase()} CURIO</span>
              <h2 className="display-title lab-acq-title">{c.name}</h2>
              <p className="lab-acq-desc">{c.desc}</p>
              {c.drawback && <div className="lab-acq-drawback">Drawback: {c.drawback}</div>}
              {acquisition.subtitle && <div className="lab-acq-sub">{acquisition.subtitle}</div>}
            </>
          );
        })()}

        {/* BLESSING ACQUIRED OR UPGRADED */}
        {(acquisition.kind === 'blessing' || acquisition.kind === 'upgrade') && BLESSING_MAP[acquisition.blessingId] && (() => {
          const b = BLESSING_MAP[acquisition.blessingId];
          const p = PATRON_PATHS[b.path];
          const isUpg = acquisition.kind === 'upgrade';
          return (
            <>
              <div className="lab-acq-art-frame is-blessing" style={{ '--path-col': p?.color || '#f2c45a', '--path-glow': p?.glow }}>
                <img src={blessingArt(b)} alt={b.name} />
              </div>
              <span className="lab-acq-path" style={{ color: p?.color || '#f2c45a' }}>
                <img src={pathArt(b.path)} alt="" />
                {p?.name || 'Patron Path'} • {RARITY_LABEL(b.rarity)}
              </span>
              <h2 className="display-title lab-acq-title">
                {b.name}{isUpg ? <span className="lab-acq-plus">+1</span> : null}
              </h2>
              <p className="lab-acq-desc">
                {isUpg ? (
                  <>
                    <span className="lab-acq-old">{b.desc}</span>
                    <span className="lab-acq-arrow">→</span>
                    <strong>{b.upgradedDesc}</strong>
                  </>
                ) : b.desc}
              </p>
              {acquisition.subtitle && <div className="lab-acq-sub">{acquisition.subtitle}</div>}
            </>
          );
        })()}

        {/* HEAL / REVIVE / OBOLS / STAR / NOTICE */}
        {(acquisition.kind === 'heal' || acquisition.kind === 'revive' || acquisition.kind === 'obols' || acquisition.kind === 'star' || acquisition.kind === 'notice') && (
          <>
            <div className="lab-acq-icon-ring">
              <img
                src={
                  acquisition.kind === 'heal' ? ASSETS.lab_node_oasis
                  : acquisition.kind === 'revive' ? ASSETS.curio_ankh_false_dawn
                  : acquisition.kind === 'obols' ? ASSETS.ico_obol
                  : acquisition.kind === 'star' ? ASSETS.ico_essence
                  : ASSETS.lab_path_ra
                }
                alt=""
              />
            </div>
            <h2 className="display-title lab-acq-title">{acquisition.title}</h2>
            <p className="lab-acq-desc">{acquisition.subtitle}</p>
          </>
        )}

        {/* WEEKLY REWARDS CLAIMED */}
        {acquisition.kind === 'weekly' && (
          <>
            <h2 className="display-title lab-acq-title">{acquisition.title}</h2>
            <div className="lab-acq-reward-row">
              {acquisition.rewards?.gold > 0 && <span><img src={ASSETS.ico_gold} alt="" />+{acquisition.rewards.gold} Gold</span>}
              {acquisition.rewards?.dust > 0 && <span><img src={ASSETS.ico_dust} alt="" />+{acquisition.rewards.dust} Dust</span>}
              {acquisition.rewards?.amber > 0 && <span><img src={ASSETS.ico_scarab} alt="" />+{acquisition.rewards.amber} Amber</span>}
              {acquisition.rewards?.ankh > 0 && <span><img src={ASSETS.ico_ankh} alt="" />+{acquisition.rewards.ankh} Ankh</span>}
              {acquisition.rewards?.essence > 0 && <span><img src={ASSETS.ico_essence} alt="" />+{acquisition.rewards.essence} Essence</span>}
            </div>
            {acquisition.relics?.map((rel, idx) => {
              const info = formatRelicCard(rel);
              if (!info) return null;
              return (
                <div key={idx} className={`lab-relic-card r-${info.rarity}`}>
                  <img src={info.art} alt={info.title} className="lab-relic-img" />
                  <div className="lab-relic-copy">
                    <div className="lab-relic-stars">
                      {Array.from({ length: info.starCount }).map((_, i) => (
                        <SvgIcon key={i} html={starIcon(10, true)} />
                      ))}
                    </div>
                    <div className="lab-relic-title" style={{ color: info.setColor }}>{info.title}</div>
                    <div className="lab-relic-sub">{info.sub} • <strong>{info.mainText}</strong></div>
                  </div>
                </div>
              );
            })}
          </>
        )}

        <button type="button" className="brass-btn gold lab-acq-btn" onClick={() => setAcquisition(null)}>
          Confirm
        </button>
      </div>
    </div>
  ) : null;

  const subNavEl = (
    <div className="lab-subtabs">
      <button
        type="button"
        className={`lab-subtab ${subTab === 'expedition' ? 'is-active' : ''}`}
        onClick={() => setSubTab('expedition')}
      >
        Expedition{activeRun ? ' • Live' : ''}
      </button>
      <button
        type="button"
        className={`lab-subtab ${subTab === 'osiris' ? 'is-active' : ''}`}
        onClick={() => setSubTab('osiris')}
      >
        Osiris Constellation
        <span className="lab-subtab-pill">
          <img src={ASSETS.ico_essence} alt="" /> {lab.essence || 0}
        </span>
      </button>
      <button
        type="button"
        className={`lab-subtab ${subTab === 'weekly' ? 'is-active' : ''}`}
        onClick={() => setSubTab('weekly')}
      >
        Weekly Track
        {claimableWeeklyCount > 0 && <span className="lab-subtab-badge">{claimableWeeklyCount}</span>}
      </button>
    </div>
  );

  // ── PHASE 2: CONSTELLATION OF OSIRIS (PERMANENT SKILL TREE) ──
  if (subTab === 'osiris') {
    const selNode = OSIRIS_NODE_MAP[selectedStarId] || OSIRIS_SKILL_NODES[0];
    const isSelUnlocked = unlockedStars.has(selNode.id);
    const reqsMet = (selNode.requires || []).every((rid) => unlockedStars.has(rid));
    const canAfford = (lab.essence || 0) >= selNode.cost;
    const canUnlock = !isSelUnlocked && reqsMet && canAfford;

    const perkChips = [
      osirisPerks.hpPct > 0 && `+${Math.round(osirisPerks.hpPct * 100)}% Max HP`,
      osirisPerks.atkPct > 0 && `+${Math.round(osirisPerks.atkPct * 100)}% ATK`,
      osirisPerks.critAdd > 0 && `+${Math.round(osirisPerks.critAdd * 100)}% Crit`,
      osirisPerks.critDmgAdd > 0 && `+${Math.round(osirisPerks.critDmgAdd * 100)}% Crit DMG`,
      osirisPerks.startObols > 0 && `+${osirisPerks.startObols} Start Obols`,
      osirisPerks.bonusRerolls > 0 && `+${osirisPerks.bonusRerolls} Rerolls`,
      osirisPerks.startResCharge > 0 && `+${osirisPerks.startResCharge}% Start Res`,
      osirisPerks.startShieldPct > 0 && `+${Math.round(osirisPerks.startShieldPct * 100)}% Start Shield`,
      osirisPerks.merchantDiscount > 0 && `-${Math.round(osirisPerks.merchantDiscount * 100)}% Bazaar Cost`,
      osirisPerks.startMoxie > 0 && `+${osirisPerks.startMoxie} Start Moxie`,
      osirisPerks.startCurio > 0 && 'Start w/ Curio',
      osirisPerks.scoreMultAdd > 0 && `+${Math.round(osirisPerks.scoreMultAdd * 100)}% Weekly Pts`,
    ].filter(Boolean);

    return (
      <div className="lab-screen is-osiris">
        <div className="lab-bg-veil" style={{ backgroundImage: `url(${ASSETS.bg_osiris_tree})`, opacity: 0.55 }} />
        <div className="lab-bg-vignette" />
        <div className="lab-shell">
          {subNavEl}
          <div className="osiris-header">
            <div>
              <div className="header-kicker">PERMANENT DUAT BLESSINGS • {unlockedStars.size} / {OSIRIS_SKILL_NODES.length} STARS</div>
              <h1 className="display-title lab-title">Constellation of Osiris</h1>
            </div>
            <div className="lab-meta-pill has-ico">
              <img src={ASSETS.ico_essence} alt="" className="lab-cur-img" />
              <div>
                <span>Duat Essence</span>
                <strong>{lab.essence || 0}</strong>
              </div>
            </div>
          </div>

          <div className="osiris-layout">
            <div className="osiris-canvas-card" style={{ backgroundImage: `url(${ASSETS.bg_osiris_tree})` }}>
              <div className="osiris-canvas-scrim" />
              <div className="osiris-stage">
                <svg viewBox="0 0 900 400" className="osiris-svg" preserveAspectRatio="xMidYMid meet">
                  {OSIRIS_SKILL_NODES.map((node) =>
                    (node.requires || []).map((rid) => {
                      const req = OSIRIS_NODE_MAP[rid];
                      if (!req) return null;
                      const activeEdge = unlockedStars.has(rid) && unlockedStars.has(node.id);
                      const availEdge = unlockedStars.has(rid) && !unlockedStars.has(node.id);
                      return (
                        <line
                          key={`${rid}-${node.id}`}
                          x1={req.x}
                          y1={req.y}
                          x2={node.x}
                          y2={node.y}
                          className={`osiris-edge ${activeEdge ? 'is-unlocked' : availEdge ? 'is-available' : ''}`}
                        />
                      );
                    })
                  )}
                </svg>
                {OSIRIS_SKILL_NODES.map((node) => {
                  const unlocked = unlockedStars.has(node.id);
                  const reqOk = (node.requires || []).every((rid) => unlockedStars.has(rid));
                  const avail = !unlocked && reqOk;
                  const selected = selNode.id === node.id;
                  return (
                    <button
                      key={node.id}
                      type="button"
                      className={`osiris-node ${unlocked ? 'is-unlocked' : avail ? 'is-available' : 'is-locked'} ${selected ? 'is-selected' : ''}`}
                      style={{ left: `${(node.x / 900) * 100}%`, top: `${(node.y / 400) * 100}%` }}
                      onClick={() => setSelectedStarId(node.id)}
                    >
                      <span className="osiris-star-core">
                        <SvgIcon html={starIcon(unlocked ? 18 : 15, unlocked)} />
                      </span>
                      <span className="osiris-node-label">{node.name}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="osiris-inspector">
              <div className="header-kicker">
                {isSelUnlocked ? 'ILLUMINATED STAR' : reqsMet ? 'AVAILABLE TO UNLOCK' : 'LOCKED STAR'}
              </div>
              <h2 className="osiris-insp-title">{selNode.name}</h2>
              <p className="osiris-insp-desc">{selNode.desc}</p>
              <div className="osiris-cost-box">
                <span>Cost</span>
                <strong>
                  <img src={ASSETS.ico_essence} alt="" className="lab-inline-ico" />
                  {selNode.cost} Essence
                </strong>
              </div>
              {selNode.requires?.length > 0 && !reqsMet && (
                <div className="osiris-req-note">
                  Requires: {selNode.requires.map((rid) => OSIRIS_NODE_MAP[rid]?.name).join(', ')}
                </div>
              )}
              <button
                type="button"
                className={`brass-btn ${canUnlock ? 'gold' : ''} osiris-unlock-btn`}
                disabled={!canUnlock}
                onClick={() => showOutcome(unlockOsirisNode(selNode.id), 'Cannot Unlock Star')}
              >
                {isSelUnlocked ? 'Star Illuminated' : canUnlock ? 'Unlock Star' : reqsMet ? 'Need More Essence' : 'Locked'}
              </button>

              <div className="osiris-active-strip">
                <div className="osiris-strip-label">Active Permanent Perks</div>
                {perkChips.length === 0 ? (
                  <span className="osiris-empty">Earn Duat Essence from runs to illuminate stars.</span>
                ) : (
                  <div className="osiris-chip-list">
                    {perkChips.map((ch) => (
                      <span key={ch} className="osiris-perk-chip">{ch}</span>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* LIVE WEEKLY DUAT LEADERBOARD (NEON POSTGRES) */}
            <div className="duat-lb-section">
              <div className="duat-lb-head">
                <div className="header-kicker">GLOBAL HALL OF KEEPERS • {weekly.weekKey || 'THIS WEEK'}</div>
                <span className="duat-lb-sub">Sign in on Sanctuary to record your Weekly Duat score</span>
              </div>
              {lbLoading ? (
                <div className="duat-lb-empty">Consulting the Archives of Ma&apos;at…</div>
              ) : lbEntries.length === 0 ? (
                <div className="duat-lb-empty">No signed-in Keepers ranked this week yet — sign in &amp; clear a Gate to claim Rank #1!</div>
              ) : (
                <div className="duat-lb-list">
                  {lbEntries.slice(0, 10).map((row, idx) => (
                    <div key={row.user_id} className={`duat-lb-row ${idx < 3 ? `is-top-${idx + 1}` : ''}`}>
                      <span className="dlb-rank">#{idx + 1}</span>
                      <img src={ASSETS[`card_${row.avatar_deity}`] || ASSETS.card_medjay} alt="" className="dlb-avatar" />
                      <div className="dlb-name">
                        <strong>{row.display_name}</strong>
                        <small>Gate {['I', 'II', 'III', 'IV', 'V'][(row.difficulty || 1) - 1] || 'I'} • {PATRON_PATHS[row.patron_path]?.name || 'Path of Ra'}</small>
                      </div>
                      <div className="dlb-score">
                        <strong>{Number(row.weekly_points || 0).toLocaleString()} PTS</strong>
                        <small>Best Run: {Number(row.best_score || 0).toLocaleString()}</small>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
        {acquisitionModalEl}
      </div>
    );
  }

  // ── PHASE 2: WEEKLY DUAT POINT TRACK ──
  if (subTab === 'weekly') {
    const maxPts = LABYRINTH_WEEKLY_MILESTONES[LABYRINTH_WEEKLY_MILESTONES.length - 1].pts;
    const pct = Math.min(100, Math.round(((weekly.points || 0) / maxPts) * 100));

    return (
      <div className="lab-screen is-weekly">
        <div className="lab-bg-veil" style={{ backgroundImage: `url(${ASSETS.bg_duat_labyrinth})` }} />
        <div className="lab-bg-vignette" />
        <div className="lab-shell">
          {subNavEl}
          <div className="weekly-panel">
            <div className="weekly-head">
              <div>
                <div className="header-kicker">WEEKLY DUAT CONVERGENCE • {weekly.weekKey || 'THIS WEEK'}</div>
                <h1 className="display-title lab-title">Weekly Point Track</h1>
                <p className="lab-subtitle">
                  Every Labyrinth expedition earns Weekly Duat Points based on Gate difficulty, elites defeated, and Blessings gathered.
                </p>
              </div>
              <div className="weekly-head-right">
                <div className="weekly-pts-box">
                  <span>Progress</span>
                  <strong>{weekly.points || 0} <small>/ {maxPts}</small></strong>
                </div>
                <button
                  type="button"
                  className="brass-btn gold"
                  disabled={claimableWeeklyCount === 0}
                  onClick={() => showOutcome(claimAllWeeklyMilestones(), 'Weekly Track')}
                >
                  Claim All Ready ({claimableWeeklyCount})
                </button>
              </div>
            </div>

            <div className="weekly-progress-track">
              <div className="weekly-progress-fill" style={{ width: `${pct}%` }} />
            </div>

            <div className="weekly-grid">
              {LABYRINTH_WEEKLY_MILESTONES.map((m) => {
                const reached = (weekly.points || 0) >= m.pts;
                const claimed = (weekly.claimed || []).includes(m.id);
                const r = m.rewards || {};
                return (
                  <div key={m.id} className={`weekly-card ${claimed ? 'is-claimed' : reached ? 'is-ready' : ''}`}>
                    <div className="weekly-card-top">
                      <span className="weekly-pts-tag">{m.pts} PTS</span>
                      {claimed && <span className="weekly-status is-done">Claimed</span>}
                      {!claimed && reached && <span className="weekly-status is-go">Ready</span>}
                    </div>
                    <div className="weekly-card-title">{m.label}</div>
                    <div className="weekly-rewards">
                      {r.gold && <span><img src={ASSETS.ico_gold} alt="" /> {r.gold} Gold</span>}
                      {r.dust && <span><img src={ASSETS.ico_dust} alt="" /> {r.dust} Dust</span>}
                      {r.amber && <span><img src={ASSETS.ico_scarab} alt="" /> {r.amber} Amber</span>}
                      {r.ankh && <span><img src={ASSETS.ico_ankh} alt="" /> {r.ankh} Sacred Ankh</span>}
                      {r.essence && <span className="is-ess"><img src={ASSETS.ico_essence} alt="" /> {r.essence} Essence</span>}
                      {r.canopicRarity && (
                        <span className="is-rel">
                          <img src={ASSETS.canopic_giza_imsety} alt="" />
                          5-Star Legendary Canopic Relic
                        </span>
                      )}
                    </div>
                    <button
                      type="button"
                      className={`brass-btn ${reached && !claimed ? 'gold' : ''} weekly-claim-btn`}
                      disabled={!reached || claimed}
                      onClick={() => showOutcome(claimWeeklyMilestone(m.id), 'Weekly Track')}
                    >
                      {claimed ? 'Claimed' : reached ? 'Claim Reward' : `Need ${m.pts - (weekly.points || 0)} PTS`}
                    </button>
                  </div>
                );
              })}
            </div>

            {/* LIVE WEEKLY DUAT LEADERBOARD (NEON POSTGRES) */}
            <div className="duat-lb-section">
              <div className="duat-lb-head">
                <div className="header-kicker">GLOBAL HALL OF KEEPERS • {weekly.weekKey || 'THIS WEEK'}</div>
                <span className="duat-lb-sub">Sign in on Sanctuary to record your Weekly Duat score</span>
              </div>
              {lbLoading ? (
                <div className="duat-lb-empty">Consulting the Archives of Ma&apos;at…</div>
              ) : lbEntries.length === 0 ? (
                <div className="duat-lb-empty">No signed-in Keepers ranked this week yet — sign in &amp; clear a Gate to claim Rank #1!</div>
              ) : (
                <div className="duat-lb-list">
                  {lbEntries.slice(0, 10).map((row, idx) => (
                    <div key={row.user_id} className={`duat-lb-row ${idx < 3 ? `is-top-${idx + 1}` : ''}`}>
                      <span className="dlb-rank">#{idx + 1}</span>
                      <img src={ASSETS[`card_${row.avatar_deity}`] || ASSETS.card_medjay} alt="" className="dlb-avatar" />
                      <div className="dlb-name">
                        <strong>{row.display_name}</strong>
                        <small>Gate {['I', 'II', 'III', 'IV', 'V'][(row.difficulty || 1) - 1] || 'I'} • {PATRON_PATHS[row.patron_path]?.name || 'Path of Ra'}</small>
                      </div>
                      <div className="dlb-score">
                        <strong>{Number(row.weekly_points || 0).toLocaleString()} PTS</strong>
                        <small>Best Run: {Number(row.best_score || 0).toLocaleString()}</small>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
        {acquisitionModalEl}
      </div>
    );
  }

  // ── HUB VIEW (No Active Run) — Full-Screen Gate Showcase + Post-Entry Path Selection ──
  if (!activeRun) {
    const squad = state.squad || [];
    const diffSpec = getDifficultySpec(selectedDiff);
    const chosenPath = PATRON_PATHS[selectedPath] || PATRON_PATHS.ra;

    const handleConfirmEnter = () => {
      setPathPickerOpen(false);
      startLabyrinthRun(selectedDiff, selectedPath);
    };

    return (
      <div className="lab-screen is-full-gate">
        <div
          className="lab-bg-veil is-gate-live"
          style={{ backgroundImage: `url(${ASSETS['lab_gate_' + diffSpec.tier] || ASSETS.bg_duat_labyrinth})` }}
        />
        <div className="lab-bg-vignette is-gate-vignette" />
        <div className="lab-shell is-gate-shell">
          <div className="lab-gate-topbar">
            {subNavEl}
            <div className="lab-meta-pills">
              <div className="lab-meta-pill has-ico">
                <img src={ASSETS.ico_essence} alt="" className="lab-cur-img" />
                <div>
                  <span>Duat Essence</span>
                  <strong>{lab.essence || 0}</strong>
                </div>
              </div>
              <div className="lab-meta-pill">
                <span>Runs Cleared</span>
                <strong>{lab.runsCleared || 0}</strong>
              </div>
              <div className="lab-meta-pill">
                <span>Best Score</span>
                <strong>{(lab.bestScore || 0).toLocaleString()}</strong>
              </div>
            </div>
          </div>

          <div className="lab-gate-stage is-minimal">
            {/* RIGHT/CENTER OPEN VIEWPORT: FLOATING GATE EDITORIAL + CLEAN HORIZONTAL STEPPER */}
            <div className="lab-gate-editorial is-frameless">
              <div className="header-kicker">GATE {diffSpec.roman} OF V • {diffSpec.subtitle.toUpperCase()}</div>
              <h1 className="display-title lab-gate-title">{diffSpec.name}</h1>
              <div className="lab-gate-pills">
                <span><SvgIcon html={starIcon(12, true)} /> Score ×{diffSpec.scoreMult.toFixed(2)}</span>
                <span><img src={ASSETS.ico_essence} alt="" className="lgp-ico" /> +{diffSpec.essenceReward} Duat Essence</span>
                <span><img src={ASSETS.canopic_giza_imsety} alt="" className="lgp-ico" /> {diffSpec.canopicMinRarity.toUpperCase()}+ Canopic</span>
                <span><SvgIcon html={sekhemIcon(12)} /> Rec. {(diffSpec.recSekhem || 0).toLocaleString()} Sekhem</span>
              </div>

              <div className="lab-gate-stepper" role="tablist" aria-label="Select Gate Difficulty">
                {LABYRINTH_DIFFICULTIES.map((d) => {
                  const locked = d.tier > (lab.unlockedDiff || 1);
                  const active = selectedDiff === d.tier;
                  return (
                    <button
                      key={d.tier}
                      type="button"
                      disabled={locked}
                      className={`lab-step-node ${active ? 'is-selected' : ''} ${locked ? 'is-locked' : ''}`}
                      onClick={() => setSelectedDiff(d.tier)}
                      title={`${d.name} • Rec. ${(d.recSekhem || 0).toLocaleString()} Sekhem`}
                    >
                      <span className="lsn-num">{d.roman}</span>
                      <span className="lsn-name">{d.name.split(' ')[0]}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* PINNED BOTTOM SQUAD + ENTER GATE BAR */}
          <div className="lab-launch-bar is-floating">
            <div className="lab-squad-preview">
              <div className="lab-squad-label">Expedition Squad (Slots 1–3 Active • 4 Reserve)</div>
              <div className="lab-squad-avatars">
                {[0, 1, 2, 3].map((idx) => {
                  const id = squad[idx];
                  const d = id ? DEITY_MAP[id] : null;
                  return (
                    <button
                      key={idx}
                      type="button"
                      className={`lab-sq-slot ${idx === 3 ? 'is-reserve' : ''}`}
                      onClick={() => window.__raBridge?.openSquadPicker?.(idx)}
                      title={d ? `Swap ${d.name}` : 'Assign Deity'}
                    >
                      {d ? (
                        <>
                          <img src={ASSETS['card_' + id]} alt={d.name} />
                          <span>{d.name.split(',')[0]}</span>
                        </>
                      ) : (
                        <span className="lab-sq-empty">+</span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
            <div className="lab-launch-cta">
              <div className="lab-launch-meta">
                <span>Gate {diffSpec.roman}: {diffSpec.name}</span>
                <span>•</span>
                <span>Choose Patron Path on Entry</span>
              </div>
              <button type="button" className="brass-btn gold lab-enter-btn" onClick={() => setPathPickerOpen(true)}>
                Enter Gate {diffSpec.roman} →
              </button>
            </div>
          </div>
        </div>

        {/* POST-ENTRY PATRON PATH SELECTION MODAL */}
        {pathPickerOpen && (
          <div className="lab-overlay" onClick={() => setPathPickerOpen(false)}>
            <div className="lab-path-modal" onClick={(e) => e.stopPropagation()}>
              <div className="lab-path-modal-head">
                <div>
                  <div className="header-kicker">GATE {diffSpec.roman} • {diffSpec.name.toUpperCase()}</div>
                  <h2 className="display-title" style={{ margin: '4px 0 0', fontSize: 24, color: '#f6d57a' }}>
                    Choose Your Patron Path
                  </h2>
                </div>
                <button type="button" className="nav-chip" onClick={() => setPathPickerOpen(false)}>Back</button>
              </div>

              <div className="lab-path-grid">
                {PATRON_PATH_LIST.map((p) => {
                  const active = selectedPath === p.id;
                  return (
                    <button
                      key={p.id}
                      type="button"
                      className={`lab-path-card is-medallion ${active ? 'is-selected' : ''}`}
                      style={{ '--path-col': p.color, '--path-glow': p.glow }}
                      onClick={() => setSelectedPath(p.id)}
                    >
                      <div className="lab-path-medallion-wrap">
                        <div className="lab-path-aura" />
                        <img src={pathArt(p.id)} alt={p.name} className="lab-path-medallion-img" />
                      </div>
                      <div className="lab-path-name">{p.name}</div>
                      <div className="lab-path-epithet">{p.epithet}</div>
                      <p className="lab-path-desc">{p.desc}</p>
                      <div className="lab-path-res">
                        <strong>Resonance (3)</strong>
                        <span>{p.resonanceName}</span>
                      </div>
                    </button>
                  );
                })}
              </div>

              <div className="lab-path-modal-foot">
                <span style={{ color: chosenPath.color, fontWeight: 700, fontSize: 13 }}>
                  Selected: {chosenPath.name} — {chosenPath.epithet}
                </span>
                <button type="button" className="brass-btn gold lab-enter-btn" onClick={handleConfirmEnter}>
                  Begin Expedition →
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  // ── ACTIVE RUN VIEW ──
  const mods = computeLabyrinthMods(activeRun);
  const diffSpec = getDifficultySpec(activeRun.difficulty);
  const reachable = new Set(getReachableNodeIds(activeRun));
  const cleared = new Set(activeRun.clearedNodeIds || []);
  const nodesById = Object.fromEntries((activeRun.map?.nodes || []).map((n) => [n.id, n]));
  const squad = state.squad || [];

  const handleNodeClick = (node) => {
    const res = selectLabyrinthNode(node.id);
    if (!res.ok) {
      showOutcome({ ok: false, msg: res.reason || 'Cannot enter this gate yet.' }, 'Gate Sealed');
      return;
    }
    if (res.action === 'battle') {
      window.__raBridge?.startLabyrinthBattle?.(node);
    }
  };

  const pendingDraft = activeRun.pendingDraft;
  const pendingEvent = activeRun.pendingEvent
    ? LABYRINTH_EVENTS.find((e) => e.id === activeRun.pendingEvent.eventId)
    : null;
  const pendingMerchant = activeRun.pendingMerchant;
  const runSummary = activeRun.runSummary;

  const edges = [];
  (activeRun.map?.nodes || []).forEach((n) => {
    (n.nextIds || []).forEach((tid) => {
      const target = nodesById[tid];
      if (!target) return;
      const isClearedEdge = cleared.has(n.id) && cleared.has(tid);
      const isActiveEdge = (n.id === activeRun.currentNodeId && reachable.has(tid));
      edges.push({ key: `${n.id}-${tid}`, x1: n.x, y1: n.y, x2: target.x, y2: target.y, isClearedEdge, isActiveEdge });
    });
  });

  return (
    <div className="lab-screen is-run">
      <div className="lab-bg-veil" style={{ backgroundImage: `url(${ASSETS.bg_duat_labyrinth})` }} />
      <div className="lab-bg-vignette" />
      <div className="lab-shell">
        {subNavEl}
        {/* STICKY RUN STATUS BAR */}
        <div className="lab-run-hud">
          <div className="lab-hud-left">
            <span className="lab-diff-badge">Gate {diffSpec.roman}</span>
            <span className="lab-obols-badge">
              <img src={ASSETS.ico_obol} alt="Obols" />
              <strong>{activeRun.obols}</strong>
              <span>Obols</span>
            </span>
            <div className="lab-hp-strip">
              {squad.map((id) => {
                const d = DEITY_MAP[id];
                if (!d) return null;
                const ratio = typeof activeRun.allyHp?.[id] === 'number' ? activeRun.allyHp[id] : 1;
                const pct = Math.round(ratio * 100);
                return (
                  <div key={id} className={`lab-hp-unit ${pct <= 0 ? 'is-ko' : ''}`} title={`${d.name}: ${pct}% HP`}>
                    <img src={ASSETS['card_' + id]} alt="" />
                    <div className="lab-hp-bar"><div style={{ width: `${pct}%` }} /></div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="lab-hud-paths">
            {PATRON_PATH_LIST.map((p) => {
              const cnt = mods.pathCounts[p.id] || 0;
              return (
                <div key={p.id} className={`lab-path-chip is-img ${cnt >= 3 ? 'is-tier' : ''}`} style={{ '--path-col': p.color }} title={`${p.name}: ${cnt} Blessings`}>
                  <img src={pathArt(p.id)} alt={p.name} className="lab-mini-medallion" />
                  <span>{cnt}</span>
                </div>
              );
            })}
          </div>

          <div className="lab-hud-actions">
            {activeRun.curios.length > 0 && (
              <button type="button" className="lab-curio-tray" onClick={() => setLoadoutOpen(true)} title="View Collected Curios">
                {activeRun.curios.slice(0, 4).map((cid) => (
                  <img key={cid} src={curioArt(cid)} alt="" className="lab-mini-curio" />
                ))}
                {activeRun.curios.length > 4 && <span className="lab-curio-more">+{activeRun.curios.length - 4}</span>}
              </button>
            )}
            <button type="button" className="nav-chip mini" onClick={() => setLoadoutOpen(true)}>
              Buffs ({activeRun.blessings.length})
            </button>
            <button type="button" className="nav-chip mini danger-chip" onClick={() => setAbandonOpen(true)}>
              Abandon
            </button>
          </div>
        </div>

        {/* BRANCHING SVG MAP */}
        <div className="lab-map-card lab-map-lux">
          <div className="lab-map-head">
            <div>
              <div className="header-kicker">GATE PROGRESS • {activeRun.clearedNodeIds.length} / 8 CHAMBERS</div>
              <h2 className="lab-map-title">{PATRON_PATHS[activeRun.patronPath]?.name} — {diffSpec.name}</h2>
            </div>
            <div className="lab-map-legend">
              {Object.entries(LABYRINTH_NODE_META).map(([k, meta]) => (
                <span key={k} className="lab-leg-item" style={{ color: meta.color }}>
                  <img src={nodeArt(k)} alt="" className="lab-leg-token" /> {meta.label}
                </span>
              ))}
            </div>
          </div>

          <div className="lab-map-stage">
            <svg viewBox="0 0 1020 360" className="lab-map-svg" preserveAspectRatio="xMidYMid meet">
              {edges.map((e) => (
                <line
                  key={e.key}
                  x1={e.x1}
                  y1={e.y1}
                  x2={e.x2}
                  y2={e.y2}
                  className={`lab-edge ${e.isClearedEdge ? 'is-cleared' : ''} ${e.isActiveEdge ? 'is-active' : ''}`}
                />
              ))}
            </svg>
            {(activeRun.map?.nodes || []).map((n) => {
              const meta = LABYRINTH_NODE_META[n.type];
              const isReach = reachable.has(n.id);
              const isClear = cleared.has(n.id);
              const isCur = activeRun.currentNodeId === n.id;
              return (
                <button
                  key={n.id}
                  type="button"
                  disabled={!isReach}
                  className={`lab-node is-token n-${n.type} ${isReach ? 'is-reachable' : ''} ${isClear ? 'is-cleared' : ''} ${isCur ? 'is-current' : ''}`}
                  style={{
                    left: `${(n.x / 1020) * 100}%`,
                    top: `${(n.y / 360) * 100}%`,
                    '--node-col': meta.color,
                  }}
                  onClick={() => handleNodeClick(n)}
                >
                  <span className="lab-node-core is-token-ring">
                    <img src={nodeArt(n.type)} alt={meta.label} className="lab-node-img" />
                    {isClear && <span className="lab-node-check"><SvgIcon html={checkIcon(11)} /></span>}
                  </span>
                  <span className="lab-node-label">{meta.label}</span>
                </button>
              );
            })}
          </div>
          <div className="lab-map-hint">
            {reachable.size > 0
              ? 'Select a glowing golden gate to advance your expedition.'
              : 'Resolve your current chamber reward to reveal the next gates.'}
          </div>
        </div>
      </div>

      {/* 1-OF-3 FULL-BLEED TAROT BLESSING DRAFT */}
      {pendingDraft && (
        <div className="lab-overlay">
          <div className="lab-draft-panel lab-draft-lux">
            <div className="header-kicker">VICTORY • +{pendingDraft.obolsGained} DUAT OBOLS</div>
            <h2 className="display-title lab-draft-title">Choose a Divine Blessing</h2>
            {pendingDraft.bonusCurioId && CURIO_MAP[pendingDraft.bonusCurioId] && (
              <div className="lab-curio-banner">
                <img src={curioArt(pendingDraft.bonusCurioId)} alt="" className="lab-curio-banner-img" />
                <span>Elite Bonus Curio: <strong>{CURIO_MAP[pendingDraft.bonusCurioId].name}</strong> — {CURIO_MAP[pendingDraft.bonusCurioId].desc}</span>
              </div>
            )}
            <div className="lab-draft-grid">
              {pendingDraft.options.map((bid) => {
                const b = BLESSING_MAP[bid];
                if (!b) return null;
                const p = PATRON_PATHS[b.path];
                const nextCnt = (mods.pathCounts[b.path] || 0) + 1;
                return (
                  <button
                    key={bid}
                    type="button"
                    className={`lab-blessing-card is-tarot r-${b.rarity}`}
                    style={{ '--path-col': p.color, '--path-glow': p.glow }}
                    onClick={() => {
                      pickLabyrinthBlessing(bid);
                    }}
                  >
                    <div className="lab-tarot-art" style={{ backgroundImage: `url(${blessingArt(b)})` }} />
                    <div className="lab-tarot-scrim" />
                    <div className="lab-tarot-frame" />
                    <div className="lab-tarot-content">
                      <div className="lab-b-top">
                        <span className="lab-b-path">
                          <img src={pathArt(b.path)} alt="" className="lab-b-path-img" />
                          {p.name.replace('Path of ', '')}
                        </span>
                        <span className="lab-b-stars">
                          {Array.from({ length: RARITY_STARS(b.rarity) }).map((_, i) => (
                            <SvgIcon key={i} html={starIcon(11, true)} />
                          ))}
                        </span>
                      </div>
                      <div className="lab-tarot-bottom">
                        <span className={`lab-b-rarity-pill r-${b.rarity}`}>{RARITY_LABEL(b.rarity)}</span>
                        <div className="lab-b-name">{b.name}</div>
                        <p className="lab-b-desc">{b.desc}</p>
                        <div className="lab-b-foot">
                          <span>Path: {mods.pathCounts[b.path] || 0} → <strong>{nextCnt}</strong></span>
                          {(nextCnt === 3 || nextCnt === 6 || nextCnt === 9) && <span className="lab-b-res-ping">RESONANCE UP!</span>}
                        </div>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
            <div className="lab-draft-actions">
              <button
                type="button"
                className="brass-btn"
                onClick={() => {
                  if (!rerollLabyrinthDraft()) {
                    showOutcome({ ok: false, msg: 'Need 40 Duat Obols to reroll Blessings.' }, 'Cannot Reroll');
                  }
                }}
              >
                Reroll {activeRun.rerollsLeft > 0 ? `(Free • ${activeRun.rerollsLeft} left)` : '(40 Obols)'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* SHRINE OF MA'AT EVENT MODAL */}
      {pendingEvent && (
        <div className="lab-overlay">
          <div className="lab-event-panel is-bannered">
            <div className="lab-modal-banner" style={{ backgroundImage: `url(${ASSETS.lab_shrine_maat})` }}>
              <div className="lab-modal-banner-scrim" />
              <div className="lab-modal-banner-text">
                <div className="header-kicker">{pendingEvent.kicker}</div>
                <h2 className="display-title lab-draft-title">{pendingEvent.title}</h2>
              </div>
            </div>
            <div className="lab-event-body">
              <p className="lab-event-desc">{pendingEvent.desc}</p>
              <div className="lab-event-choices">
                {pendingEvent.choices.map((ch, idx) => (
                  <button
                    key={idx}
                    type="button"
                    className="lab-event-btn"
                    onClick={() => {
                      const res = resolveLabyrinthEvent(idx);
                      showOutcome(res, 'Shrine Choice Unavailable');
                    }}
                  >
                    <span>{ch.label}</span>
                    <span className="lab-event-arrow">→</span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* BAZAAR / REST OASIS MODAL */}
      {pendingMerchant && (
        <div className="lab-overlay">
          <div className="lab-draft-panel lab-merchant-panel is-bannered">
            <div
              className="lab-modal-banner"
              style={{ backgroundImage: `url(${pendingMerchant.isOasis ? ASSETS.lab_oasis_nile : ASSETS.lab_bazaar_duat})` }}
            >
              <div className="lab-modal-banner-scrim" />
              <div className="lab-modal-banner-text is-row">
                <div>
                  <div className="header-kicker">{pendingMerchant.isOasis ? 'REST OASIS • SANCTUARY' : 'BAZAAR OF THE DUAT'}</div>
                  <h2 className="display-title lab-draft-title">{pendingMerchant.isOasis ? 'Final Preparation' : 'Wandering Reliquary'}</h2>
                </div>
                <div className="lab-obols-badge lg">
                  <img src={ASSETS.ico_obol} alt="Obols" />
                  <strong>{activeRun.obols}</strong>
                  <span>Obols</span>
                </div>
              </div>
            </div>

            <div className="lab-merch-body">
              <div className="lab-merch-services">
                <button
                  type="button"
                  className="lab-service-card"
                  disabled={pendingMerchant.healed}
                  onClick={() => showOutcome(healLabyrinthSquad('heal'), 'Cannot Restore HP')}
                >
                  <img src={ASSETS.lab_node_oasis} alt="" className="lab-srv-img" />
                  <div className="lab-srv-copy">
                    <strong>{pendingMerchant.healed ? 'Squad Restored' : 'Restore Squad HP'}</strong>
                    <small>{pendingMerchant.healed ? 'Already rested here' : '+45% HP to standing allies'}</small>
                  </div>
                  <span className={`lab-price-pill ${pendingMerchant.isOasis ? 'is-free' : ''}`}>
                    {pendingMerchant.isOasis ? 'FREE' : (
                      <>
                        <img src={ASSETS.ico_obol} alt="" />
                        {Math.max(10, Math.round(45 * (1 - (osirisPerks.merchantDiscount || 0))))}
                      </>
                    )}
                  </span>
                </button>
                <button
                  type="button"
                  className="lab-service-card"
                  disabled={pendingMerchant.revived}
                  onClick={() => showOutcome(healLabyrinthSquad('revive'), 'Cannot Revive Ally')}
                >
                  <img src={ASSETS.curio_ankh_false_dawn} alt="" className="lab-srv-img" />
                  <div className="lab-srv-copy">
                    <strong>Revive Fallen Ally</strong>
                    <small>{pendingMerchant.revived ? 'Already revived here' : 'Return KO’d deity at 65% HP'}</small>
                  </div>
                  <span className="lab-price-pill">
                    <img src={ASSETS.ico_obol} alt="" />
                    {Math.max(10, Math.round(60 * (1 - (osirisPerks.merchantDiscount || 0))))}
                  </span>
                </button>
                <button
                  type="button"
                  className="lab-service-card is-upg"
                  onClick={() => setUpgradeOpen(true)}
                >
                  <img src={ASSETS.ico_essence} alt="" className="lab-srv-img" />
                  <div className="lab-srv-copy">
                    <strong>Enhance Blessing</strong>
                    <small>Upgrade any owned Blessing +1</small>
                  </div>
                  <span className="lab-price-pill">
                    <img src={ASSETS.ico_obol} alt="" />
                    {Math.max(10, Math.round(55 * (1 - (osirisPerks.merchantDiscount || 0))))}
                  </span>
                </button>
              </div>

              <div className="lab-merch-section-label">Reliquary Wares</div>
              <div className="lab-merch-grid">
                {pendingMerchant.items.map((item) => {
                  const isB = item.kind === 'blessing';
                  const ref = isB ? BLESSING_MAP[item.refId] : CURIO_MAP[item.refId];
                  const thumb = isB && ref ? blessingArt(ref) : curioArt(item.refId);
                  const pathObj = isB && ref ? PATRON_PATHS[ref.path] : null;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      disabled={item.bought}
                      className={`lab-merch-item has-thumb is-lux ${item.bought ? 'is-sold' : ''}`}
                      onClick={() => showOutcome(buyMerchantItem(item.id), 'Purchase Unavailable')}
                    >
                      <div className="lab-mi-thumb-wrap" style={{ '--path-col': pathObj?.color || '#b48cff' }}>
                        <img src={thumb} alt={item.name} className="lab-mi-thumb" />
                      </div>
                      <div className="lab-mi-copy">
                        <div className="lab-mi-top">
                          <span className="lab-mi-tag" style={{ color: pathObj?.color || '#d8c2ff' }}>
                            {isB ? `BLESSING • ${(pathObj?.name || '').replace('Path of ', '').toUpperCase()}` : `CURIO • ${(ref?.rarity || 'RARE').toUpperCase()}`}
                          </span>
                          <span className={`lab-price-pill sm ${item.bought ? 'is-sold' : ''}`}>
                            {item.bought ? 'SOLD' : (
                              <>
                                <img src={ASSETS.ico_obol} alt="" />
                                {item.cost}
                              </>
                            )}
                          </span>
                        </div>
                        <div className="lab-mi-name">{item.name}</div>
                        <div className="lab-mi-desc">{ref?.desc || ''}</div>
                      </div>
                    </button>
                  );
                })}
              </div>

              <div className="lab-draft-actions">
                <button type="button" className="brass-btn gold" onClick={() => closeMerchantNode()}>
                  Continue Journey →
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* BLESSING UPGRADE MODAL (FROM BAZAAR) */}
      <TempleModal
        open={upgradeOpen}
        onClose={() => setUpgradeOpen(false)}
        kicker="BAZAAR ENHANCEMENT • 55 OBOLS"
        title="Upgrade a Blessing"
        size="md"
        footer={<button type="button" className="brass-btn" onClick={() => setUpgradeOpen(false)}>Done</button>}
      >
        <div className="lab-loadout-list">
          {activeRun.blessings.filter((e) => !e.upgraded).length === 0 ? (
            <p className="modal-copy">All owned Blessings are already upgraded.</p>
          ) : (
            activeRun.blessings.filter((e) => !e.upgraded).map((e) => {
              const b = BLESSING_MAP[e.id];
              if (!b) return null;
              return (
                <button
                  key={e.id}
                  type="button"
                  className="lab-upgrade-row has-thumb"
                  onClick={() => {
                    const r = upgradeLabyrinthBlessing(e.id);
                    if (r.ok) setUpgradeOpen(false);
                    showOutcome(r, 'Cannot Upgrade Blessing');
                  }}
                >
                  <img src={blessingArt(b)} alt="" className="lab-lo-thumb" />
                  <div className="lab-lo-copy">
                    <div className="lab-loadout-name" style={{ color: PATRON_PATHS[b.path]?.color }}>{b.name}</div>
                    <div className="lab-loadout-desc">{b.desc} → <strong>{b.upgradedDesc}</strong></div>
                  </div>
                  <span className="lab-upg-cost">55 Obols</span>
                </button>
              );
            })
          )}
        </div>
      </TempleModal>

      {/* RUN SUMMARY MODAL */}
      {runSummary && (
        <div className="lab-overlay">
          <div className="lab-summary-panel is-bannered">
            <div
              className="lab-modal-banner lab-sum-banner"
              style={{ backgroundImage: `url(${runSummary.won ? ASSETS.lab_victory_banner : ASSETS.lab_defeat_banner})` }}
            >
              <div className="lab-modal-banner-scrim" />
              <div className="lab-modal-banner-text is-row">
                <div>
                  <div className="header-kicker">{runSummary.won ? 'APOPHIS VANQUISHED' : 'EXPEDITION FALLEN'}</div>
                  <h2 className="display-title lab-draft-title">
                    {runSummary.won ? 'Duat Labyrinth Cleared!' : 'Run Ended'}
                  </h2>
                </div>
                <div className={`lab-grade-seal ${runSummary.won ? 'is-win' : 'is-loss'}`}>
                  <div className="lab-grade-ring">
                    <span>{runSummary.grade}</span>
                    <small>{runSummary.score.toLocaleString()} PTS</small>
                  </div>
                </div>
              </div>
            </div>
            <div className="lab-sum-body is-lux">
              <div className="lab-sum-stats is-lux">
                <div><span>Chambers</span><strong>{runSummary.stats.chambers}/8</strong></div>
                <div><span>Battles</span><strong>{runSummary.stats.battlesWon}</strong></div>
                <div><span>Blessings</span><strong>{runSummary.stats.blessings}</strong></div>
                <div><span>Curios</span><strong>{runSummary.stats.curios}</strong></div>
              </div>

              <div className="lab-sum-rewards-label">Expedition Spoils</div>
              <div className="lab-sum-reward-grid">
                <div className="lab-rwd-tile">
                  <img src={ASSETS.ico_gold} alt="" />
                  <div><strong>+{runSummary.rewards.gold.toLocaleString()}</strong><span>Gold</span></div>
                </div>
                <div className="lab-rwd-tile">
                  <img src={ASSETS.ico_dust} alt="" />
                  <div><strong>+{runSummary.rewards.dust.toLocaleString()}</strong><span>Dust</span></div>
                </div>
                <div className="lab-rwd-tile">
                  <img src={ASSETS.ico_scarab} alt="" />
                  <div><strong>+{runSummary.rewards.amber}</strong><span>Solar Amber</span></div>
                </div>
                <div className="lab-rwd-tile is-ess">
                  <img src={ASSETS.ico_essence} alt="" />
                  <div><strong>+{runSummary.rewards.essence}</strong><span>Duat Essence</span></div>
                </div>
                {runSummary.rewards.ankh > 0 && (
                  <div className="lab-rwd-tile">
                    <img src={ASSETS.ico_ankh} alt="" />
                    <div><strong>+{runSummary.rewards.ankh}</strong><span>Sacred Ankh</span></div>
                  </div>
                )}
                {runSummary.weeklyPointsGained > 0 && (
                  <div className="lab-rwd-tile is-wk">
                    <img src={ASSETS.lab_path_ra} alt="" />
                    <div><strong>+{runSummary.weeklyPointsGained.toLocaleString()}</strong><span>Weekly Pts</span></div>
                  </div>
                )}
              </div>

              {runSummary.rewards.canopicDrop && (() => {
                const info = formatRelicCard(runSummary.rewards.canopicDrop);
                if (!info) return null;
                return (
                  <div className={`lab-relic-card is-sum r-${info.rarity}`}>
                    <img src={info.art} alt={info.title} className="lab-relic-img" />
                    <div className="lab-relic-copy">
                      <div className="lab-relic-kicker">CANOPIC RELIC UNSEALED</div>
                      <div className="lab-relic-stars">
                        {Array.from({ length: info.starCount }).map((_, i) => (
                          <SvgIcon key={i} html={starIcon(11, true)} />
                        ))}
                      </div>
                      <div className="lab-relic-title" style={{ color: info.setColor }}>{info.title}</div>
                      <div className="lab-relic-sub">{info.sub} • <strong>{info.mainText}</strong></div>
                    </div>
                  </div>
                );
              })()}

              <button type="button" className="brass-btn gold lab-sum-cta" onClick={() => closeLabyrinthSummary()}>
                Return to Duat Gate
              </button>
            </div>
          </div>
        </div>
      )}

      {/* VIEW ACTIVE LOADOUT MODAL */}
      <TempleModal
        open={loadoutOpen}
        onClose={() => setLoadoutOpen(false)}
        kicker="ACTIVE RUN LOADOUT"
        title={`${activeRun.blessings.length} Blessings • ${activeRun.curios.length} Curios`}
        size="md"
        footer={<button type="button" className="brass-btn gold" onClick={() => setLoadoutOpen(false)}>Close</button>}
      >
        <div className="lab-battle-loadout">
          <div className="lab-loadout-paths">
            {PATRON_PATH_LIST.map((p) => {
              const cnt = mods.pathCounts[p.id] || 0;
              return (
                <div key={p.id} className={`lab-path-pill ${cnt >= 3 ? 'is-active' : ''}`} style={{ '--path-col': p.color }}>
                  <img src={pathArt(p.id)} alt="" className="lab-mini-medallion" />
                  <span>{p.name.replace('Path of ', '')}</span>
                  <strong>{cnt}</strong>
                </div>
              );
            })}
          </div>
          <div className="lab-loadout-list">
            {activeRun.blessings.map((entry) => {
              const b = BLESSING_MAP[entry.id];
              if (!b) return null;
              return (
                <div key={b.id} className="lab-loadout-row has-thumb">
                  <img src={blessingArt(b)} alt="" className="lab-lo-thumb" />
                  <div className="lab-lo-copy">
                    <span className="lab-loadout-name" style={{ color: PATRON_PATHS[b.path]?.color }}>
                      {b.name}{entry.upgraded ? ' +1' : ''}
                    </span>
                    <span className="lab-loadout-desc">{entry.upgraded ? b.upgradedDesc : b.desc}</span>
                  </div>
                </div>
              );
            })}
            {activeRun.curios.length > 0 && (
              <>
                <div className="lab-loadout-sub">Curios ({activeRun.curios.length})</div>
                {activeRun.curios.map((cid) => {
                  const c = CURIO_MAP[cid];
                  if (!c) return null;
                  return (
                    <div key={cid} className="lab-loadout-row has-thumb is-curio">
                      <img src={curioArt(cid)} alt="" className="lab-lo-thumb" />
                      <div className="lab-lo-copy">
                        <span className="lab-loadout-name">{c.name}</span>
                        <span className="lab-loadout-desc">{c.desc}</span>
                      </div>
                    </div>
                  );
                })}
              </>
            )}
          </div>
        </div>
      </TempleModal>

      {/* ABANDON RUN CONFIRMATION */}
      <TempleModal
        open={abandonOpen}
        onClose={() => setAbandonOpen(false)}
        kicker="ABANDON EXPEDITION"
        title="Leave The Duat Labyrinth?"
        size="sm"
        footer={
          <>
            <button type="button" className="brass-btn" onClick={() => setAbandonOpen(false)}>Continue Run</button>
            <button
              type="button"
              className="brass-btn danger-btn"
              onClick={() => {
                setAbandonOpen(false);
                abandonLabyrinthRun();
              }}
            >
              Abandon
            </button>
          </>
        }
      >
        <p className="modal-copy">
          Your drafted Blessings, Curios, and chamber progress for this run will be lost.
        </p>
      </TempleModal>
      {acquisitionModalEl}
    </div>
  );
}
