/**
 * Tiny pixel-art canvas helper used by all procedural art.
 *
 * Art is described on a logical grid (a 16x16 icon, a 16x21 character) but can be rendered at a
 * finer resolution `k`: with k = 2 the canvas is twice as wide and tall, curves (ellipses,
 * triangles, lines) are sampled per fine pixel so their edges come out smooth, outlines are one
 * fine pixel thin, and `dot` can place half-size details. `set`, `rect` and `grid` still paint
 * whole logical pixels, so existing drawings keep their shape. The canvas records its `k` so the
 * renderer can draw it at its logical size (see `lw` / `lh`).
 */
export type HiCanvas = HTMLCanvasElement & { k?: number };
type Shade = string | null | ((x: number, y: number, nx: number, ny: number, fx: number, fy: number) => string | null);

export class Px {
  readonly canvas: HiCanvas;
  readonly ctx: CanvasRenderingContext2D;
  /** Fine (canvas) size. */
  readonly W: number;
  readonly H: number;
  private data: ImageData;

  constructor(public w: number, public h: number, public k = 1) {
    this.W = w * k; this.H = h * k;
    this.canvas = document.createElement('canvas');
    this.canvas.width = this.W;
    this.canvas.height = this.H;
    this.canvas.k = k;
    this.ctx = this.canvas.getContext('2d')!;
    this.data = this.ctx.createImageData(this.W, this.H);
  }

  // ── fine-pixel primitives ──
  private put(fx: number, fy: number, color: string | null) {
    if (fx < 0 || fy < 0 || fx >= this.W || fy >= this.H) return;
    const i = (fy * this.W + fx) * 4, d = this.data.data;
    if (color === null) { d[i + 3] = 0; return; }
    const [r, g, b, a] = parseColor(color);
    d[i] = r; d[i + 1] = g; d[i + 2] = b; d[i + 3] = a;
  }
  private on(fx: number, fy: number) {
    if (fx < 0 || fy < 0 || fx >= this.W || fy >= this.H) return false;
    return this.data.data[(fy * this.W + fx) * 4 + 3] > 0;
  }
  private block(fx: number, fy: number, c: string | null) {
    for (let j = 0; j < this.k; j++) for (let i = 0; i < this.k; i++) this.put(fx + i, fy + j, c);
  }

  /** Paint one logical pixel. */
  set(x: number, y: number, color: string | null) {
    this.block(Math.round(x) * this.k, Math.round(y) * this.k, color);
  }

  /** Paint one fine pixel at a logical position (x = 5.5 is the right half of column 5). */
  dot(x: number, y: number, color: string | null) {
    this.put(Math.floor(x * this.k + 1e-6), Math.floor(y * this.k + 1e-6), color);
  }

  isSet(x: number, y: number) { return this.on(x * this.k, y * this.k); }

  /** Fill a rectangle (fractional edges allowed); null erases. */
  rect(x: number, y: number, w: number, h: number, c: string | null) {
    const k = this.k;
    const x0 = Math.round(x * k), x1 = Math.round((x + w) * k), y0 = Math.round(y * k), y1 = Math.round((y + h) * k);
    for (let j = y0; j < y1; j++) for (let i = x0; i < x1; i++) this.put(i, j, c);
  }

  /**
   * Filled ellipse; `shade` picks a colour per pixel (for lighting). The callback gets the logical
   * pixel (x, y), the normalised position inside the ellipse (nx, ny in -1..1) and the exact
   * logical position of the sample (fx, fy), for detail finer than a logical pixel.
   */
  ellipse(cx: number, cy: number, rx: number, ry: number, shade: Shade) {
    const k = this.k;
    for (let fy = Math.floor((cy - ry) * k); fy <= Math.ceil((cy + ry) * k); fy++) {
      for (let fx = Math.floor((cx - rx) * k); fx <= Math.ceil((cx + rx) * k); fx++) {
        const px = (fx + 0.5) / k, py = (fy + 0.5) / k;
        const nx = (px - cx) / rx, ny = (py - cy) / ry;
        if (nx * nx + ny * ny <= 1) {
          const c = typeof shade === 'function' ? shade(Math.floor(fx / k), Math.floor(fy / k), nx, ny, px, py) : shade;
          if (c !== undefined && (c || shade === null)) this.put(fx, fy, c);
        }
      }
    }
  }

