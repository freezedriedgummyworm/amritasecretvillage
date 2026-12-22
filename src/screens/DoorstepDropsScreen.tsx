import { useEffect, useRef, useState } from 'preact/hooks';
import { Tabs } from '../components/Ui';
import { DROP_ITEMS } from '../data/loops';
import { DropItemSvg } from '../svg/DropItemSvg';
import { FruitAvatar } from '../svg/FruitAvatar';
import {
  MAX_DROPS_PER_PAIR_PER_DAY,
  collectDoorstepDrop,
  getLoopsState,
  recordTurfWarScore,
  sendDoorstepDrop,
  subscribeLoops,
  subscribePairDropCount,
} from '../services/villageLoops';
import { timeAgo } from '../data/admin';
import { sound } from '../audio/soundEngine';
import { hapticMedium, hapticSuccess, hapticTap } from '../utils/haptics';
import type { DropItemId, LaneDoc, UserProfile } from '../types';

interface DoorstepDropsScreenProps {
  user: UserProfile;
  lane: LaneDoc;
  initialSub?: 'drops' | 'turf';
  initialTarget?: { uid: string; displayName: string } | null;
  onUserUpdate?: (u: UserProfile) => void;
  onEarnCoins: (amount: number) => void;
  onLawnDropSent: (toUid: string, item: DropItemId) => void;
  onNotify: (msg: string, tone?: 'info' | 'success' | 'error') => void;
}

