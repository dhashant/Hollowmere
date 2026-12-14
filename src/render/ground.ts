import { TILE } from '../core/constants';
import type { World } from '../game/world';
import { CHUNK, type GroundChunk, paintGroundChunk, paintGroundChunkNow } from './tiles';

/*
 * The ground of one map, painted in CHUNK × CHUNK-tile pieces as they're needed.
 *
 * - Chunks in view are painted at once (only on arrival or a teleport, while the screen is faded).
 * - Chunks just outside the view, and then every chunk of the map, are painted a few rows at a
 *   time in each frame's spare time budget, so walking never waits for a chunk.
 * - Painted chunks live in a least-recently-used cache capped at a byte budget. A chunk without
 *   water keeps one canvas; one with water keeps two animation frames.
 * - Each chunk is also copied, small, into the map image used by the minimap and the world map.
 *   Parts not painted yet are transparent: the renderer draws a flat colour per tile under it.
 */

interface Entry<I> { frames: I[]; bytes: number; used: number }

/** Where painted pixels go: canvases in the browser, plain objects in tests. */
export interface GroundSurface<I extends { width: number; height: number }> {
  /** An image holding a chunk's RGBA pixels. */
  image(data: Uint8ClampedArray<ArrayBuffer>, w: number, h: number): I;
  /** An empty (transparent) image for the map. */
  blank(w: number, h: number): I;
  /** Draws `img` scaled into the rectangle (x, y, w, h) of `target`. */
  drawInto(target: I, img: I, x: number, y: number, w: number, h: number): void;
}

/** The browser's surface: canvases. */
export const canvasSurface: GroundSurface<HTMLCanvasElement> = {
  image(data, w, h) {
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    c.getContext('2d')!.putImageData(new ImageData(data, w, h), 0, 0);
    return c;
  },
  blank(w, h) {
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    return c;
  },
  drawInto(target, img, x, y, w, h) {
    const ctx = target.getContext('2d')!;
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(img, x, y, w, h);
  },
};

/**
 * Bytes of chunk canvases kept at most. Chunks in or near the view are always kept, even over
 * budget. A chunk is 1 MB (2 MB with water), so this holds a town and its surroundings.
 */
export const GROUND_BUDGET = 40 * 1024 * 1024;
/** Tiles around the view whose chunks are painted ahead of time. */
const PREFETCH = 12;
/** Extra tiles painted ahead in the direction the view is moving. */
const LOOKAHEAD = 20;
/**
 * A chunk near the view that isn't painted yet gets this many times the frame's normal painting
 * time: a slower frame or two now beats a freeze when the view reaches it.
 */
const URGENT = 3;
/**
 * On arrival (nothing painted yet) chunks this many tiles past the view are painted at once too,
 * while the screen is still faded, so the first steps don't outrun the background painter.
 */
const ARRIVAL_MARGIN = 4;
/** Largest side of the map image, in pixels. */
const MAP_IMAGE_MAX = 1280;

export interface GroundStats {
  chunks: number; total: number; bytes: number; mapBytes: number; painted: number; paintMs: number; mapped: number;
  /** Chunks that had to be painted at once to draw a frame (a stall, unless the screen was faded). */
  syncPaints: number;
  /** Longest single `work` call so far, in ms. */
  maxWorkMs: number;
}

export class GroundLayer<I extends { width: number; height: number } = HTMLCanvasElement> {
  readonly cols: number;
  readonly rows: number;
  /** Map image scale: map-image pixels per world pixel. */
  readonly mapK: number;
  /** Small image of the whole ground for the minimap and world map. */
  readonly mapImage: I;
  private cache = new Map<number, Entry<I>>();
  private mapped = new Set<number>();
  private job: { key: number; gen: Generator<void, GroundChunk> } | null = null;
  private frame = 0;
  /** Chunks in or near the view (from the last `draw`): never evicted. */
  private keep = { cx0: 0, cy0: 0, cx1: -1, cy1: -1 };
  /** Which way the view moved lately (-1, 0 or 1 on each axis), and where its centre was. */
  private heading = { x: 0, y: 0, until: 0 };
  private lastCentre: { x: number; y: number } | null = null;
  private bytes = 0;
  /** Chunks painted so far, and the time spent painting them, for the benchmark. */
  painted = 0;
  paintMs = 0;
  syncPaints = 0;
  maxWorkMs = 0;

  constructor(readonly world: World, readonly surface: GroundSurface<I>, readonly budget = GROUND_BUDGET) {
    this.cols = Math.ceil(world.width / CHUNK);
    this.rows = Math.ceil(world.height / CHUNK);
    // whole map-image pixels per tile, so chunk edges land on whole pixels
    const perTile = Math.max(2, Math.min(8, Math.floor(MAP_IMAGE_MAX / Math.max(world.width, world.height))));
    this.mapK = perTile / TILE;
    this.mapImage = surface.blank(world.width * perTile, world.height * perTile);
  }

