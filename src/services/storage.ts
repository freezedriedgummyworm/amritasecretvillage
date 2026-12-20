import type { AvatarClaim, LaneDoc, UserProfile } from '../types';
import { createSeedLanes } from '../data/questions';

// v2 keys start 100% clean (0 fake villagers, 0 fake claims)
const KEYS = {
  user: 'asv_user_v2',
  claims: 'asv_claims_v2',
  lanes: 'asv_lanes_v2',
};

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeJson<T>(key: string, value: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Storage quota full — silently skip
  }
}

export function seedDemoClaims(): Record<string, AvatarClaim> {
  return {};
}

export function loadLocalUser(): UserProfile | null {
  return readJson<UserProfile | null>(KEYS.user, null);
}

export function saveLocalUser(user: UserProfile): void {
  writeJson(KEYS.user, user);
}

export function clearLocalUser(): void {
  try {
    localStorage.removeItem(KEYS.user);
  } catch {
    // ignore
  }
}

export function loadLocalClaims(): Record<string, AvatarClaim> {
  return readJson<Record<string, AvatarClaim>>(KEYS.claims, {});
}

export function saveLocalClaims(claims: Record<string, AvatarClaim>): void {
  writeJson(KEYS.claims, claims);
}

export function loadLocalLanes(): LaneDoc[] {
  const existing = readJson<LaneDoc[] | null>(KEYS.lanes, null);
  if (existing && existing.length > 0) return existing;
  const clean = createSeedLanes();
  writeJson(KEYS.lanes, clean);
  return clean;
}

export function saveLocalLanes(lanes: LaneDoc[]): void {
  writeJson(KEYS.lanes, lanes);
}
