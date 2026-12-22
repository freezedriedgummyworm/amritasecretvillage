import type { VillageWorldLayout } from '../data/worldLayout';

const TREE_PALETTES = [
  { main: '#69A84F', shade: '#4D8639', dot: '#FFB347' },
  { main: '#EE93AC', shade: '#CE6E89', dot: '#FFE4EE' },
  { main: '#F0B645', shade: '#CA8E25', dot: '#FFF0A8' },
  { main: '#E47D55', shade: '#BC5A36', dot: '#FFD39E' },
  { main: '#9C8AE0', shade: '#7965BE', dot: '#E2DBFF' },
];

/**
 * Pre-renders the entire static landscape (meadow, roads, stepping paths, and 280+ trees/props)
 * onto a single offscreen canvas bitmap once, eliminating SVG re-rasterization lag during zoom.
 */
export function renderStaticMapDataUrl(layout: VillageWorldLayout): string {
  if (typeof document === 'undefined') return '';
  const b = layout.bounds;
  const resScale = 0.4;
  const cw = Math.round(b.width * resScale);
  const ch = Math.round(b.height * resScale);

  const canvas = document.createElement('canvas');
  canvas.width = cw;
  canvas.height = ch;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  ctx.save();
  ctx.scale(resScale, resScale);
  ctx.translate(-b.minX, -b.minY);

  // 1. Meadow base + rolling contour patches
  const grad = ctx.createRadialGradient(0, 100, 120, 0, 100, b.width * 0.65);
  grad.addColorStop(0, '#A8CF80');
  grad.addColorStop(0.65, '#8DB567');
  grad.addColorStop(1, '#769E52');
  ctx.fillStyle = grad;
  ctx.fillRect(b.minX, b.minY, b.width, b.height);

  ctx.globalAlpha = 0.45;
  ctx.fillStyle = '#9BC472';
  ctx.beginPath();
  ctx.ellipse(-820, -220, 460, 260, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(820, 220, 460, 280, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.globalAlpha = 0.65;
  ctx.fillStyle = '#DFD3BC';
  ctx.strokeStyle = '#B8A382';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.ellipse(0, 520, 480, 420, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.globalAlpha = 1;

  // 2. Cobblestone Roads & Stepping Paths
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (const d of layout.roadPaths) {
    const p = new Path2D(d);
    ctx.strokeStyle = '#B39B78';
    ctx.lineWidth = 46;
    ctx.stroke(p);
    ctx.strokeStyle = '#EFE4CC';
    ctx.lineWidth = 34;
    ctx.stroke(p);
  }
  ctx.setLineDash([12, 12]);
  for (const d of layout.steppingPaths) {
    const p = new Path2D(d);
    ctx.strokeStyle = '#E8D8B5';
    ctx.lineWidth = 18;
    ctx.stroke(p);
  }
  ctx.setLineDash([]);

  // 3. Circular Village Square at (0, 0)
  ctx.fillStyle = 'rgba(45,36,36,0.14)';
  ctx.beginPath();
  ctx.ellipse(0, 5, 184, 126, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#E6DAC2';
  ctx.strokeStyle = '#8F7A5B';
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.ellipse(0, 0, 178, 120, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#F0E5CF';
  ctx.beginPath();
  ctx.ellipse(0, 0, 140, 94, 0, 0, Math.PI * 2);
  ctx.fill();

  // 4. Static Flora & Props
  for (const prop of layout.props) {
    ctx.save();
    ctx.translate(prop.x, prop.y);
    ctx.scale(prop.scale, prop.scale);

    if (prop.kind === 'tree') {
      const pal = TREE_PALETTES[prop.variant % TREE_PALETTES.length];
      ctx.fillStyle = 'rgba(45,36,36,0.22)';
      ctx.beginPath();
      ctx.ellipse(0, 3, 20, 8, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#8A5A36';
      ctx.strokeStyle = '#2d2424';
      ctx.lineWidth = 1.9;
      ctx.fillRect(-4, -22, 8, 24);
      ctx.strokeRect(-4, -22, 8, 24);

      ctx.fillStyle = pal.main;
      ctx.beginPath();
      ctx.arc(0, -34, 19, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = pal.shade;
      ctx.beginPath();
      ctx.arc(6, -30, 13, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = pal.dot;
      ctx.beginPath();
      ctx.arc(-8, -36, 3, 0, Math.PI * 2);
      ctx.arc(6, -42, 2.8, 0, Math.PI * 2);
      ctx.fill();
    } else if (prop.kind === 'pine') {
      ctx.fillStyle = '#734B2D';
      ctx.strokeStyle = '#2d2424';
      ctx.lineWidth = 1.7;
      ctx.fillRect(-3, -10, 6, 12);

      ctx.fillStyle = '#3F7048';
      ctx.beginPath();
      ctx.moveTo(-17, -10);
      ctx.lineTo(0, -48);
      ctx.lineTo(17, -10);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (prop.kind === 'bush') {
      ctx.fillStyle = '#538E43';
      ctx.strokeStyle = '#2d2424';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(0, -6, 11, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else if (prop.kind === 'marigold' || prop.kind === 'flowers') {
      ctx.fillStyle = prop.kind === 'marigold' ? '#F5A623' : '#FF7EA8';
      ctx.beginPath();
      ctx.arc(-4, -3, 3.2, 0, Math.PI * 2);
      ctx.arc(4, -2, 3, 0, Math.PI * 2);
      ctx.arc(0, -6, 3, 0, Math.PI * 2);
      ctx.fill();
    } else if (prop.kind === 'lamp') {
      ctx.strokeStyle = '#2d2424';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(0, -28);
      ctx.stroke();
      ctx.fillStyle = '#FFE680';
      ctx.beginPath();
      ctx.arc(0, -30, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else if (prop.kind === 'bench') {
      ctx.fillStyle = '#B57A4B';
      ctx.strokeStyle = '#2d2424';
      ctx.lineWidth = 1.5;
      ctx.fillRect(-13, -7, 26, 6);
      ctx.strokeRect(-13, -7, 26, 6);
    }

    ctx.restore();
  }

  ctx.restore();
  return canvas.toDataURL('image/png');
}
