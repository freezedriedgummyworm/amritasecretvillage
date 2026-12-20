import type { FruitId, PaletteDef } from '../types';
import { getPalette } from '../data/fruits';

interface FruitAvatarProps {
  fruitId: FruitId;
  paletteId: string;
  size?: number;
  className?: string;
  withCrown?: boolean;
  muted?: boolean;
}

function CuteFace({ cx = 32, cy = 35, stroke = '#3E2517', scale = 1 }: { cx?: number; cy?: number; stroke?: string; scale?: number }) {
  return (
    <g transform={`translate(${cx}, ${cy}) scale(${scale})`}>
      <circle cx="-6.5" cy="-1.5" r="2" fill={stroke} />
      <circle cx="6.5" cy="-1.5" r="2" fill={stroke} />
      <circle cx="-5.8" cy="-2.2" r="0.7" fill="#FFFFFF" />
      <circle cx="7.2" cy="-2.2" r="0.7" fill="#FFFFFF" />
      <ellipse cx="-10" cy="2.2" rx="2.6" ry="1.4" fill="#FF8FA3" opacity="0.55" />
      <ellipse cx="10" cy="2.2" rx="2.6" ry="1.4" fill="#FF8FA3" opacity="0.55" />
      <path d="M -3.5 1.8 Q 0 5.2 3.5 1.8" fill="none" stroke={stroke} stroke-width="1.8" stroke-linecap="round" />
    </g>
  );
}

