import { useEffect, useId, useMemo, useRef, useState } from 'preact/hooks';
import type { JSX } from 'preact';
import { GiantPostboxGroup } from '../svg/GiantPostbox';
import { GamesPavilionGroup } from '../svg/GamesPavilion';
import { ConfessionHallSvg } from '../svg/ConfessionHallSvg';
import { MuseumSvg } from '../svg/MuseumSvg';
import { BirdPondSvg } from '../svg/BirdPondSvg';
import { AcademicBlockSvg } from '../svg/AcademicBlockSvg';
import { FightingRinkSvg } from '../svg/FightingRinkSvg';
import { DosaIdlyPlateSvg } from '../svg/DosaIdlyPlateSvg';
import { TotalLeaderboardSvg } from '../svg/TotalLeaderboardSvg';
import {
  FruitHouseGroup,
  FruitHouseLabel,
  OpenPlotGroup,
  OpenPlotLabel,
} from '../svg/IsometricHouse';
import { HallGroup, HallLabel } from '../svg/IsometricHallSvg';
import { FruitShape } from '../svg/FruitAvatar';
import { getPalette } from '../data/fruits';
import {
  ACADEMIC_BLOCK_POS,
  ACADEMIC_LEADERBOARD_POS,
  ADMIN_POS,
  CONFESSION_HALL_POS,
  DOSA_IDLY_POS,
  FIGHTING_RINK_POS,
  FOUNTAIN_POS,
  GAMES_POS,
  MUSEUM_POS,
  PLAZA_FOUNTAIN_POS,
  POND_POS,
  POSTBOX_POS,
  TAPRI_POS,
  TURF_POS,
  buildVillageLayout,
  findResidentInLayout,
} from '../data/worldLayout';
import { sound } from '../audio/soundEngine';
import { hapticMedium, hapticTap } from '../utils/haptics';
import { renderStaticMapDataUrl } from '../utils/staticMapCache';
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
  onOpenGames?: () => void;
  onOpenConfessionHall?: () => void;
  onOpenMuseum?: () => void;
  onFeedBirds?: () => void;
  onOpenBirdLeaderboard?: () => void;
  onOpenAcademicBlock?: () => void;
  onOpenFightingRink?: () => void;
  onOpenDosaIdly?: () => void;
  onOpenTotalLeaderboard?: () => void;
}

