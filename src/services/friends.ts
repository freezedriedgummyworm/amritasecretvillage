import {
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  query,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { db, isFirebaseConfigured } from './firebase';
import { createUserNotification } from './inAppNotifications';
import type { FriendRequest, FruitId, UserProfile } from '../types';

export interface FriendRequestDoc {
  id: string;
  fromUid: string;
  toUid: string;
  fromLabel: string;
  fromFruitId: FruitId;
  fromPaletteId: string;
  fromLaneName: string;
  status: 'pending' | 'accepted' | 'declined';
  createdAt: number;
  updatedAt: number;
}

export function friendshipDocId(a: string, b: string): string {
  return [a, b].sort().join('_');
}

export function friendRequestDocId(fromUid: string, toUid: string): string {
  return `${fromUid}_${toUid}`;
}

/** Subscribe to incoming pending friend requests for `myUid`. */
export function subscribeIncomingRequests(
  myUid: string,
  cb: (reqs: FriendRequest[]) => void,
  onError?: (err: Error) => void
): () => void {
  if (!isFirebaseConfigured || !db) {
    cb([]);
    return () => {};
  }
  const q = query(
    collection(db, 'friendRequests'),
    where('toUid', '==', myUid),
    where('status', '==', 'pending')
  );
  return onSnapshot(
    q,
    (snap) => {
      const list = snap.docs
        .map((d) => d.data() as FriendRequestDoc)
        .sort((a, b) => b.createdAt - a.createdAt)
        .map((d) => ({
          fromUid: d.fromUid,
          fromLabel: d.fromLabel,
          fromFruitId: d.fromFruitId,
          fromPaletteId: d.fromPaletteId,
          fromLaneName: d.fromLaneName,
          createdAt: d.createdAt,
        }));
      cb(list);
    },
    (err) => onError?.(err as Error)
  );
}

/** Subscribe to outgoing pending friend requests sent by `myUid`. */
export function subscribeOutgoingRequests(
  myUid: string,
  cb: (toUids: string[]) => void,
  onError?: (err: Error) => void
): () => void {
  if (!isFirebaseConfigured || !db) {
    cb([]);
    return () => {};
  }
  const q = query(
    collection(db, 'friendRequests'),
    where('fromUid', '==', myUid),
    where('status', '==', 'pending')
  );
  return onSnapshot(
    q,
    (snap) => {
      cb(snap.docs.map((d) => (d.data() as FriendRequestDoc).toUid));
    },
    (err) => onError?.(err as Error)
  );
}

/** Subscribe to symmetric accepted friendships (`friendships` where `users` array-contains `myUid`). */
export function subscribeFriendships(
  myUid: string,
  cb: (friendUids: string[]) => void,
  onError?: (err: Error) => void
): () => void {
  if (!isFirebaseConfigured || !db) {
    cb([]);
    return () => {};
  }
  const q = query(
    collection(db, 'friendships'),
    where('users', 'array-contains', myUid)
  );
  return onSnapshot(
    q,
    (snap) => {
      const out = new Set<string>();
      snap.forEach((d) => {
        const users = (d.data() as { users?: string[] }).users ?? [];
        for (const u of users) {
          if (u && u !== myUid) out.add(u);
        }
      });
      cb(Array.from(out));
    },
    (err) => onError?.(err as Error)
  );
}

export async function sendFriendRequest(
  me: UserProfile,
  targetUid: string
): Promise<void> {
  if (!isFirebaseConfigured || !db) throw new Error('Firestore is not initialized.');
  if (!targetUid || targetUid === me.uid) throw new Error('Cannot send a friend request to yourself.');

  const id = friendRequestDocId(me.uid, targetUid);
  const now = Date.now();
  await setDoc(doc(db, 'friendRequests', id), {
    fromUid: me.uid,
    toUid: targetUid,
    fromLabel: me.avatar?.label ?? me.displayName,
    fromFruitId: me.avatar?.fruitId ?? 'mango',
    fromPaletteId: me.avatar?.paletteId ?? 'golden',
    fromLaneName: me.laneName ?? 'Village Square',
    status: 'pending',
    createdAt: now,
    updatedAt: now,
  });

  await createUserNotification(targetUid, {
    type: 'friend_request',
    title: '💌 New Friend Request!',
    body: `${me.avatar?.label ?? me.displayName} wants to be friends in the village.`,
    targetId: me.uid,
  });
}

export async function cancelFriendRequest(myUid: string, targetUid: string): Promise<void> {
  if (!isFirebaseConfigured || !db) throw new Error('Firestore is not initialized.');
  await deleteDoc(doc(db, 'friendRequests', friendRequestDocId(myUid, targetUid)));
}

export async function acceptFriendRequest(
  myUid: string,
  fromUid: string
): Promise<void> {
  if (!isFirebaseConfigured || !db) throw new Error('Firestore is not initialized.');
  const reqId = friendRequestDocId(fromUid, myUid);
  const pair = [myUid, fromUid].sort();
  const pairId = `${pair[0]}_${pair[1]}`;

  await setDoc(doc(db, 'friendships', pairId), {
    users: pair,
    createdAt: Date.now(),
  });

  await updateDoc(doc(db, 'friendRequests', reqId), {
    status: 'accepted',
    updatedAt: Date.now(),
  });
}

export async function declineFriendRequest(
  myUid: string,
  fromUid: string
): Promise<void> {
  if (!isFirebaseConfigured || !db) throw new Error('Firestore is not initialized.');
  await updateDoc(doc(db, 'friendRequests', friendRequestDocId(fromUid, myUid)), {
    status: 'declined',
    updatedAt: Date.now(),
  });
}
