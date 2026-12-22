import { doc, runTransaction } from 'firebase/firestore';
import { db, isFirebaseConfigured } from './firebase';
import { saveLocalUser } from './storage';
import type { UserProfile } from '../types';

/** Must match coinCapPerDay() in firestore.rules */
export const DAILY_COIN_CAP = 100;
/** Client-side sub-cap for Games Corner runs (the rules enforce only DAILY_COIN_CAP overall) */
export const DAILY_GAME_COIN_CAP = 60;

const IST_OFFSET_MS = 19_800_000;

/** IST day number (days since epoch). Matches todayNum() in firestore.rules (server clock). */
export function todayNum(now = Date.now()): number {
  return Math.floor((now + IST_OFFSET_MS) / 86_400_000);
}

export function istDayString(num = todayNum()): string {
  return new Date(num * 86_400_000).toISOString().slice(0, 10);
}

export interface AwardResult {
  user: UserProfile;
  /** Coins actually granted (0 when the daily cap is already reached) */
  granted: number;
}

/**
 * Atomically add Village Coins to the signed-in player's own doc, respecting the daily cap
 * that firestore.rules enforces (users/{uid}.coinsDay / coinsToday). Never throws; on failure
 * returns granted = 0 and the unchanged user.
 *
 * `source: 'games'` additionally applies DAILY_GAME_COIN_CAP using gameCoinsDay / gameCoinsToday.
 */
export async function awardCoins(
  user: UserProfile,
  amount: number,
  source: 'games' | 'drops' | 'poll' | 'other' = 'other'
): Promise<AwardResult> {
  const want = Math.max(0, Math.floor(amount));
  if (!want || !isFirebaseConfigured || !db) return { user, granted: 0 };

  const ref = doc(db, 'users', user.uid);
  const today = todayNum();
  try {
    const granted = await runTransaction(db, async (tx) => {
      const snap = await tx.get(ref);
      if (!snap.exists()) return { granted: 0, coins: user.vibeCoins };
      const d = snap.data() as Record<string, number | undefined>;
      const coinsToday = d.coinsDay === today ? d.coinsToday ?? 0 : 0;
      let allow = Math.min(want, DAILY_COIN_CAP - coinsToday);

      const patch: Record<string, number> = {};
      if (source === 'games') {
        const gameToday = d.gameCoinsDay === today ? d.gameCoinsToday ?? 0 : 0;
        allow = Math.min(allow, DAILY_GAME_COIN_CAP - gameToday);
        if (allow > 0) {
          patch.gameCoinsDay = today;
          patch.gameCoinsToday = gameToday + allow;
        }
      }
      if (allow <= 0) return { granted: 0, coins: d.vibeCoins ?? user.vibeCoins };

      const nextCoins = (d.vibeCoins ?? 50) + allow;
      tx.update(ref, {
        vibeCoins: nextCoins,
        coinsDay: today,
        coinsToday: coinsToday + allow,
        ...patch,
      });
      return { granted: allow, coins: nextCoins };
    });
    const next: UserProfile = { ...user, vibeCoins: granted.coins };
    saveLocalUser(next);
    return { user: next, granted: granted.granted };
  } catch {
    return { user, granted: 0 };
  }
}

export interface CheckInResult {
  user: UserProfile;
  changed: boolean;
}

/**
 * Client-side daily streak check-in. Validated by firestore.rules (economyOk):
 * streak = yesterday ? streak + 1 : 1, +10 coins, once per IST day. Survives restarts because
 * lastCheckInDayNum lives on users/{uid}. Never throws.
 */
export async function runDailyCheckInClient(user: UserProfile): Promise<CheckInResult> {
  if (!isFirebaseConfigured || !db) return { user, changed: false };
  const ref = doc(db, 'users', user.uid);
  const today = todayNum();
  try {
    const res = await runTransaction(db, async (tx) => {
      const snap = await tx.get(ref);
      if (!snap.exists()) return null;
      const d = snap.data() as Record<string, number | undefined>;
      const last = d.lastCheckInDayNum ?? 0;
      const streak = d.streak ?? 1;
      const coins = d.vibeCoins ?? 50;
      if (last === today) return { streak, coins, changed: false };
      const nextStreak = last === today - 1 ? streak + 1 : 1;
      const nextCoins = coins + 10;
      tx.update(ref, {
        streak: nextStreak,
        vibeCoins: nextCoins,
        lastCheckInDayNum: today,
        lastCheckInDay: istDayString(today),
        lastActiveAt: Date.now(),
      });
      return { streak: nextStreak, coins: nextCoins, changed: true };
    });
    if (!res) return { user, changed: false };
    const next: UserProfile = { ...user, streak: res.streak, vibeCoins: res.coins };
    saveLocalUser(next);
    return { user: next, changed: res.changed };
  } catch {
    return { user, changed: false };
  }
}
