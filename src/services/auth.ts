import { GoogleAuthProvider, signInWithPopup, signOut } from 'firebase/auth';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { auth, db, isFirebaseConfigured } from './firebase';
import { clearLocalUser, loadLocalUser, saveLocalUser } from './storage';
import type { PrivateProfile, UserProfile } from '../types';

export async function signInWithCampusGoogle(): Promise<UserProfile> {
  if (!isFirebaseConfigured || !auth || !db) {
    // Seamless Demo Mode for local preview before Firebase keys are added
    const existing = loadLocalUser();
    if (existing) return existing;
    const demoUser: UserProfile = {
      uid: `demo-${Math.random().toString(36).slice(2, 9)}`,
      email: 'student@amrita.edu',
      displayName: 'Campus Explorer',
      role: 'player',
      streak: 1,
      vibeCoins: 50,
      notificationsEnabled: false,
      friends: ['seed-1', 'seed-5'],
      friendRequests: [
        {
          fromUid: 'seed-4',
          fromLabel: 'Butter Banana',
          fromFruitId: 'banana',
          fromPaletteId: 'butter',
          fromLaneName: '2 AM Maggi Lane',
          createdAt: Date.now() - 1800000,
        },
      ],
      isDemo: true,
      createdAt: Date.now(),
      lastActiveAt: Date.now(),
    };
    saveLocalUser(demoUser);
    return demoUser;
  }

  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account' });
  const cred = await signInWithPopup(auth, provider);
  const u = cred.user;
  const realName = u.displayName ?? 'Villager';
  const email = u.email ?? '';

  const userRef = doc(db, 'users', u.uid);
  const privateRef = doc(db, 'private_profiles', u.uid);
  const snap = await getDoc(userRef);

  if (snap.exists()) {
    const profile = { ...(snap.data() as UserProfile), uid: u.uid, email, displayName: realName };
    saveLocalUser(profile);
    return profile;
  }

  // Public doc: NO real name / email (players stay masked as their fruit until the 10-day unlock)
  const publicDoc = {
    uid: u.uid,
    role: 'player',
    streak: 1,
    vibeCoins: 50,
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
    role: 'player',
    email,
    displayName: realName,
  };
  saveLocalUser(profile);
  return profile;
}

export async function signOutVillage(): Promise<void> {
  if (isFirebaseConfigured && auth) {
    await signOut(auth).catch(() => {});
  }
  clearLocalUser();
}
