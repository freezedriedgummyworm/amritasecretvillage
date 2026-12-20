// Zero-raster pure inline SVG cozy village background preview for the Welcome Note
export function VillageBackdrop() {
  return (
    <svg
      class="absolute inset-0 h-full w-full"
      viewBox="0 0 420 840"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="meadowBg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#87AE62" />
          <stop offset="50%" stop-color="#98BA72" />
          <stop offset="100%" stop-color="#769E52" />
        </linearGradient>
        <linearGradient id="streamBg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#74B9D8" />
          <stop offset="100%" stop-color="#4A96BA" />
        </linearGradient>
      </defs>

      <rect width="420" height="840" fill="url(#meadowBg)" />

      {/* Winding cobblestone path */}
      <path
        d="M170 -20 C190 90 120 130 95 210 C60 320 220 350 245 480 C270 610 140 670 110 860"
        fill="none"
        stroke="#C7B293"
        stroke-width="48"
        stroke-linecap="round"
      />
      <path
        d="M170 -20 C190 90 120 130 95 210 C60 320 220 350 245 480 C270 610 140 670 110 860"
        fill="none"
        stroke="#DCC9AB"
        stroke-width="38"
        stroke-dasharray="14 8"
        stroke-linecap="round"
      />

      {/* Cozy stream */}
      <path
        d="M440 20 C350 70 300 130 270 210 C245 275 340 310 440 300"
        fill="none"
        stroke="url(#streamBg)"
        stroke-width="34"
        stroke-linecap="round"
      />
      <path
        d="M440 20 C350 70 300 130 270 210 C245 275 340 310 440 300"
        fill="none"
        stroke="#AEE0F5"
        stroke-width="4"
        stroke-dasharray="18 22"
        stroke-linecap="round"
        opacity="0.7"
      />

      {/* Little wooden bridge */}
      <g transform="translate(262 152) rotate(-22)">
        <rect x="-26" y="-12" width="52" height="24" rx="4" fill="#9E6E43" stroke="#4B2E1E" stroke-width="2" />
        <line x1="-18" y1="-12" x2="-18" y2="12" stroke="#6E4625" stroke-width="2" />
        <line x1="-6" y1="-12" x2="-6" y2="12" stroke="#6E4625" stroke-width="2" />
        <line x1="6" y1="-12" x2="6" y2="12" stroke="#6E4625" stroke-width="2" />
        <line x1="18" y1="-12" x2="18" y2="12" stroke="#6E4625" stroke-width="2" />
      </g>

      {/* Top cottages */}
      <g transform="translate(24 72)">
        <polygon points="0,36 42,16 82,36 82,78 42,96 0,78" fill="#F5E5C8" stroke="#5A3A24" stroke-width="2" />
        <polygon points="-6,38 42,6 88,38 42,58" fill="#C96B3B" stroke="#5A3A24" stroke-width="2" />
        <rect x="20" y="54" width="12" height="16" rx="2" fill="#8C5934" />
        <rect x="52" y="54" width="14" height="14" rx="2" fill="#FFE6A8" stroke="#5A3A24" stroke-width="1.5" />
      </g>

      <g transform="translate(110 24) scale(0.86)">
        <polygon points="0,36 42,16 82,36 82,78 42,96 0,78" fill="#F7EAD0" stroke="#5A3A24" stroke-width="2" />
        <polygon points="-6,38 42,6 88,38 42,58" fill="#D47E44" stroke="#5A3A24" stroke-width="2" />
        <rect x="22" y="56" width="12" height="16" rx="2" fill="#8C5934" />
      </g>

      {/* Giant Hot Pink Postbox peek on the upper right */}
      <g transform="translate(338 58)">
        <ellipse cx="22" cy="70" rx="22" ry="7" fill="#3E5C2C" opacity="0.35" />
        <rect x="4" y="18" width="36" height="52" rx="6" fill="#E84688" stroke="#4B2E1E" stroke-width="2.2" />
        <path d="M0 20 C0 5 44 5 44 20 Z" fill="#F56EA5" stroke="#4B2E1E" stroke-width="2.2" />
        <rect x="12" y="28" width="20" height="6" rx="2" fill="#4B2E1E" />
        <rect x="14" y="42" width="16" height="16" rx="2" fill="#FFFDF7" stroke="#4B2E1E" stroke-width="1.6" />
        <path d="M14 42 L22 50 L30 42" stroke="#4B2E1E" stroke-width="1.4" fill="none" />
      </g>

      {/* Lush trees */}
      {[
        [36, 200, 26],
        [390, 260, 28],
        [20, 480, 30],
        [388, 520, 32],
        [50, 740, 28],
        [350, 760, 30],
      ].map(([x, y, r], i) => (
        <g key={i} transform={`translate(${x} ${y})`}>
          <ellipse cx="0" cy={r * 0.75} rx={r * 0.8} ry={r * 0.3} fill="#365926" opacity="0.28" />
          <rect x="-5" y="0" width="10" height={r * 0.7} rx="3" fill="#7D5234" />
          <circle cx="0" cy="-6" r={r} fill={i % 2 === 0 ? '#5D8E41' : '#4E7D37'} stroke="#3B5C29" stroke-width="1.8" />
          <circle cx={-r * 0.3} cy={-r * 0.35} r={r * 0.45} fill="#7CAE57" opacity="0.65" />
        </g>
      ))}

      {/* Soft green overlay to frame the parchment note cleanly */}
      <rect width="420" height="840" fill="#2A3D21" opacity="0.16" />
    </svg>
  );
}
