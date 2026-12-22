import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  setDoc,
  startAfter,
  updateDoc,
  where,
  type DocumentData,
  type QuerySnapshot,
} from 'firebase/firestore';
import { db, isFirebaseConfigured } from './firebase';
import { createUserNotification } from './inAppNotifications';
import { ADMIN_DISPLAY_NAME, DEMO_ADMIN_PROFILE } from '../data/admin';
import type {
  AdminCategory,
  AdminMessage,
  AdminPublicProfile,
  AvatarRef,
  CorkboardPin,
  NoticeboardPost,
  UserProfile,
} from '../types';

// Low-RAM caps for every query / realtime listener
export const INBOX_PAGE_SIZE = 20;
export const THREAD_CAP = 30;
export const BOARD_CAP = 10;
const UNREAD_CAP = 99;

const live = (): boolean => isFirebaseConfigured && db !== null;

function mapDocs<T>(snap: QuerySnapshot<DocumentData>): T[] {
  return snap.docs.map((d) => ({ ...(d.data() as object), id: d.id }) as T);
}

function avatarRef(user: UserProfile): AvatarRef | null {
  return user.avatar
    ? { fruitId: user.avatar.fruitId, paletteId: user.avatar.paletteId, label: user.avatar.label }
    : null;
}

// ---------------- admin public identity ----------------

export async function fetchAdminProfile(): Promise<AdminPublicProfile> {
  if (!live()) return DEMO_ADMIN_PROFILE;
  try {
    const snap = await getDoc(doc(db!, 'public', 'admin'));
    if (snap.exists()) return snap.data() as AdminPublicProfile;
  } catch {
    // fall through
  }
  return DEMO_ADMIN_PROFILE;
}

/** Called by the admin client so every villager can render the crowned avatar + `admin` name. */
export async function publishAdminProfile(user: UserProfile): Promise<void> {
  if (!live() || !user.avatar) return;
  await setDoc(
    doc(db!, 'public', 'admin'),
    {
      uid: user.uid,
      realName: ADMIN_DISPLAY_NAME,
      fruitId: user.avatar.fruitId,
      paletteId: user.avatar.paletteId,
    },
    { merge: true }
  ).catch(() => {});
}

// ---------------- Player -> admin (Day 1 access) ----------------

export async function sendToAdmin(
  user: UserProfile,
  category: AdminCategory,
  text: string,
  anonymous: boolean
): Promise<void> {
  if (!live()) throw new Error('Firestore is not initialized.');
  const isAnon = anonymous && category !== 'direct';
  const msg: Omit<AdminMessage, 'id'> = {
    direction: 'to_admin',
    category,
    text: text.trim().slice(0, 1000),
    threadUid: isAnon ? null : user.uid,
    anonymous: isAnon,
    senderAvatar: isAnon ? null : avatarRef(user),
    senderLane: isAnon ? null : user.laneName ?? null,
    read: false,
    createdAt: Date.now(),
    replyToId: null,
  };
  await addDoc(collection(db!, 'admin_messages'), msg);
}

/** Player's own admin thread (letters + replies), newest 30, oldest-first for rendering. */
export function subscribeMyAdminThread(uid: string, cb: (msgs: AdminMessage[]) => void): () => void {
  if (!live()) {
    cb([]);
    return () => {};
  }
  const q = query(
    collection(db!, 'admin_messages'),
    where('threadUid', '==', uid),
    orderBy('createdAt', 'desc'),
    limit(THREAD_CAP)
  );
  return onSnapshot(
    q,
    (snap) => cb(mapDocs<AdminMessage>(snap).reverse()),
    () => cb([])
  );
}

// ---------------- admin Inbox (paginated) ----------------

export function subscribeInboxHead(
  cb: (msgs: AdminMessage[]) => void,
  onError: (msg: string) => void
): () => void {
  if (!live()) {
    onError('Firestore is not initialized.');
    return () => {};
  }
  const q = query(
    collection(db!, 'admin_messages'),
    orderBy('createdAt', 'desc'),
    limit(INBOX_PAGE_SIZE * 2)
  );
  return onSnapshot(
    q,
    (snap) =>
      cb(
        mapDocs<AdminMessage>(snap)
          .filter((m) => m.direction === 'to_admin')
          .slice(0, INBOX_PAGE_SIZE)
      ),
    (err) =>
      onError(
        err.code === 'permission-denied'
          ? 'Publish firestore.rules in Firebase Console (Firestore → Rules) to unlock Admin Inbox.'
          : `Inbox error (${err.code}): ${err.message}`
      )
  );
}

