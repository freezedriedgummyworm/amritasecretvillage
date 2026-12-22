import {
  onAuthStateChanged,
  signOut,
  type User,
} from 'firebase/auth';
import { doc, getDoc, runTransaction, setDoc } from 'firebase/firestore';
import { signInWithGoogle } from '../auth';
import { auth, db, isFirebaseConfigured } from './firebase';
import { clearLocalUser, saveLocalUser } from './storage';
import { ADMIN_DISPLAY_NAME, ADMIN_EMAIL, isReservedVisibleName } from '../data/admin';
import type { LaneDoc, McqAnswers, PrivateProfile, UserProfile } from '../types';

async function hydrateOrCreateProfile(u: User): Promise<UserProfile> {
  if (!db) throw new Error('Firestore is not initialized.');

  const email = (u.email ?? '').trim().toLowerCase();
  const isConfiguredAdmin = ADMIN_EMAIL.length > 0 && email === ADMIN_EMAIL;
  const realName = isConfiguredAdmin ? ADMIN_DISPLAY_NAME : u.displayName ?? 'Villager';

  const userRef = doc(db, 'users', u.uid);
  const privateRef = doc(db, 'private_profiles', u.uid);
  const snap = await getDoc(userRef);

  if (snap.exists()) {
    const existing = snap.data() as UserProfile;
    const role = isConfiguredAdmin ? 'admin' : existing.role ?? 'player';
    // Admin is tied ONLY to the verified VITE_ADMIN_EMAIL: keep role/isAdmin/displayName in sync
    if (
      isConfiguredAdmin &&
      (existing.role !== 'admin' || existing.isAdmin !== true || existing.displayName !== ADMIN_DISPLAY_NAME)
    ) {
      await setDoc(
        userRef,
        { role: 'admin', isAdmin: true, displayName: ADMIN_DISPLAY_NAME, email },
        { merge: true }
      ).catch(() => {});
    }
    const profile: UserProfile = {
      ...existing,
      uid: u.uid,
      email,
      displayName: isConfiguredAdmin ? ADMIN_DISPLAY_NAME : existing.displayName || realName,
      role,
      ...(isConfiguredAdmin ? { isAdmin: true } : {}),
    };
    saveLocalUser(profile);
    return profile;
  }

  const publicDoc = {
    uid: u.uid,
    email,
    role: (isConfiguredAdmin ? 'admin' : 'player') as 'admin' | 'player',
    ...(isConfiguredAdmin ? { isAdmin: true, displayName: ADMIN_DISPLAY_NAME } : {}),
    streak: 1,
    vibeCoins: 50,
    quizCompleted: false,
    notificationsEnabled: false,
    friends: [] as string[],
    friendRequests: [],
    createdAt: Date.now(),
    lastActiveAt: Date.now(),
  };
  const privateDoc: PrivateProfile = { realName };

  await setDoc(userRef, publicDoc);
  await setDoc(privateRef, privateDoc);

  const profile: UserProfile = {
    ...publicDoc,
    email,
    displayName: realName,
  };
  saveLocalUser(profile);
  return profile;
}

/**
 * Restore Firebase Auth sessions strictly via onAuthStateChanged.
 * Signed-out users remain locked on the Welcome / Gmail Login Gate.
 */
export function subscribeAuthSession(
  onResolved: (profile: UserProfile | null, err?: string) => void
): () => void {
  if (!isFirebaseConfigured || !auth || !db) {
    onResolved(null);
    return () => {};
  }

  return onAuthStateChanged(auth, async (fbUser) => {
    if (!fbUser) {
      clearLocalUser();
      onResolved(null);
      return;
    }
    try {
      const profile = await hydrateOrCreateProfile(fbUser);
      onResolved(profile);
    } catch (err) {
      onResolved(
        null,
        err instanceof Error ? err.message : 'Could not load your villager profile.'
      );
    }
  });
}

