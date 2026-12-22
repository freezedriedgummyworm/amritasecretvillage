import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  runTransaction,
} from 'firebase/firestore';
import { db, isFirebaseConfigured } from './firebase';
import { awardCoins, todayNum } from './economy';
import type { GameId, RunResult } from '../games/types';
import type { UserProfile } from '../types';

export const GAME_IDS: GameId[] = ['fruitDrop', 'postboxRush', 'cottageHop', 'fruit2048'];
export const MAX_SCORE = 1_000_000;
export const MAX_COINS_PER_RUN = 10;

export const SCORE_PER_COIN: Record<GameId, number> = {
  fruitDrop: 150,
  postboxRush: 40,
  cottageHop: 60,
  fruit2048: 400,
};

export interface LeaderboardEntry {
  uid: string;
  score: number;
  fruitId: string;
  paletteId: string;
  displayName: string;
}

export function clampScore(raw: number): number {
  if (!Number.isFinite(raw)) return 0;
  return Math.min(MAX_SCORE, Math.max(0, Math.floor(raw)));
}

export function coinsForScore(gameId: GameId, score: number): number {
  if (score <= 0) return 0;
  return Math.max(1, Math.min(MAX_COINS_PER_RUN, Math.floor(score / SCORE_PER_COIN[gameId])));
}

export async function fetchMyBest(gameId: GameId, uid: string): Promise<number> {
  if (!isFirebaseConfigured || !db) return 0;
  const snap = await getDoc(doc(db, 'gameScores', gameId, 'scores', uid));
  const s = snap.exists() ? (snap.data() as { score?: number }).score : 0;
  return typeof s === 'number' ? s : 0;
}

export async function fetchMyBests(uid: string): Promise<Record<GameId, number>> {
  const out = { fruitDrop: 0, postboxRush: 0, cottageHop: 0, fruit2048: 0 } as Record<GameId, number>;
  const vals = await Promise.all(GAME_IDS.map((g) => fetchMyBest(g, uid).catch(() => 0)));
  GAME_IDS.forEach((g, i) => {
    out[g] = vals[i];
  });
  return out;
}

/** Total combined best score across all 4 Games Corner games for any player's profile. */
export async function fetchTotalGameScore(
  uid: string
): Promise<{ total: number; bests: Record<GameId, number> }> {
  const bests = await fetchMyBests(uid);
  const total = GAME_IDS.reduce((sum, g) => sum + (bests[g] ?? 0), 0);
  return { total, bests };
}

export function subscribeLeaderboard(
  gameId: GameId,
  cb: (entries: LeaderboardEntry[]) => void,
  onError: (err: Error) => void
): () => void {
  if (!isFirebaseConfigured || !db) {
    onError(new Error('Offline: Firebase is not configured'));
    return () => undefined;
  }
  const q = query(collection(db, 'gameScores', gameId, 'scores'), orderBy('score', 'desc'), limit(10));
  return onSnapshot(
    q,
    (snap) => {
      cb(
        snap.docs.map((d) => {
          const v = d.data() as Partial<LeaderboardEntry>;
          return {
            uid: v.uid ?? d.id,
            score: typeof v.score === 'number' ? v.score : 0,
            fruitId: v.fruitId ?? 'mango',
            paletteId: v.paletteId ?? '',
            displayName: v.displayName ?? 'Villager',
          };
        })
      );
    },
    (err) => onError(err as Error)
  );
}

export interface SubmitRunResult {
  result: RunResult;
  user: UserProfile;
}

export async function submitRun(user: UserProfile, gameId: GameId, rawScore: number): Promise<SubmitRunResult> {
  const score = clampScore(rawScore);
  let best = score;
  let isNewBest = false;
  let saveFailed = false;

  if (!isFirebaseConfigured || !db) {
    return { result: { best: score, isNewBest: false, coinsEarned: 0, saveFailed: true }, user };
  }

  // Scores of 0 do not pollute the leaderboard
  if (score === 0) {
    const existingBest = await fetchMyBest(gameId, user.uid).catch(() => 0);
    return { result: { best: existingBest, isNewBest: false, coinsEarned: 0 }, user };
  }

  const ref = doc(db, 'gameScores', gameId, 'scores', user.uid);
  let rank: number | undefined;
  try {
    const out = await runTransaction(db, async (tx) => {
      const snap = await tx.get(ref);
      const prev = snap.exists() ? (snap.data() as { score?: number; plays?: number }) : null;
      const prevBest = typeof prev?.score === 'number' ? prev.score : 0;
      if (prev && score <= prevBest) return { best: prevBest, isNew: false };
      tx.set(ref, {
        uid: user.uid,
        score,
        fruitId: user.avatar?.fruitId ?? 'mango',
        paletteId: user.avatar?.paletteId ?? 'golden',
        displayName: user.avatar?.label ?? user.displayName,
        updatedAt: Date.now(),
      });
      return { best: score, isNew: true };
    });
    best = out.best;
    isNewBest = out.isNew;

    const topSnap = await getDocs(
      query(collection(db, 'gameScores', gameId, 'scores'), orderBy('score', 'desc'), limit(50))
    ).catch(() => null);
    if (topSnap) {
      const idx = topSnap.docs.findIndex((d) => d.id === user.uid);
      if (idx >= 0) rank = idx + 1;
    }
  } catch {
    saveFailed = true;
    try {
      best = Math.max(score, await fetchMyBest(gameId, user.uid));
    } catch {
      best = score;
    }
  }

  const coins = coinsForScore(gameId, score);
  const award = await awardCoins(user, coins, 'games');
  const result: RunResult = { best, isNewBest, coinsEarned: award.granted, ...(rank ? { rank } : {}) };
  if (saveFailed) result.saveFailed = true;
  return { result, user: award.user };
}

/** Village Coins earned from games today (IST), for the hub header. */
export async function fetchGameCoinsToday(user: UserProfile): Promise<number> {
  if (!isFirebaseConfigured || !db) return 0;
  const snap = await getDoc(doc(db, 'users', user.uid));
  if (!snap.exists()) return 0;
  const d = snap.data() as { gameCoinsDay?: number; gameCoinsToday?: number };
  return d.gameCoinsDay === todayNum() ? d.gameCoinsToday ?? 0 : 0;
}
