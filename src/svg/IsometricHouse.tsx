import { getPalette } from '../data/fruits';
import type { DropItemId, FruitId, PaletteDef, VillagerPreview } from '../types';

type LaneVibe = 'maggi' | 'biryani' | 'tech' | 'indie' | 'pastel';

function detectLaneVibe(laneName?: string): LaneVibe {
  const n = (laneName ?? '').toLowerCase();
  if (n.includes('maggi')) return 'maggi';
  if (n.includes('biryani')) return 'biryani';
  if (n.includes('coder') || n.includes('tech') || n.includes('gamer')) return 'tech';
  if (n.includes('indie')) return 'indie';
  return 'pastel';
}

function LawnDropMini({ item, x, y }: { item: DropItemId; x: number; y: number }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <ellipse cx="0" cy="4" rx="6" ry="2.2" fill="#2d2424" opacity="0.2" />
      {item === 'chai' && (
        <path d="M-4 -4 H4 L3 3 H-3 Z" fill="#D98B48" stroke="#2d2424" stroke-width="1.2" />
      )}
      {item === 'vinyl' && (
        <g>
          <circle cx="0" cy="0" r="5" fill="#2A262E" stroke="#2d2424" stroke-width="1.1" />
          <circle cx="0" cy="0" r="1.8" fill="#F26A4B" />
        </g>
      )}
      {item === 'cactus' && (
        <g>
          <rect x="-3" y="0" width="6" height="4" rx="1" fill="#C9643B" stroke="#2d2424" stroke-width="1" />
          <rect x="-2" y="-6" width="4" height="7" rx="2" fill="#5EA853" stroke="#2d2424" stroke-width="1" />
        </g>
      )}
      {item === 'samosa' && (
        <path d="M0 -5 L5 3 Q0 5 -5 3 Z" fill="#E8A243" stroke="#2d2424" stroke-width="1.1" />
      )}
      {item === 'sticker' && (
        <circle cx="0" cy="0" r="4.5" fill="#FF6AC1" stroke="#2d2424" stroke-width="1.1" />
      )}
      {item === 'note' && (
        <rect x="-4.5" y="-4" width="9" height="8" rx="1" fill="#FFF2A8" stroke="#2d2424" stroke-width="1.1" />
      )}
    </g>
  );
}

/** Standard wooden door with knob + stone step + 2 warm mullioned windows */
function DoorAndWindows({
  sleeping,
  doorY = -3,
  doorH = 19,
  winY = -24,
  winSpread = 16,
  archColor,
}: {
  sleeping?: boolean;
  doorY?: number;
  doorH?: number;
  winY?: number;
  winSpread?: number;
  archColor?: string;
}) {
  const winFill = sleeping ? '#8E99A8' : '#FFE484';
  return (
    <g>
      {/* Stone doorstep */}
      <ellipse cx="0" cy={doorY + 2} rx="10" ry="3.2" fill="#CFC4B2" stroke="#2d2424" stroke-width="1.1" />
      {/* Optional decorative porch arch */}
      {archColor && (
        <path
          d={`M -9 ${doorY} V ${doorY - doorH + 5} A 9 9 0 0 1 9 ${doorY - doorH + 5} V ${doorY} Z`}
          fill={archColor}
          stroke="#2d2424"
          stroke-width="1.4"
        />
      )}
      {/* Recessed wooden door */}
      <path
        d={`M -6.5 ${doorY} V ${doorY - doorH + 5} A 6.5 6.5 0 0 1 6.5 ${doorY - doorH + 5} V ${doorY} Z`}
        fill="#8C5832"
        stroke="#2d2424"
        stroke-width="1.5"
      />
      <circle cx="3.2" cy={doorY - doorH * 0.45} r="1.2" fill="#FFD23F" />

      {/* 2 Glowing warm windows with cross mullions */}
      {[-winSpread, winSpread].map((wx, i) => (
        <g key={i} transform={`translate(${wx} ${winY})`}>
          <rect x="-5.5" y="-5.5" width="11" height="11" rx="2" fill={winFill} stroke="#2d2424" stroke-width="1.4" />
          <line x1="0" y1="-5.5" x2="0" y2="5.5" stroke="#2d2424" stroke-width="1" />
          <line x1="-5.5" y1="0" x2="5.5" y2="0" stroke="#2d2424" stroke-width="1" />
        </g>
      ))}
    </g>
  );
}