export function DoorstepDropsScreen({
  user,
  lane,
  initialSub = 'drops',
  initialTarget,
  onUserUpdate,
  onEarnCoins,
  onLawnDropSent,
  onNotify,
}: DoorstepDropsScreenProps) {
  const [sub, setSub] = useState<'drops' | 'turf'>(initialSub);
  const [, setTick] = useState(0);
  const [selectedItem, setSelectedItem] = useState<DropItemId>('chai');
  const [targetUid, setTargetUid] = useState<string>(
    initialTarget?.uid ?? lane.residents.find((r) => r.uid !== user.uid)?.uid ?? ''
  );
  const [note, setNote] = useState('');

  const [pairDropCount, setPairDropCount] = useState(0);
  const [sendingDrop, setSendingDrop] = useState(false);

  // Micro Turf War 30-second reflex challenge state
  const [playing, setPlaying] = useState(false);
  const [timeLeft, setTimeLeft] = useState(30);
  const [score, setScore] = useState(0);
  const [targetPos, setTargetPos] = useState({ x: 50, y: 50 });
  const timerRef = useRef<number | null>(null);

  useEffect(() => subscribeLoops(() => setTick((t) => t + 1)), []);

  useEffect(() => {
    return () => {
      if (timerRef.current) window.clearInterval(timerRef.current);
    };
  }, []);

  useEffect(() => {
    if (initialTarget?.uid) setTargetUid(initialTarget.uid);
  }, [initialTarget?.uid]);

  useEffect(() => {
    if (!targetUid) {
      setPairDropCount(0);
      return;
    }
    return subscribePairDropCount(user.uid, targetUid, setPairDropCount);
  }, [user.uid, targetUid]);

  const state = getLoopsState();
  const dropsLeft = Math.max(0, MAX_DROPS_PER_PAIR_PER_DAY - pairDropCount);
  const limitReached = dropsLeft === 0;
  const incoming = state.drops.filter((d) => d.toUid === user.uid);
  const baseNeighbours = lane.residents.filter((r) => r.uid !== user.uid);
  const neighbours =
    initialTarget && !baseNeighbours.some((n) => n.uid === initialTarget.uid)
      ? [
          {
            uid: initialTarget.uid,
            displayName: initialTarget.displayName,
            fruitId: 'mango' as const,
            paletteId: 'golden',
            sharedTags: [],
            houseIndex: 0,
          },
          ...baseNeighbours,
        ]
      : baseNeighbours;

  const handleSendDrop = async () => {
    const target = neighbours.find((n) => n.uid === targetUid) ?? neighbours[0];
    if (!target) {
      onNotify('No neighbours in this lane yet to gift!', 'info');
      return;
    }
    if (sendingDrop || limitReached) return;
    setSendingDrop(true);
    try {
      const res = await sendDoorstepDrop(user, target.uid, target.displayName, selectedItem, note);
      if (!res.ok) {
        onNotify(res.reason ?? 'Could not send Doorstep Drop.', 'info');
        return;
      }
      onUserUpdate?.(res.user);
      onLawnDropSent(target.uid, selectedItem);
      sound.claimFanfare();
      hapticSuccess();
      setNote('');
      onNotify(
        `Sent gift to ${target.displayName}! (${res.remaining}/${MAX_DROPS_PER_PAIR_PER_DAY} drops left for them today) +5 Coins`,
        'success'
      );
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Could not send Doorstep Drop.', 'error');
    } finally {
      setSendingDrop(false);
    }
  };

  const handleCollect = async (dropId: string) => {
    try {
      const res = await collectDoorstepDrop(user, dropId);
      if (res.ok) {
        onUserUpdate?.(res.user);
        sound.coin();
        hapticSuccess();
        onNotify('Collected Doorstep Drop! +5 Vibe Coins 🎁', 'success');
      }
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Could not collect drop.', 'error');
    }
  };

  const startTurfWar = () => {
    sound.unlock();
    sound.pop();
    setScore(0);
    setTimeLeft(30);
    setPlaying(true);
    setTargetPos({ x: 50, y: 50 });
    if (timerRef.current) window.clearInterval(timerRef.current);
    let remaining = 30;
    let pts = 0;
    timerRef.current = window.setInterval(() => {
      remaining -= 1;
      setTimeLeft(remaining);
      if (remaining <= 0) {
        if (timerRef.current) window.clearInterval(timerRef.current);
        setPlaying(false);
        setScore((finalScore) => {
          pts = finalScore;
          recordTurfWarScore(lane.id, lane.name, pts);
          onEarnCoins(Math.max(5, Math.floor(pts / 2)));
          sound.claimFanfare();
          hapticSuccess();
          onNotify(`🏆 +${pts} Turf War points for ${lane.name}!`, 'success');
          return finalScore;
        });
      }
    }, 1000);
  };

  const tapTurfTarget = () => {
    if (!playing) return;
    sound.coin();
    hapticMedium();
    setScore((s) => {
      const next = s + 5;
      // Deterministic pseudo-random jump position from score & timeLeft (no Math.random)
      const h = (next * 37 + timeLeft * 53) % 100;
      setTargetPos({
        x: 15 + (h % 70),
        y: 18 + ((h * 7 + timeLeft * 19) % 64),
      });
      return next;
    });
  };

  return (
    <div class="flex h-full flex-col bg-cream">
      <div class="px-4 pb-2 pt-3">
        <h2 class="text-[17px] font-extrabold text-bark">🎁 Doorstep Drops & Turf War</h2>
        <p class="text-[11px] font-semibold text-bark-soft">
          Up to 3 daily gifts per neighbour • 30s Square challenge
        </p>
      </div>

      <Tabs<'drops' | 'turf'>
        active={sub}
        onChange={(t) => {
          sound.tap();
          setSub(t);
        }}
        tabs={[
          { id: 'drops', label: 'Doorstep Drops' },
          { id: 'turf', label: '🏆 Micro Turf War' },
        ]}
      />

      <div class="scroll-y mt-3 flex-1 space-y-3 px-4 pb-6">
        {sub === 'drops' ? (
          <>
            {/* Incoming on your lawn */}
            <div class="rounded-2xl border border-[#E6DBC6] bg-white p-3.5 shadow-card">
              <p class="text-[12.5px] font-extrabold text-bark">🏡 On Your Lawn ({incoming.filter((d) => !d.collected).length} new)</p>
              {incoming.length === 0 ? (
                <p class="mt-2 text-[11.5px] text-bark-soft">No drops yet today.</p>
              ) : (
                <div class="mt-2 space-y-2">
                  {incoming.map((d) => (
                    <div
                      key={d.id}
                      class="flex items-center gap-2.5 rounded-xl border border-[#F0E6D6] bg-[#FFFDF8] p-2.5"
                    >
                      <DropItemSvg item={d.item} size={32} />
                      <div class="min-w-0 flex-1">
                        <p class="truncate text-[12px] font-extrabold text-bark">
                          From {d.fromLabel}
                        </p>
                        <p class="text-[11px] text-bark-soft">“{d.note}”</p>
                        <p class="text-[9.5px] text-bark-soft">{timeAgo(d.createdAt)}</p>
                      </div>
                      <button
                        type="button"
                        disabled={d.collected}
                        onClick={() => handleCollect(d.id)}
                        class={`shrink-0 rounded-xl px-2.5 py-1.5 text-[11px] font-extrabold ${
                          d.collected
                            ? 'bg-[#EEF5E6] text-[#4E7A38]'
                            : 'bg-golden text-white shadow-sm active:scale-95'
                        }`}
                      >
                        {d.collected ? 'Collected ✓' : 'Collect +5'}
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Leave up to 3 drops/day per neighbour */}
            <div class="rounded-2xl border border-[#E6DBC6] bg-white p-3.5 shadow-card">
              <div class="flex items-center justify-between">
                <p class="text-[12.5px] font-extrabold text-bark">✨ Send a Doorstep Drop</p>
                <span
                  class={`rounded-full px-2 py-0.5 text-[10px] font-extrabold ${
                    limitReached
                      ? 'bg-[#FCE7E4] text-[#A53127]'
                      : 'bg-[#FFF3D6] text-[#9A6708]'
                  }`}
                >
                  {limitReached
                    ? '0/3 — limit reached today'
                    : `${dropsLeft}/${MAX_DROPS_PER_PAIR_PER_DAY} drops left today`}
                </span>
              </div>

              <div class="mt-2.5 grid grid-cols-3 gap-2">
                {DROP_ITEMS.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      sound.tap();
                      hapticTap();
                      setSelectedItem(item.id);
                    }}
                    class={`flex flex-col items-center rounded-xl border-2 p-2 text-center ${
                      selectedItem === item.id
                        ? 'border-[#C99B3B] bg-[#FDF1D1]'
                        : 'border-[#EDE1CC] bg-[#FFFDF9]'
                    }`}
                  >
                    <DropItemSvg item={item.id} size={28} />
                    <span class="mt-1 text-[10.5px] font-extrabold leading-tight text-bark">
                      {item.name}
                    </span>
                  </button>
                ))}
              </div>

              <p class="mt-3 text-[11.5px] font-extrabold text-bark">Choose Neighbour&apos;s Lawn</p>
              <div class="mt-1.5 flex flex-wrap gap-1.5">
                {neighbours.map((n) => (
                  <button
                    key={n.uid}
                    type="button"
                    onClick={() => setTargetUid(n.uid)}
                    class={`flex items-center gap-1 rounded-full border-2 px-2.5 py-1 text-[11px] font-extrabold ${
                      targetUid === n.uid
                        ? 'border-[#C99B3B] bg-[#FDF1D1] text-bark'
                        : 'border-[#EDE1CC] bg-white text-bark-soft'
                    }`}
                  >
                    <FruitAvatar fruitId={n.fruitId} paletteId={n.paletteId} size={18} />
                    {n.displayName.split(' ').slice(-1)[0]}
                  </button>
                ))}
              </div>

              <input
                type="text"
                maxLength={120}
                value={note}
                onInput={(e) => setNote((e.currentTarget as HTMLInputElement).value)}
                placeholder="Add a 1-line doorstep note (optional)…"
                class="mt-2.5 w-full rounded-xl border border-[#E3D3B8] bg-[#FFFDF9] px-3 py-2 text-[12px] text-bark outline-none"
              />

              <button
                type="button"
                disabled={limitReached || sendingDrop || neighbours.length === 0}
                onClick={handleSendDrop}
                class="btn-coral mt-3 w-full rounded-2xl py-3 text-[14px] font-extrabold text-white disabled:opacity-45"
              >
                {limitReached
                  ? '0/3 drops left for this neighbour today'
                  : sendingDrop
                  ? 'Sending gift…'
                  : 'Drop on Neighbour’s Lawn →'}
              </button>
            </div>
          </>
        ) : (
          /* ---------- Micro Turf War (30s Challenge) ---------- */
          <>
            <div class="rounded-2xl border border-[#E6DBC6] bg-white p-3.5 shadow-card">
              <div class="flex items-center justify-between">
                <div>
                  <p class="text-[13px] font-extrabold text-bark">⚡ 30-Second Chai Rush</p>
                  <p class="text-[11px] text-bark-soft">
                    Tap the floating samosas & chai in Village Square to score for {lane.name}!
                  </p>
                </div>
                <span class="rounded-full bg-[#FFE4EC] px-2.5 py-1 text-[12px] font-black text-[#A0215E]">
                  {timeLeft}s
                </span>
              </div>

              <div class="relative mt-3 h-48 overflow-hidden rounded-2xl border-2 border-[#DFD2BA] bg-gradient-to-b from-[#EAF4DC] to-[#D6E7C1]">
                {playing ? (
                  <button
                    type="button"
                    onClick={tapTurfTarget}
                    style={{ left: `${targetPos.x}%`, top: `${targetPos.y}%` }}
                    class="absolute -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-[#C99B3B] bg-white p-2 shadow-lg active:scale-90"
                  >
                    <DropItemSvg item={score % 10 === 0 ? 'samosa' : 'chai'} size={36} />
                  </button>
                ) : (
                  <div class="flex h-full flex-col items-center justify-center p-4 text-center">
                    <p class="text-[14px] font-extrabold text-bark">
                      {score > 0 ? `Last Round: ${score} pts!` : 'Ready for Turf War?'}
                    </p>
                    <button
                      type="button"
                      onClick={startTurfWar}
                      class="btn-golden mt-3 rounded-2xl px-6 py-2.5 text-[14px] font-extrabold text-white"
                    >
                      Start 30s Challenge
                    </button>
                  </div>
                )}
                {playing && (
                  <div class="pointer-events-none absolute left-3 top-2 rounded-full bg-white/90 px-2.5 py-0.5 text-[11.5px] font-black text-bark">
                    Score: {score}
                  </div>
                )}
              </div>
            </div>

            <div class="rounded-2xl border border-[#E6DBC6] bg-white p-3.5 shadow-card">
              <p class="text-[12.5px] font-extrabold text-bark">🏆 Lane Standings</p>
              <div class="mt-2 space-y-1.5">
                {state.turfStandings.map((row, idx) => (
                  <div
                    key={row.laneId}
                    class={`flex items-center justify-between rounded-xl px-3 py-2 text-[12px] font-extrabold ${
                      row.laneId === lane.id ? 'bg-[#FDF1D1] text-bark' : 'bg-[#FAF5EB] text-bark-soft'
                    }`}
                  >
                    <span>
                      #{idx + 1} {row.laneName}
                    </span>
                    <span class="text-[#A56F26]">{row.points} pts</span>
                  </div>
                ))}
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
