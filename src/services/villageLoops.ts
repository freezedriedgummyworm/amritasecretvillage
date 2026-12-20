import { DEFAULT_HALLS, createSeedHallEntries } from '../data/halls';
import { COLONY_LAWS, WEEKLY_THEMES, createTodayPoll } from '../data/loops';
import type {
  ColonyMeetingState,
  ColonyMessage,
  DailyPollDoc,
  DoorstepDrop,
  DropItemId,
  HallDef,
  HallDistrict,
  HallEntry,
  TurfStanding,
  UserProfile,
} from '../types';

const STORAGE_KEY = 'asv_loops_v1';

interface LoopsStore {
  halls: HallDef[];
  hallEntries: HallEntry[];
  drops: DoorstepDrop[];
  lastDropDay: string | null;
  poll: DailyPollDoc;
  colonyMessages: ColonyMessage[];
  meeting: ColonyMeetingState;
  turfStandings: TurfStanding[];
  lettersCount: number;
}

function todayKey(): string {
  return new Date().toISOString().slice(0, 10);
}

function seedLoops(): LoopsStore {
  const now = Date.now();
  return {
    halls: DEFAULT_HALLS,
    hallEntries: createSeedHallEntries(),
    drops: [
      {
        id: 'drop-seed-1',
        fromUid: 'seed-1',
        fromFruit: 'strawberry',
        fromPalette: 'crimson',
        fromLabel: 'Crimson Strawberry',
        toUid: 'me',
        toLabel: 'You',
        item: 'chai',
        note: 'Welcome to the lane! Cutting chai on your porch 🍵',
        collected: false,
        createdAt: now - 3600000,
      },
      {
        id: 'drop-seed-2',
        fromUid: 'seed-4',
        fromFruit: 'banana',
        fromPalette: 'butter',
        fromLabel: 'Butter Banana',
        toUid: 'me',
        toLabel: 'You',
        item: 'vinyl',
        note: 'Put this on while studying tonight 🎶',
        collected: false,
        createdAt: now - 7200000,
      },
    ],
    lastDropDay: null,
    poll: createTodayPoll(),
    colonyMessages: [
      {
        id: 'cm-1',
        laneId: 'lane-maggi-1',
        senderUid: 'seed-1',
        senderLabel: 'Crimson Strawberry',
        fruitId: 'strawberry',
        paletteId: 'crimson',
        text: 'Who is awake for a 2 AM Maggi run? 🍜',
        createdAt: now - 1800000,
      },
      {
        id: 'cm-2',
        laneId: 'lane-maggi-1',
        senderUid: 'seed-2',
        senderLabel: 'Melon Red Watermelon',
        fruitId: 'watermelon',
        paletteId: 'watermelon',
        text: 'I voted Poha in the poll and got slapped with the IMPOSTER roof sign 💀',
        createdAt: now - 900000,
      },
    ],
    meeting: {
      weeklyTheme: WEEKLY_THEMES[0],
      colonyLaw: COLONY_LAWS[1],
      pradhanUid: 'seed-1',
      voted: false,
    },
    turfStandings: [
      { laneId: 'lane-maggi-1', laneName: '2 AM Maggi Lane', points: 420 },
      { laneId: 'lane-chai-1', laneName: 'Tapri Chai Terrace', points: 365 },
      { laneId: 'lane-biryani-1', laneName: 'Midnight Biryani Gully', points: 310 },
    ],
    lettersCount: 104, // Triggers the 100-letters sticker bomb on the Giant Postbox!
  };
}

let storeCache: LoopsStore | null = null;
const subs = new Set<() => void>();

export function getLoopsState(): LoopsStore {
  if (!storeCache) {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      storeCache = raw ? (JSON.parse(raw) as LoopsStore) : seedLoops();
    } catch {
      storeCache = seedLoops();
    }
  }
  return storeCache;
}

function mutateLoops(fn: (s: LoopsStore) => void): void {
  const s = getLoopsState();
  fn(s);
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(s));
  } catch {
    // ignore storage quota
  }
  subs.forEach((cb) => cb());
}

export function subscribeLoops(cb: () => void): () => void {
  subs.add(cb);
  return () => {
    subs.delete(cb);
  };
}

// ---------- Community Halls ----------

export function toggleHallEnabled(hallId: string): void {
  mutateLoops((s) => {
    const h = s.halls.find((x) => x.id === hallId);
    if (h) h.enabled = !h.enabled;
  });
}

export function addCustomHall(name: string, district: HallDistrict, tagline: string, hasJukebox: boolean): void {
  mutateLoops((s) => {
    const id = `hall-${Date.now().toString(36)}`;
    s.halls.unshift({
      id,
      name: name.trim().slice(0, 48),
      shortName: name.trim().slice(0, 16),
      district,
      hasJukebox,
      enabled: true,
      accent: '#E83E8C',
      roofColor: '#B81D60',
      tagline: tagline.trim() || 'Requested via the Giant Hot Pink Postbox!',
      activeVisitors: [],
    });
  });
}

