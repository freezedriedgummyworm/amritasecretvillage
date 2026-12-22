import { useEffect, useRef, useState } from 'preact/hooks';
import { GameShell } from './GameShell';
import { fitCanvas, useGameLoop } from './useGameLoop';
import { drawFruit, OUTLINE, TIER_DEFS, tierColors } from './fruitSprites';
import { sound } from '../audio/soundEngine';
import { hapticMedium, hapticSuccess, hapticTap, hapticWarning } from '../utils/haptics';
import type { GameProps, RunResult } from './types';

const TIER_RADII = [14, 18, 23, 28, 34, 41, 48, 56, 64, 73, 82];
const TIER_POINTS = [2, 4, 8, 16, 32, 64, 128, 256, 512, 1024, 2048];
const MAX_TIER = TIER_DEFS.length - 1;
const SPAWN_TIERS = 5; // 0..4
const GRAVITY = 1200;
const RESTITUTION = 0.28;
const FRICTION = 0.985;
const SUBSTEPS = 6;
const MAX_FRUITS = 72;
const DROP_COOLDOWN = 0.42;
const DANGER_LIMIT_SEC = 2.0;

interface Ball {
  id: number;
  tier: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  age: number;
  pop: number;
}

interface PopFx {
  x: number;
  y: number;
  r: number;
  color: string;
  life: number;
  maxLife: number;
  text?: string;
}

