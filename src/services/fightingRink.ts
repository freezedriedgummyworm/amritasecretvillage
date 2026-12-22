import {
  collection,
  doc,
  limit,
  onSnapshot,
  orderBy,
  query,
  runTransaction,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import { db, isFirebaseConfigured } from './firebase';
import { awardCoins } from './economy';
import type { FruitId, UserProfile } from '../types';

export interface OnlinePlayer {
  uid: string;
  displayName: string;
  fruitId: FruitId;
  paletteId: string;
  lastSeenAt: number;
}

export type ArenaMove = 'strike' | 'shield' | 'counter';

export interface ArenaMatchDoc {
  id: string;
  player1Uid: string;
  player1Name: string;
  player1Fruit: FruitId;
  player1Palette: string;
  player2Uid: string;
  player2Name: string;
  player2Fruit: FruitId;
  player2Palette: string;
  status: 'pending' | 'active' | 'finished' | 'declined';
  round: number;
  p1Score: number;
  p2Score: number;
  p1Move: ArenaMove | null;
  p2Move: ArenaMove | null;
  lastResult: string;
  winnerUid: string | null;
  rewardClaimedBy?: string[];
  createdAt: number;
  updatedAt: number;
}

const ONLINE_WINDOW_MS = 120_000;

export async function heartbeatPresence(user: UserProfile): Promise<void> {
  if (!isFirebaseConfigured || !db || !user.avatar) return;
  await setDoc(
    doc(db, 'presence', user.uid),
    {
      uid: user.uid,
      displayName: user.displayName,
      fruitId: user.avatar.fruitId,
      paletteId: user.avatar.paletteId,
      lastSeenAt: Date.now(),
    },
    { merge: true }
  ).catch(() => {});
}

export function subscribeOnlinePlayers(
  myUid: string,
  cb: (data: { totalOnline: number; others: OnlinePlayer[] }) => void
): () => void {
  if (!isFirebaseConfigured || !db) {
    cb({ totalOnline: 1, others: [] });
    return () => {};
  }
  const q = query(collection(db, 'presence'), orderBy('lastSeenAt', 'desc'), limit(80));
  return onSnapshot(q, (snap) => {
    const cutoff = Date.now() - ONLINE_WINDOW_MS;
    const all = snap.docs
      .map((d) => d.data() as OnlinePlayer)
      .filter((p) => p.lastSeenAt >= cutoff);
    const others = all.filter((p) => p.uid !== myUid);
    const totalOnline = all.some((p) => p.uid === myUid) ? all.length : all.length + 1;
    cb({ totalOnline, others });
  });
}

export function subscribeMyArenaMatches(
  myUid: string,
  cb: (matches: ArenaMatchDoc[]) => void
): () => void {
  if (!isFirebaseConfigured || !db) {
    cb([]);
    return () => {};
  }
  const q = query(collection(db, 'arenaMatches'), orderBy('updatedAt', 'desc'), limit(30));
  return onSnapshot(q, (snap) => {
    const mine = snap.docs
      .map((d) => ({ ...(d.data() as ArenaMatchDoc), id: d.id }))
      .filter(
        (m) =>
          (m.player1Uid === myUid || m.player2Uid === myUid) &&
          m.status !== 'declined'
      );
    cb(mine);
  });
}

export async function inviteRandomPlayer(
  me: UserProfile,
  others: OnlinePlayer[]
): Promise<ArenaMatchDoc> {
  if (!isFirebaseConfigured || !db || !me.avatar) {
    throw new Error('Must be signed in with a fruit avatar.');
  }
  if (others.length === 0) {
    throw new Error('No other players online right now. Wait for a friend to hop in!');
  }
  const target = others[Math.floor(Math.random() * others.length)];
  const ref = doc(collection(db, 'arenaMatches'));
  const now = Date.now();
  const match: ArenaMatchDoc = {
    id: ref.id,
    player1Uid: me.uid,
    player1Name: me.displayName,
    player1Fruit: me.avatar.fruitId,
    player1Palette: me.avatar.paletteId,
    player2Uid: target.uid,
    player2Name: target.displayName,
    player2Fruit: target.fruitId,
    player2Palette: target.paletteId,
    status: 'pending',
    round: 1,
    p1Score: 0,
    p2Score: 0,
    p1Move: null,
    p2Move: null,
    lastResult: `Invited ${target.displayName} to duel!`,
    winnerUid: null,
    rewardClaimedBy: [],
    createdAt: now,
    updatedAt: now,
  };
  await setDoc(ref, match);
  return match;
}

export async function acceptArenaMatch(matchId: string): Promise<void> {
  if (!isFirebaseConfigured || !db) return;
  await updateDoc(doc(db, 'arenaMatches', matchId), {
    status: 'active',
    lastResult: 'Match started! Pick your first move.',
    updatedAt: Date.now(),
  });
}

export async function declineArenaMatch(matchId: string): Promise<void> {
  if (!isFirebaseConfigured || !db) return;
  await updateDoc(doc(db, 'arenaMatches', matchId), {
    status: 'declined',
    updatedAt: Date.now(),
  });
}

export async function quitArenaMatch(
  match: ArenaMatchDoc,
  myUid: string,
  myName: string
): Promise<void> {
  if (!isFirebaseConfigured || !db) return;
  const opponentUid = match.player1Uid === myUid ? match.player2Uid : match.player1Uid;
  await updateDoc(doc(db, 'arenaMatches', match.id), {
    status: 'finished',
    winnerUid: opponentUid,
    lastResult: `${myName} left the match.`,
    rewardClaimedBy: [...(match.rewardClaimedBy ?? []), myUid],
    updatedAt: Date.now(),
  });
}

function resolveRound(
  m1: ArenaMove,
  m2: ArenaMove
): 0 | 1 | 2 {
  if (m1 === m2) return 0;
  if (
    (m1 === 'strike' && m2 === 'counter') ||
    (m1 === 'counter' && m2 === 'shield') ||
    (m1 === 'shield' && m2 === 'strike')
  ) {
    return 1;
  }
  return 2;
}

export async function submitArenaMove(
  matchId: string,
  myUid: string,
  move: ArenaMove
): Promise<void> {
  if (!isFirebaseConfigured || !db) return;
  const ref = doc(db, 'arenaMatches', matchId);
  await runTransaction(db, async (tx) => {
    const snap = await tx.get(ref);
    if (!snap.exists()) return;
    const m = snap.data() as ArenaMatchDoc;
    if (m.status !== 'active') return;

    const isP1 = m.player1Uid === myUid;
    const isP2 = m.player2Uid === myUid;
    if (!isP1 && !isP2) return;

    const p1Move = isP1 ? move : m.p1Move;
    const p2Move = isP2 ? move : m.p2Move;

    if (!p1Move || !p2Move) {
      tx.update(ref, {
        p1Move,
        p2Move,
        updatedAt: Date.now(),
      });
      return;
    }

    const winner = resolveRound(p1Move, p2Move);
    const nextP1Score = m.p1Score + (winner === 1 ? 1 : 0);
    const nextP2Score = m.p2Score + (winner === 2 ? 1 : 0);
    const roundSummary =
      winner === 0
        ? `Round ${m.round}: Draw! (${p1Move} vs ${p2Move})`
        : winner === 1
        ? `Round ${m.round}: ${m.player1Name} wins! (${p1Move} > ${p2Move})`
        : `Round ${m.round}: ${m.player2Name} wins! (${p2Move} > ${p1Move})`;

    const finished = nextP1Score >= 2 || nextP2Score >= 2 || (m.round >= 5 && nextP1Score !== nextP2Score);
    const winnerUid = finished
      ? nextP1Score > nextP2Score
        ? m.player1Uid
        : m.player2Uid
      : null;

    tx.update(ref, {
      p1Score: nextP1Score,
      p2Score: nextP2Score,
      p1Move: finished ? p1Move : null,
      p2Move: finished ? p2Move : null,
      round: finished ? m.round : m.round + 1,
      status: finished ? 'finished' : 'active',
      winnerUid,
      lastResult: roundSummary,
      updatedAt: Date.now(),
    });
  });
}

export async function claimArenaPoints(
  match: ArenaMatchDoc,
  user: UserProfile
): Promise<{ points: number; user: UserProfile }> {
  if (!isFirebaseConfigured || !db || !user.avatar) return { points: 0, user };
  const won = match.winnerUid === user.uid;
  const pts = won ? 30 : 10;
  const coins = won ? 5 : 2;

  const matchRef = doc(db, 'arenaMatches', match.id);
  const already = (match.rewardClaimedBy ?? []).includes(user.uid);
  if (already) return { points: 0, user };

  await runTransaction(db, async (tx) => {
    const mSnap = await tx.get(matchRef);
    if (!mSnap.exists()) return;
    const mData = mSnap.data() as ArenaMatchDoc;
    const claimed = mData.rewardClaimedBy ?? [];
    if (claimed.includes(user.uid)) return;
    tx.update(matchRef, { rewardClaimedBy: [...claimed, user.uid] });
  });

  const scoreRef = doc(db, 'gameScores', 'arenaClash', 'scores', user.uid);
  await runTransaction(db, async (tx) => {
    const snap = await tx.get(scoreRef);
    const prev = snap.exists() ? (snap.data() as { score?: number; plays?: number }) : {};
    tx.set(scoreRef, {
      uid: user.uid,
      score: (prev.score ?? 0) + pts,
      fruitId: user.avatar!.fruitId,
      paletteId: user.avatar!.paletteId,
      displayName: user.displayName,
      updatedAt: Date.now(),
      plays: (prev.plays ?? 0) + 1,
    });
  }).catch(() => {});

  const awarded = await awardCoins(user, coins, 'games');
  return { points: pts, user: awarded.user };
}
