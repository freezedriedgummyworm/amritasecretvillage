import {
  addDoc,
  collection,
  doc,
  getDoc,
  limit,
  onSnapshot,
  orderBy,
  query,
  setDoc,
} from 'firebase/firestore';
import { db, isFirebaseConfigured } from './firebase';
import { createUserNotification } from './inAppNotifications';
import { THREAD_CAP } from './admin';
import { dmThreadId, hasChatUnlocked } from '../data/admin';
import type { DmMessage, PrivateProfile, UserProfile } from '../types';

const live = (): boolean => isFirebaseConfigured && db !== null;

export async function fetchStreak(uid: string): Promise<number> {
  if (!live()) return 0;
  try {
    const snap = await getDoc(doc(db!, 'users', uid));
    return (snap.data()?.streak as number | undefined) ?? 0;
  } catch {
    return 0;
  }
}

/** Readable only when both players have >= 10-day streaks (enforced by rules). */
export async function fetchPrivateProfile(uid: string): Promise<PrivateProfile | null> {
  if (!live()) return null;
  try {
    const snap = await getDoc(doc(db!, 'private_profiles', uid));
    return snap.exists() ? (snap.data() as PrivateProfile) : null;
  } catch {
    return null;
  }
}

export function canDirectChat(myStreak: number, theirStreak: number): boolean {
  return hasChatUnlocked(myStreak) && hasChatUnlocked(theirStreak);
}

export function subscribeDm(
  myUid: string,
  otherUid: string,
  cb: (msgs: DmMessage[]) => void
): () => void {
  if (!live()) {
    cb([]);
    return () => {};
  }
  const id = dmThreadId(myUid, otherUid);
  const q = query(
    collection(db!, 'dm_threads', id, 'messages'),
    orderBy('createdAt', 'desc'),
    limit(THREAD_CAP)
  );
  return onSnapshot(
    q,
    (snap) =>
      cb(
        snap.docs
          .map((d) => ({ ...(d.data() as Omit<DmMessage, 'id'>), id: d.id }))
          .reverse()
      ),
    () => cb([])
  );
}

export async function sendDm(me: UserProfile, otherUid: string, text: string): Promise<void> {
  const clean = text.trim().slice(0, 1000);
  if (!clean || !live()) return;
  const id = dmThreadId(me.uid, otherUid);

  const members = [me.uid, otherUid].sort();
  const threadRef = doc(db!, 'dm_threads', id);
  const thread = await getDoc(threadRef);
  if (!thread.exists()) {
    await setDoc(threadRef, { members, createdAt: Date.now() });
  }
  await addDoc(collection(db!, 'dm_threads', id, 'messages'), {
    senderUid: me.uid,
    text: clean,
    createdAt: Date.now(),
  });
  await createUserNotification(otherUid, {
    type: 'dm',
    title: `💬 ${me.avatar?.label ?? me.displayName}`,
    body: clean.slice(0, 120),
    targetId: me.uid,
  });
}
