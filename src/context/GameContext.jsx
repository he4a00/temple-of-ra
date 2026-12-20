'use client';

import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { ASSETS } from '../data/assets';
import { onStateChange, state } from '../core/state';

const GameContext = createContext(null);
const listeners = new Set();

export function notifyGameStateChange() {
  listeners.forEach((fn) => {
    try {
      fn();
    } catch {
      // Ignore individual subscriber errors
    }
  });
}

export function GameProvider({ children }) {
  const [version, setVersion] = useState(0);

  const refresh = useCallback(() => {
    setVersion((v) => v + 1);
  }, []);

  useEffect(() => {
    listeners.add(refresh);
    const unsubState = onStateChange(refresh);
    if (typeof window !== 'undefined') window.__raNotifyState = refresh;
    return () => {
      listeners.delete(refresh);
      unsubState();
    };
  }, [refresh]);

  return (
    <GameContext.Provider value={{ state, version, refresh, assets: ASSETS }}>
      {children}
    </GameContext.Provider>
  );
}

export function useGame() {
  const ctx = useContext(GameContext);
  if (!ctx) throw new Error('useGame must be used inside <GameProvider>');
  return ctx;
}
