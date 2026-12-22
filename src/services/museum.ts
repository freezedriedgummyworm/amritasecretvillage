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
import type { FruitId, MuseumPostDoc } from '../types';

/** Compress an uploaded image file to a <= 720px JPEG data URL so it fits cleanly in Firestore. */
export async function compressArtworkFile(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read the selected image.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Invalid image file.'));
      img.onload = () => {
        const maxSide = 720;
        let { width, height } = img;
        if (width > maxSide || height > maxSide) {
          if (width >= height) {
            height = Math.round((height * maxSide) / width);
            width = maxSide;
          } else {
            width = Math.round((width * maxSide) / height);
            height = maxSide;
          }
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Canvas not supported.'));
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        const dataUrl = canvas.toDataURL('image/jpeg', 0.72);
        if (dataUrl.length > 750_000) {
          resolve(canvas.toDataURL('image/jpeg', 0.52));
        } else {
          resolve(dataUrl);
        }
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

export function subscribeMuseumPosts(
  cb: (posts: MuseumPostDoc[]) => void,
  onError: (err: Error) => void
): () => void {
  if (!isFirebaseConfigured || !db) {
    cb([]);
    return () => {};
  }
  const q = query(
    collection(db, 'museumPosts'),
    orderBy('createdAt', 'desc'),
    limit(50)
  );
  return onSnapshot(
    q,
    (snap) => {
      cb(snap.docs.map((d) => ({ ...(d.data() as MuseumPostDoc), id: d.id })));
    },
    (err) => onError(err as Error)
  );
}

export async function createMuseumPost(params: {
  uid: string;
  authorName: string;
  fruitId: FruitId;
  paletteId: string;
  title: string;
  description: string;
  imageDataUrl?: string;
}): Promise<void> {
  if (!isFirebaseConfigured || !db) throw new Error('Firestore is not initialized.');
  const title = params.title.trim().slice(0, 80);
  const description = params.description.trim().slice(0, 500);
  if (!title) throw new Error('Please add a title for your artwork or post.');
  if (!description && !params.imageDataUrl) {
    throw new Error('Add an image or a description.');
  }
  const ref = doc(collection(db, 'museumPosts'));
  await setDoc(ref, {
    id: ref.id,
    uid: params.uid,
    authorName: params.authorName,
    fruitId: params.fruitId,
    paletteId: params.paletteId,
    title,
    description,
    ...(params.imageDataUrl ? { imageDataUrl: params.imageDataUrl } : {}),
    likes: [],
    createdAt: Date.now(),
  });
}

export async function toggleMuseumLike(postId: string, uid: string, liked: boolean): Promise<void> {
  if (!isFirebaseConfigured || !db) return;
  await updateDoc(doc(db, 'museumPosts', postId), {
    likes: liked ? arrayRemove(uid) : arrayUnion(uid),
  });
}

export async function updateMuseumPost(
  postId: string,
  updates: { title: string; description: string }
): Promise<void> {
  if (!isFirebaseConfigured || !db) throw new Error('Firestore is not initialized.');
  await updateDoc(doc(db, 'museumPosts', postId), {
    title: updates.title.trim().slice(0, 80),
    description: updates.description.trim().slice(0, 500),
  });
}

export async function deleteMuseumPost(postId: string): Promise<void> {
  if (!isFirebaseConfigured || !db) throw new Error('Firestore is not initialized.');
  await deleteDoc(doc(db, 'museumPosts', postId));
}
