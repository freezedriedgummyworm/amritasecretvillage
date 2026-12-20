import { FruitAvatar } from './FruitAvatar';
import { AdminAvatar, MiniCrown } from './AdminAvatar';
import { DropItemSvg } from './DropItemSvg';
import type { VillagerPreview } from '../types';

interface PalettePair {
  wallL: string;
  wallR: string;
  roofL: string;
  roofR: string;
}

const PASTEL_HOUSES: PalettePair[] = [
  { wallL: '#FFF3DC', wallR: '#EAD4B2', roofL: '#D46B43', roofR: '#AE4F2D' },
  { wallL: '#FFE9E1', wallR: '#E8C7BC', roofL: '#4B8E85', roofR: '#366E66' },
  { wallL: '#FFF7D6', wallR: '#E8D9A5', roofL: '#567BB0', roofR: '#3E5E8C' },
  { wallL: '#F2E8FF', wallR: '#D9C7EE', roofL: '#C95B7A', roofR: '#9F3F5B' },
  { wallL: '#E7F5E4', wallR: '#CBE0C7', roofL: '#D4923B', roofR: '#AD7123' },
];

type LaneVibe = 'maggi' | 'biryani' | 'tech' | 'indie' | 'pastel';

function detectLaneVibe(laneName?: string): LaneVibe {
  const n = (laneName ?? '').toLowerCase();
  if (n.includes('maggi')) return 'maggi';
  if (n.includes('biryani')) return 'biryani';
  if (n.includes('coder') || n.includes('tech') || n.includes('gamer')) return 'tech';
  if (n.includes('indie')) return 'indie';
  return 'pastel';
}

interface IsometricHouseProps {
  resident: VillagerPreview;
  laneName?: string;
  isMe: boolean;
  isAdminResident: boolean;
  adminRealName?: string;
  onTap: () => void;
}

