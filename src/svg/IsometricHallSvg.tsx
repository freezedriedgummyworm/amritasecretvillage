import { FruitShape } from './FruitAvatar';
import { getPalette } from '../data/fruits';
import type { HallDef } from '../types';

const S = '#2d2424';

function BaseHallBody({
  wallL,
  wallR,
  roof,
  doorFill = '#FFE082',
}: {
  wallL: string;
  wallR: string;
  roof: string;
  doorFill?: string;
}) {
  return (
    <g>
      <rect x="-34" y="-44" width="68" height="42" rx="4" fill={wallL} stroke={S} stroke-width="1.8" />
      <rect x="14" y="-44" width="20" height="42" rx="2" fill={wallR} opacity="0.45" />
      <polygon points="-40,-42 0,-64 40,-42" fill={roof} stroke={S} stroke-width="1.8" stroke-linejoin="round" />
      <rect x="-10" y="-24" width="20" height="22" rx="3" fill={doorFill} stroke={S} stroke-width="1.5" />
    </g>
  );
}

function HallArtwork({ hall }: { hall: HallDef }) {
  switch (hall.id) {
    case 'anime-hall':
      return (
        <g>
          <rect x="-34" y="-44" width="68" height="42" rx="4" fill="#EDE7FF" stroke={S} stroke-width="1.8" />
          {/* Tall cute cat-ear roof */}
          <path d="M-38 -42 L-30 -68 L-12 -52 L12 -52 L30 -68 L38 -42 Z" fill="#FFD6E8" stroke={S} stroke-width="1.8" stroke-linejoin="round" />
          <polygon points="-27,-48 -24,-60 -15,-50" fill="#FF8AB8" />
          <polygon points="27,-48 24,-60 15,-50" fill="#FF8AB8" />
          {/* Red torii-inspired doorway trim */}
          <path d="M-16 -26 H16 M-13 -22 H13 M-11 -24 V-2 M11 -24 V-2" stroke="#D93838" stroke-width="3" stroke-linecap="round" />
          <rect x="-8" y="-20" width="16" height="18" fill="#FFE6A8" stroke={S} stroke-width="1.3" />
          {/* Tiny wall posters + vertical neon sign */}
          <rect x="-29" y="-34" width="8" height="11" fill="#7CEBFF" stroke={S} stroke-width="1" />
          <rect x="22" y="-38" width="7" height="20" rx="2" fill="#5CE1E6" stroke={S} stroke-width="1.2" />
        </g>
      );

    case 'dance-hall':
      return (
        <g>
          {/* Rainbow checkerboard patio deck extending out the front */}
          <polygon points="-38,2 38,2 44,14 -44,14" fill="#2A2240" stroke={S} stroke-width="1.5" />
          <rect x="-30" y="4" width="14" height="8" fill="#FF6EC7" />
          <rect x="-14" y="4" width="14" height="8" fill="#5CE1E6" />
          <rect x="2" y="4" width="14" height="8" fill="#FFE169" />
          <rect x="18" y="4" width="14" height="8" fill="#A78BFA" />
          {/* Dark indigo facade */}
          <rect x="-34" y="-44" width="68" height="46" rx="4" fill="#3B2E5C" stroke={S} stroke-width="1.8" />
          <line x1="-34" y1="-44" x2="34" y2="-44" stroke="#5CE1E6" stroke-width="3" />
          {/* Oversized roof boombox */}
          <rect x="-20" y="-64" width="40" height="20" rx="4" fill="#241C3A" stroke={S} stroke-width="1.7" />
          <circle cx="-10" cy="-54" r="6" fill="#FF6EC7" stroke={S} stroke-width="1.3" />
          <circle cx="10" cy="-54" r="6" fill="#5CE1E6" stroke={S} stroke-width="1.3" />
          <rect x="-10" y="-24" width="20" height="24" rx="2" fill="#FF9CE0" stroke={S} stroke-width="1.4" />
        </g>
      );

    case 'malayalam-hall':
      return (
        <g>
          {/* Flanking swaying palm trees */}
          <path d="M-38 0 Q-42 -20 -36 -34 M38 0 Q42 -20 36 -34" stroke="#7D5234" stroke-width="3" fill="none" stroke-linecap="round" />
          <path d="M-36 -34 Q-48 -38 -50 -28 M-36 -34 Q-28 -44 -22 -34 M36 -34 Q48 -38 50 -28 M36 -34 Q28 -44 22 -34" stroke="#4D8E42" stroke-width="2.6" fill="none" stroke-linecap="round" />
          {/* Wooden veranda & carved pillars */}
          <rect x="-30" y="-36" width="60" height="34" fill="#C98A52" stroke={S} stroke-width="1.8" />
          {[-22, -10, 10, 22].map((px) => (
            <line key={px} x1={px} y1="-34" x2={px} y2="-2" stroke="#5C3618" stroke-width="3" />
          ))}
          {/* Iconic sloped Kerala terracotta-tile gable roof */}
          <polygon points="-42,-32 0,-66 42,-32" fill="#C85A2E" stroke={S} stroke-width="1.9" stroke-linejoin="round" />
          <line x1="-28" y1="-42" x2="28" y2="-42" stroke="#9A3E1A" stroke-width="2" />
          {/* Hanging warm yellow bulbs */}
          {[-20, 0, 20].map((bx) => (
            <circle key={bx} cx={bx} cy="-29" r="2.4" fill="#FFE169" class="anim-fairy" />
          ))}
        </g>
      );

    case 'tamil-hall':
      return (
        <g>
          <rect x="-34" y="-42" width="68" height="40" rx="3" fill="#FFE096" stroke={S} stroke-width="1.8" />
          {/* Grand gopuram-inspired stepped cornice arch */}
          <path d="M-38 -42 H38 L30 -52 H-30 Z" fill="#D96628" stroke={S} stroke-width="1.7" />
          <path d="M-22 -52 Q0 -76 22 -52 Z" fill="#FFB838" stroke={S} stroke-width="1.7" />
          <circle cx="0" cy="-65" r="3" fill="#FFF7C2" stroke={S} stroke-width="1.1" />
          {/* Marigold doorway garland */}
          <path d="M-16 -24 Q0 -14 16 -24" fill="none" stroke="#FF8C1A" stroke-width="3.5" stroke-dasharray="3 2" stroke-linecap="round" />
          <rect x="-10" y="-22" width="20" height="20" rx="2" fill="#8C4A22" stroke={S} stroke-width="1.4" />
        </g>
      );

    case 'telugu-hall':
      return (
        <g>
          <rect x="-34" y="-44" width="68" height="42" rx="3" fill="#F8DDB0" stroke={S} stroke-width="1.8" />
          <polygon points="-40,-44 0,-64 40,-44" fill="#D66830" stroke={S} stroke-width="1.8" />
          {/* Sandstone pillared portico + brass lamps */}
          {[-24, -12, 12, 24].map((px) => (
            <rect key={px} x={px - 2.5} y="-40" width="5" height="38" fill="#FFF3D6" stroke={S} stroke-width="1.2" />
          ))}
          <circle cx="-18" cy="-4" r="3" fill="#FFD23F" stroke={S} stroke-width="1.1" />
          <circle cx="18" cy="-4" r="3" fill="#FFD23F" stroke={S} stroke-width="1.1" />
        </g>
      );

    case 'kannada-hall':
      return (
        <g>
          <rect x="-34" y="-44" width="68" height="42" rx="3" fill="#FFF4DE" stroke={S} stroke-width="1.8" />
          <rect x="-36" y="-52" width="72" height="10" rx="2" fill="#C98A2B" stroke={S} stroke-width="1.6" />
          {/* Carved arched doorway + jasmine/marigold planters */}
          <path d="M-12 -2 V-24 A12 12 0 0 1 12 -24 V-2 Z" fill="#C45C33" stroke={S} stroke-width="1.5" />
          <circle cx="-24" cy="-5" r="5" fill="#5EA848" stroke={S} stroke-width="1.2" />
          <circle cx="24" cy="-5" r="5" fill="#5EA848" stroke={S} stroke-width="1.2" />
          <circle cx="-24" cy="-7" r="2" fill="#FFFDF5" />
          <circle cx="24" cy="-7" r="2" fill="#FFAE2B" />
        </g>
      );

    case 'hindi-hall':
      return (
        <g>
          <rect x="-34" y="-44" width="68" height="42" rx="3" fill="#FFE6EC" stroke={S} stroke-width="1.8" />
          <rect x="-38" y="-54" width="76" height="12" rx="3" fill="#D64166" stroke={S} stroke-width="1.7" />
          {/* Retro movie-marquee bulbs */}
          {[-28, -14, 0, 14, 28].map((bx) => (
            <circle key={bx} cx={bx} cy="-48" r="2.2" fill="#FFE169" class="anim-fairy" />
          ))}
          {/* Scalloped fabric awning */}
          <path d="M-26 -28 Q-18 -20 -10 -28 Q0 -20 10 -28 Q18 -20 26 -28 V-34 H-26 Z" fill="#F26A4B" stroke={S} stroke-width="1.3" />
          <rect x="-10" y="-24" width="20" height="22" rx="2" fill="#FFE082" stroke={S} stroke-width="1.4" />
        </g>
      );

    case 'english-hall':
      return (
        <g>
          <rect x="-34" y="-42" width="68" height="40" rx="3" fill="#E8C6B0" stroke={S} stroke-width="1.8" />
          {/* Oversized vinyl record roof sign */}
          <circle cx="0" cy="-56" r="15" fill="#2A262E" stroke={S} stroke-width="1.7" />
          <circle cx="0" cy="-56" r="5.5" fill="#4F7FD6" stroke={S} stroke-width="1.1" />
          {/* Striped cafe awning */}
          <rect x="-28" y="-32" width="56" height="9" rx="2" fill="#4F7FD6" stroke={S} stroke-width="1.3" />
          {[-18, -6, 6, 18].map((sx) => (
            <rect key={sx} x={sx} y="-32" width="5" height="9" fill="#FFFFFF" />
          ))}
          <rect x="-10" y="-22" width="20" height="20" rx="2" fill="#FFF3C4" stroke={S} stroke-width="1.4" />
        </g>
      );

    case 'indie-hall':
      return (
        <g>
          {/* Cozy timber cabin */}
          <rect x="-32" y="-42" width="64" height="40" rx="3" fill="#C49A6C" stroke={S} stroke-width="1.8" />
          <polygon points="-38,-40 0,-60 38,-40" fill="#467A52" stroke={S} stroke-width="1.8" />
          {/* Giant curved acoustic guitar roof sign */}
          <g transform="translate(0 -58) rotate(-18)">
            <ellipse cx="-8" cy="0" rx="9" ry="7" fill="#E8A24B" stroke={S} stroke-width="1.4" />
            <rect x="0" y="-2.5" width="22" height="5" rx="1.5" fill="#7D4A24" stroke={S} stroke-width="1.2" />
            <circle cx="-8" cy="0" r="2.5" fill="#3D2414" />
          </g>
          <rect x="-9" y="-22" width="18" height="20" rx="2" fill="#FFE082" stroke={S} stroke-width="1.4" />
        </g>
      );

    case 'punjabi-club':
      return (
        <g>
          <rect x="-34" y="-42" width="68" height="40" rx="3" fill="#FFD966" stroke={S} stroke-width="1.8" />
          <rect x="-38" y="-48" width="76" height="8" rx="2" fill="#D93B82" stroke={S} stroke-width="1.6" />
          {/* Twin painted dhol drums on roof */}
          <rect x="-22" y="-62" width="18" height="14" rx="4" fill="#E0523B" stroke={S} stroke-width="1.5" />
          <rect x="4" y="-62" width="18" height="14" rx="4" fill="#D93B82" stroke={S} stroke-width="1.5" />
          {/* Colourful bunting flags */}
          <polygon points="-28,-40 -20,-40 -24,-32" fill="#FF4DA6" />
          <polygon points="-12,-40 -4,-40 -8,-32" fill="#47C7FF" />
          <polygon points="4,-40 12,-40 8,-32" fill="#52C44B" />
          <polygon points="20,-40 28,-40 24,-32" fill="#FF8C24" />
          <rect x="-10" y="-22" width="20" height="20" rx="2" fill="#A8325A" stroke={S} stroke-width="1.4" />
        </g>
      );

    case 'bengali-club':
      return (
        <g>
          {/* Classic warm terracotta arched addakhana veranda */}
          <rect x="-34" y="-46" width="68" height="44" rx="3" fill="#D97C5B" stroke={S} stroke-width="1.8" />
          <rect x="-38" y="-52" width="76" height="7" rx="2" fill="#9E3C33" stroke={S} stroke-width="1.6" />
          {[-20, 0, 20].map((ax) => (
            <path key={ax} d={`M${ax - 7} -2 V-26 A7 7 0 0 1 ${ax + 7} -26 V-2 Z`} fill="#FFE494" stroke={S} stroke-width="1.4" />
          ))}
          {/* Hanging glowing round lanterns */}
          <circle cx="-20" cy="-34" r="3.2" fill="#FFD23F" stroke={S} stroke-width="1" class="anim-fairy" />
          <circle cx="20" cy="-34" r="3.2" fill="#FFD23F" stroke={S} stroke-width="1" class="anim-fairy" />
        </g>
      );

    case 'marathi-club':
      return (
        <g>
          {/* Saffron-and-cream wada facade + festive triangular flag */}
          <rect x="-34" y="-42" width="68" height="40" rx="3" fill="#FFF3DC" stroke={S} stroke-width="1.8" />
          <polygon points="-40,-40 0,-60 40,-40" fill="#E0722B" stroke={S} stroke-width="1.8" />
          <line x1="22" y1="-50" x2="22" y2="-74" stroke="#6B4423" stroke-width="2" />
          <polygon points="22,-74 36,-68 22,-62" fill="#FF7A1A" stroke={S} stroke-width="1.2" />
          <rect x="-11" y="-24" width="22" height="22" rx="2" fill="#8C522B" stroke={S} stroke-width="1.5" />
        </g>
      );

    case 'gujarati-club':
      return (
        <g>
          <rect x="-34" y="-40" width="68" height="38" rx="3" fill="#FFF0F5" stroke={S} stroke-width="1.8" />
          {/* Festive garba-umbrella roof canopy */}
          <path d="M-40 -38 Q0 -72 40 -38 Z" fill="#D94B82" stroke={S} stroke-width="1.8" />
          <path d="M-16 -40 Q0 -68 16 -40" fill="#FFD23F" stroke={S} stroke-width="1.3" />
          {/* Mirror-work dots */}
          {[-24, -12, 0, 12, 24].map((mx) => (
            <circle key={mx} cx={mx} cy="-34" r="2" fill="#7CEBFF" stroke={S} stroke-width="0.8" />
          ))}
          <rect x="-10" y="-22" width="20" height="20" rx="2" fill="#FFE082" stroke={S} stroke-width="1.4" />
        </g>
      );

    case 'rajasthani-haryanvi-club':
      return (
        <g>
          <rect x="-34" y="-44" width="68" height="42" rx="3" fill="#F2C894" stroke={S} stroke-width="1.8" />
          {/* Scalloped chhatri mini-dome on roof corner */}
          <path d="M12 -44 V-56 Q22 -68 32 -56 V-44 Z" fill="#D96838" stroke={S} stroke-width="1.6" />
          {/* Jharokha arched upper window */}
          <path d="M-24 -26 V-36 Q-14 -44 -4 -36 V-26 Z" fill="#FFE494" stroke={S} stroke-width="1.4" />
          <rect x="-8" y="-20" width="16" height="18" rx="2" fill="#A84A24" stroke={S} stroke-width="1.4" />
        </g>
      );

    case 'kashmiri-urdu-club':
      return (
        <g>
          <rect x="-34" y="-42" width="68" height="40" rx="3" fill="#E8DFCE" stroke={S} stroke-width="1.8" />
          {/* Deep teal sloped roof + crescent finial */}
          <polygon points="-40,-40 0,-64 40,-40" fill="#2E6660" stroke={S} stroke-width="1.8" />
          <circle cx="0" cy="-68" r="4" fill="#FFD23F" stroke={S} stroke-width="1.1" />
          {/* Carved wooden lattice lines */}
          <path d="M-24 -36 H24 M-18 -36 V-12 M18 -36 V-12" stroke="#7A5230" stroke-width="1.6" />
          <rect x="-9" y="-22" width="18" height="20" rx="2" fill="#FFE082" stroke={S} stroke-width="1.4" />
        </g>
      );

    case 'assamese-ne-club':
      return (
        <g>
          {/* Elevated bamboo/timber sloped cottage + woven horizontal band */}
          <rect x="-34" y="-40" width="68" height="34" rx="3" fill="#E8D8B5" stroke={S} stroke-width="1.8" />
          <line x1="-26" y1="-6" x2="-26" y2="2" stroke="#7D5234" stroke-width="3.5" />
          <line x1="26" y1="-6" x2="26" y2="2" stroke="#7D5234" stroke-width="3.5" />
          <polygon points="-40,-38 0,-60 40,-38" fill="#467E4C" stroke={S} stroke-width="1.8" />
          <rect x="-34" y="-28" width="68" height="6" fill="#C94B4B" stroke={S} stroke-width="1" />
          <rect x="-9" y="-22" width="18" height="16" rx="2" fill="#FFE082" stroke={S} stroke-width="1.4" />
        </g>
      );

    case 'movies-hall':
      return (
        <g>
          <rect x="-34" y="-44" width="68" height="42" rx="3" fill="#FFF2DC" stroke={S} stroke-width="1.8" />
          <rect x="-38" y="-52" width="76" height="10" rx="2" fill="#C93434" stroke={S} stroke-width="1.7" />
          {/* Film-reel roof topper */}
          <circle cx="-10" cy="-60" r="8" fill="#3B4254" stroke={S} stroke-width="1.5" />
          <circle cx="10" cy="-60" r="8" fill="#3B4254" stroke={S} stroke-width="1.5" />
          <circle cx="-10" cy="-60" r="2.5" fill="#FFFFFF" />
          <circle cx="10" cy="-60" r="2.5" fill="#FFFFFF" />
          <rect x="-12" y="-26" width="24" height="24" rx="3" fill="#D93838" stroke={S} stroke-width="1.5" />
        </g>
      );

    case 'art-hall':
      return (
        <g>
          <rect x="-34" y="-42" width="68" height="40" rx="3" fill="#FFF7EB" stroke={S} stroke-width="1.8" />
          {/* Skylight angled glass roof */}
          <polygon points="-38,-40 0,-62 38,-40" fill="#8ED8F8" stroke={S} stroke-width="1.8" />
          {/* Colour-palette sign */}
          <ellipse cx="0" cy="-32" rx="14" ry="8" fill="#E8B87D" stroke={S} stroke-width="1.3" />
          <circle cx="-6" cy="-33" r="2.2" fill="#FF5C8A" />
          <circle cx="0" cy="-35" r="2.2" fill="#47C7FF" />
          <circle cx="6" cy="-32" r="2.2" fill="#FFE169" />
          <rect x="-9" y="-20" width="18" height="18" rx="2" fill="#8C5832" stroke={S} stroke-width="1.4" />
        </g>
      );

    case 'books-hall':
      return (
        <g>
          <rect x="-34" y="-44" width="68" height="42" rx="3" fill="#C97E5D" stroke={S} stroke-width="1.8" />
          {/* Stacked giant books cornice */}
          <rect x="-30" y="-54" width="60" height="8" rx="2" fill="#4B78A6" stroke={S} stroke-width="1.4" />
          <rect x="-24" y="-62" width="48" height="8" rx="2" fill="#5EA848" stroke={S} stroke-width="1.4" />
          <circle cx="-18" cy="-26" r="6" fill="#FFE494" stroke={S} stroke-width="1.3" />
          <circle cx="18" cy="-26" r="6" fill="#FFE494" stroke={S} stroke-width="1.3" />
          <rect x="-8" y="-22" width="16" height="20" rx="2" fill="#6E4424" stroke={S} stroke-width="1.4" />
        </g>
      );

    case 'gamers-hall':
      return (
        <g>
          <rect x="-34" y="-44" width="68" height="42" rx="4" fill="#2F354A" stroke={S} stroke-width="1.8" />
          <line x1="-34" y1="-44" x2="34" y2="-44" stroke="#47F3FF" stroke-width="3" />
          <line x1="-34" y1="-2" x2="34" y2="-2" stroke="#FF5CE1" stroke-width="2.4" />
          {/* Oversized game-controller roof sign */}
          <rect x="-18" y="-60" width="36" height="15" rx="7" fill="#4C5FD9" stroke={S} stroke-width="1.6" />
          <circle cx="-9" cy="-52.5" r="2.5" fill="#47F3FF" />
          <circle cx="8" cy="-54" r="1.8" fill="#FF5CE1" />
          <circle cx="12" cy="-51" r="1.8" fill="#FFE169" />
          <rect x="-10" y="-24" width="20" height="22" rx="3" fill="#47F3FF" opacity="0.85" stroke={S} stroke-width="1.4" />
        </g>
      );

    case 'meme-hall':
      return (
        <g>
          <g transform="rotate(-2)">
            <rect x="-34" y="-42" width="68" height="40" rx="4" fill="#FFE066" stroke={S} stroke-width="1.8" />
          </g>
          {/* Giant comic speech-bubble roof sign */}
          <path d="M-24 -64 H24 Q30 -64 30 -56 V-48 Q30 -42 22 -42 H4 L-4 -34 L-4 -42 H-22 Q-30 -42 -30 -48 V-56 Q-30 -64 -24 -64 Z" fill="#FFFFFF" stroke={S} stroke-width="1.6" />
          <text x="0" y="-50" text-anchor="middle" font-size="9" font-weight="900" fill="#E0522B">HAHA!</text>
          <rect x="-9" y="-22" width="18" height="20" rx="2" fill="#F26A4B" stroke={S} stroke-width="1.4" />
        </g>
      );

    case 'hostel-food-hall':
      return (
        <g>
          <BaseHallBody wallL="#F8E2C4" wallR="#E2C49A" roof="#D95E3B" />
          {/* Giant steaming steel kettle on roof */}
          <rect x="-12" y="-74" width="24" height="16" rx="4" fill="#CBD5E1" stroke={S} stroke-width="1.5" />
          <path d="M12 -68 Q20 -68 18 -60" fill="none" stroke={S} stroke-width="2" />
          <path d="M-4 -78 Q-2 -82 -4 -85 M4 -78 Q6 -82 4 -85" stroke="#FFFFFF" stroke-width="1.6" fill="none" stroke-linecap="round" />
        </g>
      );

    case 'sports-hall':
      return (
        <g>
          {/* Turf-green floor mat outside door */}
          <polygon points="-32,2 32,2 38,12 -38,12" fill="#52A447" stroke={S} stroke-width="1.3" />
          <rect x="-34" y="-42" width="68" height="44" rx="4" fill="#E6F4EC" stroke={S} stroke-width="1.8" />
          {/* Arched stadium canopy + trophy topper */}
          <path d="M-38 -40 Q0 -66 38 -40 Z" fill="#3F9668" stroke={S} stroke-width="1.8" />
          <circle cx="0" cy="-62" r="6" fill="#FFD23F" stroke={S} stroke-width="1.4" />
          <rect x="-10" y="-22" width="20" height="22" rx="2" fill="#2B704B" stroke={S} stroke-width="1.4" />
        </g>
      );

    case 'coding-hall':
      return (
        <g>
          <rect x="-34" y="-44" width="68" height="42" rx="4" fill="#324154" stroke={S} stroke-width="1.8" />
          {/* Rooftop Wi-Fi antenna + glowing </> bracket sign */}
          <line x1="22" y1="-44" x2="22" y2="-64" stroke={S} stroke-width="2.2" />
          <circle cx="22" cy="-65" r="3" fill="#47F3FF" stroke={S} stroke-width="1.1" />
          <rect x="-20" y="-60" width="36" height="16" rx="4" fill="#1E293B" stroke="#47F3FF" stroke-width="1.5" />
          <text x="-2" y="-49" text-anchor="middle" font-size="10" font-weight="900" fill="#47F3FF">&lt;/&gt;</text>
          <rect x="-10" y="-24" width="20" height="22" rx="2" fill="#7CEBFF" opacity="0.85" stroke={S} stroke-width="1.4" />
        </g>
      );

    case 'exam-panic-room':
      return (
        <g>
          {/* Bunker-style building wrapped in black/yellow hazard tape */}
          <rect x="-34" y="-40" width="68" height="38" rx="3" fill="#6E7582" stroke={S} stroke-width="1.9" />
          <rect x="-34" y="-36" width="68" height="8" fill="#FDE047" stroke={S} stroke-width="1.2" />
          <path d="M-28 -36 L-20 -28 M-12 -36 L-4 -28 M4 -36 L12 -28 M20 -36 L28 -28" stroke="#2d2424" stroke-width="3" />
          {/* Siren bulb on roof */}
          <path
            d="M-7 -40 C-7 -52 7 -52 7 -40 Z"
            fill={hall.enabled ? '#EF4444' : '#9CA3AF'}
            stroke={S}
            stroke-width="1.5"
            class={hall.enabled ? 'anim-beacon' : ''}
          />
          <rect x="-11" y="-22" width="22" height="20" rx="2" fill="#474E5C" stroke={S} stroke-width="1.5" />
          {!hall.enabled && (
            <g>
              <line x1="-14" y1="-16" x2="14" y2="-6" stroke="#2d2424" stroke-width="2.4" />
              <line x1="14" y1="-16" x2="-14" y2="-6" stroke="#2d2424" stroke-width="2.4" />
              <rect x="-5" y="-14" width="10" height="8" rx="1.5" fill="#FFD23F" stroke={S} stroke-width="1.2" />
            </g>
          )}
        </g>
      );

    default:
      return <BaseHallBody wallL="#FFF4E0" wallR="#E8D2B0" roof={hall.roofColor} />;
  }
}

