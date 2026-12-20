import { app, isFirebaseConfigured } from './firebase';
import { saveLocalUser } from './storage';
import { FUNCTIONS_REGION } from '../data/admin';
import type { UserProfile } from '../types';

const DEMO_KEY = 'asv_demo_last_checkin';

function istDayKey(offsetDays = 0): string {
  const ist = new Date(Date.now() + 5.5 * 3600000 + offsetDays * 86400000);
  return ist.toISOString().slice(0, 10);
}

export interface CheckInResult {
  user: UserProfile;
  changed: boolean;
}

/**
 * Daily streak check-in. In production the streak is server-authoritative
 * (callable Cloud Function) because clients are blocked from writing `streak` by rules.
 */
export async function runDailyCheckIn(user: UserProfile): Promise<CheckInResult> {
  if (!isFirebaseConfigured || !app) {
    const today = istDayKey();
    let last: string | null = null;
    try {
      last = localStorage.getItem(DEMO_KEY);
      localStorage.setItem(DEMO_KEY, today);
    } catch {
      return { user, changed: false };
    }
    if (!last || last === today) return { user, changed: false };
    const streak = last === istDayKey(-1) ? user.streak + 1 : 1;
    const next: UserProfile = { ...user, streak, vibeCoins: user.vibeCoins + 10, lastCheckInDay: today };
    saveLocalUser(next);
    return { user: next, changed: true };
  }

  try {
    // Lazy-loaded so firebase/functions never bloats the initial bundle
    const { getFunctions, httpsCallable } = await import('firebase/functions');
    const fn = httpsCallable<Record<string, never>, { streak: number; vibeCoins: number; changed: boolean }>(
      getFunctions(app, FUNCTIONS_REGION),
      'dailyCheckIn'
    );
    const res = await fn({});
    const next: UserProfile = { ...user, streak: res.data.streak, vibeCoins: res.data.vibeCoins };
    saveLocalUser(next);
    return { user: next, changed: res.data.changed };
  } catch {
    return { user, changed: false };
  }
}

/** Demo Mode only: fast-forward the streak to test the 10-day chat gate. */
export function demoBumpStreak(user: UserProfile, days: number): UserProfile {
  const next: UserProfile = {
    ...user,
    streak: Math.max(1, user.streak + days),
    vibeCoins: user.vibeCoins + 10 * Math.max(0, days),
  };
  saveLocalUser(next);
  return next;
}
