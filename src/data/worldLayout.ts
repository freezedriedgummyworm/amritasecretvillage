import type { HallDef, LaneDoc, VillagerPreview } from '../types';

export interface WorldPoint {
  x: number;
  y: number;
}

export interface WorldBounds {
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
  width: number;
  height: number;
}

export interface PlacedPlot {
  key: string;
  laneId: string;
  laneIndex: number;
  laneName: string;
  plotNumber: number;
  resident?: VillagerPreview;
  x: number;
  y: number;
  radius: number;
}

export interface PlacedHall {
  hall: HallDef;
  x: number;
  y: number;
  radius: number;
}

export interface PlacedLaneArch {
  laneId: string;
  laneIndex: number;
  laneName: string;
  themeTag: string;
  houseCount: number;
  maxHouses: number;
  badgeColor: string;
  zoneColor: string;
  x: number;
  y: number;
  centerX: number;
  centerY: number;
}

export type MicroPropKind =
  | 'tree'
  | 'pine'
  | 'bush'
  | 'lamp'
  | 'scooter'
  | 'bicycle'
  | 'marigold'
  | 'tuft'
  | 'bench'
  | 'flowers';

export interface PlacedProp {
  id: string;
  kind: MicroPropKind;
  x: number;
  y: number;
  scale: number;
  variant: number;
  flip?: boolean;
}

export interface FairyLightArc {
  id: string;
  x1: number;
  y1: number;
  cx: number;
  cy: number;
  x2: number;
  y2: number;
}

export interface VillageWorldLayout {
  bounds: WorldBounds;
  streamPath: string;
  bridges: Array<{ x: number; y: number; angle: number }>;
  roadPaths: string[];
  steppingPaths: string[];
  plazaCenter: WorldPoint;
  plots: PlacedPlot[];
  halls: PlacedHall[];
  arches: PlacedLaneArch[];
  props: PlacedProp[];
  fairyArcs: FairyLightArc[];
}

export const VILLAGE_SQUARE: WorldPoint = { x: 0, y: 0 };
export const POSTBOX_POS: WorldPoint = { x: 0, y: 0 };
export const FOUNTAIN_POS: WorldPoint = { x: 112, y: 66 };
export const TAPRI_POS: WorldPoint = { x: -116, y: 24 };
export const ADMIN_POS: WorldPoint = { x: 68, y: 18 };
export const TURF_POS: WorldPoint = { x: -240, y: 980 };
export const PLAZA_FOUNTAIN_POS: WorldPoint = { x: 0, y: 145 };
/** Huge Bird Pond at the very top of the map */
export const POND_POS: WorldPoint = { x: 0, y: -740 };
/** 2x Confession Hall & 2x Gallery (Village Museum) in the upper-central plaza */
export const CONFESSION_HALL_POS: WorldPoint = { x: -260, y: -330 };
export const MUSEUM_POS: WorldPoint = { x: 260, y: -330 };
/** Massive 6x Game Zone at the lower valley */
export const GAMES_POS: WorldPoint = { x: 0, y: 1290 };
/** Iconic Amrita Academic Block at the very bottom-most edge, largest building on the map */
export const ACADEMIC_BLOCK_POS: WorldPoint = { x: 0, y: 2020 };
/** Total Leaderboard podium (Coins + Game Points) to the right of Amrita Academic Block */
export const ACADEMIC_LEADERBOARD_POS: WorldPoint = { x: 960, y: 2020 };
/** Big Fighting Rink at the bottom-right */
export const FIGHTING_RINK_POS: WorldPoint = { x: 920, y: 1340 };
/** Huge Dosa & Idly Plate food-sharing building at the bottom-left */
export const DOSA_IDLY_POS: WorldPoint = { x: -920, y: 1340 };
export const RESIDENTIAL_BANNER_POS: WorldPoint = { x: -1060, y: -530 };

export interface LaneZoneConfig {
  color: string;
  badgeColor: string;
}