  /** Filled triangle. */
  tri(ax: number, ay: number, bx: number, by: number, cx: number, cy: number, c: string | null | ((x: number, y: number) => string | null)) {
    const k = this.k;
    const minX = Math.floor(Math.min(ax, bx, cx) * k), maxX = Math.ceil(Math.max(ax, bx, cx) * k);
    const minY = Math.floor(Math.min(ay, by, cy) * k), maxY = Math.ceil(Math.max(ay, by, cy) * k);
    const area = (bx - ax) * (cy - ay) - (cx - ax) * (by - ay);
    if (area === 0) return;
    for (let fy = minY; fy <= maxY; fy++) for (let fx = minX; fx <= maxX; fx++) {
      const px = (fx + 0.5) / k, py = (fy + 0.5) / k;
      const w0 = ((bx - px) * (cy - py) - (cx - px) * (by - py)) / area;
      const w1 = ((cx - px) * (ay - py) - (ax - px) * (cy - py)) / area;
      const w2 = 1 - w0 - w1;
      if (w0 >= 0 && w1 >= 0 && w2 >= 0) {
        const col = typeof c === 'function' ? c(Math.floor(fx / k), Math.floor(fy / k)) : c;
        if (col || c === null) this.put(fx, fy, col);
      }
    }
  }

  /**
   * A line one logical pixel wide between two logical pixels. At k > 1 it is stepped per fine
   * pixel, so diagonals are smooth instead of staircased. `width` (logical) thins or thickens it.
   */
  line(x0: number, y0: number, x1: number, y1: number, c: string | null, width = 1) {
    const k = this.k;
    const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)) * k;
    const bw = Math.max(1, Math.round(width * k));
    const off = (k - bw) / 2;
    for (let s = 0; s <= n; s++) {
      const t = s / (n || 1);
      const fx = Math.round((x0 + (x1 - x0) * t) * k + off), fy = Math.round((y0 + (y1 - y0) * t) * k + off);
      for (let j = 0; j < bw; j++) for (let i = 0; i < bw; i++) this.put(fx + i, fy + j, c);
    }
  }

  /** Draw an outline around every opaque pixel (one fine pixel thick). */
  outline(c: string) {
    const marks: [number, number][] = [];
    for (let y = 0; y < this.H; y++) for (let x = 0; x < this.W; x++) {
      if (this.on(x, y)) continue;
      if (this.on(x - 1, y) || this.on(x + 1, y) || this.on(x, y - 1) || this.on(x, y + 1)) marks.push([x, y]);
    }
    for (const [x, y] of marks) this.put(x, y, c);
  }

  /**
   * Soft, self-coloured outline (hand-painted look): each outline pixel is a deep, warm version of
   * the colour it borders, instead of one hard ink colour.
   */
  softOutline(strength = 0.62) {
    const marks: [number, number, number, number, number][] = [];
    const d = this.data.data;
    for (let y = 0; y < this.H; y++) for (let x = 0; x < this.W; x++) {
      if (this.on(x, y)) continue;
      let r = 0, g = 0, b = 0, n = 0;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        if (!this.on(x + dx, y + dy)) continue;
        const i = ((y + dy) * this.W + x + dx) * 4;
        r += d[i]; g += d[i + 1]; b += d[i + 2]; n++;
      }
      if (n) marks.push([x, y, r / n, g / n, b / n]);
    }
    const k = 1 - strength;
    for (const [x, y, r, g, b] of marks) this.fineRGB(x, y, r * k + 34 * strength, g * k + 26 * strength, b * k + 22 * strength);
  }

  /**
   * Rounded lighting for the whole silhouette, light from the upper left: a thin bright rim where
   * the shape meets empty space above or to the left, and a soft shade along its lower-right edge
   * (two fine pixels deep). Call before the outline. This gives flat shapes volume.
   */
  light(rim = 0.22, shadow = 0.2) {
    const d = this.data.data;
    const W = this.W, H = this.H;
    const lit: [number, number, number][] = [];
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      if (!this.on(x, y)) continue;
      const up = !this.on(x, y - 1), left = !this.on(x - 1, y);
      const dn = !this.on(x, y + 1), right = !this.on(x + 1, y);
      const dn2 = !this.on(x, y + 2), right2 = !this.on(x + 2, y);
      // only shapes thick enough to have an inside get lit; thin strokes keep their own colours
      const thickDR = this.on(x + 1, y + 1) && this.on(x + 2, y + 2) && this.on(x + 3, y + 3);
      const thickUL = this.on(x - 1, y - 1) && this.on(x - 2, y - 2) && this.on(x - 3, y - 3);
      let f = 0;
      if ((up || left) && thickDR) f = rim * (up && left ? 1.2 : 1);
      else if ((dn || right) && thickUL) f = -shadow;
      else if ((dn2 || right2) && thickUL) f = -shadow * 0.5;
      if (f) lit.push([x, y, f]);
    }
    for (const [x, y, f] of lit) {
      const i = (y * W + x) * 4;
      for (let c = 0; c < 3; c++) d[i + c] = f > 0 ? d[i + c] + (255 - d[i + c]) * f : d[i + c] * (1 + f);
      if (f < 0) d[i + 2] = Math.min(255, d[i + 2] + 4); // shadows lean cool
    }
  }

  private fineRGB(x: number, y: number, r: number, g: number, b: number, a = 255) {
    if (x < 0 || y < 0 || x >= this.W || y >= this.H) return;
    const i = (y * this.W + x) * 4, d = this.data.data;
    d[i] = r; d[i + 1] = g; d[i + 2] = b; d[i + 3] = a;
  }

  /** Set a logical pixel from RGB values. */
  setRGB(x: number, y: number, r: number, g: number, b: number, a = 255) {
    for (let j = 0; j < this.k; j++) for (let i = 0; i < this.k; i++) this.fineRGB(x * this.k + i, y * this.k + j, r, g, b, a);
  }

  /** Multiply an existing logical pixel's colour (f < 1 darkens, f > 1 lightens). */
  tint(x: number, y: number, f: number, cool = 0) {
    const d = this.data.data;
    for (let j = 0; j < this.k; j++) for (let i = 0; i < this.k; i++) {
      const fx = x * this.k + i, fy = y * this.k + j;
      if (fx < 0 || fy < 0 || fx >= this.W || fy >= this.H) continue;
      const o = (fy * this.W + fx) * 4;
      d[o] = Math.min(255, d[o] * f); d[o + 1] = Math.min(255, d[o + 1] * f); d[o + 2] = Math.min(255, d[o + 2] * f + cool);
    }
  }

  /** Copy all pixels from another canvas of the same size. */
  copyFrom(o: Px) { this.data.data.set(o.data.data); }

  /** Paint a palette-letter grid at (ox, oy). '.' is transparent. */
  grid(rows: string[], pal: Record<string, string>, ox = 0, oy = 0) {
    rows.forEach((row, y) => {
      for (let x = 0; x < row.length; x++) {
        const ch = row[x];
        if (ch === '.' || ch === ' ') continue;
        const c = pal[ch];
        if (c) this.set(ox + x, oy + y, c);
      }
    });
  }

  done(): HiCanvas {
    this.ctx.putImageData(this.data, 0, 0);
    return this.canvas;
  }
}

