interface FightingRinkSvgProps {
  onActivate: () => void;
}

/** Big Fighting Rink arena at the bottom-right of the village (#2D2424 ink + 2-tone cel shading) */
export function FightingRinkSvg({ onActivate }: FightingRinkSvgProps) {
  const s = '#2D2424';
  return (
    <g
      onClick={onActivate}
      class="cursor-pointer"
      role="button"
      tabIndex={0}
      aria-label="Open Online Arena"
    >
      {/* Stadium apron & ground shadow */}
      <ellipse cx="0" cy="18" rx="142" ry="58" fill={s} opacity="0.22" />
      <polygon
        points="-126,10 0,-54 126,10 0,74"
        fill="#4A3D4C"
        stroke={s}
        stroke-width="2.8"
        stroke-linejoin="round"
      />

      {/* Elevated ring platform & canvas mat */}
      <polygon
        points="-102,4 0,-48 102,4 0,56"
        fill="#FFF3D6"
        stroke={s}
        stroke-width="2.5"
        stroke-linejoin="round"
      />
      <polygon
        points="-84,4 0,-38 84,4 0,46"
        fill="#7AD0EE"
        stroke={s}
        stroke-width="2"
        stroke-linejoin="round"
      />
      {/* Center clash circle */}
      <ellipse cx="0" cy="4" rx="28" ry="14" fill="#FFC832" stroke={s} stroke-width="2" />
      <text x="0" y="9" text-anchor="middle" font-size="13" font-weight="900" fill={s}>
        VS
      </text>

      {/* Ring ropes (red, white, blue) */}
      <polygon
        points="-98,-14 0,-64 98,-14 0,36"
        fill="none"
        stroke="#EC1E79"
        stroke-width="2.8"
        stroke-linejoin="round"
      />
      <polygon
        points="-98,-24 0,-74 98,-24 0,26"
        fill="none"
        stroke="#FFFFFF"
        stroke-width="2.6"
        stroke-linejoin="round"
      />
      <polygon
        points="-98,-34 0,-84 98,-34 0,16"
        fill="none"
        stroke="#00B4FF"
        stroke-width="2.8"
        stroke-linejoin="round"
      />

      {/* 4 Corner turnbuckle posts */}
      {[
        [-98, -38, '#EC1E79'],
        [98, -38, '#00B4FF'],
        [0, -88, '#FFC832'],
        [0, 14, '#20C957'],
      ].map(([px, py, col], i) => (
        <g key={`post-${i}`} transform={`translate(${px} ${py})`}>
          <rect x="-5" y="0" width="10" height="44" rx="3" fill={String(col)} stroke={s} stroke-width="2" />
          <circle cx="0" cy="0" r="6.5" fill="#FFFDF8" stroke={s} stroke-width="2" />
        </g>
      ))}

      {/* Corner floodlights */}
      <g transform="translate(-112 -64)">
        <line x1="0" y1="68" x2="0" y2="0" stroke={s} stroke-width="3.2" />
        <rect x="-10" y="-8" width="20" height="10" rx="3" fill="#FFE680" stroke={s} stroke-width="1.8" />
      </g>
      <g transform="translate(112 -64)">
        <line x1="0" y1="68" x2="0" y2="0" stroke={s} stroke-width="3.2" />
        <rect x="-10" y="-8" width="20" height="10" rx="3" fill="#FFE680" stroke={s} stroke-width="1.8" />
      </g>

      {/* Signboard */}
      <g transform="translate(0 78)" pointer-events="none">
        <rect x="-66" y="-12" width="132" height="24" rx="12" fill="#EC1E79" stroke={s} stroke-width="2.2" />
        <text x="0" y="4" text-anchor="middle" font-size="10.5" font-weight="900" fill="#FFFFFF">
          🥊 Online Arena
        </text>
      </g>
    </g>
  );
}
