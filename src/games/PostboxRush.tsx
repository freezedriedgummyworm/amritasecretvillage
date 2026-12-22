import { useCallback, useEffect, useRef, useState } from 'preact/hooks';
import { sound } from '../audio/soundEngine';
import { hapticMedium, hapticSuccess, hapticTap, hapticWarning } from '../utils/haptics';
import { GameShell } from './GameShell';
import { fitCanvas, useGameLoop } from './useGameLoop';
import type { GameProps, RunResult } from './types';

const INK = '#2d2424';
const PINK = '#E83E8C';
const PINK_DARK = '#B8236A';
const PINK_LIGHT = '#FF8FC0';

const T_LETTER = 0;
const T_GOLD = 1;
const T_MANGO = 2;
const T_SPAM = 3;
const T_ROTTEN = 4;

interface Item {
  on: boolean;
  t: number;
  x: number;
  y: number;
  vy: number;
  rot: number;
  vr: number;
  trail: number;
}
interface Part {
  on: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  max: number;
  size: number;
  color: string;
}
interface Pop {
  on: boolean;
  x: number;
  y: number;
  life: number;
  text: string;
  color: string;
}

interface State {
  w: number;
  h: number;
  u: number;
  px: number;
  targetX: number;
  pbW: number;
  pbH: number;
  items: Item[];
  parts: Part[];
  pops: Pop[];
  time: number;
  spawnT: number;
  lastHazard: boolean;
  lastX: number;
  score: number;
  hearts: number;
  streak: number;
  shake: number;
  flash: number;
  bounce: number;
  keyDir: number;
  ended: boolean;
  usingPointer: boolean;
}

function newState(w: number, h: number): State {
  const items: Item[] = [];
  for (let i = 0; i < 28; i++) items.push({ on: false, t: 0, x: 0, y: 0, vy: 0, rot: 0, vr: 0, trail: 0 });
  const parts: Part[] = [];
  for (let i = 0; i < 90; i++)
    parts.push({ on: false, x: 0, y: 0, vx: 0, vy: 0, life: 0, max: 1, size: 3, color: '#fff' });
  const pops: Pop[] = [];
  for (let i = 0; i < 8; i++) pops.push({ on: false, x: 0, y: 0, life: 0, text: '', color: '#fff' });
  const s: State = {
    w,
    h,
    u: 1,
    px: w / 2,
    targetX: w / 2,
    pbW: 80,
    pbH: 90,
    items,
    parts,
    pops,
    time: 0,
    spawnT: 0.6,
    lastHazard: false,
    lastX: w / 2,
    score: 0,
    hearts: 3,
    streak: 0,
    shake: 0,
    flash: 0,
    bounce: 0,
    keyDir: 0,
    ended: false,
    usingPointer: false,
  };
  layout(s, w, h);
  return s;
}

function layout(s: State, w: number, h: number) {
  const ratio = s.w > 0 ? w / s.w : 1;
  s.px *= ratio;
  s.targetX *= ratio;
  s.w = w;
  s.h = h;
  s.u = Math.max(0.7, Math.min(1.35, Math.min(w / 360, h / 600)));
  s.pbW = 78 * s.u;
  s.pbH = 92 * s.u;
}

function mult(streak: number): number {
  return streak >= 20 ? 3 : streak >= 10 ? 2 : 1;
}

function spawnPart(s: State, x: number, y: number, vx: number, vy: number, life: number, size: number, color: string) {
  for (let i = 0; i < s.parts.length; i++) {
    const p = s.parts[i];
    if (!p.on) {
      p.on = true;
      p.x = x;
      p.y = y;
      p.vx = vx;
      p.vy = vy;
      p.life = life;
      p.max = life;
      p.size = size;
      p.color = color;
      return;
    }
  }
}
function burst(s: State, x: number, y: number, n: number, color: string, spd: number) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2;
    const v = spd * (0.4 + Math.random() * 0.8);
    spawnPart(s, x, y, Math.cos(a) * v, Math.sin(a) * v - spd * 0.3, 0.4 + Math.random() * 0.3, (2 + Math.random() * 2.5) * s.u, color);
  }
}
function addPop(s: State, x: number, y: number, text: string, color: string) {
  for (let i = 0; i < s.pops.length; i++) {
    const p = s.pops[i];
    if (!p.on) {
      p.on = true;
      p.x = x;
      p.y = y;
      p.life = 0.8;
      p.text = text;
      p.color = color;
      return;
    }
  }
}

