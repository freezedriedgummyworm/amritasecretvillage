import { FruitAvatar } from './FruitAvatar';
import { IconLock } from './VillageIcons';
import type { HallDef } from '../types';

function HallArchitecture({ hall }: { hall: HallDef }) {
  const id = hall.id;
  const roof = hall.enabled ? hall.roofColor : '#7E7872';
  const accent = hall.enabled ? hall.accent : '#968F88';

  // 1. Anime Hall: Pastel lavender + cute cat-ear roof + pink/white awning
  if (id === 'anime-hall') {
    return (
      <g>
        <polygon points="24,46 76,72 76,96 24,70" fill="#DDE6FF" stroke="#2d2424" stroke-width="1.9" stroke-linejoin="round" />
        <polygon points="76,72 128,46 128,70 76,96" fill="#C2CEF5" stroke="#2d2424" stroke-width="1.9" stroke-linejoin="round" />
        <polygon points="20,46 76,20 132,46 76,72" fill="#E8E4FA" stroke="#2d2424" stroke-width="1.9" stroke-linejoin="round" />
        {/* Cute Cat-Ear Roof Sign */}
        <path
          d="M52 44 L56 18 L68 30 L84 30 L96 18 L100 44 Z"
          fill="#FFF4F8"
          stroke="#2d2424"
          stroke-width="1.8"
          stroke-linejoin="round"
        />
        <polygon points="57,34 59,23 65,30" fill="#FF9FC2" />
        <polygon points="95,34 93,23 87,30" fill="#FF9FC2" />
        <circle cx="70" cy="36" r="1.8" fill="#2d2424" />
        <circle cx="82" cy="36" r="1.8" fill="#2d2424" />
        {/* Striped Pink Awning */}
        <polygon points="82,68 122,48 127,55 87,75" fill="#FF7EA8" stroke="#2d2424" stroke-width="1.5" />
        <line x1="94" y1="62" x2="99" y2="69" stroke="#FFFFFF" stroke-width="3" />
        <line x1="108" y1="55" x2="113" y2="62" stroke="#FFFFFF" stroke-width="3" />
      </g>
    );
  }

  // 2. Dance Hall: Neon plum club + glowing disco tile floor + rooftop boombox
  if (id === 'dance-hall') {
    return (
      <g>
        {/* Colourful Disco Floor Deck in front */}
        <polygon points="76,110 130,83 96,66 42,93" fill="#2E2642" stroke="#2d2424" stroke-width="1.6" />
        <polygon points="76,105 94,96 78,88 60,97" fill="#FF6EC7" />
        <polygon points="94,96 112,87 96,79 78,88" fill="#5CE1E6" />
        <polygon points="60,97 78,88 62,80 44,89" fill="#FFE169" />
        {/* Dark violet building */}
        <polygon points="24,44 76,70 76,92 24,66" fill="#5B4878" stroke="#2d2424" stroke-width="1.9" stroke-linejoin="round" />
        <polygon points="76,70 124,46 124,68 76,92" fill="#413159" stroke="#2d2424" stroke-width="1.9" stroke-linejoin="round" />
        <polygon points="20,44 76,18 128,46 76,70" fill="#6D578F" stroke="#2d2424" stroke-width="1.9" stroke-linejoin="round" />
        {/* Neon roof border */}
        <polyline points="22,45 76,70 126,46" fill="none" stroke="#5CE1E6" stroke-width="2.8" stroke-linecap="round" />
        {/* Rooftop Boombox */}
        <g transform="translate(60 22)">
          <rect x="0" y="6" width="32" height="16" rx="3" fill="#3B2E54" stroke="#2d2424" stroke-width="1.6" />
          <circle cx="8" cy="14" r="4.5" fill="#FF6EC7" stroke="#2d2424" stroke-width="1.3" />
          <circle cx="24" cy="14" r="4.5" fill="#5CE1E6" stroke="#2d2424" stroke-width="1.3" />
        </g>
      </g>
    );
  }

  // 3. Malayalam Music: Sloped Kerala terracotta tiled roof + veranda pillars + palm trees
  if (id === 'malayalam-hall') {
    return (
      <g>
        {/* Tiny Palm Tree Left */}
        <path d="M16 74 Q12 56 18 42" stroke="#7A5230" stroke-width="3.2" fill="none" stroke-linecap="round" />
        <path d="M18 42 Q6 36 4 46 M18 42 Q12 30 22 30 M18 42 Q28 34 32 44" stroke="#4D8E42" stroke-width="3" fill="none" stroke-linecap="round" />
        {/* Veranda & Wooden Pillars */}
        <polygon points="28,54 76,78 76,96 28,72" fill="#C48854" stroke="#2d2424" stroke-width="1.8" />
        <polygon points="76,78 124,54 124,72 76,96" fill="#A66D3E" stroke="#2d2424" stroke-width="1.8" />
        {/* Iconic Sloped Kerala Clay-Tile Roof */}
        <polygon points="18,56 76,20 76,74" fill="#C85D32" stroke="#2d2424" stroke-width="2" stroke-linejoin="round" />
        <polygon points="76,20 134,56 76,74" fill="#9E4220" stroke="#2d2424" stroke-width="2" stroke-linejoin="round" />
        {/* Warm fairy lights under Kerala eaves */}
        <circle cx="44" cy="64" r="2.2" fill="#FFE169" class="anim-fairy" />
        <circle cx="60" cy="70" r="2.2" fill="#FFE169" class="anim-fairy" />
        <circle cx="92" cy="70" r="2.2" fill="#FFE169" class="anim-fairy" />
        <circle cx="108" cy="64" r="2.2" fill="#FFE169" class="anim-fairy" />
      </g>
    );
  }

  // 4. Tamil Music: Festive gold/saffron temple-arch facade + marigold garland
  if (id === 'tamil-hall') {
    return (
      <g>
        <polygon points="24,46 76,72 76,96 24,70" fill="#FFE19C" stroke="#2d2424" stroke-width="1.9" />
        <polygon points="76,72 128,46 128,70 76,96" fill="#E8BE6B" stroke="#2d2424" stroke-width="1.9" />
        <polygon points="18,46 76,18 134,46 76,72" fill="#D9682C" stroke="#2d2424" stroke-width="1.9" />
        {/* Festive Gopuram / Arch Crest */}
        <path d="M56 44 Q76 12 96 44 Z" fill="#FFB838" stroke="#2d2424" stroke-width="1.8" />
        <circle cx="76" cy="24" r="3" fill="#FFF3B8" stroke="#2d2424" stroke-width="1.2" />
        {/* Marigold Garland */}
        <path d="M30 56 Q52 68 76 74 Q100 68 122 56" fill="none" stroke="#FF8C1A" stroke-width="3.2" stroke-dasharray="4 3" stroke-linecap="round" />
      </g>
    );
  }

  // 5. Hindi / Punjabi: Sandstone hall + colourful bunting + rooftop dhol drums
  if (id === 'hindi-hall' || id === 'punjabi-club') {
    return (
      <g>
        <polygon points="24,46 76,72 76,96 24,70" fill="#FCE7C2" stroke="#2d2424" stroke-width="1.9" />
        <polygon points="76,72 128,46 128,70 76,96" fill="#E6C795" stroke="#2d2424" stroke-width="1.9" />
        <polygon points="20,46 76,20 132,46 76,72" fill={roof} stroke="#2d2424" stroke-width="1.9" />
        {/* Rooftop Dhol Drums */}
        <g transform="translate(56 26)">
          <rect x="0" y="4" width="16" height="12" rx="4" fill="#D9533B" stroke="#2d2424" stroke-width="1.5" />
          <rect x="20" y="2" width="16" height="12" rx="4" fill="#E89E2B" stroke="#2d2424" stroke-width="1.5" />
        </g>
        {/* Festive Bunting Flags */}
        <polygon points="34,54 42,58 38,65" fill="#FF5C8A" />
        <polygon points="48,61 56,65 52,72" fill="#47C7FF" />
        <polygon points="62,67 70,71 66,78" fill="#FFD23F" />
      </g>
    );
  }

  // 6. Bengali & Marathi: Warm terracotta heritage building with triple arched windows
  if (id === 'bengali-club' || id === 'marathi-club') {
    return (
      <g>
        <polygon points="24,44 76,70 76,96 24,70" fill="#E69B73" stroke="#2d2424" stroke-width="1.9" />
        <polygon points="76,70 128,44 128,70 76,96" fill="#C77B54" stroke="#2d2424" stroke-width="1.9" />
        <polygon points="20,44 76,18 132,44 76,70" fill="#B8533B" stroke="#2d2424" stroke-width="1.9" />
        {/* Triple Arched Windows */}
        <path d="M84 74 V64 A4 4 0 0 1 92 64 V74 Z" fill="#FFE394" stroke="#2d2424" stroke-width="1.3" />
        <path d="M98 67 V57 A4 4 0 0 1 106 57 V67 Z" fill="#FFE394" stroke="#2d2424" stroke-width="1.3" />
        <path d="M112 60 V50 A4 4 0 0 1 120 50 V60 Z" fill="#FFE394" stroke="#2d2424" stroke-width="1.3" />
      </g>
    );
  }

  // 7. Default / Other Halls (Gamers, Coding, Exam Panic, Telugu, Kannada, English, etc.)
  return (
    <g>
      <polygon points="24,46 76,72 76,96 24,70" fill={id === 'gamers-hall' || id === 'coding-hall' ? '#485470' : '#FFF4E0'} stroke="#2d2424" stroke-width="1.9" stroke-linejoin="round" />
      <polygon points="76,72 128,46 128,70 76,96" fill={id === 'gamers-hall' || id === 'coding-hall' ? '#323C54' : '#EAD7B7'} stroke="#2d2424" stroke-width="1.9" stroke-linejoin="round" />
      <polygon points="18,46 76,18 134,46 76,72" fill={roof} stroke="#2d2424" stroke-width="1.9" stroke-linejoin="round" />
      <polygon points="28,44 76,22 124,44 76,65" fill={accent} opacity="0.55" />
      {/* Glowing door & window */}
      <rect x="86" y="106" width="16" height="18" rx="2" fill={hall.enabled ? '#FFE082' : '#9AA3AD'} stroke="#2d2424" stroke-width="1.5" transform="skewY(-26)" />
      <rect x="36" y="56" width="14" height="10" rx="1.5" fill={hall.enabled ? '#9EE6FF' : '#9AA3AD'} stroke="#2d2424" stroke-width="1.3" transform="skewY(26)" />
    </g>
  );
}

