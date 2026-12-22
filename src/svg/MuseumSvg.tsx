interface MuseumSvgProps {
  onActivate: () => void;
}

/** Huge classical Village Museum at the bottom of the map (#2d2424 ink + 2-tone cel shading) */
export function MuseumSvg({ onActivate }: MuseumSvgProps) {
  return (
    <g
      onClick={onActivate}
      class="cursor-pointer"
      role="button"
      tabIndex={0}
      aria-label="Open Village Museum"
    >
      {/* Monumental stone terrace & steps */}
      <ellipse cx="0" cy="22" rx="134" ry="42" fill="#2d2424" opacity="0.2" />
      <rect x="-118" y="-4" width="236" height="36" rx="12" fill="#E8DCC3" stroke="#2d2424" stroke-width="2.4" />
      <rect x="-98" y="20" width="196" height="10" rx="4" fill="#D4C29E" stroke="#2d2424" stroke-width="1.8" />
      <rect x="-82" y="28" width="164" height="8" rx="4" fill="#C4B089" stroke="#2d2424" stroke-width="1.6" />

      {/* Left & right gallery wings */}
      <rect x="-110" y="-84" width="54" height="80" rx="6" fill="#F4E9D2" stroke="#2d2424" stroke-width="2.2" />
      <rect x="56" y="-84" width="54" height="80" rx="6" fill="#E6D6B7" stroke="#2d2424" stroke-width="2.2" />
      <rect x="-114" y="-92" width="62" height="12" rx="4" fill="#5D7FA8" stroke="#2d2424" stroke-width="2" />
      <rect x="52" y="-92" width="62" height="12" rx="4" fill="#47668C" stroke="#2d2424" stroke-width="2" />

      {/* Framed artwork banners on outer wings */}
      <rect x="-98" y="-66" width="28" height="36" rx="4" fill="#FFE8A3" stroke="#2d2424" stroke-width="1.7" />
      <circle cx="-84" cy="-50" r="7" fill="#FF6E6E" />
      <rect x="70" y="-66" width="28" height="36" rx="4" fill="#CFE8F5" stroke="#2d2424" stroke-width="1.7" />
      <polygon points="74,-36 84,-56 94,-36" fill="#5BA86B" />

      {/* Central grand portico */}
      <rect x="-64" y="-114" width="128" height="110" rx="6" fill="#FAF0DA" stroke="#2d2424" stroke-width="2.5" />
      <rect x="16" y="-114" width="48" height="110" rx="4" fill="#E5D5B4" opacity="0.7" />

      {/* Classical dome + triangular pediment */}
      <path d="M-48 -134 C-44 -176, 44 -176, 48 -134 Z" fill="#5D7FA8" stroke="#2d2424" stroke-width="2.4" />
      <path d="M0 -164 C24 -164, 44 -150, 46 -134 L0 -134 Z" fill="#456285" opacity="0.65" />
      <circle cx="0" cy="-168" r="7" fill="#FFD23F" stroke="#2d2424" stroke-width="1.8" />

      <polygon points="-74,-112 0,-144 74,-112" fill="#E8A948" stroke="#2d2424" stroke-width="2.5" stroke-linejoin="round" />
      <polygon points="0,-144 74,-112 0,-112" fill="#CE8E32" opacity="0.55" />

      {/* 4 classical pillars */}
      {[-52, -26, 26, 52].map((px) => (
        <rect
          key={px}
          x={px - 5}
          y="-108"
          width="10"
          height="104"
          rx="3"
          fill="#FFF9EC"
          stroke="#2d2424"
          stroke-width="1.8"
        />
      ))}

      {/* Grand double arched entrance */}
      <path d="M-16 -4 V-52 A16 16 0 0 1 16 -52 V-4 Z" fill="#5A3E2E" stroke="#2d2424" stroke-width="2.2" />
      <line x1="0" y1="-68" x2="0" y2="-4" stroke="#2d2424" stroke-width="1.6" />

      {/* Signboard */}
      <g transform="translate(0 38)" pointer-events="none">
        <rect x="-56" y="-9" width="112" height="18" rx="9" fill="#3B5B84" stroke="#2d2424" stroke-width="1.8" />
        <text x="0" y="3" text-anchor="middle" font-size="8.6" font-weight="900" fill="#FFF9EC">
          Village Museum
        </text>
      </g>
    </g>
  );
}
