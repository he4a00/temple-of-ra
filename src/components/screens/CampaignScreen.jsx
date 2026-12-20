'use client';

import { useState } from 'react';
import { ELEMENTS, DEITY_MAP, STAGES, STAGE_MAP } from '../../data/gameData';
import { STORY_ACTS, STORY_ACT_LIST, LORE_CODEX, STORY_GUESTS } from '../../data/storyData';
import { COMBAT_BALANCE } from '../../data/balance';
import { state, saveState, calcSquadSekhem, calcStageRecSekhem, getActiveResonances, moveSquadSlot } from '../../core/state';
import { useGame } from '../../context/GameContext';
import { sfx } from '../../audio/sound';
import { elementIcon, uiIcon, sekhemIcon, starIcon } from '../../ui/icons';
import SvgIcon from '../resonators/SvgIcon';
import TempleModal from '../ui/TempleModal';

export default function CampaignScreen() {
  const { assets, refresh } = useGame();
  const [activeCh, setActiveCh] = useState(1);
  const [sweepMsg, setSweepMsg] = useState('');
  const [sweepResult, setSweepResult] = useState(null);

  const mode = state.campaignMode || 'normal';
  const isChronicle = mode === 'chronicle';
  const isHard = mode === 'hard';
  const starsMap = isHard ? state.stageStarsHard : state.stageStars;
  const hardUnlocked = STAGES.filter((s) => s.ch === 1).every((s) => (state.stageStars[s.id] || 0) > 0);
  const st = STAGE_MAP[state.selectedStage] || STAGES[0];
  const stStars = starsMap[st.id] || 0;
  const stWaves = st.waves || [st.enemies];
  const squadEls = state.squad.map((id) => DEITY_MAP[id]?.element).filter(Boolean);
  const activeRes = getActiveResonances();

  const ch1Cleared = STAGES.filter((s) => s.ch === 1 && (starsMap[s.id] || 0) > 0).length;
  const ch2Cleared = STAGES.filter((s) => s.ch === 2 && (starsMap[s.id] || 0) > 0).length;

  const uniqueEnemies = [];
  const seen = new Set();
  stWaves.forEach((w, wi) => {
    w.forEach((e) => {
      const k = `${e.type}_${e.el}`;
      if (!seen.has(k)) {
        seen.add(k);
        uniqueEnemies.push({ ...e, waveLabel: stWaves.length > 1 ? `Wave ${wi + 1}` : 'Wave 1' });
      }
    });
  });

  const sqSek = calcSquadSekhem();
  const recSek = calcStageRecSekhem(stWaves.flat(), isHard ? COMBAT_BALANCE.hardModeHpMult : 1.0);
  const ratio = recSek > 0 ? sqSek / recSek : 1.5;
  const tierCls = ratio >= 1.05 ? 'ready' : ratio >= 0.78 ? 'warn' : 'danger';
  const tierLbl = ratio >= 1.05 ? 'Ready' : ratio >= 0.78 ? 'Challenging' : 'Dangerous';

  const gReward = isHard ? Math.round(st.gold * COMBAT_BALANCE.hardModeRewardMult) : st.gold;
  const dReward = isHard ? Math.round(st.dust * COMBAT_BALANCE.hardModeRewardMult) : st.dust;
  const gSpec = !isHard ? STORY_GUESTS[st.id] : null;
  const hasStoryReplay = !!STORY_ACTS[st.id] && (state.seenStories || []).includes(st.id);

  const renderStageRow = (chNum) => {
    const chStages = STAGES.filter((s) => s.ch === chNum);
    return chStages.map((s) => {
      const idx = STAGES.findIndex((x) => x.id === s.id);
      const prevSt = idx > 0 ? STAGES[idx - 1] : null;
      const unlocked = !prevSt || (starsMap[prevSt.id] || 0) > 0;
      const stars = starsMap[s.id] || 0;
      const sel = state.selectedStage === s.id;
      const mult = isHard ? COMBAT_BALANCE.hardModeRewardMult : 1;
      return (
        <button
          key={s.id}
          type="button"
          className={`stage-card ${s.isBoss ? 'boss' : ''} ${sel ? 'selected' : ''} ${stars > 0 ? 'cleared' : ''}`}
          disabled={!unlocked}
          onClick={() => { state.selectedStage = s.id; setSweepMsg(''); saveState(); sfx.cardSelect(); refresh(); }}
        >
          <div className="stage-head">
            <strong className="stage-id">{s.id}</strong>
            {s.isBoss ? (
              <span className={`boss-pill ${!unlocked ? 'locked' : ''}`}><SvgIcon html={uiIcon('boss', 10)} /> {!unlocked ? 'Locked' : 'Boss'}</span>
            ) : (
              <span className="stage-stars">
                {[0, 1, 2].map((i) => <span key={i} className={i < stars ? 'lit' : ''}><SvgIcon html={starIcon(10, i < stars)} /></span>)}
              </span>
            )}
          </div>
          <div className="stage-title">{s.title}</div>
          <div className="stage-rewards">+{Math.round(s.gold * mult).toLocaleString()}G • +{Math.round(s.dust * mult)} Dust</div>
        </button>
      );
    });
  };

  return (
    <div className="map-body">
      <div className="map-header-strip">
        <div>
          <div className="header-kicker">EXPEDITION LEDGER</div>
          <h2 className="section-hero-title">Campaign of the Eternal Sun</h2>
        </div>
        <div className="mode-toggle" id="campaignModeToggle">
          {[
            { id: 'normal', label: 'Normal' },
            { id: 'hard', label: 'Hard Mode' },
            { id: 'chronicle', label: 'Chronicle & Codex' },
          ].map((m) => (
            <button
              key={m.id}
              type="button"
              className={`mode-btn ${mode === m.id ? 'active' : ''}`}
              onClick={() => { state.campaignMode = m.id; setSweepMsg(''); saveState(); sfx.cardSelect(); refresh(); }}
            >
              {m.label}
            </button>
          ))}
        </div>
      </div>

      {!isChronicle && (
        <>
          <div className="unified-squad-bar">
            <div className="usb-top">
              <div className="usb-left">
                <span className="micro-label">SQUAD • SLOTS 1–3 ACTIVE • SLOT 4 RESERVE</span>
                {activeRes.length > 0 && <span className="resonance-pill">{activeRes[0].name} Active</span>}
              </div>
              <div className="usb-cycle">
                <span className="el-chip sun"><SvgIcon html={elementIcon('sun', 12)} /> Sun</span> ›{' '}
                <span className="el-chip duat"><SvgIcon html={elementIcon('duat', 12)} /> Duat</span> ›{' '}
                <span className="el-chip nile"><SvgIcon html={elementIcon('nile', 12)} /> Nile</span> ›{' '}
                <span className="el-chip flame"><SvgIcon html={elementIcon('flame', 12)} /> Flame</span> ›{' '}
                <span className="el-chip sun"><SvgIcon html={elementIcon('sun', 12)} /> Sun</span>
              </div>
            </div>
            <div className="squad-strip-4" id="mapSquadStrip">
              {state.squad.map((id, i) => {
                const d = DEITY_MAP[id];
                const o = state.deities[id];
                if (!d || !o) return null;
                const el = ELEMENTS[d.element];
                const isRes = i === 3;
                return (
                  <div key={`${id}_${i}`} className={`sq-chip-4 ${isRes ? 'reserve' : ''}`}>
                    <img src={assets['card_' + id]} alt={d.name} onClick={() => window.__raBridge?.openScreen('roster')} />
                    <div className="sq-meta-4" onClick={() => window.__raBridge?.openScreen('roster')}>
                      <strong>{i + 1}. {d.name.split(',')[0]}</strong>
                      <span>
                        <span style={{ color: el.color }}><SvgIcon html={elementIcon(d.element, 11)} /></span>{' '}
                        {isRes ? 'Reserve' : d.role} • Lv.{o.lvl}
                      </span>
                    </div>
                    <div className="sq-arrows">
                      <button type="button" className="sq-arrow" disabled={i === 0} onClick={() => { moveSquadSlot(i, -1); sfx.cardSwap(); refresh(); }}>←</button>
                      <button type="button" className="sq-arrow" disabled={i === state.squad.length - 1} onClick={() => { moveSquadSlot(i, 1); sfx.cardSwap(); refresh(); }}>→</button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="campaign-split">
            <div className="campaign-chapters">
              <div className="chapter-tabs" id="chapterTabs" role="tablist" aria-label="Campaign Chapters">
                <button type="button" className={`chapter-tab ${activeCh === 1 ? 'active' : ''}`} role="tab" onClick={() => { setActiveCh(1); sfx.cardSelect(); }}>
                  <span className="ct-num">I</span>
                  <span className="ct-name">Courtyard of Giza</span>
                  <span className="ct-prog">{ch1Cleared}/5</span>
                </button>
                <button type="button" className={`chapter-tab ${activeCh === 2 ? 'active' : ''}`} role="tab" onClick={() => { setActiveCh(2); sfx.cardSelect(); }}>
                  <span className="ct-num">II</span>
                  <span className="ct-name">Sanctum of Apophis</span>
                  <span className="ct-prog">{ch2Cleared}/5</span>
                </button>
              </div>

              <div className={`chapter-card ${activeCh === 1 ? 'is-active-ch' : ''}`}>
                <div className="chapter-banner" style={{ backgroundImage: `url(${assets.bg_giza})` }}>
                  <div className="chapter-banner-veil" />
                  <div className="chapter-banner-inner">
                    <div>
                      <div className="chapter-kicker">CHAPTER I • CLEARED {ch1Cleared}/5</div>
                      <h3 className="chapter-title">Courtyard of Giza</h3>
                    </div>
                    <span className="chapter-count">5 Stages</span>
                  </div>
                </div>
                <div className="chapter-stage-grid">{renderStageRow(1)}</div>
              </div>

              <div className={`chapter-card ${activeCh === 2 ? 'is-active-ch' : ''}`}>
                <div className="chapter-banner" style={{ backgroundImage: `url(${assets.bg_apophis})` }}>
                  <div className="chapter-banner-veil" />
                  <div className="chapter-banner-inner">
                    <div>
                      <div className="chapter-kicker">{ch2Cleared > 0 ? `CHAPTER II • CLEARED ${ch2Cleared}/5` : 'CHAPTER II • UNEXPLORED'}</div>
                      <h3 className="chapter-title">Sanctum of Apophis</h3>
                    </div>
                    <span className="chapter-count">5 Stages</span>
                  </div>
                </div>
                <div className="chapter-stage-grid">{renderStageRow(2)}</div>
              </div>
            </div>

            <aside className="expedition-inspector" id="expeditionInspector">
              <div className="ei-top">
                <span className="preview-kicker" id="mapPrevKicker">{sweepMsg || 'SELECTED EXPEDITION'}</span>
                {stWaves.length > 1 && <span className="waves-pill">{stWaves.length} Waves</span>}
              </div>
              <h3 className="ei-title">{st.id} • {st.title}</h3>
              <p className="ei-desc">{st.desc}</p>

              <div className="ei-section">
                <div className="micro-label">ENEMY LINEUP &amp; MATCHUPS</div>
                <div className="matchup-list">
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

              {gSpec && DEITY_MAP[gSpec.deityId] && (
                <div className="ei-guest-badge" style={{ display: 'flex' }}>
                  <img src={assets['card_' + gSpec.deityId]} alt="" />
                  <div>
                    <strong><SvgIcon html={starIcon(10)} /> Story Guest Joins: {DEITY_MAP[gSpec.deityId].name.split(',')[0]}</strong>
                    <span>Lv.{gSpec.lvl}{gSpec.insight ? ` I${gSpec.insight}` : ''} joins your frontline for this chapter.</span>
                  </div>
                </div>
              )}

              <div className="sekhem-compare-bar">
                <div className="sk-side"><small>SQUAD SEKHEM <SvgIcon html={sekhemIcon(11)} /></small><strong>{sqSek.toLocaleString()}</strong></div>
                <span className={`sk-verdict ${tierCls}`}>{tierLbl}</span>
                <div className="sk-side right"><small>RECOMMENDED</small><strong>{recSek.toLocaleString()}</strong></div>
              </div>

              <div className="ei-section">
                <div className="micro-label">GUARANTEED REWARDS</div>
                <div className="reward-tiles">
                  <div className="reward-tile"><img src={assets.ico_gold} alt="" /><div><strong>+{gReward.toLocaleString()}</strong><span>Solar Gold</span></div></div>
                  <div className="reward-tile"><img src={assets.ico_dust} alt="" /><div><strong>+{dReward.toLocaleString()}</strong><span>Solar Essence</span></div></div>
                  {!stStars && (
                    <div className="reward-tile" style={{ gridColumn: 'span 2', borderColor: 'var(--gold-line-strong)' }}>
                      <img src={assets.ico_ankh} alt="" />
                      <div><strong>+{isHard ? st.ankh + 1 : st.ankh} Royal Ankh</strong><span>First Clear Bonus</span></div>
                    </div>
                  )}
                </div>
              </div>

              <div className="ei-actions">
                {hasStoryReplay && (
                  <button type="button" className="brass-btn" onClick={() => window.__raBridge?.replayStoryAct(st.id)}>Story</button>
                )}
                {stStars >= 3 && (
                  <button
                    type="button"
                    className="brass-btn"
                    onClick={() => {
                      const amberReward = isHard ? 20 : 10;
                      state.gold += gReward;
                      state.dust += dReward;
                      state.solarAmber = (state.solarAmber || 0) + amberReward;
                      saveState();
                      window.__raBridge?.updateCurrencies();
                      sfx.victory();
                      setSweepMsg(`SWEPT! +${gReward}G • +${dReward} ESSENCE`);
                      setSweepResult({ stage: st, gold: gReward, dust: dReward, amber: amberReward, isHard });
                      refresh();
                    }}
                  >
                    Quick Sweep
                  </button>
                )}
                <button
                  type="button"
                  className="brass-btn gold"
                  id="btnStartBattle"
                  disabled={isHard && !hardUnlocked}
                  onClick={() => window.__raBridge?.startCampaignBattle(st.id, mode)}
                >
                  {isHard && !hardUnlocked ? 'Clear Ch. I First' : <><SvgIcon html={uiIcon('battle', 14)} /> Enter Battle</>}
                </button>
              </div>
            </aside>
          </div>
        </>
      )}

      {isChronicle && (
        <div className="chronicle-view" style={{ display: 'grid' }}>
          <div className="chronicle-col">
            <div className="chronicle-head">
              <div className="header-kicker">THE VOYAGE OF THE SOLAR BARQUE</div>
              <h3 className="chronicle-title">Chronicle Archive</h3>
            </div>
            <div className="chronicle-list">
              {STORY_ACT_LIST.map((act) => {
                const unlocked = (state.seenStories || []).includes(act.id) || act.stageId === '1-1';
                return (
                  <div key={act.id} className={`chron-card ${unlocked ? 'unlocked' : 'locked'}`}>
                    <div className="chron-meta">
                      <span className="chron-phase">{act.phase === 'pre' ? 'Pre-Battle' : 'Epilogue'} • Stage {act.stageId}</span>
                      <strong>{act.title}</strong>
                    </div>
                    {unlocked ? (
                      <button type="button" className="brass-btn mini-btn gold" onClick={() => window.__raBridge?.replayStoryAct(act.id)}>Replay</button>
                    ) : (
                      <div className="chron-req">Clear Stage {act.stageId}</div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
          <aside className="codex-col">
            <div className="chronicle-head">
              <div className="header-kicker">SACRED TERMINOLOGY</div>
              <h3 className="chronicle-title">Egyptian Lore Codex</h3>
              <span className="codex-count">{(state.unlockedLore || []).length} / {LORE_CODEX.length} Unlocked</span>
            </div>
            <div className="codex-grid">
              {LORE_CODEX.map((item) => {
                const unlocked = (state.unlockedLore || []).includes(item.id);
                return (
                  <div key={item.id} className={`codex-card ${unlocked ? 'unlocked' : 'locked'}`}>
                    <strong>{unlocked ? item.term : '???'}</strong>
                    <p>{unlocked ? item.desc : 'Progress through the Campaign to unlock this sacred entry.'}</p>
                  </div>
                );
              })}
            </div>
          </aside>
        </div>
      )}

      {/* QUICK SWEEP RESULT MODAL */}
      <TempleModal
        open={!!sweepResult}
        onClose={() => setSweepResult(null)}
        kicker={sweepResult?.isHard ? 'HARD MODE SWEEP COMPLETE' : 'EXPEDITION SWEEP COMPLETE'}
        title={sweepResult ? `${sweepResult.stage.id} • ${sweepResult.stage.title}` : ''}
        size="sm"
        footer={
          <button type="button" className="brass-btn gold" onClick={() => setSweepResult(null)}>Claim &amp; Close</button>
        }
      >
        {sweepResult && (
          <div className="reward-tiles" style={{ gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 12 }}>
            <div className="reward-tile">
              <img src={assets.ico_gold} alt="" />
              <div><strong>+{sweepResult.gold.toLocaleString()}</strong><span>Solar Gold</span></div>
            </div>
            <div className="reward-tile">
              <img src={assets.ico_dust} alt="" />
              <div><strong>+{sweepResult.dust.toLocaleString()}</strong><span>Solar Essence</span></div>
            </div>
            <div className="reward-tile">
              <span className="amber-gem-ico lg" aria-hidden="true">◆</span>
              <div><strong>+{sweepResult.amber}</strong><span>Solar Amber</span></div>
            </div>
          </div>
        )}
      </TempleModal>
    </div>
  );
}