export function addHallEntry(
  hallId: string,
  user: UserProfile,
  isAdmin: boolean,
  type: HallEntry['type'],
  content: string,
  link?: string
): void {
  if (!user.avatar) return;
  mutateLoops((s) => {
    s.hallEntries.unshift({
      id: `he-${Date.now().toString(36)}`,
      hallId,
      uid: user.uid,
      fruitId: user.avatar!.fruitId,
      paletteId: user.avatar!.paletteId,
      authorLabel: isAdmin ? user.displayName : user.avatar!.label,
      isAdmin,
      type,
      content: content.trim().slice(0, 240),
      link: link?.trim() || undefined,
      upvotes: 1,
      upvotedBy: [user.uid],
      createdAt: Date.now(),
    });
    // Low-RAM cap: keep newest 60 entries across halls
    if (s.hallEntries.length > 60) s.hallEntries.length = 60;
  });
}

export function toggleHallEntryUpvote(entryId: string, uid: string): void {
  mutateLoops((s) => {
    const e = s.hallEntries.find((x) => x.id === entryId);
    if (!e) return;
    const idx = e.upvotedBy.indexOf(uid);
    if (idx >= 0) {
      e.upvotedBy.splice(idx, 1);
      e.upvotes = Math.max(0, e.upvotes - 1);
    } else {
      e.upvotedBy.push(uid);
      e.upvotes += 1;
    }
  });
}

// ---------- Doorstep Drops ----------

export function hasSentDropToday(): boolean {
  return getLoopsState().lastDropDay === todayKey();
}

export function sendDoorstepDrop(
  user: UserProfile,
  toUid: string,
  toLabel: string,
  item: DropItemId,
  note: string
): boolean {
  if (!user.avatar) return false;
  if (hasSentDropToday()) return false;

  mutateLoops((s) => {
    s.lastDropDay = todayKey();
    s.drops.unshift({
      id: `drop-${Date.now().toString(36)}`,
      fromUid: user.uid,
      fromFruit: user.avatar!.fruitId,
      fromPalette: user.avatar!.paletteId,
      fromLabel: user.avatar!.label,
      toUid,
      toLabel,
      item,
      note: note.trim().slice(0, 120) || 'Left something nice on your doorstep!',
      collected: false,
      createdAt: Date.now(),
    });
    if (s.drops.length > 30) s.drops.length = 30;
  });
  return true;
}

export function collectDoorstepDrop(dropId: string): boolean {
  let collected = false;
  mutateLoops((s) => {
    const d = s.drops.find((x) => x.id === dropId);
    if (d && !d.collected) {
      d.collected = true;
      collected = true;
    }
  });
  return collected;
}

// ---------- 9 PM Daily Village Poll ----------

export function submitDailyPoll(uid: string, votes: number[]): { isImposter: boolean } {
  let isImposter = false;
  mutateLoops((s) => {
    let contrarianCount = 0;
    s.poll.questions = s.poll.questions.map((q, idx) => {
      const choice = votes[idx] ?? 0;
      const nextA = q.colonyVotesA + (choice === 0 ? 1 : 0);
      const nextB = q.colonyVotesB + (choice === 1 ? 1 : 0);
      const colMajority = q.colonyVotesA >= q.colonyVotesB ? 0 : 1;
      if (choice !== colMajority) contrarianCount += 1;
      return {
        ...q,
        colonyVotesA: nextA,
        colonyVotesB: nextB,
        collegeVotesA: q.collegeVotesA + (choice === 0 ? 1 : 0),
        collegeVotesB: q.collegeVotesB + (choice === 1 ? 1 : 0),
      };
    });
    isImposter = contrarianCount >= 2;
    s.poll.userVotes = votes;
    if (isImposter) s.poll.imposterUid = uid;
  });
  return { isImposter };
}

// ---------- Colony Chat & Weekly Colony Meeting ----------

export function sendColonyMessage(laneId: string, user: UserProfile, isAdmin: boolean, text: string): void {
  if (!user.avatar || !text.trim()) return;
  mutateLoops((s) => {
    s.colonyMessages.push({
      id: `cm-${Date.now().toString(36)}`,
      laneId,
      senderUid: user.uid,
      senderLabel: isAdmin ? user.displayName : user.avatar!.label,
      fruitId: user.avatar!.fruitId,
      paletteId: user.avatar!.paletteId,
      isAdmin,
      text: text.trim().slice(0, 400),
      createdAt: Date.now(),
    });
    if (s.colonyMessages.length > 30) {
      s.colonyMessages = s.colonyMessages.slice(-30);
    }
  });
}

export function voteColonyMeeting(weeklyTheme: string, colonyLaw: string, pradhanUid: string): void {
  mutateLoops((s) => {
    s.meeting = { weeklyTheme, colonyLaw, pradhanUid, voted: true };
  });
}

// ---------- Micro Turf War ----------

export function recordTurfWarScore(laneId: string, laneName: string, points: number): void {
  mutateLoops((s) => {
    const existing = s.turfStandings.find((t) => t.laneId === laneId);
    if (existing) {
      existing.points += points;
    } else {
      s.turfStandings.push({ laneId, laneName, points });
    }
    s.turfStandings.sort((a, b) => b.points - a.points);
  });
}

export function incrementLettersDropped(): void {
  mutateLoops((s) => {
    s.lettersCount += 1;
  });
}
