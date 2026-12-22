import { runDailyCheckInClient, type CheckInResult } from './economy';
import type { UserProfile } from '../types';

export type { CheckInResult };

/**
 * Daily streak check-in backed by Firestore (users/{uid}.lastCheckInDayNum).
 * Validated by firestore.rules (economyOk): +10 coins and streak increment once per IST day.
 */
export async function runDailyCheckIn(user: UserProfile): Promise<CheckInResult> {
  return runDailyCheckInClient(user);
}
