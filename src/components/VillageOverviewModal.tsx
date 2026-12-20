import {
  ADMIN_POS,
  POSTBOX_POS,
  VILLAGE_SQUARE,
  WORLD_H,
  WORLD_W,
  findResidentPos,
  getHallPos,
  getLaneZone,
  getPlotPos,
} from '../data/worldLayout';
import { FruitAvatar } from '../svg/FruitAvatar';
import { AdminAvatar } from '../svg/AdminAvatar';
import { sound } from '../audio/soundEngine';
import { hapticMedium, hapticTap } from '../utils/haptics';
import type { AdminPublicProfile, FruitId, HallDef, LaneDoc, UserProfile } from '../types';

const ROOF_COLORS = ['#C96B3B', '#3E847A', '#4F74A6', '#B8544E', '#C98F36', '#7A5EA8'];

interface VillageOverviewModalProps {
  user: UserProfile;
  lanes: LaneDoc[];
  halls: HallDef[];
  adminProfile: AdminPublicProfile;
  onClose: () => void;
  onNavigate: (x: number, y: number, scale?: number, label?: string) => void;
}

interface FriendPin {
  uid: string;
  label: string;
  fruitId: FruitId;
  paletteId: string;
  laneName: string;
  online: boolean;
  x: number;
  y: number;
}

