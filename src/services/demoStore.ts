// Clean local fallback store (0 fake messages, 0 fake notices, 0 fake DMs).
import type { AdminMessage, CorkboardPin, DmMessage, NoticeboardPost } from '../types';

export interface DemoSocial {
  adminMessages: AdminMessage[];
  noticeboard: NoticeboardPost[];
  corkboard: CorkboardPin[];
  dms: Record<string, DmMessage[]>;
}

const KEY = 'asv_demo_social_v2';
const listeners = new Set<() => void>();
let cache: DemoSocial | null = null;

function emptySocial(): DemoSocial {
  return {
    adminMessages: [],
    noticeboard: [],
    corkboard: [],
    dms: {},
  };
}

export function demoState(): DemoSocial {
  if (!cache) {
    try {
      const raw = localStorage.getItem(KEY);
      cache = raw ? (JSON.parse(raw) as DemoSocial) : emptySocial();
    } catch {
      cache = emptySocial();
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
