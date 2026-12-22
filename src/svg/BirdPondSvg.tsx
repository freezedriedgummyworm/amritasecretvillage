interface BirdPondSvgProps {
  onFeedBirds: () => void;
  onOpenLeaderboard: () => void;
}

/** Huge interactive Bird Pond at the top of the map (#2d2424 ink + 2-tone cel shading) */
export function BirdPondSvg({ onFeedBirds, onOpenLeaderboard }: BirdPondSvgProps) {
  return (
    <g>
      {/* Sandy pebble bank */}
      <ellipse cx="0" cy="0" rx="340" ry="128" fill="#D9CFA6" stroke="#2d2424" stroke-width="3.2" />
      <ellipse cx="0" cy="-2" rx="318" ry="112" fill="#C4B688" />

      {/* Deep & shallow sky-blue pond water */}
      <ellipse cx="0" cy="0" rx="300" ry="102" fill="#7AD0EE" stroke="#2d2424" stroke-width="2.6" />
      <ellipse cx="-10" cy="4" rx="250" ry="78" fill="#58AED4" opacity="0.85" />

      {/* Water ripples */}
      <path d="M-160 -20 Q-120 -30 -80 -20" fill="none" stroke="#E8F8FF" stroke-width="3" stroke-linecap="round" />
      <path d="M50 -35 Q95 -45 140 -35" fill="none" stroke="#E8F8FF" stroke-width="3" stroke-linecap="round" />
      <path d="M-70 38 Q-20 28 30 38" fill="none" stroke="#E8F8FF" stroke-width="2.8" stroke-linecap="round" />
      <path d="M120 22 Q165 14 205 24" fill="none" stroke="#E8F8FF" stroke-width="2.5" stroke-linecap="round" />

      {/* Lily pads & reeds */}
      {[
        [-195, 18],
        [-170, 32],
        [185, -18],
        [215, 8],
        [-80, -56],
      ].map(([lx, ly], i) => (
        <g key={`lily-${i}`} transform={`translate(${lx} ${ly})`}>
          <path d="M0 0 L14 -6 A15 9 0 1 1 12 6 Z" fill="#68A955" stroke="#2d2424" stroke-width="1.6" />
          {i % 2 === 0 && <circle cx="-2" cy="-2" r="4" fill="#FFB7D5" stroke="#2d2424" stroke-width="1.2" />}
        </g>
      ))}

      {/* Mossy boulders */}
      <ellipse cx="-265" cy="48" rx="24" ry="14" fill="#8C9996" stroke="#2d2424" stroke-width="2.2" />
      <ellipse cx="258" cy="-42" rx="26" ry="15" fill="#7D8B88" stroke="#2d2424" stroke-width="2.2" />
      <ellipse cx="242" cy="54" rx="18" ry="11" fill="#9AA7A4" stroke="#2d2424" stroke-width="2" />

      {/* Floating ducks / village birds */}
      {[
        [-115, -14, '#FFE27A', 1],
        [-92, -6, '#FFF7D6', 0.85],
        [68, 12, '#FFE27A', -1],
        [96, -18, '#B8E0FF', 1],
      ].map(([bx, by, col, dir], i) => (
        <g key={`bird-${i}`} transform={`translate(${bx} ${by}) scale(${dir} 1)`}>
          <ellipse cx="0" cy="4" rx="14" ry="4" fill="#FFFFFF" opacity="0.45" />
          <ellipse cx="0" cy="0" rx="11" ry="7" fill={String(col)} stroke="#2d2424" stroke-width="1.7" />
          <circle cx="8" cy="-6" r="5.5" fill={String(col)} stroke="#2d2424" stroke-width="1.7" />
          <polygon points="13,-7 19,-5 13,-3" fill="#F28C28" stroke="#2d2424" stroke-width="1.2" />
          <circle cx="9.5" cy="-7" r="1.1" fill="#2d2424" />
        </g>
      ))}

      {/* Cozy Wooden Feeding Pier jutting from South bank */}
      <g transform="translate(0 92)">
        <rect x="-36" y="-44" width="72" height="58" rx="6" fill="#B88652" stroke="#2d2424" stroke-width="2.4" />
        <line x1="-34" y1="-26" x2="34" y2="-26" stroke="#8C5E34" stroke-width="2" />
        <line x1="-34" y1="-8" x2="34" y2="-8" stroke="#8C5E34" stroke-width="2" />
        <line x1="-34" y1="8" x2="34" y2="8" stroke="#8C5E34" stroke-width="2" />
        {/* Pier posts */}
        <circle cx="-32" cy="-40" r="5" fill="#7D5234" stroke="#2d2424" stroke-width="1.8" />
        <circle cx="32" cy="-40" r="5" fill="#7D5234" stroke="#2d2424" stroke-width="1.8" />
        {/* Grain basket */}
        <ellipse cx="-18" cy="-18" rx="10" ry="7" fill="#D49B4B" stroke="#2d2424" stroke-width="1.7" />
        <ellipse cx="-18" cy="-20" rx="8" ry="4" fill="#FFE27A" />
      </g>

      {/* Interactive "Feed the Birds" button + Leaderboard Trophy button */}
      <g transform="translate(-26 126)" onClick={onFeedBirds} class="cursor-pointer" role="button" aria-label="Feed the Birds">
        <rect x="-66" y="-15" width="132" height="30" rx="15" fill="#FFC832" stroke="#2d2424" stroke-width="2.4" />
        <text x="0" y="4" text-anchor="middle" font-size="11.5" font-weight="900" fill="#2d2424">
          🌾 Feed the Birds
        </text>
      </g>

      <g transform="translate(68 126)" onClick={onOpenLeaderboard} class="cursor-pointer" role="button" aria-label="Bird Feeders Leaderboard">
        <circle cx="0" cy="0" r="16" fill="#58AED4" stroke="#2d2424" stroke-width="2.4" />
        <text x="0" y="5" text-anchor="middle" font-size="13">
          🏆
        </text>
      </g>
    </g>
  );
}
