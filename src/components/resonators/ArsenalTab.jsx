'use client';

import { useState } from 'react';
import { DEITY_MAP, RARITY, WEAPONS, WEAPON_MAP, SCROLLS, SCROLL_MAP } from '../../data/gameData';
import { GEAR_LEVEL } from '../../data/balance';
import {
  CANOPIC_SETS, CANOPIC_SLOTS, CANOPIC_SET_MAP, STAT_META, fmtStatVal,
  calcCanopicStats, calcCanopicNextMainVal, calcCanopicEnhanceCost,
  calcCanopicEnhanceMultiCost, calcCanopicSalvageValue, canopicPieceArtKey,
} from '../../data/canopics';
import {
  state, saveState, calcDeityStats, calcSekhem,
  levelUpGear, levelUpGearMulti, previewGearEquip,
  refineWeaponDupe, upgradeScrollDupe,
  equipCanopic, unequipCanopic, enhanceCanopic,
  toggleLockCanopic, salvageCanopic, salvageCanopicsBulk,
  previewCanopicEquip, autoEquipCanopics,
} from '../../core/state';
import { sfx } from '../../audio/sound';
import { sekhemIcon, canopicSlotIcon, statIcon, lockIcon, starIcon, salvageIcon, rarityStarsHtml } from '../../ui/icons';
import SvgIcon from './SvgIcon';
import TempleModal from '../ui/TempleModal';

