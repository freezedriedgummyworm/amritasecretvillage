import { getPalette } from '../data/fruits';

/** Shared canvas-drawn, cel-shaded fruit sprites (no raster assets). Tier index 0..10. */
export const OUTLINE = '#2d2424';

interface TierDef {
  name: string;
  palette: string;
  kind: string;
  base?: string;
}

export const TIER_DEFS: TierDef[] = [
  { name: 'Cherry', palette: 'ruby', kind: 'cherry' },
  { name: 'Strawberry', palette: 'crimson', kind: 'strawberry' },
  { name: 'Grapes', palette: 'violet', kind: 'grapes' },
  { name: 'Lemon', palette: 'citrus', kind: 'lemon' },
  { name: 'Orange', palette: 'sunset-orange', kind: 'orange' },
  { name: 'Apple', palette: 'scarlet', kind: 'apple' },
  { name: 'Pear', palette: 'pear-glow', kind: 'pear' },
  { name: 'Peach', palette: 'peach-blush', kind: 'peach' },
  { name: 'Pineapple', palette: 'sunflower', kind: 'pineapple' },
  { name: 'Watermelon', palette: 'watermelon', kind: 'watermelon' },
  { name: 'Mango', palette: 'golden', kind: 'mango' },
];

/** Sprite canvas size and the body radius inside it. */
export const SPRITE = 128;
export const BODY_R = 46;

const cache: (HTMLCanvasElement | null)[] = [];

export function tierColors(tier: number) {
  const d = TIER_DEFS[Math.max(0, Math.min(TIER_DEFS.length - 1, tier))];
  return getPalette(d.palette);
}

export function getSprite(tier: number): HTMLCanvasElement {
  const t = Math.max(0, Math.min(TIER_DEFS.length - 1, tier));
  let c = cache[t];
  if (!c) {
    c = makeSprite(t);
    cache[t] = c;
  }
  return c;
}

/** Draw sprite so the fruit BODY has radius r, centred on (x,y). */
export function drawFruit(ctx: CanvasRenderingContext2D, tier: number, x: number, y: number, r: number): void {
  const s = (r * SPRITE) / (BODY_R * 2);
  ctx.drawImage(getSprite(tier), x - s / 2 - 0, y - s / 2 - (r * 4) / BODY_R, s, s);
}

function leaf(ctx: CanvasRenderingContext2D, x: number, y: number, rot: number, len = 22) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(len * 0.5, -len * 0.5, len, 0);
  ctx.quadraticCurveTo(len * 0.5, len * 0.4, 0, 0);
  ctx.fillStyle = '#5EA848';
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(2, 0);
  ctx.quadraticCurveTo(len * 0.5, -len * 0.12, len * 0.85, 0);
  ctx.strokeStyle = '#3F7F35';
  ctx.lineWidth = 1.6;
  ctx.stroke();
  ctx.restore();
}

function stem(ctx: CanvasRenderingContext2D, x: number, y: number, dx: number, dy: number) {
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.quadraticCurveTo(x + dx * 0.2, y + dy * 0.7, x + dx, y + dy);
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 8;
  ctx.lineCap = 'round';
  ctx.stroke();
  ctx.strokeStyle = '#7A5230';
  ctx.lineWidth = 4;
  ctx.stroke();
  ctx.restore();
}

