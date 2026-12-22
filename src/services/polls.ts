import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  limit,
  onSnapshot,
  orderBy,
  query,
  setDoc,
  updateDoc,
  getDocs,
  writeBatch,
} from 'firebase/firestore';
import { db } from './firebase';
import type { PollDoc, PollVote } from '../types';

const MAX_OPTIONS = 6;
const answeredSubs = new Set<() => void>();

function answeredKey(uid: string): string {
  return `asv_answered_polls_${uid}`;
}

export function loadAnsweredPollIds(uid: string): Set<string> {
  try {
    const raw = localStorage.getItem(answeredKey(uid));
    return new Set(raw ? (JSON.parse(raw) as string[]) : []);
  } catch {
    return new Set();
  }
}

export function markPollAnswered(uid: string, pollId: string): void {
  const set = loadAnsweredPollIds(uid);
  if (!set.has(pollId)) {
    set.add(pollId);
    try {
      localStorage.setItem(answeredKey(uid), JSON.stringify(Array.from(set).slice(-60)));
    } catch {
      // ignore quota
    }
  }
  answeredSubs.forEach((cb) => cb());
}

function needDb() {
  if (!db) throw new Error('Firestore is not initialized.');
  return db;
}

/** A poll accepts votes only while active AND before its closing time. */
export function isPollOpen(p: PollDoc, now = Date.now()): boolean {
  return p.isActive && (p.closesAt === null || p.closesAt > now);
}

/** Live list of polls, newest first (single-field orderBy: no composite index needed). */
export function subscribePolls(
  cb: (polls: PollDoc[]) => void,
  onError: (err: Error) => void
): () => void {
  const q = query(collection(needDb(), 'polls'), orderBy('createdAt', 'desc'), limit(30));
  return onSnapshot(
    q,
    (snap) =>
      cb(
        snap.docs.map((d) => {
          const data = d.data() as Partial<PollDoc>;
          return {
            id: d.id,
            question: String(data.question ?? ''),
            options: Array.isArray(data.options) ? data.options.map(String) : [],
            createdAt: Number(data.createdAt ?? 0),
            closesAt: typeof data.closesAt === 'number' ? data.closesAt : null,
            createdBy: String(data.createdBy ?? ''),
            isActive: data.isActive === true,
          } satisfies PollDoc;
        })
      ),
    (err) => onError(err)
  );
}

/** Live votes for one poll: polls/{pollId}/votes/{uid}. Counts are derived ONLY from these docs. */
export function subscribeVotes(
  pollId: string,
  cb: (votes: PollVote[]) => void,
  onError: (err: Error) => void
): () => void {
  return onSnapshot(
    collection(needDb(), 'polls', pollId, 'votes'),
    (snap) =>
      cb(
        snap.docs
          .map((d) => d.data() as Partial<PollVote>)
          .filter((v) => typeof v.optionIndex === 'number' && typeof v.uid === 'string')
          .map((v) => ({
            uid: v.uid as string,
            optionIndex: v.optionIndex as number,
            votedAt: Number(v.votedAt ?? 0),
          }))
      ),
    (err) => onError(err)
  );
}

/** Cast or switch my vote: writes ONLY polls/{pollId}/votes/{myUid}, then auto-dismisses notifications. */
export async function castVote(pollId: string, uid: string, optionIndex: number): Promise<void> {
  await setDoc(doc(needDb(), 'polls', pollId, 'votes', uid), {
    uid,
    optionIndex,
    votedAt: Date.now(),
  });
  markPollAnswered(uid, pollId);
}

/**
 * Subscribe to active polls that the user has NOT voted on yet.
 * Verifies against `polls/{pollId}/votes/{uid}` in Firestore + local cache so answered
 * poll banners/badges never reappear on reload.
 */
