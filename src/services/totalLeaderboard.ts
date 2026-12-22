import { collection, getDocs, limit, query } from 'firebase/firestore';
import { db, isFirebaseConfigured } from './firebase';
import type { FruitId, UserProfile } from '../types';

export interface TotalLeaderboardRow {
  uid: string;
  displayName: string;
  fruitId: FruitId;
  paletteId: string;
  coins: number;
  gamePoints: number;
  total: number;
}

const ALL_GAME_IDS = ['fruitDrop', 'postboxRush', 'cottageHop', 'fruit2048', 'arenaClash'] as const;

export async function fetchTotalVillageLeaderboard(): Promise<TotalLeaderboardRow[]> {
  if (!isFirebaseConfigured || !db) return [];

  const [usersSnap, ...gameSnaps] = await Promise.all([
    getDocs(query(collection(db, 'users'), limit(150))),
    ...ALL_GAME_IDS.map((gid) =>
      getDocs(query(collection(db!, 'gameScores', gid, 'scores'), limit(150)))
    ),
  ]);

  const pointsByUid = new Map<string, number>();
  for (const snap of gameSnaps) {
    snap.docs.forEach((d) => {
      const s = (d.data() as { score?: number }).score ?? 0;
      if (typeof s === 'number' && s > 0) {
        pointsByUid.set(d.id, (pointsByUid.get(d.id) ?? 0) + s);
      }
    });
  }

  const rows: TotalLeaderboardRow[] = [];
  usersSnap.docs.forEach((d) => {
    const u = d.data() as UserProfile;
    if (!u.avatar) return;
    const coins = u.vibeCoins ?? 0;
    const gamePoints = pointsByUid.get(d.id) ?? 0;
    rows.push({
      uid: d.id,
      displayName: u.displayName || u.avatar.label || 'Villager',
      fruitId: u.avatar.fruitId,
      paletteId: u.avatar.paletteId,
      coins,
      gamePoints,
      total: coins + gamePoints,
    });
  });

  rows.sort((a, b) => b.total - a.total || b.gamePoints - a.gamePoints);
  return rows.slice(0, 30);
}
