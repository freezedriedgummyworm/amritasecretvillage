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

export interface FoodPostDoc {
  id: string;
  uid: string;
  authorName?: string;
  mealTag: string;
  caption: string;
  imageDataUrl: string;
  likes: string[];
  createdAt: number;
}

export function subscribeFoodPosts(
  cb: (posts: FoodPostDoc[]) => void,
  onError: (err: Error) => void
): () => void {
  if (!isFirebaseConfigured || !db) {
    cb([]);
    return () => {};
  }
  const q = query(collection(db, 'foodPosts'), orderBy('createdAt', 'desc'), limit(50));
  return onSnapshot(
    q,
    (snap) => {
      cb(snap.docs.map((d) => ({ ...(d.data() as FoodPostDoc), id: d.id })));
    },
    (err) => onError(err as Error)
  );
}

export async function createFoodPost(params: {
  uid: string;
  authorName: string;
  mealTag: string;
  caption: string;
  imageDataUrl: string;
}): Promise<void> {
  if (!isFirebaseConfigured || !db) throw new Error('Firestore is not initialized.');
  if (!params.imageDataUrl) throw new Error('Please choose a photo of your food.');
  const ref = doc(collection(db, 'foodPosts'));
  await setDoc(ref, {
    id: ref.id,
    uid: params.uid,
    authorName: params.authorName,
    mealTag: params.mealTag.trim() || 'Dosa / Idly',
    caption: params.caption.trim().slice(0, 240),
    imageDataUrl: params.imageDataUrl,
    likes: [],
    createdAt: Date.now(),
  });
}

export async function toggleFoodLike(postId: string, uid: string, liked: boolean): Promise<void> {
  if (!isFirebaseConfigured || !db) return;
  await updateDoc(doc(db, 'foodPosts', postId), {
    likes: liked ? arrayRemove(uid) : arrayUnion(uid),
  });
}

export async function deleteFoodPost(postId: string): Promise<void> {
  if (!isFirebaseConfigured || !db) throw new Error('Firestore is not initialized.');
  await deleteDoc(doc(db, 'foodPosts', postId));
}
