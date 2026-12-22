import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  limit,
  onSnapshot,
  orderBy,
  query,
  updateDoc,
} from 'firebase/firestore';
import { db, isFirebaseConfigured } from './firebase';

export type InAppNotifType = 'gift' | 'note' | 'dm' | 'friend_request' | 'daily_poll';

export interface InAppNotification {
  id: string;
  type: InAppNotifType;
  title: string;
  body: string;
  targetId: string;
  read: boolean;
  createdAt: number;
}

/** Write an in-app notification for another villager (or admin). */
export async function createUserNotification(
  toUid: string,
  payload: Omit<InAppNotification, 'id' | 'read' | 'createdAt'>
): Promise<void> {
  if (!isFirebaseConfigured || !db || !toUid) return;
  await addDoc(collection(db, 'users', toUid, 'notifications'), {
    type: payload.type,
    title: payload.title.slice(0, 100),
    body: payload.body.slice(0, 200),
    targetId: payload.targetId,
    read: false,
    createdAt: Date.now(),
  }).catch(() => {});
}

/**
 * Subscribe to `users/{uid}/notifications`.
 * Ignores pre-existing historical docs on initial snapshot mount when firing `onNewAlert`,
 * while still returning the full unread/recent list for the notification bell inbox.
 */
export function subscribeUserNotifications(
  uid: string,
  cb: (list: InAppNotification[]) => void,
  onNewAlert: (notif: InAppNotification) => void
): () => void {
  if (!isFirebaseConfigured || !db) {
    cb([]);
    return () => {};
  }
  const mountedAt = Date.now();
  let initialDone = false;
  const seen = new Set<string>();

  const q = query(
    collection(db, 'users', uid, 'notifications'),
    orderBy('createdAt', 'desc'),
    limit(40)
  );

  return onSnapshot(
    q,
    (snap) => {
      const list = snap.docs.map((d) => ({
        ...(d.data() as Omit<InAppNotification, 'id'>),
        id: d.id,
      }));
      if (!initialDone) {
        list.forEach((n) => seen.add(n.id));
        initialDone = true;
      } else {
        for (const n of list) {
          if (!seen.has(n.id)) {
            seen.add(n.id);
            if (!n.read && n.createdAt >= mountedAt - 5000) {
              onNewAlert(n);
            }
          }
        }
      }
      cb(list);
    },
    () => cb([])
  );
}

export async function markNotificationRead(uid: string, notifId: string): Promise<void> {
  if (!isFirebaseConfigured || !db) return;
  await updateDoc(doc(db, 'users', uid, 'notifications', notifId), { read: true }).catch(() => {});
}

export async function deleteNotification(uid: string, notifId: string): Promise<void> {
  if (!isFirebaseConfigured || !db) return;
  await deleteDoc(doc(db, 'users', uid, 'notifications', notifId)).catch(() => {});
}
