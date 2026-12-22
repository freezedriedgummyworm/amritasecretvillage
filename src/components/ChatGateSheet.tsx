import { BottomSheet } from './Ui';
import { FruitAvatar } from '../svg/FruitAvatar';
import { IconFlame, IconLock } from '../svg/VillageIcons';
import { CHAT_UNLOCK_STREAK, hasChatUnlocked } from '../data/admin';
import type { VillagerPreview } from '../types';

interface ChatGateSheetProps {
  neighbour: VillagerPreview;
  myStreak: number;
  theirStreak: number;
  onClose: () => void;
  onOpenAdminChat: () => void;
}

export function ChatGateSheet({ neighbour, myStreak, theirStreak, onClose, onOpenAdminChat }: ChatGateSheetProps) {
  const meUnlocked = hasChatUnlocked(myStreak);
  const current = Math.min(myStreak, CHAT_UNLOCK_STREAK);
  const pct = Math.round((current / CHAT_UNLOCK_STREAK) * 100);

  return (
    <BottomSheet open onClose={onClose}>
      <div class="flex flex-col items-center pb-2 text-center">
        <div class="relative">
          <FruitAvatar fruitId={neighbour.fruitId} paletteId={neighbour.paletteId} size={68} muted />
          <span class="absolute -bottom-1 -right-1 flex h-7 w-7 items-center justify-center rounded-full border-2 border-cream bg-bark">
            <IconLock size={14} color="#FFD76A" />
          </span>
        </div>
        <p class="mt-2 text-[15px] font-extrabold text-bark">{neighbour.displayName}</p>
        <p class="text-[11px] font-semibold text-bark-soft">Real name & vibe profile hidden</p>

        {!meUnlocked ? (
          <>
            <p class="mt-3 max-w-[290px] text-[13.5px] font-bold leading-snug text-bark">
              Two players must interact {CHAT_UNLOCK_STREAK} days in a row to chat with each other (Current: {current}/{CHAT_UNLOCK_STREAK}).
            </p>
            <div class="mt-3 w-full max-w-[300px]">
              <div class="h-3.5 w-full overflow-hidden rounded-full border border-[#E3CDA4] bg-[#F1E6D2]">
                <div
                  class="h-full rounded-full bg-gradient-to-r from-[#FFB347] to-[#FF6A3D] transition-all"
                  style={{ width: `${pct}%` }}
                />
              </div>
              <div class="mt-1.5 flex items-center justify-between text-[10.5px] font-bold text-bark-soft">
                <span class="flex items-center gap-1">
                  <IconFlame size={12} /> Day {current}
                </span>
                <span>{CHAT_UNLOCK_STREAK - current} days to go</span>
              </div>
            </div>
          </>
        ) : (
          <p class="mt-3 max-w-[290px] text-[13px] font-bold leading-snug text-bark">
            You&apos;re unlocked! 🎉 {neighbour.displayName} is at {Math.min(theirStreak, CHAT_UNLOCK_STREAK)}/{CHAT_UNLOCK_STREAK} — two players must interact {CHAT_UNLOCK_STREAK} days in a row to chat with each other.
          </p>
        )}

        <div class="mt-4 w-full rounded-2xl border border-[#F4BDD6] bg-[#FFF0F6] p-3 text-left">
          <p class="text-[12px] font-extrabold text-[#A0215E]">admin is always open 📮</p>
          <p class="mt-0.5 text-[11px] text-bark-soft">
            Even on Day 1 you can chat directly with admin via the Giant Hot Pink Postbox.
          </p>
          <button
            type="button"
            onClick={onOpenAdminChat}
            class="mt-2 w-full rounded-xl bg-hot-pink px-3 py-2 text-[12.5px] font-extrabold text-white active:scale-[0.98]"
          >
            Chat with admin
          </button>
        </div>

        <button type="button" onClick={onClose} class="mt-3 text-[12px] font-bold text-bark-soft underline">
          Got it
        </button>
      </div>
    </BottomSheet>
  );
}
