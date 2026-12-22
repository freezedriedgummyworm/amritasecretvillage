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
  updateDoc,
} from 'firebase/firestore';
import { db, isFirebaseConfigured } from './firebase';
import type { FruitId } from '../types';

export interface AcademicGossipDoc {
  id: string;
  uid: string;
  anonymous: boolean;
  authorName: string;
  realAuthorName?: string;
  fruitId: FruitId;
  paletteId: string;
  tag: string;
  text: string;
  imageDataUrl?: string;
  likes: string[];
  createdAt: number;
}

export function subscribeAcademicGossip(
  cb: (posts: AcademicGossipDoc[]) => void,
  onError: (err: Error) => void
): () => void {
  if (!isFirebaseConfigured || !db) {
    cb([]);
    return () => {};
  }
  const q = query(
    collection(db, 'academicGossip'),
    orderBy('createdAt', 'desc'),
    limit(60)
  );
  return onSnapshot(
    q,
    (snap) => {
      cb(snap.docs.map((d) => ({ ...(d.data() as AcademicGossipDoc), id: d.id })));
    },
    (err) => onError(err as Error)
  );
}

export async function createAcademicGossip(params: {
  uid: string;
  anonymous: boolean;
  authorName: string;
  fruitId: FruitId;
  paletteId: string;
  tag: string;
  text: string;
  imageDataUrl?: string;
}): Promise<void> {
  if (!isFirebaseConfigured || !db) throw new Error('Firestore is not initialized.');
  const cleanText = params.text.trim().slice(0, 500);
  if (!cleanText && !params.imageDataUrl) {
    throw new Error('Write some academic gossip or attach a picture.');
  }
  const ref = doc(collection(db, 'academicGossip'));
  await setDoc(ref, {
    id: ref.id,
    uid: params.uid,
    anonymous: params.anonymous,
    authorName: params.anonymous ? 'Anonymous Student' : params.authorName,
    realAuthorName: params.authorName,
    fruitId: params.fruitId,
    paletteId: params.paletteId,
    tag: params.tag.trim() || 'Academic Tea',
    text: cleanText,
    ...(params.imageDataUrl ? { imageDataUrl: params.imageDataUrl } : {}),
    likes: [],
    createdAt: Date.now(),
  });
}

export async function toggleAcademicGossipLike(
  postId: string,
  uid: string,
  liked: boolean
): Promise<void> {
  if (!isFirebaseConfigured || !db) return;
  await updateDoc(doc(db, 'academicGossip', postId), {
    likes: liked ? arrayRemove(uid) : arrayUnion(uid),
  });
}

export async function updateAcademicGossip(postId: string, text: string): Promise<void> {
  if (!isFirebaseConfigured || !db) throw new Error('Firestore is not initialized.');
  await updateDoc(doc(db, 'academicGossip', postId), {
    text: text.trim().slice(0, 500),
  });
}

export async function deleteAcademicGossip(postId: string): Promise<void> {
  if (!isFirebaseConfigured || !db) throw new Error('Firestore is not initialized.');
  await deleteDoc(doc(db, 'academicGossip', postId));
}
