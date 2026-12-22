import { Capacitor } from '@capacitor/core';
import { Haptics, ImpactStyle, NotificationType } from '@capacitor/haptics';

const isNative = () => Capacitor.isNativePlatform();

let hapticsEnabled = true;
export function setHapticsEnabled(on: boolean): void {
  hapticsEnabled = on;
}
export function isHapticsEnabled(): boolean {
  return hapticsEnabled;
}

export async function hapticTap(): Promise<void> {
  if (!isNative() || !hapticsEnabled) return;
  try {
    await Haptics.impact({ style: ImpactStyle.Light });
  } catch {
    // Ignore on unsupported hardware
  }
}

export async function hapticMedium(): Promise<void> {
  if (!isNative() || !hapticsEnabled) return;
  try {
    await Haptics.impact({ style: ImpactStyle.Medium });
  } catch {
    // Ignore
  }
}

export async function hapticSuccess(): Promise<void> {
  if (!isNative() || !hapticsEnabled) return;
  try {
    await Haptics.notification({ type: NotificationType.Success });
  } catch {
    // Ignore
  }
}

export async function hapticWarning(): Promise<void> {
  if (!isNative() || !hapticsEnabled) return;
  try {
    await Haptics.notification({ type: NotificationType.Warning });
  } catch {
    // Ignore
  }
}