function spawnItem(s: State) {
  const diff = Math.min(1, s.time / 100);
  let hazard = Math.random() < 0.12 + 0.24 * diff;
  if (s.lastHazard) hazard = false; // never two hazards in a row: always a safe option
  let t: number;
  if (hazard) t = Math.random() < 0.5 ? T_SPAM : T_ROTTEN;
  else {
    const r = Math.random();
    t = r < 0.1 ? T_GOLD : r < 0.34 ? T_MANGO : T_LETTER;
  }
  s.lastHazard = hazard;
  const margin = 28 * s.u;
  // keep successive items reachable: limit lateral jump relative to previous spawn
  const maxJump = s.w * 0.7;
  const lo = Math.max(margin, s.lastX - maxJump);
  const hi = Math.min(s.w - margin, s.lastX + maxJump);
  const x = lo + Math.random() * Math.max(1, hi - lo);
  s.lastX = x;
  for (let i = 0; i < s.items.length; i++) {
    const it = s.items[i];
    if (!it.on) {
      it.on = true;
      it.t = t;
      it.x = x;
      it.y = -30 * s.u;
      it.vy = s.h * (0.27 + 0.4 * diff) * (0.92 + Math.random() * 0.16);
      it.rot = (Math.random() - 0.5) * 0.6;
      it.vr = (Math.random() - 0.5) * (hazard ? 2.4 : 1.4);
      it.trail = 0;
      return;
    }
  }
}

