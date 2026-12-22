import { useEffect, useRef, useState } from 'preact/hooks';
import { GameShell } from './GameShell';
import { fitCanvas, useGameLoop } from './useGameLoop';
import { drawFruit, OUTLINE } from './fruitSprites';
import { sound } from '../audio/soundEngine';
import { hapticMedium, hapticTap, hapticWarning } from '../utils/haptics';
import type { GameProps, RunResult } from './types';

interface Roof {
  x: number;
  w: number;
  y: number;
  roofColor: string;
  wallColor: string;
  hasLantern: boolean;
  lanternX: number;
}

interface Coin {
  x: number;
  y: number;
  taken: boolean;
}

const ROOF_PALETTES = [
  { roof: '#D9643A', wall: '#FFF0D6' },
  { roof: '#4E8238', wall: '#F8F2DE' },
  { roof: '#E83E8C', wall: '#FFEFF5' },
  { roof: '#8A5BD6', wall: '#F5EEFF' },
];

export function CottageHop({ onExit, onGameOver, personalBest }: GameProps) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const [score, setScore] = useState(0);
  const [paused, setPaused] = useState(false);
  const [gameOver, setGameOver] = useState<null | { result: RunResult | 'saving' }>(null);
  const [finalScore, setFinalScore] = useState(0);

  const simRef = useRef({
    w: 360,
    h: 520,
    playerX: 84,
    playerY: 260,
    playerVy: 0,
    playerR: 18,
    onGround: false,
    coyote: 0,
    jumpBuf: 0,
    holdingJump: false,
    holdTime: 0,
    speed: 230,
    distScore: 0,
    coinScore: 0,
    roofs: [] as Roof[],
    coins: [] as Coin[],
    bgOffset: 0,
    ended: false,
  });

  const seedWorld = () => {
    const s = simRef.current;
    const baseRoofY = Math.round(s.h * 0.66);
    s.playerX = Math.round(s.w * 0.24);
    s.playerY = baseRoofY - s.playerR;
    s.playerVy = 0;
    s.onGround = true;
    s.coyote = 0.08;
    s.jumpBuf = 0;
    s.holdingJump = false;
    s.holdTime = 0;
    s.speed = 230;
    s.distScore = 0;
    s.coinScore = 0;
    s.bgOffset = 0;
    s.ended = false;

    s.roofs = [
      {
        x: 0,
        w: s.w * 0.95,
        y: baseRoofY,
        roofColor: ROOF_PALETTES[0].roof,
        wallColor: ROOF_PALETTES[0].wall,
        hasLantern: false,
        lanternX: 0,
      },
    ];
    s.coins = [];
    while (s.roofs[s.roofs.length - 1].x + s.roofs[s.roofs.length - 1].w < s.w * 2) {
      spawnNextRoof();
    }
  };

  const spawnNextRoof = () => {
    const s = simRef.current;
    const prev = s.roofs[s.roofs.length - 1];
    // Safe jumpable gap scaled by current speed
    const maxAirTime = 0.62;
    const maxSafeGap = s.speed * maxAirTime * 0.68;
    const gap = Math.min(maxSafeGap, 68 + Math.random() * 68);
    const w = 155 + Math.random() * 140;
    const minY = s.h * 0.48;
    const maxY = s.h * 0.75;
    const deltaY = (Math.random() - 0.5) * 76;
    const y = Math.round(Math.max(minY, Math.min(maxY, prev.y + deltaY)));
    const pal = ROOF_PALETTES[Math.floor(Math.random() * ROOF_PALETTES.length)];
    const x = prev.x + prev.w + gap;
    const hasLantern = w > 180 && Math.random() < 0.55;
    const lanternX = x + w * (0.45 + Math.random() * 0.25);

    s.roofs.push({
      x,
      w,
      y,
      roofColor: pal.roof,
      wallColor: pal.wall,
      hasLantern,
      lanternX,
    });

    // Place 2–3 coins in an arc or along the roof
    if (Math.random() < 0.75) {
      const count = 2 + Math.floor(Math.random() * 2);
      for (let i = 0; i < count; i++) {
        s.coins.push({
          x: x + 36 + i * 32,
          y: y - (hasLantern ? 56 : 30),
          taken: false,
        });
      }
    }
  };

  const resetSim = () => {
    seedWorld();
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
      simRef.current.w = rect.width;
      simRef.current.h = rect.height;
      if (canvasRef.current) fitCanvas(canvasRef.current, rect.width, rect.height);
    };
    resize();
    seedWorld();
    const ro = new ResizeObserver(resize);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const triggerGameOver = () => {
    const s = simRef.current;
    if (s.ended) return;
    s.ended = true;
    const total = Math.min(999_999, Math.max(0, Math.floor(s.distScore + s.coinScore)));
    setFinalScore(total);
    setGameOver({ result: 'saving' });
    sound.locked();
    hapticWarning();
    onGameOver(total).then((res) => setGameOver({ result: res }));
  };

  const pressJump = () => {
    const s = simRef.current;
    if (s.ended || paused) return;
    sound.unlock();
    s.jumpBuf = 0.11;
    s.holdingJump = true;
  };

  const releaseJump = () => {
    simRef.current.holdingJump = false;
  };

  useGameLoop((dt) => {
    const s = simRef.current;
    if (s.ended) return;

    s.speed = Math.min(520, s.speed + 7.5 * dt);
    s.bgOffset += s.speed * dt;
    s.distScore += dt * (s.speed / 24);

    if (s.jumpBuf > 0) s.jumpBuf = Math.max(0, s.jumpBuf - dt);
    if (s.onGround) {
      s.coyote = 0.085;
    } else if (s.coyote > 0) {
      s.coyote = Math.max(0, s.coyote - dt);
    }

    // Execute jump if buffered and within coyote time
    if (s.jumpBuf > 0 && s.coyote > 0) {
      s.playerVy = -540;
      s.onGround = false;
      s.coyote = 0;
      s.jumpBuf = 0;
      s.holdTime = 0.16;
      sound.pop();
      hapticTap();
    }

    // Variable jump height while holding
    if (s.holdingJump && s.holdTime > 0 && s.playerVy < 0) {
      s.playerVy -= 560 * dt;
      s.holdTime -= dt;
    }

    const prevBottom = s.playerY + s.playerR;
    s.playerVy += 1550 * dt;
    s.playerY += s.playerVy * dt;
    const nextBottom = s.playerY + s.playerR;

    // Move roofs & coins
    for (const r of s.roofs) {
      r.x -= s.speed * dt;
      r.lanternX -= s.speed * dt;
    }
    for (const c of s.coins) {
      c.x -= s.speed * dt;
    }
    s.roofs = s.roofs.filter((r) => r.x + r.w > -60);
    s.coins = s.coins.filter((c) => c.x > -40 && !c.taken);
    while (s.roofs.length > 0 && s.roofs[s.roofs.length - 1].x + s.roofs[s.roofs.length - 1].w < s.w * 1.6) {
      spawnNextRoof();
    }

    // Roof landing
    s.onGround = false;
    for (const r of s.roofs) {
      if (s.playerX + s.playerR * 0.6 > r.x && s.playerX - s.playerR * 0.6 < r.x + r.w) {
        if (s.playerVy >= 0 && prevBottom <= r.y + 10 && nextBottom >= r.y) {
          s.playerY = r.y - s.playerR;
          s.playerVy = 0;
          s.onGround = true;
          break;
        }
      }
      // Forgiving lantern/chimney hitbox (~20% smaller)
      if (r.hasLantern) {
        const lx = r.lanternX;
        const ly = r.y - 16;
        const dx = s.playerX - lx;
        const dy = s.playerY - ly;
        if (dx * dx + dy * dy < Math.pow(s.playerR * 0.78 + 9, 2)) {
          triggerGameOver();
          return;
        }
      }
    }

    // Collect coins
    for (const c of s.coins) {
      if (c.taken) continue;
      const dx = s.playerX - c.x;
      const dy = s.playerY - c.y;
      if (dx * dx + dy * dy < Math.pow(s.playerR + 12, 2)) {
        c.taken = true;
        s.coinScore += 5;
        sound.coin();
        hapticMedium();
      }
    }

    if (s.playerY - s.playerR > s.h + 24) {
      triggerGameOver();
      return;
    }

    setScore(Math.min(999_999, Math.floor(s.distScore + s.coinScore)));

    // Render
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Dusk sky gradient
    const grad = ctx.createLinearGradient(0, 0, 0, s.h);
    grad.addColorStop(0, '#4E396D');
    grad.addColorStop(0.55, '#D47B6A');
    grad.addColorStop(1, '#FCE2AE');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, s.w, s.h);

    // Moon
    ctx.fillStyle = '#FFF5CC';
    ctx.beginPath();
    ctx.arc(s.w - 56, 56, 22, 0, Math.PI * 2);
    ctx.fill();

    // Parallax hills
    ctx.fillStyle = '#735D82';
    ctx.beginPath();
    ctx.moveTo(0, s.h);
    for (let x = 0; x <= s.w + 40; x += 40) {
      const y = s.h * 0.72 + Math.sin((x + s.bgOffset * 0.15) * 0.014) * 26;
      ctx.lineTo(x, y);
    }
    ctx.lineTo(s.w, s.h);
    ctx.closePath();
    ctx.fill();

    // Cottages
    for (const r of s.roofs) {
      // Wall
      ctx.fillStyle = r.wallColor;
      ctx.strokeStyle = OUTLINE;
      ctx.lineWidth = 2.2;
      ctx.fillRect(r.x + 8, r.y + 10, r.w - 16, s.h - r.y);
      ctx.strokeRect(r.x + 8, r.y + 10, r.w - 16, s.h - r.y);

      // Warm lit window
      if (r.w > 110) {
        ctx.fillStyle = '#FFD86B';
        ctx.fillRect(r.x + 28, r.y + 32, 24, 24);
        ctx.strokeRect(r.x + 28, r.y + 32, 24, 24);
      }

      // Roof ledge (2-tone cel shaded)
      ctx.fillStyle = r.roofColor;
      ctx.beginPath();
      ctx.roundRect(r.x, r.y, r.w, 16, 6);
      ctx.fill();
      ctx.stroke();

      // Chimney / lantern obstacle
      if (r.hasLantern) {
        ctx.fillStyle = '#B84A27';
        ctx.fillRect(r.lanternX - 10, r.y - 24, 20, 24);
        ctx.strokeRect(r.lanternX - 10, r.y - 24, 20, 24);
        ctx.fillStyle = '#FFE484';
        ctx.beginPath();
        ctx.arc(r.lanternX, r.y - 28, 7, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
    }

    // Coins
    for (const c of s.coins) {
      if (c.taken) continue;
      ctx.fillStyle = '#FFD23F';
      ctx.strokeStyle = OUTLINE;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(c.x, c.y, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#FFF7C2';
      ctx.beginPath();
      ctx.arc(c.x - 3, c.y - 3, 3, 0, Math.PI * 2);
      ctx.fill();
    }

    // Player fruit character (mango!)
    drawFruit(ctx, 10, s.playerX, s.playerY, s.playerR);
  }, !paused && !gameOver);

  return (
    <GameShell
      title="Cottage Hop"
      accent="#4E8238"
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
        onPointerDown={pressJump}
        onPointerUp={releaseJump}
        onPointerCancel={releaseJump}
      >
        <canvas ref={canvasRef} class="block h-full w-full" />
      </div>
    </GameShell>
  );
}
