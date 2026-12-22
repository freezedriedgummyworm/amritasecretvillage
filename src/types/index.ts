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

export type McqAnswerValue = string | string[];

export interface McqAnswers {
  language: McqAnswerValue;
  artist: McqAnswerValue;
  food: McqAnswerValue;
  /** Backward-compatible read fallback for older docs */
  fuel?: McqAnswerValue;
  drink?: McqAnswerValue;
  taste?: McqAnswerValue;
  wyrAcademics: McqAnswerValue;
  wyrCampus?: McqAnswerValue;
  wyrChaos?: McqAnswerValue;
  wyrSuperpower?: McqAnswerValue;
  wyrFood?: McqAnswerValue;
  weekend: McqAnswerValue;
  archetype: McqAnswerValue;
  watchVibe: McqAnswerValue;
  inBag?: McqAnswerValue;
  socialBattery?: McqAnswerValue;
  sleepSchedule?: McqAnswerValue;
  hobby?: McqAnswerValue;
  campusSpot?: McqAnswerValue;
  textingStyle?: McqAnswerValue;
  lookingFor: McqAnswerValue;
}

export type UserRole = 'player' | 'admin';

export type AdminCategory = 'change' | 'community' | 'poll' | 'bug' | 'direct';

export interface AvatarRef {
  fruitId: FruitId;
  paletteId: string;
  label: string;
}

/** Single collection for every player<->admin message (letters + always-on direct chat). */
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

export interface PollDoc {
  id: string;
  question: string;
  options: string[];
  createdAt: number;
  /** epoch ms, or null for no automatic close */
  closesAt: number | null;
  createdBy: string;
  isActive: boolean;
}

export interface PollVote {
  uid: string;
  optionIndex: number;
  votedAt: number;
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
  bio?: string;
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
  bio?: string;
  laneId?: string;
  laneName?: string;
  houseIndex?: number;
  role?: UserRole;
  /** True only for the verified admin email account (set on sign-in; forbidden for others by rules) */
  isAdmin?: boolean;
  streak: number;
  vibeCoins: number;
  lastCheckInDay?: string;
  lastDropDayNum?: number;
  fcmToken?: string;
  notificationsEnabled: boolean;
  tourCompleted?: boolean;
  friends?: string[];
  joinedHalls?: string[];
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

export interface ConfessionDoc {
  id: string;
  uid: string;
  text: string;
  mood: string;
  alias: string;
  createdAt: number;
  expiresAt: number;
}

export interface MuseumPostDoc {
  id: string;
  uid: string;
  authorName: string;
  fruitId: FruitId;
  paletteId: string;
  title: string;
  description: string;
  imageDataUrl?: string;
  likes: string[];
  createdAt: number;
}
