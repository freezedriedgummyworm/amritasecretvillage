import {
  collection,
  doc,
  limit,
  onSnapshot,
  orderBy,
  query,
  runTransaction,
} from 'firebase/firestore';
import { db, isFirebaseConfigured } from './firebase';
import type { FruitId, UserProfile } from '../types';

export interface BirdFeederEntry {
  uid: string;
  displayName: string;
  fruitId: FruitId;
  paletteId: string;
  count: number;
  lastFedDay: string;
  todayCount: number;
  updatedAt: number;
}

export const DAILY_BIRD_FEED_LIMIT = 5;

function getTodayKey(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function subscribeBirdLeaderboard(
  cb: (entries: BirdFeederEntry[]) => void,
  onError: (err: Error) => void
): () => void {
  if (!isFirebaseConfigured || !db) {
    cb([]);
    return () => {};
  }
  const q = query(
    collection(db, 'birdFeeders'),
    orderBy('count', 'desc'),
    limit(20)
  );
  return onSnapshot(
    q,
    (snap) => {
      cb(snap.docs.map((d) => ({ ...(d.data() as BirdFeederEntry), uid: d.id })));
    },
    (err) => onError(err as Error)
  );
}

export async function feedTheBirds(
  user: UserProfile
): Promise<{ count: number; remainingToday: number }> {
  if (!isFirebaseConfigured || !db) throw new Error('Firestore is not initialized.');
  if (!user.avatar) throw new Error('Pick a fruit avatar first.');

  const today = getTodayKey();
  const ref = doc(db, 'birdFeeders', user.uid);

  return runTransaction(db, async (tx) => {
    const snap = await tx.get(ref);
    const prev = snap.exists() ? (snap.data() as BirdFeederEntry) : null;
    const prevToday = prev && prev.lastFedDay === today ? prev.todayCount : 0;
    if (prevToday >= DAILY_BIRD_FEED_LIMIT) {
      throw new Error(`Daily limit reached (${DAILY_BIRD_FEED_LIMIT}/${DAILY_BIRD_FEED_LIMIT} feeds today).`);
    }
    const nextCount = (prev?.count ?? 0) + 1;
    const nextToday = prevToday + 1;

    tx.set(ref, {
      uid: user.uid,
      displayName: user.displayName,
      fruitId: user.avatar!.fruitId,
      paletteId: user.avatar!.paletteId,
      count: nextCount,
      lastFedDay: today,
      todayCount: nextToday,
      updatedAt: Date.now(),
    });

    return {
      count: nextCount,
      remainingToday: Math.max(0, DAILY_BIRD_FEED_LIMIT - nextToday),
    };
  });
}