function rr(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function drawEnvelope(ctx: CanvasRenderingContext2D, u: number, base: string, dark: string, flap: string) {
  const w = 34 * u;
  const h = 24 * u;
  ctx.lineWidth = 2;
  ctx.strokeStyle = INK;
  ctx.lineJoin = 'round';
  rr(ctx, -w / 2, -h / 2, w, h, 3 * u);
  ctx.fillStyle = base;
  ctx.fill();
  ctx.stroke();
  // shade bottom
  ctx.save();
  rr(ctx, -w / 2, -h / 2, w, h, 3 * u);
  ctx.clip();
  ctx.fillStyle = dark;
  ctx.fillRect(-w / 2, h * 0.2, w, h);
  ctx.restore();
  rr(ctx, -w / 2, -h / 2, w, h, 3 * u);
  ctx.stroke();
  // flap
  ctx.beginPath();
  ctx.moveTo(-w / 2, -h / 2);
  ctx.lineTo(0, h * 0.12);
  ctx.lineTo(w / 2, -h / 2);
  ctx.fillStyle = flap;
  ctx.fill();
  ctx.stroke();
}

function drawItem(ctx: CanvasRenderingContext2D, it: Item, u: number, time: number) {
  ctx.save();
  ctx.translate(it.x, it.y);
  ctx.rotate(it.rot);
  ctx.lineWidth = 2;
  ctx.strokeStyle = INK;
  if (it.t === T_LETTER) {
    drawEnvelope(ctx, u, '#FFF6E0', '#EBD9A8', '#FFFDF2');
    ctx.beginPath();
    ctx.arc(0, 2 * u, 3 * u, 0, 6.3);
    ctx.fillStyle = PINK;
    ctx.fill();
    ctx.lineWidth = 1.2;
    ctx.stroke();
  } else if (it.t === T_GOLD) {
    ctx.shadowColor = '#FFD54A';
    ctx.shadowBlur = 10 * u;
    drawEnvelope(ctx, u * 1.12, '#FFD54A', '#D9A21B', '#FFE88A');
    ctx.shadowBlur = 0;
    // crown
    ctx.beginPath();
    const c = 8 * u;
    ctx.moveTo(-c, 3 * u);
    ctx.lineTo(-c, -4 * u);
    ctx.lineTo(-c / 2, 0);
    ctx.lineTo(0, -6 * u);
    ctx.lineTo(c / 2, 0);
    ctx.lineTo(c, -4 * u);
    ctx.lineTo(c, 3 * u);
    ctx.closePath();
    ctx.fillStyle = '#FFF2B0';
    ctx.fill();
    ctx.lineWidth = 1.4;
    ctx.stroke();
    const tw = 0.5 + 0.5 * Math.sin(time * 9 + it.x);
    ctx.fillStyle = `rgba(255,255,255,${0.5 + tw * 0.5})`;
    ctx.fillRect(-16 * u, -12 * u, 3 * u, 3 * u);
  } else if (it.t === T_MANGO) {
    ctx.beginPath();
    ctx.ellipse(0, 0, 14 * u, 17 * u, 0.5, 0, 6.3);
    ctx.fillStyle = '#FFB02E';
    ctx.fill();
    ctx.stroke();
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(0, 0, 14 * u, 17 * u, 0.5, 0, 6.3);
    ctx.clip();
    ctx.fillStyle = '#E8782A';
    ctx.beginPath();
    ctx.ellipse(6 * u, 6 * u, 14 * u, 17 * u, 0.5, 0, 6.3);
    ctx.fill();
    ctx.restore();
    ctx.beginPath();
    ctx.ellipse(0, 0, 14 * u, 17 * u, 0.5, 0, 6.3);
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.7)';
    ctx.beginPath();
    ctx.ellipse(-5 * u, -6 * u, 2.5 * u, 4 * u, 0.5, 0, 6.3);
    ctx.fill();
    // leaf
    ctx.beginPath();
    ctx.moveTo(-1 * u, -15 * u);
    ctx.quadraticCurveTo(8 * u, -26 * u, 15 * u, -16 * u);
    ctx.quadraticCurveTo(6 * u, -12 * u, -1 * u, -15 * u);
    ctx.fillStyle = '#4E8238';
    ctx.fill();
    ctx.lineWidth = 1.6;
    ctx.stroke();
  } else if (it.t === T_SPAM) {
    drawEnvelope(ctx, u, '#B9C2A6', '#8D987B', '#A4AE92');
    ctx.lineWidth = 2.4;
    ctx.strokeStyle = '#B3261E';
    ctx.beginPath();
    ctx.moveTo(-8 * u, -1 * u);
    ctx.lineTo(8 * u, 7 * u);
    ctx.moveTo(8 * u, -1 * u);
    ctx.lineTo(-8 * u, 7 * u);
    ctx.stroke();
    // angry spikes
    ctx.strokeStyle = INK;
    ctx.fillStyle = '#B3261E';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    for (let i = 0; i < 5; i++) {
      const x = (-12 + i * 6) * u;
      ctx.moveTo(x - 3 * u, -12 * u);
      ctx.lineTo(x, -18 * u);
      ctx.lineTo(x + 3 * u, -12 * u);
    }
    ctx.fill();
    ctx.stroke();
  } else {
    // rotten fruit
    ctx.beginPath();
    ctx.arc(0, 0, 15 * u, 0, 6.3);
    ctx.fillStyle = '#7A8F2E';
    ctx.fill();
    ctx.stroke();
    ctx.save();
    ctx.beginPath();
    ctx.arc(0, 0, 15 * u, 0, 6.3);
    ctx.clip();
    ctx.fillStyle = '#5B4A2A';
    ctx.beginPath();
    ctx.arc(6 * u, 6 * u, 15 * u, 0, 6.3);
    ctx.fill();
    ctx.fillStyle = '#3F3320';
    ctx.beginPath();
    ctx.arc(-4 * u, 5 * u, 4 * u, 0, 6.3);
    ctx.arc(7 * u, -3 * u, 3 * u, 0, 6.3);
    ctx.fill();
    ctx.restore();
    ctx.beginPath();
    ctx.arc(0, 0, 15 * u, 0, 6.3);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, -14 * u);
    ctx.lineTo(2 * u, -22 * u);
    ctx.stroke();
    // X eyes
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-8 * u, -5 * u);
    ctx.lineTo(-3 * u, 0);
    ctx.moveTo(-3 * u, -5 * u);
    ctx.lineTo(-8 * u, 0);
    ctx.moveTo(3 * u, -5 * u);
    ctx.lineTo(8 * u, 0);
    ctx.moveTo(8 * u, -5 * u);
    ctx.lineTo(3 * u, 0);
    ctx.stroke();
    // stink lines
    ctx.strokeStyle = '#6E9B2E';
    ctx.lineWidth = 1.5;
    const w = Math.sin(time * 8 + it.x) * 2 * u;
    ctx.beginPath();
    ctx.moveTo(-18 * u, -4 * u);
    ctx.quadraticCurveTo(-22 * u + w, -10 * u, -18 * u, -16 * u);
    ctx.moveTo(18 * u, -4 * u);
    ctx.quadraticCurveTo(22 * u - w, -10 * u, 18 * u, -16 * u);
    ctx.stroke();
  }
  ctx.restore();
}

