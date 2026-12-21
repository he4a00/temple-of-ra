'use client';

import { useEffect, useRef } from 'react';
import { useAuth, SignInButton, UserButton } from '@clerk/nextjs';
import { state, loadState, saveState, onStateChange, calcSquadSekhem, SAVE_KEY } from '../core/state';

const HAS_CLERK = !!process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY;

function ActiveCloudSync() {
  const { isLoaded, isSignedIn, userId } = useAuth();
  const hydratedRef = useRef(false);
  const timerRef = useRef(null);

  // Pull cloud save on sign-in (or migrate Guest localStorage save upward on first sign-in)
  useEffect(() => {
    if (typeof window !== 'undefined') window.__raSignedIn = !!(isLoaded && isSignedIn && userId);
    if (!isLoaded || !isSignedIn || !userId) {
      hydratedRef.current = false;
      return;
    }
    // Skip Welcome/Title screen automatically on refresh when already signed in
    const skipTitle = () => {
      if (document.getElementById('screen-title')?.classList.contains('show')) {
        window.__raBridge?.openScreen?.('hub');
      }
    };
    skipTitle();
    const skipTimer = setTimeout(skipTitle, 180);
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch('/api/save');
        if (!res.ok || cancelled) return;
        const data = await res.json();
        if (data?.save && typeof data.save === 'object' && data.save.deities) {
          localStorage.setItem(SAVE_KEY, JSON.stringify(data.save));
          loadState();
          saveState();
        } else {
          // First-time cloud sync: upload current Guest save
          await fetch('/api/save', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ state, squadSekhem: calcSquadSekhem() }),
          });
        }
        hydratedRef.current = true;
      } catch {
        // Offline / fallback to localStorage
      }
    })();
    return () => { cancelled = true; clearTimeout(skipTimer); };
  }, [isLoaded, isSignedIn, userId]);

  // Debounced auto-sync to Neon Postgres whenever state changes
  useEffect(() => {
    if (!isSignedIn) return;
    const unsub = onStateChange(() => {
      if (!hydratedRef.current) return;
      clearTimeout(timerRef.current);
      timerRef.current = setTimeout(() => {
        fetch('/api/save', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ state, squadSekhem: calcSquadSekhem() }),
        }).catch(() => {});
      }, 1500);
    });
    return () => {
      unsub();
      clearTimeout(timerRef.current);
    };
  }, [isSignedIn]);

  return null;
}

export function CloudSyncManager() {
  if (!HAS_CLERK) return null;
  return <ActiveCloudSync />;
}

function ActiveAccountBadge() {
  const { isLoaded, isSignedIn } = useAuth();
  if (!isLoaded) return null;
  if (isSignedIn) {
    return (
      <div className="cloud-auth-pill is-synced" title="Cloud Save Active (Neon Postgres)">
        <span className="cloud-dot" />
        <span>Cloud</span>
        <UserButton />
      </div>
    );
  }
  return (
    <SignInButton mode="modal">
      <button type="button" className="nav-chip cloud-signin-btn" title="Sign in to sync your save across devices">
        Sign In • Cloud Save
      </button>
    </SignInButton>
  );
}

export function AccountBadge() {
  if (!HAS_CLERK) {
    return (
      <span className="cloud-auth-pill is-guest" title="Playing as Guest (Local Save)">
        Guest Mode
      </span>
    );
  }
  return <ActiveAccountBadge />;
}
