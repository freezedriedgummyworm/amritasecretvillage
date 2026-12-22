import {
  collection,
  doc,
  getDocs,
  limit,
  runTransaction,
} from 'firebase/firestore';
import { db, isFirebaseConfigured } from './firebase';
import { saveLocalClaims, saveLocalUser } from './storage';
import { isAdminUser, isReservedVisibleName } from '../data/admin';
import { formatComboLabel, makeComboId } from '../data/fruits';
import type { AvatarClaim, FruitId, UserProfile } from '../types';

export async function fetchClaimsMap(): Promise<Record<string, AvatarClaim>> {
  if (!isFirebaseConfigured || !db) {
    throw new Error('Firestore is not initialized.');
  }

  const snap = await getDocs(collection(db, 'claims'));
  const map: Record<string, AvatarClaim> = {};
  snap.forEach((d) => {
    const data = d.data() as AvatarClaim;
    map[d.id] = data;
  });
  saveLocalClaims(map);
  return map;
}

export async function fetchRecentLanesPreview(): Promise<number> {
  if (!isFirebaseConfigured || !db) return 0;
  try {
    const snap = await getDocs(collection(db, 'lanes'));
    return Math.min(snap.size, 50);
  } catch {
    return 0;
  }
}

export interface ClaimResult {
  ok: boolean;
  reason?: string;
  claim?: AvatarClaim;
  user?: UserProfile;
}

export async function claimFruitComboAtomic(
  user: UserProfile,
  fruitId: FruitId,
  paletteId: string,
  visibleName?: string
): Promise<ClaimResult> {
  if (!isFirebaseConfigured || !db) {
    return { ok: false, reason: 'Firestore is not initialized. Check your connection.' };
  }

  const comboId = makeComboId(fruitId, paletteId);
  const comboLabel = formatComboLabel(fruitId, paletteId);
  const cleanName = visibleName?.trim().replace(/\s+/g, ' ').slice(0, 20) ?? '';

  if (cleanName && !isAdminUser(user) && isReservedVisibleName(cleanName)) {
    return { ok: false, reason: 'That name is reserved — pick another!' };
  }

  const label = cleanName || comboLabel;

  try {
    const claimRef = doc(db, 'claims', comboId);
    const userRef = doc(db, 'users', user.uid);

    const claim = await runTransaction(db, async (tx) => {
      const existing = await tx.get(claimRef);
      if (existing.exists()) {
        const data = existing.data() as AvatarClaim;
        throw new Error(`Claimed by a resident of ${data.laneName}`);
      }
      const nextClaim: AvatarClaim = {
        comboId,
        fruitId,
        paletteId,
        displayName: comboLabel,
        uid: user.uid,
        laneName: user.laneName ?? 'Village Square',
        claimedAt: Date.now(),
      };
      tx.set(claimRef, nextClaim);
      tx.set(
        userRef,
        {
          displayName: isAdminUser(user) ? user.displayName : label,
          avatar: { comboId, fruitId, paletteId, label },
          lastActiveAt: Date.now(),
        },
        { merge: true }
      );
      return nextClaim;
    });

    const nextUser: UserProfile = {
      ...user,
      displayName: isAdminUser(user) ? user.displayName : label,
      avatar: { comboId, fruitId, paletteId, label },
      lastActiveAt: Date.now(),
    };
    saveLocalUser(nextUser);

    return { ok: true, claim, user: nextUser };
  } catch (err) {
    return {
      ok: false,
      reason: err instanceof Error ? err.message : 'That combo was just claimed!',
    };
  }
}

export const DEFAULT_QUERY_CAP = 30;
export { limit };
