import { FruitAvatar } from '../svg/FruitAvatar';
import { VillageBackdrop } from '../svg/VillageBackdrop';
import { sound } from '../audio/soundEngine';
import { hapticSuccess } from '../utils/haptics';
import type { LaneDoc, UserProfile } from '../types';

interface ColonyRevealScreenProps {
  user: UserProfile;
  lane: LaneDoc;
  vibeTags: string[];
  onEnterVillage: () => void;
}

export function ColonyRevealScreen({
  user,
  lane,
  vibeTags,
  onEnterVillage,
}: ColonyRevealScreenProps) {
  const neighbours = lane.residents.filter((r) => r.uid !== user.uid);

  return (
    <div class="relative flex h-full w-full flex-col items-center justify-between overflow-hidden px-5 safe-pt safe-pb">
      <VillageBackdrop />

      <div class="relative z-10 flex w-full max-w-[360px] flex-1 flex-col justify-center">
        <div class="parchment-note anim-pop-note rounded-2xl px-5 py-6 text-center text-bark">
          <p class="text-[11px] font-black uppercase tracking-widest text-[#A56F26]">
            🏡 Colony Match Complete
          </p>
          <h1 class="mt-1 text-[22px] font-extrabold leading-tight text-bark">
            Welcome to {lane.name}!
          </h1>
          <p class="mt-1 text-[13px] font-semibold text-bark-soft">
            Matched with <span class="font-extrabold text-bark">{neighbours.length}</span> neighbours • House #
            {(user.houseIndex ?? 0) + 1}
          </p>

          {/* Your Fruit + Neighbours Preview */}
          <div class="mt-4 flex items-center justify-center -space-x-2">
            {user.avatar && (
              <div class="z-10 rounded-full border-2 border-[#E2BE68] bg-white p-1 shadow">
                <FruitAvatar
                  fruitId={user.avatar.fruitId}
                  paletteId={user.avatar.paletteId}
                  size={48}
                />
              </div>
            )}
            {neighbours.slice(0, 4).map((n) => (
              <div key={n.uid} class="rounded-full border border-[#DFCEB2] bg-white/95 p-0.5 shadow-sm">
                <FruitAvatar fruitId={n.fruitId} paletteId={n.paletteId} size={38} />
              </div>
            ))}
          </div>

          {/* Top 3–5 Vibe Tags */}
          <p class="mt-4 text-[11px] font-extrabold uppercase tracking-wider text-bark-soft">
            Your Top Shared Vibe Tags
          </p>
          <div class="mt-2 flex flex-wrap justify-center gap-1.5">
            {vibeTags.slice(0, 5).map((tag) => (
              <span
                key={tag}
                class="rounded-full border border-[#D8C5A0] bg-white/90 px-3 py-1 text-[11.5px] font-extrabold text-bark shadow-sm"
              >
                ✨ {tag}
              </span>
            ))}
          </div>

          <p class="mt-4 text-[11.5px] text-bark-soft">
            Neighbours stay mysterious (fruit + 3 vibe tags) until you hit a 10-day streak. DA ADMIN is always open!
          </p>
        </div>
      </div>

      <div class="relative z-10 mb-3 w-full max-w-[330px]">
        <button
          type="button"
          onClick={() => {
            sound.claimFanfare();
            hapticSuccess();
            onEnterVillage();
          }}
          class="btn-golden w-full rounded-2xl px-6 py-3.5 text-[16px] font-extrabold text-white"
        >
          Enter Amrita&apos;s Secret Village →
        </button>
      </div>
    </div>
  );
}