function makeSprite(tier: number): HTMLCanvasElement {
  const def = TIER_DEFS[tier];
  const p = getPalette(def.palette);
  const c = document.createElement('canvas');
  c.width = SPRITE;
  c.height = SPRITE;
  const ctx = c.getContext('2d')!;
  const cx = SPRITE / 2;
  const cy = SPRITE / 2 + 4;
  const R = BODY_R;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.lineWidth = 4;
  ctx.strokeStyle = OUTLINE;

  let rx = R;
  let ry = R;
  if (def.kind === 'lemon') {
    rx = R + 3;
    ry = R - 8;
  }

  // --- behind-body decorations ---
  if (def.kind === 'pineapple') {
    ctx.beginPath();
    ctx.moveTo(cx - 18, cy - R + 8);
    ctx.lineTo(cx - 22, cy - R - 16);
    ctx.lineTo(cx - 9, cy - R - 2);
    ctx.lineTo(cx, cy - R - 24);
    ctx.lineTo(cx + 9, cy - R - 2);
    ctx.lineTo(cx + 22, cy - R - 16);
    ctx.lineTo(cx + 18, cy - R + 8);
    ctx.closePath();
    ctx.fillStyle = '#5EA848';
    ctx.fill();
    ctx.stroke();
  }
  if (def.kind === 'watermelon') {
    ctx.beginPath();
    ctx.arc(cx, cy, R + 2, 0, Math.PI * 2);
    ctx.fillStyle = '#46994A';
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx, cy, R - 6, 0, Math.PI * 2);
    ctx.fillStyle = '#E8F5DF';
    ctx.fill();
    rx = R - 9;
    ry = R - 9;
  }

  const bodyPath = (ox = 0, oy = 0, k = 1) => {
    ctx.beginPath();
    ctx.ellipse(cx + ox, cy + oy, rx * k, ry * k, 0, 0, Math.PI * 2);
  };

  // --- 2-tone body ---
  bodyPath();
  ctx.fillStyle = p.shade;
  ctx.fill();
  ctx.save();
  bodyPath();
  ctx.clip();
  bodyPath(-7, -8, 0.96);
  ctx.fillStyle = p.fill;
  ctx.fill();
  ctx.restore();
  bodyPath();
  ctx.stroke();

  // --- kind details ---
  switch (def.kind) {
    case 'cherry':
      stem(ctx, cx, cy - R + 4, 12, -26);
      leaf(ctx, cx + 10, cy - R - 18, -0.5, 22);
      break;
    case 'strawberry': {
      ctx.fillStyle = p.highlight;
      for (const [sx, sy] of [[-26, -8], [26, -6], [-18, 22], [18, 22], [0, 32], [-30, 10], [30, 12]]) {
        ctx.beginPath();
        ctx.ellipse(cx + sx, cy + sy, 2.6, 3.4, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.beginPath();
      ctx.moveTo(cx - 26, cy - R + 14);
      ctx.lineTo(cx - 14, cy - R - 2);
      ctx.lineTo(cx - 4, cy - R + 10);
      ctx.lineTo(cx + 6, cy - R - 4);
      ctx.lineTo(cx + 16, cy - R + 10);
      ctx.lineTo(cx + 28, cy - R + 2);
      ctx.lineTo(cx + 22, cy - R + 18);
      ctx.lineTo(cx - 20, cy - R + 18);
      ctx.closePath();
      ctx.fillStyle = '#56A94A';
      ctx.fill();
      ctx.stroke();
      break;
    }
    case 'grapes': {
      ctx.strokeStyle = p.stroke;
      ctx.globalAlpha = 0.45;
      ctx.lineWidth = 2.5;
      for (const [gx, gy] of [[-22, -4], [0, -4], [22, -4], [-11, 18], [11, 18], [0, 38]]) {
        ctx.beginPath();
        ctx.arc(cx + gx, cy + gy - 6, 14, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
      ctx.strokeStyle = OUTLINE;
      ctx.lineWidth = 4;
      stem(ctx, cx, cy - R + 4, 4, -18);
      leaf(ctx, cx + 4, cy - R - 12, -0.3, 24);
      break;
    }
    case 'lemon':
      ctx.beginPath();
      ctx.arc(cx + rx + 1, cy - 2, 6, -Math.PI / 2, Math.PI / 2);
      ctx.fillStyle = p.fill;
      ctx.fill();
      ctx.stroke();
      leaf(ctx, cx - 4, cy - ry + 2, -0.7, 22);
      break;
    case 'orange':
      stem(ctx, cx, cy - R + 3, 0, -10);
      leaf(ctx, cx + 3, cy - R - 4, -0.4, 24);
      ctx.fillStyle = p.highlight;
      for (const [sx, sy] of [[22, -12], [28, 8], [-30, 14], [14, 30]]) {
        ctx.beginPath();
        ctx.arc(cx + sx, cy + sy, 1.8, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    case 'apple':
      stem(ctx, cx, cy - R + 6, 4, -16);
      leaf(ctx, cx + 6, cy - R - 6, -0.3, 24);
      break;
    case 'pear':
      stem(ctx, cx, cy - R + 4, 6, -16);
      leaf(ctx, cx + 6, cy - R - 4, -0.5, 22);
      break;
    case 'peach':
      ctx.beginPath();
      ctx.moveTo(cx + 2, cy - R + 6);
      ctx.quadraticCurveTo(cx + 16, cy, cx + 4, cy + R - 10);
      ctx.strokeStyle = p.shade;
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.strokeStyle = OUTLINE;
      ctx.lineWidth = 4;
      leaf(ctx, cx - 2, cy - R + 2, -2.6, 22);
      leaf(ctx, cx + 2, cy - R + 2, -0.5, 22);
      break;
    case 'pineapple':
      ctx.save();
      bodyPath();
      ctx.clip();
      ctx.strokeStyle = p.stroke;
      ctx.globalAlpha = 0.35;
      ctx.lineWidth = 2.5;
      for (let i = -3; i <= 3; i++) {
        ctx.beginPath();
        ctx.moveTo(cx + i * 16 - 50, cy - 50);
        ctx.lineTo(cx + i * 16 + 50, cy + 50);
        ctx.moveTo(cx + i * 16 + 50, cy - 50);
        ctx.lineTo(cx + i * 16 - 50, cy + 50);
        ctx.stroke();
      }
      ctx.restore();
      break;
    case 'watermelon':
      ctx.fillStyle = OUTLINE;
      for (const [sx, sy] of [[-26, -2], [26, -2], [-14, 26], [14, 26], [0, -22]]) {
        ctx.beginPath();
        ctx.ellipse(cx + sx, cy + sy, 2.4, 3.6, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    case 'mango':
      stem(ctx, cx, cy - R + 4, 8, -14);
      leaf(ctx, cx + 8, cy - R - 8, -0.4, 28);
      break;
  }

  // --- highlight ---
  ctx.save();
  ctx.translate(cx - 22, cy - 24);
  ctx.rotate(-0.7);
  ctx.beginPath();
  ctx.ellipse(0, 0, 10, 5, 0, 0, Math.PI * 2);
  ctx.fillStyle = p.highlight;
  ctx.globalAlpha = 0.9;
  ctx.fill();
  ctx.restore();
  ctx.beginPath();
  ctx.arc(cx - 8, cy - 33, 2.6, 0, Math.PI * 2);
  ctx.fillStyle = p.highlight;
  ctx.fill();

  // --- face ---
  const fy = cy + 6;
  ctx.fillStyle = OUTLINE;
  ctx.beginPath();
  ctx.arc(cx - 14, fy - 2, 4.2, 0, Math.PI * 2);
  ctx.arc(cx + 14, fy - 2, 4.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.beginPath();
  ctx.arc(cx - 12.8, fy - 3.4, 1.5, 0, Math.PI * 2);
  ctx.arc(cx + 15.2, fy - 3.4, 1.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,120,150,0.55)';
  ctx.beginPath();
  ctx.ellipse(cx - 23, fy + 6, 5.5, 3.2, 0, 0, Math.PI * 2);
  ctx.ellipse(cx + 23, fy + 6, 5.5, 3.2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(cx - 7, fy + 4);
  ctx.quadraticCurveTo(cx, fy + 12, cx + 7, fy + 4);
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 3.2;
  ctx.stroke();

  return c;
}
