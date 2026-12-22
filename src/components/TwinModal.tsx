import { useEffect, useState } from 'preact/hooks';
import { FruitAvatar } from '../svg/FruitAvatar';
import {
  TWIN_UNLOCK_DAYS,
  getOrRefreshWeeklyTwin,
  getWeeklyTwinEnabled,
  isTwinUnlocked,
  setWeeklyTwinEnabled,
  type CachedWeeklyTwin,
} from '../services/twinMatch';
import { sound } from '../audio/soundEngine';
import { hapticTap } from '../utils/haptics';
import type { LaneDoc, UserProfile, VillagerPreview } from '../types';

interface TwinModalProps {
  user: UserProfile;
  lanes: LaneDoc[];
  isAdmin: boolean;
  onClose: () => void;
  onOpenTwinProfile: (resident: VillagerPreview, laneName: string) => void;
  onNotify: (msg: string, tone?: 'info' | 'success' | 'error') => void;
}

export function TwinModal({
  user,
  lanes,
  isAdmin,
  onClose,
  onOpenTwinProfile,
  onNotify,
}: TwinModalProps) {
  const unlocked = isTwinUnlocked(user, isAdmin);
  const [loading, setLoading] = useState(unlocked);
  const [weeklyEntry, setWeeklyEntry] = useState<CachedWeeklyTwin | null>(null);
  const [weeklyOn, setWeeklyOn] = useState(() => getWeeklyTwinEnabled(user.uid));
  const result = weeklyEntry?.result ?? null;

  useEffect(() => {
    if (!unlocked) return;
    setLoading(true);
    getOrRefreshWeeklyTwin(user)
      .then(setWeeklyEntry)
      .catch((err) => onNotify(err instanceof Error ? err.message : 'Could not analyze twin.', 'error'))
      .finally(() => setLoading(false));
  }, [unlocked, user.uid]);

  const progress = Math.min(TWIN_UNLOCK_DAYS, user.streak ?? 1);
  const pct = Math.round((progress / TWIN_UNLOCK_DAYS) * 100);

  const openTwinSheet = () => {
    if (!result?.twin.avatar) return;
    sound.pop();
    hapticTap();
    let found: VillagerPreview | null = null;
    let laneName = result.twin.laneName || 'Residential Zone';
    for (const l of lanes) {
      const m = l.residents.find((r) => r.uid === result.twin.uid);
      if (m) {
        found = m;
        laneName = l.name;
        break;
      }
    }
    if (!found) {
      found = {
        uid: result.twin.uid,
        fruitId: result.twin.avatar.fruitId,
        paletteId: result.twin.avatar.paletteId,
        displayName: result.twin.displayName,
        sharedTags: (result.twin.vibeTags ?? []).slice(0, 3),
        bio: result.twin.bio,
        houseIndex: result.twin.houseIndex ?? 0,
      };
    }
    onOpenTwinProfile(found, laneName);
  };

  return (
    <div
      class="absolute inset-0 z-50 flex items-center justify-center bg-[#2d2424]/70 px-4 py-6"
      onClick={onClose}
    >
      <div
        class="w-full max-w-[380px] overflow-hidden rounded-3xl border-2 border-[#2d2424] bg-[#FDF6E3] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div class="flex items-center justify-between border-b-2 border-[#2d2424] bg-[#8A5BD6] px-4 py-3 text-white">
          <div>
            <h2 class="text-[17px] font-black tracking-tight">👯 Your Village Twin</h2>
            <p class="text-[11px] font-bold text-[#EFE4FF]">
              Matched from your 8 quiz choices, polls &amp; activity
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              sound.tap();
              onClose();
            }}
            class="flex h-8 w-8 items-center justify-center rounded-full border-2 border-[#2d2424] bg-white text-[13px] font-black text-bark active:scale-95"
          >
            ✕
          </button>
        </div>

        {/* Body */}
        <div class="p-5">
          {!unlocked ? (
            <div class="space-y-3 text-center">
              <div class="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl border-2 border-[#2d2424] bg-[#EFE4FF] text-[32px]">
                🔒
              </div>
              <h3 class="text-[16px] font-black text-bark">
                Unlocks After {TWIN_UNLOCK_DAYS} Days of Activity
              </h3>
              <p class="text-[12.5px] font-medium leading-relaxed text-bark-soft">
                Keep checking in and answering village polls! Your twin is revealed after{' '}
                <span class="font-extrabold text-bark">7 days</span> based on your 8 quiz answers,
                poll votes, and campus activity.
              </p>

              <div class="rounded-2xl border border-[#D8C59E] bg-white p-3">
                <div class="flex items-center justify-between text-[11.5px] font-extrabold text-bark">
                  <span>Activity Progress</span>
                  <span>
                    {progress}/{TWIN_UNLOCK_DAYS} days
                  </span>
                </div>
                <div class="mt-1.5 h-3 overflow-hidden rounded-full bg-[#F1E6D2]">
                  <div
                    class="h-full rounded-full bg-gradient-to-r from-[#8A5BD6] to-[#EC1E79]"
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>
            </div>
          ) : loading ? (
            <div class="py-8 text-center">
              <p class="text-[14px] font-extrabold text-bark">Analyzing quiz &amp; poll choices...</p>
            </div>
          ) : !result ? (
            <div class="rounded-2xl border-2 border-dashed border-[#BFA882] bg-white p-5 text-center">
              <p class="text-[13.5px] font-extrabold text-bark">No twin match found yet</p>
              <p class="mt-1 text-[12px] text-bark-soft">
                Wait for more villagers to complete the 8 questions and answer polls!
              </p>
            </div>
          ) : (
            <div class="space-y-3 text-center">
              <div class="flex flex-col items-center">
                {result.twin.avatar && (
                  <FruitAvatar
                    fruitId={result.twin.avatar.fruitId}
                    paletteId={result.twin.avatar.paletteId}
                    size={68}
                  />
                )}
                <span class="mt-2 rounded-full border border-[#2d2424] bg-[#FFC832] px-3 py-0.5 text-[12px] font-black text-bark">
                  ✨ {result.matchPct}% Twin Match
                </span>
                <h3 class="mt-1.5 text-[18px] font-black text-bark">{result.twin.displayName}</h3>
                <p class="text-[11.5px] font-semibold text-bark-soft">
                  📍 {result.twin.laneName || 'Residential Zone'}
                </p>
              </div>

              {result.reasons.length > 0 && (
                <div class="space-y-1 rounded-2xl border border-[#D8C59E] bg-white p-3 text-left">
                  <p class="text-[10.5px] font-black uppercase tracking-wider text-[#8A5BD6]">
                    Why You Matched
                  </p>
                  {result.reasons.map((r) => (
                    <p key={r} class="text-[12px] font-semibold text-bark">
                      • {r}
                    </p>
                  ))}
                </div>
              )}

              {/* Weekly Twin Refresh Note & Option */}
              <div class="rounded-2xl border border-[#D8C59E] bg-[#FFF8DC] p-3 text-left">
                <div class="flex items-center justify-between gap-2">
                  <p class="text-[11px] font-black text-bark">📅 Weekly Twin Refresh</p>
                  <button
                    type="button"
                    onClick={() => {
                      const next = !weeklyOn;
                      setWeeklyOn(next);
                      setWeeklyTwinEnabled(user.uid, next);
                      sound.tap();
                    }}
                    class={`rounded-full border border-[#2d2424] px-2.5 py-0.5 text-[10px] font-black ${
                      weeklyOn ? 'bg-[#20C957] text-white' : 'bg-white text-bark-soft'
                    }`}
                  >
                    {weeklyOn ? 'Every 1 Week: ON' : 'Every 1 Week: OFF'}
                  </button>
                </div>
                <p class="mt-1 text-[11px] font-medium leading-snug text-bark-soft">
                  Your twin automatically updates every 1 week based on your new preferences, vibe
                  tags, and polls answered.
                  {weeklyEntry && weeklyOn && (
                    <span class="ml-1 font-extrabold text-bark">
                      (Next refresh in{' '}
                      {Math.max(1, Math.ceil((weeklyEntry.nextRefreshAt - Date.now()) / 86_400_000))}
                      d)
                    </span>
                  )}
                </p>
              </div>

              <button
                type="button"
                onClick={openTwinSheet}
                class="w-full rounded-2xl border-2 border-[#2d2424] bg-[#8A5BD6] py-2.5 text-[13.5px] font-black text-white shadow-[0_3px_0_#2d2424] active:translate-y-0.5"
              >
                Visit Twin&apos;s Profile →
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
