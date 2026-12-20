import { useId } from 'preact/hooks';

interface GiantPostboxGroupProps {
  lettersCount?: number;
  adminActive?: boolean;
  onActivate?: () => void;
  idPrefix?: string;
}

/**
 * Giant Hot Pink Postbox rendered as an SVG <g> anchored at ground-contact (0, 0),
 * extending upward to y = -172 (~2.05x the height of a standard 84-unit fruit house).
 */
export function GiantPostboxGroup({
  lettersCount = 104,
  adminActive = true,
  onActivate,
  idPrefix = 'pb',
}: GiantPostboxGroupProps) {
  const bodyGrad = `${idPrefix}-body`;
  const capGrad = `${idPrefix}-cap`;
  const beaconGrad = `${idPrefix}-beacon`;

  return (
    <g
      onClick={onActivate}
      style={{ cursor: onActivate ? 'pointer' : 'default' }}
      aria-label="Giant Hot Pink Postbox"
    >
      <defs>
        <linearGradient id={bodyGrad} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stop-color="#C81263" />
          <stop offset="22%" stop-color="#FF6FB0" />
          <stop offset="44%" stop-color="#EC1E79" />
          <stop offset="78%" stop-color="#D4146A" />
          <stop offset="100%" stop-color="#A80C53" />
        </linearGradient>
        <linearGradient id={capGrad} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stop-color="#FF7DB8" />
          <stop offset="55%" stop-color="#EC1E79" />
          <stop offset="100%" stop-color="#A80C53" />
        </linearGradient>
        <radialGradient id={beaconGrad} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stop-color="#B9FFB0" stop-opacity="0.95" />
          <stop offset="100%" stop-color="#4ADE80" stop-opacity="0" />
        </radialGradient>
      </defs>

      {/* Wide grounded elliptical shadow */}
      <ellipse cx="0" cy="4" rx="64" ry="20" fill="#2d2424" opacity="0.24" />

      {/* Wide stepped stone pedestal base */}
      <ellipse cx="0" cy="0" rx="56" ry="16" fill="#C7BBA6" stroke="#2d2424" stroke-width="2" />
      <ellipse cx="0" cy="-7" rx="46" ry="12" fill="#DDD2BE" stroke="#2d2424" stroke-width="1.8" />

      {/* Postbox flared lower plinth */}
      <path
        d="M -40 -10 L -40 -26 C -40 -32 40 -32 40 -26 L 40 -10 C 40 -2 -40 -2 -40 -10 Z"
        fill="#A80C53"
        stroke="#2d2424"
        stroke-width="2"
      />

      {/* Cylindrical glossy hot-pink body */}
      <path
        d="M -36 -22 L -36 -128 C -36 -136 36 -136 36 -128 L 36 -22 C 36 -14 -36 -14 -36 -22 Z"
        fill={`url(#${bodyGrad})`}
        stroke="#2d2424"
        stroke-width="2.1"
      />
      {/* Left glossy specular highlight streak */}
      <rect x="-26" y="-122" width="7" height="92" rx="3.5" fill="#FF97C8" opacity="0.48" />

      {/* Rounded domed cap with lip rim */}
      <path
        d="M -41 -125 C -41 -157 41 -157 41 -125 Z"
        fill={`url(#${capGrad})`}
        stroke="#2d2424"
        stroke-width="2.1"
      />
      <ellipse cx="0" cy="-125" rx="43" ry="8.5" fill="#C91466" stroke="#2d2424" stroke-width="2" />
      <path d="M -24 -144 C -16 -150 -4 -151 2 -149" stroke="#FFC2DF" stroke-width="3" fill="none" stroke-linecap="round" opacity="0.7" />

      {/* Glowing green status beacon bulb on top */}
      {adminActive && (
        <g transform="translate(0 -162)">
          <circle class="anim-beacon" r="20" fill={`url(#${beaconGrad})`} />
        </g>
      )}
      <rect x="-8" y="-156" width="16" height="6" rx="2" fill="#5A5A63" stroke="#2d2424" stroke-width="1.6" />
      <path
        d="M -7.5 -155 C -7.5 -168 7.5 -168 7.5 -155 Z"
        fill={adminActive ? '#5CF272' : '#9CA3AF'}
        stroke="#2d2424"
        stroke-width="1.7"
      />
      <path d="M -3.5 -160 C -3.5 -163.5 -1 -164.5 0 -164.5" stroke="#EAFFED" stroke-width="1.6" fill="none" stroke-linecap="round" />

      {/* Dark-pink collar + bold white TALK TO ADMIN header */}
      <path
        d="M -35 -114 C -16 -108 16 -108 35 -114 L 35 -97 C 16 -91 -16 -91 -35 -97 Z"
        fill="#990A4B"
        stroke="#2d2424"
        stroke-width="1.5"
      />
      <text
        x="0"
        y="-102"
        text-anchor="middle"
        font-size="8.6"
        font-weight="900"
        fill="#FFFFFF"
        letter-spacing="0.4"
      >
        TALK TO ADMIN
      </text>

      {/* Recessed bright neon-yellow mail slot (#fde047) */}
      <rect x="-23" y="-89" width="46" height="12" rx="3.5" fill="#FDE047" stroke="#2d2424" stroke-width="1.7" />
      <rect x="-19" y="-86" width="38" height="6" rx="2" fill="#2d2424" />

      {/* Hinged front door seam + tiny brass lock + live "X Letters" plaque */}
      <rect x="-25" y="-71" width="50" height="46" rx="4.5" fill="#D9176E" stroke="#2d2424" stroke-width="1.7" />
      {/* Door hinges */}
      <rect x="-27" y="-65" width="4" height="7" rx="1" fill="#9E0B4E" stroke="#2d2424" stroke-width="1.2" />
      <rect x="-27" y="-38" width="4" height="7" rx="1" fill="#9E0B4E" stroke="#2d2424" stroke-width="1.2" />
      {/* Tiny brass lock */}
      <circle cx="19" cy="-48" r="3" fill="#FFD23F" stroke="#2d2424" stroke-width="1.3" />

      {/* Live "X Letters" mini plaque */}
      <rect x="-20" y="-67" width="40" height="12" rx="3" fill="#FFF8E6" stroke="#2d2424" stroke-width="1.2" />
      <text x="0" y="-58.5" text-anchor="middle" font-size="6.4" font-weight="900" fill="#4B2E1E">
        {lettersCount} Letters
      </text>

      {/* Milestone stickers grouped neatly onto the lower door panel */}
      {/* Mango sticker */}
      <ellipse cx="-11" cy="-43" rx="5.5" ry="6.8" fill="#FFCA45" stroke="#2d2424" stroke-width="1.2" transform="rotate(14 -11 -43)" />
      <circle cx="-12.5" cy="-44" r="0.8" fill="#2d2424" />
      <circle cx="-9.5" cy="-43.5" r="0.8" fill="#2d2424" />
      {/* Music note sticker */}
      <path d="M 4 -50 L 4 -39 M 4 -50 L 11 -52 L 11 -41" stroke="#A78BFA" stroke-width="2" fill="none" stroke-linecap="round" />
      <circle cx="2" cy="-38.5" r="2.3" fill="#A78BFA" stroke="#2d2424" stroke-width="0.9" />
      <circle cx="9" cy="-40.5" r="2.3" fill="#A78BFA" stroke="#2d2424" stroke-width="0.9" />
      {/* Smiley sticker */}
      <circle cx="-2" cy="-32" r="5.5" fill="#FFE15C" stroke="#2d2424" stroke-width="1.2" />
      <circle cx="-4" cy="-33" r="0.8" fill="#2d2424" />
      <circle cx="0" cy="-33" r="0.8" fill="#2d2424" />
      <path d="M -4.2 -30.5 Q -2 -28.2 0.2 -30.5" stroke="#2d2424" stroke-width="1.1" fill="none" stroke-linecap="round" />
      {lettersCount >= 100 && (
        <path
          d="M 14 -34 L 15.5 -30.5 L 19 -30 L 16.5 -27.5 L 17 -24 L 14 -25.8 L 11 -24 L 11.5 -27.5 L 9 -30 L 12.5 -30.5 Z"
          fill="#47F3FF"
          stroke="#2d2424"
          stroke-width="0.9"
        />
      )}

      {/* Angled mini corkboard pinned to the right side with yellow sticky notes */}
      <g transform="translate(36 -82) skewY(12)">
        <rect x="0" y="0" width="24" height="32" rx="3" fill="#C9965E" stroke="#2d2424" stroke-width="1.7" />
        <rect x="3" y="4" width="8" height="8" rx="1" fill="#FEF08A" stroke="#2d2424" stroke-width="0.8" />
        <rect x="13" y="6" width="8" height="9" rx="1" fill="#FDE047" stroke="#2d2424" stroke-width="0.8" />
        <rect x="4" y="15" width="9" height="11" rx="1" fill="#FFE4F0" stroke="#2d2424" stroke-width="0.8" />
        <rect x="14" y="18" width="7" height="8" rx="1" fill="#FEF08A" stroke="#2d2424" stroke-width="0.8" />
      </g>

      {/* Animated pink paper aeroplanes drifting into the slot */}
      <g transform="translate(-52 -96)">
        <path
          class="anim-plane"
          d="M 0 0 L 16 5 L 0 11 L 4.5 5 Z"
          fill="#FFAED4"
          stroke="#2d2424"
          stroke-width="1.1"
          stroke-linejoin="round"
        />
      </g>
      <g transform="translate(-62 -74)">
        <path
          class="anim-plane"
          style={{ animationDelay: '1.5s' }}
          d="M 0 0 L 13 4.5 L 0 9 L 3.8 4.5 Z"
          fill="#FFFFFF"
          stroke="#2d2424"
          stroke-width="1"
          stroke-linejoin="round"
        />
      </g>
    </g>
  );
}

/** Standalone SVG wrapper (used outside the unified world SVG if needed) */
export function GiantPostbox({
  width = 150,
  lettersCount = 104,
  adminActive = true,
}: {
  width?: number;
  lettersCount?: number;
  adminActive?: boolean;
}) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
  return (
    <svg
      width={width}
      height={(width * 210) / 160}
      viewBox="-80 -184 160 210"
      aria-label="Giant Hot Pink Postbox"
    >
      <GiantPostboxGroup
        lettersCount={lettersCount}
        adminActive={adminActive}
        idPrefix={`pb-${uid}`}
      />
    </svg>
  );
}
