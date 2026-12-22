import { useEffect, useState } from 'preact/hooks';
import { FruitAvatar } from '../svg/FruitAvatar';
import {
  DAILY_BIRD_FEED_LIMIT,
  feedTheBirds,
  subscribeBirdLeaderboard,
  type BirdFeederEntry,
} from '../services/birds';
import { sound } from '../audio/soundEngine';
import { hapticSuccess, hapticTap } from '../utils/haptics';
import type { UserProfile } from '../types';

interface BirdPondModalProps {
  user: UserProfile;
  initialTab?: 'feed' | 'leaderboard';
  onClose: () => void;
  onNotify: (msg: string, tone?: 'info' | 'success' | 'error') => void;
}

export function BirdPondModal({
  user,
  initialTab = 'feed',
  onClose,
  onNotify,
}: BirdPondModalProps) {
  const [tab, setTab] = useState<'feed' | 'leaderboard'>(initialTab);
  const [entries, setEntries] = useState<BirdFeederEntry[]>([]);
  const [feeding, setFeeding] = useState(false);
  const [crumbBurst, setCrumbBurst] = useState(false);

  useEffect(() => {
    setTab(initialTab);
  }, [initialTab]);

  useEffect(() => {
    return subscribeBirdLeaderboard(setEntries, (err) => onNotify(err.message, 'error'));
  }, []);

  const d = new Date();
  const today = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const myEntry = entries.find((e) => e.uid === user.uid);
  const fedToday = myEntry && myEntry.lastFedDay === today ? myEntry.todayCount : 0;
  const remainingToday = Math.max(0, DAILY_BIRD_FEED_LIMIT - fedToday);

  const handleFeed = async () => {
    if (feeding || remainingToday <= 0) return;
    setFeeding(true);
    try {
      const res = await feedTheBirds(user);
      sound.coin();
      hapticSuccess();
      setCrumbBurst(true);
      window.setTimeout(() => setCrumbBurst(false), 900);
      onNotify(`Birds fed! Total: ${res.count} (${res.remainingToday} left today)`, 'success');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Could not feed the birds.', 'error');
    } finally {
      setFeeding(false);
    }
  };

  return (
    <div
      class="absolute inset-0 z-50 flex items-center justify-center bg-[#2d2424]/65 px-4 py-6"
      onClick={onClose}
    >
      <div
        class="flex max-h-[82vh] w-full max-w-[380px] flex-col overflow-hidden rounded-3xl border-2 border-[#2d2424] bg-[#FDF6E3] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div class="flex items-center justify-between border-b-2 border-[#2d2424] bg-[#58AED4] px-4 py-3 text-white">
          <div>
            <h2 class="text-[16.5px] font-black tracking-tight">Pond &amp; Bird Pier</h2>
            <p class="text-[11px] font-bold text-[#E6F8FF]">
              Feed the village ducks &amp; climb the leaderboard
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              sound.tap();
              onClose();
            }}
            class="flex h-8 w-8 items-center justify-center rounded-full border-2 border-[#2d2424] bg-white text-[13px] font-black text-bark active:scale-95"
            aria-label="Close pond popup"
          >
            ✕
          </button>
        </div>

        {/* Tabs */}
        <div class="flex gap-2 border-b border-[#D8C59E] bg-white px-4 py-2">
          <button
            type="button"
            onClick={() => {
              sound.tap();
              hapticTap();
              setTab('feed');
            }}
            class={`flex-1 rounded-xl border-2 py-1.5 text-[12px] font-extrabold ${
              tab === 'feed'
                ? 'border-[#2d2424] bg-[#FFC832] text-bark'
                : 'border-[#D8C59E] bg-[#FDF6E3] text-bark-soft'
            }`}
          >
            🌾 Feed Birds
          </button>
          <button
            type="button"
            onClick={() => {
              sound.tap();
              hapticTap();
              setTab('leaderboard');
            }}
            class={`flex-1 rounded-xl border-2 py-1.5 text-[12px] font-extrabold ${
              tab === 'leaderboard'
                ? 'border-[#2d2424] bg-[#58AED4] text-white'
                : 'border-[#D8C59E] bg-[#FDF6E3] text-bark-soft'
            }`}
          >
            🏆 Leaderboard
          </button>
        </div>

        {/* Body */}
        <div class="scroll-y flex-1 p-4">
          {tab === 'feed' ? (
            <div class="space-y-3 text-center">
              <div class="relative mx-auto flex h-24 w-48 items-center justify-center rounded-2xl border-2 border-[#2d2424] bg-[#7AD0EE]">
                <span class={`text-[34px] transition-transform ${crumbBurst ? 'scale-125' : ''}`}>
                  🦆 🐤
                </span>
                {crumbBurst && (
                  <span class="absolute -top-2 right-4 text-[18px] animate-bounce">💛✨</span>
                )}
              </div>

              <div class="flex items-center justify-center gap-2">
                <span class="rounded-full border border-[#D8C59E] bg-white px-3 py-1 text-[11.5px] font-extrabold text-bark">
                  🌾 {remainingToday}/{DAILY_BIRD_FEED_LIMIT} left today
                </span>
                <span class="rounded-full border border-[#D8C59E] bg-[#FFF8DC] px-3 py-1 text-[11.5px] font-extrabold text-[#9A6708]">
                  Total Fed: {myEntry?.count ?? 0}
                </span>
              </div>

              <button
                type="button"
                disabled={feeding || remainingToday <= 0}
                onClick={handleFeed}
                class="w-full rounded-2xl border-2 border-[#2d2424] bg-[#FFC832] py-3 text-[14px] font-black text-bark shadow-[0_3px_0_#2d2424] active:translate-y-0.5 disabled:opacity-50"
              >
                {feeding
                  ? 'Scattering grain...'
                  : remainingToday <= 0
                  ? 'Birds are full today!'
                  : '🌾 Feed the Birds'}
              </button>
            </div>
          ) : entries.length === 0 ? (
            <div class="rounded-2xl border-2 border-dashed border-[#BFA882] bg-white p-6 text-center">
              <p class="text-[13.5px] font-extrabold text-bark">No feeders yet — feed the birds!</p>
            </div>
          ) : (
            <div class="space-y-2">
              {entries.map((entry, idx) => (
                <div
                  key={entry.uid}
                  class={`flex items-center justify-between rounded-2xl border-2 px-3 py-2 ${
                    entry.uid === user.uid
                      ? 'border-[#2d2424] bg-[#FFF6D6]'
                      : 'border-[#D8C59E] bg-white'
                  }`}
                >
                  <div class="flex items-center gap-2.5 min-w-0">
                    <span class="w-6 text-center text-[13px] font-black text-bark">
                      {idx === 0 ? '👑' : `#${idx + 1}`}
                    </span>
                    <FruitAvatar fruitId={entry.fruitId} paletteId={entry.paletteId} size={30} />
                    <span class="truncate text-[13px] font-extrabold text-bark">
                      {entry.displayName}
                    </span>
                  </div>
                  <span class="shrink-0 rounded-full border border-[#D8C59E] bg-[#E8F8FF] px-2.5 py-0.5 text-[11.5px] font-black text-[#1B6B91]">
                    🌾 {entry.count}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
