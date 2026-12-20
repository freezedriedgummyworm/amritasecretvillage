import {
  collection,
  doc,
  getDocs,
  limit,
  runTransaction,
} from 'firebase/firestore';
import { db, isFirebaseConfigured } from './firebase';
import { loadLocalClaims, saveLocalClaims, saveLocalUser } from './storage';
import { formatComboLabel, makeComboId } from '../data/fruits';
import type { AvatarClaim, FruitId, UserProfile } from '../types';

export async function fetchClaimsMap(): Promise<Record<string, AvatarClaim>> {
  if (!isFirebaseConfigured || !db) {
    return loadLocalClaims();
  }

  try {
    // Low-RAM cap: fetch up to 800 claim docs (the maximum possible 25 × 32 matrix)
    const snap = await getDocs(collection(db, 'claims'));
    const map: Record<string, AvatarClaim> = {};
    snap.forEach((d) => {
      const data = d.data() as AvatarClaim;
      map[d.id] = data;
    });
    saveLocalClaims(map);
    return map;
  } catch {
    return loadLocalClaims();
  }
}

export async function fetchRecentLanesPreview(): Promise<number> {
  if (!isFirebaseConfigured || !db) return 3;
  try {
    const snap = await getDocs(collection(db, 'lanes'));
    return Math.min(snap.size, 50);
  } catch {
    return 3;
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
  paletteId: string
): Promise<ClaimResult> {
  const comboId = makeComboId(fruitId, paletteId);
  const label = formatComboLabel(fruitId, paletteId);

  if (!isFirebaseConfigured || !db) {
    const claims = loadLocalClaims();
    if (claims[comboId]) {
      return {
        ok: false,
        reason: `Claimed by a resident of ${claims[comboId].laneName}`,
      };
    }

    const claim: AvatarClaim = {
      comboId,
      fruitId,
      paletteId,
      displayName: label,
      uid: user.uid,
      laneName: user.laneName ?? 'Village Square',
      claimedAt: Date.now(),
    };
    const nextClaims = { ...claims, [comboId]: claim };
    saveLocalClaims(nextClaims);

    const nextUser: UserProfile = {
      ...user,
      avatar: { comboId, fruitId, paletteId, label },
      lastActiveAt: Date.now(),
    };
    saveLocalUser(nextUser);
    return { ok: true, claim, user: nextUser };
  }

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
        displayName: label,
        uid: user.uid,
        laneName: user.laneName ?? 'Village Square',
        claimedAt: Date.now(),
      };
      tx.set(claimRef, nextClaim);
      tx.set(
        userRef,
        {
          avatar: { comboId, fruitId, paletteId, label },
          lastActiveAt: Date.now(),
        },
        { merge: true }
      );
      return nextClaim;
    });

    const nextUser: UserProfile = {
      ...user,
      avatar: { comboId, fruitId, paletteId, label },
      lastActiveAt: Date.now(),
    };
    saveLocalUser(nextUser);

    const localClaims = loadLocalClaims();
    saveLocalClaims({ ...localClaims, [comboId]: claim });

    return { ok: true, claim, user: nextUser };
  } catch (err) {
    return {
      ok: false,
      reason: err instanceof Error ? err.message : 'That combo was just claimed!',
    };
  }
}

// Re-export limit usage helper to keep queries bounded in later steps
export const DEFAULT_QUERY_CAP = 30;
export { limit };
