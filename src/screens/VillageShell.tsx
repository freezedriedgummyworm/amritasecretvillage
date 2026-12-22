import { useEffect, useMemo, useState } from 'preact/hooks';
import { doc, setDoc } from 'firebase/firestore';
import { IsometricVillage, type CameraTarget } from '../components/IsometricVillage';
import { ColonyChatScreen } from './ColonyChatScreen';
import { DailyPollScreen } from './DailyPollScreen';
import { DoorstepDropsScreen } from './DoorstepDropsScreen';
import { CommunityHallsScreen } from './CommunityHallsScreen';
import { GamesCornerScreen } from './GamesCornerScreen';
import { ProfileModal } from '../components/ProfileModal';
import { VillageOverviewModal } from '../components/VillageOverviewModal';
import { VillageHandbookModal } from '../components/VillageHandbookModal';
import { ConfessionHallModal } from '../components/ConfessionHallModal';
import { MuseumModal } from '../components/MuseumModal';
import { AdminPowerModal } from '../components/AdminPowerModal';
import { BirdPondModal } from '../components/BirdPondModal';
import { AcademicGossipModal } from '../components/AcademicGossipModal';
import { FightingRinkModal } from '../components/FightingRinkModal';
import { DosaIdlyModal } from '../components/DosaIdlyModal';
import { TwinModal } from '../components/TwinModal';
import { TotalLeaderboardModal } from '../components/TotalLeaderboardModal';
import { GuidedTourOverlay, type TourStep } from '../components/GuidedTourOverlay';
import { HouseActionSheet } from '../components/HouseActionSheet';
import { BottomSheet } from '../components/Ui';
import { FruitAvatar } from '../svg/FruitAvatar';
import { AdminAvatar } from '../svg/AdminAvatar';
import { NavIcon } from '../svg/BottomNavIcons';
import { IconBell, IconCoin, IconFlame } from '../svg/VillageIcons';
import { findResidentPos, POSTBOX_POS } from '../data/worldLayout';
import { db, isFirebaseConfigured } from '../services/firebase';
import { subscribeUnansweredPolls } from '../services/polls';
import { saveLocalUser } from '../services/storage';
import {
  disablePushNotifications,
  requestAndRegisterPush,
} from '../services/notifications';
import {
  deleteNotification,
  markNotificationRead,
  type InAppNotification,
} from '../services/inAppNotifications';
import { getLoopsState, sendWave, subscribeLoops } from '../services/villageLoops';
import { subscribeOnlinePlayers } from '../services/fightingRink';
import { subscribeUnreadHallsMap } from '../services/hallChat';
import { sound } from '../audio/soundEngine';
import { hapticTap, hapticWarning, setHapticsEnabled } from '../utils/haptics';
import type {
  AdminPublicProfile,
  DropItemId,
  HallDef,
  LaneDoc,
  NavTab,
  PollDoc,
  UserProfile,
  VillagerPreview,
} from '../types';

interface VillageShellProps {
  user: UserProfile;
  lanes: LaneDoc[];
  activeLane: LaneDoc;
  isAdmin: boolean;
  adminProfile: AdminPublicProfile;
  unreadCount: number;
  inAppNotifs: InAppNotification[];
  pendingNotifRoute: { type: string; targetId?: string; nonce: number } | null;
  sentFriendUids: string[];
  onOpenPostbox: () => void;
  onOpenNeighbour: (r: VillagerPreview) => void;
  onSendFriendRequest: (targetUid: string, targetLabel: string) => Promise<void>;
  onCancelFriendRequest: (targetUid: string) => Promise<void>;
  onAcceptFriendRequest: (fromUid: string) => Promise<void>;
  onDeclineFriendRequest: (fromUid: string) => Promise<void>;
  onUserUpdate: (u: UserProfile) => void;
  onEarnCoins: (amount: number) => void;
  onPradhanElected: (uid: string) => void;
  onLawnDropSent: (toUid: string, item: DropItemId) => void;
  onStartVibeShift: () => void;
  onNotify: (msg: string, tone?: 'info' | 'success' | 'error') => void;
  onSignOut: () => void;
}

const NAV_ITEMS: Array<{ id: NavTab; label: string }> = [
  { id: 'map', label: 'Map' },
  { id: 'chat', label: 'Chat' },
  { id: 'poll', label: 'Poll' },
  { id: 'drops', label: 'Drops' },
  { id: 'halls', label: 'Halls' },
];

