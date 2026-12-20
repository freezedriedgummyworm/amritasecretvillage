import { BottomSheet } from './Ui';
import { FruitAvatar } from '../svg/FruitAvatar';
import { AdminAvatar, MiniCrown } from '../svg/AdminAvatar';
import { AdminBadge } from './AdminBits';
import { IconLock } from '../svg/VillageIcons';
import { hasChatUnlocked } from '../data/admin';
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
  onAddFriend: () => void;
  onAcceptFriend: () => void;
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
  onAddFriend,
  onAcceptFriend,
  onSendDrop,
}: HouseActionSheetProps) {
  const unlocked = hasChatUnlocked(myStreak) || isAdminResident;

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
            {isAdminResident ? adminRealName ?? 'Village Admin' : resident.displayName}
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
          {resident.sharedTags.slice(0, 3).map((tag) => (
            <span key={tag} class="rounded-full bg-[#F1F5E8] px-2.5 py-0.5 text-[10.5px] font-bold text-[#496935]">
              {tag}
            </span>
          ))}
        </div>

        <div class="mt-4 grid w-full grid-cols-2 gap-2">
          {!isAdminResident && (
            hasIncomingRequest ? (
              <button
                type="button"
                onClick={() => {
                  sound.claimFanfare();
                  onAcceptFriend();
                }}
                class="rounded-xl bg-[#4E9644] py-2.5 text-[12.5px] font-extrabold text-white active:scale-95"
              >
                ✓ Accept Friend
              </button>
            ) : (
              <button
                type="button"
                disabled={isFriend || requestSent}
                onClick={() => {
                  sound.pop();
                  hapticTap();
                  onAddFriend();
                }}
                class={`rounded-xl py-2.5 text-[12.5px] font-extrabold active:scale-95 ${
                  isFriend
                    ? 'bg-[#EEF5E6] text-[#496935]'
                    : requestSent
                    ? 'bg-[#EFE7DB] text-bark-soft'
                    : 'bg-[#4B2E1E] text-white'
                }`}
              >
                {isFriend ? '🤝 Friends ✓' : requestSent ? 'Request Sent ✓' : '+ Add Friend'}
              </button>
            )
          )}

          <button
            type="button"
            onClick={() => {
              sound.tap();
              hapticTap();
              onChat();
            }}
            class={`flex items-center justify-center gap-1.5 rounded-xl py-2.5 text-[12.5px] font-extrabold active:scale-95 ${
              isAdminResident ? 'col-span-2 bg-hot-pink text-white' : unlocked ? 'bg-hot-pink text-white' : 'bg-[#F5EFE6] text-bark'
            }`}
          >
            {!unlocked && <IconLock size={13} color="#6E5A4E" />}
            {isAdminResident ? '💬 Chat with DA ADMIN' : unlocked ? '💬 Direct Chat' : '🔒 Chat (10d)'}
          </button>

          {!isAdminResident && (
            <button
              type="button"
              onClick={() => {
                sound.pop();
                onSendDrop();
              }}
              class="col-span-2 rounded-xl border-2 border-[#E3CDA4] bg-[#FDF4DC] py-2.5 text-[12.5px] font-extrabold text-bark active:scale-95"
            >
              🎁 Leave a Doorstep Drop on Their Lawn
            </button>
          )}
        </div>
      </div>
    </BottomSheet>
  );
}
