import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { GiantPostbox } from '../svg/GiantPostbox';
import { AdminAvatar } from '../svg/AdminAvatar';
import { IsometricHouse } from '../svg/IsometricHouse';
import { IsometricHallSvg, OpenPlotSign } from '../svg/IsometricHallSvg';
import { AdminBadge } from './AdminBits';
import {
  POSTBOX_POS,
  VILLAGE_SQUARE,
  WORLD_H,
  WORLD_W,
  findResidentPos,
  getHallPos,
  getLaneArchPos,
  getLaneZone,
  getPlotPos,
} from '../data/worldLayout';
import { sound } from '../audio/soundEngine';
import { hapticMedium, hapticTap } from '../utils/haptics';
import type { AdminPublicProfile, HallDef, LaneDoc, UserProfile, VillagerPreview } from '../types';

export interface CameraTarget {
  x: number;
  y: number;
  scale?: number;
  nonce: number;
}

interface IsometricVillageProps {
  user: UserProfile;
  lanes: LaneDoc[];
  halls: HallDef[];
  adminProfile: AdminPublicProfile;
  isAdmin: boolean;
  lettersCount: number;
  pollVoted: boolean;
  cameraTarget: CameraTarget | null;
  onOpenPostbox: () => void;
  onTapHouse: (resident: VillagerPreview, laneName: string) => void;
  onTapHall: (hall: HallDef) => void;
  onOpenPoll: () => void;
  onOpenTurfWar: () => void;
}

interface WorldBox {
  x: number;
  y: number;
  w: number;
  h: number;
}

const CULL_MARGIN = 190;

// Decorative tree clusters + street lamps placed around natural village clearings
const TREE_CLUSTERS: Array<[number, number, number]> = [
  [835, 360, 32], [875, 395, 24], [820, 680, 30], [860, 1290, 34],
  [905, 1330, 24], [1615, 290, 32], [1660, 330, 26], [1640, 1380, 34],
  [1690, 1425, 25], [1480, 660, 28], [1540, 1180, 30], [1020, 1170, 28],
  [2640, 410, 30], [2690, 455, 24], [2650, 1360, 34], [115, 760, 28],
  [105, 1430, 30], [1580, 1980, 34], [890, 1980, 30], [1420, 480, 26],
];

const STREET_LAMPS: Array<[number, number]> = [
  [1060, 770], [1450, 770], [1060, 1080], [1460, 1080],
  [1750, 860], [1750, 990], [890, 920], [1260, 680],
];

