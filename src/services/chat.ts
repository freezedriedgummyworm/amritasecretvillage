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
import { demoId, demoMutate, demoState, demoSubscribe } from './demoStore';
import { THREAD_CAP } from './admin';
import { dmThreadId, hasChatUnlocked } from '../data/admin';
import type { DmMessage, PrivateProfile, UserProfile } from '../types';

const live = (): boolean => isFirebaseConfigured && db !== null;

/** Demo-only neighbour data so the 10-day gate can be tested both ways. */
const DEMO_NEIGHBOUR_META: Record<string, { streak: number; realName: string; bio: string }> = {
  'seed-1': { streak: 14, realName: 'Aditi Raman', bio: 'CSE 3rd yr • drums in a garage band' },
  'seed-2': { streak: 6, realName: 'Karthik S.', bio: 'Mech • midnight cricket captain' },
  'seed-3': { streak: 12, realName: 'Nivedita P.', bio: 'ECE • lo-fi playlist curator' },
  'seed-4': { streak: 3, realName: 'Rohan Das', bio: 'AIE • acoustic guitar at 1 AM' },
  'seed-5': { streak: 11, realName: 'Meera Nair', bio: 'BBA • K-drama encyclopedia' },
  'seed-6': { streak: 4, realName: 'Ishaan K.', bio: 'Civil • chai connoisseur' },
  'seed-7': { streak: 10, realName: 'Sneha Iyer', bio: 'Day scholar • Swiftie' },
  'seed-8': { streak: 15, realName: 'Harpreet Singh', bio: 'EEE • Diljit on loop' },
  'seed-9': { streak: 2, realName: 'Fathima Z.', bio: 'Pharma • bunks 8 AMs proudly' },
  'seed-10': { streak: 8, realName: 'Vikram Rao', bio: 'CSE • biryani reviewer' },
};

const DEMO_AUTO_REPLIES = [
  'Heyy neighbour! 🍜 Finally unlocked haha',
  'Omg same vibe. Maggi run tonight?',
  'Saw your house on the lane, love the lights ✨',
  'Hahaha true. See you at the Tapri!',
];

export async function fetchStreak(uid: string): Promise<number> {
  if (!live()) return DEMO_NEIGHBOUR_META[uid]?.streak ?? 0;
  try {
    const snap = await getDoc(doc(db!, 'users', uid));
    return (snap.data()?.streak as number | undefined) ?? 0;
  } catch {
    return 0;
  }
}

/** Readable only when both players have >= 10-day streaks (enforced by rules). */
export async function fetchPrivateProfile(uid: string): Promise<PrivateProfile | null> {
  if (!live()) {
    const meta = DEMO_NEIGHBOUR_META[uid];
    return meta ? { realName: meta.realName, bio: meta.bio } : null;
  }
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
  const id = dmThreadId(myUid, otherUid);
  if (!live()) {
    const emit = () => cb((demoState().dms[id] ?? []).slice(-THREAD_CAP));
    emit();
    return demoSubscribe(emit);
  }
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
  if (!clean) return;
  const id = dmThreadId(me.uid, otherUid);

  if (!live()) {
    demoMutate((s) => {
      const list = s.dms[id] ?? [];
      list.push({ id: demoId('dm'), senderUid: me.uid, text: clean, createdAt: Date.now() });
      s.dms[id] = list;
    });
    // Friendly simulated reply so the demo feels alive
    window.setTimeout(() => {
      demoMutate((s) => {
        const list = s.dms[id] ?? [];
        const reply = DEMO_AUTO_REPLIES[list.length % DEMO_AUTO_REPLIES.length];
        list.push({ id: demoId('dm'), senderUid: otherUid, text: reply, createdAt: Date.now() });
        s.dms[id] = list;
      });
    }, 1400);
    return;
  }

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
}
