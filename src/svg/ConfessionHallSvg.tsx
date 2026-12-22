interface ConfessionHallSvgProps {
  onActivate: () => void;
}

/** Very big bright-pink Confession Hall at the top of the village (#2d2424 ink + 2-tone cel shading) */
export function ConfessionHallSvg({ onActivate }: ConfessionHallSvgProps) {
  return (
    <g
      onClick={onActivate}
      class="cursor-pointer"
      role="button"
      tabIndex={0}
      aria-label="Open Confession Hall"
    >
      {/* Grand courtyard terrace & shadow */}
      <ellipse cx="0" cy="18" rx="112" ry="38" fill="#2d2424" opacity="0.18" />
      <rect
        x="-96"
        y="-8"
        width="192"
        height="34"
        rx="14"
        fill="#FFD4EA"
        stroke="#2d2424"
        stroke-width="2.2"
      />
      <rect x="-82" y="18" width="164" height="10" rx="5" fill="#F4A8CF" stroke="#2d2424" stroke-width="1.6" />

      {/* Left & right bright pink side wings */}
      <rect x="-88" y="-82" width="44" height="76" rx="8" fill="#FF3B9A" stroke="#2d2424" stroke-width="2.2" />
      <rect x="-66" y="-82" width="22" height="76" rx="4" fill="#D91B78" opacity="0.55" />
      <rect x="44" y="-82" width="44" height="76" rx="8" fill="#FF3B9A" stroke="#2d2424" stroke-width="2.2" />
      <rect x="66" y="-82" width="22" height="76" rx="4" fill="#D91B78" opacity="0.55" />

      {/* Wing roofs */}
      <polygon points="-96,-80 -66,-106 -36,-80" fill="#FF6EC0" stroke="#2d2424" stroke-width="2.1" stroke-linejoin="round" />
      <polygon points="36,-80 66,-106 96,-80" fill="#FF6EC0" stroke="#2d2424" stroke-width="2.1" stroke-linejoin="round" />

      {/* Grand central bright pink hall */}
      <rect x="-52" y="-114" width="104" height="110" rx="12" fill="#FF1E8A" stroke="#2d2424" stroke-width="2.5" />
      <rect x="8" y="-114" width="44" height="110" rx="8" fill="#C9116B" opacity="0.6" />

      {/* Domed bright pink roof + golden finial */}
      <path
        d="M-60 -112 C-58 -158, 58 -158, 60 -112 Z"
        fill="#FF62B5"
        stroke="#2d2424"
        stroke-width="2.5"
      />
      <path d="M0 -146 C32 -146, 56 -128, 58 -112 L0 -112 Z" fill="#D81B7A" opacity="0.45" />
      <circle cx="0" cy="-152" r="8" fill="#FFD23F" stroke="#2d2424" stroke-width="2" />

      {/* Glowing heart-letter emblem */}
      <circle cx="0" cy="-84" r="19" fill="#FFF3FA" stroke="#2d2424" stroke-width="2" />
      <path
        d="M0 -73 C-12 -82, -12 -93, -4 -93 C-1 -93, 0 -90, 0 -89 C0 -90, 1 -93, 4 -93 C12 -93, 12 -82, 0 -73 Z"
        fill="#FF1E8A"
        stroke="#2d2424"
        stroke-width="1.6"
      />

      {/* Wing windows */}
      <rect x="-76" y="-62" width="18" height="22" rx="9" fill="#FFE680" stroke="#2d2424" stroke-width="1.7" />
      <rect x="58" y="-62" width="18" height="22" rx="9" fill="#FFE680" stroke="#2d2424" stroke-width="1.7" />

      {/* Arched velvet doors */}
      <path d="M-20 -4 V-44 A20 20 0 0 1 20 -44 V-4 Z" fill="#6E1842" stroke="#2d2424" stroke-width="2.2" />
      <line x1="0" y1="-64" x2="0" y2="-4" stroke="#2d2424" stroke-width="1.6" />

      {/* Signboard */}
      <g transform="translate(0 30)" pointer-events="none">
        <rect x="-56" y="-9" width="112" height="18" rx="9" fill="#FF1E8A" stroke="#2d2424" stroke-width="1.8" />
        <text x="0" y="3" text-anchor="middle" font-size="8.6" font-weight="900" fill="#FFF9FC">
          Confession Hall
        </text>
      </g>
    </g>
  );
}
