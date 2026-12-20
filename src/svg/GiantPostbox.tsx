/** The Giant Hot Pink Postbox — pure inline SVG with GPU-only CSS animations. */
export function GiantPostbox({ width = 150 }: { width?: number }) {
  return (
    <svg width={width} height={(width * 220) / 160} viewBox="0 0 160 220" aria-label="Giant Hot Pink Postbox">
      <defs>
        <linearGradient id="pbBody" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stop-color="#C9246B" />
          <stop offset="35%" stop-color="#F0559A" />
          <stop offset="70%" stop-color="#E8418A" />
          <stop offset="100%" stop-color="#B81D60" />
        </linearGradient>
        <radialGradient id="pbBeacon" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stop-color="#B9FFB0" stop-opacity="0.95" />
          <stop offset="100%" stop-color="#5CE65C" stop-opacity="0" />
        </radialGradient>
      </defs>

      {/* plinth + shadow */}
      <ellipse cx="80" cy="208" rx="66" ry="10" fill="#4B2E1E" opacity="0.18" />
      <ellipse cx="80" cy="200" rx="60" ry="12" fill="#CFC2AE" stroke="#8E7E66" stroke-width="2" />

      {/* base */}
      <rect x="32" y="178" width="96" height="20" rx="6" fill="#A81B57" stroke="#4B2E1E" stroke-width="2.4" />

      {/* body */}
      <rect x="38" y="62" width="84" height="120" rx="8" fill="url(#pbBody)" stroke="#4B2E1E" stroke-width="2.6" />

      {/* dome cap */}
      <path d="M32 66 C32 34 128 34 128 66 Z" fill="#F36BA8" stroke="#4B2E1E" stroke-width="2.6" />
      <rect x="30" y="62" width="100" height="9" rx="4" fill="#D93A80" stroke="#4B2E1E" stroke-width="2.2" />

      {/* green beacon */}
      <g transform="translate(80 30)">
        <circle class="anim-beacon" r="18" fill="url(#pbBeacon)" />
      </g>
      <rect x="72" y="32" width="16" height="6" rx="2" fill="#6B6B73" stroke="#4B2E1E" stroke-width="1.6" />
      <path d="M72 33 C72 20 88 20 88 33 Z" fill="#6CF06C" stroke="#2F6B2F" stroke-width="1.8" />
      <path d="M76 28 C76 24 79 23 80 23" stroke="#E7FFE3" stroke-width="1.6" fill="none" stroke-linecap="round" />

      {/* TALK TO ADMIN band */}
      <rect x="42" y="78" width="76" height="16" rx="4" fill="#B81D60" opacity="0.55" />
      <text
        x="80"
        y="90.5"
        text-anchor="middle"
        font-size="11"
        font-weight="900"
        fill="#FFF4F9"
        letter-spacing="0.6"
        font-family="ui-rounded, system-ui, sans-serif"
      >
        TALK TO ADMIN
      </text>

      {/* glowing slot */}
      <rect x="54" y="101" width="52" height="11" rx="3" fill="#FFE27A" opacity="0.55" />
      <rect x="57" y="103" width="46" height="7" rx="2.5" fill="#3A1D10" />

      {/* door with stickers */}
      <rect x="52" y="120" width="56" height="50" rx="5" fill="#E0397F" stroke="#4B2E1E" stroke-width="2" />
      <circle cx="104" cy="145" r="2.4" fill="#FFD23F" stroke="#4B2E1E" stroke-width="1.2" />
      {/* mango sticker */}
      <ellipse cx="66" cy="134" rx="6" ry="7.5" fill="#FFCA45" stroke="#4B2E1E" stroke-width="1.3" transform="rotate(14 66 134)" />
      <circle cx="64.5" cy="133" r="0.9" fill="#4B2E1E" />
      <circle cx="68" cy="133.5" r="0.9" fill="#4B2E1E" />
      {/* music note sticker */}
      <path d="M86 126 L86 138 M86 126 L94 124 L94 136" stroke="#7B4BD6" stroke-width="2.2" fill="none" stroke-linecap="round" />
      <circle cx="84" cy="138.5" r="2.6" fill="#7B4BD6" />
      <circle cx="92" cy="136.5" r="2.6" fill="#7B4BD6" />
      {/* smiley sticker */}
      <circle cx="74" cy="156" r="7" fill="#FFE15C" stroke="#4B2E1E" stroke-width="1.3" />
      <circle cx="71.6" cy="154.5" r="0.9" fill="#4B2E1E" />
      <circle cx="76.4" cy="154.5" r="0.9" fill="#4B2E1E" />
      <path d="M71 157.5 Q74 160.5 77 157.5" stroke="#4B2E1E" stroke-width="1.2" fill="none" stroke-linecap="round" />

      {/* corkboard on the side */}
      <rect x="124" y="104" width="30" height="36" rx="3" fill="#C99A62" stroke="#4B2E1E" stroke-width="2" />
      <rect x="128" y="108" width="11" height="9" fill="#FFFDF4" />
      <rect x="141" y="110" width="9" height="11" fill="#FFF3A8" />
      <rect x="129" y="121" width="12" height="14" fill="#FFE1EC" />

      {/* drifting paper planes */}
      <g transform="translate(26 96)">
        <path class="anim-plane" d="M0 0 L18 6 L0 12 L5 6 Z" fill="#FFFFFF" stroke="#C0396F" stroke-width="1.2" stroke-linejoin="round" />
      </g>
      <g transform="translate(10 124)">
        <path
          class="anim-plane"
          style={{ animationDelay: '1.4s' }}
          d="M0 0 L14 5 L0 10 L4 5 Z"
          fill="#FFE1EC"
          stroke="#C0396F"
          stroke-width="1.1"
          stroke-linejoin="round"
        />
      </g>
    </svg>
  );
}
