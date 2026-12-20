import { useEffect, useId, useMemo, useRef, useState } from 'preact/hooks';
import type { JSX } from 'preact';
import { GiantPostboxGroup } from '../svg/GiantPostbox';
import { FruitHouseGroup, OpenPlotGroup } from '../svg/IsometricHouse';
import { HallGroup } from '../svg/IsometricHallSvg';
import { FruitShape } from '../svg/FruitAvatar';
import { getPalette } from '../data/fruits';
import {
  ADMIN_HQ_POS,
  ADMIN_POS,
  FOUNTAIN_POS,
  PLAZA_FOUNTAIN_POS,
  POSTBOX_POS,
  TAPRI_POS,
  TURF_POS,
  buildVillageLayout,
  findResidentInLayout,
  type PlacedProp,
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

const MAX_SCALE = 2.8;
const CULL_MARGIN = 140;
const DRAG_THRESHOLD_PX = 8;
const SCOOTER_COLORS = ['#53B8C4', '#F26A4B', '#FFD23F', '#B695F5'];

function MicroPropSvg({ prop, lampHaloId }: { prop: PlacedProp; lampHaloId: string }) {
  const s = '#2d2424';
  const sx = prop.flip ? -prop.scale : prop.scale;

  switch (prop.kind) {
    case 'tree': {
      const dark = prop.variant === 0 ? '#467832' : prop.variant === 1 ? '#3F6E2E' : '#4E8238';
      const mid = prop.variant === 0 ? '#5E9644' : prop.variant === 1 ? '#558A3D' : '#68A14D';
      const light = '#89C268';
      return (
        <g transform={`scale(${sx} ${prop.scale})`}>
          <ellipse cx="0" cy="3" rx="22" ry="8" fill={s} opacity="0.2" />
          <rect x="-4" y="-18" width="8" height="20" rx="2.5" fill="#7D5234" stroke={s} stroke-width="1.6" />
          <circle cx="-10" cy="-26" r="14" fill={dark} stroke={s} stroke-width="1.7" />
          <circle cx="10" cy="-25" r="13" fill={dark} stroke={s} stroke-width="1.7" />
          <circle cx="0" cy="-35" r="17" fill={mid} stroke={s} stroke-width="1.7" />
          <circle cx="-5" cy="-40" r="8" fill={light} opacity="0.72" />
        </g>
      );
    }

    case 'bush':
      return (
        <g transform={`scale(${sx} ${prop.scale})`}>
          <ellipse cx="0" cy="2" rx="15" ry="5.5" fill={s} opacity="0.18" />
          <circle cx="-7" cy="-5" r="8" fill="#4E8538" stroke={s} stroke-width="1.5" />
          <circle cx="7" cy="-5" r="7.5" fill="#4E8538" stroke={s} stroke-width="1.5" />
          <circle cx="0" cy="-9" r="9.5" fill="#6AA84F" stroke={s} stroke-width="1.5" />
          {prop.variant % 2 === 0 && (
            <>
              <circle cx="-5" cy="-10" r="2" fill="#FF9EB8" />
              <circle cx="5" cy="-7" r="1.8" fill="#FFE169" />
            </>
          )}
        </g>
      );

    case 'lamp':
      return (
        <g>
          <ellipse cx="0" cy="2" rx="8" ry="3" fill={s} opacity="0.2" />
          <circle cx="0" cy="-30" r="20" fill={`url(#${lampHaloId})`} class="anim-fairy" />
          <line x1="0" y1="0" x2="0" y2="-28" stroke={s} stroke-width="2.6" stroke-linecap="round" />
          <circle cx="0" cy="-30" r="4.8" fill="#FFE680" stroke={s} stroke-width="1.5" />
        </g>
      );

    case 'scooter': {
      const col = SCOOTER_COLORS[prop.variant % SCOOTER_COLORS.length];
      return (
        <g transform={`scale(${sx} ${prop.scale})`}>
          <ellipse cx="0" cy="2" rx="12" ry="4" fill={s} opacity="0.2" />
          <circle cx="-7" cy="0" r="3.5" fill={s} />
          <circle cx="7" cy="0" r="3.5" fill={s} />
          <path d="M-9 -2 H5 L8 -10 H4" fill="none" stroke={col} stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round" />
          <rect x="-7" y="-7" width="8" height="3.5" rx="1.5" fill="#5A3A24" stroke={s} stroke-width="1" />
        </g>
      );
    }

    case 'bicycle': {
      const col = SCOOTER_COLORS[(prop.variant + 1) % SCOOTER_COLORS.length];
      return (
        <g transform={`scale(${sx} ${prop.scale})`}>
          <ellipse cx="0" cy="2" rx="11" ry="3.5" fill={s} opacity="0.18" />
          <circle cx="-7" cy="0" r="4" fill="none" stroke={s} stroke-width="1.5" />
          <circle cx="7" cy="0" r="4" fill="none" stroke={s} stroke-width="1.5" />
          <path d="M-7 0 L0 -6 L7 0 M0 -6 L-2 -10 M5 -8 L8 -8" fill="none" stroke={col} stroke-width="1.8" stroke-linecap="round" />
        </g>
      );
    }

    case 'marigold':
      return (
        <g>
          <ellipse cx="0" cy="2" rx="7" ry="2.5" fill={s} opacity="0.18" />
          <rect x="-5" y="-5" width="10" height="7" rx="2" fill="#C9643B" stroke={s} stroke-width="1.3" />
          <circle cx="-3" cy="-7" r="3" fill="#FFAE2B" stroke={s} stroke-width="1" />
          <circle cx="3" cy="-7" r="3" fill="#FF8C24" stroke={s} stroke-width="1" />
          <circle cx="0" cy="-10" r="2.8" fill="#FFD23F" stroke={s} stroke-width="1" />
        </g>
      );

    case 'bench':
      return (
        <g transform={`rotate(${prop.variant === 0 ? 18 : prop.variant === 1 ? -14 : -24})`}>
          <ellipse cx="0" cy="4" rx="18" ry="6" fill={s} opacity="0.2" />
          <rect x="-16" y="-6" width="32" height="10" rx="2.5" fill="#A66D3E" stroke={s} stroke-width="1.5" />
          <line x1="-14" y1="-1" x2="14" y2="-1" stroke="#6E4424" stroke-width="1.3" />
        </g>
      );

    case 'pine':
      return (
        <g transform={`scale(${sx} ${prop.scale})`}>
          <ellipse cx="0" cy="3" rx="18" ry="6.5" fill={s} opacity="0.2" />
          <rect x="-3.5" y="-14" width="7" height="16" rx="2" fill="#6E4627" stroke={s} stroke-width="1.5" />
          <polygon points="-18,-12 0,-36 18,-12" fill="#3B6E34" stroke={s} stroke-width="1.6" stroke-linejoin="round" />
          <polygon points="-14,-24 0,-46 14,-24" fill="#4C8542" stroke={s} stroke-width="1.6" stroke-linejoin="round" />
          <polygon points="-9,-35 0,-54 9,-35" fill="#63A054" stroke={s} stroke-width="1.5" stroke-linejoin="round" />
        </g>
      );

    case 'flowers':
      return (
        <g>
          <ellipse cx="0" cy="1" rx="13" ry="5" fill="#77A84D" opacity="0.55" />
          <circle cx="-6" cy="-1" r="2.6" fill="#FFE169" stroke={s} stroke-width="0.8" />
          <circle cx="0" cy="-3" r="2.8" fill="#FF8FB1" stroke={s} stroke-width="0.8" />
          <circle cx="6" cy="0" r="2.5" fill="#FFFDF5" stroke={s} stroke-width="0.8" />
          <circle cx="-2" cy="2" r="2.2" fill="#7CEBFF" stroke={s} stroke-width="0.7" />
        </g>
      );

    case 'tuft':
    default:
      return (
        <g opacity="0.72">
          <path d="M-6 0 L-3 -6 L0 0 M1 0 L4 -7 L7 0" stroke="#538236" stroke-width="1.7" fill="none" stroke-linecap="round" />
          {prop.variant % 2 === 0 && <circle cx="-7" cy="0" r="1.8" fill="#FFE27A" />}
        </g>
      );
  }
}

interface DrawItem {
  key: string;
  y: number;
  x: number;
  priority: number; // 0=ground, 1=props, 2=buildings/trees/postbox, 3=avatars, 4=badges
  render: () => JSX.Element;
}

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
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
  const containerRef = useRef<HTMLDivElement>(null);

  const layout = useMemo(() => buildVillageLayout(lanes, halls), [lanes, halls]);
  const [viewport, setViewport] = useState({ w: 420, h: 660 });
  const [cam, setCam] = useState({ x: 210, y: 330, scale: 0.72 });
  const [smooth, setSmooth] = useState(false);

  // Active pointers for smooth midpoint pinch-to-zoom & drag-vs-tap discrimination
  const pointers = useRef<Map<number, { x: number; y: number }>>(new Map());
  const pinchState = useRef<{
    dist: number;
    scale: number;
    worldMidX: number;
    worldMidY: number;
  } | null>(null);
  const dragStart = useRef<{ x: number; y: number } | null>(null);
  const lastDrag = useRef<{ x: number; y: number } | null>(null);
  const wasDrag = useRef(false);

  // Dynamic minScale so zooming all the way out fits the entire organic village island cleanly
  const minScale = useMemo(() => {
    const sx = viewport.w / (layout.bounds.width * 1.06);
    const sy = viewport.h / (layout.bounds.height * 1.06);
    return Math.max(0.18, Math.min(0.85, Math.min(sx, sy)));
  }, [viewport, layout.bounds]);

  const clampCamera = (
    x: number,
    y: number,
    scale: number,
    vw = viewport.w,
    vh = viewport.h
  ) => {
    const s = Math.min(MAX_SCALE, Math.max(minScale, scale));
    const b = layout.bounds;
    const scaledW = b.width * s;
    const scaledH = b.height * s;

    let clampedX: number;
    if (scaledW <= vw) {
      clampedX = vw / 2 - ((b.minX + b.maxX) / 2) * s;
    } else {
      const maxX = -b.minX * s + 24;
      const minX = vw - b.maxX * s - 24;
      clampedX = Math.min(maxX, Math.max(minX, x));
    }

    let clampedY: number;
    if (scaledH <= vh) {
      clampedY = vh / 2 - ((b.minY + b.maxY) / 2) * s;
    } else {
      const maxY = -b.minY * s + 24;
      const minY = vh - b.maxY * s - 24;
      clampedY = Math.min(maxY, Math.max(minY, y));
    }

    return { x: clampedX, y: clampedY, scale: s };
  };

  const focusWorld = (wx: number, wy: number, scale: number, animate = true) => {
    const vw = containerRef.current?.clientWidth ?? viewport.w;
    const vh = containerRef.current?.clientHeight ?? viewport.h;
    const s = Math.min(MAX_SCALE, Math.max(minScale, scale));
    setSmooth(animate);
    setCam(clampCamera(vw / 2 - wx * s, vh / 2 - wy * s, s, vw, vh));
  };

  const fitEntireIsland = (animate = true) => {
    const cx = (layout.bounds.minX + layout.bounds.maxX) / 2;
    const cy = (layout.bounds.minY + layout.bounds.maxY) / 2;
    focusWorld(cx, cy, minScale, animate);
  };

  // Track viewport size on mount and window/orientation resize
  useEffect(() => {
    const updateSize = () => {
      const el = containerRef.current;
      if (!el) return;
      const w = el.clientWidth || 420;
      const h = el.clientHeight || 660;
      setViewport({ w, h });
      setCam((c) => clampCamera(c.x, c.y, c.scale, w, h));
    };
    updateSize();
    window.addEventListener('resize', updateSize);
    return () => window.removeEventListener('resize', updateSize);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [layout.bounds]);

  // Centre smoothly on Village Square (0, 0) on initial load
  useEffect(() => {
    const el = containerRef.current;
    const w = el?.clientWidth || 420;
    const h = el?.clientHeight || 660;
    setViewport({ w, h });
    setSmooth(false);
    setCam(clampCamera(w / 2, h / 2, 0.78, w, h));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Respond to Overview Map / Visit House fast-travel targets
  useEffect(() => {
    if (!cameraTarget) return;
    focusWorld(cameraTarget.x, cameraTarget.y, cameraTarget.scale ?? 1.15, true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cameraTarget?.nonce]);

  // Mouse wheel zoom smoothly anchored to cursor (PC / trackpad)
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      setSmooth(false);
      const rect = el.getBoundingClientRect();
      const sx = e.clientX - rect.left;
      const sy = e.clientY - rect.top;
      const delta = Math.max(-80, Math.min(80, e.deltaY));
      const factor = Math.exp(-delta * 0.0022);

      setCam((c) => {
        const nextScale = Math.min(MAX_SCALE, Math.max(minScale, c.scale * factor));
        const wx = (sx - c.x) / c.scale;
        const wy = (sy - c.y) / c.scale;
        return clampCamera(sx - wx * nextScale, sy - wy * nextScale, nextScale);
      });
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [minScale, viewport, layout.bounds]);

  const onPointerDown = (e: PointerEvent) => {
    setSmooth(false);
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });

    if (pointers.current.size === 1) {
      dragStart.current = { x: e.clientX, y: e.clientY };
      lastDrag.current = { x: e.clientX, y: e.clientY };
      wasDrag.current = false;
    } else if (pointers.current.size === 2) {
      wasDrag.current = true;
      lastDrag.current = null;
      const pts = Array.from(pointers.current.values());
      const rect = containerRef.current?.getBoundingClientRect();
      const midX = (pts[0].x + pts[1].x) / 2 - (rect?.left ?? 0);
      const midY = (pts[0].y + pts[1].y) / 2 - (rect?.top ?? 0);
      const dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
      pinchState.current = {
        dist: Math.max(16, dist),
        scale: cam.scale,
        worldMidX: (midX - cam.x) / cam.scale,
        worldMidY: (midY - cam.y) / cam.scale,
      };
    }
  };

  const onPointerMove = (e: PointerEvent) => {
    if (!pointers.current.has(e.pointerId)) return;
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });

    // Two-finger midpoint pinch-to-zoom
    if (pointers.current.size === 2 && pinchState.current) {
      const pts = Array.from(pointers.current.values());
      const rect = containerRef.current?.getBoundingClientRect();
      const midX = (pts[0].x + pts[1].x) / 2 - (rect?.left ?? 0);
      const midY = (pts[0].y + pts[1].y) / 2 - (rect?.top ?? 0);
      const dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
      const ps = pinchState.current;
      const nextScale = Math.min(MAX_SCALE, Math.max(minScale, ps.scale * (dist / ps.dist)));
      setCam(clampCamera(midX - ps.worldMidX * nextScale, midY - ps.worldMidY * nextScale, nextScale));
      return;
    }

    // Single-finger pan
    if (pointers.current.size === 1 && lastDrag.current) {
      if (dragStart.current) {
        const moved = Math.hypot(e.clientX - dragStart.current.x, e.clientY - dragStart.current.y);
        if (moved > DRAG_THRESHOLD_PX) wasDrag.current = true;
      }
      const dx = e.clientX - lastDrag.current.x;
      const dy = e.clientY - lastDrag.current.y;
      lastDrag.current = { x: e.clientX, y: e.clientY };
      setCam((c) => clampCamera(c.x + dx, c.y + dy, c.scale));
    }
  };

  const onPointerUp = (e: PointerEvent) => {
    pointers.current.delete(e.pointerId);
    if (pointers.current.size < 2) pinchState.current = null;
    if (pointers.current.size === 1) {
      const only = Array.from(pointers.current.values())[0];
      lastDrag.current = { x: only.x, y: only.y };
    } else {
      lastDrag.current = null;
      dragStart.current = null;
    }
  };

  const guardTap = (fn: () => void) => () => {
    if (wasDrag.current) return;
    fn();
  };

  // Accurate viewport culling rectangle in world coordinates
  const viewRect = useMemo(() => {
    const left = -cam.x / cam.scale - CULL_MARGIN;
    const top = -cam.y / cam.scale - CULL_MARGIN;
    const right = (viewport.w - cam.x) / cam.scale + CULL_MARGIN;
    const bottom = (viewport.h - cam.y) / cam.scale + CULL_MARGIN;
    return { left, top, right, bottom };
  }, [cam, viewport]);

  const inView = (x: number, y: number) =>
    x >= viewRect.left && x <= viewRect.right && y >= viewRect.top && y <= viewRect.bottom;

  const myHousePos = useMemo(() => findResidentInLayout(layout, user.uid), [layout, user.uid]);
  const adminPal = getPalette(adminProfile.paletteId);

  const lampHaloId = `lampHalo-${uid}`;
  const meadowGradId = `meadow-${uid}`;
  const streamGradId = `stream-${uid}`;

  // Single flat Painter's Algorithm draw list sorted by worldY ascending
  const drawList = useMemo(() => {
    const items: DrawItem[] = [];

    // 1. Giant Hot Pink Postbox strictly anchored at (0, 0)
    if (inView(POSTBOX_POS.x, POSTBOX_POS.y)) {
      items.push({
        key: 'postbox',
        x: POSTBOX_POS.x,
        y: POSTBOX_POS.y,
        priority: 2,
        render: () => (
          <g transform={`translate(${POSTBOX_POS.x} ${POSTBOX_POS.y})`}>
            <GiantPostboxGroup
              lettersCount={lettersCount}
              adminActive
              idPrefix={`world-pb-${uid}`}
              onActivate={guardTap(() => {
                sound.unlock();
                sound.paperPlane();
                hapticMedium();
                onOpenPostbox();
              })}
            />
          </g>
        ),
      });
    }

    // 2. DA ADMIN standing beside Postbox with huge gleaming golden crown
    if (inView(ADMIN_POS.x, ADMIN_POS.y)) {
      items.push({
        key: 'da-admin',
        x: ADMIN_POS.x,
        y: ADMIN_POS.y,
        priority: 3,
        render: () => (
          <g
            transform={`translate(${ADMIN_POS.x} ${ADMIN_POS.y})`}
            onClick={guardTap(() => {
              sound.unlock();
              sound.pop();
              hapticTap();
              onOpenPostbox();
            })}
            style={{ cursor: 'pointer' }}
          >
            <ellipse cx="0" cy="3" rx="18" ry="6" fill="#2d2424" opacity="0.24" />
            <g class="anim-bob">
              {/* Fruit avatar + huge crown */}
              <g transform="translate(-22 -42) scale(0.68)">
                <FruitShape fruitId={adminProfile.fruitId} p={adminPal} />
              </g>
              <path
                d="M-15 -42 L-18 -62 L-8 -52 L0 -68 L8 -52 L18 -62 L15 -42 Z"
                fill="#FFD23F"
                stroke="#2d2424"
                stroke-width="1.6"
                stroke-linejoin="round"
              />
              <circle cx="0" cy="-50" r="2.8" fill="#E83E8C" />
            </g>
            {/* Real name + glowing DA ADMIN badge */}
            <g transform="translate(0 15)">
              <rect x="-34" y="-8" width="68" height="14" rx="7" fill="#3A1F0D" stroke="#FFD23F" stroke-width="1.3" />
              <text x="0" y="2" text-anchor="middle" font-size="7" font-weight="900" fill="#FFD76A">
                👑 DA ADMIN
              </text>
            </g>
            <text x="0" y="-73" text-anchor="middle" font-size="7.5" font-weight="900" fill="#2d2424" stroke="#FFF9F0" stroke-width="2.5" paint-order="stroke">
              {adminProfile.realName}
            </text>
          </g>
        ),
      });
    }

    // 3. Village Square Fountain (offset front-right)
    if (inView(FOUNTAIN_POS.x, FOUNTAIN_POS.y)) {
      items.push({
        key: 'sq-fountain',
        x: FOUNTAIN_POS.x,
        y: FOUNTAIN_POS.y,
        priority: 1,
        render: () => (
          <g transform={`translate(${FOUNTAIN_POS.x} ${FOUNTAIN_POS.y})`}>
            <ellipse cx="0" cy="4" rx="36" ry="16" fill="#2d2424" opacity="0.18" />
            <ellipse cx="0" cy="0" rx="34" ry="15" fill="#D4C9B6" stroke="#2d2424" stroke-width="1.8" />
            <ellipse cx="0" cy="-1" rx="26" ry="11" fill="#6BC8E8" stroke="#2d2424" stroke-width="1.3" />
            <ellipse cx="0" cy="-1" rx="16" ry="6.5" fill="none" stroke="#DFF7FF" stroke-width="2" stroke-dasharray="8 7" class="anim-shimmer" />
            <path d="M-4 -2 L-3 -16 H3 L4 -2 Z" fill="#E6DAC4" stroke="#2d2424" stroke-width="1.3" />
            <path d="M0 -16 Q-8 -24 -12 -14 M0 -16 Q8 -24 12 -14" fill="none" stroke="#C7F1FF" stroke-width="2" stroke-linecap="round" />
          </g>
        ),
      });
    }

    // 3b. Culture Plaza Central Fountain
    if (inView(PLAZA_FOUNTAIN_POS.x, PLAZA_FOUNTAIN_POS.y)) {
      items.push({
        key: 'plaza-fountain',
        x: PLAZA_FOUNTAIN_POS.x,
        y: PLAZA_FOUNTAIN_POS.y,
        priority: 1,
        render: () => (
          <g transform={`translate(${PLAZA_FOUNTAIN_POS.x} ${PLAZA_FOUNTAIN_POS.y})`}>
            <ellipse cx="0" cy="4" rx="34" ry="15" fill="#2d2424" opacity="0.18" />
            <ellipse cx="0" cy="0" rx="32" ry="14" fill="#D4C9B6" stroke="#2d2424" stroke-width="1.8" />
            <ellipse cx="0" cy="-1" rx="24" ry="10" fill="#6BC8E8" stroke="#2d2424" stroke-width="1.3" />
            <ellipse cx="0" cy="-1" rx="14" ry="6" fill="none" stroke="#DFF7FF" stroke-width="2" stroke-dasharray="8 6" class="anim-shimmer" />
            <rect x="-3" y="-14" width="6" height="12" rx="2" fill="#E6DAC4" stroke="#2d2424" stroke-width="1.2" />
          </g>
        ),
      });
    }

    // 4. Tapri Chai Stall (offset left)
    if (inView(TAPRI_POS.x, TAPRI_POS.y)) {
      items.push({
        key: 'sq-tapri',
        x: TAPRI_POS.x,
        y: TAPRI_POS.y,
        priority: 2,
        render: () => (
          <g transform={`translate(${TAPRI_POS.x} ${TAPRI_POS.y})`}>
            <ellipse cx="0" cy="4" rx="36" ry="12" fill="#2d2424" opacity="0.2" />
            <rect x="-28" y="-34" width="56" height="34" rx="3" fill="#A87040" stroke="#2d2424" stroke-width="1.8" />
            <polygon points="-34,-32 0,-52 34,-32" fill="#E68238" stroke="#2d2424" stroke-width="1.8" stroke-linejoin="round" />
            <rect x="-24" y="-44" width="48" height="12" rx="3" fill="#FFF3D6" stroke="#2d2424" stroke-width="1.4" />
            <text x="0" y="-35.5" text-anchor="middle" font-size="6.8" font-weight="900" fill="#2d2424">
              TAPRI CHAI
            </text>
            <circle cx="-12" cy="-18" r="4" fill="#CBD5E1" stroke="#2d2424" stroke-width="1.2" />
            <rect x="4" y="-21" width="5" height="7" rx="1" fill="#E8B87D" stroke="#2d2424" stroke-width="1" />
            <rect x="12" y="-21" width="5" height="7" rx="1" fill="#E8B87D" stroke="#2d2424" stroke-width="1" />
          </g>
        ),
      });
    }

    // 5. DA ADMIN's HQ Manor (just north of Square)
    if (inView(ADMIN_HQ_POS.x, ADMIN_HQ_POS.y)) {
      items.push({
        key: 'admin-hq',
        x: ADMIN_HQ_POS.x,
        y: ADMIN_HQ_POS.y,
        priority: 2,
        render: () => (
          <g
            transform={`translate(${ADMIN_HQ_POS.x} ${ADMIN_HQ_POS.y})`}
            onClick={guardTap(() => {
              sound.pop();
              onOpenPostbox();
            })}
            style={{ cursor: 'pointer' }}
          >
            <ellipse cx="0" cy="4" rx="40" ry="13" fill="#2d2424" opacity="0.2" />
            <rect x="-32" y="-38" width="64" height="38" rx="3" fill="#FFF3DC" stroke="#2d2424" stroke-width="1.8" />
            <polygon points="-38,-36 0,-58 38,-36" fill="#C95932" stroke="#2d2424" stroke-width="1.8" />
            <rect x="-18" y="-50" width="36" height="11" rx="4" fill="#FFD23F" stroke="#2d2424" stroke-width="1.3" />
            <text x="0" y="-42" text-anchor="middle" font-size="6.2" font-weight="900" fill="#4B2E1E">
              ADMIN HQ
            </text>
            <rect x="-8" y="-20" width="16" height="20" rx="2" fill="#8C5832" stroke="#2d2424" stroke-width="1.4" />
          </g>
        ),
      });
    }

    // 6. Turf War Mini Pitch
    if (inView(TURF_POS.x, TURF_POS.y)) {
      items.push({
        key: 'turf-arena',
        x: TURF_POS.x,
        y: TURF_POS.y,
        priority: 0,
        render: () => (
          <g
            transform={`translate(${TURF_POS.x} ${TURF_POS.y})`}
            onClick={guardTap(() => {
              sound.pop();
              onOpenTurfWar();
            })}
            style={{ cursor: 'pointer' }}
          >
            <polygon points="-50,0 0,-22 50,0 0,22" fill="#5CA347" stroke="#2d2424" stroke-width="1.8" />
            <polygon points="-40,0 0,-17 40,0 0,17" fill="none" stroke="#FFFFFF" stroke-width="1.3" opacity="0.9" />
            <circle cx="0" cy="0" r="7" fill="none" stroke="#FFFFFF" stroke-width="1.3" opacity="0.9" />
            <rect x="-28" y="14" width="56" height="14" rx="7" fill="#FFF0E0" stroke="#2d2424" stroke-width="1.3" />
            <text x="0" y="23.5" text-anchor="middle" font-size="6.6" font-weight="900" fill="#A84A14">
              🏆 TURF WAR
            </text>
          </g>
        ),
      });
    }

    // 7. Viewport-Culled Fruit Houses & Open Plots
    for (const plot of layout.plots) {
      if (!inView(plot.x, plot.y)) continue;
      items.push({
        key: plot.key,
        x: plot.x,
        y: plot.y,
        priority: plot.resident ? 2 : 1,
        render: () => (
          <g transform={`translate(${plot.x} ${plot.y})`}>
            {plot.resident ? (
              <FruitHouseGroup
                resident={plot.resident}
                laneName={plot.laneName}
                isMe={plot.resident.uid === user.uid}
                isAdminResident={plot.resident.uid === adminProfile.uid}
                adminRealName={adminProfile.realName}
                onActivate={guardTap(() => {
                  sound.unlock();
                  sound.tap();
                  hapticTap();
                  onTapHouse(plot.resident!, plot.laneName);
                })}
              />
            ) : (
              <OpenPlotGroup plotNumber={plot.plotNumber} />
            )}
          </g>
        ),
      });
    }

    // 8. Viewport-Culled Community Halls
    for (const h of layout.halls) {
      if (!inView(h.x, h.y)) continue;
      items.push({
        key: `hall-${h.hall.id}`,
        x: h.x,
        y: h.y,
        priority: 2,
        render: () => (
          <g transform={`translate(${h.x} ${h.y})`}>
            <HallGroup
              hall={h.hall}
              onActivate={guardTap(() => {
                sound.unlock();
                sound.pop();
                hapticTap();
                onTapHall(h.hall);
              })}
            />
          </g>
        ),
      });
    }

    // 9. Viewport-Culled Lane Entrance Arches
    for (const arch of layout.arches) {
      if (!inView(arch.x, arch.y)) continue;
      const w = Math.max(84, arch.laneName.length * 5.2 + 22);
      items.push({
        key: `arch-${arch.laneId}`,
        x: arch.x,
        y: arch.y,
        priority: 4,
        render: () => (
          <g transform={`translate(${arch.x} ${arch.y})`} pointer-events="none">
            <rect x={-w / 2 + 8} y="-14" width="4" height="16" fill="#7D5234" stroke="#2d2424" stroke-width="1.2" />
            <rect x={w / 2 - 12} y="-14" width="4" height="16" fill="#7D5234" stroke="#2d2424" stroke-width="1.2" />
            <rect
              x={-w / 2}
              y="-28"
              width={w}
              height="18"
              rx="6"
              fill={arch.badgeColor}
              stroke="#2d2424"
              stroke-width="1.6"
            />
            <text x="0" y="-16.5" text-anchor="middle" font-size="7.4" font-weight="900" fill="#FFF8E2">
              {arch.laneName}
            </text>
          </g>
        ),
      });
    }

    // 10. Viewport-Culled Seam-Filler Props (trees, pines, bushes, lamps, scooters, bicycles, marigolds, flowers, tufts)
    for (const prop of layout.props) {
      if (!inView(prop.x, prop.y)) continue;
      items.push({
        key: prop.id,
        x: prop.x,
        y: prop.y,
        priority: prop.kind === 'tuft' || prop.kind === 'flowers' ? 0 : prop.kind === 'tree' || prop.kind === 'pine' ? 2 : 1,
        render: () => (
          <g transform={`translate(${prop.x} ${prop.y})`} pointer-events="none">
            <MicroPropSvg prop={prop} lampHaloId={lampHaloId} />
          </g>
        ),
      });
    }

    // Painter's Algorithm sort: worldY ascending -> priority -> worldX
    items.sort((a, b) => a.y - b.y || a.priority - b.priority || a.x - b.x);
    return items;
  }, [layout, viewRect, lettersCount, user.uid, adminProfile, uid, lampHaloId]);

  const zoomBy = (factor: number) => {
    sound.tap();
    hapticTap();
    setSmooth(true);
    setCam((c) => {
      const nextScale = Math.min(MAX_SCALE, Math.max(minScale, c.scale * factor));
      const wx = (viewport.w / 2 - c.x) / c.scale;
      const wy = (viewport.h / 2 - c.y) / c.scale;
      return clampCamera(viewport.w / 2 - wx * nextScale, viewport.h / 2 - wy * nextScale, nextScale);
    });
  };

  return (
    <div class="relative flex-1 overflow-hidden bg-[#8DB567]">
      <div
        ref={containerRef}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        class="h-full w-full cursor-grab active:cursor-grabbing"
        style={{ touchAction: 'none', userSelect: 'none' }}
      >
        <svg
          width="100%"
          height="100%"
          class="block h-full w-full"
          aria-label="Amrita's Secret Village Isometric Map"
        >
          <defs>
            <radialGradient id={meadowGradId} cx="48%" cy="46%" r="65%">
              <stop offset="0%" stop-color="#A8CF80" />
              <stop offset="65%" stop-color="#8DB567" />
              <stop offset="100%" stop-color="#769E52" />
            </radialGradient>
            <linearGradient id={streamGradId} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stop-color="#7AD0EE" />
              <stop offset="100%" stop-color="#489DC4" />
            </linearGradient>
            <radialGradient id={lampHaloId} cx="50%" cy="50%" r="50%">
              <stop offset="0%" stop-color="#FFE680" stop-opacity="0.7" />
              <stop offset="100%" stop-color="#FFE680" stop-opacity="0" />
            </radialGradient>
          </defs>

          <g
            style={{
              transform: `translate3d(${cam.x}px, ${cam.y}px, 0) scale(${cam.scale})`,
              transformOrigin: '0 0',
              transition: smooth ? 'transform 300ms cubic-bezier(0.22, 1, 0.36, 1)' : 'none',
              willChange: 'transform',
            }}
          >
            {/* 1. Continuous Full-Bleed Countryside Meadow (no floating island!) */}
            <rect
              x={layout.bounds.minX - 600}
              y={layout.bounds.minY - 600}
              width={layout.bounds.width + 1200}
              height={layout.bounds.height + 1200}
              fill={`url(#${meadowGradId})`}
            />

            {/* Soft rolling meadow contour patches for depth */}
            <ellipse cx="-320" cy="-240" rx="280" ry="180" fill="#9BC472" opacity="0.45" />
            <ellipse cx="420" cy="20" rx="340" ry="300" fill="#DFD3BC" stroke="#B8A382" stroke-width="4" opacity="0.75" />
            <ellipse cx="-260" cy="260" rx="300" ry="200" fill="#98C06E" opacity="0.42" />

            {/* 2. Winding Upper-North Diagonal Blue Stream + Shimmering Ripples */}
            <path d={layout.streamPath} fill="none" stroke="#2d2424" stroke-width="44" stroke-linecap="round" />
            <path d={layout.streamPath} fill="none" stroke={`url(#${streamGradId})`} stroke-width="38" stroke-linecap="round" />
            <path d={layout.streamPath} fill="none" stroke="#D1F4FF" stroke-width="3.5" stroke-dasharray="22 28" stroke-linecap="round" class="anim-shimmer" />

            {/* 3. Curved Quadratic Bezier Cobblestone & Dirt Paths */}
            {layout.roadPaths.map((d, i) => (
              <g key={`road-${i}`}>
                <path d={d} fill="none" stroke="#B39B78" stroke-width="44" stroke-linecap="round" />
                <path d={d} fill="none" stroke="#EAE0CA" stroke-width="34" stroke-linecap="round" />
                <path d={d} fill="none" stroke="#D7C4A3" stroke-width="22" stroke-dasharray="10 14" stroke-linecap="round" />
              </g>
            ))}

            {/* 4. Two Arched Wooden Footbridges crossing the northern stream */}
            {layout.bridges.map((br, i) => (
              <g key={`bridge-${i}`} transform={`translate(${br.x} ${br.y}) rotate(${br.angle})`}>
                <ellipse cx="0" cy="8" rx="36" ry="16" fill="#2d2424" opacity="0.22" />
                <rect x="-32" y="-18" width="64" height="36" rx="7" fill="#B57D4C" stroke="#2d2424" stroke-width="2" />
                {[-20, -7, 7, 20].map((px) => (
                  <line key={px} x1={px} y1="-17" x2={px} y2="17" stroke="#7A4F2B" stroke-width="1.8" />
                ))}
                <rect x="-34" y="-21" width="68" height="5" rx="2" fill="#D49A66" stroke="#2d2424" stroke-width="1.5" />
                <rect x="-34" y="16" width="68" height="5" rx="2" fill="#D49A66" stroke="#2d2424" stroke-width="1.5" />
              </g>
            ))}

            {/* 5. Circular Stone-Tiled VILLAGE SQUARE strictly centred at (0, 0) */}
            <ellipse cx="0" cy="5" rx="184" ry="126" fill="#2d2424" opacity="0.14" />
            <ellipse cx="0" cy="0" rx="178" ry="120" fill="#E6DAC2" stroke="#8F7A5B" stroke-width="3.5" />
            <ellipse cx="0" cy="0" rx="140" ry="94" fill="#F0E5CF" stroke="#C5B293" stroke-width="2.2" stroke-dasharray="14 8" />
            {/* Radial stone tile lines */}
            {[0, 45, 90, 135].map((a) => {
              const r = (a * Math.PI) / 180;
              return (
                <line
                  key={a}
                  x1={Math.cos(r) * -138}
                  y1={Math.sin(r) * -92}
                  x2={Math.cos(r) * 138}
                  y2={Math.sin(r) * 92}
                  stroke="#D6C4A4"
                  stroke-width="1.4"
                  opacity="0.65"
                />
              );
            })}

            {/* 6. Painter's Algorithm Depth-Sorted Entities (houses, halls, postbox, trees, props, avatars) */}
            {drawList.map((item) => (
              <g key={item.key}>{item.render()}</g>
            ))}

            {/* 7. Twinkling Warm Fairy Lights draped across lanes */}
            {layout.fairyArcs.map((arc) => (
              <g key={arc.id} pointer-events="none">
                <path
                  d={`M ${arc.x1} ${arc.y1} Q ${arc.cx} ${arc.cy} ${arc.x2} ${arc.y2}`}
                  fill="none"
                  stroke="#2d2424"
                  stroke-width="1"
                  opacity="0.7"
                />
                {[0.2, 0.4, 0.6, 0.8].map((t, i) => {
                  const omt = 1 - t;
                  const fx = omt * omt * arc.x1 + 2 * omt * t * arc.cx + t * t * arc.x2;
                  const fy = omt * omt * arc.y1 + 2 * omt * t * arc.cy + t * t * arc.y2;
                  return (
                    <circle
                      key={i}
                      cx={fx}
                      cy={fy}
                      r="2.4"
                      fill={i % 2 === 0 ? '#FFE169' : '#FFB347'}
                      class="anim-fairy"
                      style={{ animationDelay: `${i * 0.35}s` }}
                    />
                  );
                })}
              </g>
            ))}
          </g>
        </svg>
      </div>

      {/* Floating Frosted Zoom & Fast-Travel HUD Controls (Bottom-Right) */}
      <div
        class={`pointer-events-auto absolute right-3 z-20 flex flex-col gap-1.5 ${
          pollVoted ? 'bottom-3' : 'bottom-20'
        }`}
      >
        <button
          type="button"
          onClick={() => zoomBy(1.3)}
          class="flex h-9 w-9 items-center justify-center rounded-xl border border-white/60 bg-white/85 text-[18px] font-black text-bark shadow-md backdrop-blur-sm active:scale-90"
          aria-label="Zoom in"
        >
          +
        </button>
        <button
          type="button"
          onClick={() => zoomBy(1 / 1.3)}
          class="flex h-9 w-9 items-center justify-center rounded-xl border border-white/60 bg-white/85 text-[18px] font-black text-bark shadow-md backdrop-blur-sm active:scale-90"
          aria-label="Zoom out"
        >
          −
        </button>
        <button
          type="button"
          onClick={() => {
            sound.tap();
            hapticTap();
            fitEntireIsland(true);
          }}
          class="rounded-xl border border-white/60 bg-white/85 px-2 py-1.5 text-[9.5px] font-black text-bark shadow-md backdrop-blur-sm active:scale-90"
        >
          Fit All
        </button>
        {myHousePos && (
          <button
            type="button"
            onClick={() => {
              sound.tap();
              hapticTap();
              focusWorld(myHousePos.x, myHousePos.y, 1.35, true);
            }}
            class="rounded-xl border border-[#C99B3B] bg-[#FFF4DC]/95 px-2 py-1.5 text-[9.5px] font-black text-bark shadow-md backdrop-blur-sm active:scale-90"
          >
            🏡 Me
          </button>
        )}
        {isAdmin && (
          <span class="rounded-lg bg-[#3A1F0D]/90 px-1.5 py-0.5 text-center text-[8px] font-bold text-[#FFD76A]">
            {drawList.length} drawn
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