export async function fetchInboxPage(afterCreatedAt: number): Promise<AdminMessage[]> {
  if (!live()) return [];
  const q = query(
    collection(db!, 'admin_messages'),
    orderBy('createdAt', 'desc'),
    startAfter(afterCreatedAt),
    limit(INBOX_PAGE_SIZE * 2)
  );
  return mapDocs<AdminMessage>(await getDocs(q))
    .filter((m) => m.direction === 'to_admin')
    .slice(0, INBOX_PAGE_SIZE);
}

export function subscribeUnreadCount(cb: (n: number) => void): () => void {
  if (!live()) {
    cb(0);
    return () => {};
  }
  const q = query(
    collection(db!, 'admin_messages'),
    where('direction', '==', 'to_admin'),
    where('read', '==', false),
    limit(UNREAD_CAP)
  );
  return onSnapshot(
    q,
    (snap) => cb(snap.size),
    () => cb(0)
  );
}

export async function markAdminMessageRead(id: string, read: boolean): Promise<void> {
  if (!live()) return;
  await updateDoc(doc(db!, 'admin_messages', id), { read });
}

export async function deleteAdminMessage(id: string): Promise<void> {
  if (!live()) return;
  await deleteDoc(doc(db!, 'admin_messages', id));
}

/** Reply Directly — lands in the player's admin thread; Cloud Function sends the push. */
export async function replyDirect(original: AdminMessage, text: string): Promise<void> {
  if (!live()) throw new Error('Firestore is not initialized.');
  if (!original.threadUid) throw new Error('Anonymous letters can only be answered on the Corkboard.');
  const reply: Omit<AdminMessage, 'id'> = {
    direction: 'to_player',
    category: original.category,
    text: text.trim().slice(0, 1000),
    threadUid: original.threadUid,
    anonymous: false,
    senderAvatar: null,
    senderLane: null,
    read: false,
    createdAt: Date.now(),
    replyToId: original.id,
  };
  await addDoc(collection(db!, 'admin_messages'), reply);
  if (!original.read) await markAdminMessageRead(original.id, true);
  await createUserNotification(original.threadUid, {
    type: 'note',
    title: '👑 admin replied!',
    body: reply.text.slice(0, 120),
    targetId: original.id,
  });
}

// ---------------- Postbox Corkboard ----------------

export async function pinPublicReply(original: AdminMessage, reply: string): Promise<void> {
  if (!live()) throw new Error('Firestore is not initialized.');
  const pin: Omit<CorkboardPin, 'id'> = {
    question: original.text,
    reply: reply.trim().slice(0, 1000),
    category: original.category,
    askedBy: original.anonymous ? null : original.senderAvatar,
    createdAt: Date.now(),
  };
  await addDoc(collection(db!, 'corkboard'), pin);
  if (!original.read) await markAdminMessageRead(original.id, true);
}

export function subscribeCorkboard(cb: (pins: CorkboardPin[]) => void): () => void {
  if (!live()) {
    cb([]);
    return () => {};
  }
  const q = query(collection(db!, 'corkboard'), orderBy('createdAt', 'desc'), limit(BOARD_CAP));
  return onSnapshot(q, (snap) => cb(mapDocs<CorkboardPin>(snap)), () => cb([]));
}

// ---------------- Village Noticeboard ----------------

export async function postToNoticeboard(
  title: string,
  body: string,
  source: AdminMessage | null
): Promise<void> {
  if (!live()) throw new Error('Firestore is not initialized.');
  const post: Omit<NoticeboardPost, 'id'> = {
    title: title.trim().slice(0, 80),
    body: body.trim().slice(0, 1000),
    suggestedBy: source && !source.anonymous ? source.senderAvatar : null,
    suggestedAnon: Boolean(source?.anonymous),
    createdAt: Date.now(),
  };
  await addDoc(collection(db!, 'noticeboard'), post);
  if (source && !source.read) await markAdminMessageRead(source.id, true);
}

export function subscribeNoticeboard(cb: (posts: NoticeboardPost[]) => void): () => void {
  if (!live()) {
    cb([]);
    return () => {};
  }
  const q = query(collection(db!, 'noticeboard'), orderBy('createdAt', 'desc'), limit(BOARD_CAP));
  return onSnapshot(q, (snap) => cb(mapDocs<NoticeboardPost>(snap)), () => cb([]));
}
