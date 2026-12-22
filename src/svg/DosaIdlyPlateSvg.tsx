interface DosaIdlyPlateSvgProps {
  onActivate: () => void;
}

/** Huge Dosa & Idly Plate food-sharing building at the bottom-left of the village */
export function DosaIdlyPlateSvg({ onActivate }: DosaIdlyPlateSvgProps) {
  const s = '#2D2424';
  return (
    <g
      onClick={onActivate}
      class="cursor-pointer"
      role="button"
      tabIndex={0}
      aria-label="Open Good Food"
    >
      {/* Plate shadow */}
      <ellipse cx="0" cy="20" rx="146" ry="64" fill={s} opacity="0.22" />

      {/* Giant stainless-steel tiffin plate */}
      <ellipse cx="0" cy="8" rx="138" ry="58" fill="#C9D2DA" stroke={s} stroke-width="2.8" />
      <ellipse cx="0" cy="6" rx="124" ry="49" fill="#E6ECF1" stroke={s} stroke-width="2" />

      {/* Banana leaf liner inside the plate */}
      <ellipse cx="-2" cy="7" rx="112" ry="41" fill="#6BB04F" stroke={s} stroke-width="2" />
      <line x1="-108" y1="7" x2="104" y2="7" stroke="#4D8A36" stroke-width="2.2" />

      {/* Giant crispy golden Masala Dosa cone */}
      <g transform="translate(-32 -8) rotate(-10)">
        <polygon
          points="-64,14 56,-22 52,22"
          fill="#E59C3C"
          stroke={s}
          stroke-width="2.6"
          stroke-linejoin="round"
        />
        <polygon points="-64,14 52,22 54,4" fill="#C47922" opacity="0.65" />
        {/* Crisp roast speckles */}
        <circle cx="-14" cy="4" r="2.2" fill="#9E5914" />
        <circle cx="8" cy="-2" r="2.8" fill="#9E5914" />
        <circle cx="28" cy="6" r="2.1" fill="#9E5914" />
      </g>

      {/* Three fluffy steamed Idlies */}
      {[
        [46, 16],
        [72, 6],
        [52, -4],
      ].map(([ix, iy], i) => (
        <g key={`idly-${i}`} transform={`translate(${ix} ${iy})`}>
          <ellipse cx="0" cy="3" rx="17" ry="10" fill="#E6DEC8" stroke={s} stroke-width="1.8" />
          <ellipse cx="0" cy="0" rx="16" ry="9" fill="#FFFDF8" stroke={s} stroke-width="1.8" />
        </g>
      ))}

      {/* Three Katori bowls (Sambar, Coconut Chutney, Mint Chutney) */}
      <g transform="translate(-62 24)">
        <ellipse cx="0" cy="0" rx="16" ry="9" fill="#B8C2CC" stroke={s} stroke-width="1.8" />
        <ellipse cx="0" cy="-1" rx="12" ry="6" fill="#D85B26" />
      </g>
      <g transform="translate(-24 30)">
        <ellipse cx="0" cy="0" rx="15" ry="8.5" fill="#B8C2CC" stroke={s} stroke-width="1.8" />
        <ellipse cx="0" cy="-1" rx="11" ry="5.5" fill="#FAF5E6" />
      </g>
      <g transform="translate(14 28)">
        <ellipse cx="0" cy="0" rx="15" ry="8.5" fill="#B8C2CC" stroke={s} stroke-width="1.8" />
        <ellipse cx="0" cy="-1" rx="11" ry="5.5" fill="#4B9C4E" />
      </g>

      {/* Warm steam puffs rising */}
      <path d="M-30 -32 Q-38 -46 -28 -58" fill="none" stroke="#FFFDF8" stroke-width="3" stroke-linecap="round" opacity="0.85" />
      <path d="M56 -24 Q48 -38 58 -50" fill="none" stroke="#FFFDF8" stroke-width="3" stroke-linecap="round" opacity="0.85" />

      {/* Signboard */}
      <g transform="translate(0 72)" pointer-events="none">
        <rect x="-74" y="-12" width="148" height="24" rx="12" fill="#E0633C" stroke={s} stroke-width="2.2" />
        <text x="0" y="4" text-anchor="middle" font-size="10.5" font-weight="900" fill="#FFFDF8">
          🍽️ Good Food
        </text>
      </g>
    </g>
  );
}
