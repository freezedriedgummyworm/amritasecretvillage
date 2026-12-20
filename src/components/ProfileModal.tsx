import { useState } from 'preact/hooks';
import { FruitAvatar } from '../svg/FruitAvatar';
import { AdminAvatar } from '../svg/AdminAvatar';
import { DropItemSvg } from '../svg/DropItemSvg';
import { AdminBadge } from './AdminBits';
import { IconBell, IconCoin, IconFlame, IconLock } from '../svg/VillageIcons';
import { CHAT_UNLOCK_STREAK, hasChatUnlocked, timeAgo } from '../data/admin';
import { buildSharedTags } from '../data/questions';
import { getLoopsState } from '../services/villageLoops';
import { requestAndRegisterPush } from '../services/notifications';
import { sound } from '../audio/soundEngine';
import { hapticSuccess, hapticTap } from '../utils/haptics';
import type { LaneDoc, UserProfile, VillagerPreview } from '../types';

interface ProfileModalProps {
  user: UserProfile;
  lanes: LaneDoc[];
  isAdmin: boolean;
  onClose: () => void;
  onVisitHouse: (laneId: string, residentUid: string) => void;
  onChatFriend: (resident: VillagerPreview) => void;
  onAcceptRequest: (fromUid: string) => Promise<void>;
  onDeclineRequest: (fromUid: string) => Promise<void>;
  onUserUpdate: (u: UserProfile) => void;
  onNotify: (msg: string, tone?: 'info' | 'success' | 'error') => void;
}