export function IsometricHouse({
  resident,
  laneName,
  isMe,
  isAdminResident,
  adminRealName,
  onTap,
}: IsometricHouseProps) {
  const vibe = detectLaneVibe(laneName);

  const pal: PalettePair =
    vibe === 'biryani'
      ? { wallL: '#FAE6C3', wallR: '#E0C090', roofL: '#CC5E33', roofR: '#9E4220' }
      : vibe === 'tech'
      ? { wallL: '#505B78', wallR: '#3A435C', roofL: '#363E57', roofR: '#252B3D' }
      : vibe === 'indie'
      ? { wallL: '#F5E4B8', wallR: '#DEC68E', roofL: '#6A5B8C', roofR: '#4F426E' }
      : PASTEL_HOUSES[resident.houseIndex % PASTEL_HOUSES.length];

  const showScooter = vibe === 'pastel' && resident.houseIndex % 2 === 1;

  return (
    <button
      type="button"
      onClick={onTap}
      class="group relative flex flex-col items-center focus:outline-none active:scale-95"
      style={{ width: 132 }}
    >
      {/* Roof status badges: IMPOSTER or PRADHAN */}
      {resident.isImposter && (
        <div class="absolute -top-3 z-20 rounded-md border-[1.5px] border-[#2d2424] bg-[#DF3B3B] px-2 py-0.5 text-[9.5px] font-black tracking-wider text-white shadow">
          IMPOSTER ?
        </div>
      )}
      {!resident.isImposter && resident.isPradhan && (
        <div class="absolute -top-3 z-20 flex items-center gap-1 rounded-full border-[1.5px] border-[#2d2424] bg-[#FFE17D] px-2 py-0.5 text-[9px] font-black text-[#4B2E1E] shadow">
          <MiniCrown size={11} />
          PRADHAN
        </div>
      )}

      {/* Hand-crafted Cel-Shaded Storybook Cottage SVG */}
      <svg width="128" height="106" viewBox="0 0 132 110" aria-hidden="true">
        {/* Grounded soft elliptical drop shadow */}
        <ellipse cx="66" cy="84" rx="54" ry="20" fill="#2d2424" opacity="0.18" />

        {/* Lush sage garden lawn diamond */}
        <polygon
          points="66,102 124,73 66,44 8,73"
          fill={isMe ? '#B9DD84' : '#9DC270'}
          stroke={isMe ? '#E5A31A' : '#587E3A'}
          stroke-width={isMe ? '2.5' : '1.4'}
        />

        {/* Picket fence corner accent */}
        <path
          d="M16 74 L30 81 M20 71 V78 M26 74 V81"
          stroke="#F4E5C8"
          stroke-width="2.4"
          stroke-linecap="round"
        />

        {/* Isometric walls (2-tone cel-shaded) */}
        <polygon
          points="28,48 66,68 66,90 28,70"
          fill={pal.wallL}
          stroke="#2d2424"
          stroke-width="1.8"
          stroke-linejoin="round"
        />
        <polygon
          points="66,68 104,48 104,70 66,90"
          fill={pal.wallR}
          stroke="#2d2424"
          stroke-width="1.8"
          stroke-linejoin="round"
        />

        {/* Roof (2-tone pitched roof with crisp dark outline) */}
        <polygon
          points="20,48 66,18 66,69 20,48"
          fill={pal.roofL}
          stroke="#2d2424"
          stroke-width="1.9"
          stroke-linejoin="round"
        />
        <polygon
          points="66,18 112,48 66,69"
          fill={pal.roofR}
          stroke="#2d2424"
          stroke-width="1.9"
          stroke-linejoin="round"
        />

        {/* Chimney on non-tech houses */}
        {vibe !== 'tech' && (
          <g>
            <rect x="38" y="20" width="9" height="14" rx="1" fill="#C97B56" stroke="#2d2424" stroke-width="1.5" />
            <rect x="36.5" y="18" width="12" height="4" rx="1" fill="#9E5636" stroke="#2d2424" stroke-width="1.4" />
          </g>
        )}

        {/* Glowing warm windows + wooden front door */}
        <rect
          x="36"
          y="58"
          width="11"
          height="10"
          rx="1.5"
          fill={resident.isSleeping ? '#8D98A6' : vibe === 'tech' ? '#7CEBFF' : '#FFE38A'}
          stroke="#2d2424"
          stroke-width="1.4"
          transform="skewY(26)"
        />
        <rect
          x="50"
          y="58"
          width="9"
          height="10"
          rx="1.5"
          fill={resident.isSleeping ? '#8D98A6' : vibe === 'tech' ? '#FF8AE2' : '#FFE38A'}
          stroke="#2d2424"
          stroke-width="1.4"
          transform="skewY(26)"
        />
        <rect
          x="78"
          y="104"
          width="13"
          height="17"
          rx="2"
          fill={vibe === 'tech' ? '#2A3147' : '#965F36'}
          stroke="#2d2424"
          stroke-width="1.5"
          transform="skewY(-26)"
        />

        {/* Marigold flower pot by the doorstep */}
        <g transform="translate(97 70)">
          <rect x="-4" y="0" width="8" height="6" rx="1.5" fill="#C9643B" stroke="#2d2424" stroke-width="1.2" />
          <circle cx="-2" cy="-2" r="2.6" fill="#FFAE2B" stroke="#2d2424" stroke-width="1" />
          <circle cx="2.5" cy="-1.5" r="2.3" fill="#FF8C24" stroke="#2d2424" stroke-width="1" />
        </g>

        {/* --- LANE-SPECIFIC PROPS --- */}

        {/* 2 AM Maggi Lane: Twinkling Fairy Lights + Steaming Noodle Bowl */}
        {vibe === 'maggi' && (
          <g>
            <path d="M22 49 Q44 63 66 68 Q88 63 110 49" fill="none" stroke="#2d2424" stroke-width="1.1" />
            {[
              [30, 54, '#FFE169'],
              [44, 61, '#FFB347'],
              [58, 66, '#FFE169'],
              [76, 65, '#FF8FB1'],
              [92, 58, '#FFE169'],
              [104, 52, '#FFB347'],
            ].map(([fx, fy, fc], i) => (
              <circle
                key={i}
                cx={fx as number}
                cy={fy as number}
                r="2.4"
                fill={fc as string}
                class="anim-fairy"
                style={{ animationDelay: `${i * 0.28}s` }}
              />
            ))}
            {/* Tiny steaming Maggi bowl */}
            <g transform="translate(65 89)">
              <path d="M-7 0 H7 A7 6 0 0 1 -7 0 Z" fill="#FFFDF5" stroke="#2d2424" stroke-width="1.3" />
              <path d="M-5 -1 Q0 -4 5 -1" stroke="#F7C948" stroke-width="2" fill="none" />
            </g>
          </g>
        )}

        {/* Biryani Purists Enclave: Copper Handi Pots */}
        {vibe === 'biryani' && (
          <g transform="translate(56 88)">
            <ellipse cx="0" cy="4" rx="8" ry="5.5" fill="#D97C38" stroke="#2d2424" stroke-width="1.4" />
            <ellipse cx="0" cy="-1" rx="6" ry="2.2" fill="#F2A45A" stroke="#2d2424" stroke-width="1.2" />
            <ellipse cx="12" cy="6" rx="5.5" ry="4" fill="#C46629" stroke="#2d2424" stroke-width="1.3" />
          </g>
        )}

        {/* Tech & Gamer / Midnight Coders Row: Neon Roof Strip + Solar Panel */}
        {vibe === 'tech' && (
          <g>
            <line x1="22" y1="48" x2="66" y2="68" stroke="#47F3FF" stroke-width="2.6" stroke-linecap="round" />
            <line x1="66" y1="68" x2="110" y2="48" stroke="#FF5CE1" stroke-width="2.6" stroke-linecap="round" />
            <polygon
              points="46,31 64,23 78,31 60,39"
              fill="#2B72B8"
              stroke="#2d2424"
              stroke-width="1.3"
            />
            <line x1="55" y1="27" x2="69" y2="35" stroke="#7AD3FF" stroke-width="1" />
          </g>
        )}

        {/* Indie Music Corner: Rooftop Vinyl Disc + Cozy Bonfire */}
        {vibe === 'indie' && (
          <g>
            <g transform="translate(66 36)">
              <ellipse cx="0" cy="0" rx="13" ry="7.5" fill="#2A262E" stroke="#2d2424" stroke-width="1.4" />
              <ellipse cx="0" cy="0" rx="5" ry="3" fill="#F26A4B" />
            </g>
            <g transform="translate(64 90)">
              <path d="M-6 3 L6 1 M-5 0 L5 4" stroke="#6E4424" stroke-width="2" stroke-linecap="round" />
              <path d="M0 -7 Q5 -1 0 3 Q-5 -1 0 -7 Z" fill="#FF9824" stroke="#D94E18" stroke-width="1" class="anim-fairy" />
            </g>
          </g>
        )}

        {/* Pastel Lanes: Striped Awning + Tiny Parked Scooter */}
        {vibe === 'pastel' && (
          <g>
            <polygon points="73,65 95,54 100,60 78,71" fill="#F26A4B" stroke="#2d2424" stroke-width="1.3" />
            <line x1="80" y1="62" x2="85" y2="68" stroke="#FFFDF8" stroke-width="2.2" />
            <line x1="88" y1="58" x2="93" y2="64" stroke="#FFFDF8" stroke-width="2.2" />
            {showScooter && (
              <g transform="translate(46 86)">
                <circle cx="-5" cy="4" r="3" fill="#2d2424" />
                <circle cx="6" cy="4" r="3" fill="#2d2424" />
                <path d="M-6 2 H5 L7 -4 H3" fill="none" stroke="#53B8C4" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" />
              </g>
            )}
          </g>
        )}

        {/* Cute cobwebs if inactive 3+ days */}
        {resident.isSleeping && (
          <g opacity="0.9">
            <path d="M24 46 L38 46 M24 46 L35 54 M24 46 L27 58" stroke="#FFFFFF" stroke-width="1.3" />
            <path d="M28 46 Q30 50 26 52 M33 46 Q35 52 27 56" stroke="#FFFFFF" stroke-width="1" fill="none" />
          </g>
        )}
      </svg>

      {/* Sleeping / Studying wooden board */}
      {resident.isSleeping && (
        <div class="absolute left-1/2 top-11 z-10 -translate-x-1/2 whitespace-nowrap rounded border-[1.5px] border-[#2d2424] bg-[#F5E6CC] px-1.5 py-0.5 text-[8.5px] font-extrabold text-bark shadow-sm">
          💤 Sleeping / Studying
        </div>
      )}

      {/* Resident Fruit Avatar on porch with gentle bobbing animation */}
      <div class="anim-bob pointer-events-none absolute bottom-5 left-2 z-10">
        {isAdminResident ? (
          <AdminAvatar fruitId={resident.fruitId} paletteId={resident.paletteId} size={36} />
        ) : (
          <FruitAvatar fruitId={resident.fruitId} paletteId={resident.paletteId} size={38} />
        )}
      </div>

      {/* Lawn items (Doorstep Drops!) */}
      {resident.lawnItems && resident.lawnItems.length > 0 && (
        <div class="pointer-events-none absolute bottom-5 right-2 z-10 flex items-center gap-0.5 rounded-full border border-[#2d2424]/20 bg-white/90 px-1 py-0.5 shadow-sm">
          {resident.lawnItems.slice(0, 2).map((item, idx) => (
            <DropItemSvg key={`${item}-${idx}`} item={item} size={17} />
          ))}
        </div>
      )}

      {/* Nameplate */}
      <div class="-mt-1 max-w-[120px] truncate rounded-full border-[1.5px] border-[#2d2424] bg-[#FFFDF7] px-2.5 py-0.5 text-[9.5px] font-extrabold text-bark shadow-sm">
        {isMe ? 'YOU' : isAdminResident ? `${adminRealName ?? 'Admin'} 👑` : resident.displayName.split(' ').slice(-1)[0]}
      </div>
    </button>
  );
}
