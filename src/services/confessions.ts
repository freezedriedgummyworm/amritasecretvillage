import {
  collection,
  deleteDoc,
  doc,
  limit,
  onSnapshot,
  orderBy,
  query,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import { db, isFirebaseConfigured } from './firebase';
import type { ConfessionDoc } from '../types';

const ONE_DAY_MS = 24 * 60 * 60 * 1000;

export function subscribeConfessions(
  cb: (items: ConfessionDoc[]) => void,
  onError: (err: Error) => void
): () => void {
  if (!isFirebaseConfigured || !db) {
    cb([]);
    return () => {};
  }
  const q = query(
    collection(db, 'confessions'),
    orderBy('createdAt', 'desc'),
    limit(60)
  );
  return onSnapshot(
    q,
    (snap) => {
      const now = Date.now();
      const active: ConfessionDoc[] = [];
      snap.docs.forEach((d) => {
        const data = { ...(d.data() as ConfessionDoc), id: d.id };
        const expiresAt = data.expiresAt || data.createdAt + ONE_DAY_MS;
        if (expiresAt <= now) {
          // Clean up expired 24-hour confessions automatically
          deleteDoc(doc(db!, 'confessions', d.id)).catch(() => {});
        } else {
          active.push({ ...data, expiresAt });
        }
      });
      cb(active);
    },
    (err) => onError(err as Error)
  );
}

export async function submitConfession(
  uid: string,
  text: string,
  mood: string,
  alias: string
): Promise<void> {
  if (!isFirebaseConfigured || !db) throw new Error('Firestore is not initialized.');
  const clean = text.trim();
  if (clean.length < 3) throw new Error('Write at least 3 characters.');
  const now = Date.now();
  const ref = doc(collection(db, 'confessions'));
  await setDoc(ref, {
    id: ref.id,
    uid,
    text: clean.slice(0, 400),
    mood: mood.trim() || 'Secret',
    alias: alias.trim().slice(0, 24) || 'Anonymous Villager',
    createdAt: now,
    expiresAt: now + ONE_DAY_MS,
  });
}

export async function updateConfessionText(id: string, text: string): Promise<void> {
  if (!isFirebaseConfigured || !db) throw new Error('Firestore is not initialized.');
  const clean = text.trim().slice(0, 400);
  if (!clean) throw new Error('Confession text cannot be empty.');
  await updateDoc(doc(db, 'confessions', id), { text: clean });
}

export async function deleteConfession(id: string): Promise<void> {
  if (!isFirebaseConfigured || !db) throw new Error('Firestore is not initialized.');
  await deleteDoc(doc(db, 'confessions', id));
}
