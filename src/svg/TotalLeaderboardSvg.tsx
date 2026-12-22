interface TotalLeaderboardSvgProps {
  onActivate: () => void;
}

/** Grand Total Leaderboard podium (Coins + Game Points) to the right of Amrita Academic Block */
export function TotalLeaderboardSvg({ onActivate }: TotalLeaderboardSvgProps) {
  const s = '#2D2424';
  return (
    <g
      onClick={onActivate}
      class="cursor-pointer"
      role="button"
      tabIndex={0}
      aria-label="Open Village Total Leaderboard"
    >
      {/* Stone plaza base & shadow */}
      <ellipse cx="0" cy="18" rx="126" ry="50" fill={s} opacity="0.2" />
      <rect x="-108" y="-12" width="216" height="40" rx="14" fill="#E8D8B5" stroke={s} stroke-width="2.6" />

      {/* Giant scoreboard arch */}
      <rect x="-88" y="-114" width="176" height="106" rx="14" fill="#4B2E1E" stroke={s} stroke-width="2.8" />
      <rect x="-78" y="-104" width="156" height="86" rx="10" fill="#FFF8E6" stroke={s} stroke-width="2" />

      {/* Golden Trophy on top */}
      <path d="M-16 -138 H16 L11 -118 H-11 Z" fill="#FFC832" stroke={s} stroke-width="2.2" stroke-linejoin="round" />
      <rect x="-5" y="-118" width="10" height="8" fill="#E09F1F" stroke={s} stroke-width="1.6" />
      <path d="M-16 -134 C-24 -134 -24 -122 -13 -122" fill="none" stroke="#FFC832" stroke-width="3" />
      <path d="M16 -134 C24 -134 24 -122 13 -122" fill="none" stroke="#FFC832" stroke-width="3" />

      {/* Scoreboard rows */}
      <rect x="-64" y="-92" width="128" height="18" rx="6" fill="#FFE8A3" stroke={s} stroke-width="1.5" />
      <text x="-54" y="-79.5" font-size="9.5" font-weight="900" fill={s}>👑 #1 Top Villager</text>

      <rect x="-64" y="-68" width="128" height="16" rx="5" fill="#F1E6D2" stroke={s} stroke-width="1.3" />
      <text x="-54" y="-57" font-size="8.5" font-weight="800" fill="#6B584E">#2 Coins + Game Pts</text>

      <rect x="-64" y="-46" width="128" height="16" rx="5" fill="#F1E6D2" stroke={s} stroke-width="1.3" />
      <text x="-54" y="-35" font-size="8.5" font-weight="800" fill="#6B584E">#3 Overall Rank</text>

      {/* Signboard */}
      <g transform="translate(0 38)" pointer-events="none">
        <rect x="-82" y="-12" width="164" height="24" rx="12" fill="#FFC832" stroke={s} stroke-width="2.2" />
        <text x="0" y="4" text-anchor="middle" font-size="10.2" font-weight="900" fill={s}>
          🏆 Village Leaderboard
        </text>
      </g>
    </g>
  );
}
