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
  plazaCenter: WorldPoint;
  plots: PlacedPlot[];
  halls: PlacedHall[];
  arches: PlacedLaneArch[];
  props: PlacedProp[];
  fairyArcs: FairyLightArc[];
}

export const VILLAGE_SQUARE: WorldPoint = { x: 0, y: 0 };
export const POSTBOX_POS: WorldPoint = { x: 0, y: 0 };
export const FOUNTAIN_POS: WorldPoint = { x: 108, y: 62 };
export const TAPRI_POS: WorldPoint = { x: -130, y: 24 };
export const ADMIN_POS: WorldPoint = { x: 68, y: 20 };
export const TURF_POS: WorldPoint = { x: -165, y: 158 };
export const ADMIN_HQ_POS: WorldPoint = { x: -24, y: -154 };
export const PLAZA_FOUNTAIN_POS: WorldPoint = { x: 430, y: 10 };

export interface LaneZoneConfig {
  angleDeg: number;
  minR: number;
  color: string;
  badgeColor: string;
}

// 7 spacious residential pockets arranged organically around Village Square
export const LANE_ZONES: LaneZoneConfig[] = [
  { angleDeg: -146, minR: 310, color: '#F5B971', badgeColor: '#9C5B14' }, // 2 AM Maggi Lane (NW)
  { angleDeg: -102, minR: 330, color: '#8ED09E', badgeColor: '#2B6E3B' }, // Chai & Biscuit Lane (N)
  { angleDeg: 174, minR: 325, color: '#F28F8F', badgeColor: '#9A2E2E' },  // Biryani Purists Enclave (W)
  { angleDeg: 136, minR: 340, color: '#9EB8F5', badgeColor: '#2B4E9A' },  // 8 AM Bunkers Alley (SW)
  { angleDeg: 98, minR: 335, color: '#C5A3F2', badgeColor: '#5B3391' },   // Midnight Coders Row (S)
  { angleDeg: -66, minR: 365, color: '#F5CE7A', badgeColor: '#8F6412' },  // Hostel Terrace Street (NNE)
  { angleDeg: 66, minR: 365, color: '#7AD9D1', badgeColor: '#1E6E67' },   // Indie Music Corner (SSE)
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

function degToRad(deg: number): number {
  return (deg * Math.PI) / 180;
}

/** Spacious, detailed continuous countryside village layout with generous breathing room */
export function buildVillageLayout(lanes: LaneDoc[], halls: HallDef[]): VillageWorldLayout {
  const rand = mulberry32(20261224);

  interface RelaxBody {
    x: number;
    y: number;
    r: number;
    kind: 'plot' | 'hall';
    idx: number;
    minR: number;
  }

  const bodies: RelaxBody[] = [];
  const hallsRaw: PlacedHall[] = [];

  // 1. Seed Culture Plaza halls in 3 airy concentric arcs on the East/SE (-48° to +52°)
  const arcCounts = [7, 9, 9];
  const arcRadii = [300, 465, 635];
  let hIdx = 0;
  for (let ring = 0; ring < arcCounts.length && hIdx < halls.length; ring++) {
    const count = Math.min(arcCounts[ring], halls.length - hIdx);
    const startDeg = -46 + ring * 2;
    const endDeg = 52 - ring * 2;
    for (let j = 0; j < count; j++) {
      const t = count === 1 ? 0.5 : j / (count - 1);
      const deg = startDeg + t * (endDeg - startDeg) + (rand() - 0.5) * 3;
      const rad = degToRad(deg);
      const r = arcRadii[ring] + (rand() - 0.5) * 20;
      const x = Math.cos(rad) * r * 1.18;
      const y = Math.sin(rad) * r * 0.96;
      hallsRaw.push({ hall: halls[hIdx], x, y, radius: 66 });
      bodies.push({ x, y, r: 66, kind: 'hall', idx: hIdx, minR: 265 });
      hIdx++;
    }
  }

  // 2. Seed Residential Lane pockets with generous yard spacing
  const plotsRaw: PlacedPlot[] = [];
  lanes.forEach((lane, laneIdx) => {
    const zone = getLaneZone(laneIdx);
    const byPlot = new Map<number, VillagerPreview>();
    lane.residents.forEach((r) => byPlot.set(r.houseIndex, r));

    const plotIndices: number[] = [];
    lane.residents.forEach((r) => plotIndices.push(r.houseIndex));
    const targetVisiblePlots = Math.max(6, lane.residents.length + 3);
    for (let p = 0; p < Math.max(16, lane.maxHouses) && plotIndices.length < targetVisiblePlots; p++) {
      if (!byPlot.has(p)) {
        plotIndices.push(p);
      }
    }
    plotIndices.sort((a, b) => a - b);

    const baseRad = degToRad(zone.angleDeg);
    plotIndices.forEach((plotIdx, localI) => {
      const resident = byPlot.get(plotIdx);
      const ring = Math.floor(localI / 3);
      const slot = (localI % 3) - 1;
      const spreadDeg = slot * (16 - ring * 1.4) + (rand() - 0.5) * 3.5;
      const ang = baseRad + degToRad(spreadDeg);
      const dist = zone.minR + ring * 145 + (rand() - 0.5) * 18;
      const x = Math.cos(ang) * dist * 1.15;
      const y = Math.sin(ang) * dist * 0.95;
      const radius = resident ? 58 : 52;
      const idx = plotsRaw.length;
      plotsRaw.push({
        key: `${lane.id}-p${plotIdx}`,
        laneId: lane.id,
        laneIndex: laneIdx,
        laneName: lane.name,
        plotNumber: plotIdx + 1,
        resident,
        x,
        y,
        radius,
      });
      bodies.push({ x, y, r: radius, kind: 'plot', idx, minR: 270 });
    });
  });

  // 3. Deterministic Collision Relaxation with generous 44-unit clearance between buildings
  const CORE_RADIUS = 215;
  const GAP = 44;

  for (let iter = 0; iter < 30; iter++) {
    for (const b of bodies) {
      const dist = Math.hypot(b.x, b.y) || 1;
      if (dist > b.minR + 180) {
        b.x -= (b.x / dist) * 1.4;
        b.y -= (b.y / dist) * 1.4;
      }
      const minCore = CORE_RADIUS + b.r;
      const dCore = Math.hypot(b.x / 1.14, b.y / 0.94) || 1;
      if (dCore < minCore) {
        const push = (minCore - dCore) * 0.72;
        b.x += (b.x / dCore) * push;
        b.y += (b.y / dCore) * push;
      }
      // Keep clear of Culture Plaza fountain
      const dPf = Math.hypot(b.x - PLAZA_FOUNTAIN_POS.x, b.y - PLAZA_FOUNTAIN_POS.y) || 1;
      const minPf = 62 + b.r;
      if (dPf < minPf) {
        const push = (minPf - dPf) * 0.65;
        b.x += ((b.x - PLAZA_FOUNTAIN_POS.x) / dPf) * push;
        b.y += ((b.y - PLAZA_FOUNTAIN_POS.y) / dPf) * push;
      }
    }

    for (let i = 0; i < bodies.length; i++) {
      for (let j = i + 1; j < bodies.length; j++) {
        const a = bodies[i];
        const b = bodies[j];
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const dist = Math.hypot(dx, dy) || 0.01;
        const minDist = a.r + b.r + GAP;
        if (dist < minDist) {
          const overlap = (minDist - dist) * 0.54;
          const nx = dx / dist;
          const ny = dy / dist;
          a.x -= nx * overlap;
          a.y -= ny * overlap;
          b.x += nx * overlap;
          b.y += ny * overlap;
        }
      }
    }
  }

  for (const b of bodies) {
    if (b.kind === 'hall') {
      hallsRaw[b.idx].x = Math.round(b.x);
      hallsRaw[b.idx].y = Math.round(b.y);
    } else {
      plotsRaw[b.idx].x = Math.round(b.x);
      plotsRaw[b.idx].y = Math.round(b.y);
    }
  }

  // 4. Lane Arches, Curved Cobblestone Roads & Fairy Lights
  const arches: PlacedLaneArch[] = [];
  const roadPaths: string[] = [];
  const fairyArcs: FairyLightArc[] = [];

  lanes.forEach((lane, laneIdx) => {
    const zone = getLaneZone(laneIdx);
    const lanePlots = plotsRaw.filter((p) => p.laneId === lane.id);
    if (lanePlots.length === 0) return;

    const avgX = lanePlots.reduce((s, p) => s + p.x, 0) / lanePlots.length;
    const avgY = lanePlots.reduce((s, p) => s + p.y, 0) / lanePlots.length;
    const dist = Math.hypot(avgX, avgY) || 1;
    const archDist = Math.max(225, dist - 140);
    const archX = Math.round((avgX / dist) * archDist);
    const archY = Math.round((avgY / dist) * archDist);

    arches.push({
      laneId: lane.id,
      laneIndex: laneIdx,
      laneName: lane.name,
      themeTag: lane.themeTag,
      houseCount: lane.residents.length,
      maxHouses: Math.max(16, lane.maxHouses),
      badgeColor: zone.badgeColor,
      zoneColor: zone.color,
      x: archX,
      y: archY,
      centerX: Math.round(avgX),
      centerY: Math.round(avgY),
    });

    const perpX = -avgY / dist;
    const perpY = avgX / dist;
    const bend = (laneIdx % 2 === 0 ? 1 : -1) * 58;
    const ctrlX = avgX * 0.48 + perpX * bend;
    const ctrlY = avgY * 0.48 + perpY * bend;
    roadPaths.push(
      `M 0 0 Q ${ctrlX.toFixed(1)} ${ctrlY.toFixed(1)} ${avgX.toFixed(1)} ${avgY.toFixed(1)}`
    );

    // Fairy lights between nearby houses in Maggi, Indie & Chai lanes
    const occupied = lanePlots.filter((p) => p.resident);
    const nameL = lane.name.toLowerCase();
    if (nameL.includes('maggi') || nameL.includes('indie') || nameL.includes('chai')) {
      for (let k = 0; k < Math.min(3, occupied.length - 1); k++) {
        const a = occupied[k];
        const b = occupied[k + 1];
        if (Math.hypot(a.x - b.x, a.y - b.y) < 250) {
          fairyArcs.push({
            id: `fairy-${lane.id}-${k}`,
            x1: a.x,
            y1: a.y - 44,
            cx: (a.x + b.x) / 2,
            cy: (a.y + b.y) / 2 - 20,
            x2: b.x,
            y2: b.y - 44,
          });
        }
      }
    }
  });

  // Curved promenade avenues into Culture Plaza
  roadPaths.push('M 135 0 Q 320 -12 580 12');
  roadPaths.push('M 340 -265 Q 470 10 345 280');
  roadPaths.push('M 505 -320 Q 645 10 510 330');

  // 5. Compute generous countryside worldBounds
  let minX = -650;
  let maxX = 650;
  let minY = -550;
  let maxY = 550;
  for (const b of bodies) {
    if (b.x - b.r < minX) minX = b.x - b.r;
    if (b.x + b.r > maxX) maxX = b.x + b.r;
    if (b.y - b.r < minY) minY = b.y - b.r;
    if (b.y + b.r > maxY) maxY = b.y + b.r;
  }
  const pad = 175;
  const bounds: WorldBounds = {
    minX: Math.floor(minX - pad),
    maxX: Math.ceil(maxX + pad),
    minY: Math.floor(minY - pad),
    maxY: Math.ceil(maxY + pad),
    width: Math.ceil(maxX - minX + pad * 2),
    height: Math.ceil(maxY - minY + pad * 2),
  };

  // 6. Winding Upper-North Diagonal Blue Stream + 2 Arched Wooden Footbridges
  const streamY = Math.round(minY * 0.44);
  const streamPath = `M ${(bounds.minX - 60).toFixed(0)} ${(streamY + 115).toFixed(0)} C ${(bounds.minX * 0.35).toFixed(0)} ${(streamY + 55).toFixed(0)}, 110 ${(streamY - 35).toFixed(0)}, ${(bounds.maxX + 60).toFixed(0)} ${(streamY - 125).toFixed(0)}`;
  const bridges = [
    { x: -235, y: streamY + 42, angle: -10 },
    { x: 225, y: streamY - 36, angle: -18 },
  ];

  // 7. Rich Countryside Seam-Filler Pass (trees, pines, bushes, wildflowers, lamps, scooters, bicycles, benches)
  const props: PlacedProp[] = [];
  const occupiedCircles: Array<{ x: number; y: number; r: number }> = [
    { x: 0, y: 0, r: 162 },
    { x: FOUNTAIN_POS.x, y: FOUNTAIN_POS.y, r: 50 },
    { x: TAPRI_POS.x, y: TAPRI_POS.y, r: 54 },
    { x: ADMIN_HQ_POS.x, y: ADMIN_HQ_POS.y, r: 58 },
    { x: TURF_POS.x, y: TURF_POS.y, r: 68 },
    { x: PLAZA_FOUNTAIN_POS.x, y: PLAZA_FOUNTAIN_POS.y, r: 52 },
    ...bodies.map((b) => ({ x: b.x, y: b.y, r: b.r + 22 })),
  ];

  const isFree = (x: number, y: number, r: number) => {
    for (const c of occupiedCircles) {
      if (Math.hypot(x - c.x, y - c.y) < c.r + r) return false;
    }
    return true;
  };

  // Village Square wooden benches & marigold planters
  const squareBenches: Array<[number, number, number]> = [
    [-86, 98, 0],
    [26, 112, 1],
    [-92, -74, 2],
    [98, -72, 1],
  ];
  squareBenches.forEach(([bx, by, v], i) => {
    props.push({ id: `sq-bench-${i}`, kind: 'bench', x: bx, y: by, scale: 1, variant: v });
  });

  // Glowing street lamps along paths and plazas
  const lampSpots: Array<[number, number]> = [
    [-145, -78], [148, -74], [154, 102], [-156, 86],
    [240, -24], [380, -140], [385, 160], [540, -12],
    [-255, -148], [-275, 128], [0, 235], [10, -245],
  ];
  lampSpots.forEach(([lx, ly], i) => {
    if (isFree(lx, ly, 14)) {
      props.push({ id: `lamp-${i}`, kind: 'lamp', x: lx, y: ly, scale: 1, variant: i % 2 });
      occupiedCircles.push({ x: lx, y: ly, r: 16 });
    }
  });

  // Rich forest & meadow details filling the spacious gaps & outer woods
  let vehiclesPlaced = 0;
  for (let attempt = 0; attempt < 340; attempt++) {
    const x = bounds.minX + 60 + rand() * (bounds.width - 120);
    const y = bounds.minY + 60 + rand() * (bounds.height - 120);

    const isOuterWoods =
      x < minX - 25 || x > maxX + 25 || y < minY - 25 || y > maxY + 25;

    let kind: MicroPropKind;
    if (!isOuterWoods && vehiclesPlaced < 10 && rand() < 0.16) {
      kind = vehiclesPlaced % 2 === 0 ? 'scooter' : 'bicycle';
      vehiclesPlaced++;
    } else if (isOuterWoods) {
      kind = rand() < 0.55 ? 'tree' : rand() < 0.85 ? 'pine' : 'bush';
    } else {
      const roll = rand();
      if (roll < 0.22) kind = 'tree';
      else if (roll < 0.34) kind = 'pine';
      else if (roll < 0.52) kind = 'bush';
      else if (roll < 0.68) kind = 'marigold';
      else if (roll < 0.84) kind = 'flowers';
      else kind = 'tuft';
    }

    const propR = kind === 'tree' || kind === 'pine' ? 26 : kind === 'bush' ? 16 : 13;
    if (!isFree(x, y, propR)) continue;

    props.push({
      id: `detail-${attempt}`,
      kind,
      x: Math.round(x),
      y: Math.round(y),
      scale: isOuterWoods ? 0.95 + rand() * 0.45 : 0.85 + rand() * 0.3,
      variant: Math.floor(rand() * 4),
      flip: rand() > 0.5,
    });
    occupiedCircles.push({ x, y, r: propR });
  }

  return {
    bounds,
    streamPath,
    bridges,
    roadPaths,
    plazaCenter: PLAZA_FOUNTAIN_POS,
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
  const found = layout.plots.find((p) => p.resident?.uid === uid);
  if (!found) return null;
  return { x: found.x, y: found.y, laneId: found.laneId, laneName: found.laneName };
}

export function findResidentPos(
  lanes: LaneDoc[],
  uid: string,
  halls: HallDef[] = []
): { x: number; y: number; laneId: string; laneName: string } | null {
  const layout = buildVillageLayout(lanes, halls);
  return findResidentInLayout(layout, uid);
}