/** Resolution factor of a canvas made by Px (1 for anything else). */
export function kOf(c: CanvasImageSource): number { return (c as HiCanvas).k ?? 1; }
/** Logical width / height of a Px canvas. */
export function lw(c: HTMLCanvasElement): number { return c.width / kOf(c); }
export function lh(c: HTMLCanvasElement): number { return c.height / kOf(c); }

const colorCache = new Map<string, [number, number, number, number]>();
export function parseColor(c: string): [number, number, number, number] {
  let v = colorCache.get(c);
  if (v) return v;
  if (c.startsWith('#')) {
    const hex = c.slice(1);
    const full = hex.length === 3 ? hex.split('').map((h) => h + h).join('') : hex;
    v = [parseInt(full.slice(0, 2), 16), parseInt(full.slice(2, 4), 16), parseInt(full.slice(4, 6), 16), full.length >= 8 ? parseInt(full.slice(6, 8), 16) : 255];
  } else {
    v = [255, 0, 255, 255];
  }
  colorCache.set(c, v);
  return v;
}

/** Lighten (amt > 0) or darken (amt < 0) a hex colour. */
export function shade(c: string, amt: number): string {
  const [r, g, b] = parseColor(c);
  const f = (v: number) => Math.max(0, Math.min(255, Math.round(amt > 0 ? v + (255 - v) * amt : v * (1 + amt))));
  return `#${[f(r), f(g), f(b)].map((v) => v.toString(16).padStart(2, '0')).join('')}`;
}

/** Blend two hex colours (t = 0 gives a, 1 gives b). */
export function mix(a: string, b: string, t: number): string {
  const [r1, g1, b1] = parseColor(a), [r2, g2, b2] = parseColor(b);
  const f = (u: number, v: number) => Math.round(u + (v - u) * t).toString(16).padStart(2, '0');
  return `#${f(r1, r2)}${f(g1, g2)}${f(b1, b2)}`;
}

export function mirror(src: HTMLCanvasElement): HiCanvas {
  const c: HiCanvas = document.createElement('canvas');
  c.width = src.width;
  c.height = src.height;
  c.k = kOf(src);
  const ctx = c.getContext('2d')!;
  ctx.translate(src.width, 0);
  ctx.scale(-1, 1);
  ctx.drawImage(src, 0, 0);
  return c;
}