interface HallGroupProps {
  hall: HallDef;
  hideLabel?: boolean;
  onActivate?: () => void;
}

/**
 * Distinct themed Community Hall rendered as an SVG <g> anchored at ground-contact (0, 0).
 */
export function HallGroup({ hall, hideLabel = false, onActivate }: HallGroupProps) {
  return (
    <g
      onClick={onActivate}
      style={{ cursor: onActivate ? 'pointer' : 'default' }}
      aria-label={hall.name}
    >
      {/* Grounded soft elliptical shadow */}
      <ellipse cx="0" cy="6" rx="48" ry="16" fill="#2d2424" opacity="0.22" />

      <HallArtwork hall={hall} />

      {/* Live bobbing fruit avatars standing outside the hall doorway */}
      {hall.activeVisitors.slice(0, 2).map((v, idx) => {
        const pal = getPalette(v.paletteId);
        const vx = idx === 0 ? -24 : 24;
        return (
          <g key={idx} transform={`translate(${vx} 8) scale(0.36)`} class="anim-bob">
            <g transform="translate(-32 -48)">
              <FruitShape fruitId={v.fruitId} p={pal} />
            </g>
          </g>
        );
      })}

      {!hideLabel && <HallLabel hall={hall} />}
    </g>
  );
}

/** Top-layer signboard pill for Community Halls so neighbouring roofs never cover it */
export function HallLabel({ hall, onActivate }: { hall: HallDef; onActivate?: () => void }) {
  const accent = hall.enabled ? hall.accent : '#7A746E';
  const text = hall.enabled ? hall.shortName : `🔒 ${hall.shortName}`;
  const pillW = Math.max(66, text.length * 5.2 + 18);

  return (
    <g
      transform="translate(0 20)"
      onClick={onActivate}
      style={{ cursor: onActivate ? 'pointer' : 'default' }}
    >
      <rect
        x={-pillW / 2}
        y="-8.5"
        width={pillW}
        height="16"
        rx="8"
        fill={accent}
        stroke={S}
        stroke-width="1.4"
      />
      <text x="0" y="2.5" text-anchor="middle" font-size="7.5" font-weight="900" fill="#FFFFFF">
        {text}
      </text>
    </g>
  );
}
