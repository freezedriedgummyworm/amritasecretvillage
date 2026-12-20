import { useId } from 'preact/hooks';
import { FruitShape } from './FruitAvatar';
import { getPalette } from '../data/fruits';
import type { FruitId } from '../types';

interface AdminAvatarProps {
  fruitId: FruitId;
  paletteId: string;
  /** Width in px; height scales to fit the huge crown. */
  size?: number;
  className?: string;
}

function Sparkle({ x, y, s = 1, delay = 0 }: { x: number; y: number; s?: number; delay?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <path
        class="anim-twinkle"
        style={{ animationDelay: `${delay}s` }}
        d="M0 -4 L1.1 -1.1 L4 0 L1.1 1.1 L0 4 L-1.1 1.1 L-4 0 L-1.1 -1.1 Z"
        fill="#FFF7C2"
        stroke="#E8A90C"
        stroke-width="0.5"
      />
    </g>
  );
}

/** DA ADMIN: the admin's fruit wearing a HUGE gleaming golden crown. Pure inline SVG. */
export function AdminAvatar({ fruitId, paletteId, size = 64, className = '' }: AdminAvatarProps) {
  const p = getPalette(paletteId);
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
  const gold = `crownGold${uid}`;
  const halo = `crownHalo${uid}`;

  return (
    <svg
      width={size}
      height={(size * 92) / 64}
      viewBox="0 -28 64 92"
      class={className}
      aria-label="DA ADMIN"
    >
      <defs>
        <linearGradient id={gold} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#FFF4B0" />
          <stop offset="40%" stop-color="#FFD23F" />
          <stop offset="100%" stop-color="#D3920A" />
        </linearGradient>
        <radialGradient id={halo} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stop-color="#FFE680" stop-opacity="0.75" />
          <stop offset="100%" stop-color="#FFE680" stop-opacity="0" />
        </radialGradient>
      </defs>

      {/* Golden halo glow behind the crown */}
      <ellipse cx="32" cy="-6" rx="32" ry="22" fill={`url(#${halo})`} />
      <ellipse cx="32" cy="56" rx="14" ry="4" fill="#4B2E1E" opacity="0.14" />

      <FruitShape fruitId={fruitId} p={p} />

      {/* HUGE crown sitting on the fruit's head */}
      <g>
        <path
          d="M8 17 L3 -15 L17 -1 L24 -24 L32 -7 L40 -24 L47 -1 L61 -15 L56 17 Z"
          fill={`url(#${gold})`}
          stroke="#7A4A04"
          stroke-width="2"
          stroke-linejoin="round"
        />
        <rect x="6.5" y="11" width="51" height="8" rx="3" fill="#F2B517" stroke="#7A4A04" stroke-width="1.8" />
        {/* tip orbs */}
        <circle cx="3" cy="-15" r="2.8" fill="#FFF4B8" stroke="#7A4A04" stroke-width="1.3" />
        <circle cx="24" cy="-24" r="2.8" fill="#FFF4B8" stroke="#7A4A04" stroke-width="1.3" />
        <circle cx="40" cy="-24" r="2.8" fill="#FFF4B8" stroke="#7A4A04" stroke-width="1.3" />
        <circle cx="61" cy="-15" r="2.8" fill="#FFF4B8" stroke="#7A4A04" stroke-width="1.3" />
        {/* gems */}
        <circle cx="32" cy="3" r="4.4" fill="#E83E8C" stroke="#7A1F48" stroke-width="1.3" />
        <circle cx="30.6" cy="1.6" r="1.3" fill="#FFC2DD" />
        <circle cx="17" cy="7" r="2.8" fill="#3FA9F5" stroke="#1C5A85" stroke-width="1.1" />
        <circle cx="47" cy="7" r="2.8" fill="#3CC77A" stroke="#1D6B3F" stroke-width="1.1" />
        <circle cx="14" cy="15" r="1.5" fill="#E83E8C" />
        <circle cx="24" cy="15" r="1.5" fill="#3FA9F5" />
        <circle cx="40" cy="15" r="1.5" fill="#3CC77A" />
        <circle cx="50" cy="15" r="1.5" fill="#E83E8C" />
        {/* gleam */}
        <path d="M12 -4 L10.5 9" stroke="#FFFFFF" stroke-width="2.2" stroke-linecap="round" opacity="0.75" />
        <path d="M26 -14 L25 -6" stroke="#FFFFFF" stroke-width="1.6" stroke-linecap="round" opacity="0.6" />
      </g>

      <Sparkle x={1} y={-24} s={1.1} delay={0} />
      <Sparkle x={62} y={-4} s={0.9} delay={0.6} />
      <Sparkle x={52} y={-26} s={0.7} delay={1.1} />
      <Sparkle x={4} y={4} s={0.6} delay={1.5} />
    </svg>
  );
}

export function MiniCrown({ size = 12 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
      <path
        d="M3 18 L2 6 L8 11 L12 3 L16 11 L22 6 L21 18 Z"
        fill="#FFD23F"
        stroke="#8C5905"
        stroke-width="1.8"
        stroke-linejoin="round"
      />
      <circle cx="12" cy="13" r="1.8" fill="#E83E8C" />
    </svg>
  );
}
