import { useEffect, useState } from 'preact/hooks';
import { IsometricVillage, type CameraTarget } from '../components/IsometricVillage';
import { ColonyChatScreen } from './ColonyChatScreen';
import { DailyPollScreen } from './DailyPollScreen';
import { DoorstepDropsScreen } from './DoorstepDropsScreen';
import { CommunityHallsScreen } from './CommunityHallsScreen';
import { ProfileModal } from '../components/ProfileModal';
import { VillageOverviewModal } from '../components/VillageOverviewModal';
import { HouseActionSheet } from '../components/HouseActionSheet';
import { BottomSheet } from '../components/Ui';
import { AdminBadge } from '../components/AdminBits';
import { FruitAvatar } from '../svg/FruitAvatar';
import { AdminAvatar } from '../svg/AdminAvatar';
import { NavIcon } from '../svg/BottomNavIcons';
import { IconBell, IconCoin, IconFlame } from '../svg/VillageIcons';
import { CHAT_UNLOCK_STREAK } from '../data/admin';
import { findResidentPos } from '../data/worldLayout';
import { isFirebaseConfigured } from '../services/firebase';
import { requestAndRegisterPush } from '../services/notifications';
import { getLoopsState, subscribeLoops } from '../services/villageLoops';
import { sound } from '../audio/soundEngine';
import { hapticTap, hapticWarning } from '../utils/haptics';
import type {
  AdminPublicProfile,
  DropItemId,
  HallDef,
  LaneDoc,
  NavTab,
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
  sentFriendUids: string[];
  onOpenPostbox: () => void;
  onOpenNeighbour: (r: VillagerPreview) => void;
  onSendFriendRequest: (targetUid: string, targetLabel: string) => Promise<void>;
  onAcceptFriendRequest: (fromUid: string) => Promise<void>;
  onDeclineFriendRequest: (fromUid: string) => Promise<void>;
  onUserUpdate: (u: UserProfile) => void;
  onEarnCoins: (amount: number) => void;
  onImposterResult: (isImposter: boolean) => void;
  onPradhanElected: (uid: string) => void;
  onLawnDropSent: (toUid: string, item: DropItemId) => void;
  onStartVibeShift: () => void;
  onNotify: (msg: string, tone?: 'info' | 'success' | 'error') => void;
  onResetDemo: () => void;
  onDemoBumpStreak: (days: number) => void;
  onDemoToggleAdmin: () => void;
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
  sentFriendUids,
  onOpenPostbox,
  onOpenNeighbour,
  onSendFriendRequest,
  onAcceptFriendRequest,
  onDeclineFriendRequest,
  onUserUpdate,
  onEarnCoins,
  onImposterResult,
  onPradhanElected,
  onLawnDropSent,
  onStartVibeShift,
  onNotify,
  onResetDemo,
  onDemoBumpStreak,
  onDemoToggleAdmin,
}: VillageShellProps) {
  const [tab, setTab] = useState<NavTab>('map');
  const [dropsInitialSub, setDropsInitialSub] = useState<'drops' | 'turf'>('drops');
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [overviewOpen, setOverviewOpen] = useState(false);
  const [directHallId, setDirectHallId] = useState<string | null>(null);
  const [tappedHouse, setTappedHouse] = useState<{ resident: VillagerPreview; laneName: string } | null>(null);
  const [cameraTarget, setCameraTarget] = useState<CameraTarget | null>(null);
  const [enablingPush, setEnablingPush] = useState(false);
  const [, setTick] = useState(0);

  useEffect(() => subscribeLoops(() => setTick((t) => t + 1)), []);

  const loops = getLoopsState();
  const pendingReqs = user.friendRequests?.length ?? 0;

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

  const handleTapHallOnMap = (hall: HallDef) => {
    if (!hall.enabled && !isAdmin) {
      sound.locked();
      hapticWarning();
      onNotify(`${hall.name} is locked! DA ADMIN opens it during exams.`, 'info');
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

  const handleEnablePush = async () => {
    sound.pop();
    hapticTap();
    setEnablingPush(true);
    try {
      const res = await requestAndRegisterPush(user);
      onUserUpdate(res.user);
      if (res.status === 'granted') onNotify('Push notifications enabled & FCM token saved!', 'success');
      else if (res.status === 'demo') onNotify('Notifications enabled (FCM registers on Android/iOS build).', 'info');
      else onNotify('Notification permission denied in system settings.', 'error');
    } finally {
      setEnablingPush(false);
    }
  };

  return (
    <div class="flex h-full w-full flex-col bg-cream text-bark safe-pt">
      {/* Compact Top HUD with clickable Profile Bar + Prominent Map Button */}
      <div class="z-20 border-b border-[#E6DBC6] bg-white/95 px-2.5 py-2 shadow-sm">
        <div class="flex items-center justify-between gap-1.5">
          {/* Clickable Profile Bar */}
          <button
            type="button"
            onClick={() => {
              sound.unlock();
              sound.pop();
              hapticTap();
              setProfileOpen(true);
            }}
            class="relative flex min-w-0 flex-1 items-center gap-2 rounded-xl pr-1 text-left active:scale-[0.98]"
          >
            {user.avatar &&
              (isAdmin ? (
                <AdminAvatar fruitId={user.avatar.fruitId} paletteId={user.avatar.paletteId} size={32} />
              ) : (
                <div class="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-full border-2 border-[#E7C269] bg-[#FDF2D6]">
                  <FruitAvatar fruitId={user.avatar.fruitId} paletteId={user.avatar.paletteId} size={30} />
                  {pendingReqs > 0 && (
                    <span class="absolute -right-0.5 -top-0.5 h-3 w-3 rounded-full border-2 border-white bg-hot-pink" />
                  )}
                </div>
              ))}
            <div class="min-w-0">
              <p class="truncate text-[12px] font-extrabold leading-tight text-bark">
                {isAdmin ? user.displayName : user.avatar?.label ?? "Amrita's Village"}
              </p>
              {isAdmin ? (
                <AdminBadge small />
              ) : (
                <p class="truncate text-[10px] font-semibold text-bark-soft">📍 {activeLane.name}</p>
              )}
            </div>
          </button>

          {/* Right HUD Controls: Prominent Map button + Streak + Coins + Admin Crown + Bell */}
          <div class="flex shrink-0 items-center gap-1">
            <button
              type="button"
              onClick={() => {
                sound.unlock();
                sound.pop();
                hapticTap();
                setOverviewOpen(true);
              }}
              class="flex items-center gap-1 rounded-full border border-[#5B8E44] bg-[#4E8238] px-2.5 py-1 text-[10.5px] font-black text-white shadow-sm active:scale-95"
            >
              🗺 Map
            </button>

            <div class="flex items-center gap-0.5 rounded-full bg-[#FFF2E4] px-1.5 py-1 text-[10px] font-extrabold text-[#C24C0D]">
              <IconFlame size={12} /> {user.streak}
            </div>
            <div class="flex items-center gap-0.5 rounded-full bg-[#FFF8DC] px-1.5 py-1 text-[10px] font-extrabold text-[#9A6708]">
              <IconCoin size={12} /> {user.vibeCoins}
            </div>

            {isAdmin && (
              <button
                type="button"
                onClick={onOpenPostbox}
                class="relative flex h-8 w-8 items-center justify-center rounded-full border-2 border-[#E7C269] bg-[#3A1F0D] active:scale-90"
                aria-label="Admin Inbox"
              >
                <svg width="17" height="17" viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M3 18 L2 6 L8 11 L12 3 L16 11 L22 6 L21 18 Z" fill="#FFD23F" stroke="#8C5905" stroke-width="1.6" stroke-linejoin="round" />
                </svg>
                {unreadCount > 0 && (
                  <span class="absolute -right-1 -top-1 min-w-[15px] rounded-full border-2 border-white bg-hot-pink px-0.5 text-center text-[8px] font-black leading-[12px] text-white">
                    {unreadCount > 99 ? '99+' : unreadCount}
                  </span>
                )}
              </button>
            )}

            <button
              type="button"
              onClick={() => {
                sound.tap();
                setSettingsOpen(true);
              }}
              class="flex h-8 w-8 items-center justify-center rounded-full border border-[#E6D6BC] bg-[#FFFDF8] active:scale-90"
              aria-label="Settings & Alerts"
            >
              <IconBell size={15} />
            </button>
          </div>
        </div>
      </div>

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
          />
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
            onImposterResult={onImposterResult}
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
            onEarnCoins={onEarnCoins}
            onLawnDropSent={onLawnDropSent}
            onNotify={onNotify}
          />
        )}

        {tab === 'halls' && (
          <CommunityHallsScreen user={user} isAdmin={isAdmin} onNotify={onNotify} />
        )}
      </div>

      {/* 5-Tab Bottom Navigation Bar */}
      <nav class="z-20 flex items-center justify-around border-t border-[#E6DBC6] bg-white/95 px-2 pt-1.5 safe-pb">
        {NAV_ITEMS.map((item) => {
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => switchTab(item.id)}
              class="flex min-w-[54px] flex-col items-center gap-0.5 py-1 active:scale-90"
            >
              <NavIcon tab={item.id} active={active} />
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
          onAddFriend={async () => {
            await onSendFriendRequest(tappedHouse.resident.uid, tappedHouse.resident.displayName);
          }}
          onAcceptFriend={async () => {
            await onAcceptFriendRequest(tappedHouse.resident.uid);
          }}
          onSendDrop={() => {
            setTappedHouse(null);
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

      {/* Settings, Push Notifications & Demo Controls Sheet */}
      <BottomSheet open={settingsOpen} onClose={() => setSettingsOpen(false)} title="Village Settings & Alerts">
        <div class="space-y-3 pb-2">
          <div class="rounded-2xl border border-[#DFD2BA] bg-white p-3.5">
            <p class="text-[13px] font-extrabold text-bark">🔔 Push Notifications (FCM)</p>
            <p class="mt-0.5 text-[11px] text-bark-soft">
              Doorstep Drops, 9 PM Daily Poll, Colony Meetings, DA ADMIN replies & noticeboard updates, 10-day Chat Unlock.
            </p>
            <button
              type="button"
              onClick={handleEnablePush}
              disabled={enablingPush || user.notificationsEnabled}
              class="mt-2.5 w-full rounded-xl bg-[#4B2E1E] py-2 text-[12px] font-extrabold text-white disabled:bg-[#5E8C4D]"
            >
              {user.notificationsEnabled
                ? '✓ Notifications Enabled'
                : enablingPush
                ? 'Requesting…'
                : 'Enable Push Notifications'}
            </button>
          </div>

          {!isFirebaseConfigured && (
            <div class="rounded-2xl border border-dashed border-[#C7B494] bg-[#F7F1E3] p-3">
              <p class="text-center text-[11.5px] font-extrabold text-bark">🧪 Demo Mode Controls</p>
              <div class="mt-2 grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => onDemoBumpStreak(1)}
                  class="rounded-xl bg-white py-2 text-[11.5px] font-extrabold text-bark shadow-card"
                >
                  +1 Day Streak
                </button>
                <button
                  type="button"
                  onClick={() => onDemoBumpStreak(Math.max(1, CHAT_UNLOCK_STREAK - user.streak))}
                  class="rounded-xl bg-white py-2 text-[11.5px] font-extrabold text-bark shadow-card"
                >
                  Jump to Day 10
                </button>
                <button
                  type="button"
                  onClick={() => onDemoBumpStreak(1 - user.streak)}
                  class="rounded-xl bg-white py-2 text-[11.5px] font-extrabold text-bark shadow-card"
                >
                  Reset Streak
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onDemoToggleAdmin();
                    setSettingsOpen(false);
                  }}
                  class="rounded-xl bg-[#3A1F0D] py-2 text-[11.5px] font-extrabold text-[#FFD76A] shadow-card"
                >
                  {isAdmin ? 'View as Player' : 'View as DA ADMIN'}
                </button>
              </div>
              <button
                type="button"
                onClick={() => {
                  setSettingsOpen(false);
                  onResetDemo();
                }}
                class="mt-2 w-full text-[11px] font-bold text-[#A53127] underline"
              >
                Reset onboarding
              </button>
            </div>
          )}
        </div>
      </BottomSheet>
    </div>
  );
}
