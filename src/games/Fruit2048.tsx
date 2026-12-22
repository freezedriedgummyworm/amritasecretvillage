import { useEffect, useRef, useState } from 'preact/hooks';
import { GameShell } from './GameShell';
import { fitCanvas, useGameLoop } from './useGameLoop';
import { drawFruit, OUTLINE, TIER_DEFS } from './fruitSprites';
import { sound } from '../audio/soundEngine';
import { hapticMedium, hapticSuccess, hapticTap, hapticWarning } from '../utils/haptics';
import type { GameProps, RunResult } from './types';

type Dir = 'up' | 'down' | 'left' | 'right';

interface Tile {
  id: number;
  tier: number; // 0..10 (2, 4, 8, ... 2048)
  r: number;
  c: number;
  fromR: number;
  fromC: number;
  anim: number; // 0..1 slide progress
  pop: number;
}

const SLIDE_SPEED = 9.5; // ~0.105s per move

export function Fruit2048({ onExit, onGameOver, personalBest }: GameProps) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const [score, setScore] = useState(0);
  const [paused, setPaused] = useState(false);
  const [gameOver, setGameOver] = useState<null | { result: RunResult | 'saving' }>(null);
  const [finalScore, setFinalScore] = useState(0);
  const [reached2048, setReached2048] = useState(false);

  const simRef = useRef({
    w: 360,
    h: 520,
    tiles: [] as Tile[],
    nextId: 1,
    animating: false,
    queued: null as Dir | null,
    score: 0,
    ended: false,
    made2048: false,
    dragStart: null as { x: number; y: number } | null,
  });

  const spawnTile = (tiles: Tile[]) => {
    const used = new Set(tiles.map((t) => `${t.r},${t.c}`));
    const free: Array<{ r: number; c: number }> = [];
    for (let r = 0; r < 4; r++) {
      for (let c = 0; c < 4; c++) {
        if (!used.has(`${r},${c}`)) free.push({ r, c });
      }
    }
    if (free.length === 0) return;
    const pick = free[Math.floor(Math.random() * free.length)];
    tiles.push({
      id: simRef.current.nextId++,
      tier: Math.random() < 0.9 ? 0 : 1,
      r: pick.r,
      c: pick.c,
      fromR: pick.r,
      fromC: pick.c,
      anim: 1,
      pop: 0.4,
    });
  };

  const resetSim = () => {
    const s = simRef.current;
    s.tiles = [];
    s.animating = false;
    s.queued = null;
    s.score = 0;
    s.ended = false;
    s.made2048 = false;
    spawnTile(s.tiles);
    spawnTile(s.tiles);
    setScore(0);
    setFinalScore(0);
    setReached2048(false);
    setPaused(false);
    setGameOver(null);
  };

  useEffect(() => {
    resetSim();
    const el = wrapRef.current;
    if (!el) return;
    const resize = () => {
      const rect = el.getBoundingClientRect();
      if (rect.width < 10 || rect.height < 10) return;
      simRef.current.w = rect.width;
      simRef.current.h = rect.height;
      if (canvasRef.current) fitCanvas(canvasRef.current, rect.width, rect.height);
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const hasMoves = (tiles: Tile[]): boolean => {
    if (tiles.length < 16) return true;
    const grid = Array.from({ length: 4 }, () => Array<number>(4).fill(-1));
    for (const t of tiles) grid[t.r][t.c] = t.tier;
    for (let r = 0; r < 4; r++) {
      for (let c = 0; c < 4; c++) {
        const v = grid[r][c];
        if (r + 1 < 4 && grid[r + 1][c] === v) return true;
        if (c + 1 < 4 && grid[r][c + 1] === v) return true;
      }
    }
    return false;
  };

  const triggerGameOver = () => {
    const s = simRef.current;
    if (s.ended) return;
    s.ended = true;
    const clamped = Math.min(999_999, Math.max(0, Math.floor(s.score)));
    setFinalScore(clamped);
    setGameOver({ result: 'saving' });
    sound.locked();
    hapticWarning();
    onGameOver(clamped).then((res) => setGameOver({ result: res }));
  };

  const applyMove = (dir: Dir) => {
    const s = simRef.current;
    if (s.ended || paused) return;
    if (s.animating) {
      s.queued = dir;
      return;
    }

    const grid: Array<Array<Tile | null>> = Array.from({ length: 4 }, () => [null, null, null, null]);
    for (const t of s.tiles) {
      t.fromR = t.r;
      t.fromC = t.c;
      grid[t.r][t.c] = t;
    }

    let moved = false;
    let gained = 0;
    let mergedCount = 0;
    const nextTiles: Tile[] = [];

    const processLine = (cells: Array<Tile | null>, coords: Array<{ r: number; c: number }>) => {
      const compact = cells.filter((x): x is Tile => x !== null);
      let outIdx = 0;
      let i = 0;
      while (i < compact.length) {
        const cur = compact[i];
        const nxt = compact[i + 1];
        const target = coords[outIdx];
        if (nxt && cur.tier === nxt.tier && cur.tier < TIER_DEFS.length - 1) {
          const newTier = cur.tier + 1;
          const val = 1 << (newTier + 1);
          gained += val;
          mergedCount += 1;
          if (val >= 2048 && !s.made2048) {
            s.made2048 = true;
            setReached2048(true);
            sound.claimFanfare();
            hapticSuccess();
          }
          nextTiles.push({
            id: s.nextId++,
            tier: newTier,
            r: target.r,
            c: target.c,
            fromR: cur.r,
            fromC: cur.c,
            anim: 0,
            pop: 0.35,
          });
          moved = true;
          i += 2;
        } else {
          if (cur.r !== target.r || cur.c !== target.c) moved = true;
          nextTiles.push({
            ...cur,
            fromR: cur.r,
            fromC: cur.c,
            r: target.r,
            c: target.c,
            anim: cur.r !== target.r || cur.c !== target.c ? 0 : 1,
          });
          i += 1;
        }
        outIdx += 1;
      }
    };

    for (let k = 0; k < 4; k++) {
      if (dir === 'left') {
        const coords = [0, 1, 2, 3].map((c) => ({ r: k, c }));
        processLine(coords.map((p) => grid[p.r][p.c]), coords);
      } else if (dir === 'right') {
        const coords = [3, 2, 1, 0].map((c) => ({ r: k, c }));
        processLine(coords.map((p) => grid[p.r][p.c]), coords);
      } else if (dir === 'up') {
        const coords = [0, 1, 2, 3].map((r) => ({ r, c: k }));
        processLine(coords.map((p) => grid[p.r][p.c]), coords);
      } else {
        const coords = [3, 2, 1, 0].map((r) => ({ r, c: k }));
        processLine(coords.map((p) => grid[p.r][p.c]), coords);
      }
    }

    if (!moved) return;

    s.tiles = nextTiles;
    s.animating = true;
    if (gained > 0) {
      s.score = Math.min(999_999, s.score + gained);
      setScore(s.score);
      sound.combo(mergedCount);
      hapticMedium();
    } else {
      sound.tap();
      hapticTap();
    }
    spawnTile(s.tiles);
    if (!hasMoves(s.tiles)) {
      window.setTimeout(triggerGameOver, 220);
    }
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft') applyMove('left');
      else if (e.key === 'ArrowRight') applyMove('right');
      else if (e.key === 'ArrowUp') applyMove('up');
      else if (e.key === 'ArrowDown') applyMove('down');
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [paused]);

  useGameLoop((dt) => {
    const s = simRef.current;
    let stillAnimating = false;
    for (const t of s.tiles) {
      if (t.anim < 1) {
        t.anim = Math.min(1, t.anim + SLIDE_SPEED * dt);
        if (t.anim < 1) stillAnimating = true;
      }
      if (t.pop > 0) {
        t.pop = Math.max(0, t.pop - dt * 2.5);
      }
    }
    if (s.animating && !stillAnimating) {
      s.animating = false;
      if (s.queued) {
        const next = s.queued;
        s.queued = null;
        applyMove(next);
      }
    }

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, s.w, s.h);
    ctx.fillStyle = '#FFF6E0';
    ctx.fillRect(0, 0, s.w, s.h);

    const boardSize = Math.min(s.w - 28, s.h - 60, 340);
    const bx = (s.w - boardSize) / 2;
    const by = (s.h - boardSize) / 2;
    const pad = 10;
    const cell = (boardSize - pad * 5) / 4;

    // Board frame
    ctx.fillStyle = '#D9B98A';
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(bx, by, boardSize, boardSize, 16);
    ctx.fill();
    ctx.stroke();

    // Empty slots
    ctx.fillStyle = '#F2E3C6';
    for (let r = 0; r < 4; r++) {
      for (let c = 0; c < 4; c++) {
        ctx.beginPath();
        ctx.roundRect(bx + pad + c * (cell + pad), by + pad + r * (cell + pad), cell, cell, 10);
        ctx.fill();
      }
    }

    // Tiles
    for (const t of s.tiles) {
      const rr = t.fromR + (t.r - t.fromR) * t.anim;
      const cc = t.fromC + (t.c - t.fromC) * t.anim;
      const x = bx + pad + cc * (cell + pad);
      const y = by + pad + rr * (cell + pad);
      const scale = 1 + t.pop * 0.25;
      const cx = x + cell / 2;
      const cy = y + cell / 2;

      ctx.save();
      ctx.translate(cx, cy);
      ctx.scale(scale, scale);
      ctx.fillStyle = '#FFFDF8';
      ctx.strokeStyle = OUTLINE;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(-cell / 2, -cell / 2, cell, cell, 10);
      ctx.fill();
      ctx.stroke();

      drawFruit(ctx, t.tier, 0, -4, cell * 0.27);

      const val = 1 << (t.tier + 1);
      ctx.fillStyle = '#3A1F0D';
      ctx.font = '900 11px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(String(val), 0, cell / 2 - 6);
      ctx.restore();
    }
  }, !paused && !gameOver);

  return (
    <GameShell
      title="Fruit 2048"
      accent="#8A5BD6"
      score={score}
      personalBest={personalBest}
      hud={
        reached2048 ? (
          <span class="rounded-full border border-[#2d2424] bg-[#FFE8A3] px-2 py-0.5 text-[10px] font-black text-bark">
            2048!
          </span>
        ) : undefined
      }
      paused={paused}
      onTogglePause={() => setPaused((p) => !p)}
      onExit={onExit}
      onQuitAndSave={triggerGameOver}
      gameOver={gameOver}
      finalScore={finalScore}
      onReplay={resetSim}
    >
      <div
        ref={wrapRef}
        class="h-full w-full"
        onPointerDown={(e) => {
          sound.unlock();
          simRef.current.dragStart = { x: e.clientX, y: e.clientY };
        }}
        onPointerUp={(e) => {
          const st = simRef.current.dragStart;
          simRef.current.dragStart = null;
          if (!st) return;
          const dx = e.clientX - st.x;
          const dy = e.clientY - st.y;
          if (Math.abs(dx) < 22 && Math.abs(dy) < 22) return;
          if (Math.abs(dx) > Math.abs(dy)) {
            applyMove(dx > 0 ? 'right' : 'left');
          } else {
            applyMove(dy > 0 ? 'down' : 'up');
          }
        }}
        onPointerCancel={() => {
          simRef.current.dragStart = null;
        }}
      >
        <canvas ref={canvasRef} class="block h-full w-full" />
      </div>
    </GameShell>
  );
}