function drawPostbox(ctx: CanvasRenderingContext2D, s: State, fever: number) {
  const bw = s.pbW;
  const bh = s.pbH;
  const x = s.px;
  const sq = Math.sin(s.bounce * 14) * s.bounce * 0.18;
  const base = s.h - 14 * s.u;
  ctx.save();
  ctx.translate(x, base);
  ctx.scale(1 + sq, 1 - sq);
  ctx.lineWidth = 2;
  ctx.strokeStyle = INK;
  ctx.lineJoin = 'round';
  if (fever > 1) {
    ctx.shadowColor = fever > 2 ? '#FFD54A' : '#FF9AD0';
    ctx.shadowBlur = 22 * s.u;
  }
  // shadow
  ctx.shadowBlur = fever > 1 ? ctx.shadowBlur : 0;
  // plinth
  const pw = bw * 0.86;
  rr(ctx, -pw / 2, -bh * 0.14, pw, bh * 0.14, 3);
  ctx.fillStyle = PINK_DARK;
  ctx.fill();
  ctx.stroke();
  // body
  const bx = -bw * 0.42;
  const bwid = bw * 0.84;
  const top = -bh;
  ctx.beginPath();
  ctx.moveTo(bx, -bh * 0.14);
  ctx.lineTo(bx, top + bh * 0.22);
  ctx.quadraticCurveTo(bx, top, 0, top);
  ctx.quadraticCurveTo(bx + bwid, top, bx + bwid, top + bh * 0.22);
  ctx.lineTo(bx + bwid, -bh * 0.14);
  ctx.closePath();
  ctx.fillStyle = PINK;
  ctx.fill();
  ctx.shadowBlur = 0;
  // dark shade on right
  ctx.save();
  ctx.clip();
  ctx.fillStyle = PINK_DARK;
  ctx.fillRect(bx + bwid * 0.68, top, bwid, bh);
  ctx.restore();
  ctx.beginPath();
  ctx.moveTo(bx, -bh * 0.14);
  ctx.lineTo(bx, top + bh * 0.22);
  ctx.quadraticCurveTo(bx, top, 0, top);
  ctx.quadraticCurveTo(bx + bwid, top, bx + bwid, top + bh * 0.22);
  ctx.lineTo(bx + bwid, -bh * 0.14);
  ctx.closePath();
  ctx.stroke();
  // highlight
  rr(ctx, bx + bwid * 0.1, top + bh * 0.2, bwid * 0.1, bh * 0.45, 3);
  ctx.fillStyle = PINK_LIGHT;
  ctx.fill();
  // cap band
  rr(ctx, bx - 3, top + bh * 0.2, bwid + 6, bh * 0.1, 3);
  ctx.fillStyle = PINK_DARK;
  ctx.fill();
  ctx.stroke();
  // slot (mouth)
  rr(ctx, -bwid * 0.32, top + bh * 0.36, bwid * 0.64, bh * 0.1, 4);
  ctx.fillStyle = INK;
  ctx.fill();
  // plaque
  rr(ctx, -bwid * 0.22, top + bh * 0.54, bwid * 0.44, bh * 0.16, 3);
  ctx.fillStyle = '#FFF6E0';
  ctx.fill();
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.restore();
}

