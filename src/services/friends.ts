import { arrayUnion, doc, updateDoc } from 'firebase/firestore';
import { db, isFirebaseConfigured } from './firebase';
import { saveLocalUser } from './storage';
import type { FriendRequest, UserProfile } from '../types';

const SENT_KEY = 'asv_sent_friend_reqs_v1';

export function loadSentRequests(): string[] {
  try {
    const raw = localStorage.getItem(SENT_KEY);
    return raw ? (JSON.parse(raw) as string[]) : [];
  } catch {
    return [];
  }
}

function saveSentRequests(uids: string[]): void {
  try {
    localStorage.setItem(SENT_KEY, JSON.stringify(uids));
  } catch {
    // ignore
  }
}

export async function sendFriendRequest(
  me: UserProfile,
  targetUid: string
): Promise<{ ok: boolean; sentUids: string[] }> {
  const existing = loadSentRequests();
  if (existing.includes(targetUid) || (me.friends ?? []).includes(targetUid)) {
    return { ok: false, sentUids: existing };
  }

  const req: FriendRequest = {
    fromUid: me.uid,
    fromLabel: me.avatar?.label ?? me.displayName,
    fromFruitId: me.avatar?.fruitId ?? 'mango',
    fromPaletteId: me.avatar?.paletteId ?? 'golden',
    fromLaneName: me.laneName ?? 'Village Square',
    createdAt: Date.now(),
  };

  if (isFirebaseConfigured && db) {
    await updateDoc(doc(db, 'users', targetUid), {
      friendRequests: arrayUnion(req),
    }).catch(() => {});
  }

  const next = [...existing, targetUid];
  saveSentRequests(next);
  return { ok: true, sentUids: next };
}

export async function acceptFriendRequest(
  me: UserProfile,
  fromUid: string
): Promise<UserProfile> {
  const nextFriends = Array.from(new Set([...(me.friends ?? []), fromUid]));
  const nextReqs = (me.friendRequests ?? []).filter((r) => r.fromUid !== fromUid);

  const nextUser: UserProfile = {
    ...me,
    friends: nextFriends,
    friendRequests: nextReqs,
    lastActiveAt: Date.now(),
  };

  if (isFirebaseConfigured && db) {
    await updateDoc(doc(db, 'users', me.uid), {
      friends: nextFriends,
      friendRequests: nextReqs,
    }).catch(() => {});
  }

  saveLocalUser(nextUser);
  return nextUser;
}

export async function declineFriendRequest(
  me: UserProfile,
  fromUid: string
): Promise<UserProfile> {
  const nextReqs = (me.friendRequests ?? []).filter((r) => r.fromUid !== fromUid);
  const nextUser: UserProfile = {
    ...me,
    friendRequests: nextReqs,
    lastActiveAt: Date.now(),
  };

  if (isFirebaseConfigured && db) {
    await updateDoc(doc(db, 'users', me.uid), {
      friendRequests: nextReqs,
    }).catch(() => {});
  }

  saveLocalUser(nextUser);
  return nextUser;
}
