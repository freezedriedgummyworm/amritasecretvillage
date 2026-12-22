import {
  addDoc,
  arrayRemove,
  arrayUnion,
  collection,
  doc,
  limit,
  onSnapshot,
  orderBy,
  query,
  runTransaction,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { db, isFirebaseConfigured } from './firebase';
import { awardCoins, istDayString } from './economy';
import { createUserNotification } from './inAppNotifications';
import { DEFAULT_HALLS } from '../data/halls';
import type {
  ColonyMessage,
  DoorstepDrop,
  DropItemId,
  HallDef,
  HallDistrict,
  HallEntry,
  TurfStanding,
  UserProfile,
} from '../types';

export const MAX_DROPS_PER_PAIR_PER_DAY = 3;

export interface LoopsStore {
  halls: HallDef[];
  hallEntries: HallEntry[];
  drops: DoorstepDrop[];
  colonyMessages: ColonyMessage[];
  turfStandings: TurfStanding[];
  lettersCount: number;
  poll: { userVotes?: number[] };
}

const state: LoopsStore = {
  halls: DEFAULT_HALLS.map((h) => ({ ...h, activeVisitors: [] })),
  hallEntries: [],
  drops: [],
  colonyMessages: [],
  turfStandings: [],
  lettersCount: 0,
  poll: {},
};

const subs = new Set<() => void>();
function emit(): void {
  subs.forEach((cb) => cb());
}

export function getLoopsState(): LoopsStore {
  return state;
}

export function subscribeLoops(cb: () => void): () => void {
  subs.add(cb);
  return () => {
    subs.delete(cb);
  };
}

let unsubCore: (() => void) | null = null;
let unsubHallEntries: (() => void) | null = null;

/** Bind live Firestore listeners for halls, turf standings, incoming drops, and colony chat. */
export function bindLoopsFirestore(uid: string, laneId?: string): () => void {
  unsubCore?.();
  if (!isFirebaseConfigured || !db) return () => {};

  const cleanups: Array<() => void> = [];

  // 1. Halls (enabled overrides + admin-created custom halls)
  cleanups.push(
    onSnapshot(collection(db, 'halls'), (snap) => {
      const overrides = new Map<string, Partial<HallDef>>();
      const custom: HallDef[] = [];
      snap.forEach((d) => {
        const data = d.data() as Partial<HallDef>;
        if (DEFAULT_HALLS.some((h) => h.id === d.id)) {
          overrides.set(d.id, data);
        } else if (data.name) {
          custom.push({
            id: d.id,
            name: data.name,
            shortName: data.shortName ?? data.name.slice(0, 16),
            district: (data.district as HallDistrict) ?? 'pop-campus',
            hasJukebox: Boolean(data.hasJukebox),
            enabled: data.enabled ?? true,
            accent: data.accent ?? '#E83E8C',
            roofColor: data.roofColor ?? '#B81D60',
            tagline: data.tagline ?? '',
            activeVisitors: [],
          });
        }
      });
      const mergedDefaults = DEFAULT_HALLS.map((h) => {
        const ov = overrides.get(h.id);
        return ov ? { ...h, enabled: ov.enabled ?? h.enabled, activeVisitors: [] } : { ...h, activeVisitors: [] };
      });
      state.halls = [...custom, ...mergedDefaults];
      emit();
    })
  );

  // 2. Micro Turf War standings
  cleanups.push(
    onSnapshot(
      query(collection(db, 'turf'), orderBy('points', 'desc'), limit(20)),
      (snap) => {
        state.turfStandings = snap.docs.map((d) => d.data() as TurfStanding);
        emit();
      }
    )
  );

  // 3. Incoming Doorstep Drops for current user
  cleanups.push(
    onSnapshot(
      query(collection(db, 'doorstep_drops'), where('toUid', '==', uid), limit(30)),
      (snap) => {
        state.drops = snap.docs
          .map((d) => ({ ...(d.data() as Omit<DoorstepDrop, 'id'>), id: d.id }))
          .sort((a, b) => b.createdAt - a.createdAt);
        emit();
      }
    )
  );

  // 4. Active Colony Chat messages
  if (laneId) {
    cleanups.push(
      onSnapshot(
        query(collection(db, 'colonies', laneId, 'messages'), orderBy('createdAt', 'desc'), limit(30)),
        (snap) => {
          state.colonyMessages = snap.docs
            .map((d) => ({ ...(d.data() as Omit<ColonyMessage, 'id'>), id: d.id }))
            .reverse();
          emit();
        }
      )
    );
  } else {
    state.colonyMessages = [];
  }

  unsubCore = () => cleanups.forEach((fn) => fn());
  return unsubCore;
}

/** Subscribe to a specific Community Hall's entries in real time. */
export function subscribeHallEntries(hallId: string): () => void {
  unsubHallEntries?.();
  if (!isFirebaseConfigured || !db) return () => {};
  const q = query(
    collection(db, 'halls', hallId, 'entries'),
    orderBy('createdAt', 'desc'),
    limit(50)
  );
  unsubHallEntries = onSnapshot(q, (snap) => {
    const others = state.hallEntries.filter((e) => e.hallId !== hallId);
    const list = snap.docs.map((d) => ({ ...(d.data() as Omit<HallEntry, 'id'>), id: d.id }));
    state.hallEntries = [...list, ...others];
    emit();
  });
  return () => {
    unsubHallEntries?.();
    unsubHallEntries = null;
  };
}

// ---------- Community Halls ----------

export async function toggleHallEnabled(hallId: string): Promise<void> {
  if (!isFirebaseConfigured || !db) return;
  const h = state.halls.find((x) => x.id === hallId);
  const nextEnabled = !(h?.enabled ?? true);
  await setDoc(doc(db, 'halls', hallId), { enabled: nextEnabled }, { merge: true });
}

export async function addCustomHall(
  name: string,
  district: HallDistrict,
  tagline: string,
  hasJukebox: boolean
): Promise<void> {
  if (!isFirebaseConfigured || !db) return;
  const id = `hall-${Date.now().toString(36)}`;
  await setDoc(doc(db, 'halls', id), {
    id,
    name: name.trim().slice(0, 48),
    shortName: name.trim().slice(0, 16),
    district,
    hasJukebox,
    enabled: true,
    accent: '#E83E8C',
    roofColor: '#B81D60',
    tagline: tagline.trim() || 'Requested via the Hot Pink Postbox!',
  });
}

export async function addHallEntry(
  hallId: string,
  user: UserProfile,
  isAdmin: boolean,
  type: HallEntry['type'],
  content: string,
  link?: string
): Promise<void> {
  if (!isFirebaseConfigured || !db || !user.avatar) return;
  const entry: Omit<HallEntry, 'id'> = {
    hallId,
    uid: user.uid,
    fruitId: user.avatar.fruitId,
    paletteId: user.avatar.paletteId,
    authorLabel: isAdmin ? user.displayName : user.avatar.label,
    isAdmin,
    type,
    content: content.trim().slice(0, 240),
    ...(link?.trim() ? { link: link.trim() } : {}),
    upvotes: 1,
    upvotedBy: [user.uid],
    createdAt: Date.now(),
  };
  await addDoc(collection(db, 'halls', hallId, 'entries'), entry);
}

export async function toggleHallEntryUpvote(
  entryId: string,
  uid: string,
  hallId?: string
): Promise<void> {
  if (!isFirebaseConfigured || !db) return;
  const targetHallId =
    hallId ?? state.hallEntries.find((e) => e.id === entryId)?.hallId;
  if (!targetHallId) return;

  const ref = doc(db, 'halls', targetHallId, 'entries', entryId);
  await runTransaction(db, async (tx) => {
    const snap = await tx.get(ref);
    if (!snap.exists()) return;
    const data = snap.data() as HallEntry;
    const already = (data.upvotedBy ?? []).includes(uid);
    tx.update(ref, {
      upvotes: Math.max(0, (data.upvotes ?? 0) + (already ? -1 : 1)),
      upvotedBy: already ? arrayRemove(uid) : arrayUnion(uid),
    });
  });
}

// ---------- Doorstep Drops (3 drops/day per sender->recipient pair) ----------

export function dropLimitDocId(senderUid: string, recipientUid: string, dateKey = istDayString()): string {
  return `${senderUid}_${recipientUid}_${dateKey}`;
}

/** Live listener for how many drops `senderUid` has sent `recipientUid` today (IST). */
export function subscribePairDropCount(
  senderUid: string,
  recipientUid: string,
  cb: (count: number) => void
): () => void {
  if (!isFirebaseConfigured || !db || !senderUid || !recipientUid) {
    cb(0);
    return () => {};
  }
  const ref = doc(db, 'dropLimits', dropLimitDocId(senderUid, recipientUid));
  return onSnapshot(
    ref,
    (snap) => {
      const c = snap.exists() ? (snap.data() as { count?: number }).count : 0;
      cb(typeof c === 'number' ? Math.max(0, c) : 0);
    },
    () => cb(0)
  );
}

export async function sendDoorstepDrop(
  user: UserProfile,
  toUid: string,
  toLabel: string,
  item: DropItemId,
  note: string
): Promise<{ ok: boolean; remaining: number; user: UserProfile; reason?: string }> {
  if (!isFirebaseConfigured || !db || !user.avatar) {
    return { ok: false, remaining: 0, user, reason: 'Firestore is not initialized.' };
  }
  if (!toUid || toUid === user.uid) {
    return { ok: false, remaining: 0, user, reason: 'Choose a neighbour to send a gift to.' };
  }

  const dateKey = istDayString();
  const limitRef = doc(db, 'dropLimits', dropLimitDocId(user.uid, toUid, dateKey));
  const dropRef = doc(collection(db, 'doorstep_drops'));
  const cleanNote = note.trim().slice(0, 120) || 'Left something nice on your doorstep!';

  const nextCount = await runTransaction(db, async (tx) => {
    const snap = await tx.get(limitRef);
    const prev = snap.exists() ? Number((snap.data() as { count?: number }).count ?? 0) : 0;
    if (prev >= MAX_DROPS_PER_PAIR_PER_DAY) {
      throw new Error(`You already sent ${MAX_DROPS_PER_PAIR_PER_DAY}/3 drops to ${toLabel} today!`);
    }
    const next = prev + 1;
    tx.set(limitRef, {
      senderUid: user.uid,
      recipientUid: toUid,
      dateKey,
      count: next,
      updatedAt: Date.now(),
    });
    tx.set(dropRef, {
      fromUid: user.uid,
      fromFruit: user.avatar!.fruitId,
      fromPalette: user.avatar!.paletteId,
      fromLabel: user.avatar!.label,
      toUid,
      toLabel,
      item,
      note: cleanNote,
      collected: false,
      createdAt: Date.now(),
    });
    return next;
  });

  await createUserNotification(toUid, {
    type: 'gift',
    title: `🎁 Gift from ${user.avatar.label}!`,
    body: cleanNote,
    targetId: dropRef.id,
  });

  const awarded = await awardCoins(user, 5, 'drops');
  return {
    ok: true,
    remaining: Math.max(0, MAX_DROPS_PER_PAIR_PER_DAY - nextCount),
    user: awarded.user,
  };
}

export async function collectDoorstepDrop(user: UserProfile, dropId: string): Promise<{ ok: boolean; user: UserProfile }> {
  if (!isFirebaseConfigured || !db) return { ok: false, user };
  const drop = state.drops.find((x) => x.id === dropId);
  if (!drop || drop.collected) return { ok: false, user };
  await updateDoc(doc(db, 'doorstep_drops', dropId), { collected: true });
  const awarded = await awardCoins(user, 5, 'drops');
  return { ok: true, user: awarded.user };
}

/** Send a friendly wave to a neighbour, persisted in Firestore `waves`. */
export async function sendWave(
  user: UserProfile,
  toUid: string,
  toLabel: string
): Promise<void> {
  if (!isFirebaseConfigured || !db) throw new Error('Firestore is not initialized.');
  await addDoc(collection(db, 'waves'), {
    fromUid: user.uid,
    fromLabel: user.avatar?.label ?? user.displayName,
    toUid,
    toLabel,
    createdAt: Date.now(),
  });
}

// ---------- Colony Chat ----------

export async function sendColonyMessage(
  laneId: string,
  user: UserProfile,
  isAdmin: boolean,
  text: string
): Promise<void> {
  if (!isFirebaseConfigured || !db || !user.avatar || !text.trim()) return;
  await addDoc(collection(db, 'colonies', laneId, 'messages'), {
    laneId,
    senderUid: user.uid,
    senderLabel: isAdmin ? user.displayName : user.avatar.label,
    fruitId: user.avatar.fruitId,
    paletteId: user.avatar.paletteId,
    isAdmin,
    text: text.trim().slice(0, 400),
    createdAt: Date.now(),
  });
}

// ---------- Micro Turf War ----------

export async function recordTurfWarScore(
  laneId: string,
  laneName: string,
  points: number
): Promise<void> {
  if (!isFirebaseConfigured || !db || points <= 0) return;
  const ref = doc(db, 'turf', laneId);
  await runTransaction(db, async (tx) => {
    const snap = await tx.get(ref);
    const prev = snap.exists() ? ((snap.data() as TurfStanding).points ?? 0) : 0;
    tx.set(ref, { laneId, laneName, points: prev + Math.floor(points) }, { merge: true });
  });
}

export function incrementLettersDropped(): void {
  state.lettersCount += 1;
  emit();
}