export const LANE_ZONES: LaneZoneConfig[] = [
  { color: '#F5B971', badgeColor: '#9C5B14' },
  { color: '#8ED09E', badgeColor: '#2B6E3B' },
  { color: '#F28F8F', badgeColor: '#9A2E2E' },
  { color: '#9EB8F5', badgeColor: '#2B4E9A' },
  { color: '#C5A3F2', badgeColor: '#5B3391' },
  { color: '#F5CE7A', badgeColor: '#8F6412' },
  { color: '#7AD9D1', badgeColor: '#1E6E67' },
];

export function getLaneZone(index: number): LaneZoneConfig {
  return LANE_ZONES[index % LANE_ZONES.length];
}

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Overhauled Village Layout:
 * - NO central river.
 * - TOP: Huge interactive Bird Pond (0, -740).
 * - UPPER-CENTRAL: 2x Confession Hall (-260, -330) & 2x Village Gallery/Museum (260, -330) + Postbox Square (0, 0).
 * - MIDDLE BELT (between Left & Right Residential Zones): Orderly, evenly scattered Club Houses.
 * - LEFT & RIGHT RESIDENTIAL ZONES: 100 fewer houses removed from each side (50 Left + 50 Right = 100 ordered houses),
 *   bigger cottages with slight natural organic offsets.
 * - BOTTOM: Massive 6x Festival Game Zone (0, 1290).
 */