export function IsometricHallSvg({
  hall,
  onTap,
}: {
  hall: HallDef;
  onTap: () => void;
}) {
  const accent = hall.enabled ? hall.accent : '#7A746E';

  return (
    <button
      type="button"
      onClick={onTap}
      class="relative flex flex-col items-center focus:outline-none active:scale-95"
      style={{ width: 158 }}
    >
      <svg width="150" height="114" viewBox="0 0 152 116" aria-hidden="true">
        {/* Grounded soft drop shadow */}
        <ellipse cx="76" cy="86" rx="64" ry="23" fill="#2d2424" opacity="0.2" />
        {/* Stone-tiled plaza base */}
        <polygon points="76,108 144,74 76,40 8,74" fill="#E6D9C2" stroke="#B39E7E" stroke-width="1.6" />
        <HallArchitecture hall={hall} />
      </svg>

      {/* Crisp Storybook Signboard Banner */}
      <div
        class="pointer-events-none absolute top-1 z-10 flex max-w-[144px] items-center gap-1 rounded-lg border-[1.5px] border-[#2d2424] px-2.5 py-0.5 text-[9.5px] font-black text-white shadow-md"
        style={{ backgroundColor: accent }}
      >
        <span class="truncate">{hall.shortName}</span>
        {!hall.enabled && <IconLock size={10} color="#FFFFFF" />}
      </div>

      {/* Gently bobbing live fruit avatars outside hall door */}
      {hall.activeVisitors.length > 0 && (
        <div class="anim-bob pointer-events-none absolute bottom-3 right-3 z-10 flex -space-x-2">
          {hall.activeVisitors.slice(0, 2).map((v, i) => (
            <FruitAvatar key={i} fruitId={v.fruitId} paletteId={v.paletteId} size={26} />
          ))}
        </div>
      )}
    </button>
  );
}

/** Cute "For Sale / Open Plot" wooden sign on empty residential plots */
export function OpenPlotSign({ plotNumber }: { plotNumber: number }) {
  return (
    <div class="pointer-events-none relative flex flex-col items-center" style={{ width: 120 }}>
      <svg width="110" height="80" viewBox="0 0 112 82" aria-hidden="true">
        <ellipse cx="56" cy="58" rx="42" ry="14" fill="#2d2424" opacity="0.1" />
        <polygon points="56,78 106,53 56,28 6,53" fill="#A5C978" stroke="#6E9646" stroke-width="1.4" stroke-dasharray="5 3" />
        <rect x="53" y="34" width="6" height="25" rx="2" fill="#7D5234" stroke="#2d2424" stroke-width="1.3" />
        <rect x="26" y="17" width="60" height="24" rx="4" fill="#F8E7C8" stroke="#2d2424" stroke-width="1.7" />
        <text x="56" y="28" text-anchor="middle" font-size="7.5" font-weight="900" fill="#4B2E1E">
          OPEN PLOT
        </text>
        <text x="56" y="37" text-anchor="middle" font-size="6.5" font-weight="800" fill="#A56F26">
          #{plotNumber} • FOR SALE
        </text>
      </svg>
    </div>
  );
}
