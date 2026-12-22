import { Capacitor } from '@capacitor/core';
import { PushNotifications } from '@capacitor/push-notifications';
import { arrayUnion, doc, setDoc } from 'firebase/firestore';
import { db, isFirebaseConfigured } from './firebase';
import { saveLocalUser } from './storage';
import type { UserProfile } from '../types';

export type PushRegistrationStatus = 'granted' | 'denied' | 'unsupported' | 'demo';

export const VILLAGE_ALERT_CHANNEL_ID = 'village_alerts';

async function ensureAndroidChannel(): Promise<void> {
  if (Capacitor.getPlatform() !== 'android') return;
  try {
    await PushNotifications.createChannel({
      id: VILLAGE_ALERT_CHANNEL_ID,
      name: 'Village Alerts',
      description: 'Gifts, notes, chat messages, friend requests, and polls',
      importance: 4, // High importance (heads-up + sound)
      visibility: 1,
      sound: 'default',
      vibration: true,
    });
  } catch {
    // ignore if channel already exists or unsupported
  }
}

export async function requestAndRegisterPush(
  user: UserProfile
): Promise<{ status: PushRegistrationStatus; token?: string; user: UserProfile }> {
  if (!Capacitor.isNativePlatform()) {
    // Web Notification API fallback on browser previews
    if (typeof window !== 'undefined' && 'Notification' in window) {
      let perm = Notification.permission;
      if (perm === 'default') {
        perm = await Notification.requestPermission().catch(() => 'denied' as NotificationPermission);
      }
      if (perm === 'denied') return { status: 'denied', user };
    }
    const nextUser: UserProfile = {
      ...user,
      notificationsEnabled: true,
      lastActiveAt: Date.now(),
    };
    if (isFirebaseConfigured && db) {
      await setDoc(doc(db, 'users', user.uid), { notificationsEnabled: true }, { merge: true }).catch(() => {});
    }
    saveLocalUser(nextUser);
    return { status: 'demo', user: nextUser };
  }

  try {
    await ensureAndroidChannel();
    let perm = await PushNotifications.checkPermissions();
    if (perm.receive === 'prompt' || perm.receive === 'prompt-with-rationale') {
      perm = await PushNotifications.requestPermissions();
    }
    if (perm.receive !== 'granted') {
      return { status: 'denied', user };
    }

    const token = await new Promise<string | undefined>((resolve) => {
      const timeout = window.setTimeout(() => resolve(undefined), 6000);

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

    if (isFirebaseConfigured && db) {
      if (token) {
        await setDoc(
          doc(db, 'users', user.uid),
          {
            fcmToken: token,
            fcmTokens: arrayUnion(token),
            notificationsEnabled: true,
          },
          { merge: true }
        );
        await setDoc(
          doc(db, 'users', user.uid, 'fcmTokens', token),
          { token, platform: Capacitor.getPlatform(), updatedAt: Date.now() },
          { merge: true }
        ).catch(() => {});
      } else {
        await setDoc(doc(db, 'users', user.uid), { notificationsEnabled: true }, { merge: true });
      }
    }

    saveLocalUser(nextUser);
    return { status: 'granted', token, user: nextUser };
  } catch {
    return { status: 'unsupported', user };
  }
}

export async function syncPushTokenIfEnabled(user: UserProfile): Promise<void> {
  if (!user.notificationsEnabled || !Capacitor.isNativePlatform()) return;
  try {
    await ensureAndroidChannel();
    const perm = await PushNotifications.checkPermissions();
    if (perm.receive !== 'granted') return;
    await requestAndRegisterPush(user);
  } catch {
    // ignore
  }
}

export async function disablePushNotifications(user: UserProfile): Promise<UserProfile> {
  const nextUser: UserProfile = { ...user, notificationsEnabled: false, lastActiveAt: Date.now() };
  if (isFirebaseConfigured && db) {
    await setDoc(doc(db, 'users', user.uid), { notificationsEnabled: false }, { merge: true }).catch(() => {});
  }
  saveLocalUser(nextUser);
  return nextUser;
}

export function bindForegroundPushListeners(
  onNotify: (title: string, body: string, data?: Record<string, string>) => void,
  onActionTap?: (data: Record<string, string>) => void
): () => void {
  if (!Capacitor.isNativePlatform()) return () => {};

  ensureAndroidChannel().catch(() => {});
  const handles: Array<{ remove: () => Promise<void> }> = [];
  PushNotifications.addListener('pushNotificationReceived', (notification) => {
    onNotify(
      notification.title ?? 'Secret Village',
      notification.body ?? '',
      (notification.data as Record<string, string> | undefined) ?? undefined
    );
  }).then((h) => handles.push(h));

  PushNotifications.addListener('pushNotificationActionPerformed', (action) => {
    const data = (action.notification.data as Record<string, string> | undefined) ?? {};
    onActionTap?.(data);
  }).then((h) => handles.push(h));

  return () => {
    handles.forEach((h) => {
      h.remove().catch(() => {});
    });
  };
}
