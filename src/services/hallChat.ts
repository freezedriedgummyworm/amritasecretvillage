import {
  arrayRemove,
  arrayUnion,
  collection,
  deleteDoc,
  doc,
  limit,
  onSnapshot,
  orderBy,
  query,
  setDoc,
} from 'firebase/firestore';
import { db, isFirebaseConfigured } from './firebase';
import type { FruitId, UserProfile } from '../types';

export interface HallChatMessage {
  id: string;
  hallId: string;
  senderUid: string;
  senderName: string;
  fruitId: FruitId;
  paletteId: string;
  isAdmin?: boolean;
  text: string;
  createdAt: number;
}

export interface HallMember {
  uid: string;
  displayName: string;
  fruitId: FruitId;
  paletteId: string;
  joinedAt: number;
}

export function markHallChatRead(uid: string, hallId: string): void {
  try {
    localStorage.setItem(`asv_hall_read_${uid}_${hallId}`, String(Date.now()));
  } catch {
    // ignore
  }
}

export function getHallLastRead(uid: string, hallId: string): number {
  try {
    return Number(localStorage.getItem(`asv_hall_read_${uid}_${hallId}`) || '0');
  } catch {
    return 0;
  }
}

export function subscribeHallMembers(
  hallId: string,
  cb: (members: HallMember[]) => void
): () => void {
  if (!isFirebaseConfigured || !db) {
    cb([]);
    return () => {};
  }
  const q = query(
    collection(db, 'halls', hallId, 'members'),
    orderBy('joinedAt', 'asc'),
    limit(100)
  );
  return onSnapshot(q, (snap) => {
    cb(snap.docs.map((d) => ({ ...(d.data() as HallMember), uid: d.id })));
  });
}

export async function joinCommunityHall(hallId: string, user: UserProfile): Promise<void> {
  if (!isFirebaseConfigured || !db || !user.avatar) return;
  await Promise.all([
    setDoc(doc(db, 'halls', hallId, 'members', user.uid), {
      uid: user.uid,
      displayName: user.displayName,
      fruitId: user.avatar.fruitId,
      paletteId: user.avatar.paletteId,
      joinedAt: Date.now(),
    }),
    setDoc(
      doc(db, 'users', user.uid),
      { joinedHalls: arrayUnion(hallId) },
      { merge: true }
    ),
  ]);
  markHallChatRead(user.uid, hallId);
}

export async function leaveCommunityHall(hallId: string, user: UserProfile): Promise<void> {
  if (!isFirebaseConfigured || !db) return;
  await Promise.all([
    deleteDoc(doc(db, 'halls', hallId, 'members', user.uid)).catch(() => {}),
    setDoc(
      doc(db, 'users', user.uid),
      { joinedHalls: arrayRemove(hallId) },
      { merge: true }
    ),
  ]);
}

export function subscribeUnreadHallsMap(
  uid: string,
  joinedHallIds: string[],
  cb: (unreadMap: Record<string, boolean>) => void
): () => void {
  if (!isFirebaseConfigured || !db || joinedHallIds.length === 0) {
    cb({});
    return () => {};
  }
  const state: Record<string, boolean> = {};
  const unsubs = joinedHallIds.slice(0, 25).map((hallId) => {
    const q = query(
      collection(db!, 'halls', hallId, 'chat'),
      orderBy('createdAt', 'desc'),
      limit(1)
    );
    return onSnapshot(q, (snap) => {
      if (snap.empty) {
        state[hallId] = false;
      } else {
        const latest = snap.docs[0].data() as HallChatMessage;
        const lastRead = getHallLastRead(uid, hallId);
        state[hallId] = latest.senderUid !== uid && latest.createdAt > lastRead;
      }
      cb({ ...state });
    });
  });

  return () => {
    unsubs.forEach((u) => u());
  };
}

export function subscribeHallChat(
  hallId: string,
  cb: (messages: HallChatMessage[]) => void,
  onError: (err: Error) => void
): () => void {
  if (!isFirebaseConfigured || !db) {
    cb([]);
    return () => {};
  }
  const q = query(
    collection(db, 'halls', hallId, 'chat'),
    orderBy('createdAt', 'asc'),
    limit(80)
  );
  return onSnapshot(
    q,
    (snap) => {
      cb(snap.docs.map((d) => ({ ...(d.data() as HallChatMessage), id: d.id })));
    },
    (err) => onError(err as Error)
  );
}

export async function sendHallChatMessage(params: {
  hallId: string;
  senderUid: string;
  senderName: string;
  fruitId: FruitId;
  paletteId: string;
  isAdmin?: boolean;
  text: string;
}): Promise<void> {
  if (!isFirebaseConfigured || !db) throw new Error('Firestore is not initialized.');
  const clean = params.text.trim().slice(0, 500);
  if (!clean) return;
  const ref = doc(collection(db, 'halls', params.hallId, 'chat'));
  await setDoc(ref, {
    id: ref.id,
    hallId: params.hallId,
    senderUid: params.senderUid,
    senderName: params.senderName,
    fruitId: params.fruitId,
    paletteId: params.paletteId,
    isAdmin: Boolean(params.isAdmin),
    text: clean,
    createdAt: Date.now(),
  });
}

export async function deleteHallChatMessage(hallId: string, msgId: string): Promise<void> {
  if (!isFirebaseConfigured || !db) return;
  await deleteDoc(doc(db, 'halls', hallId, 'chat', msgId));
}