/** Procedural 25-fruit architectural silhouette builder anchored at (0, 0) */
export function renderFruitHouse(
  fruit: FruitId,
  p: PaletteDef,
  flags: { sleeping?: boolean }
) {
  const s = '#2d2424';
  switch (fruit) {
    case 'mango':
      return (
        <g>
          {/* Curved stem chimney */}
          <path d="M-2 -68 C-2 -78 6 -82 10 -80" stroke="#6B4423" stroke-width="4" fill="none" stroke-linecap="round" />
          <path d="M2 -75 C12 -82 22 -78 20 -70 C13 -68 6 -70 2 -75 Z" fill="#5EA848" stroke={s} stroke-width="1.5" />
          {/* Asymmetric curved teardrop dome body sloping right */}
          <path d="M-30 -2 C-34 -30 -24 -64 -2 -69 C18 -72 34 -50 32 -20 C31 -8 24 -2 18 -2 Z" fill={p.fill} stroke={s} stroke-width="1.7" />
          <path d="M12 -64 C28 -54 33 -30 31 -12 C28 -4 22 -2 16 -2 L14 -64 Z" fill={p.shade} opacity="0.42" />
          <path d="M-20 -46 C-16 -56 -8 -61 -2 -62" stroke={p.highlight} stroke-width="3.2" fill="none" stroke-linecap="round" opacity="0.7" />
          {/* Green leaf awning over door */}
          <path d="M-12 -24 Q0 -31 12 -24 Q0 -19 -12 -24 Z" fill="#5EA848" stroke={s} stroke-width="1.4" />
          <DoorAndWindows sleeping={flags.sleeping} winY={-36} winSpread={15} />
        </g>
      );

    case 'strawberry':
      return (
        <g>
          {/* Tapered plump berry cottage body */}
          <path d="M-26 -2 C-32 -22 -32 -48 -18 -58 L18 -58 C32 -48 32 -22 26 -2 Z" fill={p.fill} stroke={s} stroke-width="1.7" />
          <path d="M12 -58 C26 -48 29 -22 24 -2 L12 -2 Z" fill={p.shade} opacity="0.35" />
          {/* Scalloped green calyx leaf roof cap */}
          <path d="M-33 -48 Q-20 -66 0 -72 Q20 -66 33 -48 Q22 -42 12 -49 Q0 -40 -12 -49 Q-22 -42 -33 -48 Z" fill="#52A447" stroke={s} stroke-width="1.7" stroke-linejoin="round" />
          <path d="M0 -72 L0 -80" stroke="#4D7E38" stroke-width="3.5" stroke-linecap="round" />
          {/* Pale-yellow seed dots on walls */}
          {[[-21, -16], [21, -16], [-23, -34], [23, -34], [0, -40]].map(([sx, sy], i) => (
            <ellipse key={i} cx={sx} cy={sy} rx="1.4" ry="2.2" fill="#FFF3B0" />
          ))}
          <DoorAndWindows sleeping={flags.sleeping} winY={-30} winSpread={14} />
        </g>
      );

    case 'watermelon':
      return (
        <g>
          {/* Wide curved half-rind green arch roof with dark stripes */}
          <path d="M-38 -2 A38 46 0 0 1 38 -2 Z" fill="#469648" stroke={s} stroke-width="1.8" />
          <path d="M-24 -38 Q-18 -20 -22 -2 M0 -48 Q2 -24 0 -2 M24 -38 Q18 -20 22 -2" stroke="#2D6830" stroke-width="4" fill="none" opacity="0.6" />
          {/* White rind inner trim + bright pink/palette slice gable face */}
          <path d="M-30 -2 A30 37 0 0 1 30 -2 Z" fill="#EAF7E0" stroke={s} stroke-width="1.4" />
          <path d="M-26 -2 A26 32 0 0 1 26 -2 Z" fill={p.fill} stroke={s} stroke-width="1.4" />
          {/* Teardrop dark seeds */}
          {[[-14, -22], [14, -22], [0, -28]].map(([sx, sy], i) => (
            <circle key={i} cx={sx} cy={sy} r="1.6" fill="#2d2424" />
          ))}
          <DoorAndWindows sleeping={flags.sleeping} doorH={16} winY={-16} winSpread={15} />
        </g>
      );

    case 'pineapple':
      return (
        <g>
          {/* Tall jagged spiky green crown roof */}
          <path
            d="M-18 -52 L-26 -72 L-10 -60 L-12 -84 L0 -66 L12 -84 L10 -60 L26 -72 L18 -52 Z"
            fill="#4DA247"
            stroke={s}
            stroke-width="1.7"
            stroke-linejoin="round"
          />
          {/* Rounded golden-textured walls with diamond crosshatch */}
          <rect x="-26" y="-54" width="52" height="52" rx="16" fill={p.fill} stroke={s} stroke-width="1.7" />
          <path d="M-22 -42 L22 -14 M22 -42 L-22 -14 M-22 -28 L12 -4 M22 -28 L-12 -4" stroke={p.shade} stroke-width="1.4" opacity="0.55" />
          <DoorAndWindows sleeping={flags.sleeping} winY={-33} winSpread={14} />
        </g>
      );

    case 'dragonfruit':
      return (
        <g>
          {/* Layered magenta-tipped spiky flame roof tiles with green curls */}
          <path
            d="M-32 -36 L-36 -56 L-18 -50 L-16 -74 L0 -58 L16 -74 L18 -50 L36 -56 L32 -36 Z"
            fill={p.fill}
            stroke={s}
            stroke-width="1.7"
            stroke-linejoin="round"
          />
          <path d="M-36 -56 L-30 -52 M-16 -74 L-12 -64 M16 -74 L12 -64 M36 -56 L30 -52" stroke="#58B34C" stroke-width="2.4" stroke-linecap="round" />
          {/* Cream speckled walls */}
          <path d="M-26 -2 L-28 -44 C-28 -54 28 -54 28 -44 L26 -2 Z" fill="#FFFBF4" stroke={s} stroke-width="1.7" />
          {[[-18, -42], [18, -42], [-20, -14], [20, -14], [0, -45]].map(([sx, sy], i) => (
            <circle key={i} cx={sx} cy={sy} r="1.2" fill="#2d2424" />
          ))}
          <DoorAndWindows sleeping={flags.sleeping} winY={-28} winSpread={14} />
        </g>
      );

    case 'avocado':
      return (
        <g>
          {/* Tall pear-shaped dark green shell roof */}
          <path d="M-28 -2 C-33 -22 -24 -44 -16 -62 C-10 -75 10 -75 16 -62 C24 -44 33 -22 28 -2 Z" fill="#467332" stroke={s} stroke-width="1.8" />
          {/* Thick pale-green facade cutout */}
          <path d="M-22 -2 C-26 -20 -18 -40 -12 -54 C-7 -65 7 -65 12 -54 C18 -40 26 -20 22 -2 Z" fill={p.fill} stroke={s} stroke-width="1.3" />
          {/* Circular brown recessed pit-window above the door */}
          <circle cx="0" cy="-38" r="9.5" fill="#7D4A2A" stroke={s} stroke-width="1.5" />
          <circle cx="0" cy="-38" r="5" fill={flags.sleeping ? '#8E99A8' : '#FFE484'} stroke={s} stroke-width="1.2" />
          <DoorAndWindows sleeping={flags.sleeping} doorH={17} winY={-18} winSpread={14} />
        </g>
      );

    case 'banana':
      return (
        <g>
          {/* Curved crescent chalet body */}
          <path d="M-32 -2 C-36 -26 -24 -52 -4 -58 C18 -62 34 -42 32 -2 Z" fill={p.fill} stroke={s} stroke-width="1.7" />
          {/* Sloped peel-flap roof overhangs at both gables */}
          <path d="M-38 -36 Q-20 -66 0 -66 Q20 -66 38 -36 Q24 -42 16 -48 Q0 -54 -16 -48 Q-24 -42 -38 -36 Z" fill={p.highlight} stroke={s} stroke-width="1.6" stroke-linejoin="round" />
          <rect x="-3" y="-73" width="6" height="9" rx="2" fill="#7A5230" stroke={s} stroke-width="1.4" />
          <DoorAndWindows sleeping={flags.sleeping} winY={-32} winSpread={15} />
        </g>
      );

    case 'coconut':
      return (
        <g>
          {/* Tiny palm frond finial */}
          <path d="M0 -64 Q-12 -74 -16 -66 M0 -64 Q12 -74 16 -66 M0 -64 Q0 -78 6 -76" stroke="#4D9442" stroke-width="2.6" fill="none" stroke-linecap="round" />
          {/* Shaggy fibrous brown dome hut roof */}
          <path d="M-32 -2 C-34 -34 -24 -64 0 -64 C24 -64 34 -34 32 -2 Z" fill={p.fill} stroke={s} stroke-width="1.8" />
          <path d="M-24 -44 L-18 -38 M18 -46 L24 -40 M-8 -54 L-4 -48" stroke={p.shade} stroke-width="2" stroke-linecap="round" />
          {/* Cream arched inner doorway */}
          <DoorAndWindows sleeping={flags.sleeping} archColor="#FFFDF5" winY={-32} winSpread={15} />
        </g>
      );

    case 'kiwi':
      return (
        <g>
          {/* Fuzzy-brown oval bungalow roof */}
          <ellipse cx="0" cy="-28" rx="34" ry="28" fill="#8C603A" stroke={s} stroke-width="1.8" />
          <rect x="-30" y="-28" width="60" height="26" fill="#8C603A" />
          <line x1="-30" y1="-2" x2="30" y2="-2" stroke={s} stroke-width="1.8" />
          {/* Bright-green front gable trim + seed ring around cream window */}
          <circle cx="0" cy="-35" r="14" fill={p.fill} stroke={s} stroke-width="1.5" />
          <circle cx="0" cy="-35" r="6" fill="#FFFDF2" stroke={s} stroke-width="1.2" />
          {[0, 60, 120, 180, 240, 300].map((a) => (
            <circle
              key={a}
              cx={Math.cos((a * Math.PI) / 180) * 9.5}
              cy={-35 + Math.sin((a * Math.PI) / 180) * 9.5}
              r="1.1"
              fill="#2d2424"
            />
          ))}
          <DoorAndWindows sleeping={flags.sleeping} doorH={16} winY={-16} winSpread={17} />
        </g>
      );

    case 'lychee':
      return (
        <g>
          {/* Bumpy scalloped rosy cottage dome */}
          <path d="M-30 -2 C-34 -34 -22 -64 0 -64 C22 -64 34 -34 30 -2 Z" fill={p.fill} stroke={s} stroke-width="1.8" />
          {/* Curved scale arcs */}
          <path d="M-22 -42 Q-16 -48 -10 -42 M-6 -52 Q0 -58 6 -52 M10 -42 Q16 -48 22 -42 M-18 -26 Q-12 -32 -6 -26" fill="none" stroke={p.shade} stroke-width="1.6" stroke-linecap="round" />
          {/* Smooth pale translucent-white porch arch */}
          <DoorAndWindows sleeping={flags.sleeping} archColor="#FFF7F9" winY={-32} winSpread={15} />
        </g>
      );

    case 'blueberry':
      return (
        <g>
          {/* Distinct 5-point star calyx turret/cup on top */}
          <path d="M-12 -52 L-16 -64 L-6 -58 L0 -68 L6 -58 L16 -64 L12 -52 Z" fill={p.shade} stroke={s} stroke-width="1.6" stroke-linejoin="round" />
          {/* Squat glossy rounded dome house */}
          <path d="M-32 -2 C-36 -28 -26 -56 0 -56 C26 -56 36 -28 32 -2 Z" fill={p.fill} stroke={s} stroke-width="1.8" />
          <path d="M-20 -38 C-14 -46 -6 -49 0 -49" stroke={p.highlight} stroke-width="3.2" fill="none" stroke-linecap="round" opacity="0.75" />
          <DoorAndWindows sleeping={flags.sleeping} winY={-28} winSpread={15} />
        </g>
      );

    case 'grapes':
      return (
        <g>
          {/* Clustered multi-bubble scalloped roof (4 overlapping domes) */}
          <circle cx="-18" cy="-46" r="14" fill={p.fill} stroke={s} stroke-width="1.7" />
          <circle cx="18" cy="-46" r="14" fill={p.shade} stroke={s} stroke-width="1.7" />
          <circle cx="0" cy="-56" r="16" fill={p.fill} stroke={s} stroke-width="1.7" />
          <rect x="-26" y="-44" width="52" height="42" rx="10" fill={p.fill} stroke={s} stroke-width="1.7" />
          {/* Twisting green vine pergola over porch */}
          <path d="M-24 -26 Q-12 -32 0 -26 Q12 -32 24 -26" fill="none" stroke="#4F9A46" stroke-width="3" stroke-linecap="round" />
          <DoorAndWindows sleeping={flags.sleeping} winY={-36} winSpread={14} />
        </g>
      );

    case 'cherry':
      return (
        <g>
          {/* Arched curved stem bridge connecting twin domes */}
          <path d="M-16 -46 C-16 -72 0 -76 0 -76 C0 -76 16 -72 16 -46" fill="none" stroke="#4D8E42" stroke-width="3" stroke-linecap="round" />
          <path d="M0 -76 C10 -82 20 -78 18 -70 C10 -70 4 -72 0 -76 Z" fill="#5EA848" stroke={s} stroke-width="1.4" />
          {/* Twin connected mini-domed cottages */}
          <path d="M-34 -2 C-36 -26 -28 -48 -14 -48 C-2 -48 2 -32 0 -2 Z" fill={p.fill} stroke={s} stroke-width="1.7" />
          <path d="M0 -2 C-2 -32 2 -48 14 -48 C28 -48 36 -26 34 -2 Z" fill={p.shade} stroke={s} stroke-width="1.7" />
          <rect x="-12" y="-32" width="24" height="30" fill={p.fill} />
          <DoorAndWindows sleeping={flags.sleeping} doorH={17} winY={-26} winSpread={17} />
        </g>
      );

    case 'apple':
      return (
        <g>
          {/* Tilted wooden stem chimney + single leaf flag */}
          <path d="M0 -56 L5 -72" stroke="#6B4423" stroke-width="3.6" stroke-linecap="round" />
          <path d="M3 -67 C12 -74 21 -70 19 -62 C12 -61 6 -63 3 -67 Z" fill="#5EA848" stroke={s} stroke-width="1.4" />
          {/* Plump indented-top heart/apple roof silhouette */}
          <path d="M-28 -2 C-36 -24 -34 -56 -14 -60 C-5 -62 0 -54 0 -54 C0 -54 5 -62 14 -60 C34 -56 36 -24 28 -2 Z" fill={p.fill} stroke={s} stroke-width="1.8" />
          <path d="M-22 -42 C-18 -50 -12 -53 -8 -53" stroke={p.highlight} stroke-width="3" fill="none" stroke-linecap="round" opacity="0.72" />
          <DoorAndWindows sleeping={flags.sleeping} winY={-32} winSpread={15} />
        </g>
      );

    case 'peach':
      return (
        <g>
          {/* Soft cleft twin-curved dome roof + side leaf shutter trim */}
          <path d="M-28 -2 C-36 -26 -30 -58 -10 -62 C-2 -63 0 -56 0 -56 C0 -56 2 -63 10 -62 C30 -58 36 -26 28 -2 Z" fill={p.fill} stroke={s} stroke-width="1.8" />
          <path d="M0 -56 Q4 -36 0 -22" stroke={p.shade} stroke-width="1.6" fill="none" opacity="0.55" />
          <path d="M12 -60 C20 -68 28 -64 26 -56 C20 -55 15 -57 12 -60 Z" fill="#5EA848" stroke={s} stroke-width="1.4" />
          <DoorAndWindows sleeping={flags.sleeping} winY={-31} winSpread={15} />
        </g>
      );

    case 'pear':
      return (
        <g>
          {/* Narrow upper neck attic turret tapering smoothly down into wide rounded base */}
          <path d="M0 -72 L2 -80" stroke="#6B4423" stroke-width="3.2" stroke-linecap="round" />
          <path
            d="M-32 -2 C-36 -20 -26 -34 -16 -46 C-12 -56 -10 -72 0 -72 C10 -72 12 -56 16 -46 C26 -34 36 -20 32 -2 Z"
            fill={p.fill}
            stroke={s}
            stroke-width="1.8"
          />
          {/* Attic circular window */}
          <circle cx="0" cy="-54" r="5" fill={flags.sleeping ? '#8E99A8' : '#FFE484'} stroke={s} stroke-width="1.3" />
          <DoorAndWindows sleeping={flags.sleeping} winY={-24} winSpread={16} />
        </g>
      );

    case 'orange':
      return (
        <g>
          {/* Tiny green leaf crest */}
          <path d="M0 -62 C8 -70 18 -68 16 -60 C10 -59 4 -60 0 -62 Z" fill="#52A447" stroke={s} stroke-width="1.4" />
          {/* Spherical citrus dome */}
          <path d="M-32 -2 A32 34 0 1 1 32 -2 Z" fill={p.fill} stroke={s} stroke-width="1.8" />
          {/* Segmented wedge-pattern front attic window */}
          <circle cx="0" cy="-42" r="8" fill="#FFE699" stroke={s} stroke-width="1.3" />
          <path d="M0 -50 V-34 M-8 -42 H8" stroke={p.shade} stroke-width="1.1" />
          <DoorAndWindows sleeping={flags.sleeping} doorH={16} winY={-22} winSpread={16} />
        </g>
      );

    case 'lemon':
      return (
        <g>
          {/* Horizontal oval citrus cottage with pointed nub gables left & right */}
          <path
            d="M-40 -22 C-34 -38 -20 -48 0 -48 C20 -48 34 -38 40 -22 C36 -10 28 -2 22 -2 L-22 -2 C-28 -2 -36 -10 -40 -22 Z"
            fill={p.fill}
            stroke={s}
            stroke-width="1.8"
          />
          {/* Bright citrus awning stripes */}
          <path d="M-16 -26 H16 L18 -20 H-18 Z" fill="#FFFDF2" stroke={s} stroke-width="1.3" />
          <line x1="-8" y1="-26" x2="-8" y2="-20" stroke={p.shade} stroke-width="3" />
          <line x1="8" y1="-26" x2="8" y2="-20" stroke={p.shade} stroke-width="3" />
          <DoorAndWindows sleeping={flags.sleeping} doorH={16} winY={-34} winSpread={14} />
        </g>
      );

    case 'plum':
      return (
        <g>
          {/* Tiny angled twig chimney */}
          <path d="M4 -64 L10 -74" stroke="#6B4423" stroke-width="3.2" stroke-linecap="round" />
          {/* Tall smooth deep-curved oval roof */}
          <path d="M-28 -2 C-32 -30 -24 -66 0 -66 C24 -66 32 -30 28 -2 Z" fill={p.fill} stroke={s} stroke-width="1.8" />
          <path d="M-16 -46 C-12 -54 -6 -58 -2 -58" stroke={p.highlight} stroke-width="3" fill="none" stroke-linecap="round" opacity="0.65" />
          <DoorAndWindows sleeping={flags.sleeping} winY={-33} winSpread={14} />
        </g>
      );

    case 'pomegranate':
      return (
        <g>
          {/* Spiky jagged crown turret on top */}
          <path d="M-10 -56 L-13 -70 L-4 -62 L0 -72 L4 -62 L13 -70 L10 -56 Z" fill={p.fill} stroke={s} stroke-width="1.6" stroke-linejoin="round" />
          {/* Faceted rounded dome */}
          <path d="M-30 -2 L-33 -28 L-20 -54 L0 -59 L20 -54 L33 -28 L30 -2 Z" fill={p.fill} stroke={s} stroke-width="1.8" stroke-linejoin="round" />
          {/* Jewel-dot accent */}
          <circle cx="0" cy="-42" r="3" fill="#FF7EA8" stroke={s} stroke-width="1" />
          <DoorAndWindows sleeping={flags.sleeping} winY={-29} winSpread={15} />
        </g>
      );

    case 'guava':
      return (
        <g>
          <path d="M0 -56 L0 -65" stroke="#6B4423" stroke-width="3" stroke-linecap="round" />
          {/* Plump slightly boxy-rounded cottage roof */}
          <rect x="-29" y="-56" width="58" height="54" rx="18" fill={p.fill} stroke={s} stroke-width="1.8" />
          {/* Pink-tinted doorway arch */}
          <DoorAndWindows sleeping={flags.sleeping} archColor="#FFB8C8" winY={-34} winSpread={15} />
        </g>
      );

    case 'papaya':
      return (
        <g>
          {/* Elongated oval pitched roof */}
          <path d="M-30 -2 C-34 -26 -24 -64 0 -68 C24 -64 34 -26 30 -2 Z" fill={p.fill} stroke={s} stroke-width="1.8" />
          {/* Dark-seed border along lintel */}
          {[-10, -5, 0, 5, 10].map((sx) => (
            <circle key={sx} cx={sx} cy="-25" r="1.4" fill="#2d2424" />
          ))}
          <DoorAndWindows sleeping={flags.sleeping} winY={-40} winSpread={13} />
        </g>
      );

    case 'passionfruit':
      return (
        <g>
          {/* Slightly wrinkled dark dome roof */}
          <path d="M-31 -2 C-34 -28 -25 -60 0 -60 C25 -60 34 -28 31 -2 Z" fill={p.fill} stroke={s} stroke-width="1.8" />
          {/* Ornate circular flower-ring window emblem above porch */}
          <circle cx="0" cy="-40" r="9" fill="#FFF2B8" stroke={s} stroke-width="1.4" />
          <circle cx="0" cy="-40" r="5" fill="#9B6EE8" stroke={s} stroke-width="1.1" />
          <DoorAndWindows sleeping={flags.sleeping} doorH={16} winY={-20} winSpread={16} />
        </g>
      );

    case 'jackfruit':
      return (
        <g>
          {/* Broad rugged sturdy house with geometric diamond bump texture */}
          <path d="M-34 -2 C-38 -28 -30 -58 0 -60 C30 -58 38 -28 34 -2 Z" fill={p.fill} stroke={s} stroke-width="2" stroke-dasharray="6 2" />
          <path d="M-31 -4 C-34 -28 -26 -54 0 -56 C26 -54 34 -28 31 -4 Z" fill={p.fill} />
          <path d="M-20 -44 L-16 -40 M16 -44 L20 -40 M-24 -26 L-20 -22 M20 -26 L24 -22" stroke={p.shade} stroke-width="2" stroke-linecap="round" />
          <DoorAndWindows sleeping={flags.sleeping} winY={-32} winSpread={16} />
        </g>
      );

    case 'fig':
    default:
      return (
        <g>
          {/* Teardrop-bulbous dome cottage */}
          <path
            d="M-30 -2 C-34 -22 -24 -40 -12 -54 C-6 -62 -4 -70 0 -70 C4 -70 6 -62 12 -54 C24 -40 34 -22 30 -2 Z"
            fill={p.fill}
            stroke={s}
            stroke-width="1.8"
          />
          {/* Deep scalloped front archway with warm cream trim */}
          <DoorAndWindows sleeping={flags.sleeping} archColor="#FFF3DC" winY={-30} winSpread={15} />
        </g>
      );
  }
}

