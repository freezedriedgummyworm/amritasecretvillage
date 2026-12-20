export type ScreenId =
  | 'welcome'
  | 'picker'
  | 'mcq'
  | 'reveal'
  | 'village';

export type FruitId =
  | 'mango'
  | 'lychee'
  | 'dragonfruit'
  | 'watermelon'
  | 'peach'
  | 'kiwi'
  | 'guava'
  | 'blueberry'
  | 'pineapple'
  | 'avocado'
  | 'strawberry'
  | 'orange'
  | 'apple'
  | 'cherry'
  | 'grapes'
  | 'banana'
  | 'papaya'
  | 'coconut'
  | 'pomegranate'
  | 'lemon'
  | 'plum'
  | 'pear'
  | 'passionfruit'
  | 'jackfruit'
  | 'fig';

export interface FruitDef {
  id: FruitId;
  name: string;
  defaultPaletteId: string;
  accent: string;
}

export interface PaletteDef {
  id: string;
  name: string;
  fill: string;
  shade: string;
  highlight: string;
  stroke: string;
}

export interface AvatarClaim {
  comboId: string; // `${fruitId}_${paletteId}`
  fruitId: FruitId;
  paletteId: string;
  displayName: string;
  uid: string;
  laneName: string;
  claimedAt: number;
}

export interface McqAnswers {
  language: string;
  artist: string;
  food: string;
  /** Backward-compatible read fallback for older docs */
  fuel?: string;
  drink: string;
  taste: string;
  wyrAcademics: string;
  wyrCampus: string;
  wyrChaos: string;
  wyrSuperpower?: string;
  wyrFood?: string;
  weekend: string;
  archetype: string;
  watchVibe: string;
  inBag?: string;
  socialBattery?: string;
  sleepSchedule?: string;
  hobby?: string;
  campusSpot?: string;
  textingStyle?: string;
  lookingFor: string;
}

export type UserRole = 'player' | 'admin';

export type AdminCategory = 'change' | 'community' | 'poll' | 'bug' | 'direct';

export interface AvatarRef {
  fruitId: FruitId;
  paletteId: string;
  label: string;
}

/** Single collection for every player<->DA ADMIN message (letters + always-on direct chat). */
export interface AdminMessage {
  id: string;
  direction: 'to_admin' | 'to_player';
  category: AdminCategory;
  text: string;
  /** Player uid owning this thread. null when the letter was sent anonymously. */
  threadUid: string | null;
  anonymous: boolean;
  senderAvatar: AvatarRef | null;
  senderLane: string | null;
  read: boolean;
  createdAt: number;
  replyToId: string | null;
}

export interface NoticeboardPost {
  id: string;
  title: string;
  body: string;
  suggestedBy: AvatarRef | null;
  suggestedAnon: boolean;
  createdAt: number;
}

export interface CorkboardPin {
  id: string;
  question: string;
  reply: string;
  category: AdminCategory;
  askedBy: AvatarRef | null;
  createdAt: number;
}

export interface DmMessage {
  id: string;
  senderUid: string;
  text: string;
  createdAt: number;
}

export interface AdminPublicProfile {
  uid: string;
  realName: string;
  fruitId: FruitId;
  paletteId: string;
}

export interface PrivateProfile {
  realName: string;
  bio?: string;
}

export type NavTab = 'map' | 'chat' | 'poll' | 'drops' | 'halls';

export type HallDistrict = 'south-national' | 'north-culture' | 'pop-campus';

export interface HallDef {
  id: string;
  name: string;
  shortName: string;
  district: HallDistrict;
  hasJukebox?: boolean;
  specialMode?: 'anime' | 'dance' | 'exam';
  enabled: boolean;
  accent: string;
  roofColor: string;
  tagline: string;
  activeVisitors: Array<{ fruitId: FruitId; paletteId: string }>;
}

export interface HallEntry {
  id: string;
  hallId: string;
  uid: string;
  fruitId: FruitId;
  paletteId: string;
  authorLabel: string;
  isAdmin?: boolean;
  type: 'song' | 'hottake' | 'choreo' | 'post';
  content: string;
  link?: string;
  upvotes: number;
  upvotedBy: string[];
  createdAt: number;
}

export type DropItemId = 'chai' | 'vinyl' | 'sticker' | 'cactus' | 'samosa' | 'note';

export interface DoorstepDrop {
  id: string;
  fromUid: string;
  fromFruit: FruitId;
  fromPalette: string;
  fromLabel: string;
  toUid: string;
  toLabel: string;
  item: DropItemId;
  note: string;
  collected: boolean;
  createdAt: number;
}

export interface PollQuestion {
  id: string;
  prompt: string;
  optionA: string;
  optionB: string;
  colonyVotesA: number;
  colonyVotesB: number;
  collegeVotesA: number;
  collegeVotesB: number;
}

export interface DailyPollDoc {
  date: string;
  questions: PollQuestion[];
  userVotes?: number[]; // 0 = A, 1 = B
  imposterUid?: string | null;
}

export interface ColonyMessage {
  id: string;
  laneId: string;
  senderUid: string;
  senderLabel: string;
  fruitId: FruitId;
  paletteId: string;
  isAdmin?: boolean;
  text: string;
  createdAt: number;
}

export interface ColonyMeetingState {
  weeklyTheme: string;
  colonyLaw: string;
  pradhanUid: string;
  voted: boolean;
}

export interface TurfStanding {
  laneId: string;
  laneName: string;
  points: number;
}

export interface VillagerPreview {
  uid: string;
  streak?: number;
  isImposter?: boolean;
  isPradhan?: boolean;
  isSleeping?: boolean;
  lawnItems?: DropItemId[];
  fruitId: FruitId;
  paletteId: string;
  displayName: string;
  sharedTags: string[];
  houseIndex: number;
}

export interface LaneDoc {
  id: string;
  name: string;
  themeTag: string;
  maxHouses: number;
  houseCount: number;
  vibeCounts: Record<string, Record<string, number>>;
  residents: VillagerPreview[];
  createdAt: number;
}

export interface FriendRequest {
  fromUid: string;
  fromLabel: string;
  fromFruitId: FruitId;
  fromPaletteId: string;
  fromLaneName: string;
  createdAt: number;
}

export interface UserProfile {
  uid: string;
  email: string;
  displayName: string;
  avatar?: {
    comboId: string;
    fruitId: FruitId;
    paletteId: string;
    label: string;
  };
  mcqAnswers?: McqAnswers;
  quizCompleted?: boolean;
  vibeTags?: string[];
  laneId?: string;
  laneName?: string;
  houseIndex?: number;
  role?: UserRole;
  streak: number;
  vibeCoins: number;
  lastCheckInDay?: string;
  fcmToken?: string;
  notificationsEnabled: boolean;
  friends?: string[];
  friendRequests?: FriendRequest[];
  isDemo?: boolean;
  createdAt: number;
  lastActiveAt: number;
}

export interface NotificationPrefs {
  enabled: boolean;
  doorstepDrops: boolean;
  dailyPoll: boolean;
  colonyMeeting: boolean;
  adminUpdates: boolean;
  chatUnlocked: boolean;
}
