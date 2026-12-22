import { useEffect, useState } from 'preact/hooks';
import type { ComponentType } from 'preact';
import { FruitAvatar } from '../svg/FruitAvatar';
import { GAMES, type GameId, type GameProps } from '../games/types';
import { useBackClose } from '../games/useBackClose';
import {
  fetchGameCoinsToday,
  fetchMyBests,
  submitRun,
  subscribeLeaderboard,
  type LeaderboardEntry,
} from '../services/games';
import { DAILY_GAME_COIN_CAP } from '../services/economy';
import { sound } from '../audio/soundEngine';
import { hapticTap } from '../utils/haptics';
import type { FruitId, UserProfile } from '../types';

interface GamesCornerScreenProps {
  user: UserProfile;
  onClose: () => void;
  onUserUpdate: (u: UserProfile) => void;
  onNotify: (msg: string, tone?: 'info' | 'success' | 'error') => void;
  initialGame?: GameId;
}

type GameComponent = ComponentType<GameProps>;

const loaders: Record<GameId, () => Promise<GameComponent>> = {
  fruitDrop: () => import('../games/FruitDrop').then((m) => m.FruitDrop),
  postboxRush: () => import('../games/PostboxRush').then((m) => m.PostboxRush),
  cottageHop: () => import('../games/CottageHop').then((m) => m.CottageHop),
  fruit2048: () => import('../games/Fruit2048').then((m) => m.Fruit2048),
};

const EMPTY_BESTS: Record<GameId, number> = { fruitDrop: 0, postboxRush: 0, cottageHop: 0, fruit2048: 0 };
const INK = '#2d2424';

type BoardState =
  | { status: 'loading' }
  | { status: 'error' }
  | { status: 'ready'; entries: LeaderboardEntry[] };

function Leaderboard({ gameId, uid }: { gameId: GameId; uid: string }) {
  const [state, setState] = useState<BoardState>({ status: 'loading' });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    setState({ status: 'loading' });
    return subscribeLeaderboard(
      gameId,
      (entries) => setState({ status: 'ready', entries }),
      () => setState({ status: 'error' })
    );
  }, [gameId, attempt]);

  if (state.status === 'loading') {
    return (
      <div class="space-y-1.5" aria-busy="true">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} class="h-9 animate-pulse rounded-xl bg-[#EFE3CB]" />
        ))}
      </div>
    );
  }
  if (state.status === 'error') {
    return (
      <div class="rounded-xl border-2 border-dashed border-[#E0B4A8] bg-[#FFF1EC] p-3 text-center">
        <p class="text-[12px] font-extrabold text-[#A23A22]">Couldn't load the leaderboard.</p>
        <button
          type="button"
          onClick={() => setAttempt((a) => a + 1)}
          class="mt-2 rounded-full border-2 border-[#2d2424] bg-[#FFD23F] px-4 py-1 text-[11px] font-black text-[#3A1F0D] active:scale-95"
        >
          Retry
        </button>
      </div>
    );
  }
  if (state.entries.length === 0) {
    return (
      <p class="rounded-xl bg-[#FFF3D6] p-3 text-center text-[12px] font-extrabold text-[#9A6708]">
        No scores yet — claim #1!
      </p>
    );
  }
  return (
    <ol class="space-y-1.5">
      {state.entries.map((e, i) => {
        const me = e.uid === uid;
        return (
          <li
            key={e.uid}
            class={`flex items-center gap-2 rounded-xl border-2 px-2 py-1 ${
              me ? 'border-[#2d2424] bg-[#FFE9A6]' : 'border-[#EADDC3] bg-white'
            }`}
          >
            <span class="w-6 text-center text-[13px] font-black text-[#6B4A2B]">
              {i === 0 ? <span style={{ filter: 'drop-shadow(0 0 3px #FFD23F)' }}>👑</span> : i + 1}
            </span>
            <FruitAvatar fruitId={e.fruitId as FruitId} paletteId={e.paletteId} size={30} />
            <span class="min-w-0 flex-1 truncate text-[12.5px] font-extrabold text-[#3A1F0D]">
              {e.displayName}
              {me ? ' (you)' : ''}
            </span>
            <span class="text-[13px] font-black text-[#9A6708]">{e.score.toLocaleString()}</span>
          </li>
        );
      })}
    </ol>
  );
}