export function buildVillageLayout(lanes: LaneDoc[], halls: HallDef[]): VillageWorldLayout {
  const rand = mulberry32(20261224);

  // 1. Left & Right Residential Zones (150 Left + 150 Right = 300 ordered houses)
  const plotsRaw: PlacedPlot[] = [];
  const leftCols = [
    -3220, -3040, -2860, -2680, -2500, -2320, -2140, -1960, -1780, -1600,
    -1420, -1240, -1060, -880, -700,
  ];
  const rightCols = [
    700, 880, 1060, 1240, 1420, 1600, 1780, 1960, 2140, 2320,
    2500, 2680, 2860, 3040, 3220,
  ];
  const wingRows = [-420, -280, -140, 0, 140, 280, 420, 560, 700, 840];

  const slotCoords: WorldPoint[] = [];
  // Left Residential Zone (50)
  for (let c = 0; c < leftCols.length; c++) {
    for (let r = 0; r < wingRows.length; r++) {
      const ox = Math.round((rand() - 0.5) * 18);
      const oy = Math.round((rand() - 0.5) * 14);
      slotCoords.push({ x: leftCols[c] + ox, y: wingRows[r] + oy });
    }
  }
  // Right Residential Zone (50)
  for (let c = 0; c < rightCols.length; c++) {
    for (let r = 0; r < wingRows.length; r++) {
      const ox = Math.round((rand() - 0.5) * 18);
      const oy = Math.round((rand() - 0.5) * 14);
      slotCoords.push({ x: rightCols[c] + ox, y: wingRows[r] + oy });
    }
  }

  // Assign each taste-matched lane a contiguous block of plots so neighbours share common tastes
  const slotAssignments = new Map<
    number,
    { laneId: string; laneIndex: number; laneName: string; resident: VillagerPreview }
  >();
  const laneCount = Math.max(1, lanes.length);
  const blockSize = Math.max(14, Math.floor(slotCoords.length / Math.max(7, laneCount)));

  const overflowResidents: Array<{
    laneId: string;
    laneIndex: number;
    laneName: string;
    resident: VillagerPreview;
  }> = [];

  lanes.forEach((lane, laneIdx) => {
    const blockStart = (laneIdx * blockSize) % slotCoords.length;
    lane.residents.forEach((r) => {
      const preferredOffset = Math.max(0, r.houseIndex) % blockSize;
      let targetIdx = (blockStart + preferredOffset) % slotCoords.length;
      let attempts = 0;
      while (slotAssignments.has(targetIdx) && attempts < blockSize) {
        targetIdx = (blockStart + ((preferredOffset + attempts + 1) % blockSize)) % slotCoords.length;
        attempts++;
      }
      if (!slotAssignments.has(targetIdx)) {
        slotAssignments.set(targetIdx, {
          laneId: lane.id,
          laneIndex: laneIdx,
          laneName: lane.name,
          resident: r,
        });
      } else {
        overflowResidents.push({
          laneId: lane.id,
          laneIndex: laneIdx,
          laneName: lane.name,
          resident: r,
        });
      }
    });
  });

  let nextFreeIdx = 0;
  for (const extra of overflowResidents) {
    while (nextFreeIdx < slotCoords.length && slotAssignments.has(nextFreeIdx)) {
      nextFreeIdx++;
    }
    if (nextFreeIdx < slotCoords.length) {
      slotAssignments.set(nextFreeIdx, extra);
    }
  }

  for (let i = 0; i < slotCoords.length; i++) {
    const { x, y } = slotCoords[i];
    const entry = slotAssignments.get(i);
    if (entry) {
      plotsRaw.push({
        key: `res-${entry.laneId}-${entry.resident.uid}`,
        laneId: entry.laneId,
        laneIndex: entry.laneIndex,
        laneName: entry.laneName,
        plotNumber: i + 1,
        resident: entry.resident,
        x,
        y,
        radius: 56,
      });
    } else {
      const laneIdx = Math.floor(i / blockSize) % laneCount;
      const lane = lanes[laneIdx];
      plotsRaw.push({
        key: `open-${i}`,
        laneId: lane?.id ?? 'residential',
        laneIndex: laneIdx,
        laneName: 'Residential Zone',
        plotNumber: i + 1,
        resident: undefined,
        x,
        y,
        radius: 48,
      });
    }
  }

  // 2. Scattered Orderly Club Houses (Community Halls) evenly spaced BETWEEN Left & Right Residential Zones
  const hallsRaw: PlacedHall[] = [];
  const hallCols = [-450, -150, 150, 450];
  const hallRows = [210, 380, 550, 720, 890];
  halls.forEach((hall, idx) => {
    const col = idx % hallCols.length;
    const row = Math.floor(idx / hallCols.length);
    const x = hallCols[col] + (row % 2 === 1 ? (col % 2 === 0 ? 18 : -18) : 0);
    const y = hallRows[row] ?? (890 + (row - 4) * 165);
    hallsRaw.push({ hall, x, y, radius: 74 });
  });

  // 3. Natural & Detailed Cobblestone Road Network (connecting Pond -> Plaza -> Halls -> Wings -> 6x Game Zone)
  const roadPaths: string[] = [
    // Central grand promenade from Top Pond down through Game Zone to Bottom-most Academic Block
    `M 0 ${POND_POS.y + 125} Q 14 -360 0 0 Q -14 480 0 ${GAMES_POS.y - 165}`,
    `M 0 ${GAMES_POS.y + 180} L 0 ${ACADEMIC_BLOCK_POS.y - 160}`,
    `M ${ACADEMIC_BLOCK_POS.x + 560} ${ACADEMIC_BLOCK_POS.y} L ${ACADEMIC_LEADERBOARD_POS.x - 140} ${ACADEMIC_LEADERBOARD_POS.y}`,
    // Promenade to Bottom-Right Fighting Rink
    `M 240 ${GAMES_POS.y} Q 580 ${GAMES_POS.y + 20} ${FIGHTING_RINK_POS.x - 130} ${FIGHTING_RINK_POS.y}`,
    `M 970 890 L ${FIGHTING_RINK_POS.x} ${FIGHTING_RINK_POS.y - 110}`,
    // Promenade to Bottom-Left Dosa & Idly Plate
    `M -240 ${GAMES_POS.y} Q -580 ${GAMES_POS.y + 20} ${DOSA_IDLY_POS.x + 140} ${DOSA_IDLY_POS.y}`,
    `M -970 890 L ${DOSA_IDLY_POS.x} ${DOSA_IDLY_POS.y - 110}`,
    // Upper-central curves to 2x Confession Hall & 2x Gallery
    `M 0 -170 Q -140 -220 ${CONFESSION_HALL_POS.x} ${CONFESSION_HALL_POS.y + 45}`,
    `M 0 -170 Q 140 -220 ${MUSEUM_POS.x} ${MUSEUM_POS.y + 45}`,
    // Cross avenues connecting Left Residential Zone <-> Central Club Belt <-> Right Residential Zone
    'M -3270 -210 Q -1400 -195 0 -170 Q 1400 -195 3270 -210',
    'M -3270 70 Q -1400 85 0 0 Q 1400 85 3270 70',
    'M -3270 465 Q -1400 450 0 465 Q 1400 450 3270 465',
    'M -3270 770 Q -1400 785 0 770 Q 1400 785 3270 770',
    // Vertical avenues inside Left & Right Residential Zones
    'M -3130 -470 L -3130 890',
    'M -2770 -470 L -2770 890',
    'M -2410 -470 L -2410 890',
    'M -2050 -470 L -2050 890',
    'M -1690 -470 L -1690 890',
    'M -1330 -470 L -1330 890',
    'M -970 -470 L -970 890',
    'M -610 -470 L -610 890',
    'M 610 -470 L 610 890',
    'M 970 -470 L 970 890',
    'M 1330 -470 L 1330 890',
    'M 1690 -470 L 1690 890',
    'M 2050 -470 L 2050 890',
    'M 2410 -470 L 2410 890',
    'M 2770 -470 L 2770 890',
    'M 3130 -470 L 3130 890',
    // Central Club Belt side avenues
    'M -300 130 L -300 940',
    'M 300 130 L 300 940',
  ];

  // Stepping-stone footpaths to Club Houses & Turf
  const steppingPaths: string[] = [
    `M 0 980 L ${TURF_POS.x + 40} ${TURF_POS.y}`,
    ...hallsRaw.map((h) => `M ${h.x} ${h.y + 28} L ${h.x > 0 ? 300 : -300} ${h.y + 28}`),
  ];

  const fairyArcs: FairyLightArc[] = [];

  // 4. Single "Residential Zone" arch banner
  const arches: PlacedLaneArch[] = [
    {
      laneId: 'residential-zone',
      laneIndex: 0,
      laneName: 'Residential Zone',
      themeTag: 'All Villager Homes',
      houseCount: slotAssignments.size,
      maxHouses: slotCoords.length,
      badgeColor: '#9C5B14',
      zoneColor: '#F5B971',
      x: RESIDENTIAL_BANNER_POS.x,
      y: RESIDENTIAL_BANNER_POS.y,
      centerX: -1060,
      centerY: 200,
    },
  ];

  // 5. World Bounds (150 Left + 150 Right = 300 houses, Top Pond to Bottom-most Academic Block)
  const bounds: WorldBounds = {
    minX: -3440,
    maxX: 3440,
    minY: -980,
    maxY: 2480,
    width: 6880,
    height: 3460,
  };

  // 6. No central river
  const streamPath = '';
  const bridges: Array<{ x: number; y: number; angle: number }> = [];

  // 7. Rich Flora, Lamps, Benches & Flowers between yards, halls, and paths
  const props: PlacedProp[] = [];
  const occupiedCircles: Array<{ x: number; y: number; r: number }> = [
    { x: 0, y: 0, r: 160 },
    { x: POND_POS.x, y: POND_POS.y, r: 360 },
    { x: CONFESSION_HALL_POS.x, y: CONFESSION_HALL_POS.y - 30, r: 185 },
    { x: MUSEUM_POS.x, y: MUSEUM_POS.y - 30, r: 195 },
    { x: GAMES_POS.x, y: GAMES_POS.y, r: 340 },
    { x: ACADEMIC_BLOCK_POS.x, y: ACADEMIC_BLOCK_POS.y, r: 580 },
    { x: ACADEMIC_LEADERBOARD_POS.x, y: ACADEMIC_LEADERBOARD_POS.y, r: 220 },
    { x: FIGHTING_RINK_POS.x, y: FIGHTING_RINK_POS.y, r: 360 },
    { x: DOSA_IDLY_POS.x, y: DOSA_IDLY_POS.y, r: 370 },
    { x: TURF_POS.x, y: TURF_POS.y, r: 70 },
    { x: FOUNTAIN_POS.x, y: FOUNTAIN_POS.y, r: 44 },
    { x: TAPRI_POS.x, y: TAPRI_POS.y, r: 48 },
    ...plotsRaw.map((p) => ({ x: p.x, y: p.y, r: 58 })),
    ...hallsRaw.map((h) => ({ x: h.x, y: h.y, r: 80 })),
  ];

  const isFree = (x: number, y: number, r: number) => {
    for (const c of occupiedCircles) {
      if (Math.hypot(x - c.x, y - c.y) < c.r + r) return false;
    }
    return true;
  };

  // Curated lamps & benches along avenues
  const lampSpots: Array<[number, number]> = [
    [-85, -140], [85, -140], [-85, 190], [85, 190],
    [-85, 520], [85, 520], [-85, 860], [85, 860],
    [-610, -190], [-610, 140], [-610, 480],
    [610, -190], [610, 140], [610, 480],
  ];
  lampSpots.forEach(([lx, ly], i) => {
    if (isFree(lx, ly, 12)) {
      props.push({ id: `lamp-${i}`, kind: 'lamp', x: lx, y: ly, scale: 1, variant: 0 });
      occupiedCircles.push({ x: lx, y: ly, r: 14 });
    }
  });

  // Scatter multicoloured trees, pines, bushes, flowers & benches (balanced for 60fps Android)
  for (let attempt = 0; attempt < 280; attempt++) {
    const x = bounds.minX + 60 + rand() * (bounds.width - 120);
    const y = bounds.minY + 60 + rand() * (bounds.height - 120);
    const isOuter = Math.abs(x) > 1460 || y < -820 || y > 1480;

    let kind: MicroPropKind;
    if (isOuter) {
      kind = rand() < 0.55 ? 'tree' : rand() < 0.85 ? 'pine' : 'bush';
    } else {
      const roll = rand();
      if (roll < 0.44) kind = 'tree';
      else if (roll < 0.56) kind = 'pine';
      else if (roll < 0.72) kind = 'bush';
      else if (roll < 0.84) kind = 'marigold';
      else if (roll < 0.94) kind = 'flowers';
      else kind = 'bench';
    }

    const propR = kind === 'tree' || kind === 'pine' ? 24 : kind === 'bush' ? 16 : 12;
    if (!isFree(x, y, propR)) continue;

    props.push({
      id: `prop-${attempt}`,
      kind,
      x: Math.round(x),
      y: Math.round(y),
      scale: 0.9 + rand() * 0.25,
      variant: Math.floor(rand() * 5),
      flip: rand() > 0.5,
    });
    occupiedCircles.push({ x, y, r: propR });
  }

  return {
    bounds,
    streamPath,
    bridges,
    roadPaths,
    steppingPaths,
    plazaCenter: VILLAGE_SQUARE,
    plots: plotsRaw,
    halls: hallsRaw,
    arches,
    props,
    fairyArcs,
  };
}

export function findResidentInLayout(
  layout: VillageWorldLayout,
  uid: string
): { x: number; y: number; laneId: string; laneName: string } | null {
  const plot = layout.plots.find((p) => p.resident?.uid === uid);
  return plot ? { x: plot.x, y: plot.y, laneId: plot.laneId, laneName: plot.laneName } : null;
}

export function findResidentPos(
  lanes: LaneDoc[],
  uid: string,
  halls: HallDef[] = []
): { x: number; y: number; laneId: string; laneName: string } | null {
  const layout = buildVillageLayout(lanes, halls);
  return findResidentInLayout(layout, uid);
}
