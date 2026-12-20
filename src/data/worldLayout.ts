import type { HallDef, LaneDoc } from '../types';

export const WORLD_W = 2800;
export const WORLD_H = 2200;

export const VILLAGE_SQUARE = { x: 1260, y: 920 };
export const POSTBOX_POS = { x: 1185, y: 810 };
export const ADMIN_POS = { x: 1355, y: 890 };
export const CULTURE_PLAZA_ORIGIN = { x: 1840, y: 540 };

export interface LaneZoneConfig {
  x: number;
  y: number;
  cols: number;
  color: string;
  badgeColor: string;
}

// 7 distinct residential lane zones surrounding Village Square
export const LANE_ZONES: LaneZoneConfig[] = [
  { x: 140, y: 160, cols: 4, color: '#F5B971', badgeColor: '#9C5B14' }, // Lane 0 (NW): 2 AM Maggi Lane
  { x: 960, y: 120, cols: 4, color: '#8ED09E', badgeColor: '#2B6E3B' }, // Lane 1 (N): Chai & Biscuit Lane
  { x: 140, y: 840, cols: 4, color: '#F28F8F', badgeColor: '#9A2E2E' }, // Lane 2 (W): Biryani Purists Enclave
  { x: 140, y: 1500, cols: 4, color: '#9EB8F5', badgeColor: '#2B4E9A' }, // Lane 3 (SW): 8 AM Bunkers Alley
  { x: 960, y: 1440, cols: 4, color: '#C5A3F2', badgeColor: '#5B3391' }, // Lane 4 (S): Midnight Coders Row
  { x: 1780, y: 1500, cols: 4, color: '#F5CE7A', badgeColor: '#8F6412' }, // Lane 5 (SE): Hostel Terrace Street
  { x: 1780, y: 110, cols: 4, color: '#7AD9D1', badgeColor: '#1E6E67' }, // Lane 6 (NE): Indie Music Corner
];

export function getLaneZone(index: number): LaneZoneConfig {
  return LANE_ZONES[index % LANE_ZONES.length];
}

export function getPlotPos(laneIndex: number, plotIndex: number): { x: number; y: number } {
  const zone = getLaneZone(laneIndex);
  const col = plotIndex % zone.cols;
  const row = Math.floor(plotIndex / zone.cols);
  return {
    x: zone.x + col * 148 + (row % 2) * 18,
    y: zone.y + 84 + row * 124,
  };
}

export function getLaneArchPos(laneIndex: number): { x: number; y: number } {
  const zone = getLaneZone(laneIndex);
  return { x: zone.x + 160, y: zone.y };
}

export function getHallPos(hallIndex: number): { x: number; y: number } {
  const col = hallIndex % 5;
  const row = Math.floor(hallIndex / 5);
  return {
    x: CULTURE_PLAZA_ORIGIN.x + col * 172,
    y: CULTURE_PLAZA_ORIGIN.y + row * 150,
  };
}

export function findResidentPos(
  lanes: LaneDoc[],
  uid: string
): { x: number; y: number; laneId: string; laneName: string } | null {
  for (let i = 0; i < lanes.length; i++) {
    const res = lanes[i].residents.find((r) => r.uid === uid);
    if (res) {
      const pos = getPlotPos(i, res.houseIndex);
      return { x: pos.x + 60, y: pos.y + 55, laneId: lanes[i].id, laneName: lanes[i].name };
    }
  }
  return null;
}

export function findHallPosById(halls: HallDef[], hallId: string): { x: number; y: number } | null {
  const idx = halls.findIndex((h) => h.id === hallId);
  if (idx < 0) return null;
  const pos = getHallPos(idx);
  return { x: pos.x + 70, y: pos.y + 60 };
}
