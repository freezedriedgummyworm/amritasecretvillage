import { useState } from 'preact/hooks';
import { sound } from '../audio/soundEngine';
import { hapticSuccess, hapticTap } from '../utils/haptics';

interface EnableNotificationsModalProps {
  onEnable: () => Promise<void>;
  onSkip: () => void;
}

export function EnableNotificationsModal({ onEnable, onSkip }: EnableNotificationsModalProps) {
  const [busy, setBusy] = useState(false);

  const handleEnable = async () => {
    if (busy) return;
    sound.unlock();
    sound.pop();
    hapticTap();
    setBusy(true);
    try {
      await onEnable();
      sound.claimFanfare();
      hapticSuccess();
    } finally {
      setBusy(false);
    }
  };

  return (
    <div class="fixed inset-0 z-[95] flex items-center justify-center bg-[#1B1310]/75 px-5">
      <div class="parchment-note w-full max-w-[340px] rounded-2xl border-2 border-[#2d2424] bg-[#FFF8E8] px-5 py-5 text-center text-bark shadow-2xl">
        <div class="mx-auto flex h-14 w-14 items-center justify-center rounded-full border-2 border-[#2d2424] bg-[#FFE8A3] text-[28px]">
          🔔
        </div>
        <h2 class="mt-3 text-[18px] font-black text-bark">Enable Notifications</h2>
        <p class="mt-1.5 text-[12.5px] leading-snug text-bark-soft">
          Get instant alerts when neighbours send you <span class="font-bold text-bark">gifts</span>,{' '}
          <span class="font-bold text-bark">notes</span>, <span class="font-bold text-bark">direct chats</span>,{' '}
          <span class="font-bold text-bark">friend requests</span>, or a new village poll!
        </p>

        <div class="mt-4 flex flex-col gap-2">
          <button
            type="button"
            disabled={busy}
            onClick={() => void handleEnable()}
            class="btn-golden w-full rounded-2xl py-3 text-[14.5px] font-extrabold text-white disabled:opacity-60"
          >
            {busy ? 'Enabling…' : '🔔 Enable Notifications'}
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={() => {
              sound.tap();
              onSkip();
            }}
            class="w-full rounded-2xl border border-[#D4B98C] bg-white py-2.5 text-[13px] font-extrabold text-bark-soft active:scale-95"
          >
            Not now
          </button>
        </div>
      </div>
    </div>
  );
}
