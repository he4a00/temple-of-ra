'use client';

import { useState } from 'react';
import { QUESTS, OBELISK_MILESTONES } from '../../data/gameData';
import { state, saveState } from '../../core/state';
import { useGame } from '../../context/GameContext';
import { sfx } from '../../audio/sound';
import { obeliskMilestoneIcon, checkIcon } from '../../ui/icons';
import SvgIcon from '../resonators/SvgIcon';

const NODE_POS = { 25: 12.5, 50: 37.5, 75: 62.5, 100: 87.5 };
const ROMANS = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII'];
const CATS = [
  { id: 'all', label: 'All Tablets' },
  { id: 'daily', label: 'Daily' },
  { id: 'expedition', label: 'Expedition' },
  { id: 'convening', label: 'Invocation' },
  { id: 'mastery', label: 'Mastery' },
];

const ptsToBarPct = (pts) => {
  const clamped = Math.max(0, Math.min(100, pts));
  if (clamped === 0) return 0;
  if (clamped <= 25) return (clamped / 25) * 12.5;
  if (clamped <= 50) return 12.5 + ((clamped - 25) / 25) * 25;
  if (clamped <= 75) return 37.5 + ((clamped - 50) / 25) * 25;
  return 62.5 + ((clamped - 75) / 25) * 25;
};

