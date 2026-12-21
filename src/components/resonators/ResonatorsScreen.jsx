'use client';

import { useEffect, useState } from 'react';
import { DEITIES, DEITY_MAP, ELEMENTS } from '../../data/gameData';
import { state, calcSekhem } from '../../core/state';
import { useGame } from '../../context/GameContext';
import { sfx } from '../../audio/sound';
import { elementIcon, sekhemIcon } from '../../ui/icons';
import SvgIcon from './SvgIcon';
import OverviewTab from './OverviewTab';
import PyramidTab from './PyramidTab';
import IncantationsTab from './IncantationsTab';
import ArsenalTab from './ArsenalTab';

export default function ResonatorsScreen() {
  const { assets, refresh } = useGame();
  const [subTab, setSubTab] = useState('overview');
  const [arsenalTab, setArsenalTab] = useState('weapon');
  const [selectedCanopicSlot, setSelectedCanopicSlot] = useState('imsety');
  const [cleanView, setCleanView] = useState(false);
  const [sekhemPop, setSekhemPop] = useState(null);

  const ownedDeities = DEITIES.filter((d) => !!state.deities[d.id]);
  const selectedId = (DEITY_MAP[state.selectedDeity] && state.deities[state.selectedDeity])
    ? state.selectedDeity
    : (ownedDeities[0]?.id || DEITIES[0].id);
  const deity = DEITY_MAP[selectedId];
  const owned = state.deities[deity.id] || null;
  const el = ELEMENTS[deity.element];
  const ownedCount = ownedDeities.length;
  const canFeedCount = owned && (owned.pyramidTier || 0) < 5 ? (owned.dups || 0) : 0;
  const splashUrl = assets['splash_' + deity.id] || assets['card_' + deity.id];

  useEffect(() => {
    const screen = document.getElementById('screen-roster');
    const qnav = document.getElementById('quickNav');
    if (screen) screen.style.setProperty('--deity-accent', el.color);
    if (screen) screen.classList.toggle('clean-view', cleanView);
    if (qnav) qnav.classList.toggle('art-hidden', cleanView);
  }, [el.color, cleanView]);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape' && cleanView) setCleanView(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [cleanView]);

  const handleSekhemChange = (before, after) => {
    const diff = after - before;
    if (diff) {
      const id = Date.now();
      setSekhemPop({ diff, id });
      setTimeout(() => setSekhemPop((p) => (p?.id === id ? null : p)), 1250);
      window.__raBridge?.showToast(`Sekhem ${diff > 0 ? '+' : ''}${diff.toLocaleString()} (Now ${after.toLocaleString()})`);
    }
    refresh();
  };

  const handleSelectDeity = (id) => {
    state.selectedDeity = id;
    sfx.cardSelect();
    refresh();
  };

  const handleJumpGear = (tab, slotId) => {
    setSubTab('gear');
    if (tab) setArsenalTab(tab);
    if (slotId) setSelectedCanopicSlot(slotId);
  };

  return (
    <>
      <div
        className="roster-backdrop"
        id="rosterBackdrop"
        style={{ backgroundImage: `url(${splashUrl})` }}
      />
      <div className="roster-backdrop-veil" />

      <button
        className="nav-chip art-view-fab"
        id="btnToggleCleanRoster"
        type="button"
        title="Inspect full artwork (hide UI)"
        onClick={() => setCleanView(true)}
      >
        <svg className="ra-ico ui-ico eye" viewBox="0 0 24 24" width="14" height="14" fill="none" aria-hidden="true">
          <path d="M2.2 12s3.7-6 9.8-6 9.8 6 9.8 6-3.7 6-9.8 6-9.8-6-9.8-6z" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
          <circle cx="12" cy="12" r="2.7" stroke="currentColor" strokeWidth="1.6" />
          <circle cx="12" cy="12" r="1.05" fill="currentColor" />
        </svg>
        <span>Art View</span>
      </button>
      <button
        className="exit-art-pill"
        id="btnExitCleanRoster"
        type="button"
        onClick={() => setCleanView(false)}
      >
        Exit Art View (Esc)
      </button>

      <div className="roster-layout">
        <aside className="roster-list">
          <div className="roster-rail-head">
            <span className="micro-label">NETJER</span>
            <span className="roster-owned-count" id="rosterOwnedCount">{ownedCount} / {DEITIES.length}</span>
          </div>
          <div id="rosterList" className="roster-items">
            {ownedDeities.map((d) => {
              const o = state.deities[d.id];
              const dEl = ELEMENTS[d.element];
              const sek = o ? calcSekhem(d.id) : 0;
              const hasDupe = o && (o.dups || 0) > 0 && (o.pyramidTier || 0) < 5;
              return (
                <div
                  key={d.id}
                  className={`deity-row r-${d.rarity} ${selectedId === d.id ? 'selected' : ''} ${o ? '' : 'locked'}`}
                  onClick={() => handleSelectDeity(d.id)}
                >
                  <img src={assets['card_' + d.id]} alt={d.name} />
                  <div className="deity-row-body">
                    <div className="roster-row-name">{d.name.split(',')[0]}</div>
                    <div className="roster-row-sub">
                      <SvgIcon html={elementIcon(d.element, 12)} />
                      <span style={{ color: dEl.color }}>{dEl.label}</span>
                      <i className="rrs-dot" />
                      <span>{o ? `Lv.${o.lvl}${o.insight ? ` I${o.insight}` : ''}` : 'Locked'}</span>
                    </div>
                  </div>
                  <div className="deity-row-end">
                    {o ? <div className="roster-row-sekhem"><SvgIcon html={sekhemIcon(11)} /> {sek.toLocaleString()}</div> : null}
                    {hasDupe ? <span className="dupe-pip" title={`${o.dups} Duplicate Cartouche(s) ready to feed`}>+{o.dups}</span> : null}
                  </div>
                </div>
              );
            })}
          </div>
        </aside>

        <div className="deity-stage" id="deityDetail">
          <div className="subtab-bar">
            <button type="button" className={`subtab-btn ${subTab === 'overview' ? 'active' : ''}`} onClick={() => setSubTab('overview')}>Overview</button>
            <button type="button" className={`subtab-btn ${subTab === 'pyramid' ? 'active' : ''}`} onClick={() => setSubTab('pyramid')}>
              Pyramid{canFeedCount > 0 ? <span className="tab-badge">{canFeedCount}</span> : null}
            </button>
            <button type="button" className={`subtab-btn ${subTab === 'cards' ? 'active' : ''}`} onClick={() => setSubTab('cards')}>Incantations</button>
            <button type="button" className={`subtab-btn ${subTab === 'gear' ? 'active' : ''}`} onClick={() => setSubTab('gear')}>Arsenal</button>
          </div>

          {subTab === 'overview' && (
            <OverviewTab
              deity={deity}
              owned={owned}
              assets={assets}
              sekhemPop={sekhemPop}
              onSekhemChange={handleSekhemChange}
              onJumpPyramid={() => setSubTab('pyramid')}
              onJumpGear={handleJumpGear}
              onGoConvene={() => window.__raBridge?.openScreen('summon')}
            />
          )}
          {subTab === 'pyramid' && (
            <PyramidTab
              deity={deity}
              owned={owned}
              sekhemPop={sekhemPop}
              onSekhemChange={handleSekhemChange}
              onGoConvene={() => window.__raBridge?.openScreen('summon')}
            />
          )}
          {subTab === 'cards' && <IncantationsTab deity={deity} assets={assets} />}
          {subTab === 'gear' && (
            <ArsenalTab
              deity={deity}
              owned={owned}
              assets={assets}
              arsenalTab={arsenalTab}
              setArsenalTab={setArsenalTab}
              selectedCanopicSlot={selectedCanopicSlot}
              setSelectedCanopicSlot={setSelectedCanopicSlot}
              sekhemPop={sekhemPop}
              onSekhemChange={handleSekhemChange}
              onGoConvene={() => window.__raBridge?.openScreen('summon')}
            />
          )}
        </div>
      </div>
    </>
  );
}
