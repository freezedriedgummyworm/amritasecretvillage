import {
  collection,
  doc,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  runTransaction,
  setDoc,
} from 'firebase/firestore';
import { db, isFirebaseConfigured } from './firebase';
import { createSeedLanes, pickBestOrNewLane } from '../data/questions';
import type { LaneDoc, McqAnswers, UserProfile, VillagerPreview } from '../types';

/** Lazily create the 7 empty starter lanes if the `lanes` collection is empty. */
export async function ensureStarterLanes(): Promise<void> {
  if (!isFirebaseConfigured || !db) return;
  const existing = await getDocs(query(collection(db, 'lanes'), limit(1)));
  if (!existing.empty) return;

  const starters = createSeedLanes();
  await Promise.all(
    starters.map((lane) => setDoc(doc(db!, 'lanes', lane.id), lane, { merge: true }))
  );
}

/** Deduplicate residents by uid across all lanes, keeping the first/canonical occurrence. */
export function dedupeLanesByUid(lanes: LaneDoc[]): LaneDoc[] {
  const seen = new Set<string>();
  return lanes.map((l) => {
    const kept: VillagerPreview[] = [];
    for (const r of l.residents ?? []) {
      if (seen.has(r.uid)) continue;
      seen.add(r.uid);
      kept.push(r);
    }
    return kept.length === (l.residents ?? []).length
      ? l
      : { ...l, residents: kept, houseCount: kept.length };
  });
}

/** Subscribe to all village lanes in real time (single-field orderBy: no composite index needed). */
export function subscribeLanes(
  cb: (lanes: LaneDoc[]) => void,
  onError: (err: Error) => void
): () => void {
  if (!isFirebaseConfigured || !db) {
    onError(new Error('Firestore is not initialized.'));
    return () => {};
  }
  const q = query(collection(db, 'lanes'), orderBy('createdAt', 'asc'), limit(60));
  return onSnapshot(
    q,
    (snap) => {
      const raw = snap.docs.map((d) => ({ ...(d.data() as LaneDoc), id: d.id }));
      cb(dedupeLanesByUid(raw));
    },
    (err) => onError(err as Error)
  );
}

/**
 * Atomically place a villager in the best-matching lane (or create a new lane if full).
 * Runs inside a Firestore transaction so two villagers never receive the same houseIndex.
 */
export async function placeVillagerInLaneAtomic(
  currentLanes: LaneDoc[],
  answers: McqAnswers,
  resident: VillagerPreview
): Promise<{ lane: LaneDoc; houseIndex: number }> {
  if (!isFirebaseConfigured || !db) {
    throw new Error('Firestore is not initialized.');
  }

  // Remove the villager from any previous lane first (e.g. during Vibe Shift)
  const cleaned = currentLanes.map((l) => {
    const kept = l.residents.filter((r) => r.uid !== resident.uid);
    return kept.length === l.residents.length ? l : { ...l, residents: kept, houseCount: kept.length };
  });

  // Clean up previous lane doc in Firestore if the villager moved
  for (const l of currentLanes) {
    if (l.residents.some((r) => r.uid === resident.uid)) {
      const ref = doc(db, 'lanes', l.id);
      await runTransaction(db, async (tx) => {
        const snap = await tx.get(ref);
        if (!snap.exists()) return;
        const data = snap.data() as LaneDoc;
        const kept = (data.residents ?? []).filter((r) => r.uid !== resident.uid);
        tx.update(ref, { residents: kept, houseCount: kept.length });
      }).catch(() => {});
    }
  }

  const pick = pickBestOrNewLane(cleaned, answers, resident);
  const targetRef = doc(db, 'lanes', pick.lane.id);

  const placed = await runTransaction(db, async (tx) => {
    const snap = await tx.get(targetRef);
    if (!snap.exists()) {
      const freshLane: LaneDoc = {
        ...pick.lane,
        residents: [{ ...resident, houseIndex: 0 }],
        houseCount: 1,
      };
      tx.set(targetRef, freshLane);
      return { lane: freshLane, houseIndex: 0 };
    }

    const data = snap.data() as LaneDoc;
    const residents = [...(data.residents ?? []).filter((r) => r.uid !== resident.uid)];
    const used = new Set(residents.map((r) => r.houseIndex));
    const cap = Math.max(46, data.maxHouses ?? 46);
    const freeIndices: number[] = [];
    for (let idx = 0; idx < cap; idx++) {
      if (!used.has(idx)) freeIndices.push(idx);
    }
    const houseIndex =
      freeIndices.length > 0
        ? freeIndices[Math.floor(Math.random() * freeIndices.length)]
        : residents.length;

    const nextResident: VillagerPreview = { ...resident, houseIndex };
    residents.push(nextResident);
    const updatedLane: LaneDoc = {
      ...data,
      id: targetRef.id,
      vibeCounts: pick.lane.vibeCounts ?? data.vibeCounts,
      residents,
      houseCount: residents.length,
    };
    tx.set(targetRef, updatedLane, { merge: true });
    // Enforce strictly 1 deterministic house record per uid
    tx.set(doc(db!, 'houses', resident.uid), {
      uid: resident.uid,
      laneId: targetRef.id,
      laneName: updatedLane.name,
      houseIndex,
      updatedAt: Date.now(),
    });
    return { lane: updatedLane, houseIndex };
  });

  return placed;
}

/**
 * Ensures an already-onboarded user (including admin) is present in their lane's residents
 * and has a deterministic `houses/{uid}` doc.
 */
export async function ensureUserPlacedInLane(
  user: UserProfile,
  currentLanes: LaneDoc[]
): Promise<void> {
  if (!isFirebaseConfigured || !db || !user.avatar || !user.quizCompleted) return;
  if (currentLanes.some((l) => l.residents.some((r) => r.uid === user.uid))) return;

  const targetLaneId =
    user.laneId && currentLanes.some((l) => l.id === user.laneId)
      ? user.laneId
      : currentLanes[0]?.id;
  if (!targetLaneId) return;

  const targetRef = doc(db, 'lanes', targetLaneId);
  await runTransaction(db, async (tx) => {
    const snap = await tx.get(targetRef);
    if (!snap.exists()) return;
    const data = snap.data() as LaneDoc;
    const residents = [...(data.residents ?? [])];
    if (residents.some((r) => r.uid === user.uid)) return;

    const used = new Set(residents.map((r) => r.houseIndex));
    let houseIndex = user.houseIndex ?? 0;
    while (used.has(houseIndex)) houseIndex++;

    residents.push({
      uid: user.uid,
      fruitId: user.avatar!.fruitId,
      paletteId: user.avatar!.paletteId,
      displayName: user.displayName || user.avatar!.label,
      sharedTags: (user.vibeTags ?? []).slice(0, 3),
      houseIndex,
      lawnItems: ['chai'],
    });
    tx.set(
      targetRef,
      { ...data, id: targetRef.id, residents, houseCount: residents.length },
      { merge: true }
    );
    tx.set(doc(db!, 'houses', user.uid), {
      uid: user.uid,
      laneId: targetRef.id,
      laneName: data.name,
      houseIndex,
      updatedAt: Date.now(),
    });
  });
}
