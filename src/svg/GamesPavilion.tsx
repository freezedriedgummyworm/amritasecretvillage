/**
 * Large isometric Games Zone carnival cluster at the outer end of the village:
 * 4 mini-booths (Fruit Drop, Postbox Rush, Cottage Hop, Fruit 2048), Trophy Stand,
 * string lights/bunting, #2d2424 outlines, 2-tone cel shading.
 */
export function GamesPavilionGroup({ onOpenGames }: { onOpenGames?: () => void }) {
  const s = '#2d2424';
  const booths = [
    { x: -72, y: -6, label: 'FRUIT DROP', color: '#E8743B', shade: '#BD5524', icon: '🍊' },
    { x: 72, y: -6, label: 'POSTBOX RUSH', color: '#E83E8C', shade: '#B52267', icon: '📮' },
    { x: -46, y: 34, label: 'COTTAGE HOP', color: '#4E8238', shade: '#365E24', icon: '🏡' },
    { x: 46, y: 34, label: 'FRUIT 2048', color: '#8A5BD6', shade: '#653CA8', icon: '🍇' },
  ];

  return (
    <g
      onClick={onOpenGames}
      style={{ cursor: onOpenGames ? 'pointer' : 'default' }}
      aria-label="Games Zone"
    >
      {/* Fairground turf + cobblestone apron */}
      <ellipse cx="0" cy="14" rx="136" ry="56" fill="#89B85B" stroke="#5E8C3A" stroke-width="2" opacity="0.9" />
      <ellipse cx="0" cy="14" rx="118" ry="44" fill="#F2E2C4" stroke="#B79E76" stroke-width="1.8" />

      {/* String lights / festive bunting poles */}
      <line x1="-108" y1="8" x2="-108" y2="-72" stroke={s} stroke-width="2.5" stroke-linecap="round" />
      <line x1="108" y1="8" x2="108" y2="-72" stroke={s} stroke-width="2.5" stroke-linecap="round" />
      <path d="M-108 -70 Q0 -42 108 -70" fill="none" stroke={s} stroke-width="1.8" />
      {[-84, -56, -28, 0, 28, 56, 84].map((bx, i) => (
        <polygon
          key={bx}
          points={`${bx - 7},-59 ${bx + 7},-59 ${bx},-48`}
          fill={['#FFD23F', '#E83E8C', '#49B6FF', '#62C462'][i % 4]}
          stroke={s}
          stroke-width="1.2"
        />
      ))}

      {/* Central Trophy Leaderboard Stand + Main Pavilion */}
      <g transform="translate(0 -16)">
        <ellipse cx="0" cy="8" rx="44" ry="15" fill={s} opacity="0.2" />
        <rect x="-36" y="-44" width="72" height="44" rx="6" fill="#FFF1DC" stroke={s} stroke-width="2.2" />
        <rect x="14" y="-44" width="22" height="44" rx="3" fill="#E6D2B2" opacity="0.7" />
        {/* Striped carnival roof */}
        <polygon points="-46,-40 0,-72 46,-40" fill="#8A5BD6" stroke={s} stroke-width="2.2" stroke-linejoin="round" />
        <polygon points="-24,-40 0,-72 24,-40" fill="#FFD23F" stroke={s} stroke-width="1.6" stroke-linejoin="round" />
        <polygon points="-8,-40 0,-72 8,-40" fill="#E83E8C" stroke={s} stroke-width="1.6" stroke-linejoin="round" />
        {/* Golden Trophy finial */}
        <rect x="-8" y="-82" width="16" height="10" rx="3" fill="#FFD23F" stroke={s} stroke-width="1.6" />
        <rect x="-3" y="-73" width="6" height="5" fill="#C99B3B" stroke={s} stroke-width="1.2" />
        {/* Signboard */}
        <rect x="-40" y="-56" width="80" height="15" rx="5" fill="#2d2424" />
        <rect x="-38" y="-54" width="76" height="11" rx="3.5" fill="#FFE8A3" />
        <text x="0" y="-46" text-anchor="middle" font-size="7.4" font-weight="900" fill="#2d2424" letterSpacing="0.5">
          🏆 GAMES ZONE
        </text>
        {/* Leaderboard screen inside pavilion */}
        <rect x="-22" y="-32" width="44" height="24" rx="4" fill="#3A1F0D" stroke={s} stroke-width="1.6" />
        <text x="0" y="-21" text-anchor="middle" font-size="6" font-weight="900" fill="#FFD23F">
          TOP 10
        </text>
        <text x="0" y="-13" text-anchor="middle" font-size="5.5" font-weight="800" fill="#FFF8E8">
          TAP TO PLAY
        </text>
      </g>

      {/* 4 Mini-Game Booths */}
      {booths.map((b) => (
        <g key={b.label} transform={`translate(${b.x} ${b.y})`}>
          <ellipse cx="0" cy="4" rx="22" ry="8" fill={s} opacity="0.2" />
          <rect x="-18" y="-24" width="36" height="24" rx="4" fill="#FFFDF8" stroke={s} stroke-width="1.8" />
          <rect x="6" y="-24" width="12" height="24" rx="2" fill="#E8D8BE" opacity="0.6" />
          <polygon points="-22,-22 0,-36 22,-22" fill={b.color} stroke={s} stroke-width="1.8" stroke-linejoin="round" />
          <polygon points="0,-36 22,-22 8,-22" fill={b.shade} opacity="0.5" />
          <text x="0" y="-8" text-anchor="middle" font-size="11">
            {b.icon}
          </text>
          <rect x="-24" y="2" width="48" height="10" rx="4" fill="#2d2424" />
          <text x="0" y="9" text-anchor="middle" font-size="5.2" font-weight="900" fill="#FFE8A3">
            {b.label}
          </text>
        </g>
      ))}

      {/* Large invisible tap target so the entire fairground is easy to tap */}
      <ellipse cx="0" cy="-6" rx="138" ry="86" fill="transparent" />
    </g>
  );
}
