import { useEffect, useState } from 'preact/hooks';
import { BottomSheet } from './Ui';
import { FruitAvatar } from '../svg/FruitAvatar';
import { AdminAvatar, MiniCrown } from '../svg/AdminAvatar';
import { AdminBadge } from './AdminBits';
import { IconLock } from '../svg/VillageIcons';
import { hasChatUnlocked } from '../data/admin';
import { fetchTotalGameScore } from '../services/games';
import { sound } from '../audio/soundEngine';
import { hapticTap } from '../utils/haptics';
import type { VillagerPreview } from '../types';

interface HouseActionSheetProps {
  resident: VillagerPreview;
  laneName: string;
  myStreak: number;
  isAdminResident: boolean;
  adminRealName?: string;
  isFriend: boolean;
  requestSent: boolean;
  hasIncomingRequest: boolean;
  onClose: () => void;
  onChat: () => void;
  onWave: () => Promise<void>;
  onAddFriend: () => Promise<void>;
  onCancelFriendRequest?: () => Promise<void>;
  onAcceptFriend: () => Promise<void>;
  onSendDrop: () => void;
}

export function HouseActionSheet({
  resident,
  laneName,
  myStreak,
  isAdminResident,
  adminRealName,
  isFriend,
  requestSent,
  hasIncomingRequest,
  onClose,
  onChat,
  onWave,
  onAddFriend,
  onCancelFriendRequest,
  onAcceptFriend,
  onSendDrop,
}: HouseActionSheetProps) {
  const unlocked = hasChatUnlocked(myStreak) || isAdminResident;
  const [gameTotal, setGameTotal] = useState<number | null>(null);
  const [profileExpanded, setProfileExpanded] = useState(false);
  const [waved, setWaved] = useState(false);

  useEffect(() => {
    setGameTotal(null);
    setProfileExpanded(false);
    setWaved(false);
    fetchTotalGameScore(resident.uid)
      .then((res) => setGameTotal(res.total))
      .catch(() => setGameTotal(0));
  }, [resident.uid]);

  return (
    <BottomSheet open onClose={onClose}>
      <div class="flex flex-col items-center pb-2 text-center">
        {isAdminResident ? (
          <AdminAvatar fruitId={resident.fruitId} paletteId={resident.paletteId} size={64} />
        ) : (
          <FruitAvatar fruitId={resident.fruitId} paletteId={resident.paletteId} size={64} />
        )}

        <div class="mt-2 flex items-center gap-1.5">
          <h3 class="text-[16px] font-extrabold text-bark">
            {isAdminResident ? adminRealName ?? 'admin' : resident.displayName}
          </h3>
          {isAdminResident && <AdminBadge small />}
          {resident.isPradhan && <MiniCrown size={14} />}
        </div>

        <p class="text-[11.5px] font-semibold text-bark-soft">
          📍 {laneName} • House #{resident.houseIndex + 1}
          {resident.isImposter && ' • 😈 IMPOSTER'}
          {resident.isSleeping && ' • 💤 Sleeping / Studying'}
        </p>

        <div class="mt-2 flex flex-wrap justify-center gap-1.5">
          {resident.sharedTags.slice(0, 6).map((tag) => (
            <span key={tag} class="rounded-full bg-[#F1F5E8] px-2.5 py-0.5 text-[10.5px] font-bold text-[#496935]">
              {tag}
            </span>
          ))}
        </div>

        {resident.bio && (
          <p class="mt-2 max-w-[300px] rounded-xl border border-[#E6DBC6] bg-[#FFFDF8] px-3 py-1.5 text-[11.5px] font-medium text-bark">
            "{resident.bio}"
          </p>
        )}

        <div class="mt-2.5 inline-flex items-center gap-1.5 rounded-full border border-[#D9C7A3] bg-[#FFF8E4] px-3 py-1 text-[11px] font-black text-bark">
          🎮 Total Game Score:{' '}
          <span class="text-[#8A5BD6]">
            {gameTotal === null ? '…' : gameTotal.toLocaleString()}
          </span>
        </div>

        {profileExpanded && (
          <div class="mt-2.5 w-full rounded-xl border border-[#E6D6BC] bg-[#FFFDF8] p-2.5 text-left text-[11.5px]">
            <p class="font-extrabold text-bark">Villager Card</p>
            <p class="mt-0.5 text-bark-soft">
              Colony: <span class="font-bold text-bark">{laneName}</span> • Plot #{resident.houseIndex + 1}
            </p>
            <p class="text-bark-soft">
              Vibe Tags: <span class="font-bold text-bark">{resident.sharedTags.join(' • ') || 'Explorer'}</span>
            </p>
            <p class="text-bark-soft">
              Lawn Items: <span class="font-bold text-bark">{(resident.lawnItems ?? []).length}</span>
            </p>
          </div>
        )}

        <div class="mt-4 grid w-full grid-cols-2 gap-2">
          <button
            type="button"
            disabled={waved}
            onClick={async () => {
              sound.pop();
              hapticTap();
              setWaved(true);
              await onWave().catch(() => setWaved(false));
            }}
            class="rounded-xl border border-[#E6D6BC] bg-[#FFF8E4] py-2.5 text-[12.5px] font-extrabold text-bark active:scale-95 disabled:opacity-60"
          >
            {waved ? '👋 Waved!' : '👋 Wave'}
          </button>

          <button
            type="button"
            onClick={() => {
              sound.pop();
              hapticTap();
              onSendDrop();
            }}
            class="rounded-xl bg-[#FFE7C7] py-2.5 text-[12.5px] font-extrabold text-[#9A4E10] active:scale-95"
          >
            🎁 Send Gift
          </button>

          {!isAdminResident && (
            hasIncomingRequest ? (
              <button
                type="button"
                onClick={() => {
                  sound.claimFanfare();
                  void onAcceptFriend();
                }}
                class="rounded-xl bg-[#4E9644] py-2.5 text-[12.5px] font-extrabold text-white active:scale-95"
              >
                ✓ Accept Friend
              </button>
            ) : requestSent && onCancelFriendRequest ? (
              <button
                type="button"
                onClick={() => {
                  sound.tap();
                  hapticTap();
                  void onCancelFriendRequest();
                }}
                class="rounded-xl border border-[#D4B98C] bg-[#EFE7DB] py-2.5 text-[12px] font-extrabold text-bark active:scale-95"
              >
                Requested (Cancel)
              </button>
            ) : (
              <button
                type="button"
                disabled={isFriend || requestSent}
                onClick={() => {
                  sound.pop();
                  hapticTap();
                  void onAddFriend();
                }}
                class={`rounded-xl py-2.5 text-[12.5px] font-extrabold active:scale-95 ${
                  isFriend
                    ? 'bg-[#EEF5E6] text-[#496935]'
                    : requestSent
                    ? 'bg-[#EFE7DB] text-bark-soft'
                    : 'bg-[#4B2E1E] text-white'
                }`}
              >
                {isFriend ? '🤝 Friends ✓' : requestSent ? 'Requested ✓' : '+ Add Friend'}
              </button>
            )
          )}

          <button
            type="button"
            onClick={() => {
              sound.tap();
              hapticTap();
              setProfileExpanded((p) => !p);
            }}
            class="rounded-xl border border-[#D4B98C] bg-white py-2.5 text-[12.5px] font-extrabold text-bark active:scale-95"
          >
            {profileExpanded ? '▲ Hide Profile' : '👤 Visit Profile'}
          </button>

          <button
            type="button"
            onClick={() => {
              sound.tap();
              hapticTap();
              onChat();
            }}
            class={`col-span-2 flex items-center justify-center gap-1.5 rounded-xl py-2.5 text-[12.5px] font-extrabold active:scale-95 ${
              isAdminResident ? 'bg-hot-pink text-white' : unlocked ? 'bg-hot-pink text-white' : 'bg-[#F5EFE6] text-bark'
            }`}
          >
            {!unlocked && <IconLock size={13} color="#6E5A4E" />}
            {isAdminResident ? '💬 Chat with admin' : unlocked ? '💬 Direct Chat' : '🔒 Chat (5d)'}
          </button>
        </div>
      </div>
    </BottomSheet>
  );
}