export function VillageShell({
  user,
  lanes,
  activeLane,
  isAdmin,
  adminProfile,
  unreadCount,
  inAppNotifs,
  pendingNotifRoute,
  sentFriendUids,
  onOpenPostbox,
  onOpenNeighbour,
  onSendFriendRequest,
  onCancelFriendRequest,
  onAcceptFriendRequest,
  onDeclineFriendRequest,
  onUserUpdate,
  onEarnCoins,
  onPradhanElected,
  onLawnDropSent,
  onStartVibeShift,
  onNotify,
  onSignOut,
}: VillageShellProps) {
  const [tab, setTab] = useState<NavTab>('map');
  const [dropsInitialSub, setDropsInitialSub] = useState<'drops' | 'turf'>('drops');
  const [giftTarget, setGiftTarget] = useState<{ uid: string; displayName: string } | null>(null);
  const [sessionDismissedPollIds, setSessionDismissedPollIds] = useState<string[]>([]);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [notifMenuOpen, setNotifMenuOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [overviewOpen, setOverviewOpen] = useState(false);
  const [handbookOpen, setHandbookOpen] = useState(false);
  const [gamesOpen, setGamesOpen] = useState(false);
  const [unansweredPolls, setUnansweredPolls] = useState<PollDoc[]>([]);
  const [tourOpen, setTourOpen] = useState(() => {
    if (user.tourCompleted) return false;
    try {
      return localStorage.getItem(`asv_tour_done_${user.uid}`) !== '1';
    } catch {
      return false;
    }
  });
  const [muted, setMuted] = useState(() => sound.isMuted());
  const [confessionOpen, setConfessionOpen] = useState(false);
  const [museumOpen, setMuseumOpen] = useState(false);
  const [adminPowerOpen, setAdminPowerOpen] = useState(false);
  const [pondModal, setPondModal] = useState<'feed' | 'leaderboard' | null>(null);
  const [academicOpen, setAcademicOpen] = useState(false);
  const [fightingRinkOpen, setFightingRinkOpen] = useState(false);
  const [dosaIdlyOpen, setDosaIdlyOpen] = useState(false);
  const [twinOpen, setTwinOpen] = useState(false);
  const [totalLeaderboardOpen, setTotalLeaderboardOpen] = useState(false);
  const [onlineCount, setOnlineCount] = useState(1);
  const [hasUnreadHalls, setHasUnreadHalls] = useState(false);

  useEffect(() => {
    return subscribeOnlinePlayers(user.uid, (data) => setOnlineCount(data.totalOnline));
  }, [user.uid]);

  useEffect(() => {
    return subscribeUnreadHallsMap(user.uid, user.joinedHalls ?? [], (map) => {
      setHasUnreadHalls(Object.values(map).some(Boolean));
    });
  }, [user.uid, (user.joinedHalls ?? []).join(',')]);
  const [directHallId, setDirectHallId] = useState<string | null>(null);
  const [tappedHouse, setTappedHouse] = useState<{ resident: VillagerPreview; laneName: string } | null>(null);
  const [cameraTarget, setCameraTarget] = useState<CameraTarget | null>(null);
  const [enablingPush, setEnablingPush] = useState(false);
  const [, setTick] = useState(0);

  useEffect(() => subscribeLoops(() => setTick((t) => t + 1)), []);

  useEffect(() => {
    if (!isFirebaseConfigured || !db) return;
    return subscribeUnansweredPolls(user.uid, setUnansweredPolls);
  }, [user.uid]);

  const finishTour = () => {
    setTourOpen(false);
    try {
      localStorage.setItem(`asv_tour_done_${user.uid}`, '1');
    } catch {
      // ignore
    }
    const updated: UserProfile = { ...user, tourCompleted: true };
    saveLocalUser(updated);
    onUserUpdate(updated);
    if (isFirebaseConfigured && db) {
      setDoc(doc(db, 'users', user.uid), { tourCompleted: true }, { merge: true }).catch(() => {});
    }
  };

  const tourSteps: TourStep[] = useMemo(
    () => [
      {
        id: 'my-home',
        selector: '[data-tour="my-home"]',
        title: '🏠 My Home',
        body: 'Tap here anytime to fly straight to your house in your matched lane.',
        onEnter: () => setTab('map'),
      },
      {
        id: 'overview-map',
        selector: '[data-tour="overview-map"]',
        title: '🗺 Overview Map & Colonies',
        body: 'See every lane, hall, friend pin, and jump anywhere on the island.',
      },
      {
        id: 'postbox',
        selector: '[data-tour="postbox-btn"]',
        title: '📮 Giant Hot Pink Postbox',
        body: 'Send suggestions, bugs, or messages straight to admin anytime!',
        onEnter: () => panMapTo(POSTBOX_POS.x, POSTBOX_POS.y, 1.05),
      },
      {
        id: 'poll-tab',
        selector: '[data-tour="poll-tab"]',
        title: '📊 Live Village Polls',
        body: 'Vote in real campus polls — the badge clears automatically once you vote!',
      },
      {
        id: 'halls-tab',
        selector: '[data-tour="halls-tab"]',
        title: '🏛 Community Halls',
        body: 'Hang out in Culture Plaza halls for Anime, Dance, Music, and Languages.',
      },
      {
        id: 'games-btn',
        selector: '[data-tour="games-btn"]',
        title: '🎮 Games Zone',
        body: 'Play 4 arcade mini-games, earn Village Coins, and climb the live Top-10!',
      },
      {
        id: 'profile-bar',
        selector: '[data-tour="profile-bar"]',
        title: '🎁 Profile, Gifts & Friends',
        body: 'Check your streak, Village Coins, total game score, and friend requests.',
      },
      {
        id: 'handbook-btn',
        selector: '[data-tour="handbook-btn"]',
        title: '📖 Village Handbook (?)',
        body: 'Open the full Village Handbook or replay this guided tour anytime!',
      },
    ],
    []
  );

  const loops = getLoopsState();
  const pendingReqs = user.friendRequests?.length ?? 0;
  const unreadNotifs = inAppNotifs.filter((n) => !n.read).length;

  const routeNotification = (type: string, targetId?: string) => {
    setSettingsOpen(false);
    if (type === 'gift') {
      setDropsInitialSub('drops');
      setTab('drops');
    } else if (type === 'note' || type === 'admin_inbox') {
      onOpenPostbox();
    } else if (type === 'daily_poll') {
      setTab('poll');
    } else if (type === 'friend_request') {
      setProfileOpen(true);
    } else if (type === 'dm') {
      const sender = lanes.flatMap((l) => l.residents).find((r) => r.uid === targetId);
      if (sender) onOpenNeighbour(sender);
      else setTab('chat');
    }
  };

  useEffect(() => {
    if (!pendingNotifRoute) return;
    routeNotification(pendingNotifRoute.type, pendingNotifRoute.targetId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pendingNotifRoute?.nonce]);

  const switchTab = (next: NavTab) => {
    sound.unlock();
    sound.tap();
    hapticTap();
    if (next === 'drops') setDropsInitialSub('drops');
    setTab(next);
  };

  const panMapTo = (x: number, y: number, scale = 0.94, label?: string) => {
    setTab('map');
    setCameraTarget({ x, y, scale, nonce: Date.now() });
    if (label) onNotify(`Flying to ${label}…`, 'info');
  };

  const handleVisitHouse = (_laneId: string, residentUid: string) => {
    setProfileOpen(false);
    const pos = findResidentPos(lanes, residentUid, loops.halls);
    if (pos) {
      panMapTo(pos.x, pos.y, 1.35, pos.laneName);
    }
  };

  const handleLocateMyHouse = () => {
    sound.unlock();
    sound.pop();
    hapticTap();
    const pos = findResidentPos(lanes, user.uid, loops.halls);
    if (pos) {
      panMapTo(pos.x, pos.y, 1.38, `Your House (${pos.laneName})`);
    } else {
      onNotify('Finish the quick vibe quiz to place your house on the map!', 'info');
      onStartVibeShift();
    }
  };

  const handleTapHallOnMap = (hall: HallDef) => {
    if (!hall.enabled && !isAdmin) {
      sound.locked();
      hapticWarning();
      onNotify(`${hall.name} is locked! admin opens it during exams.`, 'info');
      return;
    }
    setDirectHallId(hall.id);
  };

  const handleTapHouseOnMap = (resident: VillagerPreview, laneName: string) => {
    if (resident.uid === user.uid) {
      setProfileOpen(true);
      return;
    }
    setTappedHouse({ resident, laneName });
  };

  const handleTogglePush = async () => {
    sound.pop();
    hapticTap();
    setEnablingPush(true);
    try {
      if (user.notificationsEnabled) {
        const next = await disablePushNotifications(user);
        onUserUpdate(next);
        onNotify('Push notifications disabled.', 'info');
        return;
      }
      const res = await requestAndRegisterPush(user);
      onUserUpdate(res.user);
      if (res.status === 'granted') onNotify('Push notifications enabled & FCM token saved!', 'success');
      else if (res.status === 'demo') onNotify('Notifications enabled!', 'info');
      else onNotify('Notification permission denied in system settings.', 'error');
    } finally {
      setEnablingPush(false);
    }
  };

  return (
    <div class="flex h-full w-full flex-col bg-cream text-bark safe-pt">
      {/* Compact Single-Row Top HUD: Icons and Numbers Only */}
      <div class="z-20 border-b border-[#E6DBC6] bg-white/95 px-2 py-1.5 shadow-sm">
        <div class="flex items-center justify-between gap-1">
          {/* Profile Avatar Icon */}
          <button
            type="button"
            data-tour="profile-bar"
            onClick={() => {
              sound.unlock();
              sound.pop();
              hapticTap();
              setProfileOpen(true);
            }}
            aria-label="Profile"
            class="relative flex h-8 w-8 shrink-0 items-center justify-center rounded-full active:scale-95"
          >
            {user.avatar &&
              (isAdmin ? (
                <AdminAvatar fruitId={user.avatar.fruitId} paletteId={user.avatar.paletteId} size={30} />
              ) : (
                <div class="relative flex h-8 w-8 items-center justify-center rounded-full border-2 border-[#E7C269] bg-[#FDF2D6]">
                  <FruitAvatar fruitId={user.avatar.fruitId} paletteId={user.avatar.paletteId} size={26} />
                  {pendingReqs > 0 && (
                    <span class="absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full border border-white bg-hot-pink" />
                  )}
                </div>
              ))}
          </button>

          {/* Icon-only Navigation + Numeric Counters */}
          <div class="flex min-w-0 items-center gap-1">
            <button
              type="button"
              data-tour="my-home"
              onClick={handleLocateMyHouse}
              class="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-[#C99B3B] bg-[#FFE8A3] text-bark shadow-sm active:scale-90"
              aria-label="My Home"
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <path
                  d="M3 10.5L12 3l9 7.5V20a1.5 1.5 0 0 1-1.5 1.5H14.5V15h-5v6.5H4.5A1.5 1.5 0 0 1 3 20v-9.5Z"
                  fill="#C95932"
                  stroke="#2d2424"
                  stroke-width="1.9"
                  stroke-linejoin="round"
                />
                <rect x="9.5" y="15" width="5" height="6.5" rx="0.8" fill="#FFE484" stroke="#2d2424" stroke-width="1.4" />
              </svg>
            </button>

            <button
              type="button"
              data-tour="overview-map"
              onClick={() => {
                sound.unlock();
                sound.pop();
                hapticTap();
                setOverviewOpen(true);
              }}
              aria-label="Overview Map"
              class="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-[#5B8E44] bg-[#4E8238] text-white shadow-sm active:scale-90"
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <path d="M3 6 L9 4 L15 6 L21 4 V18 L15 20 L9 18 L3 20 Z" fill="#BCE3A6" stroke="#2d2424" stroke-width="1.8" stroke-linejoin="round" />
                <line x1="9" y1="4" x2="9" y2="18" stroke="#2d2424" stroke-width="1.5" />
                <line x1="15" y1="6" x2="15" y2="20" stroke="#2d2424" stroke-width="1.5" />
              </svg>
            </button>

            <button
              type="button"
              data-tour="games-btn"
              onClick={() => {
                sound.unlock();
                sound.pop();
                hapticTap();
                setGamesOpen(true);
              }}
              class="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-[#5B3391] bg-[#8A5BD6] text-[12px] text-white shadow-sm active:scale-90"
              aria-label="Games Zone"
            >
              🎮
            </button>

            <button
              type="button"
              data-tour="postbox-btn"
              onClick={onOpenPostbox}
              class="relative flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-[#A0215E] bg-[#EC1E79] text-[12px] text-white shadow-sm active:scale-90"
              aria-label="Postbox"
            >
              📮
              {isAdmin && unreadCount > 0 && (
                <span class="absolute -right-1 -top-1 min-w-[14px] rounded-full border border-white bg-[#FFD23F] px-0.5 text-center text-[8px] font-black leading-[11px] text-[#3A1F0D]">
                  {unreadCount > 99 ? '99+' : unreadCount}
                </span>
              )}
            </button>

            <button
              type="button"
              data-tour="handbook-btn"
              onClick={() => {
                sound.tap();
                hapticTap();
                setHandbookOpen(true);
              }}
              class="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-[#C99B3B] bg-[#FFF8E6] text-[12px] font-black text-bark shadow-sm active:scale-90"
              aria-label="Village Handbook"
            >
              ?
            </button>

            <div class="flex shrink-0 items-center gap-0.5 rounded-full bg-[#FFF2E4] px-1.5 py-0.5 text-[10px] font-extrabold text-[#C24C0D]" aria-label="Streak">
              <IconFlame size={11} /> {user.streak}
            </div>
            <div class="flex shrink-0 items-center gap-0.5 rounded-full bg-[#FFF8DC] px-1.5 py-0.5 text-[10px] font-extrabold text-[#9A6708]" aria-label="Coins">
              <IconCoin size={11} /> {user.vibeCoins}
            </div>

            <button
              type="button"
              onClick={() => {
                const next = !muted;
                setMuted(next);
                sound.setMuted(next);
                setHapticsEnabled(!next);
                if (!next) {
                  sound.unlock();
                  sound.tap();
                  hapticTap();
                }
              }}
              class="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-[#E6D6BC] bg-[#FFFDF8] text-[12px] active:scale-90"
              aria-label={muted ? 'Unmute Sound' : 'Mute Sound'}
            >
              {muted ? '🔇' : '🔊'}
            </button>

            <button
              type="button"
              onClick={() => {
                sound.tap();
                hapticTap();
                setNotifMenuOpen((v) => !v);
              }}
              class={`relative flex h-7 w-7 shrink-0 items-center justify-center rounded-full border active:scale-90 ${
                user.notificationsEnabled
                  ? 'border-[#5B8E44] bg-[#E8F8E2]'
                  : 'border-[#E6D6BC] bg-[#FFFDF8] opacity-75'
              }`}
              aria-label="Open notifications"
            >
              <IconBell size={13} />
              {unreadNotifs > 0 && (
                <span class="absolute -right-1 -top-1 min-w-[14px] rounded-full border border-white bg-[#EC1E79] px-0.5 text-center text-[8px] font-black leading-[11px] text-white">
                  {unreadNotifs > 9 ? '9+' : unreadNotifs}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => {
                sound.tap();
                setSettingsOpen(true);
              }}
              class="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-[#E6D6BC] bg-[#FFFDF8] text-[11px] active:scale-90"
              aria-label="Settings & Alerts"
            >
              ⚙️
            </button>
          </div>
        </div>
      </div>

      {/* Notification Popover anchored near the top-bar Bell */}
      {notifMenuOpen && (
        <>
          <div
            class="fixed inset-0 z-40"
            onClick={() => setNotifMenuOpen(false)}
          />
          <div class="absolute right-3 top-12 z-50 w-[308px] max-w-[calc(100vw-24px)] overflow-hidden rounded-2xl border-2 border-[#2d2424] bg-[#FDF6E3] shadow-2xl">
            <div class="flex items-center justify-between border-b border-[#D8C59E] bg-white px-3.5 py-2.5">
              <div>
                <p class="text-[12.5px] font-black text-bark">
                  🔔 Notifications ({unreadNotifs})
                </p>
              </div>
              <button
                type="button"
                disabled={enablingPush}
                onClick={handleTogglePush}
                class={`rounded-full border border-[#2d2424] px-2.5 py-0.5 text-[10px] font-black active:scale-95 ${
                  user.notificationsEnabled
                    ? 'bg-[#20C957] text-white'
                    : 'bg-[#EFE4CC] text-bark'
                }`}
              >
                {enablingPush ? '...' : user.notificationsEnabled ? 'Push: ON' : 'Push: OFF'}
              </button>
            </div>

            <div class="max-h-72 space-y-1.5 overflow-y-auto p-2.5">
              {inAppNotifs.length === 0 ? (
                <p class="py-5 text-center text-[11.5px] font-semibold text-bark-soft">
                  No notifications yet.
                </p>
              ) : (
                inAppNotifs.map((n) => (
                  <div
                    key={n.id}
                    class={`flex items-start gap-2 rounded-xl border p-2 ${
                      n.read ? 'border-[#E6DBC6] bg-white' : 'border-[#E2BE68] bg-[#FFF8DC]'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => {
                        void markNotificationRead(user.uid, n.id);
                        setNotifMenuOpen(false);
                        routeNotification(n.type, n.targetId);
                      }}
                      class="min-w-0 flex-1 text-left"
                    >
                      <p class="truncate text-[11.5px] font-extrabold text-bark">{n.title}</p>
                      <p class="line-clamp-2 text-[10.5px] text-bark-soft">{n.body}</p>
                    </button>
                    <button
                      type="button"
                      onClick={() => void deleteNotification(user.uid, n.id)}
                      class="shrink-0 px-1 text-[11px] font-black text-bark-soft"
                      aria-label="Delete notification"
                    >
                      ×
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        </>
      )}

      {/* Main Screen Content */}
      <div class="relative flex min-h-0 flex-1 flex-col overflow-hidden">
        {tab === 'map' && (
          <IsometricVillage
            user={user}
            lanes={lanes}
            halls={loops.halls}
            adminProfile={adminProfile}
            isAdmin={isAdmin}
            lettersCount={loops.lettersCount}
            pollVoted={Boolean(loops.poll.userVotes)}
            cameraTarget={cameraTarget}
            onOpenPostbox={onOpenPostbox}
            onTapHouse={handleTapHouseOnMap}
            onTapHall={handleTapHallOnMap}
            onOpenPoll={() => switchTab('poll')}
            onOpenTurfWar={() => {
              setDropsInitialSub('turf');
              setTab('drops');
            }}
            onOpenGames={() => setGamesOpen(true)}
            onOpenConfessionHall={() => setConfessionOpen(true)}
            onOpenMuseum={() => setMuseumOpen(true)}
            onFeedBirds={() => setPondModal('feed')}
            onOpenBirdLeaderboard={() => setPondModal('leaderboard')}
            onOpenAcademicBlock={() => setAcademicOpen(true)}
            onOpenFightingRink={() => setFightingRinkOpen(true)}
            onOpenDosaIdly={() => setDosaIdlyOpen(true)}
            onOpenTotalLeaderboard={() => setTotalLeaderboardOpen(true)}
          />
        )}

        {tab === 'map' && (
          <div class="absolute left-3 top-3 z-20 flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                sound.tap();
                hapticTap();
                setFightingRinkOpen(true);
              }}
              class="flex items-center gap-1.5 rounded-full border-2 border-[#2d2424] bg-[#FDF6E3]/95 px-3 py-1 text-[11px] font-black text-bark shadow-[0_2px_0_#2d2424] active:scale-95"
              aria-label="Online players count"
            >
              <span class="h-2.5 w-2.5 rounded-full bg-[#20C957]" />
              <span>{onlineCount} Online</span>
            </button>
            <button
              type="button"
              onClick={() => {
                sound.pop();
                hapticTap();
                setTwinOpen(true);
              }}
              class="flex items-center gap-1 rounded-full border-2 border-[#2d2424] bg-[#EFE4FF]/95 px-3 py-1 text-[11px] font-black text-[#4B2680] shadow-[0_2px_0_#2d2424] active:scale-95"
              aria-label="Find My Twin"
            >
              <span>👯 Twin</span>
            </button>
          </div>
        )}

        {tab === 'chat' && (
          <ColonyChatScreen
            user={user}
            lane={activeLane}
            isAdmin={isAdmin}
            adminProfile={adminProfile}
            onOpenNeighbour={onOpenNeighbour}
            onOpenPostbox={onOpenPostbox}
          />
        )}

        {tab === 'poll' && (
          <DailyPollScreen
            user={user}
            lane={activeLane}
            isAdmin={isAdmin}
            onStartVibeShift={onStartVibeShift}
            onPradhanElected={onPradhanElected}
            onNotify={onNotify}
          />
        )}

        {tab === 'drops' && (
          <DoorstepDropsScreen
            user={user}
            lane={activeLane}
            initialSub={dropsInitialSub}
            initialTarget={giftTarget}
            onUserUpdate={onUserUpdate}
            onEarnCoins={onEarnCoins}
            onLawnDropSent={onLawnDropSent}
            onNotify={onNotify}
          />
        )}

        {tab === 'halls' && (
          <CommunityHallsScreen user={user} isAdmin={isAdmin} onNotify={onNotify} />
        )}

        {/* Single-source-of-truth Bottom Poll Notification (auto-closes on vote & never reappears) */}
        {(() => {
          const activePoll = unansweredPolls.find((p) => !sessionDismissedPollIds.includes(p.id));
          if (!activePoll || tab === 'poll') return null;
          return (
            <div class="pointer-events-auto absolute inset-x-3 bottom-3 z-20">
              <div class="flex items-center justify-between gap-2 rounded-2xl border-2 border-[#2d2424] bg-[#FFF8E4] px-3.5 py-2.5 shadow-lg">
                <button
                  type="button"
                  onClick={() => switchTab('poll')}
                  class="min-w-0 flex-1 text-left"
                >
                  <p class="text-[11px] font-black tracking-wide text-[#9A6708]">📊 NEW POLL</p>
                  <p class="truncate text-[12px] font-extrabold text-bark">answer this new poll</p>
                </button>
                <button
                  type="button"
                  onClick={() => switchTab('poll')}
                  class="shrink-0 rounded-xl bg-gradient-to-r from-[#3DA5FF] to-[#B057FF] px-3 py-1.5 text-[11px] font-extrabold text-white shadow active:scale-95"
                >
                  Vote →
                </button>
                <button
                  type="button"
                  onClick={() => setSessionDismissedPollIds((prev) => [...prev, activePoll.id])}
                  class="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-white text-[12px] font-black text-bark-soft"
                  aria-label="Dismiss poll notification"
                >
                  ×
                </button>
              </div>
            </div>
          );
        })()}
      </div>

      {/* 5-Tab Bottom Navigation Bar */}
      <nav class="z-20 flex items-center justify-around border-t border-[#E6DBC6] bg-white/95 px-2 pt-1.5 safe-pb">
        {NAV_ITEMS.map((item) => {
          const active = tab === item.id;
          const badge =
            (item.id === 'poll' && unansweredPolls.length > 0) ||
            (item.id === 'halls' && hasUnreadHalls);
          return (
            <button
              key={item.id}
              type="button"
              data-tour={item.id === 'poll' ? 'poll-tab' : item.id === 'halls' ? 'halls-tab' : undefined}
              onClick={() => switchTab(item.id)}
              class="flex min-w-[54px] flex-col items-center gap-0.5 py-1 active:scale-90"
            >
              <NavIcon tab={item.id} active={active} badge={badge} />
              <span class={`text-[10px] font-extrabold ${active ? 'text-hot-pink' : 'text-bark-soft'}`}>
                {item.label}
              </span>
            </button>
          );
        })}
      </nav>

      {/* Direct Community Hall Modal (opened by tapping any hall building on the map) */}
      {directHallId && (
        <div class="absolute inset-0 z-40 flex flex-col bg-cream safe-pt">
          <CommunityHallsScreen
            user={user}
            isAdmin={isAdmin}
            initialHallId={directHallId}
            onCloseDirect={() => setDirectHallId(null)}
            onNotify={onNotify}
          />
        </div>
      )}

      {/* House Action Sheet (Add Friend / Chat / Doorstep Drop) */}
      {tappedHouse && (
        <HouseActionSheet
          resident={tappedHouse.resident}
          laneName={tappedHouse.laneName}
          myStreak={user.streak}
          isAdminResident={tappedHouse.resident.uid === adminProfile.uid}
          adminRealName={adminProfile.realName}
          isFriend={(user.friends ?? []).includes(tappedHouse.resident.uid)}
          requestSent={sentFriendUids.includes(tappedHouse.resident.uid)}
          hasIncomingRequest={(user.friendRequests ?? []).some(
            (r) => r.fromUid === tappedHouse.resident.uid
          )}
          onClose={() => setTappedHouse(null)}
          onChat={() => {
            const target = tappedHouse.resident;
            setTappedHouse(null);
            onOpenNeighbour(target);
          }}
          onWave={async () => {
            try {
              await sendWave(user, tappedHouse.resident.uid, tappedHouse.resident.displayName);
              onNotify(`Waved at ${tappedHouse.resident.displayName}! 👋`, 'success');
            } catch (err) {
              onNotify(err instanceof Error ? err.message : 'Could not send wave.', 'error');
              throw err;
            }
          }}
          onAddFriend={async () => {
            await onSendFriendRequest(tappedHouse.resident.uid, tappedHouse.resident.displayName);
          }}
          onCancelFriendRequest={async () => {
            await onCancelFriendRequest(tappedHouse.resident.uid);
          }}
          onAcceptFriend={async () => {
            await onAcceptFriendRequest(tappedHouse.resident.uid);
          }}
          onSendDrop={() => {
            const target = tappedHouse.resident;
            setTappedHouse(null);
            setGiftTarget({ uid: target.uid, displayName: target.displayName });
            setDropsInitialSub('drops');
            setTab('drops');
          }}
        />
      )}

      {/* Player Profile Modal */}
      {profileOpen && (
        <ProfileModal
          user={user}
          lanes={lanes}
          isAdmin={isAdmin}
          onClose={() => setProfileOpen(false)}
          onVisitHouse={handleVisitHouse}
          onChatFriend={(r) => {
            setProfileOpen(false);
            onOpenNeighbour(r);
          }}
          onAcceptRequest={onAcceptFriendRequest}
          onDeclineRequest={onDeclineFriendRequest}
          onUserUpdate={onUserUpdate}
          onOpenHandbook={() => setHandbookOpen(true)}
          onOpenTwin={() => setTwinOpen(true)}
          onNotify={onNotify}
        />
      )}

      {/* Full-Screen Village Overview Map */}
      {overviewOpen && (
        <VillageOverviewModal
          user={user}
          lanes={lanes}
          halls={loops.halls}
          adminProfile={adminProfile}
          onClose={() => setOverviewOpen(false)}
          onNavigate={panMapTo}
        />
      )}

      {confessionOpen && (
        <ConfessionHallModal
          user={user}
          isAdmin={isAdmin}
          onClose={() => setConfessionOpen(false)}
          onNotify={onNotify}
        />
      )}

      {museumOpen && (
        <MuseumModal
          user={user}
          lanes={lanes}
          isAdmin={isAdmin}
          onClose={() => setMuseumOpen(false)}
          onOpenArtistProfile={(resident, laneName) => {
            setMuseumOpen(false);
            setTappedHouse({ resident, laneName });
          }}
          onNotify={onNotify}
        />
      )}

      {adminPowerOpen && isAdmin && (
        <AdminPowerModal
          lanes={lanes}
          onClose={() => setAdminPowerOpen(false)}
          onOpenConfessionHall={() => setConfessionOpen(true)}
          onOpenMuseum={() => setMuseumOpen(true)}
          onNotify={onNotify}
        />
      )}

      {pondModal && (
        <BirdPondModal
          user={user}
          initialTab={pondModal}
          onClose={() => setPondModal(null)}
          onNotify={onNotify}
        />
      )}

      {academicOpen && (
        <AcademicGossipModal
          user={user}
          isAdmin={isAdmin}
          onClose={() => setAcademicOpen(false)}
          onNotify={onNotify}
        />
      )}

      {fightingRinkOpen && (
        <FightingRinkModal
          user={user}
          onClose={() => setFightingRinkOpen(false)}
          onUserUpdate={onUserUpdate}
          onNotify={onNotify}
        />
      )}

      {dosaIdlyOpen && (
        <DosaIdlyModal
          user={user}
          isAdmin={isAdmin}
          onClose={() => setDosaIdlyOpen(false)}
          onNotify={onNotify}
        />
      )}

      {twinOpen && (
        <TwinModal
          user={user}
          lanes={lanes}
          isAdmin={isAdmin}
          onClose={() => setTwinOpen(false)}
          onOpenTwinProfile={(resident, laneName) => {
            setTwinOpen(false);
            setTappedHouse({ resident, laneName });
          }}
          onNotify={onNotify}
        />
      )}

      {totalLeaderboardOpen && (
        <TotalLeaderboardModal
          myUid={user.uid}
          onClose={() => setTotalLeaderboardOpen(false)}
        />
      )}

      {/* Games Corner Arcade Hub */}
      {gamesOpen && (
        <GamesCornerScreen
          user={user}
          onClose={() => setGamesOpen(false)}
          onUserUpdate={onUserUpdate}
          onNotify={onNotify}
        />
      )}

      {/* Village Handbook / Instructions Manual */}
      {handbookOpen && (
        <VillageHandbookModal
          onClose={() => setHandbookOpen(false)}
          onReplayTour={() => setTourOpen(true)}
        />
      )}

      {/* First-Time Login Interactive Arrow Tour */}
      {tourOpen && !handbookOpen && !overviewOpen && !profileOpen && !gamesOpen && (
        <GuidedTourOverlay steps={tourSteps} onFinish={finishTour} />
      )}

      {/* Settings & Alerts Sheet */}
      <BottomSheet open={settingsOpen} onClose={() => setSettingsOpen(false)} title="Village Settings & Alerts">
        <div class="space-y-3 pb-2">
          {/* Live In-App Notifications Inbox */}
          <div class="rounded-2xl border border-[#DFD2BA] bg-white p-3.5">
            <div class="flex items-center justify-between">
              <p class="text-[13px] font-extrabold text-bark">
                📬 Alerts ({unreadNotifs} unread)
              </p>
            </div>
            {inAppNotifs.length === 0 ? (
              <p class="mt-1.5 text-[11.5px] text-bark-soft">No alerts yet.</p>
            ) : (
              <div class="mt-2 max-h-48 space-y-1.5 overflow-y-auto">
                {inAppNotifs.map((n) => (
                  <div
                    key={n.id}
                    class={`flex items-start gap-2 rounded-xl border p-2 ${
                      n.read ? 'border-[#EFE5D2] bg-[#FFFDF9]' : 'border-[#E7C269] bg-[#FFF8E4]'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => {
                        void markNotificationRead(user.uid, n.id);
                        routeNotification(n.type, n.targetId);
                      }}
                      class="min-w-0 flex-1 text-left"
                    >
                      <p class="truncate text-[11.5px] font-extrabold text-bark">{n.title}</p>
                      <p class="line-clamp-2 text-[10.5px] text-bark-soft">{n.body}</p>
                    </button>
                    <button
                      type="button"
                      onClick={() => void deleteNotification(user.uid, n.id)}
                      class="shrink-0 px-1 text-[11px] font-black text-bark-soft"
                      aria-label="Delete alert"
                    >
                      ×
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div class="rounded-2xl border border-[#DFD2BA] bg-white p-3.5">
            <p class="text-[13px] font-extrabold text-bark">🔔 Push Notifications (FCM)</p>
            <p class="mt-0.5 text-[11px] text-bark-soft">
              Gifts, notes, direct chats, friend requests, and village polls.
            </p>
            <button
              type="button"
              onClick={handleTogglePush}
              disabled={enablingPush}
              class={`mt-2.5 w-full rounded-xl py-2 text-[12px] font-extrabold text-white ${
                user.notificationsEnabled ? 'bg-[#5E8C4D]' : 'bg-[#4B2E1E]'
              }`}
            >
              {enablingPush
                ? 'Updating…'
                : user.notificationsEnabled
                ? '✓ Notifications Enabled (Tap to Disable)'
                : 'Enable Push Notifications'}
            </button>
          </div>

          <div class="flex items-center justify-between rounded-2xl border border-[#DFD2BA] bg-white p-3.5">
            <div>
              <p class="text-[13px] font-extrabold text-bark">🔊 Sound &amp; Haptics</p>
              <p class="text-[11px] text-bark-soft">Web Audio SFX and tactile feedback</p>
            </div>
            <button
              type="button"
              onClick={() => {
                const next = !muted;
                setMuted(next);
                sound.setMuted(next);
                setHapticsEnabled(!next);
                if (!next) {
                  sound.unlock();
                  sound.tap();
                  hapticTap();
                }
              }}
              class={`rounded-full border-2 px-4 py-1.5 text-[12px] font-black transition-colors ${
                muted
                  ? 'border-[#C9BBAE] bg-[#EFE5D2] text-bark-soft'
                  : 'border-[#2d2424] bg-[#FFE8A3] text-bark'
              }`}
            >
              {muted ? '🔇 Muted' : '🔊 On'}
            </button>
          </div>

          {isAdmin && (
            <button
              type="button"
              onClick={() => {
                setSettingsOpen(false);
                setAdminPowerOpen(true);
              }}
              class="w-full rounded-2xl border-2 border-[#2d2424] bg-[#FFE8A3] py-2.5 text-[12.5px] font-black text-bark active:scale-[0.99]"
            >
              👑 Open Admin Controls
            </button>
          )}

          <button
            type="button"
            onClick={() => {
              setSettingsOpen(false);
              onSignOut();
            }}
            class="w-full rounded-2xl border border-[#E6B8B0] bg-[#FFF1EC] py-2.5 text-[12.5px] font-extrabold text-[#A53127] active:scale-[0.99]"
          >
            Sign Out
          </button>
        </div>
      </BottomSheet>
    </div>
  );
}