  private key(cx: number, cy: number) { return cy * this.cols + cx; }

  /** The chunk being painted in the background (its key, row-major), or -1. For tests. */
  get pending(): number { return this.job?.key ?? -1; }

  /** Chunk range covering world pixels [x0, x1) × [y0, y1), clipped to the map. */
  private range(x0: number, y0: number, x1: number, y1: number) {
    const span = CHUNK * TILE;
    return {
      cx0: Math.max(0, Math.floor(x0 / span)), cy0: Math.max(0, Math.floor(y0 / span)),
      cx1: Math.min(this.cols - 1, Math.floor((x1 - 1) / span)), cy1: Math.min(this.rows - 1, Math.floor((y1 - 1) / span)),
    };
  }

  /**
   * Draws the ground for the camera window [x0, x1) × [y0, y1) in world pixels. `blit` receives
   * a canvas and the world-pixel rectangle it covers, clipped to the view.
   */
  draw(x0: number, y0: number, x1: number, y1: number, animFrame: number,
    blit: (img: I, sx: number, sy: number, sw: number, sh: number, wx: number, wy: number) => void) {
    this.frame++;
    this.track((x0 + x1) / 2, (y0 + y1) / 2);
    const m = PREFETCH * TILE, a = LOOKAHEAD * TILE, hd = this.heading;
    this.keep = this.range(x0 - m - (hd.x < 0 ? a : 0), y0 - m - (hd.y < 0 ? a : 0), x1 + m + (hd.x > 0 ? a : 0), y1 + m + (hd.y > 0 ? a : 0));
    if (this.cache.size === 0) {
      const a = ARRIVAL_MARGIN * TILE, ar = this.range(x0 - a, y0 - a, x1 + a, y1 + a);
      for (let cy = ar.cy0; cy <= ar.cy1; cy++) for (let cx = ar.cx0; cx <= ar.cx1; cx++) this.ensure(cx, cy).used = this.frame;
    }
    const r = this.range(x0, y0, x1, y1);
    for (let cy = r.cy0; cy <= r.cy1; cy++) for (let cx = r.cx0; cx <= r.cx1; cx++) {
      const e = this.ensure(cx, cy);
      e.used = this.frame;
      const img = e.frames[animFrame % e.frames.length];
      const wx = cx * CHUNK * TILE, wy = cy * CHUNK * TILE;
      const ax = Math.max(x0, wx), ay = Math.max(y0, wy);
      const bx = Math.min(x1, wx + img.width), by = Math.min(y1, wy + img.height);
      if (bx > ax && by > ay) blit(img, ax - wx, ay - wy, bx - ax, by - ay, ax, ay);
    }
    this.evict();
  }

  /** Notes which way the view is moving; the heading lasts about two seconds after it stops. */
  private track(cx: number, cy: number) {
    const last = this.lastCentre;
    this.lastCentre = { x: cx, y: cy };
    if (!last) return;
    const dx = cx - last.x, dy = cy - last.y;
    if (Math.abs(dx) > TILE * 4 || Math.abs(dy) > TILE * 4) { this.heading = { x: 0, y: 0, until: 0 }; return; } // a jump, not a walk
    if (Math.abs(dx) < 0.05 && Math.abs(dy) < 0.05) { if (this.frame > this.heading.until) this.heading = { x: 0, y: 0, until: 0 }; return; }
    this.heading = { x: Math.abs(dx) > 0.05 ? Math.sign(dx) : 0, y: Math.abs(dy) > 0.05 ? Math.sign(dy) : 0, until: this.frame + 120 };
  }

  /** A chunk's canvases, painting it now if needed (finishing the background job if it's this one). */
  private ensure(cx: number, cy: number): Entry<I> {
    const k = this.key(cx, cy);
    const have = this.cache.get(k);
    if (have) return have;
    const t0 = performance.now();
    this.syncPaints++;
    let chunk: GroundChunk;
    if (this.job?.key === k) {
      let r = this.job.gen.next();
      while (!r.done) r = this.job.gen.next();
      chunk = r.value;
      this.job = null;
    } else {
      this.job = null; // it shares the painter's scratch memory; it restarts later
      chunk = paintGroundChunkNow(this.world, cx * CHUNK, cy * CHUNK);
    }
    this.paintMs += performance.now() - t0;
    return this.store(k, chunk);
  }

  private store(k: number, chunk: GroundChunk): Entry<I> {
    const frames = chunk.frames.map((data) => this.surface.image(data, chunk.w, chunk.h));
    const e: Entry<I> = { frames, bytes: chunk.w * chunk.h * 4 * frames.length, used: 0 };
    this.cache.set(k, e);
    this.bytes += e.bytes;
    this.painted++;
    if (!this.mapped.has(k)) {
      this.mapped.add(k);
      const m = this.mapK;
      this.surface.drawInto(this.mapImage, frames[0], chunk.x0 * m, chunk.y0 * m, chunk.w * m, chunk.h * m);
    }
    return e;
  }

