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
import { demoId, demoMutate, demoState, demoSubscribe } from './demoStore';
import { DEMO_ADMIN_PROFILE } from '../data/admin';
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

const byNewest = (a: { createdAt: number }, b: { createdAt: number }) => b.createdAt - a.createdAt;

// ---------------- DA ADMIN public identity ----------------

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

/** Called by the admin client so every villager can render the crowned avatar + real name. */
export async function publishAdminProfile(user: UserProfile): Promise<void> {
  if (!live() || !user.avatar) return;
  await setDoc(
    doc(db!, 'public', 'admin'),
    {
      uid: user.uid,
      realName: user.displayName,
      fruitId: user.avatar.fruitId,
      paletteId: user.avatar.paletteId,
    },
    { merge: true }
  ).catch(() => {});
}

// ---------------- Player -> DA ADMIN (Day 1 access) ----------------

export async function sendToAdmin(
  user: UserProfile,
  category: AdminCategory,
  text: string,
  anonymous: boolean
): Promise<void> {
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

  if (!live()) {
    demoMutate((s) => {
      s.adminMessages.push({ ...msg, id: demoId('msg') });
    });
    return;
  }
  await addDoc(collection(db!, 'admin_messages'), msg);
}

/** Player's own DA ADMIN thread (letters + replies), newest 30, oldest-first for rendering. */
export function subscribeMyAdminThread(uid: string, cb: (msgs: AdminMessage[]) => void): () => void {
  if (!live()) {
    const emit = () =>
      cb(
        demoState()
          .adminMessages.filter((m) => m.threadUid === uid)
          .sort((a, b) => a.createdAt - b.createdAt)
          .slice(-THREAD_CAP)
      );
    emit();
    return demoSubscribe(emit);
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

// ---------------- DA ADMIN Inbox (paginated) ----------------

export function subscribeInboxHead(
  cb: (msgs: AdminMessage[]) => void,
  onError: (msg: string) => void
): () => void {
  if (!live()) {
    const emit = () =>
      cb(
        demoState()
          .adminMessages.filter((m) => m.direction === 'to_admin')
          .sort(byNewest)
          .slice(0, INBOX_PAGE_SIZE)
      );
    emit();
    return demoSubscribe(emit);
  }
  const q = query(
    collection(db!, 'admin_messages'),
    where('direction', '==', 'to_admin'),
    orderBy('createdAt', 'desc'),
    limit(INBOX_PAGE_SIZE)
  );
  return onSnapshot(
    q,
    (snap) => cb(mapDocs<AdminMessage>(snap)),
    () =>
      onError(
        'Inbox locked by security rules. Set users/{your uid}.role = "admin" in the Firebase console.'
      )
  );
}

export async function fetchInboxPage(afterCreatedAt: number): Promise<AdminMessage[]> {
  if (!live()) {
    return demoState()
      .adminMessages.filter((m) => m.direction === 'to_admin' && m.createdAt < afterCreatedAt)
      .sort(byNewest)
      .slice(0, INBOX_PAGE_SIZE);
  }
  const q = query(
    collection(db!, 'admin_messages'),
    where('direction', '==', 'to_admin'),
    orderBy('createdAt', 'desc'),
    startAfter(afterCreatedAt),
    limit(INBOX_PAGE_SIZE)
  );
  return mapDocs<AdminMessage>(await getDocs(q));
}

export function subscribeUnreadCount(cb: (n: number) => void): () => void {
  if (!live()) {
    const emit = () =>
      cb(demoState().adminMessages.filter((m) => m.direction === 'to_admin' && !m.read).length);
    emit();
    return demoSubscribe(emit);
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
  if (!live()) {
    demoMutate((s) => {
      const m = s.adminMessages.find((x) => x.id === id);
      if (m) m.read = read;
    });
    return;
  }
  await updateDoc(doc(db!, 'admin_messages', id), { read });
}

export async function deleteAdminMessage(id: string): Promise<void> {
  if (!live()) {
    demoMutate((s) => {
      s.adminMessages = s.adminMessages.filter((x) => x.id !== id);
    });
    return;
  }
  await deleteDoc(doc(db!, 'admin_messages', id));
}

/** Reply Directly — lands in the player's DA ADMIN thread; Cloud Function sends the push. */
export async function replyDirect(original: AdminMessage, text: string): Promise<void> {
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
  if (!live()) {
    demoMutate((s) => {
      s.adminMessages.push({ ...reply, id: demoId('reply') });
      const m = s.adminMessages.find((x) => x.id === original.id);
      if (m) m.read = true;
    });
    return;
  }
  await addDoc(collection(db!, 'admin_messages'), reply);
  if (!original.read) await markAdminMessageRead(original.id, true);
}

// ---------------- Postbox Corkboard ----------------

export async function pinPublicReply(original: AdminMessage, reply: string): Promise<void> {
  const pin: Omit<CorkboardPin, 'id'> = {
    question: original.text,
    reply: reply.trim().slice(0, 1000),
    category: original.category,
    askedBy: original.anonymous ? null : original.senderAvatar,
    createdAt: Date.now(),
  };
  if (!live()) {
    demoMutate((s) => {
      s.corkboard.push({ ...pin, id: demoId('pin') });
      const m = s.adminMessages.find((x) => x.id === original.id);
      if (m) m.read = true;
    });
    return;
  }
  await addDoc(collection(db!, 'corkboard'), pin);
  if (!original.read) await markAdminMessageRead(original.id, true);
}

export function subscribeCorkboard(cb: (pins: CorkboardPin[]) => void): () => void {
  if (!live()) {
    const emit = () => cb([...demoState().corkboard].sort(byNewest).slice(0, BOARD_CAP));
    emit();
    return demoSubscribe(emit);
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
  const post: Omit<NoticeboardPost, 'id'> = {
    title: title.trim().slice(0, 80),
    body: body.trim().slice(0, 1000),
    suggestedBy: source && !source.anonymous ? source.senderAvatar : null,
    suggestedAnon: Boolean(source?.anonymous),
    createdAt: Date.now(),
  };
  if (!live()) {
    demoMutate((s) => {
      s.noticeboard.push({ ...post, id: demoId('notice') });
      if (source) {
        const m = s.adminMessages.find((x) => x.id === source.id);
        if (m) m.read = true;
      }
    });
    return;
  }
  await addDoc(collection(db!, 'noticeboard'), post);
  if (source && !source.read) await markAdminMessageRead(source.id, true);
}

export function subscribeNoticeboard(cb: (posts: NoticeboardPost[]) => void): () => void {
  if (!live()) {
    const emit = () => cb([...demoState().noticeboard].sort(byNewest).slice(0, BOARD_CAP));
    emit();
    return demoSubscribe(emit);
  }
  const q = query(collection(db!, 'noticeboard'), orderBy('createdAt', 'desc'), limit(BOARD_CAP));
  return onSnapshot(q, (snap) => cb(mapDocs<NoticeboardPost>(snap)), () => cb([]));
}
