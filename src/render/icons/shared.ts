import { type Px, shade, type HiCanvas } from '../px';

export const K = 2;
export const WOOD = '#9a6a42', WOOD_D = '#6a4428', WOOD_L = '#c08a58';

export function finish(p: Px) {
  p.light(0.2, 0.18);
  p.softOutline(0.72);
  return p.done();
}

/** Two-tone blade from the grip point to the tip: a lit face and a shaded face meeting at a ridge. */
export function blade(p: Px, gx: number, gy: number, tx: number, ty: number, w: number, metal: string) {
  const L = Math.hypot(tx - gx, ty - gy);
  let nx = -(ty - gy) / L, ny = (tx - gx) / L;
  if (nx + ny > 0) { nx = -nx; ny = -ny; } // n points to the upper-left (lit) side
  const lit = shade(metal, 0.38), dark = shade(metal, -0.12);
  p.tri(gx + nx * w / 2, gy + ny * w / 2, gx, gy, tx, ty, lit);
  p.tri(gx, gy, gx - nx * w / 2, gy - ny * w / 2, tx, ty, dark);
  // a glint along the lit face and a bright point at the tip
  const a = 0.35, b = 0.6;
  p.line(gx + (tx - gx) * a + nx * w * 0.18, gy + (ty - gy) * a + ny * w * 0.18, gx + (tx - gx) * b + nx * w * 0.12, gy + (ty - gy) * b + ny * w * 0.12, shade(metal, 0.75), 0.5);
}

/** A wooden handle with a highlight along its upper edge and a few grain marks. */
export function handle(p: Px, x0: number, y0: number, x1: number, y1: number, w = 1.5, col = WOOD) {
  p.line(x0, y0, x1, y1, col, w);
  p.line(x0 - 0.25, y0 - 0.25, x1 - 0.25, y1 - 0.25, shade(col, 0.28), 0.5);
  for (const t of [0.3, 0.62]) p.dot(x0 + (x1 - x0) * t + 0.5, y0 + (y1 - y0) * t + 0.5, shade(col, -0.3));
}

/** A bound leather grip (alternating wraps). */
export function grip(p: Px, x0: number, y0: number, x1: number, y1: number) {
  const n = 6;
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    p.line(x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, i % 2 ? '#5a3a1e' : '#8a5a32', 1.5);
  }
}

export function rivet(p: Px, x: number, y: number, c: string) { p.dot(x, y, shade(c, 0.6)); p.dot(x + 0.5, y + 0.5, shade(c, -0.35)); }

/** The flowers that tell one herb from another (Weeds and Wonders); plain marrowleaf has none. */
export function herbFlowers(p: Px, a: string) {
  const umbel = (x: number, y: number, c: string) => { for (let t = 0; t < Math.PI * 2; t += 0.7) p.dot(x + Math.cos(t) * 1.4, y + Math.sin(t) * 0.8, c); p.dot(x, y, c); };
  const daisy = (x: number, y: number, eye: string) => { p.ellipse(x, y, 1.5, 1.5, '#fcf8ee'); p.ellipse(x, y, 0.7, 0.7, eye); };
  const bells = (x: number, y0: number, c: string, n: number) => { for (let i = 0; i < n; i++) p.ellipse(x + (i % 2 ? 0.8 : -0.8), y0 + i * 1.7, 0.9, 1.1, i % 2 ? shade(c, -0.15) : c); };
  switch (a) {
    case 'cicely': umbel(5, 3.5, '#fcf8ee'); umbel(10.5, 2.8, '#fcf8ee'); umbel(8, 1.6, '#ffffff'); break;
    case 'hemlock':
      umbel(5, 3.5, '#f0ece0'); umbel(10.5, 2.8, '#f0ece0');
      for (const y of [7, 10, 13]) p.dot(8.2, y, '#7a2a5a');
      break;
    case 'feverfew': daisy(5, 4, '#e8c030'); daisy(10.5, 3.4, '#e8c030'); daisy(8, 1.8, '#e8c030'); break;
    case 'chamomile': daisy(4.6, 4.4, '#f0d040'); daisy(11, 4, '#f0d040'); p.ellipse(8, 1.8, 1, 1, '#f0d040'); break;
    case 'comfrey': bells(11, 2, '#9a5ac8', 3); bells(4.5, 3, '#8a4ab8', 2); break;
    case 'foxglove': bells(8, 0.6, '#e07ab0', 5); for (const y of [1.6, 5]) p.dot(8, y, '#7a2a5a'); break;
  }
}


export interface IconCtx { p: Px; kind: string; a: string; b: string; metal: string; trim: string | undefined; mL: string; mD: string }
/** Draws one `kind` of item icon onto `c.p`; returns false when the kind isn't its own. */
export type IconDrawer = (c: IconCtx) => boolean;
const drawers: IconDrawer[] = [];
/** Category files register the item kinds they draw. */
export function registerIconDrawer(d: IconDrawer) { drawers.push(d); }
/** Runs the registered drawers; true when one of them drew the kind. */
export function drawKind(c: IconCtx): boolean { return drawers.some((d) => d(c)); }

const prefixes = new Map<string, (arg: string) => HiCanvas>();
/** Whole-icon families picked by key prefix (`skill:`, `slot:`, `map:`, `bless:`). */
export function registerIconPrefix(prefix: string, make: (arg: string) => HiCanvas) { prefixes.set(prefix, make); }
export function iconByPrefix(prefix: string): ((arg: string) => HiCanvas) | undefined { return prefixes.get(prefix); }

/** Painted icons are cached by key. The core file registers the painter, so families can ask for other icons without importing it. */
const canvasCache = new Map<string, HiCanvas>();
const urlCache = new Map<string, string>();
let paint: (key: string) => HiCanvas = () => { throw new Error('icon painter not registered'); };
export function setIconPainter(fn: (key: string) => HiCanvas) { paint = fn; }

export function iconCanvas(key: string): HiCanvas {
  let c = canvasCache.get(key);
  if (!c) { c = paint(key); canvasCache.set(key, c); }
  return c;
}

export function iconUrl(key: string): string {
  let u = urlCache.get(key);
  if (!u) { u = iconCanvas(key).toDataURL(); urlCache.set(key, u); }
  return u;
}
