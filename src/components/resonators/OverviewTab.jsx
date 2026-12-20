'use client';

import { RARITY, ELEMENTS, WEAPON_MAP, SCROLL_MAP } from '../../data/gameData';
import { INSIGHT_TIERS, DEITY_LEVEL } from '../../data/balance';
import { CANOPIC_SLOTS, CANOPIC_SET_MAP, STAT_META, canopicPieceArtKey } from '../../data/canopics';
import { state, saveState, calcDeityStats, calcSekhem, ascendInsight } from '../../core/state';
import { sfx } from '../../audio/sound';
import { elementIcon, roleIcon, sekhemIcon, insightGemIcon, canopicSlotIcon, statIcon, starIcon } from '../../ui/icons';
import SvgIcon from './SvgIcon';

const CORE_KEYS = [
  { k: 'hp', lbl: 'Max HP' },
  { k: 'atk', lbl: 'Attack' },
  { k: 'def', lbl: 'Defense' },
  { k: 'crit', lbl: 'Crit Rate' },
  { k: 'critDmg', lbl: 'Crit DMG' },
  { k: 'elemDmg', lbl: 'Elem DMG' },
  { k: 'breakEff', lbl: 'Break Eff.' },
  { k: 'effPotency', lbl: 'Potency' },
];

const fmtVal = (k, v) => (k === 'hp' || k === 'atk' || k === 'def') ? Math.round(v).toLocaleString() : `${Math.round(v * 100)}%`;
const fmtGear = (k, v) => {
  if (!v || Math.abs(v) < 0.001) return '';
  const s = (k === 'hp' || k === 'atk' || k === 'def') ? Math.round(v).toLocaleString() : `${Math.round(v * 100)}%`;
  return v > 0 ? `+${s}` : s;
};

