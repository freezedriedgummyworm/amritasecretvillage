// Local, realtime-ish store used only in Demo Mode (no Firebase keys).
// Mirrors the Firestore collections so every screen is testable offline.
import type { AdminMessage, CorkboardPin, DmMessage, NoticeboardPost } from '../types';

export interface DemoSocial {
  adminMessages: AdminMessage[];
  noticeboard: NoticeboardPost[];
  corkboard: CorkboardPin[];
  dms: Record<string, DmMessage[]>;
}

const KEY = 'asv_demo_social_v1';
const listeners = new Set<() => void>();
let cache: DemoSocial | null = null;

function seed(): DemoSocial {
  const now = Date.now();
  const h = 3600000;
  return {
    adminMessages: [
      {
        id: 'seed-msg-1',
        direction: 'to_admin',
        category: 'community',
        text: 'Can we get a K-Pop & K-Drama hall? At least 30 of us in the girls hostel would join on day one!',
        threadUid: 'seed-5',
        anonymous: false,
        senderAvatar: { fruitId: 'peach', paletteId: 'peach-blush', label: 'Peach Blush Peach' },
        senderLane: 'Tapri Chai Terrace',
        read: false,
        createdAt: now - 2 * h,
        replyToId: null,
      },
      {
        id: 'seed-msg-2',
        direction: 'to_admin',
        category: 'poll',
        text: '9 PM poll idea: Mess paneer vs canteen paneer — which one is actually paneer?',
        threadUid: 'seed-1',
        anonymous: false,
        senderAvatar: { fruitId: 'strawberry', paletteId: 'crimson', label: 'Crimson Strawberry' },
        senderLane: '2 AM Maggi Lane',
        read: false,
        createdAt: now - 5 * h,
        replyToId: null,
      },
      {
        id: 'seed-msg-3',
        direction: 'to_admin',
        category: 'bug',
        text: 'The fountain chime keeps playing after I mute the app on my Redmi.',
        threadUid: null,
        anonymous: true,
        senderAvatar: null,
        senderLane: null,
        read: false,
        createdAt: now - 9 * h,
        replyToId: null,
      },
      {
        id: 'seed-msg-4',
        direction: 'to_admin',
        category: 'change',
        text: 'Please add a "Night Canteen Open?" status light on the Tapri Chai stall 🙏',
        threadUid: 'seed-8',
        anonymous: false,
        senderAvatar: { fruitId: 'pineapple', paletteId: 'sunflower', label: 'Sunflower Pineapple' },
        senderLane: 'Midnight Biryani Gully',
        read: true,
        createdAt: now - 26 * h,
        replyToId: null,
      },
    ],
    noticeboard: [
      {
        id: 'seed-notice-1',
        title: 'Welcome to the Village!',
        body: 'The Giant Hot Pink Postbox is open 24/7. Drop letters, ideas and hall requests anytime — I read every single one.',
        suggestedBy: null,
        suggestedAnon: false,
        createdAt: now - 48 * h,
      },
    ],
    corkboard: [
      {
        id: 'seed-pin-1',
        question: 'Will there be a Telugu music hall?',
        reply: 'Yes! Telugu & Kannada halls open in the Culture Plaza next week.',
        category: 'community',
        askedBy: { fruitId: 'avocado', paletteId: 'matcha', label: 'Matcha Avocado' },
        createdAt: now - 30 * h,
      },
    ],
    dms: {},
  };
}

export function demoState(): DemoSocial {
  if (!cache) {
    try {
      const raw = localStorage.getItem(KEY);
      cache = raw ? (JSON.parse(raw) as DemoSocial) : seed();
    } catch {
      cache = seed();
    }
  }
  return cache;
}

export function demoMutate(fn: (s: DemoSocial) => void): void {
  const s = demoState();
  fn(s);
  try {
    localStorage.setItem(KEY, JSON.stringify(s));
  } catch {
    // quota — ignore
  }
  listeners.forEach((l) => l());
}

export function demoSubscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function demoId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}