interface FruitHouseGroupProps {
  resident: VillagerPreview;
  laneName?: string;
  isMe: boolean;
  isAdminResident: boolean;
  adminRealName?: string;
  hideLabel?: boolean;
  onActivate?: () => void;
}

/**
 * Fruit-shaped storybook house anchored strictly at ground-contact (0, 0).
 * Designed to live directly inside the unified world <svg> for exact Painter's Algorithm sorting.
 */
export function FruitHouseGroup({
  resident,
  laneName,
  isMe,
  isAdminResident,
  adminRealName,
  hideLabel = false,
  onActivate,
}: FruitHouseGroupProps) {
  const palette = getPalette(resident.paletteId);
  const vibe = detectLaneVibe(laneName);

  return (
    <g
      onClick={onActivate}
      style={{ cursor: onActivate ? 'pointer' : 'default' }}
      aria-label={resident.displayName}
    >
      {/* Trimmed garden lawn patch + stepping stones leading out from the front door */}
      <ellipse cx="0" cy="4" rx="50" ry="19" fill="#9BC46E" stroke="#6E9646" stroke-width="1.2" opacity="0.72" />
      <ellipse cx="0" cy="4" rx="44" ry="15" fill="#2d2424" opacity="0.18" />
      <ellipse cx="0" cy="10" rx="6" ry="2.4" fill="#DDD0B8" stroke="#2d2424" stroke-width="0.9" />
      <ellipse cx="-2" cy="16" rx="5" ry="2" fill="#DDD0B8" stroke="#2d2424" stroke-width="0.9" />

      {/* Highlighted yard ring for YOU */}
      {isMe && (
        <ellipse cx="0" cy="3" rx="54" ry="21" fill="none" stroke="#FFD23F" stroke-width="2.8" stroke-dasharray="7 4" />
      )}

      {/* Flanking mini picket fence + flowerbed bushes */}
      <path d="M-46 0 L-32 6 M-43 -6 V2 M-37 -3 V5 M32 6 L46 0 M37 -3 V5 M43 -6 V2" stroke="#F8EBD4" stroke-width="2.3" stroke-linecap="round" />
      <circle cx="-36" cy="5" r="4.5" fill="#5EA848" stroke="#2d2424" stroke-width="1.1" />
      <circle cx="-37" cy="3.5" r="1.5" fill="#FFAE2B" />
      <circle cx="36" cy="5" r="4.5" fill="#5EA848" stroke="#2d2424" stroke-width="1.1" />
      <circle cx="37" cy="3.5" r="1.5" fill="#FF8FB1" />

      {/* Unique Fruit Silhouette */}
      {renderFruitHouse(resident.fruitId, palette, { sleeping: resident.isSleeping })}

      {/* Lane-level architectural micro-props */}
      {vibe === 'maggi' && (
        <g transform="translate(26 4)">
          <path d="M-6 0 H6 A6 5 0 0 1 -6 0 Z" fill="#FFFDF5" stroke="#2d2424" stroke-width="1.2" />
          <path d="M-4 -1 Q0 -4 4 -1" stroke="#F7C948" stroke-width="1.8" fill="none" />
        </g>
      )}
      {vibe === 'biryani' && (
        <g transform="translate(26 4)">
          <ellipse cx="0" cy="1" rx="6" ry="4" fill="#D97C38" stroke="#2d2424" stroke-width="1.2" />
          <ellipse cx="0" cy="-2" rx="4.5" ry="1.6" fill="#F2A45A" stroke="#2d2424" stroke-width="1" />
        </g>
      )}
      {vibe === 'tech' && (
        <line x1="-22" y1="-4" x2="22" y2="-4" stroke="#47F3FF" stroke-width="2.4" stroke-linecap="round" />
      )}
      {vibe === 'indie' && (
        <g transform="translate(-26 4)">
          <circle cx="0" cy="0" r="5" fill="#2A262E" stroke="#2d2424" stroke-width="1.1" />
          <circle cx="0" cy="0" r="1.8" fill="#F26A4B" />
        </g>
      )}

      {/* Lawn Doorstep Drops */}
      {resident.lawnItems?.slice(0, 2).map((item, idx) => (
        <LawnDropMini key={`${item}-${idx}`} item={item} x={idx === 0 ? -24 : 26} y={idx === 0 ? 8 : 9} />
      ))}

      {/* Cute cobwebs if Sleeping / Studying */}
      {resident.isSleeping && (
        <g transform="translate(-22 -44)" opacity="0.9">
          <path d="M0 0 L12 0 M0 0 L9 8 M0 0 L2 11" stroke="#FFFFFF" stroke-width="1.3" />
          <rect x="6" y="18" width="54" height="13" rx="3.5" fill="#F5E6CC" stroke="#2d2424" stroke-width="1.2" />
          <text x="33" y="27" text-anchor="middle" font-size="6.4" font-weight="900" fill="#4B2E1E">
            💤 Studying
          </text>
        </g>
      )}

      {!hideLabel && (
        <FruitHouseLabel
          resident={resident}
          isMe={isMe}
          isAdminResident={isAdminResident}
          adminRealName={adminRealName}
        />
      )}
    </g>
  );
}