export default function OverviewTab({
  deity,
  owned,
  assets,
  sekhemPop,
  onSekhemChange,
  onJumpPyramid,
  onJumpGear,
  onGoConvene,
}) {
  const el = ELEMENTS[deity.element];
  const st = calcDeityStats(deity.id);
  const sek = owned ? calcSekhem(deity.id) : 0;
  const inSq = state.squad.includes(deity.id);
  const isFav = state.favoriteDeity === deity.id;
  const dustCost = owned ? DEITY_LEVEL.dustCost(owned.lvl) : 0;
  const atCap = owned && owned.lvl >= st.lvlCap;
  const curIns = owned ? (owned.insight || 0) : 0;
  const curPyr = owned ? (owned.pyramidTier || 0) : 0;
  const canFeedCount = owned && curPyr < 5 ? (owned.dups || 0) : 0;
  const nextIns = owned && curIns < 3 ? INSIGHT_TIERS[curIns + 1] : null;
  const canAscend = owned && nextIns && owned.lvl >= nextIns.minLvl && state.gold >= nextIns.gold && state.dust >= nextIns.dust;
  const eqW = owned && owned.weapon ? WEAPON_MAP[owned.weapon] : null;
  const eqS = owned && owned.scroll ? SCROLL_MAP[owned.scroll] : null;
  const bd = st.breakdown || { base: st, gear: {} };
  const allRelics = Array.isArray(state.canopics) ? state.canopics : [];

  const pieceArtFor = (setId, slotId) => {
    const k = canopicPieceArtKey(setId, slotId);
    if (assets[k]) return assets[k];
    const sInfo = CANOPIC_SET_MAP[setId];
    return sInfo && assets[sInfo.art] ? assets[sInfo.art] : null;
  };

  const handleLvl = (steps) => {
    if (!owned) return;
    const before = calcSekhem(deity.id);
    let gained = 0;
    for (let i = 0; i < steps; i++) {
      if (owned.lvl >= st.lvlCap) break;
      const cost = DEITY_LEVEL.dustCost(owned.lvl);
      if (state.dust < cost) break;
      state.dust -= cost;
      owned.lvl++;
      gained++;
    }
    if (gained > 0) {
      saveState();
      sfx.levelUp();
      window.__raBridge?.updateCurrencies();
      onSekhemChange(before, calcSekhem(deity.id));
    }
  };

  const handleAscend = () => {
    const before = calcSekhem(deity.id);
    if (ascendInsight(deity.id)) {
      sfx.insightAscend();
      window.__raBridge?.updateCurrencies();
      onSekhemChange(before, calcSekhem(deity.id));
      window.__raBridge?.showToast(`${deity.name.split(',')[0]} ascended to Insight I${owned.insight}!`);
    }
  };

  const handleToggleSquad = () => {
    if (inSq) {
      window.__raBridge?.openScreen('map');
      return;
    }
    if (state.squad.length < 4) {
      state.squad.push(deity.id);
      saveState();
      sfx.cardSwap();
      window.__raBridge?.showToast(`${deity.name.split(',')[0]} deployed to Squad!`);
    }
  };

  const handleSetGuardian = () => {
    state.favoriteDeity = deity.id;
    saveState();
    sfx.cardSelect();
    window.__raBridge?.showToast(`${deity.name.split(',')[0]} set as Sanctuary Guardian.`);
  };

  return (
    <div className="hsr-workshop-shell">
      <div className="hsr-overview-grid">
        <section className="hsr-panel hsr-ov-left">
          <div className="hsr-ov-head">
            <div>
              <div className="header-kicker">
                {RARITY[deity.rarity].label} •{' '}
                <span style={{ color: el.color }}><SvgIcon html={elementIcon(deity.element, 13)} /></span> {el.label} •{' '}
                <SvgIcon html={roleIcon(deity.role, 12)} /> {deity.role}
              </div>
              <h2 className="dossier-name">{deity.name}</h2>
            </div>
            <div className="hsr-ov-badges">
              {owned ? (
                <>
                  <div className="dossier-level-pill">
                    <span className="ins-dias" title={`Insight Tier ${curIns}/3`}>
                      {[1, 2, 3].map((n) => (
                        <span key={n} className={`ins-dia ${curIns >= n ? 'lit' : ''}`}>
                          <SvgIcon html={insightGemIcon(curIns >= n, 13)} />
                        </span>
                      ))}
                    </span>
                    <span>Lv.{owned.lvl}/{st.lvlCap}</span>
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
                </>
              ) : (
                <span className="dossier-stars">LOCKED</span>
              )}
            </div>
          </div>

          <p className="dossier-quote">&ldquo;{deity.quotes[0]}&rdquo;</p>

          <div className="full-stats-grid hsr-ov-stats">
            {CORE_KEYS.map(({ k, lbl }) => {
              const gVal = bd.gear?.[k] || 0;
              const gStr = fmtGear(k, gVal);
              return (
                <div key={k} className="fstat-cell" title={STAT_META[k]?.desc || ''}>
                  <span className="fs-lbl"><SvgIcon html={statIcon(k, 12)} /> {lbl}</span>
                  <strong>{fmtVal(k, st[k])}</strong>
                  <small className="fstat-split">
                    <span>{fmtVal(k, bd.base?.[k] ?? st[k])}</span>
                    {gStr ? <em className={gVal >= 0 ? 'pos' : 'neg'}> {gStr}</em> : null}
                  </small>
                </div>
              );
            })}
            <div className="fstat-cell" title="Bonus damage multiplier applied to this deity's Ultimate Incantation.">
              <span className="fs-lbl"><SvgIcon html={statIcon('atkPct', 12)} /> Ult Bonus</span>
              <strong>+{Math.round((st.ultMult - 1) * 100)}%</strong>
              <small className="fstat-split"><span>Base + Gear</span></small>
            </div>
            <div className="fstat-cell" title="Starting Moxie orbs when entering battle (5 orbs unlocks Ultimate).">
              <span className="fs-lbl"><SvgIcon html={statIcon('crit', 12)} /> Start Moxie</span>
              <strong>{st.startMoxie}</strong>
              <small className="fstat-split"><span>Max 5 Orbs</span></small>
            </div>
          </div>

          {st.activeSets?.length ? (
            <div className="set-pill-row">
              {st.activeSets.map((as) => (
                <span
                  key={as.id}
                  className="set-pill"
                  style={{ '--set-col': as.color }}
                  title={`2pc: ${as.bonus2}\n4pc: ${as.bonus4}`}
                >
                  {as.name} ({as.count >= 4 ? '4pc' : '2pc'})
                </span>
              ))}
            </div>
          ) : (
            <div className="set-empty-hint">Equip 2+ matching Canopic vessels in Arsenal → Canopic to awaken set bonuses.</div>
          )}
        </section>

        <section className="hsr-panel hsr-ov-right">
          {owned ? (
            <>
              <div className="hsr-ov-card">
                <div className="hsr-col-head"><span>Level &amp; Insight</span><span>Tier {curIns} / 3</span></div>
                <div className="prog-row">
                  <div className="prog-meta">
                    {atCap && !nextIns ? (
                      <span className="prog-max-badge"><SvgIcon html={starIcon(10)} /> MAXED • INSIGHT III</span>
                    ) : nextIns && atCap ? (
                      <span className="prog-hint">{nextIns.label}: {nextIns.bonusDesc}</span>
                    ) : (
                      <span className="prog-hint">Lv.{owned.lvl} / {st.lvlCap}{nextIns ? ` • Next: ${nextIns.label} at Lv.${nextIns.minLvl}` : ''}</span>
                    )}
                  </div>
                  <div className="prog-btns">
                    {!atCap ? (
                      <>
                        <button type="button" className="brass-btn gold mini-btn" id="btnLvl1" disabled={state.dust < dustCost} onClick={() => handleLvl(1)}>
                          <span>Level Up</span>
                          <small className="cost-inline"><img src={assets.ico_dust} className="cur-img sm" alt="" /> {dustCost}</small>
                        </button>
                        <button type="button" className="brass-btn mini-btn" id="btnLvl5" disabled={state.dust < dustCost} onClick={() => handleLvl(5)}>+5</button>
                      </>
                    ) : nextIns ? (
                      <button type="button" className="brass-btn gold mini-btn" id="btnAscendInsight" disabled={!canAscend} onClick={handleAscend}>
                        <span>Ascend {nextIns.label.split(' ')[1] || ''}</span>
                        <small className="cost-inline">
                          <img src={assets.ico_gold} className="cur-img sm" alt="" />{nextIns.gold}{' '}
                          <img src={assets.ico_dust} className="cur-img sm" alt="" />{nextIns.dust}
                        </small>
                      </button>
                    ) : null}
                  </div>
                </div>
                <div className="prog-divider" />
                <div className="prog-row compact">
                  <div className="prog-meta">
                    <span className="prog-label">GIZA PYRAMID AWAKENING</span>
                    <span className="prog-hint">
                      Tier {curPyr} / 5 •{' '}
                      {canFeedCount > 0
                        ? <b style={{ color: '#f5d073' }}>{canFeedCount} Duplicate{canFeedCount > 1 ? 's' : ''} Ready</b>
                        : 'Invoke duplicates to awaken'}
                    </span>
                  </div>
                  <button type="button" className={`brass-btn ${canFeedCount > 0 ? 'gold' : ''} mini-btn`} onClick={onJumpPyramid}>
                    {canFeedCount > 0 ? 'Feed →' : 'Open →'}
                  </button>
                </div>
              </div>

              <div className="hsr-ov-card">
                <div className="hsr-col-head"><span>Equipped Arsenal</span></div>
                <div className="loadout-mini-row">
                  <button type="button" className="loadout-chip" onClick={() => onJumpGear('weapon')} title="Manage Sacred Weapon">
                    {eqW ? <img src={assets[eqW.art]} alt="" /> : <span className="lc-empty">+</span>}
                    <div className="lc-text">
                      <small>WEAPON{st.sigActive ? <> • <SvgIcon html={starIcon(9)} /> SIG</> : null}</small>
                      <strong>{eqW ? `${eqW.name} (Lv.${state.weapons[eqW.id]?.lvl || 1})` : 'Equip Weapon →'}</strong>
                    </div>
                  </button>
                  <button type="button" className="loadout-chip" onClick={() => onJumpGear('scroll')} title="Manage Divine Scroll">
                    {eqS ? <img src={assets[eqS.art]} alt="" /> : <span className="lc-empty">+</span>}
                    <div className="lc-text">
                      <small>SCROLL</small>
                      <strong>{eqS ? `${eqS.name} (Lv.${state.scrolls[eqS.id]?.gearLvl || 1})` : 'Equip Scroll →'}</strong>
                    </div>
                  </button>
                </div>
                <div className="hsr-ov-canopics">
                  {CANOPIC_SLOTS.map((sl) => {
                    const uid = owned.canopics?.[sl.id];
                    const r = uid ? allRelics.find((c) => c.uid === uid) : null;
                    const sInfo = r ? CANOPIC_SET_MAP[r.setId] : null;
                    const art = r ? pieceArtFor(r.setId, sl.id) : null;
                    return (
                      <button
                        key={sl.id}
                        type="button"
                        className={`hsr-ov-jar ${r ? `r-${r.rarity}` : 'empty'}`}
                        style={{ '--jar-col': sInfo?.color || 'rgba(201,154,66,0.3)' }}
                        title={r ? `${sInfo.name} ${sl.pieceType} +${r.lvl || 1}` : `Empty ${sl.name}`}
                        onClick={() => onJumpGear('canopic', sl.id)}
                      >
                        {art ? <img src={art} alt={sInfo.short} /> : <SvgIcon html={canopicSlotIcon(sl.id, 16)} />}
                        {r ? <span>+{r.lvl || 1}</span> : null}
                      </button>
                    );
                  })}
                </div>
              </div>
            </>
          ) : (
            <div className="locked-cta-box">
              <div style={{ fontSize: 12.5, color: 'var(--ivory-soft)' }}>
                Invoke {deity.name} in the Invocation Hall to unlock leveling, Insight ascension, Arsenal, and the Ascension Pyramid.
              </div>
              <button type="button" className="brass-btn gold" onClick={onGoConvene}>Go to Invocation →</button>
            </div>
          )}

          <div className="passive-box">
            <div className="passive-title">Passive — {deity.passive.name}</div>
            <p className="passive-desc">{deity.passive.desc}</p>
          </div>

          {owned && (
            <div className="dossier-actions" style={{ marginTop: 'auto' }}>
              <button type="button" className={`brass-btn ${inSq ? '' : 'gold'}`} id="btnSqTog" onClick={handleToggleSquad}>
                {inSq ? 'In Squad (Edit in Campaign)' : (state.squad.length < 4 ? 'Deploy to Squad' : 'Squad Full')}
              </button>
              <button type="button" className="brass-btn" id="btnFavTog" onClick={handleSetGuardian}>
                {isFav ? <><SvgIcon html={starIcon(12)} /> Sanctuary Guardian</> : 'Set as Guardian'}
              </button>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
