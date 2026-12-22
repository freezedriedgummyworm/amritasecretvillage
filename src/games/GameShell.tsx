import type { ComponentChildren } from 'preact';
import { useState } from 'preact/hooks';
import { sound } from '../audio/soundEngine';
import { hapticTap, setHapticsEnabled } from '../utils/haptics';
import { useBackClose } from './useBackClose';
import type { RunResult } from './types';

interface GameShellProps {
  title: string;
  accent: string;
  score: number;
  personalBest: number;
  /** Optional extra HUD content (hearts, combo, etc.) */
  hud?: ComponentChildren;
  paused: boolean;
  onTogglePause: () => void;
  onExit: () => void;
  onQuitAndSave?: () => void;
  /** Non-null once the run has ended. 'saving' while the score is being persisted. */
  gameOver: null | { result: RunResult | 'saving' };
  finalScore?: number;
  onReplay: () => void;
  children: ComponentChildren;
}

/** Shared chrome for all arcade games: HUD, pause/quit&save, mute, score summary, Android Back. */
export function GameShell({
  title,
  accent,
  score,
  personalBest,
  hud,
  paused,
  onTogglePause,
  onExit,
  onQuitAndSave,
  gameOver,
  finalScore,
  onReplay,
  children,
}: GameShellProps) {
  const [muted, setMuted] = useState(sound.isMuted());
  const [confirmQuit, setConfirmQuit] = useState(false);

  // Android Back while playing opens Quit & Save confirmation; when gameOver is showing, Back exits to Games Zone
  useBackClose(() => {
    if (gameOver) {
      onExit();
    } else if (!confirmQuit) {
      if (!paused) onTogglePause();
      setConfirmQuit(true);
    } else {
      setConfirmQuit(false);
    }
  });

  const toggleMute = () => {
    const next = !muted;
    setMuted(next);
    sound.setMuted(next);
    setHapticsEnabled(!next);
    if (!next) {
      sound.unlock();
      sound.tap();
      hapticTap();
    }
  };

  const handleOpenQuit = () => {
    sound.tap();
    hapticTap();
    if (!paused) onTogglePause();
    setConfirmQuit(true);
  };

  const handleConfirmSaveQuit = () => {
    setConfirmQuit(false);
    if (onQuitAndSave) {
      onQuitAndSave();
    } else {
      onExit();
    }
  };

  const best = Math.max(personalBest, score);
  const shownScore = finalScore ?? score;

  return (
    <div class="absolute inset-0 z-[60] flex flex-col bg-[#FFF6E0] text-bark safe-pt safe-pb">
      <div class="flex items-center justify-between gap-2 border-b-2 border-[#2d2424] bg-white px-3 py-2">
        <button
          type="button"
          onClick={handleOpenQuit}
          class="flex h-9 items-center gap-1 rounded-full border-2 border-[#2d2424] bg-[#FFE8A3] px-3 text-[11.5px] font-black active:scale-95"
          aria-label="Quit and Save Score"
        >
          💾 Quit &amp; Save
        </button>
        <div class="min-w-0 flex-1 text-center">
          <p class="truncate text-[11px] font-black uppercase tracking-wider" style={{ color: accent }}>
            {title}
          </p>
          <p class="text-[18px] font-black leading-none text-bark">{score}</p>
          <p class="text-[9.5px] font-bold text-bark-soft">Best {best}</p>
        </div>
        <div class="flex items-center gap-1.5">
          {hud}
          <button
            type="button"
            onClick={toggleMute}
            class="flex h-9 w-9 items-center justify-center rounded-full border-2 border-[#2d2424] bg-white text-[15px] active:scale-95"
            aria-label={muted ? 'Unmute sound and haptics' : 'Mute sound and haptics'}
          >
            {muted ? '🔇' : '🔊'}
          </button>
          <button
            type="button"
            onClick={onTogglePause}
            disabled={Boolean(gameOver)}
            class="flex h-9 w-9 items-center justify-center rounded-full border-2 border-[#2d2424] bg-white text-[14px] font-black active:scale-95 disabled:opacity-40"
            aria-label={paused ? 'Resume' : 'Pause'}
          >
            {paused ? '▶' : '⏸'}
          </button>
        </div>
      </div>

      {/* Play area: touch-action none so swipes/drags never scroll or zoom the page */}
      <div class="relative min-h-0 flex-1 overflow-hidden" style={{ touchAction: 'none' }}>
        {children}

        {paused && !gameOver && !confirmQuit && (
          <div class="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-[#2d2424]/70">
            <p class="text-[22px] font-black text-white">Paused</p>
            <button
              type="button"
              onClick={onTogglePause}
              class="btn-golden rounded-2xl px-8 py-3 text-[15px] font-extrabold text-white"
            >
              ▶ Resume
            </button>
            {onQuitAndSave && (
              <button
                type="button"
                onClick={handleConfirmSaveQuit}
                class="rounded-2xl border-2 border-[#2d2424] bg-[#FFE8A3] px-6 py-2.5 text-[13.5px] font-black text-bark active:scale-95"
              >
                💾 Quit &amp; Save Score ({score})
              </button>
            )}
            <button
              type="button"
              onClick={onExit}
              class="rounded-2xl border-2 border-white/70 px-6 py-2 text-[12.5px] font-extrabold text-white"
            >
              Discard &amp; Exit
            </button>
          </div>
        )}

        {confirmQuit && !gameOver && (
          <div class="absolute inset-0 flex items-center justify-center bg-[#2d2424]/75 px-6">
            <div class="parchment-note w-full max-w-[300px] rounded-2xl border-2 border-[#2d2424] px-5 py-5 text-center">
              <p class="text-[15px] font-black text-bark">Quit &amp; Save Score?</p>
              <p class="mt-1 text-[12px] font-bold text-bark-soft">
                Current score: <span class="font-black text-bark">{score}</span>
              </p>
              <div class="mt-4 flex flex-col gap-2">
                <button
                  type="button"
                  onClick={handleConfirmSaveQuit}
                  class="btn-golden w-full rounded-2xl py-2.5 text-[14px] font-extrabold text-white"
                >
                  💾 Save &amp; Quit
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setConfirmQuit(false);
                    if (paused) onTogglePause();
                  }}
                  class="w-full rounded-2xl border border-[#D4B98C] bg-white py-2 text-[13px] font-extrabold text-bark"
                >
                  Keep Playing
                </button>
                <button
                  type="button"
                  onClick={onExit}
                  class="text-[11.5px] font-bold text-[#A53127] underline"
                >
                  Discard &amp; Exit
                </button>
              </div>
            </div>
          </div>
        )}

        {gameOver && (
          <div class="absolute inset-0 flex items-center justify-center bg-[#2d2424]/75 px-6">
            <div class="parchment-note w-full max-w-[300px] rounded-2xl px-5 py-5 text-center">
              <p class="text-[12px] font-black uppercase tracking-wider text-[#A56F26]">
                {shownScore === 0
                  ? 'Run ended — score 0'
                  : gameOver.result === 'saving'
                  ? 'Saving Score…'
                  : 'Score Saved!'}
              </p>
              <p class="mt-1 text-[38px] font-black leading-none text-bark">{shownScore}</p>
              {gameOver.result === 'saving' ? (
                <p class="mt-2 text-[12px] font-bold text-bark-soft">Updating live scoreboard…</p>
              ) : (
                <div class="mt-2 space-y-0.5 text-[12px] font-bold text-bark-soft">
                  {gameOver.result.isNewBest && (
                    <p class="text-[13px] font-black text-[#C24C0D]">🏆 New personal best!</p>
                  )}
                  <p>Personal best: {gameOver.result.best}</p>
                  {gameOver.result.rank && (
                    <p class="text-[#8A5BD6]">Live Leaderboard Rank: #{gameOver.result.rank}</p>
                  )}
                  <p>
                    {shownScore === 0
                      ? 'Score 0 was not added to the leaderboard.'
                      : gameOver.result.coinsEarned > 0
                      ? `+${gameOver.result.coinsEarned} Village Coins 🪙`
                      : 'Daily coin cap reached — scores still count!'}
                  </p>
                  {gameOver.result.saveFailed && (
                    <p class="text-[#A53127]">Couldn’t save to the leaderboard (check connection).</p>
                  )}
                </div>
              )}
              <div class="mt-4 flex flex-col gap-2">
                <button
                  type="button"
                  onClick={onReplay}
                  disabled={gameOver.result === 'saving'}
                  class="btn-golden w-full rounded-2xl py-3 text-[15px] font-extrabold text-white disabled:opacity-60"
                >
                  🔁 Play Again
                </button>
                <button
                  type="button"
                  onClick={onExit}
                  class="w-full rounded-2xl border border-[#D4B98C] bg-white py-2.5 text-[13px] font-extrabold text-bark"
                >
                  Back to Games Zone
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