export function VillageOverviewModal({
  user,
  lanes,
  halls,
  adminProfile,
  onClose,
  onNavigate,
}: VillageOverviewModalProps) {
  const myPos = findResidentPos(lanes, user.uid);
  const friendIds = new Set(user.friends ?? []);
  const friendPins: FriendPin[] = [];

  lanes.forEach((l) => {
    l.residents.forEach((r, idx) => {
      if (friendIds.has(r.uid)) {
        const pos = findResidentPos(lanes, r.uid);
        if (pos) {
          friendPins.push({
            uid: r.uid,
            label: r.displayName,
            fruitId: r.fruitId,
            paletteId: r.paletteId,
            laneName: l.name,
            online: !r.isSleeping && idx % 2 === 0,
            x: pos.x,
            y: pos.y,
          });
        }
      }
    });
  });

  const go = (x: number, y: number, scale: number, label: string) => {
    sound.unlock();
    sound.pop();
    hapticMedium();
    onNavigate(x, y, scale, label);
    onClose();
  };

  // Decorative tree clusters placed around natural meadow edges
  const trees: Array<[number, number, number]> = [
    [820, 420, 44], [875, 465, 34], [810, 1280, 46], [860, 1340, 32],
    [1640, 260, 42], [1705, 320, 36], [1680, 1380, 44], [1730, 1435, 34],
    [760, 820, 38], [810, 775, 30], [1560, 720, 38], [1600, 1140, 40],
    [2560, 290, 42], [2620, 350, 32], [2540, 1650, 46], [2610, 1710, 34],
    [120, 690, 36], [110, 1380, 38], [1480, 2060, 42], [900, 2080, 38],
  ];

  return (
    <div class="absolute inset-0 z-50 flex flex-col bg-[#223225] text-white safe-pt safe-pb">
      {/* Header */}
      <div class="flex items-center justify-between px-4 pb-1.5 pt-2">
        <div>
          <p class="text-[10px] font-black uppercase tracking-widest text-[#B5E8A8]">
            Amrita&apos;s Secret Village • Live Map
          </p>
          <h2 class="text-[17px] font-extrabold text-white">🗺 Village Map</h2>
        </div>
        <button
          type="button"
          onClick={() => {
            sound.tap();
            onClose();
          }}
          class="rounded-full bg-white/15 px-3 py-1.5 text-[12px] font-extrabold text-white active:scale-95"
        >
          Close ✕
        </button>
      </div>

      {/* Live Location Legend */}
      <div class="flex flex-wrap items-center justify-center gap-3 px-4 pb-2 text-[10px] font-bold text-white/90">
        <span class="flex items-center gap-1">
          <span class="h-2.5 w-2.5 rounded-full bg-[#42E66B] ring-2 ring-[#42E66B]/40" /> You
        </span>
        <span class="flex items-center gap-1">
          <span class="h-2.5 w-2.5 rounded-full bg-[#49B6FF] ring-2 ring-[#49B6FF]/40" /> Friends ({friendPins.length})
        </span>
        <span class="flex items-center gap-1">
          <span class="h-2.5 w-2.5 rounded-full bg-[#FFD23F] ring-2 ring-[#FFD23F]/40" /> DA ADMIN
        </span>
        <span class="flex items-center gap-1">
          <span class="h-2.5 w-2.5 rounded-full bg-[#FF4DA6]" /> Postbox
        </span>
      </div>

      {/* Illustrated Actual Village Map (Pure inline SVG + Avatar pins positioned in exact world %) */}
      <div class="flex flex-1 items-center justify-center px-3 py-1">
        <div
          class="relative w-full overflow-hidden rounded-3xl border-[3px] border-[#D8BE8C] bg-[#83AD5E] shadow-2xl"
          style={{ aspectRatio: `${WORLD_W} / ${WORLD_H}`, maxHeight: '100%' }}
        >
          <svg
            viewBox={`0 0 ${WORLD_W} ${WORLD_H}`}
            class="h-full w-full"
          >
            <defs>
              <radialGradient id="mapMeadow" cx="48%" cy="46%" r="65%">
                <stop offset="0%" stop-color="#9BC472" />
                <stop offset="70%" stop-color="#85AF60" />
                <stop offset="100%" stop-color="#6F984D" />
              </radialGradient>
              <linearGradient id="mapRiver" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stop-color="#7CC8E6" />
                <stop offset="100%" stop-color="#4A99BE" />
              </linearGradient>
            </defs>

            {/* Lush meadow ground */}
            <rect width={WORLD_W} height={WORLD_H} fill="url(#mapMeadow)" />

            {/* Cozy winding village river along the northeast & south edge */}
            <path
              d="M 1640 -40 C 1660 220, 1740 360, 1680 540 C 1620 710, 1660 1120, 1670 1320 C 1680 1560, 1520 1980, 1560 2240"
              fill="none"
              stroke="url(#mapRiver)"
              stroke-width="76"
              stroke-linecap="round"
            />
            <path
              d="M 1640 -40 C 1660 220, 1740 360, 1680 540 C 1620 710, 1660 1120, 1670 1320 C 1680 1560, 1520 1980, 1560 2240"
              fill="none"
              stroke="#B7E8FA"
              stroke-width="10"
              stroke-dasharray="45 55"
              stroke-linecap="round"
              opacity="0.7"
            />

            {/* Main cobblestone village roads connecting Square -> all Lanes & Culture Plaza */}
            {lanes.map((_, idx) => {
              const zone = getLaneZone(idx);
              const cx = zone.x + 300;
              const cy = zone.y + 300;
              return (
                <g key={`road-${idx}`}>
                  <path
                    d={`M ${VILLAGE_SQUARE.x} ${VILLAGE_SQUARE.y} Q ${(VILLAGE_SQUARE.x + cx) / 2} ${VILLAGE_SQUARE.y} ${cx} ${cy}`}
                    fill="none"
                    stroke="#C5B08F"
                    stroke-width="64"
                    stroke-linecap="round"
                  />
                  <path
                    d={`M ${VILLAGE_SQUARE.x} ${VILLAGE_SQUARE.y} Q ${(VILLAGE_SQUARE.x + cx) / 2} ${VILLAGE_SQUARE.y} ${cx} ${cy}`}
                    fill="none"
                    stroke="#DFCFAF"
                    stroke-width="46"
                    stroke-dasharray="34 20"
                    stroke-linecap="round"
                  />
                </g>
              );
            })}

            {/* Main Plaza Avenue + Wooden Bridge over the river */}
            <line
              x1={VILLAGE_SQUARE.x}
              y1={VILLAGE_SQUARE.y}
              x2="1880"
              y2="920"
              stroke="#C5B08F"
              stroke-width="78"
              stroke-linecap="round"
            />
            <line
              x1={VILLAGE_SQUARE.x}
              y1={VILLAGE_SQUARE.y}
              x2="1880"
              y2="920"
              stroke="#E3D4B8"
              stroke-width="58"
              stroke-dasharray="30 18"
              stroke-linecap="round"
            />
            {/* Wooden Bridge */}
            <g transform="translate(1660 920)">
              <rect x="-56" y="-44" width="112" height="88" rx="12" fill="#9E6E43" stroke="#4B2E1E" stroke-width="8" />
              <line x1="-30" y1="-44" x2="-30" y2="44" stroke="#6E4625" stroke-width="6" />
              <line x1="0" y1="-44" x2="0" y2="44" stroke="#6E4625" stroke-width="6" />
              <line x1="30" y1="-44" x2="30" y2="44" stroke="#6E4625" stroke-width="6" />
            </g>

            {/* Lush tree clusters */}
            {trees.map(([tx, ty, r], i) => (
              <g key={`tree-${i}`} transform={`translate(${tx} ${ty})`}>
                <ellipse cx="0" cy={r * 0.65} rx={r * 0.9} ry={r * 0.42} fill="#466B2C" opacity="0.35" />
                <circle cx="0" cy="0" r={r} fill={i % 2 === 0 ? '#52853A' : '#447430'} stroke="#305421" stroke-width="5" />
                <circle cx={-r * 0.25} cy={-r * 0.25} r={r * 0.42} fill="#76AE54" opacity="0.65" />
              </g>
            ))}

            {/* Residential Lanes: Cobblestone streets + Miniature Isometric Cottages on real plots */}
            {lanes.map((lane, laneIdx) => {
              const zone = getLaneZone(laneIdx);
              const byPlot = new Map(lane.residents.map((r) => [r.houseIndex, r]));
              const totalPlots = Math.max(16, lane.maxHouses);
              const cx = zone.x + 300;
              const cy = zone.y + 300;

              return (
                <g
                  key={lane.id}
                  onClick={() => go(cx, cy, 0.85, lane.name)}
                  class="cursor-pointer"
                >
                  {/* Soft hedged neighbourhood lawn */}
                  <rect
                    x={zone.x - 24}
                    y={zone.y - 14}
                    width="646"
                    height="595"
                    rx="46"
                    fill="#95BF6B"
                    stroke="#5B863E"
                    stroke-width="10"
                    stroke-dasharray="22 14"
                  />

                  {/* Mini cobblestone lane street running through the plots */}
                  <rect
                    x={zone.x + 12}
                    y={zone.y + 80}
                    width="574"
                    height="470"
                    rx="30"
                    fill="#D8C8AB"
                    opacity="0.45"
                  />

                  {/* Miniature Cottages & Open Plots */}
                  {Array.from({ length: totalPlots }).map((_, p) => {
                    const pos = getPlotPos(laneIdx, p);
                    const res = byPlot.get(p);
                    if (!res) {
                      return (
                        <rect
                          key={`op-${p}`}
                          x={pos.x + 24}
                          y={pos.y + 28}
                          width="72"
                          height="50"
                          rx="12"
                          fill="#A7CE7B"
                          stroke="#7BA550"
                          stroke-width="4"
                          stroke-dasharray="10 8"
                        />
                      );
                    }
                    const roof = ROOF_COLORS[res.houseIndex % ROOF_COLORS.length];
                    return (
                      <g key={`h-${p}`} transform={`translate(${pos.x + 14} ${pos.y + 10})`}>
                        <polygon points="48,76 92,54 48,32 4,54" fill="#B5D882" />
                        <polygon points="18,38 48,54 48,72 18,56" fill="#F5E6C8" stroke="#4B2E1E" stroke-width="4" />
                        <polygon points="48,54 78,38 78,56 48,72" fill="#E3CFA9" stroke="#4B2E1E" stroke-width="4" />
                        <polygon points="10,38 48,12 86,38 48,56" fill={roof} stroke="#4B2E1E" stroke-width="4" stroke-linejoin="round" />
                      </g>
                    );
                  })}

                  {/* Cozy Wooden Lane Signboard */}
                  <rect
                    x={zone.x + 48}
                    y={zone.y - 4}
                    width="500"
                    height="68"
                    rx="20"
                    fill={zone.badgeColor}
                    stroke="#FFF2D6"
                    stroke-width="6"
                  />
                  <text
                    x={zone.x + 298}
                    y={zone.y + 42}
                    text-anchor="middle"
                    font-size="34"
                    font-weight="900"
                    fill="#FFF9E8"
                  >
                    {lane.name}
                  </text>
                </g>
              );
            })}

            {/* Village Square: Stone Plaza + Tapri Chai + Giant Hot Pink Postbox */}
            <g
              onClick={() => go(VILLAGE_SQUARE.x, VILLAGE_SQUARE.y, 0.9, 'Village Square')}
              class="cursor-pointer"
            >
              <ellipse
                cx={VILLAGE_SQUARE.x}
                cy={VILLAGE_SQUARE.y}
                rx="255"
                ry="180"
                fill="#E8DAC0"
                stroke="#BCA580"
                stroke-width="14"
              />
              <ellipse
                cx={VILLAGE_SQUARE.x}
                cy={VILLAGE_SQUARE.y}
                rx="178"
                ry="120"
                fill="#F3E7D2"
                stroke="#D1BD9C"
                stroke-width="6"
                stroke-dasharray="20 14"
              />
              {/* Mini Tapri Chai */}
              <rect x="1040" y="830" width="84" height="58" rx="8" fill="#E68A3E" stroke="#4B2E1E" stroke-width="6" />
              {/* Mini Giant Hot Pink Postbox */}
              <g transform={`translate(${POSTBOX_POS.x + 30} ${POSTBOX_POS.y + 40})`}>
                <ellipse cx="44" cy="112" rx="44" ry="16" fill="#4B2E1E" opacity="0.24" />
                <rect x="14" y="34" width="60" height="76" rx="10" fill="#E83E8C" stroke="#4B2E1E" stroke-width="6" />
                <path d="M8 38 C8 6 80 6 80 38 Z" fill="#F56BA8" stroke="#4B2E1E" stroke-width="6" />
                <circle cx="44" cy="12" r="14" fill="#6CF06C" stroke="#2F6B2F" stroke-width="4" />
              </g>
              <rect x={VILLAGE_SQUARE.x - 165} y={VILLAGE_SQUARE.y + 115} width="330" height="54" rx="18" fill="#4B2E1E" />
              <text
                x={VILLAGE_SQUARE.x}
                y={VILLAGE_SQUARE.y + 152}
                text-anchor="middle"
                font-size="30"
                font-weight="900"
                fill="#FFE7A0"
              >
                VILLAGE SQUARE
              </text>
            </g>

            {/* Culture Plaza: Stone Courtyard + Miniature Isometric Community Halls */}
            <rect
              x="1790"
              y="475"
              width="930"
              height="840"
              rx="48"
              fill="#E5D9C3"
              stroke="#B8A382"
              stroke-width="12"
            />
            <rect x="1950" y="488" width="610" height="58" rx="20" fill="#24344D" />
            <text x="2255" y="528" text-anchor="middle" font-size="34" font-weight="900" fill="#FFE699">
              🏛 CULTURE PLAZA • 25 HALLS
            </text>

            {halls.map((hall, idx) => {
              const pos = getHallPos(idx);
              const roof = hall.enabled ? hall.roofColor : '#8A847D';
              const accent = hall.enabled ? hall.accent : '#9E9790';
              return (
                <g
                  key={hall.id}
                  onClick={() => go(pos.x + 72, pos.y + 56, 0.98, hall.shortName)}
                  class="cursor-pointer"
                >
                  {/* Mini isometric hall building */}
                  <polygon
                    points={`${pos.x + 18},${pos.y + 56} ${pos.x + 76},${pos.y + 84} ${pos.x + 76},${pos.y + 114} ${pos.x + 18},${pos.y + 86}`}
                    fill="#FFF5E2"
                    stroke="#4B2E1E"
                    stroke-width="4"
                  />
                  <polygon
                    points={`${pos.x + 76},${pos.y + 84} ${pos.x + 134},${pos.y + 56} ${pos.x + 134},${pos.y + 86} ${pos.x + 76},${pos.y + 114}`}
                    fill="#EADAC0"
                    stroke="#4B2E1E"
                    stroke-width="4"
                  />
                  <polygon
                    points={`${pos.x + 10},${pos.y + 56} ${pos.x + 76},${pos.y + 22} ${pos.x + 142},${pos.y + 56} ${pos.x + 76},${pos.y + 84}`}
                    fill={roof}
                    stroke="#4B2E1E"
                    stroke-width="4"
                    stroke-linejoin="round"
                  />
                  <rect x={pos.x + 8} y={pos.y + 88} width="136" height="32" rx="10" fill={accent} />
                  <text
                    x={pos.x + 76}
                    y={pos.y + 110}
                    text-anchor="middle"
                    font-size="19"
                    font-weight="900"
                    fill="#FFFFFF"
                  >
                    {hall.shortName.slice(0, 11)}
                  </text>
                </g>
              );
            })}
          </svg>

          {/* LIVE AVATAR PINS OVERLAID AT EXACT WORLD PERCENTAGE COORDINATES */}

          {/* 1. DA ADMIN Live Pin */}
          <button
            type="button"
            onClick={() => go(ADMIN_POS.x, ADMIN_POS.y, 0.96, 'DA ADMIN')}
            style={{
              left: `${((ADMIN_POS.x + 25) / WORLD_W) * 100}%`,
              top: `${((ADMIN_POS.y + 20) / WORLD_H) * 100}%`,
            }}
            class="absolute z-20 flex -translate-x-1/2 -translate-y-1/2 flex-col items-center active:scale-90"
          >
            <div class="relative flex h-9 w-9 items-center justify-center rounded-full border-2 border-[#FFD23F] bg-[#3A1F0D] shadow-[0_0_14px_rgba(255,210,63,0.9)]">
              <AdminAvatar fruitId={adminProfile.fruitId} paletteId={adminProfile.paletteId} size={26} />
            </div>
            <span class="-mt-1 rounded-full bg-[#3A1F0D] px-1.5 py-[1px] text-[8px] font-black text-[#FFD76A] shadow">
              DA ADMIN
            </span>
          </button>

          {/* 2. Friends' Live Location Pins (with their actual Fruit Avatars + online dot!) */}
          {friendPins.map((fp) => (
            <button
              key={fp.uid}
              type="button"
              onClick={() => go(fp.x, fp.y, 1.0, fp.label)}
              style={{
                left: `${(fp.x / WORLD_W) * 100}%`,
                top: `${(fp.y / WORLD_H) * 100}%`,
              }}
              class="absolute z-20 flex -translate-x-1/2 -translate-y-1/2 flex-col items-center active:scale-90"
            >
              <div class="relative flex h-9 w-9 items-center justify-center rounded-full border-2 border-[#49B6FF] bg-white shadow-[0_0_12px_rgba(73,182,255,0.85)]">
                <FruitAvatar fruitId={fp.fruitId} paletteId={fp.paletteId} size={28} />
                <span
                  class={`absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full border border-white ${
                    fp.online ? 'bg-[#42E66B]' : 'bg-[#A6A096]'
                  }`}
                />
              </div>
              <span class="-mt-1 max-w-[68px] truncate rounded-full bg-[#154A73] px-1.5 py-[1px] text-[8px] font-extrabold text-white shadow">
                {fp.label.split(' ').slice(-1)[0]}
              </span>
            </button>
          ))}

          {/* 3. YOUR Live Location Pin (pulsing emerald beacon + your actual 1-of-1 Fruit Avatar!) */}
          {myPos && user.avatar && (
            <button
              type="button"
              onClick={() => go(myPos.x, myPos.y, 1.0, 'My House')}
              style={{
                left: `${(myPos.x / WORLD_W) * 100}%`,
                top: `${(myPos.y / WORLD_H) * 100}%`,
              }}
              class="absolute z-30 flex -translate-x-1/2 -translate-y-1/2 flex-col items-center active:scale-90"
            >
              <span class="anim-beacon absolute h-12 w-12 rounded-full bg-[#42E66B]/45" />
              <div class="relative flex h-10 w-10 items-center justify-center rounded-full border-[2.5px] border-[#42E66B] bg-white shadow-[0_0_16px_rgba(66,230,107,0.95)]">
                <FruitAvatar fruitId={user.avatar.fruitId} paletteId={user.avatar.paletteId} size={32} />
              </div>
              <span class="-mt-1 rounded-full bg-[#1C6B2E] px-2 py-[1px] text-[8.5px] font-black tracking-wide text-white shadow">
                YOU
              </span>
            </button>
          )}
        </div>
      </div>

      {/* Fast-Travel Avatar Dock */}
      <div class="px-4 pt-2">
        <p class="mb-1.5 text-[10px] font-extrabold uppercase tracking-wider text-[#B5E8A8]">
          Tap to Jump Directly
        </p>
        <div class="flex items-center gap-2 overflow-x-auto pb-1" style={{ touchAction: 'pan-x' }}>
          {myPos && user.avatar && (
            <button
              type="button"
              onClick={() => go(myPos.x, myPos.y, 1.0, 'My House')}
              class="flex shrink-0 items-center gap-1.5 rounded-full bg-[#42E66B] py-1 pl-1.5 pr-3 text-[11px] font-black text-[#12331A] active:scale-95"
            >
              <FruitAvatar fruitId={user.avatar.fruitId} paletteId={user.avatar.paletteId} size={20} />
              You
            </button>
          )}
          <button
            type="button"
            onClick={() => go(VILLAGE_SQUARE.x, VILLAGE_SQUARE.y, 0.9, 'Giant Postbox')}
            class="shrink-0 rounded-full bg-hot-pink px-3 py-1.5 text-[11px] font-black text-white active:scale-95"
          >
            📮 Postbox
          </button>
          <button
            type="button"
            onClick={() => go(ADMIN_POS.x, ADMIN_POS.y, 0.96, 'DA ADMIN')}
            class="shrink-0 rounded-full bg-[#FFD23F] px-3 py-1.5 text-[11px] font-black text-[#3A1F0D] active:scale-95"
          >
            👑 DA ADMIN
          </button>
          <button
            type="button"
            onClick={() => go(2220, 860, 0.72, 'Culture Plaza')}
            class="shrink-0 rounded-full bg-[#3B5982] px-3 py-1.5 text-[11px] font-black text-white active:scale-95"
          >
            🏛 Culture Plaza
          </button>
          {friendPins.map((fp) => (
            <button
              key={fp.uid}
              type="button"
              onClick={() => {
                hapticTap();
                go(fp.x, fp.y, 1.0, fp.label);
              }}
              class="flex shrink-0 items-center gap-1.5 rounded-full bg-[#49B6FF] py-1 pl-1.5 pr-3 text-[11px] font-black text-[#0F2A42] active:scale-95"
            >
              <FruitAvatar fruitId={fp.fruitId} paletteId={fp.paletteId} size={20} />
              {fp.label.split(' ').slice(-1)[0]}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
