/**
 * The UI's textures, painted in code like the rest of the art: a paper grain laid over every
 * panel and a wood grain for frames and the tab shelf. They tile seamlessly and are handed to
 * the stylesheet as CSS variables (`--grain`, `--wood-grain`).
 */
import { hash2 } from '../core/rng';

/** Smooth value noise on a lattice that wraps every `period` cells, so the tile repeats cleanly. */
function wrapNoise(x: number, y: number, cell: number, period: number, seed: number, cellY = cell, periodY = period): number {
  const gx = x / cell, gy = y / cellY;
  const x0 = Math.floor(gx), y0 = Math.floor(gy);
  const fx = gx - x0, fy = gy - y0;
  const sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
  const v = (i: number, j: number) => hash2(((i % period) + period) % period, ((j % periodY) + periodY) % periodY, seed);
  const a = v(x0, y0), b = v(x0 + 1, y0), c = v(x0, y0 + 1), d = v(x0 + 1, y0 + 1);
  return (a + (b - a) * sx) * (1 - sy) + (c + (d - c) * sx) * sy;
}

function tile(w: number, h: number, paint: (x: number, y: number) => [number, number, number, number]): string {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const ctx = c.getContext('2d');
  if (!ctx) return 'none';
  const img = ctx.createImageData(w, h);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const [r, g, b, a] = paint(x, y);
      const i = (y * w + x) * 4;
      img.data[i] = r; img.data[i + 1] = g; img.data[i + 2] = b; img.data[i + 3] = a;
    }
  }
  ctx.putImageData(img, 0, 0);
  return `url(${c.toDataURL()})`;
}

/** Paper: soft mottling, fine fibres and the odd fleck, in warm browns at low strength. */
function paperGrain(): string {
  const S = 128;
  return tile(S, S, (x, y) => {
    const mottle = wrapNoise(x, y, 16, S / 16, 11) * 0.6 + wrapNoise(x, y, 4, S / 4, 12) * 0.4;
    // fibres: thin streaks running across the sheet
    const fib = wrapNoise(x, y, 16, S / 16, 13, 1, S);
    const fleck = hash2(x, y, 14);
    let a = (mottle - 0.5) * 34 + Math.max(0, fib - 0.72) * 70;
    if (fleck > 0.994) a += 46;
    if (a < 0) return [255, 250, 232, Math.min(40, Math.round(-a * 0.9))]; // lighter patches
    return [120, 84, 44, Math.min(60, Math.round(a))];
  });
}

/** Wood: long rings across the board, with knots of darker grain. */
function woodGrain(): string {
  const W = 128, H = 64;
  return tile(W, H, (x, y) => {
    const warp = wrapNoise(x, y, 16, W / 16, 21) * 6;
    const ring = Math.sin(((y + warp) / H) * Math.PI * 2 * 7);
    const fine = hash2(x >> 2, y, 22);
    const t = ring * 0.5 + 0.5;
    const dark = t > 0.82 ? (t - 0.82) * 300 : 0;
    const a = Math.round(dark + fine * 18);
    return [60, 36, 18, Math.min(90, a)];
  });
}

/** Paint the textures once and hand them to the stylesheet. */
export function applyTheme(root: HTMLElement = document.documentElement) {
  root.style.setProperty('--grain', paperGrain());
  root.style.setProperty('--wood-grain', woodGrain());
}
