import type { AvatarClaim, LaneDoc, UserProfile } from '../types';
import { createSeedLanes } from '../data/questions';

const KEYS = {
  user: 'asv_user_v1',
  claims: 'asv_claims_v1',
  lanes: 'asv_lanes_v1',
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
  const seed: Array<[string, string, string]> = [
    ['mango', 'classic', '2 AM Maggi Lane'],
    ['mango', 'midnight', 'Sunrise Poha Street'],
    ['strawberry', 'crimson', '2 AM Maggi Lane'],
    ['watermelon', 'watermelon', '2 AM Maggi Lane'],
    ['blueberry', 'electric-blue', '2 AM Maggi Lane'],
    ['banana', 'butter', '2 AM Maggi Lane'],
    ['peach', 'peach-blush', 'Tapri Chai Terrace'],
    ['kiwi', 'emerald', 'Tapri Chai Terrace'],
    ['orange', 'sunset-orange', 'Tapri Chai Terrace'],
    ['pineapple', 'sunflower', 'Midnight Biryani Gully'],
    ['avocado', 'matcha', 'Midnight Biryani Gully'],
    ['cherry', 'ruby', 'Midnight Biryani Gully'],
    ['dragonfruit', 'neon-pink', 'Parotta & Curry Corner'],
    ['lychee', 'rose', 'Sunrise Poha Street'],
    ['grapes', 'violet', 'Bread Omelette Square'],
  ];

  const claims: Record<string, AvatarClaim> = {};
  seed.forEach(([fruitId, paletteId, laneName], idx) => {
    const comboId = `${fruitId}_${paletteId}`;
    claims[comboId] = {
      comboId,
      fruitId: fruitId as AvatarClaim['fruitId'],
      paletteId,
      displayName: `${paletteId} ${fruitId}`,
      uid: `seed-${idx + 1}`,
      laneName,
      claimedAt: Date.now() - 86400000 * (idx + 1),
    };
  });
  return claims;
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
  const existing = readJson<Record<string, AvatarClaim> | null>(KEYS.claims, null);
  if (existing && Object.keys(existing).length > 0) return existing;
  const seeded = seedDemoClaims();
  writeJson(KEYS.claims, seeded);
  return seeded;
}

export function saveLocalClaims(claims: Record<string, AvatarClaim>): void {
  writeJson(KEYS.claims, claims);
}

export function loadLocalLanes(): LaneDoc[] {
  const existing = readJson<LaneDoc[] | null>(KEYS.lanes, null);
  if (existing && existing.length > 0) return existing;
  const seeded = createSeedLanes();
  writeJson(KEYS.lanes, seeded);
  return seeded;
}

export function saveLocalLanes(lanes: LaneDoc[]): void {
  writeJson(KEYS.lanes, lanes);
}