export function IsometricVillage({
  user,
  lanes,
  halls,
  adminProfile,
  isAdmin,
  lettersCount,
  pollVoted,
  cameraTarget,
  onOpenPostbox,
  onTapHouse,
  onTapHall,
  onOpenPoll,
  onOpenTurfWar,
}: IsometricVillageProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [cam, setCam] = useState({ x: -1080, y: -640, scale: 0.85 });
  const [smooth, setSmooth] = useState(false);

  const pointers = useRef<Map<number, { x: number; y: number }>>(new Map());
  const pinchStart = useRef<{ dist: number; scale: number } | null>(null);
  const lastDrag = useRef<{ x: number; y: number } | null>(null);

  const clampCam = (x: number, y: number, scale: number) => {
    const s = Math.min(1.45, Math.max(0.45, scale));
    const vw = containerRef.current?.clientWidth ?? 420;
    const vh = containerRef.current?.clientHeight ?? 680;
    const minX = Math.min(0, vw - WORLD_W * s - 80);
    const maxX = 120;
    const minY = Math.min(0, vh - WORLD_H * s - 80);
    const maxY = 120;
    return {
      x: Math.min(maxX, Math.max(minX, x)),
      y: Math.min(maxY, Math.max(minY, y)),
      scale: s,
    };
  };

  const focusWorldPoint = (wx: number, wy: number, scale = 0.88, animate = true) => {
    const vw = containerRef.current?.clientWidth ?? 420;
    const vh = containerRef.current?.clientHeight ?? 680;
    const targetX = vw / 2 - wx * scale;
    const targetY = vh / 2 - wy * scale;
    setSmooth(animate);
    setCam(clampCam(targetX, targetY, scale));
  };

  useEffect(() => {
    focusWorldPoint(VILLAGE_SQUARE.x, VILLAGE_SQUARE.y, 0.86, false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!cameraTarget) return;
    focusWorldPoint(cameraTarget.x, cameraTarget.y, cameraTarget.scale ?? 0.92, true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cameraTarget?.nonce]);

  const onPointerDown = (e: PointerEvent) => {
    setSmooth(false);
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.current.size === 1) {
      lastDrag.current = { x: e.clientX, y: e.clientY };
    } else if (pointers.current.size === 2) {
      const pts = Array.from(pointers.current.values());
      const dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
      pinchStart.current = { dist, scale: cam.scale };
    }
  };

  const onPointerMove = (e: PointerEvent) => {
    if (!pointers.current.has(e.pointerId)) return;
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });

    if (pointers.current.size === 2 && pinchStart.current) {
      const pts = Array.from(pointers.current.values());
      const dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
      const nextScale = pinchStart.current.scale * (dist / Math.max(20, pinchStart.current.dist));
      setCam((c) => clampCam(c.x, c.y, nextScale));
      return;
    }

    if (pointers.current.size === 1 && lastDrag.current) {
      const dx = e.clientX - lastDrag.current.x;
      const dy = e.clientY - lastDrag.current.y;
      lastDrag.current = { x: e.clientX, y: e.clientY };
      setCam((c) => clampCam(c.x + dx, c.y + dy, c.scale));
    }
  };

  const onPointerUp = (e: PointerEvent) => {
    pointers.current.delete(e.pointerId);
    if (pointers.current.size < 2) pinchStart.current = null;
    if (pointers.current.size === 1) {
      const only = Array.from(pointers.current.values())[0];
      lastDrag.current = { x: only.x, y: only.y };
    } else {
      lastDrag.current = null;
    }
  };

  const viewRect = useMemo(() => {
    const vw = containerRef.current?.clientWidth ?? 430;
    const vh = containerRef.current?.clientHeight ?? 680;
    const left = -cam.x / cam.scale - CULL_MARGIN;
    const top = -cam.y / cam.scale - CULL_MARGIN;
    const right = left + vw / cam.scale + CULL_MARGIN * 2;
    const bottom = top + vh / cam.scale + CULL_MARGIN * 2;
    return { left, top, right, bottom };
  }, [cam]);

  const isVisible = (box: WorldBox) =>
    box.x + box.w >= viewRect.left &&
    box.x <= viewRect.right &&
    box.y + box.h >= viewRect.top &&
    box.y <= viewRect.bottom;

  const allPlots = useMemo(() => {
    const list: Array<{
      key: string;
      laneName: string;
      plotNumber: number;
      resident?: VillagerPreview;
      box: WorldBox;
    }> = [];

    lanes.forEach((lane, laneIdx) => {
      const byPlot = new Map<number, VillagerPreview>();
      lane.residents.forEach((r) => byPlot.set(r.houseIndex, r));
      const totalPlots = Math.max(16, lane.maxHouses);
      for (let p = 0; p < totalPlots; p++) {
        const pos = getPlotPos(laneIdx, p);
        list.push({
          key: `${lane.id}-p${p}`,
          laneName: lane.name,
          plotNumber: p + 1,
          resident: byPlot.get(p),
          box: { x: pos.x, y: pos.y, w: 136, h: 122 },
        });
      }
    });
    return list;
  }, [lanes]);

  const visiblePlots = allPlots.filter((p) => isVisible(p.box));

  const allHalls = useMemo(
    () =>
      halls.map((hall, idx) => {
        const pos = getHallPos(idx);
        return { hall, box: { x: pos.x, y: pos.y, w: 162, h: 124 } };
      }),
    [halls]
  );

  const visibleHalls = allHalls.filter((h) => isVisible(h.box));
  const postboxBox: WorldBox = { x: POSTBOX_POS.x, y: POSTBOX_POS.y, w: 280, h: 280 };
  const myHousePos = useMemo(() => findResidentPos(lanes, user.uid), [lanes, user.uid]);

  return (
    <div class="relative flex-1 overflow-hidden bg-[#8DB667]">
      <div
        ref={containerRef}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        class="h-full w-full cursor-grab active:cursor-grabbing"
        style={{ touchAction: 'none' }}
      >
        <div
          style={{
            width: WORLD_W,
            height: WORLD_H,
            transform: `translate3d(${cam.x}px, ${cam.y}px, 0) scale(${cam.scale})`,
            transformOrigin: '0 0',
            transition: smooth ? 'transform 420ms cubic-bezier(0.22, 1, 0.36, 1)' : 'none',
            willChange: 'transform',
          }}
          class="relative"
        >
          {/* Hand-crafted Storybook World Terrain, Diagonal Stream, Bridges & Village Square */}
          <svg
            width={WORLD_W}
            height={WORLD_H}
            viewBox={`0 0 ${WORLD_W} ${WORLD_H}`}
            class="pointer-events-none absolute inset-0"
            aria-hidden="true"
          >
            <defs>
              <radialGradient id="sageTerrain" cx="46%" cy="44%" r="65%">
                <stop offset="0%" stop-color="#A6CC7E" />
                <stop offset="65%" stop-color="#8DB567" />
                <stop offset="100%" stop-color="#769E52" />
              </radialGradient>
              <linearGradient id="streamWater" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stop-color="#77CBEB" />
                <stop offset="100%" stop-color="#489DC4" />
              </linearGradient>
              <radialGradient id="lampHalo" cx="50%" cy="50%" r="50%">
                <stop offset="0%" stop-color="#FFE680" stop-opacity="0.65" />
                <stop offset="100%" stop-color="#FFE680" stop-opacity="0" />
              </radialGradient>
            </defs>

            {/* Warm golden-hour sage-green meadow */}
            <rect width={WORLD_W} height={WORLD_H} fill="url(#sageTerrain)" />

            {/* Subtle storybook grass tufts & meadow wildflowers */}
            {[
              [420, 740], [920, 620], [1140, 560], [1560, 440], [1720, 620],
              [940, 1280], [1520, 1290], [1740, 1340], [720, 1460], [1680, 1650],
            ].map(([gx, gy], i) => (
              <g key={`tuft-${i}`} transform={`translate(${gx} ${gy})`} opacity="0.65">
                <path d="M-10 4 L-6 -5 L-2 4 M0 4 L4 -7 L8 4" stroke="#5D873D" stroke-width="2.2" fill="none" stroke-linecap="round" />
                <circle cx="-12" cy="5" r="2.5" fill={i % 2 === 0 ? '#FFE27A' : '#FF9FB8'} />
                <circle cx="12" cy="3" r="2" fill="#FFFDF5" />
              </g>
            ))}

            {/* Bright blue diagonal stream cutting across the upper village */}
            <path
              d="M -40 830 C 320 790, 620 760, 940 700 C 1220 650, 1480 560, 1740 430 C 2040 280, 2380 180, 2840 120"
              fill="none"
              stroke="#5A7D42"
              stroke-width="76"
              stroke-linecap="round"
              opacity="0.35"
            />
            <path
              d="M -40 820 C 320 780, 620 750, 940 690 C 1220 640, 1480 550, 1740 420 C 2040 270, 2380 170, 2840 110"
              fill="none"
              stroke="#2d2424"
              stroke-width="64"
              stroke-linecap="round"
            />
            <path
              d="M -40 820 C 320 780, 620 750, 940 690 C 1220 640, 1480 550, 1740 420 C 2040 270, 2380 170, 2840 110"
              fill="none"
              stroke="url(#streamWater)"
              stroke-width="56"
              stroke-linecap="round"
            />
            {/* Shimmering animated water ripples */}
            <path
              d="M -40 820 C 320 780, 620 750, 940 690 C 1220 640, 1480 550, 1740 420 C 2040 270, 2380 170, 2840 110"
              fill="none"
              stroke="#C9F0FF"
              stroke-width="5"
              stroke-dasharray="28 36"
              stroke-linecap="round"
              class="anim-shimmer"
            />

            {/* Winding sandy cobblestone & dirt paths connecting every district */}
            {lanes.map((_, idx) => {
              const arch = getLaneArchPos(idx);
              const tx = arch.x + 120;
              const ty = arch.y + 40;
              return (
                <g key={`road-${idx}`}>
                  <path
                    d={`M ${VILLAGE_SQUARE.x} ${VILLAGE_SQUARE.y} Q ${(VILLAGE_SQUARE.x + tx) / 2} ${VILLAGE_SQUARE.y} ${tx} ${ty}`}
                    fill="none"
                    stroke="#B39B78"
                    stroke-width="56"
                    stroke-linecap="round"
                  />
                  <path
                    d={`M ${VILLAGE_SQUARE.x} ${VILLAGE_SQUARE.y} Q ${(VILLAGE_SQUARE.x + tx) / 2} ${VILLAGE_SQUARE.y} ${tx} ${ty}`}
                    fill="none"
                    stroke="#E8DAC0"
                    stroke-width="46"
                    stroke-linecap="round"
                  />
                  <path
                    d={`M ${VILLAGE_SQUARE.x} ${VILLAGE_SQUARE.y} Q ${(VILLAGE_SQUARE.x + tx) / 2} ${VILLAGE_SQUARE.y} ${tx} ${ty}`}
                    fill="none"
                    stroke="#D6C2A1"
                    stroke-width="34"
                    stroke-dasharray="14 14"
                    stroke-linecap="round"
                  />
                </g>
              );
            })}

            {/* Avenue from Village Square to Culture Plaza */}
            <line x1={VILLAGE_SQUARE.x} y1={VILLAGE_SQUARE.y} x2="1880" y2="920" stroke="#B39B78" stroke-width="68" stroke-linecap="round" />
            <line x1={VILLAGE_SQUARE.x} y1={VILLAGE_SQUARE.y} x2="1880" y2="920" stroke="#EAE0CA" stroke-width="56" stroke-linecap="round" />

            {/* Two Curved Wooden Footbridges across the upper diagonal stream */}
            {[
              [845, 706, -12],
              [1570, 496, -24],
            ].map(([bx, by, rot], i) => (
              <g key={`bridge-${i}`} transform={`translate(${bx} ${by}) rotate(${rot})`}>
                <ellipse cx="0" cy="14" rx="54" ry="26" fill="#2d2424" opacity="0.22" />
                <rect x="-46" y="-26" width="92" height="52" rx="10" fill="#B57D4C" stroke="#2d2424" stroke-width="2.6" />
                {[-32, -16, 0, 16, 32].map((px) => (
                  <line key={px} x1={px} y1="-24" x2={px} y2="24" stroke="#7A4F2B" stroke-width="2.2" />
                ))}
                <rect x="-48" y="-30" width="96" height="7" rx="3" fill="#D49A66" stroke="#2d2424" stroke-width="2" />
                <rect x="-48" y="23" width="96" height="7" rx="3" fill="#D49A66" stroke="#2d2424" stroke-width="2" />
              </g>
            ))}

            {/* Culture Plaza stone-tiled district */}
            <rect
              x="1796"
              y="476"
              width="922"
              height="832"
              rx="54"
              fill="#E5D9C3"
              stroke="#8C7759"
              stroke-width="5"
            />
            <rect
              x="1814"
              y="494"
              width="886"
              height="796"
              rx="44"
              fill="none"
              stroke="#C9B79B"
              stroke-width="2.5"
              stroke-dasharray="16 10"
            />
            <rect x="2005" y="486" width="500" height="44" rx="16" fill="#24344D" stroke="#2d2424" stroke-width="2.5" />
            <text x="2255" y="515" text-anchor="middle" font-size="21" font-weight="900" fill="#FFE699" letter-spacing="1.5">
              🏛 CULTURE PLAZA • COMMUNITY HALLS
            </text>

            {/* Circular Stone-Tiled VILLAGE SQUARE (Centre) */}
            <ellipse cx={VILLAGE_SQUARE.x} cy={VILLAGE_SQUARE.y} rx="270" ry="182" fill="#2d2424" opacity="0.14" />
            <ellipse cx={VILLAGE_SQUARE.x} cy={VILLAGE_SQUARE.y} rx="262" ry="174" fill="#E6DAC2" stroke="#8F7A5B" stroke-width="4" />
            <ellipse cx={VILLAGE_SQUARE.x} cy={VILLAGE_SQUARE.y} rx="215" ry="142" fill="#EFE4CE" stroke="#C5B293" stroke-width="2.5" stroke-dasharray="16 10" />
            {/* Central Shimmering Blue Fountain Rim */}
            <ellipse cx={VILLAGE_SQUARE.x - 10} cy={VILLAGE_SQUARE.y + 82} rx="78" ry="42" fill="#CFC4B2" stroke="#2d2424" stroke-width="2.2" />
            <ellipse cx={VILLAGE_SQUARE.x - 10} cy={VILLAGE_SQUARE.y + 80} rx="64" ry="33" fill="#6BC8E8" stroke="#2d2424" stroke-width="1.6" />
            <ellipse cx={VILLAGE_SQUARE.x - 10} cy={VILLAGE_SQUARE.y + 80} rx="42" ry="20" fill="none" stroke="#D1F4FF" stroke-width="3" stroke-dasharray="12 10" class="anim-shimmer" />

            {/* Wooden Park Benches around Village Square */}
            {[
              [1095, 960, 22],
              [1425, 960, -22],
              [1120, 815, -24],
            ].map(([bx, by, rot], i) => (
              <g key={`bench-${i}`} transform={`translate(${bx} ${by}) rotate(${rot})`}>
                <ellipse cx="0" cy="8" rx="22" ry="7" fill="#2d2424" opacity="0.18" />
                <rect x="-20" y="-6" width="40" height="12" rx="3" fill="#A66D3E" stroke="#2d2424" stroke-width="1.6" />
                <line x1="-18" y1="0" x2="18" y2="0" stroke="#6E4424" stroke-width="1.4" />
              </g>
            ))}

            {/* Turf War Mini Green Pitch beside Village Square */}
            <g transform="translate(955 1030)">
              <polygon points="0,42 126,0 210,42 84,84" fill="#63A84C" stroke="#2d2424" stroke-width="2.2" />
              <polygon points="14,42 124,6 196,42 86,78" fill="none" stroke="#FFFFFF" stroke-width="1.8" opacity="0.85" />
              <line x1="69" y1="24" x2="141" y2="60" stroke="#FFFFFF" stroke-width="1.8" opacity="0.85" />
              <ellipse cx="105" cy="42" rx="18" ry="10" fill="none" stroke="#FFFFFF" stroke-width="1.8" opacity="0.85" />
            </g>

            {/* Detailed Tapri Chai Chowk Stall */}
            <g transform="translate(1005 832)">
              <ellipse cx="44" cy="76" rx="46" ry="14" fill="#2d2424" opacity="0.2" />
              <rect x="4" y="28" width="80" height="46" rx="4" fill="#A87040" stroke="#2d2424" stroke-width="2" />
              <polygon points="-8,30 44,4 96,30" fill="#E68238" stroke="#2d2424" stroke-width="2" />
              <rect x="12" y="13" width="64" height="15" rx="3" fill="#FFF3D6" stroke="#2d2424" stroke-width="1.6" />
              <text x="44" y="23.5" text-anchor="middle" font-size="8.5" font-weight="900" fill="#2d2424">TAPRI CHAI</text>
              {/* Little kettle & chai glasses on counter */}
              <circle cx="24" cy="46" r="5" fill="#C4C9D1" stroke="#2d2424" stroke-width="1.3" />
              <rect x="42" y="42" width="6" height="8" rx="1" fill="#E8B87D" stroke="#2d2424" stroke-width="1.1" />
              <rect x="52" y="42" width="6" height="8" rx="1" fill="#E8B87D" stroke="#2d2424" stroke-width="1.1" />
            </g>

            {/* DA ADMIN's HQ & Residence (storybook manor just north of Village Square) */}
            <g transform="translate(1150 675)">
              <ellipse cx="64" cy="76" rx="58" ry="18" fill="#2d2424" opacity="0.22" />
              <polygon points="16,42 64,66 64,88 16,64" fill="#FFF3DC" stroke="#2d2424" stroke-width="2" />
              <polygon points="64,66 112,42 112,64 64,88" fill="#E8D2AC" stroke="#2d2424" stroke-width="2" />
              <polygon points="10,42 64,14 118,42 64,66" fill="#C95932" stroke="#2d2424" stroke-width="2" />
              <rect x="54" y="22" width="20" height="10" rx="3" fill="#FFD23F" stroke="#2d2424" stroke-width="1.5" />
              <text x="64" y="29.5" text-anchor="middle" font-size="7" font-weight="900" fill="#4B2E1E">HQ</text>
            </g>

            {/* Warm Glowing Street Lamps */}
            {STREET_LAMPS.map(([lx, ly], i) => (
              <g key={`lamp-${i}`} transform={`translate(${lx} ${ly})`}>
                <ellipse cx="0" cy="22" rx="10" ry="4" fill="#2d2424" opacity="0.2" />
                <circle cx="0" cy="-12" r="22" fill="url(#lampHalo)" class="anim-fairy" />
                <line x1="0" y1="20" x2="0" y2="-10" stroke="#2d2424" stroke-width="3.2" stroke-linecap="round" />
                <circle cx="0" cy="-12" r="5.5" fill="#FFE680" stroke="#2d2424" stroke-width="1.6" />
              </g>
            ))}

            {/* Rounded Layered Storybook Tree Clusters with crisp #2d2424 outlines */}
            {TREE_CLUSTERS.map(([tx, ty, r], i) => (
              <g key={`tree-${i}`} transform={`translate(${tx} ${ty})`}>
                <ellipse cx="0" cy={r * 0.85} rx={r * 0.9} ry={r * 0.36} fill="#2d2424" opacity="0.22" />
                <rect x="-5" y="2" width="10" height={r * 0.8} rx="3" fill="#7D5234" stroke="#2d2424" stroke-width="1.8" />
                <circle cx="0" cy="-6" r={r} fill={i % 2 === 0 ? '#5C9141' : '#4E8037'} stroke="#2d2424" stroke-width="2" />
                <circle cx={-r * 0.28} cy={-r * 0.34} r={r * 0.48} fill="#82B862" opacity="0.72" />
              </g>
            ))}
          </svg>

          {/* 1. Village Square: Giant Hot Pink Postbox + DA ADMIN + Turf War */}
          {isVisible(postboxBox) && (
            <div style={{ left: POSTBOX_POS.x, top: POSTBOX_POS.y }} class="absolute flex items-end gap-3">
              <button
                type="button"
                onClick={() => {
                  sound.unlock();
                  sound.paperPlane();
                  hapticMedium();
                  onOpenPostbox();
                }}
                class="relative flex flex-col items-center active:scale-95"
              >
                <div class="mb-1 rounded-full border-[1.5px] border-[#2d2424] bg-[#FFF5FA] px-2.5 py-0.5 text-[10px] font-black text-[#A0215E] shadow">
                  ✉️ {lettersCount} Letters Dropped
                  {lettersCount >= 100 && ' • 🎉 Sticker Bomb!'}
                </div>
                <GiantPostbox width={150} />
              </button>

              <div class="mb-2 flex flex-col items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    sound.unlock();
                    sound.pop();
                    hapticTap();
                    onOpenPostbox();
                  }}
                  class="flex flex-col items-center active:scale-95"
                >
                  <AdminAvatar
                    fruitId={adminProfile.fruitId}
                    paletteId={adminProfile.paletteId}
                    size={72}
                    className="anim-float"
                  />
                  <span class="mt-0.5 rounded-full border-[1.5px] border-[#2d2424] bg-[#FFFDF7] px-2.5 py-0.5 text-[10px] font-extrabold text-bark shadow-sm">
                    {adminProfile.realName}
                  </span>
                  <div class="mt-0.5">
                    <AdminBadge small />
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    sound.pop();
                    onOpenTurfWar();
                  }}
                  class="rounded-xl border-[1.5px] border-[#2d2424] bg-[#FFF0E0] px-2.5 py-1 text-[10.5px] font-extrabold text-[#A84A14] shadow active:scale-95"
                >
                  🏆 30s Turf War
                </button>
              </div>
            </div>
          )}

          {/* 2. Wooden Residential Lane Entrance Arches (culled) */}
          {lanes.map((lane, idx) => {
            const arch = getLaneArchPos(idx);
            const zone = getLaneZone(idx);
            if (!isVisible({ x: arch.x, y: arch.y, w: 280, h: 76 })) return null;
            return (
              <div key={`arch-${lane.id}`} style={{ left: arch.x, top: arch.y }} class="pointer-events-none absolute">
                <div class="relative flex flex-col items-center">
                  <div
                    class="rounded-xl border-2 border-[#2d2424] px-4 py-1.5 text-center shadow-md"
                    style={{ backgroundColor: zone.badgeColor }}
                  >
                    <p class="text-[11px] font-black uppercase tracking-wider text-[#FFF7E2]">
                      ✨ {lane.name} ✨
                    </p>
                    <p class="text-[9px] font-bold text-[#FFE8B3]">
                      {lane.residents.length}/{Math.max(16, lane.maxHouses)} Houses • {lane.themeTag}
                    </p>
                  </div>
                  {/* Wooden Arch Posts */}
                  <div class="flex w-44 justify-between px-3">
                    <div class="h-3 w-2.5 border-x border-b border-[#2d2424] bg-[#7D5234]" />
                    <div class="h-3 w-2.5 border-x border-b border-[#2d2424] bg-[#7D5234]" />
                  </div>
                </div>
              </div>
            );
          })}

          {/* 3. Viewport-Culled Storybook Houses & Open Plots across all 7 lanes */}
          {visiblePlots.map((plot) => (
            <div key={plot.key} style={{ left: plot.box.x, top: plot.box.y }} class="absolute">
              {plot.resident ? (
                <IsometricHouse
                  resident={plot.resident}
                  laneName={plot.laneName}
                  isMe={plot.resident.uid === user.uid}
                  isAdminResident={plot.resident.uid === adminProfile.uid}
                  adminRealName={adminProfile.realName}
                  onTap={() => {
                    sound.unlock();
                    sound.tap();
                    hapticTap();
                    onTapHouse(plot.resident!, plot.laneName);
                  }}
                />
              ) : (
                <OpenPlotSign plotNumber={plot.plotNumber} />
              )}
            </div>
          ))}

          {/* 4. Viewport-Culled Themed Community Halls in Culture Plaza */}
          {visibleHalls.map(({ hall, box }) => (
            <div key={hall.id} style={{ left: box.x, top: box.y }} class="absolute">
              <IsometricHallSvg
                hall={hall}
                onTap={() => {
                  sound.unlock();
                  sound.pop();
                  hapticTap();
                  onTapHall(hall);
                }}
              />
            </div>
          ))}
        </div>
      </div>

      {/* Quick Jump Pills + Culling Debug Counter for DA ADMIN */}
      <div class="pointer-events-auto absolute right-3 top-3 z-20 flex flex-col gap-1.5">
        <button
          type="button"
          onClick={() => {
            sound.tap();
            focusWorldPoint(VILLAGE_SQUARE.x, VILLAGE_SQUARE.y, 0.88, true);
          }}
          class="rounded-full border-[1.5px] border-[#2d2424]/30 bg-white/95 px-2.5 py-1 text-[10.5px] font-extrabold text-[#A0215E] shadow-sm active:scale-95"
        >
          📮 Square
        </button>
        {myHousePos && (
          <button
            type="button"
            onClick={() => {
              sound.tap();
              focusWorldPoint(myHousePos.x, myHousePos.y, 0.96, true);
            }}
            class="rounded-full border-[1.5px] border-[#2d2424]/30 bg-white/95 px-2.5 py-1 text-[10.5px] font-extrabold text-bark shadow-sm active:scale-95"
          >
            🏡 My House
          </button>
        )}
        <button
          type="button"
          onClick={() => {
            sound.tap();
            focusWorldPoint(2220, 860, 0.72, true);
          }}
          class="rounded-full border-[1.5px] border-[#2d2424]/30 bg-white/95 px-2.5 py-1 text-[10.5px] font-extrabold text-[#24344D] shadow-sm active:scale-95"
        >
          🏛 Plaza
        </button>
        {isAdmin && (
          <span class="rounded-full bg-[#3A1F0D]/90 px-2 py-0.5 text-center text-[8.5px] font-bold text-[#FFD76A]">
            Culled: {visiblePlots.length + visibleHalls.length}/{allPlots.length + allHalls.length}
          </span>
        )}
      </div>

      {/* Floating 9 PM Village Poll Banner */}
      {!pollVoted && (
        <div class="pointer-events-auto absolute inset-x-3 bottom-3 z-20">
          <div class="flex items-center justify-between gap-2 rounded-2xl border-[1.5px] border-[#2d2424]/25 bg-white/95 px-3.5 py-2.5 shadow-lg">
            <div class="min-w-0">
              <p class="text-[11px] font-black tracking-wide text-bark">📊 9 PM VILLAGE POLL</p>
              <p class="truncate text-[11.5px] font-semibold text-bark-soft">
                Maggi vs Poha? Cast your 3 votes!
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                sound.pop();
                hapticTap();
                onOpenPoll();
              }}
              class="shrink-0 rounded-xl bg-gradient-to-r from-[#3DA5FF] to-[#B057FF] px-3 py-2 text-[11px] font-extrabold text-white shadow active:scale-95"
            >
              VOTE NOW
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