/** Top-layer nameplate + status badges so captions are never covered by neighbouring roofs */
export function FruitHouseLabel({
  resident,
  isMe,
  isAdminResident,
  adminRealName,
  onActivate,
}: {
  resident: VillagerPreview;
  isMe: boolean;
  isAdminResident: boolean;
  adminRealName?: string;
  onActivate?: () => void;
}) {
  const label = isMe
    ? '🏠 YOU'
    : isAdminResident
    ? `${adminRealName ?? 'Admin'} 👑`
    : resident.displayName.split(' ').slice(-1)[0];

  const pillW = Math.max(50, label.length * 6.8 + 20);

  return (
    <g
      onClick={onActivate}
      style={{ cursor: onActivate ? 'pointer' : 'default' }}
    >
      {/* IMPOSTER or PRADHAN floating roof badge */}
      {resident.isImposter && (
        <g transform="translate(0 -82)">
          <rect x="-30" y="-8" width="60" height="15" rx="4" fill="#DF3B3B" stroke="#2d2424" stroke-width="1.4" />
          <text x="0" y="2.5" text-anchor="middle" font-size="7.5" font-weight="900" fill="#FFFFFF">
            IMPOSTER ?
          </text>
        </g>
      )}
      {!resident.isImposter && resident.isPradhan && (
        <g transform="translate(0 -82)">
          <rect x="-28" y="-8" width="56" height="15" rx="7.5" fill="#FFE17D" stroke="#2d2424" stroke-width="1.4" />
          <text x="0" y="2.5" text-anchor="middle" font-size="7.2" font-weight="900" fill="#4B2E1E">
            👑 PRADHAN
          </text>
        </g>
      )}

      {/* Crisp padded pill nameplate (always on top, zero clipping) */}
      <g transform="translate(0 18)">
        <rect
          x={-pillW / 2}
          y="-8"
          width={pillW}
          height="15"
          rx="7.5"
          fill={isMe ? '#FFE484' : '#FFFDF7'}
          stroke={isMe ? '#9A5B08' : '#2d2424'}
          stroke-width={isMe ? '1.6' : '1.3'}
        />
        <text x="0" y="2.2" text-anchor="middle" font-size="7.8" font-weight="900" fill="#4B2E1E">
          {label}
        </text>
      </g>
    </g>
  );
}

