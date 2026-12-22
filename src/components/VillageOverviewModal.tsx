import { useId, useMemo, useRef, useState } from 'preact/hooks';
import {
  ACADEMIC_BLOCK_POS,
  ADMIN_POS,
  DOSA_IDLY_POS,
  FIGHTING_RINK_POS,
  GAMES_POS,
  POND_POS,
  POSTBOX_POS,
  VILLAGE_SQUARE,
  buildVillageLayout,
  findResidentInLayout,
} from '../data/worldLayout';
import { FruitAvatar } from '../svg/FruitAvatar';
import { AdminAvatar } from '../svg/AdminAvatar';
import { getPalette } from '../data/fruits';
import { sound } from '../audio/soundEngine';
import { hapticMedium, hapticTap } from '../utils/haptics';
import type { AdminPublicProfile, FruitId, HallDef, LaneDoc, UserProfile } from '../types';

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
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
  const [search, setSearch] = useState('');
  const [ovCam, setOvCam] = useState({ scale: 1, x: 0, y: 0 });
  const ovBoxRef = useRef<HTMLDivElement>(null);
  const ovPointers = useRef<Map<number, { x: number; y: number }>>(new Map());
  const ovPinch = useRef<{ dist: number; scale: number } | null>(null);
  const ovLastDrag = useRef<{ x: number; y: number } | null>(null);
  const ovWasDrag = useRef(false);

  const clampOvCam = (scale: number, x: number, y: number) => {
    const s = Math.min(4.5, Math.max(1, scale));
    const rect = ovBoxRef.current?.getBoundingClientRect();
    const w = rect?.width ?? 360;
    const h = rect?.height ?? 360;
    const maxOffsetX = ((s - 1) * w) / 2;
    const maxOffsetY = ((s - 1) * h) / 2;
    return {
      scale: s,
      x: Math.min(maxOffsetX, Math.max(-maxOffsetX, x)),
      y: Math.min(maxOffsetY, Math.max(-maxOffsetY, y)),
    };
  };

  const onOvPointerDown = (e: PointerEvent) => {
    ovPointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (ovPointers.current.size === 1) {
      ovLastDrag.current = { x: e.clientX, y: e.clientY };
      ovWasDrag.current = false;
    } else if (ovPointers.current.size === 2) {
      ovWasDrag.current = true;
      ovLastDrag.current = null;
      const pts = Array.from(ovPointers.current.values());
      const dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
      ovPinch.current = { dist: Math.max(16, dist), scale: ovCam.scale };
    }
  };

  const onOvPointerMove = (e: PointerEvent) => {
    if (!ovPointers.current.has(e.pointerId)) return;
    ovPointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (ovPointers.current.size === 2 && ovPinch.current) {
      const pts = Array.from(ovPointers.current.values());
      const dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
      const nextScale = ovPinch.current.scale * (dist / ovPinch.current.dist);
      setOvCam((c) => clampOvCam(nextScale, c.x, c.y));
      return;
    }
    if (ovPointers.current.size === 1 && ovLastDrag.current) {
      const dx = e.clientX - ovLastDrag.current.x;
      const dy = e.clientY - ovLastDrag.current.y;
      if (Math.hypot(dx, dy) > 4) ovWasDrag.current = true;
      ovLastDrag.current = { x: e.clientX, y: e.clientY };
      setOvCam((c) => clampOvCam(c.scale, c.x + dx, c.y + dy));
    }
  };

  const onOvPointerUp = (e: PointerEvent) => {
    ovPointers.current.delete(e.pointerId);
    if (ovPointers.current.size < 2) ovPinch.current = null;
    if (ovPointers.current.size === 1) {
      const only = Array.from(ovPointers.current.values())[0];
      ovLastDrag.current = { x: only.x, y: only.y };
    } else {
      ovLastDrag.current = null;
    }
  };

  const onOvWheel = (e: WheelEvent) => {
    e.preventDefault();
    const factor = Math.exp(-Math.max(-80, Math.min(80, e.deltaY)) * 0.0025);
    setOvCam((c) => clampOvCam(c.scale * factor, c.x, c.y));
  };
  const layout = useMemo(() => buildVillageLayout(lanes, halls), [lanes, halls]);
  const b = layout.bounds;

  const myPos = useMemo(() => findResidentInLayout(layout, user.uid), [layout, user.uid]);
  const friendIds = new Set(user.friends ?? []);
  const friendPins: FriendPin[] = [];

  layout.plots.forEach((p, idx) => {
    if (p.resident && friendIds.has(p.resident.uid)) {
      friendPins.push({
        uid: p.resident.uid,
        label: p.resident.displayName,
        fruitId: p.resident.fruitId,
        paletteId: p.resident.paletteId,
        laneName: p.laneName,
        online: !p.resident.isSleeping && idx % 2 === 0,
        x: p.x,
        y: p.y,
      });
    }
  });

  const toPctX = (wx: number) => `${((wx - b.minX) / b.width) * 100}%`;
  const toPctY = (wy: number) => `${((wy - b.minY) / b.height) * 100}%`;

  const go = (x: number, y: number, scale: number, label: string) => {
    if (ovWasDrag.current) return;
    sound.unlock();
    sound.pop();
    hapticMedium();
    onNavigate(x, y, scale, label);
    onClose();
  };

  const searchMatches = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return [];
    const results: Array<{ id: string; label: string; kind: string; x: number; y: number; scale: number }> = [];
    if ('games corner'.includes(q) || 'arcade'.includes(q) || 'mini games'.includes(q)) {
      results.push({
        id: 'games-corner',
        label: 'Games Corner',
        kind: 'Arcade',
        x: GAMES_POS.x,
        y: GAMES_POS.y,
        scale: 1.35,
      });
    }
    friendPins.forEach((fp) => {
      if (fp.label.toLowerCase().includes(q) || fp.laneName.toLowerCase().includes(q)) {
        results.push({ id: `f-${fp.uid}`, label: fp.label, kind: 'Friend', x: fp.x, y: fp.y, scale: 1.35 });
      }
    });
    layout.arches.forEach((a) => {
      if (a.laneName.toLowerCase().includes(q)) {
        results.push({ id: `l-${a.laneId}`, label: a.laneName, kind: 'Lane', x: a.centerX, y: a.centerY, scale: 1.0 });
      }
    });
    layout.halls.forEach((h) => {
      if (h.hall.name.toLowerCase().includes(q) || h.hall.shortName.toLowerCase().includes(q)) {
        results.push({ id: `h-${h.hall.id}`, label: h.hall.shortName, kind: 'Hall', x: h.x, y: h.y, scale: 1.4 });
      }
    });
    return results.slice(0, 6);
  }, [search, friendPins, layout]);

  const meadowId = `ov-meadow-${uid}`;
  const streamId = `ov-stream-${uid}`;

  return (
    <div class="absolute inset-0 z-50 flex flex-col bg-[#20332C] text-white safe-pt safe-pb">
      {/* Header */}
      <div class="flex items-center justify-between px-4 pb-1.5 pt-2">
        <div>
          <p class="text-[10px] font-black uppercase tracking-widest text-[#B5E8A8]">
            Amrita&apos;s Secret Village • Live Map
          </p>
          <h2 class="text-[17px] font-extrabold text-white">🗺 Village Overview</h2>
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

      {/* Search Bar: Search friend, hall, or lane... */}
      <div class="relative px-4 pb-2">
        <input
          type="text"
          value={search}
          onInput={(e) => setSearch((e.currentTarget as HTMLInputElement).value)}
          placeholder="🔍 Search friend, hall, or lane..."
          class="w-full rounded-xl border border-white/20 bg-white/10 px-3 py-2 text-[12.5px] text-white placeholder:text-white/60 outline-none focus:border-[#B5E8A8]"
        />
        {searchMatches.length > 0 && (
          <div class="mt-1.5 flex flex-wrap gap-1.5">
            {searchMatches.map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => go(m.x, m.y, m.scale, m.label)}
                class="rounded-full bg-white/95 px-2.5 py-1 text-[11px] font-extrabold text-bark shadow active:scale-95"
              >
                {m.kind === 'Friend' ? '🤝' : m.kind === 'Hall' ? '🏛' : '🏡'} {m.label}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Live Location Legend */}
      <div class="flex flex-wrap items-center justify-center gap-3 px-4 pb-2 text-[10px] font-bold text-white/90">
        <span class="flex items-center gap-1">
          <span class="h-2.5 w-2.5 rounded-full bg-[#42E66B]" /> You
        </span>
        <span class="flex items-center gap-1">
          <span class="h-2.5 w-2.5 rounded-full bg-[#49B6FF]" /> Friends ({friendPins.length})
        </span>
        <span class="flex items-center gap-1">
          <span class="h-2.5 w-2.5 rounded-full bg-[#FFD23F]" /> admin
        </span>
        <span class="flex items-center gap-1">
          <span class="h-2.5 w-2.5 rounded-full bg-[#FF4DA6]" /> Postbox
        </span>
      </div>

      {/* Full-Bleed Countryside Overview Map (Zoomable & Pannable) */}
      <div class="flex flex-1 items-center justify-center px-3 py-1">
        <div
          ref={ovBoxRef}
          onPointerDown={onOvPointerDown}
          onPointerMove={onOvPointerMove}
          onPointerUp={onOvPointerUp}
          onPointerCancel={onOvPointerUp}
          onWheel={onOvWheel}
          class="relative w-full overflow-hidden rounded-3xl border-[3px] border-[#D8BE8C] bg-[#8DB567] shadow-2xl"
          style={{ aspectRatio: `${b.width} / ${b.height}`, maxHeight: '100%', touchAction: 'none' }}
        >
          <div
            class="relative h-full w-full"
            style={{
              transform: `translate(${ovCam.x}px, ${ovCam.y}px) scale(${ovCam.scale})`,
              transformOrigin: 'center center',
            }}
          >
          <svg viewBox={`${b.minX} ${b.minY} ${b.width} ${b.height}`} class="h-full w-full">
            <defs>
              <radialGradient id={meadowId} cx="48%" cy="46%" r="65%">
                <stop offset="0%" stop-color="#A8CF80" />
                <stop offset="68%" stop-color="#8DB567" />
                <stop offset="100%" stop-color="#769E52" />
              </radialGradient>
              <linearGradient id={streamId} x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stop-color="#7AD0EE" />
                <stop offset="100%" stop-color="#489DC4" />
              </linearGradient>
            </defs>

            {/* Full-bleed lush countryside meadow */}
            <rect x={b.minX} y={b.minY} width={b.width} height={b.height} fill={`url(#${meadowId})`} />
            <ellipse cx="0" cy="520" rx="480" ry="420" fill="#DFD3BC" stroke="#B8A382" stroke-width="6" opacity="0.65" />

            {/* Top Bird Pond */}
            <ellipse cx={POND_POS.x} cy={POND_POS.y} rx="300" ry="105" fill="#7AD0EE" stroke="#2d2424" stroke-width="8" />

            {/* Cobblestone Roads */}
            {layout.roadPaths.map((d, i) => (
              <path key={i} d={d} fill="none" stroke="#E8DAC0" stroke-width="26" stroke-linecap="round" />
            ))}

            {/* Good Food, Online Arena & Academic Block */}
            <circle cx={DOSA_IDLY_POS.x} cy={DOSA_IDLY_POS.y} r="130" fill="#E0633C" stroke="#2d2424" stroke-width="8" />
            <circle cx={FIGHTING_RINK_POS.x} cy={FIGHTING_RINK_POS.y} r="130" fill="#EC1E79" stroke="#2d2424" stroke-width="8" />
            <rect x={ACADEMIC_BLOCK_POS.x - 240} y={ACADEMIC_BLOCK_POS.y - 110} width="480" height="220" rx="28" fill="#B5522C" stroke="#2d2424" stroke-width="10" />

            {/* Village Square at (0, 0) */}
            <g
              onClick={() => go(VILLAGE_SQUARE.x, VILLAGE_SQUARE.y, 1.0, 'Village Square')}
              class="cursor-pointer"
            >
              <ellipse cx="0" cy="0" rx="130" ry="86" fill="#EDE1CA" stroke="#9E8764" stroke-width="6" />
              <circle cx={POSTBOX_POS.x} cy={POSTBOX_POS.y - 6} r="32" fill="#EC1E79" stroke="#2d2424" stroke-width="5" />
              <circle cx={POSTBOX_POS.x} cy={POSTBOX_POS.y - 26} r="9" fill="#5CF272" stroke="#2d2424" stroke-width="3" />
            </g>

            {/* Miniature Houses (grey if unclaimed, colourful fruit if occupied) */}
            {layout.plots.map((plot) => {
              if (!plot.resident) {
                return (
                  <g key={plot.key} transform={`translate(${plot.x} ${plot.y})`}>
                    <circle cx="0" cy="-8" r="17" fill="#9CA3AF" stroke="#4B5563" stroke-width="3" />
                    <rect x="-5" y="-6" width="10" height="9" rx="1.5" fill="#6B7280" />
                  </g>
                );
              }
              const pal = getPalette(plot.resident.paletteId);
              return (
                <g
                  key={plot.key}
                  transform={`translate(${plot.x} ${plot.y})`}
                  onClick={() => go(plot.x, plot.y, 1.35, plot.resident!.displayName)}
                  class="cursor-pointer"
                >
                  <circle cx="0" cy="-10" r="22" fill={pal.fill} stroke="#2d2424" stroke-width="4" />
                  <rect x="-7" y="-8" width="14" height="12" rx="2" fill="#8C5832" stroke="#2d2424" stroke-width="2" />
                </g>
              );
            })}

            {/* Miniature Community Halls in Culture Plaza */}
            {layout.halls.map((h) => (
              <g
                key={h.hall.id}
                transform={`translate(${h.x} ${h.y})`}
                onClick={() => go(h.x, h.y, 1.4, h.hall.shortName)}
                class="cursor-pointer"
              >
                <rect
                  x="-26"
                  y="-28"
                  width="52"
                  height="32"
                  rx="8"
                  fill={h.hall.enabled ? h.hall.accent : '#7A746E'}
                  stroke="#2d2424"
                  stroke-width="4"
                />
                <text x="0" y="-8" text-anchor="middle" font-size="13" font-weight="900" fill="#FFFFFF">
                  {h.hall.shortName.slice(0, 7)}
                </text>
              </g>
            ))}

            {/* Lane Labels */}
            {layout.arches.map((arch) => {
              const w = Math.max(120, arch.laneName.length * 10 + 28);
              return (
                <g
                  key={arch.laneId}
                  transform={`translate(${arch.centerX} ${arch.centerY - 72})`}
                  onClick={() => go(arch.centerX, arch.centerY, 1.05, arch.laneName)}
                  class="cursor-pointer"
                >
                  <rect x={-w / 2} y="-18" width={w} height="34" rx="14" fill={arch.badgeColor} stroke="#FFF7E2" stroke-width="3" />
                  <text x="0" y="5" text-anchor="middle" font-size="16" font-weight="900" fill="#FFF9E8">
                    {arch.laneName}
                  </text>
                </g>
              );
            })}
          </svg>

          {/* LIVE AVATAR PINS OVERLAID AT EXACT WORLD COORDINATES */}

          {/* Games Corner Pin */}
          <button
            type="button"
            onClick={() => go(GAMES_POS.x, GAMES_POS.y, 1.35, 'Games Corner')}
            style={{ left: toPctX(GAMES_POS.x), top: toPctY(GAMES_POS.y) }}
            class="absolute z-20 flex -translate-x-1/2 -translate-y-1/2 flex-col items-center active:scale-90"
          >
            <div class="flex h-8 w-8 items-center justify-center rounded-full border-2 border-[#2d2424] bg-[#8A5BD6] text-[14px] shadow">
              🎮
            </div>
            <span class="-mt-1 rounded-full bg-[#2d2424] px-1.5 py-[1px] text-[8px] font-black text-[#FFE8A3] shadow">
              Games
            </span>
          </button>

          {/* admin Pin */}
          <button
            type="button"
            onClick={() => go(ADMIN_POS.x, ADMIN_POS.y, 1.25, 'admin')}
            style={{ left: toPctX(ADMIN_POS.x), top: toPctY(ADMIN_POS.y) }}
            class="absolute z-20 flex -translate-x-1/2 -translate-y-1/2 flex-col items-center active:scale-90"
          >
            <div class="relative flex h-9 w-9 items-center justify-center rounded-full border-2 border-[#FFD23F] bg-[#3A1F0D] shadow-[0_0_12px_rgba(255,210,63,0.9)]">
              <AdminAvatar fruitId={adminProfile.fruitId} paletteId={adminProfile.paletteId} size={24} />
            </div>
            <span class="-mt-1 rounded-full bg-[#3A1F0D] px-1.5 py-[1px] text-[8px] font-black text-[#FFD76A] shadow">
              admin
            </span>
          </button>

          {/* Friends' Live Location Pins */}
          {friendPins.map((fp) => (
            <button
              key={fp.uid}
              type="button"
              onClick={() => go(fp.x, fp.y, 1.35, fp.label)}
              style={{ left: toPctX(fp.x), top: toPctY(fp.y) }}
              class="absolute z-20 flex -translate-x-1/2 -translate-y-1/2 flex-col items-center active:scale-90"
            >
              <div class="relative flex h-9 w-9 items-center justify-center rounded-full border-2 border-[#49B6FF] bg-white shadow-[0_0_12px_rgba(73,182,255,0.85)]">
                <FruitAvatar fruitId={fp.fruitId} paletteId={fp.paletteId} size={26} />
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

          {/* YOUR Live Location Pin */}
          {myPos && user.avatar && (
            <button
              type="button"
              onClick={() => go(myPos.x, myPos.y, 1.35, 'My House')}
              style={{ left: toPctX(myPos.x), top: toPctY(myPos.y) }}
              class="absolute z-30 flex -translate-x-1/2 -translate-y-1/2 flex-col items-center active:scale-90"
            >
              <span class="anim-beacon absolute h-12 w-12 rounded-full bg-[#42E66B]/45" />
              <div class="relative flex h-10 w-10 items-center justify-center rounded-full border-[2.5px] border-[#42E66B] bg-white shadow-[0_0_16px_rgba(66,230,107,0.95)]">
                <FruitAvatar fruitId={user.avatar.fruitId} paletteId={user.avatar.paletteId} size={30} />
              </div>
              <span class="-mt-1 rounded-full bg-[#1C6B2E] px-2 py-[1px] text-[8.5px] font-black tracking-wide text-white shadow">
                YOU
              </span>
            </button>
          )}
          </div>

          {/* Big Map Zoom Controls (+ / - / Reset) */}
          <div class="absolute bottom-3 right-3 z-40 flex flex-col gap-1.5">
            <button
              type="button"
              onClick={() => {
                sound.tap();
                setOvCam((c) => clampOvCam(c.scale * 1.35, c.x, c.y));
              }}
              class="flex h-8 w-8 items-center justify-center rounded-full border-2 border-[#2d2424] bg-[#FDF6E3] text-[15px] font-black text-bark shadow active:scale-90"
              aria-label="Zoom in overview map"
            >
              +
            </button>
            <button
              type="button"
              onClick={() => {
                sound.tap();
                setOvCam((c) => clampOvCam(c.scale / 1.35, c.x, c.y));
              }}
              class="flex h-8 w-8 items-center justify-center rounded-full border-2 border-[#2d2424] bg-[#FDF6E3] text-[15px] font-black text-bark shadow active:scale-90"
              aria-label="Zoom out overview map"
            >
              −
            </button>
            {ovCam.scale > 1.05 && (
              <button
                type="button"
                onClick={() => {
                  sound.tap();
                  setOvCam({ scale: 1, x: 0, y: 0 });
                }}
                class="flex h-8 w-8 items-center justify-center rounded-full border-2 border-[#2d2424] bg-[#FFC832] text-[10px] font-black text-bark shadow active:scale-90"
                aria-label="Reset overview zoom"
              >
                1×
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Fast-Travel Avatar Dock */}
      <div class="px-4 pt-2">
        <p class="mb-1.5 text-[10px] font-extrabold uppercase tracking-wider text-[#B5E8A8]">
          Tap to Fast-Travel
        </p>
        <div class="flex items-center gap-2 overflow-x-auto pb-1" style={{ touchAction: 'pan-x' }}>
          {myPos && user.avatar && (
            <button
              type="button"
              onClick={() => go(myPos.x, myPos.y, 1.35, 'My House')}
              class="flex shrink-0 items-center gap-1.5 rounded-full bg-[#42E66B] py-1 pl-1.5 pr-3 text-[11px] font-black text-[#12331A] active:scale-95"
            >
              <FruitAvatar fruitId={user.avatar.fruitId} paletteId={user.avatar.paletteId} size={20} />
              You
            </button>
          )}
          <button
            type="button"
            onClick={() => go(POSTBOX_POS.x, POSTBOX_POS.y, 1.05, 'Giant Postbox')}
            class="shrink-0 rounded-full bg-hot-pink px-3 py-1.5 text-[11px] font-black text-white active:scale-95"
          >
            📮 Postbox
          </button>
          <button
            type="button"
            onClick={() => go(GAMES_POS.x, GAMES_POS.y, 1.35, 'Games Corner')}
            class="shrink-0 rounded-full bg-[#8A5BD6] px-3 py-1.5 text-[11px] font-black text-white active:scale-95"
          >
            🎮 Games Corner
          </button>
          <button
            type="button"
            onClick={() => go(310, 0, 0.85, 'Culture Plaza')}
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
                go(fp.x, fp.y, 1.35, fp.label);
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
