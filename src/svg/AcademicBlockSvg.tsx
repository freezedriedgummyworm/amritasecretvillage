interface AcademicBlockSvgProps {
  onActivate: () => void;
}

/**
 * Iconic Amrita Vishwa Vidyapeetham Academic Block in pure inline cel-shaded SVG:
 * angled terracotta-brick wings, central grey concrete AMRITA portal, stepped amphitheatre,
 * twin circular brick rotundas, and oval fountain plaza.
 */
export function AcademicBlockSvg({ onActivate }: AcademicBlockSvgProps) {
  const s = '#2D2424';
  return (
    <g
      onClick={onActivate}
      class="cursor-pointer"
      role="button"
      tabIndex={0}
      aria-label="Open Amrita Academic Block"
    >
      {/* Sprawling green campus lawn & amphitheatre forecourt */}
      <ellipse cx="0" cy="48" rx="235" ry="96" fill="#9BC472" stroke={s} stroke-width="2.6" />
      <path
        d="M-190 22 Q-90 4 0 8 Q90 4 190 22 L175 68 Q0 105 -175 68 Z"
        fill="#E8D8B5"
        stroke={s}
        stroke-width="2"
      />
      {/* Stepped amphitheatre tiers */}
      {[-14, -4, 6].map((ty, idx) => (
        <path
          key={idx}
          d={`M${-135 + idx * 14} ${ty} Q0 ${ty + 18} ${135 - idx * 14} ${ty}`}
          fill="none"
          stroke="#BFA882"
          stroke-width="3.2"
          stroke-linecap="round"
        />
      ))}

      {/* Far-left angled terracotta wing */}
      <polygon
        points="-210,-125 -130,-112 -130,-16 -196,-16"
        fill="#D66D42"
        stroke={s}
        stroke-width="2.4"
        stroke-linejoin="round"
      />
      {/* Horizontal concrete bands & vertical slit windows */}
      <line x1="-206" y1="-92" x2="-130" y2="-84" stroke="#E5DDD0" stroke-width="2.4" />
      <line x1="-202" y1="-58" x2="-130" y2="-52" stroke="#E5DDD0" stroke-width="2.4" />
      {[-190, -176, -162, -148].map((wx) => (
        <g key={`lw1-${wx}`}>
          <rect x={wx} y="-108" width="4" height="14" fill="#3B2E2A" />
          <rect x={wx} y="-78" width="4" height="18" fill="#3B2E2A" />
          <rect x={wx} y="-46" width="4" height="18" fill="#3B2E2A" />
        </g>
      ))}

      {/* Inner-left concrete stairwell + terracotta wing */}
      <rect x="-130" y="-114" width="22" height="98" fill="#C7CCD1" stroke={s} stroke-width="2.2" />
      <polygon
        points="-108,-112 -42,-98 -42,-14 -108,-14"
        fill="#C85E36"
        stroke={s}
        stroke-width="2.4"
        stroke-linejoin="round"
      />
      {[-98, -84, -70, -56].map((wx) => (
        <g key={`lw2-${wx}`}>
          <rect x={wx} y="-96" width="4" height="18" fill="#3B2E2A" />
          <rect x={wx} y="-66" width="4" height="20" fill="#3B2E2A" />
          <rect x={wx} y="-38" width="4" height="16" fill="#3B2E2A" />
        </g>
      ))}

      {/* Far-right angled terracotta wing */}
      <polygon
        points="210,-125 130,-112 130,-16 196,-16"
        fill="#B5522C"
        stroke={s}
        stroke-width="2.4"
        stroke-linejoin="round"
      />
      <line x1="130" y1="-84" x2="206" y2="-92" stroke="#D8CFC2" stroke-width="2.4" />
      <line x1="130" y1="-52" x2="202" y2="-58" stroke="#D8CFC2" stroke-width="2.4" />
      {[144, 158, 172, 186].map((wx) => (
        <g key={`rw1-${wx}`}>
          <rect x={wx} y="-108" width="4" height="14" fill="#3B2E2A" />
          <rect x={wx} y="-78" width="4" height="18" fill="#3B2E2A" />
          <rect x={wx} y="-46" width="4" height="18" fill="#3B2E2A" />
        </g>
      ))}

      {/* Inner-right concrete stairwell + terracotta wing */}
      <rect x="108" y="-114" width="22" height="98" fill="#9FA6AE" stroke={s} stroke-width="2.2" />
      <polygon
        points="42,-98 108,-112 108,-14 42,-14"
        fill="#BD5630"
        stroke={s}
        stroke-width="2.4"
        stroke-linejoin="round"
      />
      {[52, 66, 80, 94].map((wx) => (
        <g key={`rw2-${wx}`}>
          <rect x={wx} y="-96" width="4" height="18" fill="#3B2E2A" />
          <rect x={wx} y="-66" width="4" height="20" fill="#3B2E2A" />
          <rect x={wx} y="-38" width="4" height="16" fill="#3B2E2A" />
        </g>
      ))}

      {/* Central Grey Concrete Portal Block */}
      <polygon
        points="-48,-126 48,-126 42,-12 -42,-12"
        fill="#9EA5AD"
        stroke={s}
        stroke-width="2.6"
        stroke-linejoin="round"
      />
      <polygon points="0,-126 48,-126 42,-12 0,-12" fill="#828A93" opacity="0.55" />
      {/* Recessed glass atrium entrance */}
      <rect x="-28" y="-56" width="56" height="44" rx="3" fill="#637E96" stroke={s} stroke-width="2" />
      <line x1="0" y1="-56" x2="0" y2="-12" stroke="#DCEBF7" stroke-width="1.8" />
      <line x1="-28" y1="-34" x2="28" y2="-34" stroke="#DCEBF7" stroke-width="1.6" />
      {/* AMRITA signage */}
      <text x="0" y="-88" text-anchor="middle" font-size="14" font-weight="900" fill="#FFFDF8" letter-spacing="1.2">
        AMRITA
      </text>
      <text x="0" y="-76" text-anchor="middle" font-size="4.6" font-weight="800" fill="#ECE7DC">
        VISHWA VIDYAPEETHAM
      </text>

      {/* Two iconic circular brick rotundas on the lawn */}
      <g transform="translate(22 36)">
        <ellipse cx="0" cy="8" rx="18" ry="6" fill="#2D2424" opacity="0.2" />
        <rect x="-15" y="-12" width="30" height="20" rx="5" fill="#D66D42" stroke={s} stroke-width="1.8" />
        <ellipse cx="0" cy="-12" rx="15" ry="5" fill="#E8916B" stroke={s} stroke-width="1.6" />
        <rect x="-5" y="-2" width="10" height="10" fill="#5A3E2E" />
      </g>
      <g transform="translate(64 50)">
        <ellipse cx="0" cy="7" rx="15" ry="5" fill="#2D2424" opacity="0.2" />
        <rect x="-12" y="-10" width="24" height="17" rx="4" fill="#C85E36" stroke={s} stroke-width="1.8" />
        <ellipse cx="0" cy="-10" rx="12" ry="4" fill="#E07D55" stroke={s} stroke-width="1.6" />
        <rect x="-4" y="-2" width="8" height="9" fill="#5A3E2E" />
      </g>

      {/* Ringed Oval Fountain in the lower forecourt */}
      <g transform="translate(95 88)">
        <ellipse cx="0" cy="0" rx="34" ry="18" fill="#E8D8B5" stroke={s} stroke-width="1.8" />
        <ellipse cx="0" cy="0" rx="28" ry="14" fill="#6CC4E8" stroke={s} stroke-width="1.5" />
        <ellipse cx="0" cy="0" rx="12" ry="6" fill="#9BC472" stroke={s} stroke-width="1.4" />
      </g>

      {/* Signboard */}
      <g transform="translate(0 128)" pointer-events="none">
        <rect x="-86" y="-13" width="172" height="26" rx="13" fill="#B5522C" stroke={s} stroke-width="2.2" />
        <text x="0" y="4" text-anchor="middle" font-size="11" font-weight="900" fill="#FFFDF8">
          Amrita Academic Block
        </text>
      </g>
    </g>
  );
}
