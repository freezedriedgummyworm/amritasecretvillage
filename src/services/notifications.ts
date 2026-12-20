import { Capacitor } from '@capacitor/core';
import { PushNotifications } from '@capacitor/push-notifications';
import { doc, setDoc } from 'firebase/firestore';
import { db, isFirebaseConfigured } from './firebase';
import { saveLocalUser } from './storage';
import type { UserProfile } from '../types';

export type PushRegistrationStatus = 'granted' | 'denied' | 'unsupported' | 'demo';

export async function requestAndRegisterPush(
  user: UserProfile
): Promise<{ status: PushRegistrationStatus; token?: string; user: UserProfile }> {
  if (!Capacitor.isNativePlatform()) {
    const nextUser: UserProfile = {
      ...user,
      notificationsEnabled: true,
      lastActiveAt: Date.now(),
    };
    saveLocalUser(nextUser);
    return { status: 'demo', user: nextUser };
  }

  try {
    let perm = await PushNotifications.checkPermissions();
    if (perm.receive === 'prompt') {
      perm = await PushNotifications.requestPermissions();
    }
    if (perm.receive !== 'granted') {
      return { status: 'denied', user };
    }

    const token = await new Promise<string | undefined>((resolve) => {
      const timeout = window.setTimeout(() => resolve(undefined), 5000);

      PushNotifications.addListener('registration', (t) => {
        window.clearTimeout(timeout);
        resolve(t.value);
      });

      PushNotifications.addListener('registrationError', () => {
        window.clearTimeout(timeout);
        resolve(undefined);
      });

      PushNotifications.register().catch(() => {
        window.clearTimeout(timeout);
        resolve(undefined);
      });
    });

    const nextUser: UserProfile = {
      ...user,
      fcmToken: token ?? user.fcmToken,
      notificationsEnabled: true,
      lastActiveAt: Date.now(),
    };

    if (isFirebaseConfigured && db && token) {
      await setDoc(
        doc(db, 'users', user.uid),
        { fcmToken: token, notificationsEnabled: true },
        { merge: true }
      );
    }

    saveLocalUser(nextUser);
    return { status: 'granted', token, user: nextUser };
  } catch {
    return { status: 'unsupported', user };
  }
}

export function bindForegroundPushListeners(
  onNotify: (title: string, body: string) => void
): () => void {
  if (!Capacitor.isNativePlatform()) return () => {};

  const handles: Array<{ remove: () => Promise<void> }> = [];
  PushNotifications.addListener('pushNotificationReceived', (notification) => {
    onNotify(notification.title ?? 'Secret Village', notification.body ?? '');
  }).then((h) => handles.push(h));

  return () => {
    handles.forEach((h) => {
      h.remove().catch(() => {});
    });
  };
}
