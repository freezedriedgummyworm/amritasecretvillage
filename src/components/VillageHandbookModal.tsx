import { IconHall, IconHouse, IconPostbox } from '../svg/VillageIcons';
import { sound } from '../audio/soundEngine';
import { hapticTap } from '../utils/haptics';

interface VillageHandbookModalProps {
  onClose: () => void;
  onReplayTour: () => void;
}

export function VillageHandbookModal({ onClose, onReplayTour }: VillageHandbookModalProps) {
  return (
    <div class="absolute inset-0 z-[58] flex items-center justify-center bg-[#2d2424]/70 px-4 py-6">
      <div class="parchment-note flex max-h-full w-full max-w-[400px] flex-col rounded-2xl border-2 border-[#2d2424] bg-[#FFF8E8] text-bark shadow-2xl">
        {/* Header */}
        <div class="flex items-center justify-between border-b border-[#E4D3B0] px-4 py-3">
          <div>
            <p class="text-[10px] font-black uppercase tracking-wider text-[#A56F26]">
              Official Guide
            </p>
            <h2 class="text-[17px] font-extrabold text-bark">📖 Village Handbook</h2>
          </div>
          <button
            type="button"
            onClick={() => {
              sound.tap();
              hapticTap();
              onClose();
            }}
            class="flex h-8 w-8 items-center justify-center rounded-full border border-[#2d2424] bg-white text-[13px] font-black active:scale-95"
            aria-label="Close handbook"
          >
            ✕
          </button>
        </div>

        {/* Scrollable sections */}
        <div class="scroll-y flex-1 space-y-2.5 px-4 py-3 text-[12px] leading-snug">
          <div class="flex items-start gap-2.5 rounded-xl border border-[#EADBC0] bg-white/85 p-2.5">
            <div class="shrink-0">
              <IconHouse size={32} />
            </div>
            <div>
              <p class="font-extrabold text-bark">Ordered Homes &amp; Vibe Match</p>
              <p class="text-bark-soft">
                Each villager owns one house across 300 ordered plots in the Left and Right
                Residential Zones, matched to neighbours with similar quiz choices and allotted
                randomly within your taste cluster.
              </p>
            </div>
          </div>

          <div class="flex items-start gap-2.5 rounded-xl border border-[#EADBC0] bg-white/85 p-2.5">
            <span class="mt-0.5 text-[22px] leading-none">🥭</span>
            <div>
              <p class="font-extrabold text-bark">1-of-1 Fruit Avatars, Profile &amp; admin</p>
              <p class="text-bark-soft">
                Every fruit and colour combo is unique. Open your Profile anytime to edit your
                display name, vibe tags, and bio. <span class="font-bold text-bark">admin</span>{' '}
                wears the golden crown and can moderate or update anything in the village.
              </p>
            </div>
          </div>

          <div class="flex items-start gap-2.5 rounded-xl border border-[#F4C4DC] bg-[#FFF5FA] p-2.5">
            <span class="mt-0.5 text-[22px] leading-none">💌</span>
            <div>
              <p class="font-extrabold text-[#B01863]">Confession Hall (Top of Map)</p>
              <p class="text-bark-soft">
                Visit the bright pink Confession Hall at the top of the village to confess
                anonymously or read recent confessions. Every confession automatically deletes after
                24 hours.
              </p>
            </div>
          </div>

          <div class="flex items-start gap-2.5 rounded-xl border border-[#CBD8E8] bg-[#F4F8FD] p-2.5">
            <span class="mt-0.5 text-[22px] leading-none">🖼️</span>
            <div>
              <p class="font-extrabold text-[#3B5B84]">Village Museum (Bottom of Map)</p>
              <p class="text-bark-soft">
                Explore the huge Village Museum at the bottom of the map to upload pictures of your
                artworks or creative posts with a description for everyone to view and like.
              </p>
            </div>
          </div>

          <div class="flex items-start gap-2.5 rounded-xl border border-[#EADBC0] bg-white/85 p-2.5">
            <span class="mt-0.5 text-[22px] leading-none">🗺️</span>
            <div>
              <p class="font-extrabold text-bark">Navigating the Map</p>
              <p class="text-bark-soft">
                Drag to pan, pinch (or scroll) to zoom, tap <span class="font-bold">🏠 My Home</span> to
                fly straight to your roof, or open <span class="font-bold">🗺 Map</span> for overview pins.
              </p>
            </div>
          </div>

          <div class="flex items-start gap-2.5 rounded-xl border border-[#EADBC0] bg-white/85 p-2.5">
            <span class="mt-0.5 text-[22px] leading-none">🎁</span>
            <div>
              <p class="font-extrabold text-bark">Doorstep Drops, Streaks &amp; 5-Day Chat</p>
              <p class="text-bark-soft">
                Two players must interact 5 days in a row to chat with each other! Leave up to 3
                gifts per day for each neighbour (+5 Coins each).
              </p>
            </div>
          </div>

          <div class="flex items-start gap-2.5 rounded-xl border border-[#EADBC0] bg-white/85 p-2.5">
            <div class="shrink-0">
              <IconHall size={32} />
            </div>
            <div>
              <p class="font-extrabold text-bark">Community Halls &amp; Hot Pink Postbox</p>
              <p class="text-bark-soft">
                Cross the river bridges to visit Community Halls and the Games Zone. Tap the{' '}
                <IconPostbox size={14} /> Giant Postbox to message <span class="font-bold">admin</span>{' '}
                anytime.
              </p>
            </div>
          </div>

          <div class="flex items-start gap-2.5 rounded-xl border border-[#EADBC0] bg-white/85 p-2.5">
            <span class="mt-0.5 text-[22px] leading-none">📊</span>
            <div>
              <p class="font-extrabold text-bark">Live Village Polls</p>
              <p class="text-bark-soft">
                Every poll count and percentage is 100% real-time from villager votes. Once you vote, the
                new-poll badge clears automatically.
              </p>
            </div>
          </div>

          <div class="flex items-start gap-2.5 rounded-xl border border-[#EADBC0] bg-white/85 p-2.5">
            <span class="mt-0.5 text-[22px] leading-none">🎮</span>
            <div>
              <p class="font-extrabold text-bark">Games Zone &amp; Leaderboards</p>
              <p class="text-bark-soft">
                Play Fruit Drop, Postbox Rush, Cottage Hop, and Fruit 2048 on the East side! Use{' '}
                <span class="font-bold">Quit &amp; Save</span> anytime to lock in your score and earn
                Village Coins.
              </p>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div class="border-t border-[#E4D3B0] px-4 py-3">
          <button
            type="button"
            onClick={() => {
              sound.pop();
              hapticTap();
              onClose();
              onReplayTour();
            }}
            class="btn-golden w-full rounded-xl py-2.5 text-[13.5px] font-extrabold text-white"
          >
            ✨ Replay Guided Tour
          </button>
        </div>
      </div>
    </div>
  );
}