export default function ArsenalTab({
  deity,
  owned,
  assets,
  arsenalTab,
  setArsenalTab,
  selectedCanopicSlot,
  setSelectedCanopicSlot,
  sekhemPop,
  onSekhemChange,
  onGoConvene,
}) {
  const [canopicSetFilter, setCanopicSetFilter] = useState('all');
  const [selectedCanopicUid, setSelectedCanopicUid] = useState(null);
  const [canopicEnhanceMode, setCanopicEnhanceMode] = useState(false);
  const [selectedWeaponId, setSelectedWeaponId] = useState(null);
  const [weaponEnhanceMode, setWeaponEnhanceMode] = useState(false);
  const [selectedScrollId, setSelectedScrollId] = useState(null);
  const [scrollEnhanceMode, setScrollEnhanceMode] = useState(false);
  const [upgradeModal, setUpgradeModal] = useState(null);

  if (!owned) {
    return (
      <div className="locked-cta-box">
        <p style={{ color: 'var(--ivory-soft)', fontSize: 13.5 }}>Invoke {deity.name} first to equip Sacred Weapons, Divine Scrolls &amp; Canopic Relics.</p>
        <button type="button" className="brass-btn gold" onClick={onGoConvene}>Go to Invocation →</button>
      </div>
    );
  }

  const st = calcDeityStats(deity.id);
  const sek = calcSekhem(deity.id);
  const eqW = owned.weapon ? WEAPON_MAP[owned.weapon] : null;
  const eqS = owned.scroll ? SCROLL_MAP[owned.scroll] : null;
  const ownedW = WEAPONS.filter((w) => state.weapons[w.id]).reverse();
  const ownedS = SCROLLS.filter((s) => state.scrolls[s.id]).reverse();
  const canMap = owned.canopics || {};
  const allRelics = Array.isArray(state.canopics) ? state.canopics : [];

  const pieceArtFor = (setId, slotId) => {
    const k = canopicPieceArtKey(setId, slotId);
    if (assets[k]) return assets[k];
    const sInfo = CANOPIC_SET_MAP[setId];
    return sInfo && assets[sInfo.art] ? assets[sInfo.art] : null;
  };

  const renderCmpRows = (pv) => {
    if (!pv) return null;
    const rows = Object.entries(pv.statDeltas).filter(([, v]) => Math.abs(v) >= (Math.abs(v) < 2 ? 0.009 : 1));
    if (!rows.length) return <div className="cds-hint">No net stat change</div>;
    return rows.map(([k, v]) => {
      const isPct = k !== 'hp' && k !== 'atk' && k !== 'def';
      const bVal = isPct ? `${Math.round(pv.beforeStats[k] * 100)}%` : Math.round(pv.beforeStats[k]).toLocaleString();
      const aVal = isPct ? `${Math.round(pv.afterStats[k] * 100)}%` : Math.round(pv.afterStats[k]).toLocaleString();
      const dStr = isPct ? `${v > 0 ? '+' : ''}${Math.round(v * 100)}%` : `${v > 0 ? '+' : ''}${Math.round(v)}`;
      return (
        <div key={k} className="hsr-cmp-row">
          <span className="hsr-cmp-lbl">{STAT_META[k].short}</span>
          <span className="hsr-cmp-vals">{bVal} → <strong>{aVal}</strong></span>
          <span className={`hsr-cmp-delta ${v > 0 ? 'pos' : 'neg'}`}>{dStr}</span>
        </div>
      );
    });
  };

  // ---------------- WEAPON TAB ----------------
  const renderWeapon = () => {
    const holderOfW = (wid) => {
      const ent = Object.entries(state.deities).find(([, rec]) => rec.weapon === wid);
      return ent ? { id: ent[0], name: DEITY_MAP[ent[0]]?.name.split(',')[0] } : null;
    };
    const selW = (selectedWeaponId && ownedW.find((w) => w.id === selectedWeaponId)) || eqW || ownedW[0] || null;
    const isSelEq = !!(selW && owned.weapon === selW.id);
    const selRec = selW ? state.weapons[selW.id] : null;
    const selLvl = selRec ? (selRec.lvl || 1) : 1;
    const selRef = selRec ? (selRec.refine || 1) : 1;
    const selHolder = selW ? holderOfW(selW.id) : null;
    const rM = 1 + (selRef - 1) * 0.25;
    const gM = GEAR_LEVEL.statMult(selLvl);
    const gMNext = GEAR_LEVEL.statMult(Math.min(GEAR_LEVEL.maxLvl, selLvl + 1));
    const gM5 = GEAR_LEVEL.statMult(Math.min(GEAR_LEVEL.maxLvl, selLvl + 5));
    const wAtk = selW ? Math.round(selW.atk * rM * gM) : 0;
    const wHp = selW ? Math.round(selW.hp * rM * gM) : 0;
    const cost1G = GEAR_LEVEL.costGold(selLvl), cost1D = GEAR_LEVEL.costDust(selLvl);
    let cost5G = 0, cost5D = 0;
    for (let i = 0; i < 5 && selLvl + i < GEAR_LEVEL.maxLvl; i++) {
      cost5G += GEAR_LEVEL.costGold(selLvl + i);
      cost5D += GEAR_LEVEL.costDust(selLvl + i);
    }
    const showEnh = selW && (isSelEq || weaponEnhanceMode);
    const pv = selW && !showEnh ? previewGearEquip(deity.id, 'weapon', selW.id) : null;

    return (
      <div className="hsr-canopic-grid">
        <section className="hsr-panel hsr-vault-col">
          <div className="hsr-col-head">
            <span>Sacred Armory <em>({ownedW.length})</em></span>
            <button type="button" className="brass-btn gold mini-btn" onClick={() => window.__raBridge?.goBanner('weapons')}>Invoke</button>
          </div>
          <div className="hsr-vault-grid hsr-vault-3">
            {ownedW.length ? ownedW.map((w) => {
              const rec = state.weapons[w.id];
              const holder = holderOfW(w.id);
              return (
                <button
                  key={w.id}
                  type="button"
                  className={`hsr-tile r-${w.rarity} ${selW?.id === w.id ? 'selected' : ''}`}
                  title={`${w.name} Lv.${rec.lvl || 1} R${rec.refine}`}
                  onClick={() => { setSelectedWeaponId(w.id); setWeaponEnhanceMode(owned.weapon === w.id); sfx.cardSelect(); }}
                >
                  <img src={assets[w.art]} alt={w.name} className="hsr-tile-art" />
                  <span className="hsr-tile-scrim" />
                  {w.sigFor === deity.id ? <span className="hsr-tile-sig"><SvgIcon html={starIcon(9)} /> SIG</span> : null}
                  {(rec.dups || 0) > 0 ? <span className="hsr-tile-dups">+{rec.dups}</span> : null}
                  {holder && assets['card_' + holder.id] ? (
                    <span className={`hsr-tile-owner ${holder.id === deity.id ? 'is-self' : ''}`} title={`Equipped on ${holder.name}`}>
                      <img src={assets['card_' + holder.id]} alt={holder.name} />
                    </span>
                  ) : null}
                  <span className="hsr-tile-main">R{rec.refine}</span>
                  <span className="hsr-tile-lvl">+{rec.lvl || 1}</span>
                </button>
              );
            }) : <div className="hsr-empty-vault">No Sacred Weapons owned yet.<br />Click <strong>Invoke</strong> to summon one.</div>}
          </div>
        </section>

        <section className={`hsr-panel hsr-sheet-col ${selW ? `r-${selW.rarity}` : ''}`}>
          {selW ? (
            <>
              <div className="hsr-sheet-head">
                <div className="hsr-sheet-art"><img src={assets[selW.art]} alt={selW.name} /></div>
                <div className="hsr-sheet-title">
                  <div className="hsr-sheet-set">{selW.name}</div>
                  <div className="hsr-sheet-sub">Sacred Weapon • Refine R{selRef}/5</div>
                  <div className="hsr-sheet-stars-row">
                    <SvgIcon html={rarityStarsHtml(selW.rarity, 11)} />
                    <span className="hsr-lvl-pill">Lv.{selLvl} / {GEAR_LEVEL.maxLvl}</span>
                  </div>
                </div>
              </div>
              <div className="hsr-main-stat">
                <span className="hsr-ms-lbl"><SvgIcon html={statIcon('atk', 15)} /> Base Attack</span>
                <strong className="hsr-ms-val">+{wAtk.toLocaleString()}</strong>
              </div>
              <div className="hsr-sub-table">
                <div className="hsr-sub-row"><span className="hsr-sr-lbl"><SvgIcon html={statIcon('hp', 13)} /> Bonus Max HP</span><strong>+{wHp.toLocaleString()}</strong></div>
                <div className="hsr-sub-row"><span className="hsr-sr-lbl">Refinement Tier</span><strong>R{selRef} (+{Math.round((rM - 1) * 100)}%)</strong></div>
                <div className="hsr-sub-row">
                  <span className="hsr-sr-lbl">Stored Duplicates</span>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <strong>{selRec?.dups || 0}</strong>
                    {selRef < 5 && (selRec?.dups || 0) > 0 && (
                      <button
                        type="button"
                        className="brass-btn gold mini-btn"
                        onClick={() => {
                          const bs = calcSekhem(deity.id);
                          const r = refineWeaponDupe(selW.id);
                          if (r) {
                            sfx.insightAscend();
                            onSekhemChange(bs, calcSekhem(deity.id));
                            window.__raBridge?.showToast(`${selW.name} refined to R${r.refine}!`);
                          }
                        }}
                      >
                        Refine → R{selRef + 1}
                      </button>
                    )}
                  </div>
                </div>
              </div>
              <div className="hsr-set-box">
                <div className="hsr-set-head"><span>Weapon Effect</span>{selW.sigFor === deity.id ? <span className="sig-tag"><SvgIcon html={starIcon(9)} /> SIGNATURE</span> : null}</div>
                <div className="hsr-set-line on">{selW.desc}</div>
                {selW.sigDesc ? <div className={`hsr-set-line ${selW.sigFor === deity.id ? 'on' : ''}`}><strong>Sig ({DEITY_MAP[selW.sigFor]?.name.split(',')[0] || ''})</strong> {selW.sigDesc}</div> : null}
              </div>
            </>
          ) : <div className="hsr-empty-vault">Select a weapon to inspect its stats.</div>}
        </section>

        <section className="hsr-panel hsr-work-col">
          {!selW ? <div className="hsr-empty-vault">Invoke a weapon to compare &amp; enhance.</div> : !showEnh ? (
            <>
              <div className="hsr-col-head"><span>{eqW ? 'Compare vs Equipped' : 'Empty Slot Preview'}</span></div>
              <div className={`hsr-sekhem-hero ${!pv ? 'neu' : pv.sekhemDelta > 0 ? 'pos' : pv.sekhemDelta < 0 ? 'neg' : 'neu'}`}>
                <small>SEKHEM IMPACT</small>
                <strong>{pv ? `${pv.sekhemDelta > 0 ? '+' : ''}${pv.sekhemDelta.toLocaleString()}` : '0'}</strong>
                {pv ? <span>{pv.beforeSekhem.toLocaleString()} → {pv.afterSekhem.toLocaleString()}</span> : null}
              </div>
              <div className="hsr-cmp-list">{renderCmpRows(pv)}</div>
              <div className="hsr-work-actions">
                <button
                  type="button"
                  className="brass-btn gold"
                  onClick={() => {
                    const bs = calcSekhem(deity.id);
                    Object.values(state.deities).forEach((x) => { if (x.weapon === selW.id) x.weapon = null; });
                    owned.weapon = selW.id;
                    setWeaponEnhanceMode(false);
                    saveState();
                    sfx.cardSwap();
                    onSekhemChange(bs, calcSekhem(deity.id));
                  }}
                >
                  {selHolder && selHolder.id !== deity.id ? `Swap from ${selHolder.name}` : eqW ? 'Equip & Replace' : 'Equip Weapon'}
                </button>
                <button type="button" className="brass-btn mini-btn" onClick={() => setWeaponEnhanceMode(true)}>Enhance (Lv.{selLvl})</button>
              </div>
            </>
          ) : (
            <>
              <div className="hsr-col-head">
                <span>Enhance Weapon</span>
                {!isSelEq ? <button type="button" className="hsr-link-btn" onClick={() => setWeaponEnhanceMode(false)}>← Compare</button> : <span className="hsr-lvl-mini">Lv.{selLvl}/{GEAR_LEVEL.maxLvl}</span>}
              </div>
              <div className="hsr-enh-preview">
                <div className="hsr-ep-row"><span>ATK (+1 Lv)</span><strong>+{wAtk} {selLvl < GEAR_LEVEL.maxLvl ? <>→ <em>+{Math.round(selW.atk * rM * gMNext)}</em></> : '(MAX)'}</strong></div>
                <div className="hsr-ep-row"><span>HP (+1 Lv)</span><strong>+{wHp} {selLvl < GEAR_LEVEL.maxLvl ? <>→ <em>+{Math.round(selW.hp * rM * gMNext)}</em></> : '(MAX)'}</strong></div>
                {selLvl <= GEAR_LEVEL.maxLvl - 5 ? <div className="hsr-ep-row"><span>ATK (+5 Lv)</span><strong>+{wAtk} → <em>+{Math.round(selW.atk * rM * gM5)}</em></strong></div> : null}
              </div>
              <div className="hsr-work-actions">
                <div className="hsr-enh-btns">
                  <button
                    type="button"
                    className="brass-btn gold"
                    disabled={selLvl >= GEAR_LEVEL.maxLvl || state.gold < cost1G || state.dust < cost1D}
                    onClick={() => {
                      const bs = calcSekhem(deity.id);
                      if (levelUpGear('weapon', selW.id)) { sfx.levelUp(); window.__raBridge?.updateCurrencies(); onSekhemChange(bs, calcSekhem(deity.id)); }
                    }}
                  >
                    {selLvl >= GEAR_LEVEL.maxLvl ? 'MAX LEVEL' : `Enhance +1 (${cost1G}G • ${cost1D}D)`}
                  </button>
                  {selLvl < GEAR_LEVEL.maxLvl ? (
                    <button
                      type="button"
                      className="brass-btn gold mini-btn"
                      disabled={state.gold < cost5G || state.dust < cost5D}
                      onClick={() => {
                        const bs = calcSekhem(deity.id);
                        if (levelUpGearMulti('weapon', selW.id, 5) > 0) { sfx.levelUp(); window.__raBridge?.updateCurrencies(); onSekhemChange(bs, calcSekhem(deity.id)); }
                      }}
                    >
                      +5 ({cost5G}G • {cost5D}D)
                    </button>
                  ) : null}
                </div>
                {isSelEq ? (
                  <button type="button" className="brass-btn mini-btn" onClick={() => { const bs = calcSekhem(deity.id); owned.weapon = null; setWeaponEnhanceMode(false); saveState(); onSekhemChange(bs, calcSekhem(deity.id)); }}>
                    Unequip Weapon
                  </button>
                ) : null}
              </div>
            </>
          )}
        </section>
      </div>
    );
  };

  // ---------------- SCROLL TAB ----------------
  const renderScroll = () => {
    const holderOfS = (sid) => {
      const ent = Object.entries(state.deities).find(([, rec]) => rec.scroll === sid);
      return ent ? { id: ent[0], name: DEITY_MAP[ent[0]]?.name.split(',')[0] } : null;
    };
    const selS = (selectedScrollId && ownedS.find((s) => s.id === selectedScrollId)) || eqS || ownedS[0] || null;
    const isSelEq = !!(selS && owned.scroll === selS.id);
    const selRec = selS ? state.scrolls[selS.id] : null;
    const selLvl = selRec ? (selRec.gearLvl || 1) : 1;
    const selP = selRec ? (selRec.lvl || 1) : 1;
    const selHolder = selS ? holderOfS(selS.id) : null;
    const gM = GEAR_LEVEL.statMult(selLvl);
    const gMNext = GEAR_LEVEL.statMult(Math.min(GEAR_LEVEL.maxLvl, selLvl + 1));
    const gM5 = GEAR_LEVEL.statMult(Math.min(GEAR_LEVEL.maxLvl, selLvl + 5));
    const sHp = Math.round(45 * gM), sAtk = Math.round(8 * gM);
    const cost1G = GEAR_LEVEL.costGold(selLvl), cost1D = GEAR_LEVEL.costDust(selLvl);
    let cost5G = 0, cost5D = 0;
    for (let i = 0; i < 5 && selLvl + i < GEAR_LEVEL.maxLvl; i++) {
      cost5G += GEAR_LEVEL.costGold(selLvl + i);
      cost5D += GEAR_LEVEL.costDust(selLvl + i);
    }
    const showEnh = selS && (isSelEq || scrollEnhanceMode);
    const pv = selS && !showEnh ? previewGearEquip(deity.id, 'scroll', selS.id) : null;

    return (
      <div className="hsr-canopic-grid">
        <section className="hsr-panel hsr-vault-col">
          <div className="hsr-col-head">
            <span>Divine Scrolls <em>({ownedS.length})</em></span>
            <button type="button" className="brass-btn gold mini-btn" onClick={() => window.__raBridge?.goBanner('scrolls')}>Invoke</button>
          </div>
          <div className="hsr-vault-grid hsr-vault-3">
            {ownedS.length ? ownedS.map((s) => {
              const rec = state.scrolls[s.id];
              const holder = holderOfS(s.id);
              return (
                <button
                  key={s.id}
                  type="button"
                  className={`hsr-tile r-${s.rarity} ${selS?.id === s.id ? 'selected' : ''}`}
                  title={`${s.name} Lv.${rec.gearLvl || 1} P${rec.lvl}`}
                  onClick={() => { setSelectedScrollId(s.id); setScrollEnhanceMode(owned.scroll === s.id); sfx.cardSelect(); }}
                >
                  <img src={assets[s.art]} alt={s.name} className="hsr-tile-art" />
                  <span className="hsr-tile-scrim" />
                  {(rec.dups || 0) > 0 ? <span className="hsr-tile-dups">+{rec.dups}</span> : null}
                  {holder && assets['card_' + holder.id] ? (
                    <span className={`hsr-tile-owner ${holder.id === deity.id ? 'is-self' : ''}`} title={`Equipped on ${holder.name}`}>
                      <img src={assets['card_' + holder.id]} alt={holder.name} />
                    </span>
                  ) : null}
                  <span className="hsr-tile-main">P{rec.lvl}</span>
                  <span className="hsr-tile-lvl">+{rec.gearLvl || 1}</span>
                </button>
              );
            }) : <div className="hsr-empty-vault">No Divine Scrolls owned yet.<br />Click <strong>Invoke</strong> to summon one.</div>}
          </div>
        </section>

        <section className={`hsr-panel hsr-sheet-col ${selS ? `r-${selS.rarity}` : ''}`}>
          {selS ? (
            <>
              <div className="hsr-sheet-head">
                <div className="hsr-sheet-art"><img src={assets[selS.art]} alt={selS.name} /></div>
                <div className="hsr-sheet-title">
                  <div className="hsr-sheet-set">{selS.name}</div>
                  <div className="hsr-sheet-sub">Divine Scroll • Blessing P{selP}/5</div>
                  <div className="hsr-sheet-stars-row">
                    <SvgIcon html={rarityStarsHtml(selS.rarity, 11)} />
                    <span className="hsr-lvl-pill">Lv.{selLvl} / {GEAR_LEVEL.maxLvl}</span>
                  </div>
                </div>
              </div>
              <div className="hsr-main-stat"><span className="hsr-ms-lbl"><SvgIcon html={statIcon('hp', 15)} /> Blessing Max HP</span><strong className="hsr-ms-val">+{sHp.toLocaleString()}</strong></div>
              <div className="hsr-sub-table">
                <div className="hsr-sub-row"><span className="hsr-sr-lbl"><SvgIcon html={statIcon('atk', 13)} /> Bonus Attack</span><strong>+{sAtk.toLocaleString()}</strong></div>
                <div className="hsr-sub-row"><span className="hsr-sr-lbl">Blessing Level</span><strong>P{selP} / 5</strong></div>
                <div className="hsr-sub-row">
                  <span className="hsr-sr-lbl">Stored Duplicates</span>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <strong>{selRec?.dups || 0}</strong>
                    {selP < 5 && (selRec?.dups || 0) > 0 && (
                      <button
                        type="button"
                        className="brass-btn gold mini-btn"
                        onClick={() => {
                          const bs = calcSekhem(deity.id);
                          const r = upgradeScrollDupe(selS.id);
                          if (r) {
                            sfx.insightAscend();
                            onSekhemChange(bs, calcSekhem(deity.id));
                            window.__raBridge?.showToast(`${selS.name} upgraded to P${r.lvl}!`);
                          }
                        }}
                      >
                        Upgrade → P{selP + 1}
                      </button>
                    )}
                  </div>
                </div>
              </div>
              <div className="hsr-set-box">
                <div className="hsr-set-head"><span>Combat Blessing</span></div>
                <div className="hsr-set-line on">{selS.desc}</div>
              </div>
            </>
          ) : <div className="hsr-empty-vault">Select a scroll to inspect its blessing.</div>}
        </section>

        <section className="hsr-panel hsr-work-col">
          {!selS ? <div className="hsr-empty-vault">Invoke a scroll to compare &amp; enhance.</div> : !showEnh ? (
            <>
              <div className="hsr-col-head"><span>{eqS ? 'Compare vs Equipped' : 'Empty Slot Preview'}</span></div>
              <div className={`hsr-sekhem-hero ${!pv ? 'neu' : pv.sekhemDelta > 0 ? 'pos' : pv.sekhemDelta < 0 ? 'neg' : 'neu'}`}>
                <small>SEKHEM IMPACT</small>
                <strong>{pv ? `${pv.sekhemDelta > 0 ? '+' : ''}${pv.sekhemDelta.toLocaleString()}` : '0'}</strong>
                {pv ? <span>{pv.beforeSekhem.toLocaleString()} → {pv.afterSekhem.toLocaleString()}</span> : null}
              </div>
              <div className="hsr-cmp-list">{renderCmpRows(pv)}</div>
              <div className="hsr-work-actions">
                <button
                  type="button"
                  className="brass-btn gold"
                  onClick={() => {
                    const bs = calcSekhem(deity.id);
                    Object.values(state.deities).forEach((x) => { if (x.scroll === selS.id) x.scroll = null; });
                    owned.scroll = selS.id;
                    setScrollEnhanceMode(false);
                    saveState();
                    sfx.cardSwap();
                    onSekhemChange(bs, calcSekhem(deity.id));
                  }}
                >
                  {selHolder && selHolder.id !== deity.id ? `Swap from ${selHolder.name}` : eqS ? 'Equip & Replace' : 'Equip Scroll'}
                </button>
                <button type="button" className="brass-btn mini-btn" onClick={() => setScrollEnhanceMode(true)}>Enhance (Lv.{selLvl})</button>
              </div>
            </>
          ) : (
            <>
              <div className="hsr-col-head">
                <span>Enhance Scroll</span>
                {!isSelEq ? <button type="button" className="hsr-link-btn" onClick={() => setScrollEnhanceMode(false)}>← Compare</button> : <span className="hsr-lvl-mini">Lv.{selLvl}/{GEAR_LEVEL.maxLvl}</span>}
              </div>
              <div className="hsr-enh-preview">
                <div className="hsr-ep-row"><span>HP (+1 Lv)</span><strong>+{sHp} {selLvl < GEAR_LEVEL.maxLvl ? <>→ <em>+{Math.round(45 * gMNext)}</em></> : '(MAX)'}</strong></div>
                <div className="hsr-ep-row"><span>ATK (+1 Lv)</span><strong>+{sAtk} {selLvl < GEAR_LEVEL.maxLvl ? <>→ <em>+{Math.round(8 * gMNext)}</em></> : '(MAX)'}</strong></div>
                {selLvl <= GEAR_LEVEL.maxLvl - 5 ? <div className="hsr-ep-row"><span>HP (+5 Lv)</span><strong>+{sHp} → <em>+{Math.round(45 * gM5)}</em></strong></div> : null}
              </div>
              <div className="hsr-work-actions">
                <div className="hsr-enh-btns">
                  <button
                    type="button"
                    className="brass-btn gold"
                    disabled={selLvl >= GEAR_LEVEL.maxLvl || state.gold < cost1G || state.dust < cost1D}
                    onClick={() => {
                      const bs = calcSekhem(deity.id);
                      if (levelUpGear('scroll', selS.id)) { sfx.levelUp(); window.__raBridge?.updateCurrencies(); onSekhemChange(bs, calcSekhem(deity.id)); }
                    }}
                  >
                    {selLvl >= GEAR_LEVEL.maxLvl ? 'MAX LEVEL' : `Enhance +1 (${cost1G}G • ${cost1D}D)`}
                  </button>
                  {selLvl < GEAR_LEVEL.maxLvl ? (
                    <button
                      type="button"
                      className="brass-btn gold mini-btn"
                      disabled={state.gold < cost5G || state.dust < cost5D}
                      onClick={() => {
                        const bs = calcSekhem(deity.id);
                        if (levelUpGearMulti('scroll', selS.id, 5) > 0) { sfx.levelUp(); window.__raBridge?.updateCurrencies(); onSekhemChange(bs, calcSekhem(deity.id)); }
                      }}
                    >
                      +5 ({cost5G}G • {cost5D}D)
                    </button>
                  ) : null}
                </div>
                {isSelEq ? (
                  <button type="button" className="brass-btn mini-btn" onClick={() => { const bs = calcSekhem(deity.id); owned.scroll = null; setScrollEnhanceMode(false); saveState(); onSekhemChange(bs, calcSekhem(deity.id)); }}>
                    Unequip Scroll
                  </button>
                ) : null}
              </div>
            </>
          )}
        </section>
      </div>
    );
  };

  // ---------------- CANOPIC TAB ----------------
  const renderCanopic = () => {
    const holderEntryOf = (uid) => {
      const ent = Object.entries(state.deities).find(([, rec]) => rec.canopics && Object.values(rec.canopics).includes(uid));
      return ent ? { id: ent[0], name: DEITY_MAP[ent[0]]?.name.split(',')[0], card: DEITY_MAP[ent[0]]?.card } : null;
    };
    const selSlotObj = CANOPIC_SLOTS.find((s) => s.id === selectedCanopicSlot) || CANOPIC_SLOTS[0];
    const eqUid = canMap[selSlotObj.id] || null;
    const slotRelicsAll = allRelics.filter((c) => c.slot === selSlotObj.id);
    const slotRelics = canopicSetFilter === 'all' ? slotRelicsAll : slotRelicsAll.filter((c) => c.setId === canopicSetFilter);
    const salvageableCount = slotRelics.filter((r) => !r.locked && !holderEntryOf(r.uid)).length;
    const selRelic = (selectedCanopicUid && slotRelicsAll.find((c) => c.uid === selectedCanopicUid))
      || (eqUid && slotRelicsAll.find((c) => c.uid === eqUid))
      || slotRelics[0] || slotRelicsAll[0] || null;
    const isSelEqHere = !!(selRelic && eqUid === selRelic.uid);
    const selHolder = selRelic ? holderEntryOf(selRelic.uid) : null;
    const selSet = selRelic ? CANOPIC_SET_MAP[selRelic.setId] : null;
    const selStats = selRelic ? calcCanopicStats(selRelic) : null;
    const selLvl = selRelic ? (selRelic.lvl || 1) : 1;
    const targetSetObj = canopicSetFilter !== 'all' ? CANOPIC_SET_MAP[canopicSetFilter] : null;
    const forgeCost = targetSetObj ? 240 : 180;
    const forgeLbl = targetSetObj ? `Forge ${targetSetObj.short} • ${forgeCost}G` : `Forge • ${forgeCost}G`;
    const eqSetCount = selRelic ? Object.values(canMap).filter((u) => u && allRelics.find((x) => x.uid === u)?.setId === selRelic.setId).length : 0;
    const showEnhance = selRelic && (isSelEqHere || canopicEnhanceMode);

    const doEnhance = (steps) => {
      if (!selRelic) return;
      const beforeStats = calcCanopicStats(selRelic);
      const beforeLvl = selRelic.lvl || 1;
      const bs = calcSekhem(deity.id);
      const res = enhanceCanopic(selRelic.uid, steps);
      if (res) {
        sfx.levelUp();
        window.__raBridge?.updateCurrencies();
        onSekhemChange(bs, calcSekhem(deity.id));
        const afterStats = calcCanopicStats(res.relic);
        if (res.unlockedSubs?.length || res.boostedSubs?.length) {
          setUpgradeModal({
            relic: res.relic,
            setInfo: CANOPIC_SET_MAP[res.relic.setId],
            beforeLvl,
            afterLvl: res.relic.lvl,
            beforeStats,
            afterStats,
            unlocked: res.unlockedSubs || [],
            boosted: res.boostedSubs || [],
          });
        }
      }
    };

    const pv = selRelic && !showEnhance ? previewCanopicEquip(deity.id, selRelic.uid) : null;
    const sv = selRelic ? calcCanopicSalvageValue(selRelic) : null;
    const cost1 = calcCanopicEnhanceCost(selLvl);
    const cost3 = calcCanopicEnhanceMultiCost(selLvl, 3);
    const nextMain1 = selRelic ? calcCanopicNextMainVal(selRelic) : 0;
    const lvl3Target = Math.min(15, selLvl + 3);
    const nextMain3 = selRelic ? (selRelic.mainBase || 0.08) * (1 + (lvl3Target - 1) * 0.12) : 0;
    const crosses3 = [3, 6, 9, 12, 15].filter((m) => m > selLvl && m <= lvl3Target);
    const crosses1 = crosses3.includes(selLvl + 1);

    return (
      <div className="hsr-canopic-workshop">
        <div className="hsr-slot-strip">
          {CANOPIC_SLOTS.map((sl) => {
            const r = canMap[sl.id] ? allRelics.find((c) => c.uid === canMap[sl.id]) : null;
            const sInfo = r ? CANOPIC_SET_MAP[r.setId] : null;
            const cs = r ? calcCanopicStats(r) : null;
            const art = r ? pieceArtFor(r.setId, sl.id) : null;
            return (
              <button
                key={sl.id}
                type="button"
                className={`hsr-slot-card ${selectedCanopicSlot === sl.id ? 'active' : ''} ${r ? `r-${r.rarity}` : 'empty'}`}
                style={{ '--jar-col': sInfo?.color || 'rgba(201,154,66,0.45)' }}
                onClick={() => { setSelectedCanopicSlot(sl.id); setSelectedCanopicUid(canMap[sl.id] || null); setCanopicEnhanceMode(false); sfx.cardSelect(); }}
              >
                <span className="hsr-slot-thumb">
                  {art ? <img src={art} alt={sInfo.short} /> : <span className="cj-ico"><SvgIcon html={canopicSlotIcon(sl.id, 18)} /></span>}
                  {r ? <span className="hsr-slot-lvl">+{r.lvl || 1}</span> : null}
                </span>
                <div className="hsr-slot-meta">
                  <small>{sl.name}</small>
                  <strong>{r ? `${STAT_META[cs.mainKey].short} ${fmtStatVal(cs.mainKey, cs.mainVal)}` : 'Empty Slot'}</strong>
                  <span>{r ? sInfo.short : sl.pieceType}</span>
                </div>
              </button>
            );
          })}
        </div>

        <div className="hsr-canopic-grid">
          <section className="hsr-panel hsr-vault-col">
            <div className="hsr-col-head">
              <span>{selSlotObj.name} Vault <em>({slotRelics.length})</em></span>
              <div className="hsr-vault-btns">
                {salvageableCount > 0 ? (
                  <button
                    type="button"
                    className="ci-salvage-bulk"
                    onClick={() => {
                      const res = salvageCanopicsBulk(selectedCanopicSlot, canopicSetFilter);
                      if (res.count > 0) {
                        setSelectedCanopicUid(owned.canopics?.[selectedCanopicSlot] || null);
                        sfx.coin();
                        window.__raBridge?.updateCurrencies();
                        window.__raShowRewardModal?.({
                          kicker: 'CANOPIC SALVAGE',
                          title: `Salvaged ${res.count} Vessel${res.count > 1 ? 's' : ''}`,
                          subtitle: 'Unneeded Canopic vessels have been refined into Gold and Solar Essence.',
                          items: [
                            ...(res.gold ? [{ kind: 'gold', label: 'Solar Gold', amount: res.gold }] : []),
                            ...(res.dust ? [{ kind: 'dust', label: 'Solar Essence', amount: res.dust }] : []),
                          ],
                        });
                      }
                    }}
                  >
                    Salvage ({salvageableCount})
                  </button>
                ) : null}
              </div>
            </div>

            <div className="canopic-set-pills hsr-filter-row">
              <button type="button" className={`canopic-set-pill ${canopicSetFilter === 'all' ? 'active' : ''}`} data-cfilter="all" onClick={() => { setCanopicSetFilter('all'); sfx.cardSelect(); }}>All</button>
              {CANOPIC_SETS.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  className={`canopic-set-pill ${canopicSetFilter === s.id ? 'active' : ''}`}
                  style={{ '--pill-col': s.color }}
                  onClick={() => { setCanopicSetFilter(s.id); sfx.cardSelect(); }}
                >
                  {assets[s.art] ? <img src={assets[s.art]} alt="" /> : null}
                  {s.short}
                </button>
              ))}
            </div>

            <div className="hsr-vault-grid" id="canopicPick">
              {slotRelics.length ? slotRelics.map((r) => {
                const sInfo = CANOPIC_SET_MAP[r.setId];
                const cs = calcCanopicStats(r);
                const holder = holderEntryOf(r.uid);
                const isSel = selRelic && selRelic.uid === r.uid;
                const art = pieceArtFor(r.setId, r.slot);
                return (
                  <button
                    key={r.uid}
                    type="button"
                    className={`hsr-tile r-${r.rarity} ${isSel ? 'selected' : ''}`}
                    style={{ '--jar-col': sInfo.color }}
                    title={`${sInfo.name} +${r.lvl || 1} — ${STAT_META[cs.mainKey].label} ${fmtStatVal(cs.mainKey, cs.mainVal)}`}
                    onClick={() => { setSelectedCanopicUid(r.uid); setCanopicEnhanceMode(eqUid === r.uid); sfx.cardSelect(); }}
                  >
                    {art ? <img src={art} alt={sInfo.short} className="hsr-tile-art" /> : null}
                    <span className="hsr-tile-scrim" />
                    {r.locked ? <span className="hsr-tile-lock"><SvgIcon html={lockIcon(true, 11)} /></span> : null}
                    {holder && assets['card_' + holder.id] ? (
                      <span className={`hsr-tile-owner ${holder.id === deity.id ? 'is-self' : ''}`} title={`Equipped on ${holder.name}`}>
                        <img src={assets['card_' + holder.id]} alt={holder.name} />
                      </span>
                    ) : null}
                    <span className="hsr-tile-main">{STAT_META[cs.mainKey].short}</span>
                    <span className="hsr-tile-lvl">+{r.lvl || 1}</span>
                  </button>
                );
              }) : <div className="hsr-empty-vault">No {targetSetObj ? `${targetSetObj.short} ` : ''}{selSlotObj.name} vessels.<br />Click <strong>{forgeLbl}</strong> to create one.</div>}
            </div>
          </section>

          <section className={`hsr-panel hsr-sheet-col ${selRelic ? `r-${selRelic.rarity}` : ''}`} style={{ '--jar-col': selSet?.color }}>
            {selRelic ? (
              <>
                <div className="hsr-sheet-head">
                  <div className="hsr-sheet-art">
                    {pieceArtFor(selRelic.setId, selRelic.slot)
                      ? <img src={pieceArtFor(selRelic.setId, selRelic.slot)} alt={selSet.short} />
                      : <SvgIcon html={canopicSlotIcon(selRelic.slot, 30)} />}
                  </div>
                  <div className="hsr-sheet-title">
                    <div className="hsr-sheet-set">{selSet.name}</div>
                    <div className="hsr-sheet-sub">{selSlotObj.name} • {selSlotObj.pieceType}</div>
                    <div className="hsr-sheet-stars-row">
                      <SvgIcon html={rarityStarsHtml(selRelic.rarity, 11)} />
                      <span className="hsr-lvl-pill">+{selLvl} / 15</span>
                      <button
                        type="button"
                        className={`ci-mini-btn ${selRelic.locked ? 'is-locked' : ''}`}
                        title={selRelic.locked ? 'Unlock vessel' : 'Lock vessel (protects from salvage)'}
                        onClick={() => {
                          const locked = toggleLockCanopic(selRelic.uid);
                          sfx.cardSelect();
                          window.__raBridge?.showToast(locked ? 'Vessel locked (protected from salvage).' : 'Vessel unlocked.');
                        }}
                      >
                        <SvgIcon html={lockIcon(!!selRelic.locked, 12)} />
                      </button>
                    </div>
                  </div>
                </div>

                <div className="hsr-main-stat" title={STAT_META[selStats.mainKey]?.desc || ''}>
                  <span className="hsr-ms-lbl"><SvgIcon html={statIcon(selStats.mainKey, 15)} /> {STAT_META[selStats.mainKey].label}</span>
                  <strong className="hsr-ms-val">{fmtStatVal(selStats.mainKey, selStats.mainVal)}</strong>
                </div>

                <div className="hsr-sub-table">
                  <div className="hsr-sub-cap">SUB-STATS <span>{selStats.subs.length}/4</span></div>
                  {[0, 1, 2, 3].map((idx) => {
                    const sb = selStats.subs[idx];
                    if (!sb) {
                      return <div key={idx} className="hsr-sub-row empty"><span>Unlocks at milestone Lv.{idx === 2 ? 3 : 6}</span><span>—</span></div>;
                    }
                    const rolls = selRelic.subs[idx]?.rolls || 0;
                    return (
                      <div key={sb.key} className="hsr-sub-row" title={STAT_META[sb.key]?.desc || ''}>
                        <span className="hsr-sr-lbl"><SvgIcon html={statIcon(sb.key, 12)} /> {STAT_META[sb.key].label}</span>
                        <span className="hsr-sr-right">
                          {rolls > 0 ? <em className="hsr-roll-tag">+{rolls}</em> : null}
                          <strong>{fmtStatVal(sb.key, sb.val)}</strong>
                        </span>
                      </div>
                    );
                  })}
                </div>

                <div className="hsr-set-box">
                  <div className="hsr-set-preview-row">
                    {assets[selSet.art] ? <img src={assets[selSet.art]} alt={`${selSet.short} Set`} className="hsr-set-preview-img" /> : null}
                    <div className="hsr-set-preview-meta">
                      <div className="hsr-set-head">
                        <span>Set Preview: {selSet.short}</span>
                        <span className={`hsr-set-cnt ${eqSetCount >= 2 ? 'on' : ''}`}>{eqSetCount}/4</span>
                      </div>
                      <div className={`hsr-set-line ${eqSetCount >= 2 ? 'on' : ''}`}><strong>2-Pc</strong> {selSet.bonus2}</div>
                      <div className={`hsr-set-line ${eqSetCount >= 4 ? 'on' : ''}`}><strong>4-Pc</strong> {selSet.bonus4}</div>
                    </div>
                  </div>
                </div>
              </>
            ) : <div className="hsr-empty-vault">Select or forge a <strong>{selSlotObj.name}</strong> vessel to inspect its stats.</div>}
          </section>

          <section className="hsr-panel hsr-work-col">
            {!selRelic ? <div className="hsr-empty-vault">Equip or forge a vessel to compare &amp; enhance.</div> : !showEnhance ? (
              <>
                <div className="hsr-col-head"><span>{eqUid ? 'Compare vs Equipped' : 'Empty Slot Preview'}</span></div>
                <div className={`hsr-sekhem-hero ${!pv ? 'neu' : pv.sekhemDelta > 0 ? 'pos' : pv.sekhemDelta < 0 ? 'neg' : 'neu'}`}>
                  <small>SEKHEM IMPACT</small>
                  <strong>{pv ? `${pv.sekhemDelta > 0 ? '+' : ''}${pv.sekhemDelta.toLocaleString()}` : '0'}</strong>
                  {pv ? <span>{pv.beforeSekhem.toLocaleString()} → {pv.afterSekhem.toLocaleString()}</span> : null}
                </div>
                <div className="hsr-cmp-list">{renderCmpRows(pv)}</div>
                {pv && (pv.gainedSets.length || pv.lostSets.length) ? (
                  <div className="hsr-set-shifts">
                    {pv.gainedSets.map((s) => <span key={`g_${s.id}`} className="cds-pill pos">+ {s.short} ({s.tier}pc)</span>)}
                    {pv.lostSets.map((s) => <span key={`l_${s.id}`} className="cds-pill neg">- {s.short} ({s.tier}pc)</span>)}
                  </div>
                ) : null}
                <div className="hsr-work-actions">
                  <button
                    type="button"
                    className="brass-btn gold"
                    onClick={() => {
                      const bs = calcSekhem(deity.id);
                      if (equipCanopic(deity.id, selRelic.uid)) { setCanopicEnhanceMode(false); sfx.cardSwap(); onSekhemChange(bs, calcSekhem(deity.id)); }
                    }}
                  >
                    {selHolder && selHolder.id !== deity.id ? `Swap from ${selHolder.name}` : eqUid ? 'Equip & Replace' : 'Equip Vessel'}
                  </button>
                  <div className="hsr-work-subbtns">
                    <button type="button" className="brass-btn mini-btn" onClick={() => setCanopicEnhanceMode(true)}>Enhance (+{selLvl})</button>
                    {!selHolder && !selRelic.locked ? (
                      <button
                        type="button"
                        className="brass-btn mini-btn is-salvage-btn"
                        onClick={() => {
                          const val = salvageCanopic(selRelic.uid);
                          if (val) {
                            setSelectedCanopicUid(owned.canopics?.[selectedCanopicSlot] || null);
                            sfx.coin();
                            window.__raBridge?.updateCurrencies();
                            window.__raShowRewardModal?.({
                              kicker: 'CANOPIC SALVAGE',
                              title: 'Vessel Salvaged',
                              subtitle: 'The Canopic vessel has been refined into Gold and Solar Essence.',
                              items: [
                                ...(val.gold ? [{ kind: 'gold', label: 'Solar Gold', amount: val.gold }] : []),
                                ...(val.dust ? [{ kind: 'dust', label: 'Solar Essence', amount: val.dust }] : []),
                              ],
                            });
                          }
                        }}
                      >
                        <SvgIcon html={salvageIcon(11)} /> Salvage (+{sv.gold}G • {sv.dust}D)
                      </button>
                    ) : null}
                  </div>
                </div>
              </>
            ) : (
              <>
                <div className="hsr-col-head">
                  <span>Enhance Vessel</span>
                  {!isSelEqHere ? <button type="button" className="hsr-link-btn" onClick={() => setCanopicEnhanceMode(false)}>← Compare</button> : <span className="hsr-lvl-mini">Lv.{selLvl}/15</span>}
                </div>
                <div className="hsr-milestone-track">
                  {[3, 6, 9, 12, 15].map((m) => {
                    const done = selLvl >= m;
                    const next = !done && m === [3, 6, 9, 12, 15].find((x) => x > selLvl);
                    return <div key={m} className={`hsr-ms-node ${done ? 'done' : ''} ${next ? 'next' : ''}`}><span className="hsr-ms-dot" /><small>Lv.{m}</small></div>;
                  })}
                </div>
                <div className="hsr-enh-preview">
                  <div className="hsr-ep-row"><span>{STAT_META[selStats.mainKey].short} (+1 Lv)</span><strong>{fmtStatVal(selStats.mainKey, selStats.mainVal)} {selLvl < 15 ? <>→ <em>{fmtStatVal(selStats.mainKey, nextMain1)}</em></> : '(MAX)'}</strong></div>
                  {selLvl <= 12 ? <div className="hsr-ep-row"><span>{STAT_META[selStats.mainKey].short} (+3 Lv)</span><strong>{fmtStatVal(selStats.mainKey, selStats.mainVal)} → <em>{fmtStatVal(selStats.mainKey, nextMain3)}</em></strong></div> : null}
                </div>
                <div className={`hsr-milestone-alert ${crosses3.length ? '' : 'muted'}`}>
                  {crosses3.length
                    ? <>★ {crosses1 ? `Lv.${selLvl + 1}` : `Lv.${crosses3[0]}`} triggers a <strong>{selStats.subs.length < 4 ? 'new sub-stat unlock' : 'sub-stat upgrade roll'}</strong>!</>
                    : selLvl >= 15 ? 'All enhancement milestones reached.' : 'Next sub-stat roll unlocks every 3 levels.'}
                </div>
                <div className="hsr-work-actions">
                  <div className="hsr-enh-btns">
                    <button type="button" className="brass-btn gold" disabled={selLvl >= 15 || state.gold < cost1.gold || state.dust < cost1.dust} onClick={() => doEnhance(1)}>
                      {selLvl >= 15 ? 'MAX LEVEL' : `Enhance +1 (${cost1.gold}G • ${cost1.dust}D)`}
                    </button>
                    {selLvl <= 12 ? (
                      <button type="button" className="brass-btn gold mini-btn" disabled={state.gold < cost3.gold || state.dust < cost3.dust} onClick={() => doEnhance(3)}>
                        +3 ({cost3.gold}G • {cost3.dust}D)
                      </button>
                    ) : null}
                  </div>
                  <div className="hsr-work-subbtns">
                    {isSelEqHere ? (
                      <button type="button" className="brass-btn mini-btn" onClick={() => { const bs = calcSekhem(deity.id); if (unequipCanopic(deity.id, selectedCanopicSlot)) { setCanopicEnhanceMode(false); onSekhemChange(bs, calcSekhem(deity.id)); } }}>
                        Unequip Vessel
                      </button>
                    ) : (
                      <button type="button" className="brass-btn mini-btn" onClick={() => { const bs = calcSekhem(deity.id); if (equipCanopic(deity.id, selRelic.uid)) { setCanopicEnhanceMode(false); sfx.cardSwap(); onSekhemChange(bs, calcSekhem(deity.id)); } }}>
                        Equip Vessel
                      </button>
                    )}
                  </div>
                </div>
              </>
            )}
          </section>
        </div>
      </div>
    );
  };

  return (
    <div className="arsenal-drawer canopic-wide">
      <div className="arsenal-drawer-top">
        <div className="arsenal-tabs" role="tablist" aria-label="Arsenal Category">
          {['weapon', 'scroll', 'canopic'].map((t) => (
            <button key={t} type="button" className={`arsenal-tab ${arsenalTab === t ? 'active' : ''}`} onClick={() => { setArsenalTab(t); sfx.cardSelect(); }}>
              {t[0].toUpperCase() + t.slice(1)}
            </button>
          ))}
        </div>
        <div className="arsenal-top-right">
          {arsenalTab === 'canopic' && (
            <>
              {st.activeSets?.length ? (
                <div className="set-pill-row compact">
                  {st.activeSets.map((as) => (
                    <span key={as.id} className="set-pill" style={{ '--set-col': as.color }} title={`2pc: ${as.bonus2}${as.count >= 4 ? ` | 4pc: ${as.bonus4}` : ''}`}>
                      {as.short} {as.count >= 4 ? '4pc' : '2pc'}
                    </span>
                  ))}
                </div>
              ) : <span className="set-empty-hint inline">No Active Set</span>}
              <button
                type="button"
                className="brass-btn mini-btn"
                onClick={() => {
                  const res = autoEquipCanopics(deity.id);
                  if (res.changed) {
                    setSelectedCanopicUid(owned.canopics?.[selectedCanopicSlot] || null);
                    sfx.levelUp();
                    onSekhemChange(res.beforeSekhem, res.afterSekhem);
                    window.__raBridge?.showToast(`Auto-Equipped optimal vessels (${res.afterSekhem >= res.beforeSekhem ? '+' : ''}${res.afterSekhem - res.beforeSekhem} Sekhem)`);
                  } else {
                    window.__raBridge?.showToast('Optimal available vessels are already equipped.');
                  }
                }}
              >
                Auto-Equip
              </button>
              <button
                type="button"
                className="hsr-pill-btn"
                onClick={() => window.__raBridge?.openCryptForSet?.(targetSetObj ? targetSetObj.id : 'horus')}
              >
                Farm Crypt →
              </button>
            </>
          )}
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
      </div>

      {arsenalTab === 'weapon' ? renderWeapon() : arsenalTab === 'scroll' ? renderScroll() : renderCanopic()}

      <TempleModal
        open={!!upgradeModal}
        onClose={() => setUpgradeModal(null)}
        kicker="CANOPIC ASCENSION"
        title={upgradeModal ? `${upgradeModal.setInfo?.name || 'Vessel'} • Lv.${upgradeModal.beforeLvl} → Lv.${upgradeModal.afterLvl}` : ''}
        size="sm"
        footer={
          <button type="button" className="brass-btn gold" onClick={() => setUpgradeModal(null)}>Confirm</button>
        }
      >
        {upgradeModal && (
          <div className="canopic-up-sheet">
            <div className="canopic-up-main">
              <span>{STAT_META[upgradeModal.afterStats.mainKey].label}</span>
              <div>
                <small>{fmtStatVal(upgradeModal.beforeStats.mainKey, upgradeModal.beforeStats.mainVal)}</small>
                <span className="amber-arrow">→</span>
                <strong>{fmtStatVal(upgradeModal.afterStats.mainKey, upgradeModal.afterStats.mainVal)}</strong>
              </div>
            </div>
            <div className="micro-label" style={{ marginTop: 10 }}>SUB-STATS</div>
            <div className="canopic-up-subs">
              {upgradeModal.afterStats.subs.map((sub) => {
                const isNew = upgradeModal.unlocked.includes(sub.key);
                const isBoosted = upgradeModal.boosted.includes(sub.key);
                const prevSub = upgradeModal.beforeStats.subs.find((x) => x.key === sub.key);
                return (
                  <div key={sub.key} className={`canopic-up-row ${isNew ? 'is-new' : isBoosted ? 'is-boosted' : ''}`}>
                    <span className="cus-lbl">
                      {STAT_META[sub.key].label}
                      {isNew && <em className="cus-tag new">NEW</em>}
                      {isBoosted && <em className="cus-tag up">▲ UP</em>}
                    </span>
                    <div className="cus-vals">
                      {prevSub && isBoosted && <small>{fmtStatVal(sub.key, prevSub.val)} → </small>}
                      <strong>{fmtStatVal(sub.key, sub.val)}</strong>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </TempleModal>
    </div>
  );
}