const MAX_SCALE = 2.8;
const DRAG_THRESHOLD_PX = 12;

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
  cameraTarget,
  onOpenPostbox,
  onTapHouse,
  onTapHall,
  onOpenTurfWar,
  onOpenGames,
  onOpenConfessionHall,
  onOpenMuseum,
  onFeedBirds,
  onOpenBirdLeaderboard,
  onOpenAcademicBlock,
  onOpenFightingRink,
  onOpenDosaIdly,
  onOpenTotalLeaderboard,
}: IsometricVillageProps) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
  const containerRef = useRef<HTMLDivElement>(null);

  const layout = useMemo(() => buildVillageLayout(lanes, halls), [lanes, halls]);
  const staticMapUrl = useMemo(() => renderStaticMapDataUrl(layout), [layout]);
  const [viewport, setViewport] = useState({ w: 420, h: 660 });
  const [cam, setCam] = useState({ x: 210, y: 330, scale: 0.72 });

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
  const rafRef = useRef<number | null>(null);
  const pendingCam = useRef<{ x: number; y: number; scale: number } | null>(null);

  const scheduleCam = (next: { x: number; y: number; scale: number }) => {
    pendingCam.current = next;
    if (rafRef.current !== null) return;
    rafRef.current = window.requestAnimationFrame(() => {
      rafRef.current = null;
      if (pendingCam.current) {
        setCam(pendingCam.current);
        pendingCam.current = null;
      }
    });
  };

  useEffect(() => {
    return () => {
      if (rafRef.current !== null) window.cancelAnimationFrame(rafRef.current);
    };
  }, []);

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

  const focusWorld = (wx: number, wy: number, scale: number, _animate = true) => {
    const vw = containerRef.current?.clientWidth ?? viewport.w;
    const vh = containerRef.current?.clientHeight ?? viewport.h;
    const s = Math.min(MAX_SCALE, Math.max(minScale, scale));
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
    setCam(clampCamera(w / 2, h / 2, 0.78, w, h));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Respond to Overview Map / Visit House fast-travel targets
  useEffect(() => {
    if (!cameraTarget) return;
    focusWorld(cameraTarget.x, cameraTarget.y, cameraTarget.scale ?? 1.15, true);
    if (
      homePos &&
      Math.hypot(cameraTarget.x - homePos.x, cameraTarget.y - homePos.y) < 12
    ) {
      setHomePingNonce(Date.now());
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cameraTarget?.nonce]);

  // Mouse wheel zoom smoothly anchored to cursor (PC / trackpad)
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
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

    // Two-finger midpoint pinch-to-zoom (rAF-throttled for glitch-free rendering)
    if (pointers.current.size === 2 && pinchState.current) {
      const pts = Array.from(pointers.current.values());
      const rect = containerRef.current?.getBoundingClientRect();
      const midX = (pts[0].x + pts[1].x) / 2 - (rect?.left ?? 0);
      const midY = (pts[0].y + pts[1].y) / 2 - (rect?.top ?? 0);
      const dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
      const ps = pinchState.current;
      const nextScale = Math.min(MAX_SCALE, Math.max(minScale, ps.scale * (dist / ps.dist)));
      scheduleCam(clampCamera(midX - ps.worldMidX * nextScale, midY - ps.worldMidY * nextScale, nextScale));
      return;
    }

    // Single-finger pan (rAF-throttled for smooth 60fps Android panning)
    if (pointers.current.size === 1 && lastDrag.current) {
      if (dragStart.current) {
        const moved = Math.hypot(e.clientX - dragStart.current.x, e.clientY - dragStart.current.y);
        if (moved > DRAG_THRESHOLD_PX) wasDrag.current = true;
      }
      const dx = e.clientX - lastDrag.current.x;
      const dy = e.clientY - lastDrag.current.y;
      lastDrag.current = { x: e.clientX, y: e.clientY };
      const base = pendingCam.current ?? cam;
      scheduleCam(clampCamera(base.x + dx, base.y + dy, base.scale));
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

  // Static map cached to offscreen canvas, so we don't unmount/remount SVG nodes during zoom
  const inView = (_x: number, _y: number) => true;

  const myHousePos = useMemo(() => findResidentInLayout(layout, user.uid), [layout, user.uid]);
  const homePos = myHousePos;
  const [homePingNonce, setHomePingNonce] = useState(0);
  const [beaconVisible, setBeaconVisible] = useState(false);

  useEffect(() => {
    if (!homePingNonce) return;
    setBeaconVisible(true);
    const t = window.setTimeout(() => setBeaconVisible(false), 5000);
    return () => window.clearTimeout(t);
  }, [homePingNonce]);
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

    // 2. admin standing beside Postbox with huge gleaming golden crown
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

    // 4a. Huge Interactive Bird Pond at the top of the map
    if (inView(POND_POS.x, POND_POS.y)) {
      items.push({
        key: 'top-bird-pond',
        x: POND_POS.x,
        y: POND_POS.y,
        priority: 1,
        render: () => (
          <g transform={`translate(${POND_POS.x} ${POND_POS.y})`}>
            <BirdPondSvg
              onFeedBirds={guardTap(() => {
                sound.unlock();
                sound.pop();
                hapticTap();
                onFeedBirds?.();
              })}
              onOpenLeaderboard={guardTap(() => {
                sound.unlock();
                sound.tap();
                hapticTap();
                onOpenBirdLeaderboard?.();
              })}
            />
          </g>
        ),
      });
    }

    // 4b. Massive 6x Games Zone at the bottom of the map
    if (inView(GAMES_POS.x, GAMES_POS.y)) {
      items.push({
        key: 'sq-games',
        x: GAMES_POS.x,
        y: GAMES_POS.y,
        priority: 2,
        render: () => (
          <g transform={`translate(${GAMES_POS.x} ${GAMES_POS.y}) scale(2.55)`}>
            <GamesPavilionGroup
              onOpenGames={guardTap(() => {
                sound.unlock();
                sound.pop();
                hapticTap();
                onOpenGames?.();
              })}
            />
          </g>
        ),
      });
    }

    // 4c. Iconic Amrita Academic Block at the very bottom-most edge (largest building on the map)
    if (inView(ACADEMIC_BLOCK_POS.x, ACADEMIC_BLOCK_POS.y)) {
      items.push({
        key: 'academic-block',
        x: ACADEMIC_BLOCK_POS.x,
        y: ACADEMIC_BLOCK_POS.y,
        priority: 3,
        render: () => (
          <g transform={`translate(${ACADEMIC_BLOCK_POS.x} ${ACADEMIC_BLOCK_POS.y}) scale(2.85)`}>
            <AcademicBlockSvg
              onActivate={guardTap(() => {
                sound.unlock();
                sound.pop();
                hapticTap();
                onOpenAcademicBlock?.();
              })}
            />
          </g>
        ),
      });
    }

    // 4d. Big Fighting Rink at bottom-right
    if (inView(FIGHTING_RINK_POS.x, FIGHTING_RINK_POS.y)) {
      items.push({
        key: 'fighting-rink',
        x: FIGHTING_RINK_POS.x,
        y: FIGHTING_RINK_POS.y,
        priority: 3,
        render: () => (
          <g transform={`translate(${FIGHTING_RINK_POS.x} ${FIGHTING_RINK_POS.y}) scale(2.45)`}>
            <FightingRinkSvg
              onActivate={guardTap(() => {
                sound.unlock();
                sound.pop();
                hapticTap();
                onOpenFightingRink?.();
              })}
            />
          </g>
        ),
      });
    }

    // 4e. Huge Dosa & Idly Plate at bottom-left
    if (inView(DOSA_IDLY_POS.x, DOSA_IDLY_POS.y)) {
      items.push({
        key: 'dosa-idly-plate',
        x: DOSA_IDLY_POS.x,
        y: DOSA_IDLY_POS.y,
        priority: 3,
        render: () => (
          <g transform={`translate(${DOSA_IDLY_POS.x} ${DOSA_IDLY_POS.y}) scale(2.55)`}>
            <DosaIdlyPlateSvg
              onActivate={guardTap(() => {
                sound.unlock();
                sound.pop();
                hapticTap();
                onOpenDosaIdly?.();
              })}
            />
          </g>
        ),
      });
    }

    // 4f. Total Leaderboard Podium to the right of Amrita Academic Block
    if (inView(ACADEMIC_LEADERBOARD_POS.x, ACADEMIC_LEADERBOARD_POS.y)) {
      items.push({
        key: 'total-leaderboard',
        x: ACADEMIC_LEADERBOARD_POS.x,
        y: ACADEMIC_LEADERBOARD_POS.y,
        priority: 3,
        render: () => (
          <g transform={`translate(${ACADEMIC_LEADERBOARD_POS.x} ${ACADEMIC_LEADERBOARD_POS.y}) scale(1.65)`}>
            <TotalLeaderboardSvg
              onActivate={guardTap(() => {
                sound.unlock();
                sound.pop();
                hapticTap();
                onOpenTotalLeaderboard?.();
              })}
            />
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
          </g>
        ),
      });
    }

    // 7. Viewport-Culled Fruit Houses & Open Plots (bigger cottages, still smaller than Club Houses)
    for (const plot of layout.plots) {
      if (!inView(plot.x, plot.y)) continue;
      items.push({
        key: plot.key,
        x: plot.x,
        y: plot.y,
        priority: plot.resident ? 2 : 1,
        render: () => (
          <g transform={`translate(${plot.x} ${plot.y}) scale(1.18)`}>
            {plot.resident ? (
              <FruitHouseGroup
                resident={plot.resident}
                laneName={plot.laneName}
                isMe={plot.resident.uid === user.uid}
                isAdminResident={plot.resident.uid === adminProfile.uid || (plot.resident.uid === user.uid && isAdmin)}
                adminRealName={adminProfile.realName}
                hideLabel
                onActivate={guardTap(() => {
                  sound.unlock();
                  sound.tap();
                  hapticTap();
                  onTapHouse(plot.resident!, plot.laneName);
                })}
              />
            ) : (
              <OpenPlotGroup plotNumber={plot.plotNumber} hideLabel />
            )}
          </g>
        ),
      });
    }

    // 8. Viewport-Culled 2x Confession Hall & 2x Village Museum (Gallery)
    if (inView(CONFESSION_HALL_POS.x, CONFESSION_HALL_POS.y)) {
      items.push({
        key: 'confession-hall',
        x: CONFESSION_HALL_POS.x,
        y: CONFESSION_HALL_POS.y,
        priority: 3,
        render: () => (
          <g transform={`translate(${CONFESSION_HALL_POS.x} ${CONFESSION_HALL_POS.y}) scale(2.15)`}>
            <ConfessionHallSvg
              onActivate={guardTap(() => {
                sound.unlock();
                sound.pop();
                hapticTap();
                onOpenConfessionHall?.();
              })}
            />
          </g>
        ),
      });
    }

    if (inView(MUSEUM_POS.x, MUSEUM_POS.y)) {
      items.push({
        key: 'village-museum',
        x: MUSEUM_POS.x,
        y: MUSEUM_POS.y,
        priority: 3,
        render: () => (
          <g transform={`translate(${MUSEUM_POS.x} ${MUSEUM_POS.y}) scale(2.15)`}>
            <MuseumSvg
              onActivate={guardTap(() => {
                sound.unlock();
                sound.pop();
                hapticTap();
                onOpenMuseum?.();
              })}
            />
          </g>
        ),
      });
    }

    // 8b. Viewport-Culled Scattered Club Houses (slightly larger than residential homes, smaller than 2x landmarks)
    for (const h of layout.halls) {
      if (!inView(h.x, h.y)) continue;
      items.push({
        key: `hall-${h.hall.id}`,
        x: h.x,
        y: h.y,
        priority: 2,
        render: () => (
          <g transform={`translate(${h.x} ${h.y}) scale(1.36)`}>
            <HallGroup
              hall={h.hall}
              hideLabel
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

    // 9. Viewport-Culled Lane Entrance Arch Posts (banners render in top overlay so houses never cover them)
    for (const arch of layout.arches) {
      if (!inView(arch.x, arch.y)) continue;
      const w = Math.max(84, arch.laneName.length * 5.2 + 22);
      items.push({
        key: `arch-posts-${arch.laneId}`,
        x: arch.x,
        y: arch.y,
        priority: 1,
        render: () => (
          <g transform={`translate(${arch.x} ${arch.y})`} pointer-events="none">
            <rect x={-w / 2 + 8} y="-14" width="4" height="16" fill="#7D5234" stroke="#2d2424" stroke-width="1.2" />
            <rect x={w / 2 - 12} y="-14" width="4" height="16" fill="#7D5234" stroke="#2d2424" stroke-width="1.2" />
          </g>
        ),
      });
    }

    // Painter's Algorithm sort: worldY ascending -> priority -> worldX
    items.sort((a, b) => a.y - b.y || a.priority - b.priority || a.x - b.x);
    return items;
  }, [layout, lettersCount, user.uid, adminProfile, uid]);

  const zoomBy = (factor: number) => {
    sound.tap();
    hapticTap();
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

          <g transform={`translate(${cam.x.toFixed(2)} ${cam.y.toFixed(2)}) scale(${cam.scale.toFixed(4)})`}>
            {/* 1. Continuous Full-Bleed Countryside Meadow + Pre-rendered Static World Bitmap */}
            <rect
              x={layout.bounds.minX - 600}
              y={layout.bounds.minY - 600}
              width={layout.bounds.width + 1200}
              height={layout.bounds.height + 1200}
              fill={`url(#${meadowGradId})`}
            />
            {staticMapUrl && (
              <image
                href={staticMapUrl}
                x={layout.bounds.minX}
                y={layout.bounds.minY}
                width={layout.bounds.width}
                height={layout.bounds.height}
                pointer-events="none"
              />
            )}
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

            {/* 8. Unified Top-Layer Captions, Nameplates, Badges & Lane Banners (NEVER covered by houses) */}
            <g>
              {/* Home Locator Pulsing Beacon */}
              {homePos && homePingNonce > 0 && (
                <g key={homePingNonce} transform={`translate(${homePos.x} ${homePos.y - 16})`} pointer-events="none">
                  <circle r="48" fill="none" stroke="#FFD23F" stroke-width="4" class="anim-beacon" />
                  <circle r="66" fill="none" stroke="#42E66B" stroke-width="2.5" opacity="0.8" class="anim-beacon" />
                </g>
              )}

              {/* Empty Plot & Fruit House Nameplates */}
              {layout.plots.map((plot) => {
                if (!inView(plot.x, plot.y)) return null;
                return (
                  <g key={`lbl-${plot.key}`} transform={`translate(${plot.x} ${plot.y})`}>
                    {plot.resident ? (
                      <FruitHouseLabel
                        resident={plot.resident}
                        isMe={plot.resident.uid === user.uid}
                        isAdminResident={plot.resident.uid === adminProfile.uid || (plot.resident.uid === user.uid && isAdmin)}
                        adminRealName={adminProfile.realName}
                        onActivate={guardTap(() => {
                          sound.unlock();
                          sound.tap();
                          hapticTap();
                          onTapHouse(plot.resident!, plot.laneName);
                        })}
                      />
                    ) : (
                      <OpenPlotLabel plotNumber={plot.plotNumber} />
                    )}
                  </g>
                );
              })}

              {/* Community Hall Signboards */}
              {layout.halls.map((h) => {
                if (!inView(h.x, h.y)) return null;
                return (
                  <g key={`lbl-hall-${h.hall.id}`} transform={`translate(${h.x} ${h.y + 8})`}>
                    <HallLabel
                      hall={h.hall}
                      onActivate={guardTap(() => {
                        sound.unlock();
                        sound.pop();
                        hapticTap();
                        onTapHall(h.hall);
                      })}
                    />
                  </g>
                );
              })}

              {/* Lane Entrance Arch Banners */}
              {layout.arches.map((arch) => {
                if (!inView(arch.x, arch.y)) return null;
                const w = Math.max(84, arch.laneName.length * 5.2 + 22);
                return (
                  <g key={`lbl-arch-${arch.laneId}`} transform={`translate(${arch.x} ${arch.y})`} pointer-events="none">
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
                );
              })}

              {/* admin Standing Avatar Captions */}
              {inView(ADMIN_POS.x, ADMIN_POS.y) && (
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
                  <g transform="translate(0 15)">
                    <rect x="-34" y="-8" width="68" height="14" rx="7" fill="#3A1F0D" stroke="#FFD23F" stroke-width="1.3" />
                    <text x="0" y="2" text-anchor="middle" font-size="7" font-weight="900" fill="#FFD76A">
                      👑 admin
                    </text>
                  </g>
                  <text x="0" y="-73" text-anchor="middle" font-size="7.5" font-weight="900" fill="#2d2424" stroke="#FFF9F0" stroke-width="2.5" paint-order="stroke">
                    {adminProfile.realName}
                  </text>
                </g>
              )}

              {/* Pulsing Home Beacon Arrow for 5s when "My Home" is tapped */}
              {beaconVisible && homePos && (
                <g transform={`translate(${homePos.x} ${homePos.y - 78})`} class="pointer-events-none">
                  <g class="animate-bounce">
                    <path
                      d="M0 16 L-12 0 H-5 V-18 H5 V0 H12 Z"
                      fill="#FFD23F"
                      stroke="#2d2424"
                      stroke-width="2.2"
                      stroke-linejoin="round"
                    />
                    <rect x="-26" y="-34" width="52" height="14" rx="7" fill="#3A1F0D" stroke="#FFD23F" stroke-width="1.4" />
                    <text x="0" y="-24.5" text-anchor="middle" font-size="6.8" font-weight="900" fill="#FFD76A">
                      MY HOME
                    </text>
                  </g>
                </g>
              )}

              {/* Turf War Caption */}
              {inView(TURF_POS.x, TURF_POS.y) && (
                <g
                  transform={`translate(${TURF_POS.x} ${TURF_POS.y})`}
                  onClick={guardTap(() => {
                    sound.pop();
                    onOpenTurfWar();
                  })}
                  style={{ cursor: 'pointer' }}
                >
                  <rect x="-28" y="14" width="56" height="14" rx="7" fill="#FFF0E0" stroke="#2d2424" stroke-width="1.3" />
                  <text x="0" y="23.5" text-anchor="middle" font-size="6.6" font-weight="900" fill="#A84A14">
                    🏆 TURF WAR
                  </text>
                </g>
              )}
            </g>
          </g>
        </svg>
      </div>

      {/* Floating Frosted Zoom & Fast-Travel HUD Controls (Bottom-Right) */}
      <div class="pointer-events-auto absolute bottom-4 right-3 z-20 flex flex-col gap-1.5">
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
        {homePos && (
          <button
            type="button"
            onClick={() => {
              sound.unlock();
              sound.pop();
              hapticMedium();
              focusWorld(homePos.x, homePos.y, 1.38, true);
              setHomePingNonce(Date.now());
            }}
            class="flex h-10 w-10 flex-col items-center justify-center rounded-xl border-2 border-[#C99B3B] bg-[#FFE8A3] text-bark shadow-md active:scale-90"
            aria-label="Locate my house"
            title="Locate my house"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <path
                d="M3 10.5L12 3l9 7.5V20a1.5 1.5 0 0 1-1.5 1.5H14.5V15h-5v6.5H4.5A1.5 1.5 0 0 1 3 20v-9.5Z"
                fill="#C95932"
                stroke="#2d2424"
                stroke-width="1.8"
                stroke-linejoin="round"
              />
              <rect x="9.5" y="15" width="5" height="6.5" rx="0.8" fill="#FFE484" stroke="#2d2424" stroke-width="1.4" />
            </svg>
          </button>
        )}
        {isAdmin && (
          <span class="rounded-lg bg-[#3A1F0D]/90 px-1.5 py-0.5 text-center text-[8px] font-bold text-[#FFD76A]">
            {drawList.length} drawn
          </span>
        )}
      </div>
    </div>
  );
}