export function PostboxRush(props: GameProps) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const ctxRef = useRef<CanvasRenderingContext2D | null>(null);
  const sRef = useRef<State>(newState(360, 600));
  const unlockedRef = useRef(false);
  const mountedRef = useRef(true);
  const propsRef = useRef(props);
  propsRef.current = props;

  const [score, setScore] = useState(0);
  const [hearts, setHearts] = useState(3);
  const [streak, setStreak] = useState(0);
  const [paused, setPaused] = useState(false);
  const [gameOver, setGameOver] = useState<null | { result: RunResult | 'saving' }>(null);
  const [finalScore, setFinalScore] = useState(0);

  const draw = useCallback(() => {
    const ctx = ctxRef.current;
    const s = sRef.current;
    if (!ctx) return;
    const { w, h, u } = s;
    const m = mult(s.streak);
    ctx.save();
    if (s.shake > 0) {
      const a = s.shake * 14 * u;
      ctx.translate((Math.random() - 0.5) * a, (Math.random() - 0.5) * a);
    }
    // dusk sky
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#F7A072');
    g.addColorStop(0.6, '#FFD59A');
    g.addColorStop(1, '#FFF6E0');
    ctx.fillStyle = g;
    ctx.fillRect(-20, -20, w + 40, h + 40);
    // sun
    ctx.beginPath();
    ctx.arc(w * 0.78, h * 0.2, 34 * u, 0, 6.3);
    ctx.fillStyle = '#FFE9A8';
    ctx.fill();
    // hills
    ctx.fillStyle = '#9CC46B';
    ctx.beginPath();
    ctx.moveTo(0, h);
    ctx.lineTo(0, h * 0.8);
    ctx.quadraticCurveTo(w * 0.3, h * 0.7, w * 0.55, h * 0.8);
    ctx.quadraticCurveTo(w * 0.8, h * 0.88, w, h * 0.76);
    ctx.lineTo(w, h);
    ctx.fill();
    ctx.fillStyle = '#6FA04A';
    ctx.beginPath();
    ctx.moveTo(0, h);
    ctx.lineTo(0, h * 0.9);
    ctx.quadraticCurveTo(w * 0.4, h * 0.82, w * 0.7, h * 0.92);
    ctx.quadraticCurveTo(w * 0.9, h * 0.96, w, h * 0.9);
    ctx.lineTo(w, h);
    ctx.fill();
    // fever glow
    if (m > 1) {
      const pulse = 0.5 + 0.5 * Math.sin(s.time * 6);
      const col = m >= 3 ? '255,213,74' : '255,143,192';
      const gg = ctx.createRadialGradient(w / 2, h / 2, h * 0.2, w / 2, h / 2, h * 0.75);
      gg.addColorStop(0, `rgba(${col},0)`);
      gg.addColorStop(1, `rgba(${col},${0.3 + pulse * 0.25})`);
      ctx.fillStyle = gg;
      ctx.fillRect(0, 0, w, h);
    }
    // items
    for (let i = 0; i < s.items.length; i++) if (s.items[i].on) drawItem(ctx, s.items[i], u, s.time);
    drawPostbox(ctx, s, m);
    // particles
    for (let i = 0; i < s.parts.length; i++) {
      const p = s.parts[i];
      if (!p.on) continue;
      ctx.globalAlpha = Math.max(0, p.life / p.max);
      ctx.fillStyle = p.color;
      ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
    }
    ctx.globalAlpha = 1;
    // pops
    ctx.font = `900 ${Math.round(16 * u)}px system-ui, sans-serif`;
    ctx.textAlign = 'center';
    ctx.lineWidth = 3;
    ctx.strokeStyle = INK;
    for (let i = 0; i < s.pops.length; i++) {
      const p = s.pops[i];
      if (!p.on) continue;
      ctx.globalAlpha = Math.min(1, p.life * 2);
      ctx.strokeText(p.text, p.x, p.y);
      ctx.fillStyle = p.color;
      ctx.fillText(p.text, p.x, p.y);
    }
    ctx.globalAlpha = 1;
    // fever banner
    if (m > 1) {
      ctx.font = `900 ${Math.round(22 * u)}px system-ui, sans-serif`;
      const txt = `${m}x FEVER!`;
      const bob = Math.sin(s.time * 8) * 2 * u;
      ctx.lineWidth = 4;
      ctx.strokeText(txt, w / 2, 40 * u + bob);
      ctx.fillStyle = m >= 3 ? '#FFD54A' : '#FF8FC0';
      ctx.fillText(txt, w / 2, 40 * u + bob);
    }
    if (s.flash > 0) {
      ctx.fillStyle = `rgba(200,30,40,${s.flash * 0.35})`;
      ctx.fillRect(-20, -20, w + 40, h + 40);
    }
    ctx.restore();
  }, []);

  const resize = useCallback(() => {
    const wrap = wrapRef.current;
    const canvas = canvasRef.current;
    if (!wrap || !canvas) return;
    const w = Math.max(100, wrap.clientWidth);
    const h = Math.max(100, wrap.clientHeight);
    ctxRef.current = fitCanvas(canvas, w, h);
    layout(sRef.current, w, h);
    draw();
  }, [draw]);

  useEffect(() => {
    mountedRef.current = true;
    resize();
    const ro = new ResizeObserver(resize);
    if (wrapRef.current) ro.observe(wrapRef.current);
    return () => {
      mountedRef.current = false;
      ro.disconnect();
    };
  }, [resize]);

  const endGame = useCallback(() => {
    const s = sRef.current;
    if (s.ended) return;
    s.ended = true;
    const final = Math.max(0, Math.min(999999, Math.floor(s.score)));
    setFinalScore(final);
    setGameOver({ result: 'saving' });
    sound.locked();
    propsRef.current
      .onGameOver(final)
      .then((r) => {
        if (mountedRef.current) setGameOver({ result: r });
      })
      .catch(() => {
        if (mountedRef.current)
          setGameOver({
            result: { best: propsRef.current.personalBest, isNewBest: false, coinsEarned: 0, saveFailed: true },
          });
      });
  }, []);

  const step = useCallback(
    (dt: number) => {
      const s = sRef.current;
      if (s.ended) return;
      s.time += dt;
      const diff = Math.min(1, s.time / 100);
      // movement
      if (s.keyDir !== 0) {
        s.targetX += s.keyDir * s.w * 1.1 * dt;
        s.targetX = Math.max(s.pbW / 2, Math.min(s.w - s.pbW / 2, s.targetX));
      }
      const k = 1 - Math.exp(-18 * dt);
      s.px += (s.targetX - s.px) * k;
      // spawn
      s.spawnT -= dt;
      if (s.spawnT <= 0) {
        const interval = Math.max(0.4, 0.95 - 0.55 * diff);
        s.spawnT += interval * (0.85 + Math.random() * 0.3);
        spawnItem(s);
      }
      // items
      const top = s.h - 14 * s.u - s.pbH;
      const halfW = s.pbW * 0.42;
      let heartsChanged = false;
      let streakChanged = false;
      for (let i = 0; i < s.items.length; i++) {
        const it = s.items[i];
        if (!it.on) continue;
        it.y += it.vy * dt;
        it.rot += it.vr * dt;
        if (it.t === T_GOLD) {
          it.trail -= dt;
          if (it.trail <= 0) {
            it.trail = 0.035;
            spawnPart(s, it.x + (Math.random() - 0.5) * 14 * s.u, it.y - 6 * s.u, (Math.random() - 0.5) * 20, -10, 0.45, 3 * s.u, Math.random() < 0.5 ? '#FFD54A' : '#FFF2B0');
          }
        }
        const r = 14 * s.u;
        if (it.y + r >= top && it.y - r <= top + s.pbH * 0.5 && Math.abs(it.x - s.px) < halfW + r * 0.4) {
          it.on = false;
          s.bounce = 1;
          const hazard = it.t >= T_SPAM;
          if (hazard) {
            s.hearts -= 1;
            s.streak = 0;
            s.shake = 1;
            s.flash = 1;
            heartsChanged = true;
            streakChanged = true;
            burst(s, it.x, top, 14, '#7A8F2E', 160 * s.u);
            addPop(s, it.x, top - 20 * s.u, '-1 ♥', '#FF6B6B');
            sound.thud();
            hapticWarning();
          } else {
            const base = it.t === T_GOLD ? 50 : it.t === T_MANGO ? 25 : 10;
            const m0 = mult(s.streak);
            s.streak += 1;
            const m = mult(s.streak);
            const pts = base * m;
            s.score = Math.min(999999, s.score + pts);
            streakChanged = true;
            addPop(s, it.x, top - 20 * s.u, `+${pts}`, it.t === T_GOLD ? '#FFD54A' : '#FFF6E0');
            burst(s, it.x, top, it.t === T_GOLD ? 16 : 8, it.t === T_GOLD ? '#FFD54A' : it.t === T_MANGO ? '#FFB02E' : '#FFF6E0', 130 * s.u);
            if (m > m0) {
              sound.claimFanfare();
              hapticSuccess();
            } else if (s.streak % 5 === 0) {
              sound.combo(s.streak / 5);
              hapticMedium();
            } else if (it.t === T_GOLD || it.t === T_MANGO) {
              sound.coin();
              hapticTap();
            } else {
              sound.pop();
              hapticTap();
            }
          }
        } else if (it.y > s.h + 40 * s.u) {
          it.on = false;
        }
      }
      // fx
      for (let i = 0; i < s.parts.length; i++) {
        const p = s.parts[i];
        if (!p.on) continue;
        p.life -= dt;
        if (p.life <= 0) {
          p.on = false;
          continue;
        }
        p.vy += 420 * s.u * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
      }
      for (let i = 0; i < s.pops.length; i++) {
        const p = s.pops[i];
        if (!p.on) continue;
        p.life -= dt;
        p.y -= 40 * s.u * dt;
        if (p.life <= 0) p.on = false;
      }
      s.shake = Math.max(0, s.shake - dt * 3);
      s.flash = Math.max(0, s.flash - dt * 2.5);
      s.bounce = Math.max(0, s.bounce - dt * 4);

      draw();
      const sc = Math.floor(s.score);
      setScore((p) => (p === sc ? p : sc));
      if (heartsChanged) setHearts(Math.max(0, s.hearts));
      if (streakChanged) setStreak(s.streak);
      if (s.hearts <= 0) endGame();
    },
    [draw, endGame],
  );

  useGameLoop(step, !paused && !gameOver);

  // keyboard
  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft') sRef.current.keyDir = -1;
      else if (e.key === 'ArrowRight') sRef.current.keyDir = 1;
      else return;
      e.preventDefault();
    };
    const up = (e: KeyboardEvent) => {
      const s = sRef.current;
      if ((e.key === 'ArrowLeft' && s.keyDir < 0) || (e.key === 'ArrowRight' && s.keyDir > 0)) s.keyDir = 0;
    };
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    return () => {
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
    };
  }, []);

  const movePointer = (e: PointerEvent) => {
    const s = sRef.current;
    const rect = wrapRef.current?.getBoundingClientRect();
    if (!rect) return;
    s.targetX = Math.max(s.pbW / 2, Math.min(s.w - s.pbW / 2, e.clientX - rect.left));
  };
  const onPointerDown = (e: PointerEvent) => {
    if (!unlockedRef.current) {
      unlockedRef.current = true;
      sound.unlock();
    }
    sRef.current.usingPointer = true;
    try {
      (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    } catch {
      /* ignore */
    }
    movePointer(e);
  };
  const onPointerMove = (e: PointerEvent) => {
    if (e.pressure > 0 || e.buttons > 0 || e.pointerType === 'touch') movePointer(e);
  };

  const replay = () => {
    const s = sRef.current;
    const fresh = newState(s.w, s.h);
    sRef.current = fresh;
    setScore(0);
    setHearts(3);
    setStreak(0);
    setPaused(false);
    setGameOver(null);
    draw();
  };

  const m = mult(streak);
  const hud = (
    <div class="flex items-center gap-1">
      <span class="rounded-full border-2 border-[#2d2424] bg-white px-2 py-0.5 text-[12px] font-black" aria-label={`${hearts} hearts`}>
        {'♥'.repeat(Math.max(0, hearts))}
        <span class="opacity-25">{'♥'.repeat(Math.max(0, 3 - hearts))}</span>
      </span>
      {streak >= 5 && (
        <span
          class="rounded-full border-2 border-[#2d2424] px-2 py-0.5 text-[11px] font-black"
          style={{ background: m >= 3 ? '#FFD54A' : m === 2 ? '#FF8FC0' : '#FFF6E0' }}
        >
          {streak}🔥{m > 1 ? ` ${m}x` : ''}
        </span>
      )}
    </div>
  );

  return (
    <GameShell
      title="Postbox Rush"
      accent="#E83E8C"
      score={score}
      personalBest={props.personalBest}
      hud={hud}
      paused={paused}
      onTogglePause={() => setPaused((p) => !p)}
      onExit={props.onExit}
      onQuitAndSave={endGame}
      gameOver={gameOver}
      finalScore={finalScore}
      onReplay={replay}
    >
      <div
        ref={wrapRef}
        class="absolute inset-0"
        style={{ touchAction: 'none' }}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
      >
        <canvas ref={canvasRef} class="block" />
      </div>
    </GameShell>
  );
}
