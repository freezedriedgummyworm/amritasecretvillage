/** Huge pure inline SVG storybook poster: "Please don't use your real name so you can find your anonymous twin" */
export function AnonymousTwinPoster() {
  const s = '#2d2424';
  return (
    <div class="w-full">
      <svg
        viewBox="0 0 360 164"
        class="h-auto w-full drop-shadow-[0_4px_0_rgba(45,36,36,0.22)]"
        role="img"
        aria-label="Please don't use your real name so you can find your anonymous twin"
      >
        {/* Decorative masking tape corners */}
        <polygon points="16,12 48,2 54,16 22,26" fill="#FFE484" stroke={s} stroke-width="1.8" opacity="0.92" />
        <polygon points="344,12 312,2 306,16 338,26" fill="#FFE484" stroke={s} stroke-width="1.8" opacity="0.92" />

        {/* Main poster card with 2-tone cel shading */}
        <rect x="8" y="10" width="344" height="144" rx="16" fill="#FFF4D6" stroke={s} stroke-width="2.6" />
        <rect x="12" y="138" width="336" height="14" rx="8" fill="#F2D79B" opacity="0.7" />
        <rect x="16" y="18" width="328" height="128" rx="11" fill="none" stroke="#E83E8C" stroke-width="1.8" stroke-dasharray="6 4" />

        {/* Left faceless twin fruit silhouette */}
        <g transform="translate(52 78)">
          <ellipse cx="0" cy="24" rx="22" ry="7" fill={s} opacity="0.18" />
          <path d="M-20 0 C-22 -24 22 -24 20 0 C18 20 -18 20 -20 0 Z" fill="#FFB84D" stroke={s} stroke-width="2.2" />
          <path d="M4 -17 C16 -12 18 12 4 17 C13 10 13 -10 4 -17 Z" fill="#E68A1E" opacity="0.6" />
          <path d="M-1 -20 Q8 -32 18 -26 Q10 -16 -1 -20 Z" fill="#5EA848" stroke={s} stroke-width="1.8" />
          <text x="0" y="6" text-anchor="middle" font-size="18" font-weight="900" fill={s}>
            ?
          </text>
        </g>

        {/* Right matching faceless twin fruit silhouette */}
        <g transform="translate(308 78)">
          <ellipse cx="0" cy="24" rx="22" ry="7" fill={s} opacity="0.18" />
          <path d="M-20 0 C-22 -24 22 -24 20 0 C18 20 -18 20 -20 0 Z" fill="#FF7EA8" stroke={s} stroke-width="2.2" />
          <path d="M4 -17 C16 -12 18 12 4 17 C13 10 13 -10 4 -17 Z" fill="#D94B7A" opacity="0.55" />
          <path d="M-1 -20 Q8 -32 18 -26 Q10 -16 -1 -20 Z" fill="#5EA848" stroke={s} stroke-width="1.8" />
          <text x="0" y="6" text-anchor="middle" font-size="18" font-weight="900" fill={s}>
            ?
          </text>
        </g>

        {/* Top Ribbon */}
        <rect x="104" y="22" width="152" height="22" rx="11" fill="#E83E8C" stroke={s} stroke-width="2" />
        <text x="180" y="37" text-anchor="middle" font-size="10.5" font-weight="900" fill="#FFFFFF" letter-spacing="0.8">
          SECRET VILLAGE RULE
        </text>

        {/* Bold Poster Headline */}
        <text x="180" y="66" text-anchor="middle" font-size="14" font-weight="900" fill={s}>
          Please don&apos;t use your real name
        </text>
        <text x="180" y="86" text-anchor="middle" font-size="14" font-weight="900" fill="#B52267">
          so you can find your
        </text>
        <text x="180" y="108" text-anchor="middle" font-size="16" font-weight="900" fill={s}>
          anonymous twin!
        </text>

        {/* Tiny sparkles */}
        <circle cx="88" cy="40" r="2.8" fill="#FFD23F" stroke={s} stroke-width="1.2" />
        <circle cx="272" cy="40" r="2.8" fill="#FFD23F" stroke={s} stroke-width="1.2" />
        <rect x="74" y="116" width="212" height="18" rx="9" fill="#FFE8A3" stroke={s} stroke-width="1.5" />
        <text x="180" y="128" text-anchor="middle" font-size="8.2" font-weight="900" fill="#6B4A2B">
          PICK A FUN ALIAS • STAY MYSTERIOUS
        </text>
      </svg>
    </div>
  );
}