export default function DecreesScreen() {
  const { assets, refresh } = useGame();
  const [category, setCategory] = useState('all');

  const totalPts = QUESTS.filter((q) => state.claimedQuests.includes(q.id)).reduce((s, q) => s + (q.pts || 10), 0);
  const readyList = QUESTS.filter((q) => q.check(state) && !state.claimedQuests.includes(q.id));
  const filtered = category === 'all' ? QUESTS : QUESTS.filter((q) => q.cat === category);

  const handleClaimMilestone = (m) => {
    if (totalPts < m.pts || (state.claimedMilestones || []).includes(m.pts)) return;
    if (!Array.isArray(state.claimedMilestones)) state.claimedMilestones = [];
    state.claimedMilestones.push(m.pts);
    state.gold += m.gold;
    state.ankh += m.ankh;
    state.solarAmber = (state.solarAmber || 0) + (m.amber || 0);
    sfx.insightAscend();
    saveState();
    window.__raBridge?.updateCurrencies();
    refresh();
    window.__raShowRewardModal?.({
      kicker: 'OBELISK OF FAVOR',
      title: `Obelisk Coffer — ${m.label}`,
      subtitle: 'Milestone tribute unsealed from the Obelisk of Favor.',
      items: [
        ...(m.gold ? [{ kind: 'gold', label: 'Solar Gold', amount: m.gold }] : []),
        ...(m.ankh ? [{ kind: 'ankh', label: 'Royal Ankh', amount: m.ankh }] : []),
        ...(m.amber ? [{ kind: 'amber', label: 'Solar Amber', amount: m.amber }] : []),
      ],
    });
  };

  const handleClaimAll = () => {
    if (!readyList.length) return;
    let tg = 0, ta = 0, td = 0, tam = 0;
    readyList.forEach((q) => {
      state.claimedQuests.push(q.id);
      state.gold += q.gold;
      state.ankh += q.ankh;
      state.dust += q.dust;
      state.solarAmber = (state.solarAmber || 0) + (q.amber || 0);
      tg += q.gold;
      ta += q.ankh;
      td += q.dust;
      tam += (q.amber || 0);
    });
    sfx.reveal('legendary');
    saveState();
    window.__raBridge?.updateCurrencies();
    refresh();
    window.__raShowRewardModal?.({
      kicker: 'SACRED TABLETS',
      title: `Claimed ${readyList.length} Tablets`,
      subtitle: 'All completed commissions have been inscribed into the archive.',
      items: [
        ...(tg ? [{ kind: 'gold', label: 'Solar Gold', amount: tg }] : []),
        ...(ta ? [{ kind: 'ankh', label: 'Royal Ankh', amount: ta }] : []),
        ...(td ? [{ kind: 'dust', label: 'Solar Essence', amount: td }] : []),
        ...(tam ? [{ kind: 'amber', label: 'Solar Amber', amount: tam }] : []),
      ],
    });
  };

  const handleClaimOne = (q) => {
    if (state.claimedQuests.includes(q.id) || !q.check(state)) return;
    state.claimedQuests.push(q.id);
    state.gold += q.gold;
    state.ankh += q.ankh;
    state.dust += q.dust;
    state.solarAmber = (state.solarAmber || 0) + (q.amber || 0);
    sfx.reveal('epic');
    saveState();
    window.__raBridge?.updateCurrencies();
    refresh();
    window.__raShowRewardModal?.({
      kicker: 'SACRED TABLET',
      title: q.title,
      subtitle: 'Commission fulfilled and tribute granted.',
      items: [
        ...(q.gold ? [{ kind: 'gold', label: 'Solar Gold', amount: q.gold }] : []),
        ...(q.ankh ? [{ kind: 'ankh', label: 'Royal Ankh', amount: q.ankh }] : []),
        ...(q.dust ? [{ kind: 'dust', label: 'Solar Essence', amount: q.dust }] : []),
        ...(q.amber ? [{ kind: 'amber', label: 'Solar Amber', amount: q.amber }] : []),
      ],
    });
  };

  return (
    <div className="chamber-scroll">
      <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', gap: 14, flexWrap: 'wrap' }}>
        <div>
          <div className="header-kicker">PHARAOH&apos;S SACRED ARCHIVE</div>
          <h2 className="section-hero-title">Sacred Tablets</h2>
          <p className="chamber-lead">Fulfill commissions across Kemet to raise the Obelisk of Favor and claim gilded milestone coffers.</p>
        </div>
        {readyList.length > 0 && (
          <button type="button" className="brass-btn gold" id="btnClaimAllDecrees" onClick={handleClaimAll}>
            Claim All ({readyList.length})
          </button>
        )}
      </div>

      <div className="obelisk-banner">
        <div className="obelisk-head">
          <div>
            <span className="micro-label">OBELISK OF FAVOR</span>
            <div className="obelisk-pts"><strong id="obeliskCurPts">{Math.min(100, totalPts)}</strong> / 100 Decree Points</div>
          </div>
          <span className="obelisk-hint">Claim commissions below to fill the Obelisk &amp; unlock coffers</span>
        </div>
        <div className="obelisk-track-wrap">
          <div className="obelisk-track"><i id="obeliskFill" style={{ width: `${ptsToBarPct(totalPts)}%` }} /></div>
          <div className="obelisk-nodes" id="obeliskNodes">
            {OBELISK_MILESTONES.map((m) => {
              const claimed = (state.claimedMilestones || []).includes(m.pts);
              const ready = totalPts >= m.pts && !claimed;
              const posPct = NODE_POS[m.pts] ?? m.pts;
              return (
                <button
                  key={m.pts}
                  type="button"
                  className={`ob-node ${claimed ? 'claimed' : ready ? 'ready' : ''}`}
                  style={{ left: `${posPct}%` }}
                  disabled={!ready}
                  title={`${m.label}: +${m.gold}G • +${m.ankh} Ankh • +${m.amber || 0} Solar Amber`}
                  onClick={() => handleClaimMilestone(m)}
                >
                  <span className="ob-medallion">
                    <SvgIcon html={obeliskMilestoneIcon(m.pts, 24)} />
                    {claimed ? <span className="ob-check-ribbon" aria-label="Claimed"><SvgIcon html={checkIcon(10)} /></span> : null}
                  </span>
                  <span className="ob-pts">{m.pts}</span>
                  <span className="ob-lbl">{m.label}</span>
                  <span className="ob-rew">+{m.ankh} Ankh</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      <div className="decree-tabs" id="decreeCatTabs">
        {CATS.map((c) => (
          <button
            key={c.id}
            type="button"
            className={`subtab-btn ${category === c.id ? 'active' : ''}`}
            onClick={() => { setCategory(c.id); sfx.cardSelect(); }}
          >
            {c.label}
          </button>
        ))}
      </div>

      <div className="decree-stele-grid" id="questGrid">
        {filtered.map((q, i) => {
          const done = q.check(state);
          const claimed = state.claimedQuests.includes(q.id);
          const pr = q.progress ? q.progress(state) : { cur: done ? 1 : 0, max: 1 };
          const pct = Math.min(100, Math.round((pr.cur / Math.max(1, pr.max)) * 100));
          const sealArt = i % 2 === 0 ? assets.decree_solar_seal : assets.decree_maat_scales;
          return (
            <div key={q.id} className={`stele-card ${claimed ? 'claimed' : done ? 'ready' : ''}`}>
              <div className="stele-top">
                <div className="decree-seal has-art">
                  <img src={sealArt} alt="" />
                  <span>{claimed ? <SvgIcon html={checkIcon(12)} /> : ROMANS[i] || i + 1}</span>
                </div>
                <div className="stele-head">
                  <div className="stele-cat-row">
                    <span className="stele-cat">{(q.cat || 'commission').toUpperCase()}</span>
                    <span className="stele-pts">+{q.pts || 10} PTS</span>
                  </div>
                  <h4 className="decree-title">{q.title}</h4>
                  <p className="decree-desc">{q.desc}</p>
                </div>
              </div>
              <div className="stele-progress">
                <div className="stele-prog-track"><i style={{ width: `${pct}%` }} /></div>
                <span className="stele-prog-num">{pr.cur} / {pr.max}</span>
              </div>
              <div className="stele-foot">
                <div className="decree-rewards">
                  <span className="cost-inline"><img src={assets.ico_gold} className="cur-img sm" alt="" /> +{q.gold.toLocaleString()}</span>
                  <span className="cost-inline"><img src={assets.ico_ankh} className="cur-img sm" alt="" /> +{q.ankh}</span>
                  <span className="cost-inline"><img src={assets.ico_dust} className="cur-img sm" alt="" /> +{q.dust.toLocaleString()}</span>
                </div>
                {claimed ? (
                  <span className="decree-stamp">CLAIMED</span>
                ) : (
                  <button type="button" className={`brass-btn ${done ? 'gold' : ''} mini-btn`} disabled={!done} onClick={() => handleClaimOne(q)}>
                    {done ? 'Claim' : 'In Progress'}
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
