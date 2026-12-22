import type { AdminCategory, AdminPublicProfile, UserProfile } from '../types';

/** Player-to-player chat gate. Mirrored in firestore.rules (streak >= 5). */
export const CHAT_UNLOCK_STREAK = 5;

/** Must match the region in functions/src/index.ts */
export const FUNCTIONS_REGION = 'asia-south1';

export const ADMIN_EMAIL = (
  (import.meta.env.VITE_ADMIN_EMAIL as string | undefined) || 'rsvsavithri@gmail.com'
)
  .trim()
  .toLowerCase();

/** Public display name for the admin (shown to all villagers). */
export const ADMIN_DISPLAY_NAME = 'admin';

/** Villager visible names that impersonate the admin are rejected (case-insensitive, any position). */
export function isReservedVisibleName(name: string): boolean {
  return /admin/i.test(name.replace(/[\s._\-0-9]+/g, ''));
}

export const DEMO_ADMIN_PROFILE: AdminPublicProfile = {
  uid: 'da-admin',
  realName: ADMIN_DISPLAY_NAME,
  fruitId: 'mango',
  paletteId: 'golden',
};

export interface CategoryMeta {
  label: string;
  short: string;
  text: string;
  bg: string;
}

export const ADMIN_CATEGORIES: Record<AdminCategory, CategoryMeta> = {
  change: { label: 'Request a Change', short: 'Change', text: '#8A4B0F', bg: '#FFEBC9' },
  community: { label: 'Create New Community', short: 'Community', text: '#5B2F8F', bg: '#EEE2FF' },
  poll: { label: '9 PM Poll Idea', short: 'Poll Idea', text: '#1E5E8C', bg: '#DDF0FF' },
  bug: { label: 'Bug / Feedback', short: 'Bug', text: '#9A2A22', bg: '#FFE0DC' },
  direct: { label: 'Direct Chat', short: 'Direct', text: '#A0215E', bg: '#FFE0EE' },
};

export const LETTER_CATEGORIES: AdminCategory[] = ['change', 'community', 'poll', 'bug'];

/**
 * UI-side admin detection. The real gate is Firestore `users/{uid}.role == "admin"`,
 * which is enforced by security rules and can only be set from the Firebase console / Admin SDK.
 */
export function isAdminUser(user: UserProfile | null): boolean {
  if (!user) return false;
  if (user.role === 'admin') return true;
  return ADMIN_EMAIL.length > 0 && user.email.toLowerCase() === ADMIN_EMAIL;
}

export function hasChatUnlocked(streak: number | undefined): boolean {
  return (streak ?? 0) >= CHAT_UNLOCK_STREAK;
}

export function dmThreadId(a: string, b: string): string {
  return [a, b].sort().join('__');
}

export function timeAgo(ts: number): string {
  const diff = Math.max(0, Date.now() - ts);
  const m = Math.floor(diff / 60000);
  if (m < 1) return 'just now';
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  const d = Math.floor(h / 24);
  return `${d}d ago`;
}