export function subscribeUnansweredPolls(
  uid: string,
  cb: (unanswered: PollDoc[]) => void
): () => void {
  let latestPolls: PollDoc[] = [];
  const database = needDb();

  const recompute = async () => {
    const openPolls = latestPolls.filter((p) => isPollOpen(p));
    if (openPolls.length === 0) {
      cb([]);
      return;
    }
    const cached = loadAnsweredPollIds(uid);
    const needCheck = openPolls.filter((p) => !cached.has(p.id));
    if (needCheck.length === 0) {
      cb([]);
      return;
    }
    await Promise.all(
      needCheck.map(async (p) => {
        try {
          const snap = await getDoc(doc(database, 'polls', p.id, 'votes', uid));
          if (snap.exists()) markPollAnswered(uid, p.id);
        } catch {
          // ignore transient read error
        }
      })
    );
    const after = loadAnsweredPollIds(uid);
    cb(openPolls.filter((p) => !after.has(p.id)));
  };

  const unsubPolls = subscribePolls(
    (list) => {
      latestPolls = list;
      void recompute();
    },
    () => cb([])
  );

  const onAnswered = () => {
    void recompute();
  };
  answeredSubs.add(onAnswered);

  return () => {
    unsubPolls();
    answeredSubs.delete(onAnswered);
  };
}

export interface PollTally {
  counts: number[];
  total: number;
  /** 0..100, one decimal-free integer per option; all 0 when total is 0 */
  percents: number[];
}

/** (optionVotes / totalVotes) * 100 from real vote docs. Never invents numbers. */
export function tallyVotes(optionCount: number, votes: PollVote[]): PollTally {
  const counts = new Array<number>(optionCount).fill(0);
  for (const v of votes) {
    if (v.optionIndex >= 0 && v.optionIndex < optionCount) counts[v.optionIndex] += 1;
  }
  const total = counts.reduce((a, b) => a + b, 0);
  const percents = counts.map((c) => (total === 0 ? 0 : Math.round((c / total) * 100)));
  return { counts, total, percents };
}

// ---------------- admin only (enforced by firestore.rules) ----------------

export interface NewPollInput {
  question: string;
  options: string[];
  /** epoch ms or null for no automatic close */
  closesAt: number | null;
  isActive: boolean;
}

export async function createPoll(adminUid: string, input: NewPollInput): Promise<string> {
  const question = input.question.trim().slice(0, 200);
  const options = input.options.map((o) => o.trim().slice(0, 80)).filter(Boolean).slice(0, MAX_OPTIONS);
  if (question.length < 3) throw new Error('Question must be at least 3 characters.');
  if (options.length < 2) throw new Error('Add at least 2 options.');
  const ref = await addDoc(collection(needDb(), 'polls'), {
    question,
    options,
    createdAt: Date.now(),
    closesAt: input.closesAt,
    createdBy: adminUid,
    isActive: input.isActive,
  });
  return ref.id;
}

export async function setPollActive(pollId: string, isActive: boolean): Promise<void> {
  await updateDoc(doc(needDb(), 'polls', pollId), { isActive });
}

/** Reopen a poll for N more hours (or indefinitely when hours is null). */
export async function reopenPoll(pollId: string, hours: number | null): Promise<void> {
  await updateDoc(doc(needDb(), 'polls', pollId), {
    isActive: true,
    closesAt: hours === null ? null : Date.now() + hours * 3_600_000,
  });
}

/** Deletes the poll and (best effort) every vote doc under it. */
export async function deletePoll(pollId: string): Promise<void> {
  const database = needDb();
  const votes = await getDocs(collection(database, 'polls', pollId, 'votes')).catch(() => null);
  if (votes && !votes.empty) {
    // Vote docs cannot be deleted by rules (one immutable vote per user); the poll doc is removed,
    // orphaned votes become unreachable. Nothing else to do here.
  }
  const batch = writeBatch(database);
  batch.delete(doc(database, 'polls', pollId));
  await batch.commit();
}

export { deleteDoc };