export function FruitShape({ fruitId, p }: { fruitId: FruitId; p: PaletteDef }) {
  switch (fruitId) {
    case 'mango':
      return (
        <g>
          <path d="M32 14 C32 9 35 7 37 8" stroke="#6B4423" stroke-width="2.4" fill="none" stroke-linecap="round" />
          <path d="M34 11 C40 6 47 8 46 14 C41 16 36 15 34 11 Z" fill="#5EA848" stroke={p.stroke} stroke-width="1.8" stroke-linejoin="round" />
          <path d="M30 14 C44 13 51 24 47 38 C43 50 31 54 22 49 C14 44 13 31 19 21 C22 16 26 14 30 14 Z" fill={p.fill} stroke={p.stroke} stroke-width="2.2" />
          <path d="M22 25 C24 19 30 17 34 18" stroke={p.highlight} stroke-width="3" fill="none" stroke-linecap="round" opacity="0.75" />
          <CuteFace cx={32} cy={35} stroke={p.stroke} />
        </g>
      );
    case 'strawberry':
      return (
        <g>
          <path d="M18 22 C16 33 24 51 32 53 C40 51 48 33 46 22 C44 16 20 16 18 22 Z" fill={p.fill} stroke={p.stroke} stroke-width="2.2" />
          <path d="M20 20 L25 14 L32 19 L39 14 L44 20 L37 22 L32 18 L27 22 Z" fill="#56A94A" stroke={p.stroke} stroke-width="1.8" stroke-linejoin="round" />
          <circle cx="23" cy="30" r="1.2" fill={p.highlight} />
          <circle cx="41" cy="30" r="1.2" fill={p.highlight} />
          <circle cx="26" cy="43" r="1.2" fill={p.highlight} />
          <circle cx="38" cy="43" r="1.2" fill={p.highlight} />
          <CuteFace cx={32} cy={34} stroke={p.stroke} scale={0.92} />
        </g>
      );
    case 'lychee':
      return (
        <g>
          <circle cx="32" cy="34" r="18" fill={p.fill} stroke={p.stroke} stroke-width="2.2" />
          <path d="M32 16 L32 10" stroke="#6B4423" stroke-width="2.2" stroke-linecap="round" />
          <circle cx="21" cy="26" r="1.5" fill={p.shade} opacity="0.55" />
          <circle cx="43" cy="27" r="1.5" fill={p.shade} opacity="0.55" />
          <circle cx="22" cy="43" r="1.5" fill={p.shade} opacity="0.55" />
          <circle cx="42" cy="42" r="1.5" fill={p.shade} opacity="0.55" />
          <path d="M22 23 C25 19 30 18 33 19" stroke={p.highlight} stroke-width="2.8" fill="none" stroke-linecap="round" opacity="0.7" />
          <CuteFace cx={32} cy={35} stroke={p.stroke} />
        </g>
      );
    case 'watermelon':
      return (
        <g>
          <path d="M12 28 A20 20 0 0 0 52 28 Z" fill="#46994A" stroke={p.stroke} stroke-width="2.2" stroke-linejoin="round" />
          <path d="M15 28 A17 17 0 0 0 49 28 Z" fill="#E8F5DF" />
          <path d="M17.5 28 A14.5 14.5 0 0 0 46.5 28 Z" fill={p.fill} stroke={p.stroke} stroke-width="1.6" />
          <circle cx="24" cy="33" r="1.3" fill={p.stroke} />
          <circle cx="40" cy="33" r="1.3" fill={p.stroke} />
          <CuteFace cx={32} cy={36} stroke={p.stroke} scale={0.85} />
        </g>
      );
    case 'dragonfruit':
      return (
        <g>
          <path d="M32 10 L35 16 L44 13 L41 21 L49 25 L43 32 L46 43 L38 45 L32 53 L26 45 L18 43 L21 32 L15 25 L23 21 L20 13 L29 16 Z" fill={p.fill} stroke={p.stroke} stroke-width="2.1" stroke-linejoin="round" />
          <ellipse cx="32" cy="34" rx="12" ry="14" fill="#FFFDF9" stroke={p.stroke} stroke-width="1.6" />
          <circle cx="24" cy="28" r="1" fill="#2E2623" />
          <circle cx="40" cy="29" r="1" fill="#2E2623" />
          <circle cx="26" cy="42" r="1" fill="#2E2623" />
          <circle cx="38" cy="42" r="1" fill="#2E2623" />
          <CuteFace cx={32} cy={34} stroke={p.stroke} scale={0.84} />
        </g>
      );
    case 'avocado':
      return (
        <g>
          <path d="M32 11 C40 11 43 20 46 28 C50 39 45 52 32 52 C19 52 14 39 18 28 C21 20 24 11 32 11 Z" fill="#4E7D38" stroke={p.stroke} stroke-width="2.2" />
          <path d="M32 15 C38 15 40 22 43 29 C46 38 42 48 32 48 C22 48 18 38 21 29 C24 22 26 15 32 15 Z" fill={p.fill} />
          <circle cx="32" cy="39" r="7.5" fill="#7D4A2A" stroke={p.stroke} stroke-width="1.8" />
          <circle cx="29.5" cy="36.5" r="2" fill="#B67B52" opacity="0.65" />
          <CuteFace cx={32} cy={27} stroke={p.stroke} scale={0.82} />
        </g>
      );
    case 'pineapple':
      return (
        <g>
          <path d="M24 22 L20 11 L28 18 L32 8 L36 18 L44 11 L40 22 Z" fill="#4DA247" stroke={p.stroke} stroke-width="1.9" stroke-linejoin="round" />
          <ellipse cx="32" cy="37" rx="15" ry="16" fill={p.fill} stroke={p.stroke} stroke-width="2.2" />
          <path d="M21 29 L43 45 M43 29 L21 45" stroke={p.shade} stroke-width="1.3" opacity="0.45" />
          <CuteFace cx={32} cy={36} stroke={p.stroke} scale={0.92} />
        </g>
      );
    case 'blueberry':
      return (
        <g>
          <circle cx="32" cy="35" r="17" fill={p.fill} stroke={p.stroke} stroke-width="2.2" />
          <path d="M25 19 L28 15 L32 18 L36 15 L39 19 L35 22 L29 22 Z" fill={p.shade} stroke={p.stroke} stroke-width="1.6" stroke-linejoin="round" />
          <path d="M22 26 C24 22 28 21 30 22" stroke={p.highlight} stroke-width="2.6" fill="none" stroke-linecap="round" opacity="0.7" />
          <CuteFace cx={32} cy={36} stroke={p.stroke} />
        </g>
      );
    case 'kiwi':
      return (
        <g>
          <circle cx="32" cy="34" r="18" fill="#8C603A" stroke={p.stroke} stroke-width="2.2" />
          <circle cx="32" cy="34" r="14.5" fill={p.fill} />
          <ellipse cx="32" cy="34" rx="5.5" ry="6.5" fill="#F2F8D9" />
          <circle cx="22" cy="31" r="1" fill={p.stroke} />
          <circle cx="42" cy="31" r="1" fill={p.stroke} />
          <circle cx="24" cy="42" r="1" fill={p.stroke} />
          <circle cx="40" cy="42" r="1" fill={p.stroke} />
          <CuteFace cx={32} cy={34} stroke={p.stroke} scale={0.85} />
        </g>
      );
    case 'peach':
      return (
        <g>
          <path d="M32 17 C24 11 13 18 15 33 C17 45 27 52 32 51 C37 52 47 45 49 33 C51 18 40 11 32 17 Z" fill={p.fill} stroke={p.stroke} stroke-width="2.2" />
          <path d="M32 16 C37 9 43 10 43 15 C39 17 35 17 32 16 Z" fill="#5DA84B" stroke={p.stroke} stroke-width="1.6" />
          <path d="M22 25 C24 20 27 19 29 20" stroke={p.highlight} stroke-width="2.6" fill="none" stroke-linecap="round" opacity="0.7" />
          <CuteFace cx={32} cy={34} stroke={p.stroke} />
        </g>
      );
    case 'orange':
      return (
        <g>
          <circle cx="32" cy="35" r="17.5" fill={p.fill} stroke={p.stroke} stroke-width="2.2" />
          <path d="M32 17 L32 11" stroke="#6B4423" stroke-width="2.2" stroke-linecap="round" />
          <path d="M32 14 C38 9 45 11 43 16 C39 17 35 16 32 14 Z" fill="#56A846" stroke={p.stroke} stroke-width="1.6" />
          <circle cx="22" cy="27" r="1.2" fill={p.highlight} opacity="0.75" />
          <CuteFace cx={32} cy={36} stroke={p.stroke} />
        </g>
      );
    case 'cherry':
      return (
        <g>
          <path d="M23 32 C24 20 31 15 32 12 C34 16 40 20 41 32" fill="none" stroke="#4F8E3E" stroke-width="2.2" stroke-linecap="round" />
          <path d="M32 12 C37 8 43 9 42 14 C38 15 35 14 32 12 Z" fill="#5CA84A" stroke={p.stroke} stroke-width="1.5" />
          <circle cx="22" cy="39" r="11" fill={p.fill} stroke={p.stroke} stroke-width="2.1" />
          <circle cx="42" cy="39" r="11" fill={p.fill} stroke={p.stroke} stroke-width="2.1" />
          <CuteFace cx={22} cy={40} stroke={p.stroke} scale={0.62} />
          <CuteFace cx={42} cy={40} stroke={p.stroke} scale={0.62} />
        </g>
      );
    case 'guava':
      return (
        <g>
          <path d="M32 16 C43 16 49 25 48 36 C47 47 39 52 32 52 C25 52 17 47 16 36 C15 25 21 16 32 16 Z" fill={p.fill} stroke={p.stroke} stroke-width="2.2" />
          <path d="M32 16 L32 10" stroke="#6B4423" stroke-width="2.2" stroke-linecap="round" />
          <path d="M32 13 C27 8 21 10 22 14 C26 16 30 15 32 13 Z" fill="#4E9644" stroke={p.stroke} stroke-width="1.6" />
          <ellipse cx="32" cy="35" rx="10" ry="8" fill="#FFB8C4" opacity="0.28" />
          <CuteFace cx={32} cy={35} stroke={p.stroke} />
        </g>
      );
    case 'apple':
      return (
        <g>
          <path d="M32 18 C25 13 14 18 15 33 C16 45 24 52 32 50 C40 52 48 45 49 33 C50 18 39 13 32 18 Z" fill={p.fill} stroke={p.stroke} stroke-width="2.2" />
          <path d="M32 18 C32 12 34 9 36 10" stroke="#6B4423" stroke-width="2.4" fill="none" stroke-linecap="round" />
          <path d="M33 13 C38 8 44 10 43 15 C39 16 35 15 33 13 Z" fill="#5DA84B" stroke={p.stroke} stroke-width="1.6" />
          <path d="M21 26 C22 22 25 20 28 21" stroke={p.highlight} stroke-width="2.8" fill="none" stroke-linecap="round" opacity="0.72" />
          <CuteFace cx={32} cy={35} stroke={p.stroke} />
        </g>
      );
    case 'grapes':
      return (
        <g>
          <path d="M32 17 L32 11" stroke="#6B4423" stroke-width="2.2" stroke-linecap="round" />
          <path d="M32 14 C38 9 44 11 43 16 C39 17 35 16 32 14 Z" fill="#54A246" stroke={p.stroke} stroke-width="1.6" />
          <circle cx="24" cy="24" r="7.5" fill={p.fill} stroke={p.stroke} stroke-width="2" />
          <circle cx="32" cy="24" r="7.5" fill={p.fill} stroke={p.stroke} stroke-width="2" />
          <circle cx="40" cy="24" r="7.5" fill={p.fill} stroke={p.stroke} stroke-width="2" />
          <circle cx="27" cy="34" r="7.8" fill={p.fill} stroke={p.stroke} stroke-width="2" />
          <circle cx="37" cy="34" r="7.8" fill={p.fill} stroke={p.stroke} stroke-width="2" />
          <circle cx="32" cy="44" r="8" fill={p.fill} stroke={p.stroke} stroke-width="2" />
          <CuteFace cx={32} cy={33} stroke={p.stroke} scale={0.86} />
        </g>
      );
    case 'banana':
      return (
        <g>
          <path d="M36 12 C46 21 48 40 34 50 C24 57 14 52 14 45 C14 42 18 40 21 40 C30 39 36 29 33 17 C32 13 34 11 36 12 Z" fill={p.fill} stroke={p.stroke} stroke-width="2.2" stroke-linejoin="round" />
          <path d="M35 12 L33 9" stroke="#6B4423" stroke-width="2.6" stroke-linecap="round" />
          <CuteFace cx={31} cy={37} stroke={p.stroke} scale={0.82} />
        </g>
      );
    case 'papaya':
      return (
        <g>
          <path d="M32 12 C41 12 49 23 47 38 C45 48 39 53 32 53 C25 53 19 48 17 38 C15 23 23 12 32 12 Z" fill="#599B44" stroke={p.stroke} stroke-width="2.2" />
          <path d="M32 16 C39 16 44 25 43 37 C42 45 37 49 32 49 C27 49 22 45 21 37 C20 25 25 16 32 16 Z" fill={p.fill} />
          <circle cx="32" cy="44" r="1.4" fill="#2E2522" />
          <circle cx="28" cy="42" r="1.2" fill="#2E2522" />
          <circle cx="36" cy="42" r="1.2" fill="#2E2522" />
          <CuteFace cx={32} cy={31} stroke={p.stroke} scale={0.86} />
        </g>
      );
    case 'coconut':
      return (
        <g>
          <circle cx="32" cy="34" r="18" fill={p.fill} stroke={p.stroke} stroke-width="2.2" />
          <circle cx="26" cy="24" r="2.2" fill={p.shade} />
          <circle cx="38" cy="24" r="2.2" fill={p.shade} />
          <path d="M22 28 C25 25 39 25 42 28" stroke={p.highlight} stroke-width="2" fill="none" opacity="0.4" />
          <CuteFace cx={32} cy={37} stroke={p.stroke} />
        </g>
      );
    case 'pomegranate':
      return (
        <g>
          <path d="M26 16 L24 9 L29 13 L32 8 L35 13 L40 9 L38 16 Z" fill={p.fill} stroke={p.stroke} stroke-width="1.8" stroke-linejoin="round" />
          <path d="M32 16 C43 16 50 24 49 36 C48 47 40 53 32 52 C24 53 16 47 15 36 C14 24 21 16 32 16 Z" fill={p.fill} stroke={p.stroke} stroke-width="2.2" />
          <path d="M22 25 C24 21 28 20 31 21" stroke={p.highlight} stroke-width="2.6" fill="none" stroke-linecap="round" opacity="0.6" />
          <CuteFace cx={32} cy={36} stroke={p.stroke} />
        </g>
      );
    case 'lemon':
      return (
        <g>
          <path d="M12 34 C14 22 22 18 32 18 C42 18 50 22 52 34 C50 46 42 50 32 50 C22 50 14 46 12 34 Z" fill={p.fill} stroke={p.stroke} stroke-width="2.2" />
          <circle cx="11" cy="34" r="3" fill={p.fill} stroke={p.stroke} stroke-width="2" />
          <circle cx="53" cy="34" r="3" fill={p.fill} stroke={p.stroke} stroke-width="2" />
          <path d="M22 25 C26 22 33 21 38 22" stroke={p.highlight} stroke-width="2.6" fill="none" stroke-linecap="round" opacity="0.72" />
          <CuteFace cx={32} cy={35} stroke={p.stroke} />
        </g>
      );
    case 'plum':
      return (
        <g>
          <ellipse cx="32" cy="35" rx="16.5" ry="17.5" fill={p.fill} stroke={p.stroke} stroke-width="2.2" />
          <path d="M32 17 L33 11" stroke="#6B4423" stroke-width="2.2" stroke-linecap="round" />
          <path d="M33 13 C39 9 44 12 42 16 C38 17 35 16 33 13 Z" fill="#5EA648" stroke={p.stroke} stroke-width="1.6" />
          <CuteFace cx={32} cy={36} stroke={p.stroke} />
        </g>
      );
    case 'pear':
      return (
        <g>
          <path d="M32 13 C38 13 40 20 42 26 C46 32 50 38 46 46 C42 53 22 53 18 46 C14 38 18 32 22 26 C24 20 26 13 32 13 Z" fill={p.fill} stroke={p.stroke} stroke-width="2.2" />
          <path d="M32 13 L33 8" stroke="#6B4423" stroke-width="2.2" stroke-linecap="round" />
          <CuteFace cx={32} cy={38} stroke={p.stroke} />
        </g>
      );
    case 'passionfruit':
      return (
        <g>
          <ellipse cx="32" cy="35" rx="17" ry="16.5" fill={p.fill} stroke={p.stroke} stroke-width="2.2" />
          <circle cx="22" cy="28" r="1.4" fill={p.highlight} opacity="0.7" />
          <circle cx="42" cy="28" r="1.4" fill={p.highlight} opacity="0.7" />
          <circle cx="24" cy="43" r="1.2" fill={p.highlight} opacity="0.5" />
          <circle cx="40" cy="43" r="1.2" fill={p.highlight} opacity="0.5" />
          <CuteFace cx={32} cy={35} stroke={p.stroke} />
        </g>
      );
    case 'jackfruit':
      return (
        <g>
          <ellipse cx="32" cy="35" rx="17" ry="18" fill={p.fill} stroke={p.stroke} stroke-width="2.2" stroke-dasharray="4 2" />
          <ellipse cx="32" cy="35" rx="14.5" ry="15.5" fill={p.fill} />
          <path d="M32 17 L32 11" stroke="#6B4423" stroke-width="2.8" stroke-linecap="round" />
          <circle cx="23" cy="26" r="1.4" fill={p.shade} opacity="0.55" />
          <circle cx="41" cy="26" r="1.4" fill={p.shade} opacity="0.55" />
          <CuteFace cx={32} cy={36} stroke={p.stroke} />
        </g>
      );
    case 'fig':
    default:
      return (
        <g>
          <path d="M32 13 C36 13 39 20 43 26 C49 34 48 47 38 51 C34 53 30 53 26 51 C16 47 15 34 21 26 C25 20 28 13 32 13 Z" fill={p.fill} stroke={p.stroke} stroke-width="2.2" />
          <path d="M32 13 L32 9" stroke="#6B4423" stroke-width="2.2" stroke-linecap="round" />
          <path d="M23 29 C25 25 28 24 30 25" stroke={p.highlight} stroke-width="2.2" fill="none" stroke-linecap="round" opacity="0.6" />
          <CuteFace cx={32} cy={38} stroke={p.stroke} />
        </g>
      );
  }
}

export function FruitAvatar({
  fruitId,
  paletteId,
  size = 56,
  className = '',
  withCrown = false,
  muted = false,
}: FruitAvatarProps) {
  const palette = getPalette(paletteId);

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      class={className}
      style={muted ? { opacity: 0.42, filter: 'grayscale(0.9)' } : undefined}
      aria-label={`${palette.name} ${fruitId}`}
    >
      <ellipse cx="32" cy="56" rx="14" ry="4" fill="#4B2E1E" opacity="0.14" />
      <FruitShape fruitId={fruitId} p={palette} />
      {withCrown && (
        <g transform="translate(18, -1) rotate(-8, 14, 10)">
          <path
            d="M3 16 L1 5 L9 11 L14 2 L19 11 L27 5 L25 16 Z"
            fill="#FFD447"
            stroke="#8C5905"
            stroke-width="1.8"
            stroke-linejoin="round"
          />
          <circle cx="14" cy="11.5" r="2" fill="#E83E8C" />
        </g>
      )}
    </svg>
  );
}