  private kept(k: number) {
    const cx = k % this.cols, cy = Math.floor(k / this.cols), r = this.keep;
    return cx >= r.cx0 && cx <= r.cx1 && cy >= r.cy0 && cy <= r.cy1;
  }

  /** Drops the least recently used chunks until the cache fits its budget, sparing those near the view. */
  private evict() {
    if (this.bytes <= this.budget) return;
    const old = [...this.cache.entries()].filter(([k]) => !this.kept(k)).sort((a, b) => a[1].used - b[1].used);
    for (const [k, e] of old) {
      if (this.bytes <= this.budget) break;
      this.cache.delete(k);
      this.bytes -= e.bytes;
    }
  }

  /** Drops every cached chunk (when leaving the map); the map image stays. */
  trim() {
    this.cache.clear();
    this.bytes = 0;
    this.job = null;
  }

  /**
   * Paints ahead in this frame's spare time: first chunks near the view (with `ms` milliseconds),
   * then any chunk the map image still lacks (with a third of that, as it's never urgent). The
   * view decides both which chunks are near and where the map image fills out from. While the
   * world map is open, `map` gives the world pixel at its centre and a bigger budget: the map
   * image then fills out from there. Returns true while there's more to do.
   */
  work(x0: number, y0: number, x1: number, y1: number, ms: number, map?: { x: number; y: number; ms: number }): boolean {
    const start = performance.now();
    try {
      return this.paintAhead(x0, y0, x1, y1, ms, map);
    } finally {
      this.maxWorkMs = Math.max(this.maxWorkMs, performance.now() - start);
    }
  }

  private paintAhead(x0: number, y0: number, x1: number, y1: number, ms: number, map?: { x: number; y: number; ms: number }): boolean {
    // A map-image chunk gives way as soon as a chunk near the view is missing (it restarts later).
    if (this.job && !this.kept(this.job.key) && this.nearMissing(x0, y0, x1, y1) >= 0) this.job = null;
    const next = this.job ? this.job.key : this.nextJob(x0, y0, x1, y1, map);
    if (next < 0) return false;
    const end = performance.now() + (this.kept(next) ? ms * URGENT : map ? map.ms : ms / 3);
    // Always at least one pass, so even a frame with no time to spare starts (or nudges) a chunk.
    do {
      if (!this.job) {
        const k = this.nextJob(x0, y0, x1, y1, map);
        if (k < 0) return false;
        this.job = { key: k, gen: paintGroundChunk(this.world, (k % this.cols) * CHUNK, Math.floor(k / this.cols) * CHUNK) };
      }
      const t0 = performance.now();
      let r = this.job.gen.next();
      while (!r.done && performance.now() < end) r = this.job.gen.next();
      this.paintMs += performance.now() - t0;
      if (r.done) {
        const k = this.job.key;
        this.job = null;
        this.store(k, r.value);
        this.evict();
      }
    } while (performance.now() < end);
    return true;
  }

  /** The chunk nearest the world pixel (x, y) that `skip` doesn't rule out, or -1. */
  private nearest(x: number, y: number, skip: (k: number) => boolean): number {
    const pcx = x / (CHUNK * TILE), pcy = y / (CHUNK * TILE);
    let best = -1, bestD = Infinity;
    for (let cy = 0; cy < this.rows; cy++) for (let cx = 0; cx < this.cols; cx++) {
      const k = this.key(cx, cy);
      if (skip(k)) continue;
      const d = (cx + 0.5 - pcx) ** 2 + (cy + 0.5 - pcy) ** 2;
      if (d < bestD) { bestD = d; best = k; }
    }
    return best;
  }

  /** The nearest chunk near the view that isn't painted, or -1. */
  private nearMissing(x0: number, y0: number, x1: number, y1: number): number {
    return this.nearest((x0 + x1) / 2, (y0 + y1) / 2, (k) => !this.kept(k) || this.cache.has(k));
  }

  /**
   * The next chunk to paint ahead: the nearest missing one near the view, else the one the map
   * image lacks nearest the view (or the open world map's centre).
   */
  private nextJob(x0: number, y0: number, x1: number, y1: number, map?: { x: number; y: number }): number {
    const near = this.nearMissing(x0, y0, x1, y1);
    if (near >= 0) return near;
    return this.nearest(map ? map.x : (x0 + x1) / 2, map ? map.y : (y0 + y1) / 2, (k) => this.mapped.has(k));
  }

  stats(): GroundStats {
    return {
      chunks: this.cache.size, total: this.cols * this.rows, bytes: this.bytes,
      mapBytes: this.mapImage.width * this.mapImage.height * 4, painted: this.painted, paintMs: this.paintMs, mapped: this.mapped.size, syncPaints: this.syncPaints, maxWorkMs: this.maxWorkMs,
    };
  }
}
