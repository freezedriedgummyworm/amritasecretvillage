import { useEffect, useState } from 'preact/hooks';
import { FruitAvatar } from '../svg/FruitAvatar';
import {
  fetchTotalVillageLeaderboard,
  type TotalLeaderboardRow,
} from '../services/totalLeaderboard';
import { sound } from '../audio/soundEngine';

interface TotalLeaderboardModalProps {
  myUid: string;
  onClose: () => void;
}

export function TotalLeaderboardModal({ myUid, onClose }: TotalLeaderboardModalProps) {
  const [rows, setRows] = useState<TotalLeaderboardRow[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchTotalVillageLeaderboard()
      .then(setRows)
      .catch(() => setRows([]))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div
      class="absolute inset-0 z-50 flex items-center justify-center bg-[#2d2424]/70 px-4 py-6"
      onClick={onClose}
    >
      <div
        class="flex max-h-[84vh] w-full max-w-[390px] flex-col overflow-hidden rounded-3xl border-2 border-[#2d2424] bg-[#FDF6E3] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div class="flex items-center justify-between border-b-2 border-[#2d2424] bg-[#FFC832] px-4 py-3 text-bark">
          <div>
            <h2 class="text-[17px] font-black tracking-tight">🏆 Village Leaderboard</h2>
            <p class="text-[11px] font-bold text-[#5A3E12]">
              Ranked by Coins + Total Game Points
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

        <div class="scroll-y flex-1 space-y-2 p-4">
          {loading ? (
            <p class="py-8 text-center text-[13px] font-bold text-bark-soft">Loading rankings...</p>
          ) : rows.length === 0 ? (
            <div class="rounded-2xl border-2 border-dashed border-[#BFA882] bg-white p-6 text-center">
              <p class="text-[13.5px] font-extrabold text-bark">No rankings yet</p>
            </div>
          ) : (
            rows.map((r, i) => (
              <div
                key={r.uid}
                class={`flex items-center justify-between gap-2 rounded-2xl border-2 px-3 py-2.5 ${
                  r.uid === myUid
                    ? 'border-[#2d2424] bg-[#FFF5CC]'
                    : 'border-[#D8C59E] bg-white'
                }`}
              >
                <div class="flex min-w-0 items-center gap-2.5">
                  <span class="w-6 text-center text-[13px] font-black text-bark">
                    {i === 0 ? '👑' : `#${i + 1}`}
                  </span>
                  <FruitAvatar fruitId={r.fruitId} paletteId={r.paletteId} size={32} />
                  <div class="min-w-0">
                    <p class="truncate text-[13px] font-extrabold text-bark">{r.displayName}</p>
                    <p class="text-[10px] font-bold text-bark-soft">
                      🪙 {r.coins.toLocaleString()} + 🎮 {r.gamePoints.toLocaleString()}
                    </p>
                  </div>
                </div>
                <span class="shrink-0 rounded-full border border-[#2d2424] bg-[#FFE8A3] px-2.5 py-1 text-[12px] font-black text-bark">
                  {r.total.toLocaleString()}
                </span>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
