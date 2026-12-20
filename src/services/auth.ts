import { Capacitor } from '@capacitor/core';
import {
  GoogleAuthProvider,
  getRedirectResult,
  onAuthStateChanged,
  signInWithPopup,
  signInWithRedirect,
  signOut,
  type User,
} from 'firebase/auth';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { auth, db, isFirebaseConfigured } from './firebase';
import { clearLocalUser, saveLocalUser } from './storage';
import { ADMIN_EMAIL } from '../data/admin';
import type { McqAnswers, PrivateProfile, UserProfile } from '../types';

async function hydrateOrCreateProfile(u: User): Promise<UserProfile> {
  if (!db) throw new Error('Firestore is not initialized.');
  const realName = u.displayName ?? 'Villager';
  const email = (u.email ?? '').trim().toLowerCase();
  const isConfiguredAdmin = ADMIN_EMAIL.length > 0 && email === ADMIN_EMAIL;

  const userRef = doc(db, 'users', u.uid);
  const privateRef = doc(db, 'private_profiles', u.uid);
  const snap = await getDoc(userRef);

  if (snap.exists()) {
    const existing = snap.data() as UserProfile;
    const role = isConfiguredAdmin ? 'admin' : existing.role ?? 'player';
    if (isConfiguredAdmin && existing.role !== 'admin') {
      await setDoc(userRef, { role: 'admin', email }, { merge: true }).catch(() => {});
    }
    const profile: UserProfile = {
      ...existing,
      uid: u.uid,
      email,
      displayName: realName,
      role,
    };
    saveLocalUser(profile);
    return profile;
  }

  const publicDoc = {
    uid: u.uid,
    email,
    role: (isConfiguredAdmin ? 'admin' : 'player') as 'admin' | 'player',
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

  // Handle any pending native/WebView redirect result cleanly
  getRedirectResult(auth).catch(() => {});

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
 * Uses redirect flow on native Capacitor Android/iOS WebView and popup on desktop web.
 */
export async function signInWithCampusGoogle(): Promise<UserProfile | null> {
  if (!isFirebaseConfigured || !auth || !db) {
    throw new Error(
      'Firebase is not configured. Copy .env.example to .env and add your Firebase Web credentials (plus android/app/google-services.json for Android).'
    );
  }

  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account' });

  if (Capacitor.isNativePlatform()) {
    const webClientId = (import.meta.env.VITE_GOOGLE_WEB_CLIENT_ID as string | undefined)?.trim();
    if (!webClientId) {
      throw new Error(
        'Native Google Sign-In requires VITE_GOOGLE_WEB_CLIENT_ID in .env and android/app/google-services.json (with SHA-1 added in Firebase Console).'
      );
    }
    await signInWithRedirect(auth, provider);
    return null; // onAuthStateChanged resolves once redirect completes
  }

  const cred = await signInWithPopup(auth, provider);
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

export async function signOutVillage(): Promise<void> {
  if (isFirebaseConfigured && auth) {
    await signOut(auth).catch(() => {});
  }
  clearLocalUser();
}
