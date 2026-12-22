import { collection, getDocs, limit, query } from 'firebase/firestore';
import { db, isFirebaseConfigured } from './firebase';
import { MCQ_QUESTIONS, normalizeAnswer } from '../data/questions';
import type { McqAnswers, UserProfile } from '../types';

export const TWIN_UNLOCK_DAYS = 7;
export const TWIN_WEEK_MS = 7 * 86_400_000;

export interface TwinMatchResult {
  twin: UserProfile;
  matchPct: number;
  reasons: string[];
}

export interface CachedWeeklyTwin {
  assignedAt: number;
  nextRefreshAt: number;
  result: TwinMatchResult;
}

export function getWeeklyTwinEnabled(uid: string): boolean {
  try {
    const v = localStorage.getItem(`asv_twin_weekly_${uid}`);
    return v === null ? true : v === '1';
  } catch {
    return true;
  }
}

export function setWeeklyTwinEnabled(uid: string, enabled: boolean): void {
  try {
    localStorage.setItem(`asv_twin_weekly_${uid}`, enabled ? '1' : '0');
  } catch {
    // ignore
  }
}

export async function getOrRefreshWeeklyTwin(
  me: UserProfile,
  forceRefresh = false
): Promise<CachedWeeklyTwin | null> {
  const key = `asv_twin_cache_${me.uid}`;
  const weeklyOn = getWeeklyTwinEnabled(me.uid);
  const now = Date.now();

  if (!forceRefresh) {
    try {
      const raw = localStorage.getItem(key);
      if (raw) {
        const parsed = JSON.parse(raw) as CachedWeeklyTwin;
        if (parsed?.result?.twin?.uid && (!weeklyOn || now < parsed.nextRefreshAt)) {
          return parsed;
        }
      }
    } catch {
      // ignore corrupt cache
    }
  }

  const fresh = await findMyTwin(me);
  if (!fresh) return null;

  const entry: CachedWeeklyTwin = {
    assignedAt: now,
    nextRefreshAt: now + TWIN_WEEK_MS,
    result: fresh,
  };
  try {
    localStorage.setItem(key, JSON.stringify(entry));
  } catch {
    // ignore
  }
  return entry;
}

export function isTwinUnlocked(user: UserProfile, isAdmin: boolean): boolean {
  if (isAdmin) return true;
  const daysSinceJoin = Math.floor((Date.now() - (user.createdAt || Date.now())) / 86_400_000);
  return (user.streak ?? 0) >= TWIN_UNLOCK_DAYS || (daysSinceJoin >= TWIN_UNLOCK_DAYS && (user.streak ?? 0) >= 3);
}

function overlapCount(a: string[], b: string[]): number {
  if (a.length === 0 || b.length === 0) return 0;
  const setB = new Set(b);
  let hits = 0;
  for (const item of a) {
    if (setB.has(item)) hits++;
  }
  return hits;
}

/**
 * Analyzes real Firestore data across all villagers:
 * 1) The 8 onboarding quiz choices (mcqAnswers)
 * 2) Shared poll votes across all polls/{pollId}/votes/{uid}
 * 3) Shared custom vibe tags
 */
export async function findMyTwin(me: UserProfile): Promise<TwinMatchResult | null> {
  if (!isFirebaseConfigured || !db) return null;

  const [usersSnap, pollsSnap] = await Promise.all([
    getDocs(query(collection(db, 'users'), limit(150))),
    getDocs(query(collection(db, 'polls'), limit(25))),
  ]);

  const candidates = usersSnap.docs
    .map((d) => ({ ...(d.data() as UserProfile), uid: d.id }))
    .filter((u) => u.uid !== me.uid && u.quizCompleted && u.avatar);

  if (candidates.length === 0) return null;

  // Gather poll votes per pollId -> Map<uid, optionIndex>
  const pollVotesByPoll: Array<Map<string, number>> = [];
  await Promise.all(
    pollsSnap.docs.map(async (pDoc) => {
      const vSnap = await getDocs(collection(db!, 'polls', pDoc.id, 'votes'));
      const map = new Map<string, number>();
      vSnap.docs.forEach((v) => {
        const idx = (v.data() as { optionIndex?: number }).optionIndex;
        if (typeof idx === 'number') map.set(v.id, idx);
      });
      if (map.size > 0) pollVotesByPoll.push(map);
    })
  );

  const myAnswers = (me.mcqAnswers ?? {}) as McqAnswers;
  const myTags = new Set((me.vibeTags ?? []).map((t) => t.toLowerCase()));

  let best: TwinMatchResult | null = null;
  let bestScore = -1;

  for (const other of candidates) {
    const theirAnswers = (other.mcqAnswers ?? {}) as McqAnswers;
    let earned = 0;
    let possible = 0;
    const reasons: string[] = [];

    // 1. Compare all 8 quiz questions
    for (const q of MCQ_QUESTIONS) {
      const aVals = normalizeAnswer(myAnswers[q.key]);
      const bVals = normalizeAnswer(theirAnswers[q.key]);
      if (aVals.length === 0 || bVals.length === 0) continue;
      const weight = q.key === 'artist' || q.key === 'food' || q.key === 'language' ? 3 : 2;
      possible += weight;
      const hits = overlapCount(aVals, bVals);
      if (hits > 0) {
        const ratio = Math.min(1, hits / Math.min(aVals.length, bVals.length));
        earned += weight * ratio;
        reasons.push(`Matched on ${q.title}`);
      }
    }

    // 2. Compare poll votes
    let pollMatches = 0;
    let pollShared = 0;
    for (const voteMap of pollVotesByPoll) {
      const myVote = voteMap.get(me.uid);
      const theirVote = voteMap.get(other.uid);
      if (myVote !== undefined && theirVote !== undefined) {
        pollShared++;
        possible += 2.5;
        if (myVote === theirVote) {
          earned += 2.5;
          pollMatches++;
        }
      }
    }
    if (pollMatches > 0) {
      reasons.push(`Agreed on ${pollMatches}/${pollShared} village poll${pollMatches > 1 ? 's' : ''}`);
    }

    // 3. Shared custom vibe tags
    const theirTags = (other.vibeTags ?? []).map((t) => t.toLowerCase());
    let tagHits = 0;
    for (const t of theirTags) {
      if (myTags.has(t)) tagHits++;
    }
    if (tagHits > 0) {
      earned += Math.min(2, tagHits * 0.7);
      possible += 2;
      reasons.push(`${tagHits} shared vibe tag${tagHits > 1 ? 's' : ''}`);
    }

    const pct = possible > 0 ? Math.min(99, Math.max(12, Math.round((earned / possible) * 100))) : 25;
    if (earned > bestScore || (earned === bestScore && pct > (best?.matchPct ?? 0))) {
      bestScore = earned;
      best = {
        twin: other,
        matchPct: pct,
        reasons: reasons.slice(0, 4),
      };
    }
  }

  return best;
}
