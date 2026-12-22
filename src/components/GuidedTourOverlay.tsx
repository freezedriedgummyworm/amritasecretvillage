import { useEffect, useState } from 'preact/hooks';
import { sound } from '../audio/soundEngine';
import { hapticSuccess, hapticTap } from '../utils/haptics';

export interface TourStep {
  id: string;
  selector: string;
  title: string;
  body: string;
  onEnter?: () => void;
}

interface GuidedTourOverlayProps {
  steps: TourStep[];
  onFinish: () => void;
}

interface Rect {
  left: number;
  top: number;
  width: number;
  height: number;
}

export function GuidedTourOverlay({ steps, onFinish }: GuidedTourOverlayProps) {
  const [idx, setIdx] = useState(0);
  const [rect, setRect] = useState<Rect | null>(null);

  const step = steps[idx];

  useEffect(() => {
    if (!step) return;
    step.onEnter?.();
    const measure = () => {
      const el = document.querySelector(step.selector);
      if (!el) {
        setRect(null);
        return;
      }
      const r = el.getBoundingClientRect();
      setRect({ left: r.left, top: r.top, width: r.width, height: r.height });
    };
    const t = window.setTimeout(measure, 120);
    window.addEventListener('resize', measure);
    return () => {
      window.clearTimeout(t);
      window.removeEventListener('resize', measure);
    };
  }, [idx, step?.selector]);

  if (!step) return null;

  const isLast = idx === steps.length - 1;
  const cx = rect ? rect.left + rect.width / 2 : window.innerWidth / 2;
  const cy = rect ? rect.top + rect.height / 2 : window.innerHeight / 2;
  const targetNearBottom = cy > window.innerHeight * 0.58;

  const handleNext = () => {
    sound.tap();
    hapticTap();
    if (isLast) {
      sound.claimFanfare();
      hapticSuccess();
      onFinish();
    } else {
      setIdx((i) => i + 1);
    }
  };

  return (
    <div class="fixed inset-0 z-[90] overflow-hidden">
      {/* Dim only outside the spotlight cutout so the target element stays bright and clear */}
      {!rect && <div class="absolute inset-0 bg-[#1B1310]/72" />}

      {/* Spotlight cutout + crisp gold border */}
      {rect && (
        <div
          class="pointer-events-none fixed rounded-2xl border-[3px] border-[#FFD23F] transition-all duration-200"
          style={{
            left: `${Math.max(4, rect.left - 6)}px`,
            top: `${Math.max(4, rect.top - 6)}px`,
            width: `${rect.width + 12}px`,
            height: `${rect.height + 12}px`,
            boxShadow: '0 0 0 9999px rgba(27, 19, 16, 0.72), inset 0 0 0 2px rgba(255, 255, 255, 0.35)',
          }}
        />
      )}

      {/* Bouncing hand-drawn SVG arrow pointing at the target */}
      {rect && (
        <div
          class="pointer-events-none fixed z-10 animate-bounce"
          style={{
            left: `${Math.min(window.innerWidth - 44, Math.max(12, cx - 18))}px`,
            top: targetNearBottom
              ? `${Math.max(12, rect.top - 48)}px`
              : `${Math.min(window.innerHeight - 52, rect.top + rect.height + 8)}px`,
          }}
        >
          <svg
            width="36"
            height="36"
            viewBox="0 0 36 36"
            style={{ transform: targetNearBottom ? 'rotate(180deg)' : 'none' }}
          >
            <path
              d="M18 4 L18 28 M9 14 L18 4 L27 14"
              fill="none"
              stroke="#2d2424"
              stroke-width="7"
              stroke-linecap="round"
              stroke-linejoin="round"
            />
            <path
              d="M18 4 L18 28 M9 14 L18 4 L27 14"
              fill="none"
              stroke="#FFD23F"
              stroke-width="3.8"
              stroke-linecap="round"
              stroke-linejoin="round"
            />
          </svg>
        </div>
      )}

      {/* Tooltip Card */}
      <div
        class="fixed left-1/2 z-20 w-[calc(100%-32px)] max-w-[340px] -translate-x-1/2"
        style={{
          top: targetNearBottom ? '18%' : undefined,
          bottom: targetNearBottom ? undefined : '16%',
        }}
      >
        <div class="parchment-note rounded-2xl border-2 border-[#2d2424] bg-[#FFF8E8] px-4 py-3.5 text-bark shadow-2xl">
          <div class="flex items-center justify-between">
            <span class="rounded-full bg-[#FFE8A3] px-2.5 py-0.5 text-[10px] font-black text-[#8A4B0F]">
              Tour {idx + 1} / {steps.length}
            </span>
            <button
              type="button"
              onClick={() => {
                sound.tap();
                onFinish();
              }}
              class="text-[11px] font-extrabold text-bark-soft underline"
            >
              Skip Tour
            </button>
          </div>

          <h3 class="mt-2 text-[15.5px] font-extrabold text-bark">{step.title}</h3>
          <p class="mt-1 text-[12px] leading-snug text-bark-soft">{step.body}</p>

          <div class="mt-3 flex items-center justify-between gap-2">
            <button
              type="button"
              disabled={idx === 0}
              onClick={() => {
                sound.tap();
                setIdx((i) => Math.max(0, i - 1));
              }}
              class="rounded-xl border border-[#D4B98C] bg-white px-4 py-2 text-[12px] font-extrabold text-bark disabled:opacity-40"
            >
              ← Back
            </button>
            <button
              type="button"
              onClick={handleNext}
              class="btn-golden flex-1 rounded-xl px-4 py-2 text-[12.5px] font-extrabold text-white"
            >
              {isLast ? 'Finish Tour ✓' : `Next (${idx + 1}/${steps.length}) →`}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
