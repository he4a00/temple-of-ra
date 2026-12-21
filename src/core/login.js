// Daily Login Bonus — Cumulative UTC Day Tracking & Claim Logic
import { state, loadState, saveState, grantDeityCopy, SAVE_KEY } from './state.js';
import { WELCOME_TRACK, WEEKLY_TRACK, getUtcDayKey } from '../data/loginData.js';
import { DEITY_MAP } from '../data/gameData.js';

export function ensureLoginBonusState(st = state) {
  if (!st.loginBonus || typeof st.loginBonus !== 'object') {
    st.loginBonus = {
      welcomeClaimedDays: 0,
      welcomeLastDay: null,
      weeklyClaimedDays: 0,
      weeklyLastDay: null,
      lastPopupDay: null,
    };
  }
  return st.loginBonus;
}

export function canClaimTrackToday(trackId, st = state, today = getUtcDayKey()) {
  const lb = ensureLoginBonusState(st);
  if (trackId === 'welcome') {
    if ((lb.welcomeClaimedDays || 0) >= 7) return false;
    return lb.welcomeLastDay !== today;
  }
  if (trackId === 'weekly') {
    return lb.weeklyLastDay !== today;
  }
  return false;
}

export function hasAnyLoginClaimable(st = state, today = getUtcDayKey()) {
  return canClaimTrackToday('welcome', st, today) || canClaimTrackToday('weekly', st, today);
}

export function shouldAutoPopupLogin(st = state, today = getUtcDayKey()) {
  const lb = ensureLoginBonusState(st);
  if (lb.lastPopupDay === today) return false;
  return hasAnyLoginClaimable(st, today);
}

export function markLoginPopupSeen(st = state, today = getUtcDayKey()) {
  const lb = ensureLoginBonusState(st);
  lb.lastPopupDay = today;
  saveState();
}

export function applyLoginRewardToState(st, trackId, chosenDeityId = null, today = getUtcDayKey()) {
  const lb = ensureLoginBonusState(st);
  if (!canClaimTrackToday(trackId, st, today)) {
    return { ok: false, msg: 'Already claimed today.' };
  }

  let dayIdx = 0;
  let dayDef = null;
  if (trackId === 'welcome') {
    dayIdx = lb.welcomeClaimedDays || 0;
    dayDef = WELCOME_TRACK[dayIdx];
    if (!dayDef) return { ok: false, msg: 'Welcome track already completed.' };
    if (dayDef.selectorOptions && !dayDef.selectorOptions.includes(chosenDeityId)) {
      return { ok: false, msg: 'Please choose Bastet or Horus first.' };
    }
    lb.welcomeClaimedDays = dayIdx + 1;
    lb.welcomeLastDay = today;
  } else {
    const cur = lb.weeklyClaimedDays || 0;
    dayIdx = cur >= 7 ? 0 : cur;
    dayDef = WEEKLY_TRACK[dayIdx];
    lb.weeklyClaimedDays = dayIdx + 1;
    lb.weeklyLastDay = today;
  }

  let spotlightItem = null;
  const grantedItems = [];
  for (const r of dayDef.rewards) {
    if (r.kind === 'gold') {
      st.gold = (st.gold || 0) + r.amount;
      grantedItems.push(r);
    } else if (r.kind === 'dust') {
      st.dust = (st.dust || 0) + r.amount;
      grantedItems.push(r);
    } else if (r.kind === 'ankh') {
      st.ankh = (st.ankh || 0) + r.amount;
      grantedItems.push(r);
    } else if (r.kind === 'amber') {
      st.solarAmber = (st.solarAmber || 0) + r.amount;
      grantedItems.push(r);
    } else if (r.kind === 'selector' && chosenDeityId) {
      const deity = DEITY_MAP[chosenDeityId];
      if (deity) {
        const res = grantDeityCopy(chosenDeityId);
        spotlightItem = {
          kind: 'deity',
          item: deity,
          rarity: deity.rarity,
          isNew: res.isNew,
          up: res.up,
          overflowDust: res.overflowDust || 0,
          dust: res.overflowDust || 0,
          fakeout: false,
          revealed: false,
        };
      }
    }
  }

  return { ok: true, trackId, day: dayDef.day, title: dayDef.title, grantedItems, spotlightItem };
}

export function claimLoginBonusLocal(trackId, chosenDeityId = null) {
  const res = applyLoginRewardToState(state, trackId, chosenDeityId);
  if (res.ok) saveState();
  return res;
}

export async function claimLoginBonusAsync(trackId, chosenDeityId = null) {
  if (typeof window !== 'undefined' && window.__raSignedIn) {
    try {
      const resp = await fetch('/api/login-bonus', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ trackId, chosenDeityId, fallbackState: state }),
      });
      const data = await resp.json();
      if (!resp.ok) return { ok: false, msg: data?.error || 'Claim failed.' };
      if (data?.state) {
        localStorage.setItem(SAVE_KEY, JSON.stringify(data.state));
        loadState();
        saveState();
      }
      return {
        ok: true,
        trackId,
        day: data.day,
        title: data.title,
        grantedItems: data.grantedItems || [],
        spotlightItem: data.spotlightItem || null,
        serverVerified: true,
      };
    } catch {
      return claimLoginBonusLocal(trackId, chosenDeityId);
    }
  }
  return claimLoginBonusLocal(trackId, chosenDeityId);
}