export function ProfileModal({
  user,
  lanes,
  isAdmin,
  onClose,
  onVisitHouse,
  onChatFriend,
  onAcceptRequest,
  onDeclineRequest,
  onUserUpdate,
  onNotify,
}: ProfileModalProps) {
  const [enablingPush, setEnablingPush] = useState(false);

  const streakShown = Math.min(user.streak, CHAT_UNLOCK_STREAK);
  const unlocked = hasChatUnlocked(user.streak) || isAdmin;
  const vibeTags = user.mcqAnswers ? buildSharedTags(user.mcqAnswers) : ['Campus Explorer', 'Village Newbie', 'Night Owl'];

  // Resolve friend objects across all lanes
  const friendIds = new Set(user.friends ?? []);
  const friendEntries: Array<{ resident: VillagerPreview; laneId: string; laneName: string; online: boolean }> = [];
  lanes.forEach((l) => {
    l.residents.forEach((r, idx) => {
      if (friendIds.has(r.uid)) {
        friendEntries.push({
          resident: r,
          laneId: l.id,
          laneName: l.name,
          online: !r.isSleeping && idx % 2 === 0,
        });
      }
    });
  });

  const requests = user.friendRequests ?? [];
  const drops = getLoopsState().drops.filter(
    (d) => d.toUid === 'me' || d.toUid === user.uid || d.fromUid === user.uid
  ).slice(0, 5);

  const handleTogglePush = async () => {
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
    <div class="absolute inset-0 z-40 flex flex-col bg-cream safe-pt">
      {/* Header */}
      <div class="flex items-center justify-between border-b border-[#E6DBC6] bg-white px-4 py-3">
        <h2 class="text-[16px] font-extrabold text-bark">Villager Profile</h2>
        <button
          type="button"
          onClick={() => {
            sound.tap();
            onClose();
          }}
          class="rounded-full border border-[#E2D4BC] bg-[#FAF3E4] px-3 py-1 text-[12px] font-extrabold text-bark active:scale-95"
        >
          Close ✕
        </button>
      </div>

      <div class="scroll-y flex-1 space-y-3.5 px-4 pb-8 pt-3">
        {/* Identity & Stats Card */}
        <div class="parchment-note rounded-2xl p-4">
          <div class="flex items-center gap-3.5">
            {user.avatar &&
              (isAdmin ? (
                <AdminAvatar fruitId={user.avatar.fruitId} paletteId={user.avatar.paletteId} size={64} />
              ) : (
                <div class="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl border-2 border-[#E2BE68] bg-white shadow-sm">
                  <FruitAvatar fruitId={user.avatar.fruitId} paletteId={user.avatar.paletteId} size={56} />
                </div>
              ))}
            <div class="min-w-0 flex-1">
              <div class="flex flex-wrap items-center gap-1.5">
                <h3 class="truncate text-[17px] font-extrabold text-bark">{user.displayName}</h3>
                {isAdmin && <AdminBadge small />}
              </div>
              <p class="text-[12px] font-bold text-[#A56F26]">{user.avatar?.label ?? 'Fruit Villager'}</p>
              <p class="mt-0.5 text-[11.5px] font-semibold text-bark-soft">
                📍 {user.laneName ?? 'Village Square'} • House #{(user.houseIndex ?? 0) + 1}
              </p>
            </div>
          </div>

          {/* Top 3 Vibe Tags */}
          <div class="mt-3 flex flex-wrap gap-1.5">
            {vibeTags.map((tag) => (
              <span
                key={tag}
                class="rounded-full border border-[#D8C5A0] bg-white/90 px-2.5 py-0.5 text-[10.5px] font-extrabold text-bark"
              >
                ✨ {tag}
              </span>
            ))}
          </div>

          {/* Streak + Coins + 10-Day Chat Bar */}
          <div class="mt-3 grid grid-cols-2 gap-2">
            <div class="flex items-center gap-2 rounded-xl bg-white/90 px-3 py-2 shadow-sm">
              <IconFlame size={18} />
              <div>
                <p class="text-[10px] font-bold text-bark-soft">Streak</p>
                <p class="text-[14px] font-black text-[#C24C0D]">Day {user.streak}</p>
              </div>
            </div>
            <div class="flex items-center gap-2 rounded-xl bg-white/90 px-3 py-2 shadow-sm">
              <IconCoin size={18} />
              <div>
                <p class="text-[10px] font-bold text-bark-soft">Vibe Coins</p>
                <p class="text-[14px] font-black text-[#9A6708]">{user.vibeCoins}</p>
              </div>
            </div>
          </div>

          <div class="mt-3">
            <div class="flex items-center justify-between text-[11px] font-extrabold text-bark">
              <span>{unlocked ? '🔓 1-on-1 Direct Chat Unlocked' : '🔒 10-Day Direct Chat Unlock'}</span>
              <span>{streakShown}/{CHAT_UNLOCK_STREAK}</span>
            </div>
            <div class="mt-1 h-2.5 overflow-hidden rounded-full bg-white/80">
              <div
                class="h-full rounded-full bg-gradient-to-r from-[#FFB347] to-[#FF6A3D]"
                style={{ width: `${(streakShown / CHAT_UNLOCK_STREAK) * 100}%` }}
              />
            </div>
          </div>
        </div>

        {/* Friend Requests */}
        {requests.length > 0 && (
          <div class="rounded-2xl border border-[#F19BC2] bg-[#FFF4F9] p-3.5 shadow-card">
            <p class="text-[12.5px] font-extrabold text-[#A0215E]">
              💌 Friend Requests ({requests.length})
            </p>
            <div class="mt-2 space-y-2">
              {requests.map((req) => (
                <div
                  key={req.fromUid}
                  class="flex items-center gap-2.5 rounded-xl border border-[#F2CBE0] bg-white p-2.5"
                >
                  <FruitAvatar fruitId={req.fromFruitId} paletteId={req.fromPaletteId} size={36} />
                  <div class="min-w-0 flex-1">
                    <p class="truncate text-[12.5px] font-extrabold text-bark">{req.fromLabel}</p>
                    <p class="truncate text-[10.5px] text-bark-soft">📍 {req.fromLaneName}</p>
                  </div>
                  <div class="flex gap-1.5">
                    <button
                      type="button"
                      onClick={async () => {
                        sound.claimFanfare();
                        hapticSuccess();
                        await onAcceptRequest(req.fromUid);
                      }}
                      class="rounded-lg bg-[#4E9644] px-2.5 py-1.5 text-[11px] font-extrabold text-white active:scale-95"
                    >
                      Accept
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        sound.tap();
                        await onDeclineRequest(req.fromUid);
                      }}
                      class="rounded-lg bg-[#EFE7DB] px-2 py-1.5 text-[11px] font-extrabold text-bark-soft"
                    >
                      ✕
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Friends Section */}
        <div class="rounded-2xl border border-[#E6DBC6] bg-white p-3.5 shadow-card">
          <div class="flex items-center justify-between">
            <p class="text-[13px] font-extrabold text-bark">🤝 Friends ({friendEntries.length})</p>
            <span class="text-[10.5px] font-semibold text-bark-soft">Tap any house to add more</span>
          </div>

          {friendEntries.length === 0 ? (
            <p class="mt-2 text-[12px] text-bark-soft">
              No friends added yet — explore the village map and tap any neighbour&apos;s house!
            </p>
          ) : (
            <div class="mt-2.5 space-y-2">
              {friendEntries.map(({ resident, laneId, laneName, online }) => (
                <div
                  key={resident.uid}
                  class="flex items-center gap-2.5 rounded-xl border border-[#EFE5D2] bg-[#FFFDF8] p-2.5"
                >
                  <div class="relative shrink-0">
                    <FruitAvatar fruitId={resident.fruitId} paletteId={resident.paletteId} size={40} />
                    <span
                      class={`absolute bottom-0 right-0 h-2.5 w-2.5 rounded-full border-2 border-white ${
                        online ? 'bg-[#42C758]' : 'bg-[#B8B0A4]'
                      }`}
                    />
                  </div>
                  <div class="min-w-0 flex-1">
                    <p class="truncate text-[12.5px] font-extrabold text-bark">{resident.displayName}</p>
                    <p class="truncate text-[10.5px] text-bark-soft">📍 {laneName}</p>
                  </div>
                  <div class="flex shrink-0 gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        sound.pop();
                        hapticTap();
                        onVisitHouse(laneId, resident.uid);
                      }}
                      class="rounded-lg border border-[#DEC9A2] bg-[#FDF4DC] px-2.5 py-1.5 text-[10.5px] font-extrabold text-bark active:scale-95"
                    >
                      🏡 Visit
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        sound.tap();
                        hapticTap();
                        onChatFriend(resident);
                      }}
                      class={`flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-[10.5px] font-extrabold active:scale-95 ${
                        unlocked ? 'bg-hot-pink text-white' : 'bg-[#EFE7DB] text-bark-soft'
                      }`}
                    >
                      {!unlocked && <IconLock size={10} color="#6E5A4E" />}
                      Chat
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Recent Activity (Doorstep Drops + Push Toggle) */}
        <div class="rounded-2xl border border-[#E6DBC6] bg-white p-3.5 shadow-card">
          <p class="text-[13px] font-extrabold text-bark">🎁 Recent Doorstep Activity</p>
          {drops.length === 0 ? (
            <p class="mt-2 text-[11.5px] text-bark-soft">No doorstep drops yet.</p>
          ) : (
            <div class="mt-2 space-y-2">
              {drops.map((d) => {
                const isSent = d.fromUid === user.uid;
                return (
                  <div key={d.id} class="flex items-center gap-2.5 rounded-xl bg-[#FAF5EB] p-2">
                    <DropItemSvg item={d.item} size={26} />
                    <div class="min-w-0 flex-1">
                      <p class="truncate text-[11.5px] font-extrabold text-bark">
                        {isSent ? `Sent to ${d.toLabel}` : `Received from ${d.fromLabel}`}
                      </p>
                      <p class="truncate text-[10.5px] text-bark-soft">“{d.note}”</p>
                    </div>
                    <span class="shrink-0 text-[9.5px] text-bark-soft">{timeAgo(d.createdAt)}</span>
                  </div>
                );
              })}
            </div>
          )}

          <div class="mt-3 flex items-center justify-between border-t border-[#EFE5D2] pt-3">
            <div class="flex items-center gap-2">
              <IconBell size={18} />
              <span class="text-[12px] font-extrabold text-bark">Push Notifications</span>
            </div>
            <button
              type="button"
              onClick={handleTogglePush}
              disabled={enablingPush || user.notificationsEnabled}
              class="rounded-full bg-[#4B2E1E] px-3 py-1 text-[11px] font-extrabold text-white disabled:bg-[#5E8C4D]"
            >
              {user.notificationsEnabled ? 'Enabled ✓' : enablingPush ? '…' : 'Enable'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