/**
 * Strict Firebase Google (Gmail) Sign-In. No guest skip or mock login.
 * Uses native @capgo/capacitor-social-login on Android/iOS and popup on web.
 */
export async function signInWithCampusGoogle(): Promise<UserProfile | null> {
  if (!isFirebaseConfigured || !auth || !db) {
    throw new Error(
      'Firebase is not configured. Copy .env.example to .env and add your Firebase Web credentials (plus android/app/google-services.json for Android).'
    );
  }

  const cred = await signInWithGoogle();
  return hydrateOrCreateProfile(cred.user);
}

/** Persist all 20 quiz answers & colony placement in Firestore. */
export async function saveQuizCompletion(
  user: UserProfile,
  answers: McqAnswers,
  laneId: string,
  laneName: string,
  houseIndex: number,
  vibeTags: string[]
): Promise<UserProfile> {
  const nextUser: UserProfile = {
    ...user,
    mcqAnswers: answers,
    quizCompleted: true,
    vibeTags,
    laneId,
    laneName,
    houseIndex,
    lastActiveAt: Date.now(),
  };

  if (isFirebaseConfigured && db) {
    await setDoc(
      doc(db, 'users', user.uid),
      {
        mcqAnswers: answers,
        answers,
        quizCompleted: true,
        vibeTags,
        laneId,
        colonyId: laneId,
        laneName,
        houseIndex,
        houseNo: houseIndex + 1,
        lastActiveAt: nextUser.lastActiveAt,
      },
      { merge: true }
    );
  }

  saveLocalUser(nextUser);
  return nextUser;
}

export async function updateUserProfileDetails(
  user: UserProfile,
  updates: { displayName: string; vibeTags: string[]; bio: string },
  lanes: LaneDoc[]
): Promise<UserProfile> {
  const cleanName = updates.displayName.trim().slice(0, 24);
  if (!cleanName) throw new Error('Display name cannot be empty.');
  const isAdm = user.isAdmin === true || user.role === 'admin';
  if (!isAdm && isReservedVisibleName(cleanName)) {
    throw new Error('Only the village admin can use the name "admin".');
  }
  const cleanTags = updates.vibeTags
    .map((t) => t.trim().slice(0, 24))
    .filter(Boolean)
    .slice(0, 6);
  const cleanBio = updates.bio.trim().slice(0, 240);

  const nextUser: UserProfile = {
    ...user,
    displayName: isAdm ? ADMIN_DISPLAY_NAME : cleanName,
    vibeTags: cleanTags,
    bio: cleanBio,
    lastActiveAt: Date.now(),
  };

  if (isFirebaseConfigured && db) {
    await setDoc(
      doc(db, 'users', user.uid),
      {
        displayName: nextUser.displayName,
        vibeTags: cleanTags,
        bio: cleanBio,
        lastActiveAt: nextUser.lastActiveAt,
      },
      { merge: true }
    );

    const targetLane =
      lanes.find((l) => l.residents.some((r) => r.uid === user.uid)) ??
      (user.laneId ? lanes.find((l) => l.id === user.laneId) : undefined);

    if (targetLane) {
      const laneRef = doc(db, 'lanes', targetLane.id);
      await runTransaction(db, async (tx) => {
        const snap = await tx.get(laneRef);
        if (!snap.exists()) return;
        const data = snap.data() as LaneDoc;
        const residents = (data.residents ?? []).map((r) =>
          r.uid === user.uid
            ? {
                ...r,
                displayName: nextUser.displayName,
                sharedTags: cleanTags.slice(0, 3),
                bio: cleanBio,
              }
            : r
        );
        tx.update(laneRef, { residents });
      }).catch(() => {});
    }
  }

  saveLocalUser(nextUser);
  return nextUser;
}

export async function signOutVillage(): Promise<void> {
  if (isFirebaseConfigured && auth) {
    await signOut(auth).catch(() => {});
  }
  clearLocalUser();
}