export function FruitDrop({ onExit, onGameOver, personalBest }: GameProps) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const [score, setScore] = useState(0);
  const [paused, setPaused] = useState(false);
  const [gameOver, setGameOver] = useState<null | { result: RunResult | 'saving' }>(null);
  const [finalScore, setFinalScore] = useState(0);

  const simRef = useRef({
    w: 360,
    h: 520,
    crateX: 20,
    crateY: 84,
    crateW: 320,
    crateH: 416,
    dangerY: 138,
    balls: [] as Ball[],
    fx: [] as PopFx[],
    nextId: 1,
    curTier: 0,
    nextTier: 1,
    aimX: 180,
    dragging: false,
    cooldown: 0,
    dangerTimer: 0,
    combo: 0,
    comboTimer: 0,
    score: 0,
    ended: false,
  });

  const resetSim = () => {
    const s = simRef.current;
    s.balls = [];
    s.fx = [];
    s.curTier = Math.floor(Math.random() * SPAWN_TIERS);
    s.nextTier = Math.floor(Math.random() * SPAWN_TIERS);
    s.aimX = s.crateX + s.crateW / 2;
    s.dragging = false;
    s.cooldown = 0;
    s.dangerTimer = 0;
    s.combo = 0;
    s.comboTimer = 0;
    s.score = 0;
    s.ended = false;
    setScore(0);
    setFinalScore(0);
    setPaused(false);
    setGameOver(null);
  };

  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const resize = () => {
      const rect = el.getBoundingClientRect();
      if (rect.width < 10 || rect.height < 10) return;
      const s = simRef.current;
      s.w = rect.width;
      s.h = rect.height;
      const cw = Math.min(340, rect.width - 24);
      const ch = Math.min(480, rect.height - 96);
      s.crateW = cw;
      s.crateH = ch;
      s.crateX = (rect.width - cw) / 2;
      s.crateY = Math.max(72, rect.height - ch - 18);
      s.dangerY = s.crateY + 46;
      const r = TIER_RADII[s.curTier];
      s.aimX = Math.max(s.crateX + r + 4, Math.min(s.crateX + s.crateW - r - 4, s.aimX));
      if (canvasRef.current) fitCanvas(canvasRef.current, rect.width, rect.height);
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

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

  const clampAim = (clientX: number) => {
    const el = wrapRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const s = simRef.current;
    const r = TIER_RADII[s.curTier];
    const x = clientX - rect.left;
    s.aimX = Math.max(s.crateX + r + 4, Math.min(s.crateX + s.crateW - r - 4, x));
  };

  const dropCurrent = () => {
    const s = simRef.current;
    if (s.ended || paused || s.cooldown > 0 || s.balls.length >= MAX_FRUITS) return;
    const r = TIER_RADII[s.curTier];
    const x = Math.max(s.crateX + r + 4, Math.min(s.crateX + s.crateW - r - 4, s.aimX));
    s.balls.push({
      id: s.nextId++,
      tier: s.curTier,
      x,
      y: s.crateY - 8,
      vx: 0,
      vy: 40,
      age: 0,
      pop: 0.2,
    });
    s.curTier = s.nextTier;
    s.nextTier = Math.floor(Math.random() * SPAWN_TIERS);
    s.cooldown = DROP_COOLDOWN;
    sound.pop();
    hapticTap();
  };

  useGameLoop((dt) => {
    const s = simRef.current;
    if (s.ended) return;

    if (s.cooldown > 0) s.cooldown = Math.max(0, s.cooldown - dt);
    if (s.comboTimer > 0) {
      s.comboTimer -= dt;
      if (s.comboTimer <= 0) s.combo = 0;
    }

    const left = s.crateX + 4;
    const right = s.crateX + s.crateW - 4;
    const bottom = s.crateY + s.crateH - 4;

    const subDt = dt / SUBSTEPS;
    for (let step = 0; step < SUBSTEPS; step++) {
      for (let i = 0; i < s.balls.length; i++) {
        const b = s.balls[i];
        b.age += subDt;
        if (b.pop > 0) b.pop = Math.max(0, b.pop - subDt * 3);
        b.vy += GRAVITY * subDt;
        b.vx *= Math.pow(FRICTION, subDt * 60);
        b.x += b.vx * subDt;
        b.y += b.vy * subDt;

        const r = TIER_RADII[b.tier];
        if (b.x - r < left) {
          b.x = left + r;
          b.vx = Math.abs(b.vx) * RESTITUTION;
        } else if (b.x + r > right) {
          b.x = right - r;
          b.vx = -Math.abs(b.vx) * RESTITUTION;
        }
        if (b.y + r > bottom) {
          b.y = bottom - r;
          b.vy = -Math.abs(b.vy) * RESTITUTION;
          if (Math.abs(b.vy) < 12) b.vy = 0;
        }
      }

      // Circle-circle collisions & merges
      const removed = new Set<number>();
      const added: Ball[] = [];
      for (let i = 0; i < s.balls.length; i++) {
        const a = s.balls[i];
        if (removed.has(a.id)) continue;
        const ra = TIER_RADII[a.tier];
        for (let j = i + 1; j < s.balls.length; j++) {
          const b = s.balls[j];
          if (removed.has(b.id)) continue;
          const rb = TIER_RADII[b.tier];
          const dx = b.x - a.x;
          const dy = b.y - a.y;
          const minD = ra + rb;
          const d2 = dx * dx + dy * dy;
          if (d2 >= minD * minD) continue;

          if (a.tier === b.tier && a.tier < MAX_TIER) {
            removed.add(a.id);
            removed.add(b.id);
            const nextTier = a.tier + 1;
            const mx = (a.x + b.x) / 2;
            const my = (a.y + b.y) / 2;
            added.push({
              id: s.nextId++,
              tier: nextTier,
              x: mx,
              y: my,
              vx: (a.vx + b.vx) * 0.35,
              vy: Math.min(a.vy, b.vy, -60),
              age: 0.4,
              pop: 0.35,
            });
            s.combo += 1;
            s.comboTimer = 1.1;
            const pts = TIER_POINTS[nextTier] * Math.min(5, s.combo);
            s.score = Math.min(999_999, s.score + pts);
            setScore(s.score);
            const pal = tierColors(nextTier);
            s.fx.push({
              x: mx,
              y: my,
              r: TIER_RADII[nextTier] * 1.15,
              color: pal.fill,
              life: 0.42,
              maxLife: 0.42,
              text: s.combo > 1 ? `+${pts} ×${s.combo}` : `+${pts}`,
            });
            if (s.combo >= 3) {
              sound.combo(s.combo);
              hapticSuccess();
            } else {
              sound.combo(s.combo);
              hapticMedium();
            }
            break;
          }

          const d = Math.sqrt(d2) || 0.001;
          const nx = dx / d;
          const ny = dy / d;
          const overlap = minD - d;
          const ma = ra * ra;
          const mb = rb * rb;
          const tot = ma + mb;
          a.x -= nx * overlap * (mb / tot);
          a.y -= ny * overlap * (mb / tot);
          b.x += nx * overlap * (ma / tot);
          b.y += ny * overlap * (ma / tot);

          const rvx = b.vx - a.vx;
          const rvy = b.vy - a.vy;
          const velAlongNormal = rvx * nx + rvy * ny;
          if (velAlongNormal < 0) {
            const jImp = -(1 + RESTITUTION) * velAlongNormal / (1 / ma + 1 / mb);
            a.vx -= (jImp / ma) * nx;
            a.vy -= (jImp / ma) * ny;
            b.vx += (jImp / mb) * nx;
            b.vy += (jImp / mb) * ny;
          }
        }
      }
      if (removed.size > 0 || added.length > 0) {
        s.balls = s.balls.filter((b) => !removed.has(b.id)).concat(added);
      }
    }

    // Danger line check for settled fruits
    const aboveDanger = s.balls.some(
      (b) => b.age > 0.9 && b.y - TIER_RADII[b.tier] < s.dangerY
    );
    if (aboveDanger) {
      s.dangerTimer += dt;
      if (s.dangerTimer >= DANGER_LIMIT_SEC) {
        triggerGameOver();
        return;
      }
    } else {
      s.dangerTimer = Math.max(0, s.dangerTimer - dt * 2);
    }

    for (let i = s.fx.length - 1; i >= 0; i--) {
      s.fx[i].life -= dt;
      s.fx[i].y -= 28 * dt;
      if (s.fx[i].life <= 0) s.fx.splice(i, 1);
    }

    // Render
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, s.w, s.h);

    // Cozy cream backdrop
    ctx.fillStyle = '#FFF6E0';
    ctx.fillRect(0, 0, s.w, s.h);

    // Next fruit badge in top-right
    const nextBoxX = s.crateX + s.crateW - 76;
    const nextBoxY = 10;
    ctx.fillStyle = '#FFFDF8';
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(nextBoxX, nextBoxY, 76, 52, 12);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#6B4A2B';
    ctx.font = '800 10px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('NEXT', nextBoxX + 38, nextBoxY + 14);
    drawFruit(ctx, s.nextTier, nextBoxX + 38, nextBoxY + 35, Math.min(14, TIER_RADII[s.nextTier] * 0.65));

    // Evolution bar in top-left
    ctx.fillStyle = '#6B4A2B';
    ctx.font = '800 10px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('MERGE UP TO MANGO', s.crateX, 22);
    for (let t = 0; t <= Math.min(8, MAX_TIER); t++) {
      drawFruit(ctx, t, s.crateX + 10 + t * 22, 42, 8.5);
    }

    // Wooden crate
    ctx.fillStyle = '#E8C58E';
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(s.crateX - 4, s.crateY, s.crateW + 8, s.crateH + 4, 14);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#FFF9EC';
    ctx.beginPath();
    ctx.roundRect(s.crateX + 4, s.crateY, s.crateW - 8, s.crateH - 4, 10);
    ctx.fill();
    ctx.strokeStyle = '#C99B3B';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Danger line
    ctx.save();
    ctx.setLineDash([7, 6]);
    ctx.strokeStyle = s.dangerTimer > 0 ? '#D93829' : 'rgba(217, 56, 41, 0.45)';
    ctx.lineWidth = s.dangerTimer > 0 ? 2.5 : 1.5;
    ctx.beginPath();
    ctx.moveTo(s.crateX + 6, s.dangerY);
    ctx.lineTo(s.crateX + s.crateW - 6, s.dangerY);
    ctx.stroke();
    ctx.restore();

    // Aim guide & current fruit
    if (s.cooldown <= 0 && !s.ended) {
      ctx.save();
      ctx.setLineDash([4, 5]);
      ctx.strokeStyle = 'rgba(45, 36, 36, 0.25)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(s.aimX, s.crateY - 8);
      ctx.lineTo(s.aimX, bottom);
      ctx.stroke();
      ctx.restore();
      drawFruit(ctx, s.curTier, s.aimX, s.crateY - 12, TIER_RADII[s.curTier]);
    }

    // Fruits
    for (const b of s.balls) {
      const scale = 1 + b.pop * 0.35;
      drawFruit(ctx, b.tier, b.x, b.y, TIER_RADII[b.tier] * scale);
    }

    // Pop FX
    for (const fx of s.fx) {
      const alpha = Math.max(0, fx.life / fx.maxLife);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.strokeStyle = fx.color;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(fx.x, fx.y, fx.r * (1.3 - alpha * 0.3), 0, Math.PI * 2);
      ctx.stroke();
      if (fx.text) {
        ctx.font = '900 14px sans-serif';
        ctx.textAlign = 'center';
        ctx.lineWidth = 3;
        ctx.strokeStyle = '#FFFFFF';
        ctx.strokeText(fx.text, fx.x, fx.y - 6);
        ctx.fillStyle = OUTLINE;
        ctx.fillText(fx.text, fx.x, fx.y - 6);
      }
      ctx.restore();
    }
  }, !paused && !gameOver);

  return (
    <GameShell
      title="Fruit Drop"
      accent="#E8743B"
      score={score}
      personalBest={personalBest}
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
          simRef.current.dragging = true;
          clampAim(e.clientX);
        }}
        onPointerMove={(e) => {
          if (simRef.current.dragging) clampAim(e.clientX);
        }}
        onPointerUp={() => {
          if (simRef.current.dragging) {
            simRef.current.dragging = false;
            dropCurrent();
          }
        }}
        onPointerCancel={() => {
          simRef.current.dragging = false;
        }}
      >
        <canvas ref={canvasRef} class="block h-full w-full" />
      </div>
    </GameShell>
  );
}