export function GamesCornerScreen({ user, onClose, onUserUpdate, onNotify, initialGame }: GamesCornerScreenProps) {
  const [activeGame, setActiveGame] = useState<GameId | null>(null);
  const [Active, setActive] = useState<GameComponent | null>(null);
  const [loadingGame, setLoadingGame] = useState<GameId | null>(null);
  const [bests, setBests] = useState<Record<GameId, number>>(EMPTY_BESTS);
  const [bestsLoaded, setBestsLoaded] = useState(false);
  const [coinsToday, setCoinsToday] = useState<number | null>(null);
  const [boardGame, setBoardGame] = useState<GameId>(initialGame ?? 'fruitDrop');
  const [boardOpen, setBoardOpen] = useState(false);

  useBackClose(() => {
    if (boardOpen) setBoardOpen(false);
    else onClose();
  }, !activeGame && !loadingGame);

  const refresh = () => {
    fetchMyBests(user.uid)
      .then((b) => {
        setBests(b);
        setBestsLoaded(true);
      })
      .catch(() => setBestsLoaded(true));
    fetchGameCoinsToday(user)
      .then(setCoinsToday)
      .catch(() => setCoinsToday(null));
  };

  useEffect(() => {
    refresh();
  }, [user.uid]);

  const play = async (id: GameId) => {
    sound.unlock();
    sound.pop();
    hapticTap();
    setLoadingGame(id);
    try {
      const C = await loaders[id]();
      setActive(() => C);
      setActiveGame(id);
    } catch {
      onNotify("Couldn't load that game. Check your connection and try again.", 'error');
    } finally {
      setLoadingGame(null);
    }
  };

  const exitGame = () => {
    setActiveGame(null);
    setActive(null);
    refresh();
  };

  const onGameOver = async (gameId: GameId, score: number) => {
    const { result, user: u } = await submitRun(user, gameId, score);
    onUserUpdate(u);
    if (!result.saveFailed) setBests((b) => ({ ...b, [gameId]: Math.max(b[gameId], result.best) }));
    return result;
  };

  useEffect(() => {
    if (initialGame && !activeGame) void play(initialGame);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (activeGame && Active) {
    const gid = activeGame;
    return (
      <div class="absolute inset-0 z-[55] bg-[#FFF8EC]">
        <Active key={gid} onExit={exitGame} personalBest={bests[gid]} onGameOver={(s) => onGameOver(gid, s)} />
      </div>
    );
  }

  const capLeft = coinsToday !== null && coinsToday >= DAILY_GAME_COIN_CAP;

  return (
    <div class="absolute inset-0 z-[55] flex flex-col bg-[#FFF8EC] text-[#3A1F0D] safe-pt safe-pb">
      <div class="flex items-center gap-2 px-3 pb-2 pt-2">
        <button
          type="button"
          onClick={() => {
            sound.tap();
            onClose();
          }}
          class="flex h-9 w-9 items-center justify-center rounded-full border-2 border-[#2d2424] bg-white text-[16px] font-black active:scale-90"
          aria-label="Back to village"
        >
          ←
        </button>
        <div class="min-w-0 flex-1">
          <p class="text-[10px] font-black uppercase tracking-widest text-[#B5651D]">Amrita's Secret Village</p>
          <h2 class="text-[18px] font-black leading-tight">🎮 Games Corner</h2>
        </div>
        <button
          type="button"
          onClick={() => {
            sound.tap();
            hapticTap();
            setBoardOpen(true);
          }}
          class="flex items-center gap-1 rounded-full border-2 border-[#2d2424] bg-[#FFE8A3] px-2.5 py-1.5 text-[11.5px] font-black text-[#3A1F0D] active:scale-95"
          aria-label="Open Top 10 Leaderboard"
        >
          🏆 Top 10
        </button>
        <div
          class="rounded-xl border-2 bg-[#FFF2B8] px-2.5 py-1 text-center"
          style={{ borderColor: INK }}
          title="Daily Village Coins earned from games"
        >
          <p class="text-[9px] font-black uppercase text-[#9A6708]">Today</p>
          <p class="text-[12px] font-black text-[#3A1F0D]">
            🪙 {coinsToday === null ? '–' : coinsToday} / {DAILY_GAME_COIN_CAP}
          </p>
        </div>
      </div>

      <div class="min-h-0 flex-1 space-y-3 overflow-y-auto px-3 pb-6">
        {capLeft && (
          <p class="rounded-xl bg-[#EEF5E6] p-2 text-center text-[11px] font-extrabold text-[#4E7A38]">
            Daily game-coin cap reached — you can still play for the leaderboard!
          </p>
        )}
        {GAMES.map((g) => (
          <div
            key={g.id}
            class="rounded-2xl border-[2.5px] bg-white p-3 shadow-[0_3px_0_#2d2424]"
            style={{ borderColor: INK }}
          >
            <div class="flex items-start gap-3">
              <div
                class="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border-2 text-[22px]"
                style={{ borderColor: INK, background: g.accent }}
              >
                {g.id === 'fruitDrop' ? '🍉' : g.id === 'postboxRush' ? '📮' : g.id === 'cottageHop' ? '🏡' : '🍊'}
              </div>
              <div class="min-w-0 flex-1">
                <h3 class="text-[15px] font-black leading-tight">{g.name}</h3>
                <p class="text-[11.5px] font-bold text-[#7A5A3A]">{g.tagline}</p>
                <p class="mt-1 text-[11px] text-[#6B5A4A]">{g.howTo}</p>
              </div>
            </div>
            <div class="mt-2.5 flex items-center justify-between gap-2">
              <p class="text-[11.5px] font-extrabold text-[#9A6708]">
                🏆 Best: {bestsLoaded ? bests[g.id].toLocaleString() : '…'}
              </p>
              <div class="flex gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    sound.tap();
                    setBoardGame(g.id);
                    setBoardOpen(true);
                  }}
                  class="rounded-full border-2 bg-[#FFE9A6] px-3 py-1.5 text-[11px] font-black active:scale-95"
                  style={{ borderColor: INK }}
                >
                  🏆 Top 10
                </button>
                <button
                  type="button"
                  disabled={loadingGame !== null}
                  onClick={() => void play(g.id)}
                  class="rounded-full border-2 px-4 py-1.5 text-[12px] font-black text-white active:scale-95 disabled:opacity-60"
                  style={{ borderColor: INK, background: g.accent }}
                >
                  {loadingGame === g.id ? 'Loading…' : 'Play'}
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Top 10 Leaderboard Popup Modal */}
      {boardOpen && (
        <div
          class="fixed inset-0 z-[58] flex items-center justify-center bg-[#2d2424]/70 px-4 py-6"
          onClick={() => setBoardOpen(false)}
        >
          <div
            class="flex max-h-full w-full max-w-[380px] flex-col rounded-2xl border-[2.5px] bg-[#FFFDF8] p-4 shadow-2xl"
            style={{ borderColor: INK }}
            onClick={(e) => e.stopPropagation()}
          >
            <div class="mb-2.5 flex items-center justify-between">
              <h3 class="text-[15px] font-black text-[#3A1F0D]">
                🏆 Top 10 — {GAMES.find((g) => g.id === boardGame)?.name}
              </h3>
              <button
                type="button"
                onClick={() => {
                  sound.tap();
                  setBoardOpen(false);
                }}
                class="flex h-8 w-8 items-center justify-center rounded-full border-2 border-[#2d2424] bg-white text-[14px] font-black active:scale-90"
                aria-label="Close Top 10"
              >
                ×
              </button>
            </div>
            <div class="mb-3 flex gap-1 overflow-x-auto pb-1">
              {GAMES.map((g) => (
                <button
                  key={g.id}
                  type="button"
                  onClick={() => {
                    sound.tap();
                    setBoardGame(g.id);
                  }}
                  class={`shrink-0 rounded-full border-2 px-3 py-1 text-[11px] font-black active:scale-95 ${
                    boardGame === g.id ? 'text-white' : 'bg-white text-[#6B4A2B]'
                  }`}
                  style={{ borderColor: INK, background: boardGame === g.id ? g.accent : undefined }}
                >
                  {g.name}
                </button>
              ))}
            </div>
            <div class="scroll-y min-h-0 flex-1">
              <Leaderboard key={boardGame} gameId={boardGame} uid={user.uid} />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
