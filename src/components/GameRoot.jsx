'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { GameProvider } from '../context/GameContext';
import { ASSETS } from '../data/assets';
import { LEGACY_SHELL_HTML } from './legacyShellHtml';
import ResonatorsScreen from './resonators/ResonatorsScreen';
import ExchangeScreen from './screens/ExchangeScreen';
import DecreesScreen from './screens/DecreesScreen';
import TrialsScreen from './screens/TrialsScreen';
import LabyrinthScreen from './screens/LabyrinthScreen';
import SanctuaryScreen from './screens/SanctuaryScreen';
import CampaignScreen from './screens/CampaignScreen';
import SummonScreen from './screens/SummonScreen';
import BattleScreen from './screens/BattleScreen';
import { CloudSyncManager } from './CloudSync';
import GlobalRewardModal from './ui/GlobalRewardModal';
import DailyLoginModal from './ui/DailyLoginModal';

let shellInjected = false;
let hasBooted = false;

function GameShell() {
  const hostRef = useRef(null);
  const [portals, setPortals] = useState({
    hub: null, map: null, battle: null, summon: null, roster: null, shop: null, quests: null, trials: null, labyrinth: null,
  });

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    if (!shellInjected) {
      shellInjected = true;
      window.__raReactHub = true;
      window.__raReactMap = true;
      window.__raReactSummon = true;
      window.__raReactRoster = true;
      window.__raReactShop = true;
      window.__raReactQuests = true;
      window.__raReactTrials = true;
      window.__raReactLabyrinth = true;
      host.innerHTML = LEGACY_SHELL_HTML;
      ['screen-hub', 'screen-map', 'screen-battle', 'screen-summon', 'screen-roster', 'screen-shop', 'screen-quests', 'screen-trials', 'screen-labyrinth']
        .forEach((id) => {
          const el = document.getElementById(id);
          if (el) el.innerHTML = '';
        });
    }
    setPortals({
      hub: document.getElementById('screen-hub'),
      map: document.getElementById('screen-map'),
      battle: document.getElementById('screen-battle'),
      summon: document.getElementById('screen-summon'),
      roster: document.getElementById('screen-roster'),
      shop: document.getElementById('screen-shop'),
      quests: document.getElementById('screen-quests'),
      trials: document.getElementById('screen-trials'),
      labyrinth: document.getElementById('screen-labyrinth'),
    });
  }, []);

  const handleBattleMounted = useCallback(() => {
    if (hasBooted) return;
    hasBooted = true;
    import('../ui/app.js').then(({ bootApp }) => {
      bootApp(ASSETS);
    });
  }, []);

  return (
    <>
      <CloudSyncManager />
      <DailyLoginModal />
      <GlobalRewardModal />
      <div ref={hostRef} className="next-game-host" style={{ width: '100%', height: '100%' }} />
      {portals.hub ? createPortal(<SanctuaryScreen />, portals.hub) : null}
      {portals.map ? createPortal(<CampaignScreen />, portals.map) : null}
      {portals.battle ? createPortal(<BattleScreen onMounted={handleBattleMounted} />, portals.battle) : null}
      {portals.summon ? createPortal(<SummonScreen />, portals.summon) : null}
      {portals.roster ? createPortal(<ResonatorsScreen />, portals.roster) : null}
      {portals.shop ? createPortal(<ExchangeScreen />, portals.shop) : null}
      {portals.quests ? createPortal(<DecreesScreen />, portals.quests) : null}
      {portals.trials ? createPortal(<TrialsScreen />, portals.trials) : null}
      {portals.labyrinth ? createPortal(<LabyrinthScreen />, portals.labyrinth) : null}
    </>
  );
}

export default function GameRoot() {
  return (
    <GameProvider>
      <GameShell />
    </GameProvider>
  );
}
