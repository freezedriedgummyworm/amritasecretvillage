import { Capacitor } from '@capacitor/core';
import { SocialLogin } from '@capgo/capacitor-social-login';
import {
  GoogleAuthProvider,
  signInWithCredential,
  signInWithPopup,
  type UserCredential,
} from 'firebase/auth';
import { auth } from './services/firebase';

export async function initGoogleLogin(): Promise<void> {
  if (Capacitor.isNativePlatform()) {
    const webClientId = (
      import.meta.env.VITE_GOOGLE_WEB_CLIENT_ID as string | undefined
    )?.trim();
    await SocialLogin.initialize({
      google: {
        webClientId,
      },
    });
  }
}

export async function signInWithGoogle(): Promise<UserCredential> {
  if (Capacitor.isNativePlatform()) {
    const res = await SocialLogin.login({
      provider: 'google',
      options: {},
    });
    const idToken = 'idToken' in res.result ? res.result.idToken : null;
    if (!idToken) {
      throw new Error('Google Sign-In failed: missing ID token.');
    }
    const credential = GoogleAuthProvider.credential(idToken);
    return signInWithCredential(auth, credential);
  }

  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account' });
  return signInWithPopup(auth, provider);
}
