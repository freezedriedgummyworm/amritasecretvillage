import { useEffect, useRef } from 'preact/hooks';

/** Maximum simulated step (seconds). Keeps physics identical on 60 Hz and 120 Hz phones. */
export const MAX_DT = 1 / 30;

/**
 * requestAnimationFrame loop with clamped delta time.
 * `step(dt)` receives seconds (<= MAX_DT). Pauses automatically when `running` is false
 * or the tab/app goes to the background.
 */
export function useGameLoop(step: (dt: number) => void, running: boolean): void {
  const stepRef = useRef(step);
  stepRef.current = step;

  useEffect(() => {
    if (!running) return;
    let raf = 0;
    let last = 0;
    let alive = true;

    const frame = (t: number) => {
      if (!alive) return;
      if (last === 0) last = t;
      const dt = Math.min(MAX_DT, Math.max(0, (t - last) / 1000));
      last = t;
      stepRef.current(dt);
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);

    const onVisibility = () => {
      // Reset the timestamp when returning so no giant step is simulated
      last = 0;
    };
    document.addEventListener('visibilitychange', onVisibility);

    return () => {
      alive = false;
      cancelAnimationFrame(raf);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [running]);
}

/** Sizes a canvas to its container at devicePixelRatio (capped at 2 for 60 fps on low-end phones). */
export function fitCanvas(canvas: HTMLCanvasElement, cssW: number, cssH: number): CanvasRenderingContext2D {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = Math.round(cssW * dpr);
  canvas.height = Math.round(cssH * dpr);
  canvas.style.width = `${cssW}px`;
  canvas.style.height = `${cssH}px`;
  const ctx = canvas.getContext('2d')!;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  return ctx;
}