/** Grey, unlit, unclaimed house anchored at ground-contact (0, 0) — stays grey until a student logs in & claims it */
export function OpenPlotGroup({
  plotNumber,
  hideLabel = false,
}: {
  plotNumber: number;
  hideLabel?: boolean;
}) {
  return (
    <g aria-label={`Unclaimed House #${plotNumber}`}>
      {/* Soft shadow + muted lawn */}
      <ellipse cx="0" cy="4" rx="40" ry="14" fill="#2d2424" opacity="0.16" />
      {/* Grey cel-shaded house body */}
      <rect x="-26" y="-44" width="52" height="42" rx="8" fill="#D1D5DB" stroke="#4B5563" stroke-width="1.6" />
      <rect x="8" y="-44" width="18" height="42" rx="4" fill="#B5BCC6" opacity="0.65" />
      {/* Muted grey pitched roof */}
      <polygon points="-32,-42 0,-64 32,-42" fill="#9CA3AF" stroke="#4B5563" stroke-width="1.7" stroke-linejoin="round" />
      <polygon points="0,-64 32,-42 0,-42" fill="#7E8694" opacity="0.55" />
      {/* Unlit grey windows */}
      <rect x="-20" y="-33" width="10" height="10" rx="2" fill="#6B7280" stroke="#4B5563" stroke-width="1.2" />
      <rect x="10" y="-33" width="10" height="10" rx="2" fill="#6B7280" stroke="#4B5563" stroke-width="1.2" />
      {/* Unclaimed grey wooden door */}
      <path d="M-6 -2 V-18 A6 6 0 0 1 6 -18 V-2 Z" fill="#6B7280" stroke="#4B5563" stroke-width="1.3" />
      {!hideLabel && <OpenPlotLabel plotNumber={plotNumber} />}
    </g>
  );
}

/** Top-layer label for unclaimed plots */
export function OpenPlotLabel({ plotNumber }: { plotNumber: number }) {
  return (
    <g transform="translate(0 15)" pointer-events="none">
      <rect x="-26" y="-7" width="52" height="13" rx="6.5" fill="#E5E7EB" stroke="#6B7280" stroke-width="1.1" />
      <text x="0" y="2" text-anchor="middle" font-size="6.4" font-weight="800" fill="#4B5563">
        #{plotNumber} Empty
      </text>
    </g>
  );
}
