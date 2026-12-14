import { TILE } from '../core/constants';
import { hash2 } from '../core/rng';
import type { Boundary, TileCode } from '../data/maps/builder';
import type { World } from '../game/world';
import { roofTones } from './buildings';
import { C } from './palette';
import { parseColor } from './px';

/*
 * Hand-painted ground. Terrain is decided per pixel, not per tile: each pixel looks up its tile
 * through a smooth noise warp, so the borders between sand, grass, path and water wander
 * organically instead of following the tile grid. Distance fields then add the soft touches:
 * turquoise shallows that deepen offshore, wet sand at the waterline, foam, grass creeping onto
 * paths, and gentle shade under grass lips and walls. Buildings stay crisp and tile-aligned.
 *
 * The ground is painted in square chunks (CHUNK tiles a side), each only when it's first needed.
 * A chunk's terrain field covers the chunk plus a MARGIN on every side, wide enough for the warp,
 * the smoothing and the capped distance fields to see everything that affects the chunk, so
 * chunks meet without seams and match a single whole-map paint pixel for pixel. Every coordinate
 * below is in world pixels. Painting is a generator that yields every few rows, so the renderer
 * can spread a chunk over several frames.
 */

type RGB = [number, number, number];
const rgb = (c: string): RGB => { const [r, g, b] = parseColor(c); return [r, g, b]; };
const mix = (a: RGB, b: RGB, t: number): RGB => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

const GRASS = 0, SAND = 1, PATH = 2, STONE = 3, WATER = 4, STRUCT = 5;
function kindOf(t: TileCode): number {
  switch (t) {
    case ':': return SAND;
    case '=': return PATH;
    case 's': return STONE;
    case '~': return WATER;
    case '#': case '_': case 'D': case 'c': return STRUCT;
    default: return GRASS; // grass, flowers, fences
  }
}

/** Smooth value noise in [0, 1). */
function vnoise(x: number, y: number, seed: number): number {
  const xi = Math.floor(x), yi = Math.floor(y);
  const fx = x - xi, fy = y - yi;
  const sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
  const a = hash2(xi, yi, seed), b = hash2(xi + 1, yi, seed), c = hash2(xi, yi + 1, seed), d = hash2(xi + 1, yi + 1, seed);
  return a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy;
}
const fbm = (x: number, y: number, seed: number) => vnoise(x, y, seed) * 0.62 + vnoise(x * 2.17 + 5.3, y * 2.17 + 1.7, seed + 13) * 0.38;

/** Distance fields stop counting at this many pixels; nothing reads further than that. */
const DIST_CAP = 40;
/** Generators yield after this many rows of work. */
const ROWS_PER_YIELD = 16;
/** Chunk size in tiles. */
export const CHUNK = 32;
/**
 * Extra pixels of terrain field around a chunk: the distance cap plus the 2 px majority filter,
 * rounded up to whole tiles.
 */
const MARGIN = 3 * TILE;

/*
 * Scratch arrays, reused from chunk to chunk: a chunk needs about 8 MB of them, and allocating
 * that afresh each time triggers garbage-collection pauses mid-frame. Only one chunk is painted
 * at a time (GroundLayer drops its background job before painting another chunk at once).
 */
const scratchF32: Float32Array<ArrayBuffer>[] = [];
const scratchU8: Uint8Array<ArrayBuffer>[] = [];
function f32(slot: number, n: number): Float32Array<ArrayBuffer> {
  const a = scratchF32[slot];
  if (a && a.length >= n) return a.subarray(0, n);
  scratchF32[slot] = new Float32Array(n);
  return scratchF32[slot];
}
function u8(slot: number, n: number): Uint8Array<ArrayBuffer> {
  const a = scratchU8[slot];
  if (a && a.length >= n) return a.subarray(0, n);
  scratchU8[slot] = new Uint8Array(n);
  return scratchU8[slot];
}

/** Approximate euclidean distance (in pixels) to the nearest pixel where `hit` is true, capped. */
function* distanceField(slot: number, w: number, h: number, hit: (i: number) => boolean, cap = DIST_CAP): Generator<void, Float32Array> {
  const d = f32(slot, w * h);
  for (let i = 0; i < d.length; i++) d[i] = hit(i) ? 0 : cap;
  const D = Math.SQRT2;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = y * w + x;
      let v = d[i];
      if (v === 0) continue;
      if (x > 0) v = Math.min(v, d[i - 1] + 1);
      if (y > 0) {
        v = Math.min(v, d[i - w] + 1);
        if (x > 0) v = Math.min(v, d[i - w - 1] + D);
        if (x < w - 1) v = Math.min(v, d[i - w + 1] + D);
      }
      d[i] = v;
    }
    if (y % ROWS_PER_YIELD === 0) yield;
  }
  for (let y = h - 1; y >= 0; y--) {
    for (let x = w - 1; x >= 0; x--) {
      const i = y * w + x;
      let v = d[i];
      if (v === 0) continue;
      if (x < w - 1) v = Math.min(v, d[i + 1] + 1);
      if (y < h - 1) {
        v = Math.min(v, d[i + w] + 1);
        if (x < w - 1) v = Math.min(v, d[i + w + 1] + D);
        if (x > 0) v = Math.min(v, d[i + w - 1] + D);
      }
      d[i] = v;
    }
    if (y % ROWS_PER_YIELD === 0) yield;
  }
  return d;
}

// Precomputed colours
const G = C.grass.map(rgb), GHI = rgb(C.grassHi);
const MEADOW_WARM = rgb('#9cba52'), MEADOW_COOL = rgb('#4e9a5a');
const S = C.sand.map(rgb), WET = rgb(C.wetSand);
const P = C.path.map(rgb), ST = C.stone.map(rgb);
const W_SHALLOW = rgb(C.water[2]), W_MID_SHALLOW = rgb(C.waterShallow), W_MID = rgb(C.water[0]), W_DEEP = rgb(C.waterDeep);
const FOAM = rgb(C.foam), WHITE: RGB = [255, 255, 255];

/** Terrain kinds and distance fields for a window of the world (x0, y0 is its top-left pixel). */
interface Field {
  x0: number; y0: number; w: number; h: number;
  kind: Uint8Array;
  toLand: Float32Array; toWater: Float32Array; toGrass: Float32Array; toNonGrass: Float32Array;
  /** Meadow tint samples every MEADOW_STEP px; (mx0, my0) is the first sample's grid position. */
  meadow: Float32Array; mx0: number; my0: number; mw: number;
}

const MEADOW_STEP = 8;
/** The terrain warp is smooth, so it is sampled every WARP_STEP px (on a world-fixed grid) and blended. */
const WARP_STEP = 4;

/**
 * Samples `fn` on a grid every `step` world pixels covering [x0, x0 + w) × [y0, y0 + h), and
 * returns a bilinear lookup. The grid is fixed to the world, so overlapping windows agree exactly.
 */
function gridSampler(x0: number, y0: number, w: number, h: number, step: number, fn: (x: number, y: number) => number) {
  const gx0 = Math.floor(x0 / step), gy0 = Math.floor(y0 / step);
  const gw = Math.floor((x0 + w) / step) + 2 - gx0, gh = Math.floor((y0 + h) / step) + 2 - gy0;
  const v = new Float32Array(gw * gh);
  for (let j = 0; j < gh; j++) for (let i = 0; i < gw; i++) v[j * gw + i] = fn((gx0 + i) * step, (gy0 + j) * step);
  return (x: number, y: number) => {
    const gx = x / step - gx0, gy = y / step - gy0;
    const i = Math.floor(gx), j = Math.floor(gy), fx = gx - i, fy = gy - j;
    const o = j * gw + i;
    const top = v[o] + (v[o + 1] - v[o]) * fx, bottom = v[o + gw] + (v[o + gw + 1] - v[o + gw]) * fx;
    return top + (bottom - top) * fy;
  };
}

/**
 * Majority filter (5x5): every ground pixel takes the most common ground kind around it. This
 * rounds off thin spurs and specks left by the warp, so staircase coasts read as smooth curves.
 */
function* smoothKinds(kind: Uint8Array, w: number, h: number, fixed: Uint8Array): Generator<void> {
  const src = u8(2, kind.length);
  src.set(kind);
  const counts = new Int32Array(6);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = y * w + x;
      if (src[i] === STRUCT || fixed[i]) continue;
      counts.fill(0);
      for (let dy = -2; dy <= 2; dy++) {
        const yy = Math.min(h - 1, Math.max(0, y + dy));
        for (let dx = -2; dx <= 2; dx++) counts[src[yy * w + Math.min(w - 1, Math.max(0, x + dx))]]++;
      }
      let best = src[i], bestN = counts[best];
      for (let k = 0; k < STRUCT; k++) if (counts[k] > bestN) { best = k; bestN = counts[k]; }
      kind[i] = best;
    }
    if (y % ROWS_PER_YIELD === 0) yield;
  }
}

function* buildField(world: World, x0: number, y0: number, w: number, h: number): Generator<void, Field> {
  const kind = u8(0, w * h);
  // Tile kinds around the window (2 tiles extra for the warp's reach), read once.
  const tx0 = Math.floor(x0 / TILE) - 2, ty0 = Math.floor(y0 / TILE) - 2;
  const tw = Math.ceil((x0 + w) / TILE) + 2 - tx0, th = Math.ceil((y0 + h) / TILE) + 2 - ty0;
  const tk = new Uint8Array(tw * th);
  for (let j = 0; j < th; j++) for (let i = 0; i < tw; i++) tk[j * tw + i] = kindOf(world.tile(tx0 + i, ty0 + j));
  const kindAt = (tx: number, ty: number) => tk[(ty - ty0) * tw + (tx - tx0)];
  // A tile whose 3×3 neighbourhood is all one kind comes out as that kind wherever the warp
  // (at most about 13 px) lands, so its pixels skip the noise.
  const uniform = new Int8Array(tw * th).fill(-1);
  for (let j = 1; j < th - 1; j++) for (let i = 1; i < tw - 1; i++) {
    const k = tk[j * tw + i];
    if (k === STRUCT) continue;
    let same = true;
    for (let dj = -1; dj <= 1 && same; dj++) for (let di = -1; di <= 1; di++) if (tk[(j + dj) * tw + i + di] !== k) { same = false; break; }
    if (same) uniform[j * tw + i] = k;
  }
  // Two warp octaves: a broad one rounds off tile corners and long straight edges, a fine one
  // adds a natural wobble. Broad displacement moves neighbouring pixels together, so 1-tile paths
  // and creeks shift and meander rather than pinching off.
  // Pixels of uniform tiles also come through the 5×5 smoothing unchanged: every pixel within
  // 2 px of them lies in the same 3×3 block and warps (≤ 13 px) only within it.
  const fixed = u8(1, w * h);
  fixed.fill(0);
  const warpX = gridSampler(x0, y0, w, h, WARP_STEP, (x, y) => (vnoise(x / 26, y / 26, 1) - 0.5) * 18 + (vnoise(x / 7, y / 7, 3) - 0.5) * 7);
  const warpY = gridSampler(x0, y0, w, h, WARP_STEP, (x, y) => (vnoise(x / 26, y / 26, 2) - 0.5) * 18 + (vnoise(x / 7, y / 7, 4) - 0.5) * 7);
  for (let ly = 0; ly < h; ly++) {
    const y = y0 + ly, ty = Math.floor(y / TILE);
    for (let lx = 0; lx < w; lx++) {
      const x = x0 + lx, tx = Math.floor(x / TILE);
      const u = uniform[(ty - ty0) * tw + (tx - tx0)];
      if (u >= 0) { kind[ly * w + lx] = u; fixed[ly * w + lx] = 1; continue; }
      const base = kindAt(tx, ty);
      if (base === STRUCT) { kind[ly * w + lx] = STRUCT; continue; }
      const wx = x + warpX(x, y);
      const wy = y + warpY(x, y);
      const k = kindAt(Math.floor(wx / TILE), Math.floor(wy / TILE));
      kind[ly * w + lx] = k === STRUCT ? base : k;
    }
    if (ly % ROWS_PER_YIELD === 0) yield;
  }
  yield* smoothKinds(kind, w, h, fixed);
  const toLand = yield* distanceField(0, w, h, (i) => kind[i] !== WATER);
  const toWater = yield* distanceField(1, w, h, (i) => kind[i] === WATER);
  const toGrass = yield* distanceField(2, w, h, (i) => kind[i] === GRASS);
  const toNonGrass = yield* distanceField(3, w, h, (i) => kind[i] !== GRASS);
  // The broad meadow tint changes slowly: sample it every MEADOW_STEP px (on a grid fixed to the
  // world, so chunks agree) and blend between samples.
  const mx0 = Math.floor(x0 / MEADOW_STEP), my0 = Math.floor(y0 / MEADOW_STEP);
  const mw = Math.floor((x0 + w) / MEADOW_STEP) + 2 - mx0, mh = Math.floor((y0 + h) / MEADOW_STEP) + 2 - my0;
  const meadow = new Float32Array(mw * mh);
  for (let j = 0; j < mh; j++) for (let i = 0; i < mw; i++) meadow[j * mw + i] = fbm(((mx0 + i) * MEADOW_STEP) / 70, ((my0 + j) * MEADOW_STEP) / 70, 12);
  return { x0, y0, w, h, kind, toLand, toWater, toGrass, toNonGrass, meadow, mx0, my0, mw };
}

/** The meadow tint noise at world pixel (x, y), blended from the field's sample grid. */
function meadowAt(f: Field, x: number, y: number): number {
  const gx = x / MEADOW_STEP - f.mx0, gy = y / MEADOW_STEP - f.my0;
  const i = Math.floor(gx), j = Math.floor(gy), fx = gx - i, fy = gy - j;
  const o = j * f.mw + i, m = f.meadow;
  const top = m[o] + (m[o + 1] - m[o]) * fx, bottom = m[o + f.mw] + (m[o + f.mw + 1] - m[o + f.mw]) * fx;
  return top + (bottom - top) * fy;
}

/** Index of world pixel (x, y) in a field's arrays. */
const fi = (f: Field, x: number, y: number) => (y - f.y0) * f.w + (x - f.x0);

function groundColor(f: Field, x: number, y: number): RGB {
  const i = fi(f, x, y);
  const k = f.kind[i];
  const h = hash2(x, y, 3);
  const hc = hash2(x >> 1, y >> 1, 4); // 2x2-clustered noise: painterly dabs rather than speckle
  if (k === GRASS) {
    const n = fbm(x / 18, y / 18, 11) + (hc - 0.5) * 0.07;
    let c = n < 0.36 ? G[1] : n > 0.64 ? G[2] : G[0];
    const m = meadowAt(f, x, y); // broad meadow tint: sunny yellow-green to cool blue-green
    c = mix(c, m > 0.5 ? MEADOW_WARM : MEADOW_COOL, Math.min(0.35, Math.abs(m - 0.5) * 0.9));
    const blade = hash2(x, y, 5) > 0.968, tipBelow = hash2(x, y + 1, 5) > 0.968;
    if (blade) c = mix(c, G[3], 0.75);
    else if (tipBelow) c = mix(c, GHI, 0.7);
    if (f.toNonGrass[i] <= 1.01) c = mix(c, G[1], 0.55); // soft rim where meadow meets ground
    return c;
  }
  if (k === WATER) return W_MID; // painted per frame
  const list = k === SAND ? S : k === PATH ? P : ST;
  const n = fbm(x / 14, y / 14, 21) + (hc - 0.5) * 0.06;
  let c = n < 0.34 ? mix(list[0], list[1], 0.6) : n > 0.68 ? mix(list[0], list[2], 0.6) : list[0];
  if (k === SAND) {
    const dw = f.toWater[i];
    if (dw <= 4 || (dw <= 7 && hash2(x >> 1, y >> 1, 7) < (7 - dw) / 3.5)) c = mix(c, WET, 0.85);
    if (h > 0.994) c = list[2]; else if (h > 0.984) c = list[3];
  } else {
    // pebbles: dark stone with a light top
    if (h > 0.985) c = list[3];
    else if (hash2(x, y + 1, 3) > 0.985) c = list[2];
  }
  // Grass creeping over the edge, and a little shade under the grass lip.
  const dg = f.toGrass[i];
  const hg = hash2(x >> 1, y >> 1, 8);
  if (dg <= 1.5 && hg > 0.4) c = G[1];
  else if (dg <= 3 && hg > 0.8) c = mix(G[1], c, 0.3);
  else if (dg <= 3 && y > f.y0 && f.kind[i - f.w] === GRASS) c = mix(c, [60, 70, 40], 0.18);
  return c;
}

function waterColor(f: Field, x: number, y: number, frame: number): RGB {
  const i = fi(f, x, y);
  const d = f.toLand[i] + (hash2(x, y, 30) - 0.5) * 2.2;
  let c = d < 3 ? W_SHALLOW : d < 7 ? W_MID_SHALLOW : d < 14 ? W_MID : W_DEEP;
  // gentle depth gradient inside each band
  if (d >= 14) c = mix(W_MID, W_DEEP, Math.min(1, (d - 12) / 8));
  // drifting light ripples
  const r = vnoise((x + frame * 3) / 7, y / 2.3, 40);
  if (r > 0.8) c = mix(c, WHITE, 0.22);
  else if (r < 0.12 && d > 6) c = mix(c, W_DEEP, 0.35);
  // sparkles
  if (d > 4) {
    const s = 90 + frame;
    if (hash2(x, y, s) > 0.9988) return WHITE;
    if (hash2(x - 1, y, s) > 0.9988 || hash2(x + 1, y, s) > 0.9988 || hash2(x, y - 1, s) > 0.9988 || hash2(x, y + 1, s) > 0.9988) c = mix(c, FOAM, 0.6);
  }
  // shoreline foam, breathing between frames
  const wob = Math.sin(x * 0.45 + y * 0.31 + frame * Math.PI) * 0.6;
  const dl = f.toLand[i];
  if (dl <= 1.2 + wob * 0.4) return FOAM;
  if (dl <= 2.7 + wob && hash2(x, y, 31 + frame) > 0.5) c = mix(c, FOAM, 0.65);
  return c;
}

// ───────────────────────────── buildings (crisp, tile-aligned) ─────────────────────────────

const ROOF_DEF = rgb(C.wallTop), ROOF_DARK_DEF = rgb('#9a4a36'), ROOF_LIGHT_DEF = rgb('#e2906a');
const PLASTER = rgb(C.wall), PLASTER_SHADE = rgb(C.wallDark), TIMBER = rgb(C.timber), TIMBER_DARK = rgb('#5a3e28');
const LINE = rgb('#4a3426');
const PLANK = C.plank.map(rgb), GLASS = rgb(C.glass);

function drawStructure(p: PixBuf, code: TileCode, tx: number, ty: number, w: World) {
  const ox = tx * TILE, oy = ty * TILE;
  const at = (dx: number, dy: number) => w.tile(tx + dx, ty + dy);
  const put = (x: number, y: number, c: RGB) => p.setRGB(ox + x, oy + y, c[0], c[1], c[2]);

  // Floor planks fill floors, doorways, and the inner part of every wall tile (walls are thin).
  for (let y = 0; y < TILE; y++) {
    const row = Math.floor(y / 4);
    const seam = 2 + Math.floor(hash2(tx, ty * 4 + row, 6) * 12);
    for (let x = 0; x < TILE; x++) {
      let c = PLANK[row % 2 === 0 ? 0 : 2];
      if (hash2(ox + x, oy + y, 14) > 0.9) c = mix(c, PLANK[1], 0.4); // wood grain
      if (y % 4 === 3 || x === seam) c = PLANK[1];
      put(x, y, c);
    }
  }
  if (code !== '#') return;

  // '#': a thin wall (T px) along each side of the tile that faces outdoors, seen from above as a
  // ridge of roof-coloured tiles. North walls also show their short plaster inner face, sometimes
  // with a window, and cast a soft shadow onto the floor.
  const bld = w.map.buildings?.find((b) => tx >= b.x && tx < b.x + b.w && ty >= b.y && ty < b.y + b.h);
  const [ROOF, ROOF_DARK, ROOF_LIGHT] = bld ? roofTones(bld.style).map(rgb) : [ROOF_DEF, ROOF_DARK_DEF, ROOF_LIGHT_DEF];
  const out = (dx: number, dy: number) => { const t = at(dx, dy); return t !== '#' && t !== '_' && t !== 'D'; };
  const n = out(0, -1), s = out(0, 1), wst = out(-1, 0), e = out(1, 0);
  const T = 5, FACE = 6;
  const x0 = wst ? T : 0, x1 = e ? TILE - T - 1 : TILE - 1;
  const ridge = (x: number, y: number) => {
    const band = Math.floor((oy + y) / 3), off = band % 2 ? 3 : 0;
    const ly = (oy + y) % 3, lx = (ox + x + off) % 6;
    if (ly === 2 || lx === 0) return ROOF_DARK;
    if (ly === 0 && lx >= 2 && lx <= 4) return ROOF_LIGHT;
    return ROOF;
  };
  // inner plaster face of a north wall, with its shadow on the floor
  if (n && !s) {
    for (let y = T; y < T + FACE; y++) for (let x = x0; x <= x1; x++) {
      const c = y === T ? TIMBER : y === T + FACE - 1 ? mix(PLASTER, PLASTER_SHADE, 0.6) : hash2(ox + x, oy + y, 16) > 0.9 ? PLASTER_SHADE : PLASTER;
      put(x, y, c);
    }
    if (!wst && !e && hash2(tx, ty, 77) < 0.5) {
      for (let y = T + 1; y < T + FACE - 1; y++) for (let x = 5; x < 11; x++) put(x, y, x === 5 || x === 10 || x === 8 ? TIMBER_DARK : GLASS);
      put(6, T + 1, WHITE);
    }
    for (let y = T + FACE; y < T + FACE + 3; y++) for (let x = x0; x <= x1; x++) p.tint(ox + x, oy + y, 0.72 + (y - T - FACE) * 0.08, 4);
  }
  // shadow from a west wall onto the floor beside it
  if (wst && !e) for (let x = T; x < T + 2; x++) for (let y = n ? T + FACE : 0; y < (s ? TILE - T : TILE); y++) p.tint(ox + x, oy + y, 0.8 + (x - T) * 0.08, 3);
  // wall tops
  for (let y = 0; y < TILE; y++) for (let x = 0; x < TILE; x++) {
    const onWall = (n && y < T) || (s && y >= TILE - T) || (wst && x < T) || (e && x >= TILE - T);
    if (onWall) put(x, y, ridge(x, y));
  }
  // soft warm edges: dark on the outside, a darker lip on the inside
  if (n) for (let x = 0; x < TILE; x++) put(x, 0, LINE);
  if (s) for (let x = 0; x < TILE; x++) { put(x, TILE - 1, LINE); if (x >= x0 && x <= x1) put(x, TILE - T, ROOF_DARK); }
  if (wst) for (let y = 0; y < TILE; y++) { put(0, y, LINE); if (!(n && y < T) && !(s && y >= TILE - T)) put(T - 1, y, ROOF_DARK); }
  if (e) for (let y = 0; y < TILE; y++) { put(TILE - 1, y, LINE); if (!(n && y < T) && !(s && y >= TILE - T)) put(TILE - T, y, ROOF_DARK); }
}

const FENCE = rgb(C.fence), FENCE_DARK = rgb('#6a4a2e'), FENCE_LIGHT = rgb('#c8986a');
const PICKET = rgb('#f4f0e6'), PICKET_DARK = rgb('#c8c0b0');

/**
 * Walls, fences and hedgerows along their smooth lines (MapData.boundaries), stamped once per
 * sample a pixel apart. Each pixel keeps the strongest part that covers it (shadow < face < cap for
 * a wall, shadow < rail < post for a fence, shadow < side < crown for a hedge), then is painted
 * once, so overlapping stamps never darken twice.
 * A stamp reaches at most 16 px from its sample, so a chunk only needs the samples within that.
 */
function drawBoundaries(p: PixBuf, bs: Boundary[]) {
  // The working window is the chunk plus a pixel each side, so outlines see their neighbours.
  const R = 16, W = p.w + 2, H = p.h + 2, X0 = p.x0 - 1, Y0 = p.y0 - 1;
  const near = bs.filter((b) => !(b.box[2] < X0 - R || b.box[0] > X0 + W + R || b.box[3] < Y0 - R || b.box[1] > Y0 + H + R));
  if (!near.length) return;
  const cls = new Uint8Array(W * H), along = new Float32Array(W * H), u = new Float32Array(W * H), v = new Float32Array(W * H);
  const mark = (x: number, y: number, c: number, s: number, a: number, b: number) => {
    const lx = x - X0, ly = y - Y0;
    if (lx < 0 || ly < 0 || lx >= W || ly >= H) return;
    const i = ly * W + lx;
    if (c < cls[i]) return;
    cls[i] = c; along[i] = s; u[i] = a; v[i] = b;
  };
  for (const b of near) {
    const pts = b.pts;
    for (let i = 0; i < pts.length; i += 4) {
      const sx = pts[i], sy = pts[i + 1], s = pts[i + 2];
      if (pts[i + 3] || sx < X0 - R || sx > X0 + W + R || sy < Y0 - R || sy > Y0 + H + R) continue;
      const cx = Math.round(sx), cy = Math.round(sy);
      if (b.kind === 'stone') {
        // The cap sits a little above the line; the face hangs below it to the line, then a shadow.
        for (let dx = -4; dx <= 4; dx++) {
          if (Math.abs(dx) < 4) for (let dy = 4; dy <= 6; dy++) mark(cx + dx, cy + dy, 1, s, 0, 0);
          if (Math.abs(dx) < 4) for (let dy = -4; dy <= 3; dy++) mark(cx + dx, cy + dy, 2, s, dy + 4, 0);
          for (let dy = -9; dy <= -1; dy++) {
            const ex = dx / 4.4, ey = (dy + 5) / 3.8;
            if (ex * ex + ey * ey <= 1) mark(cx + dx, cy + dy, 3, s, dx, dy + 5);
          }
        }
      } else if (b.kind === 'hedge') {
        // A rounded crown of leaves, bumpy along its length, over a darker side and a shadow.
        const bump = hash2(Math.floor(s / 7), 0, 69) * 2;
        for (let dx = -6; dx <= 6; dx++) {
          if (Math.abs(dx) < 6) for (let dy = 5; dy <= 7; dy++) mark(cx + dx, cy + dy, 1, s, 0, 0);
          if (Math.abs(dx) < 6) for (let dy = -3; dy <= 4; dy++) mark(cx + dx, cy + dy, 6, s, dy + 3, dx);
          for (let dy = -13; dy <= 0; dy++) {
            const ex = dx / 6.4, ey = (dy + 6) / (6 + bump);
            if (ex * ex + ey * ey <= 1) mark(cx + dx, cy + dy, 7, s, dx, dy + 6);
          }
        }
      } else if (b.kind === 'picket') {
        mark(cx, cy + 1, 1, s, 0, 0);
        mark(cx, cy - 6, 4, s, 2, 0); mark(cx, cy - 2, 4, s, 2, 0);
        if (s % 3 < 1.2) for (let dy = -9; dy <= 0; dy++) mark(cx, cy + dy, 5, s, 2, dy);
      } else {
        for (let dx = -1; dx <= 1; dx++) for (let dy = 1; dy <= 2; dy++) mark(cx + dx, cy + dy, 1, s, 0, 0);
        mark(cx, cy - 7, 4, s, 0, 0); mark(cx, cy - 6, 4, s, 1, 0);
        mark(cx, cy - 3, 4, s, 0, 0); mark(cx, cy - 2, 4, s, 1, 0);
        if (s % 11 < 1.5) for (let dy = -9; dy <= 0; dy++) { mark(cx, cy + dy, 5, s, 0, dy); mark(cx + 1, cy + dy, 5, s, 1, dy); }
      }
    }
  }
  for (let ly = 1; ly < H - 1; ly++) for (let lx = 1; lx < W - 1; lx++) {
    const i = ly * W + lx, c = cls[i];
    if (!c) continue;
    const x = X0 + lx, y = Y0 + ly, s = along[i];
    if (c === 1) { p.tint(x, y, 0.74, 3); continue; }
    let col: RGB;
    if (c === 2) { // the wall's face: courses of stone, darker toward the foot
      const d = u[i], course = Math.floor(d / 3), t = s + course * 2.5;
      col = d % 3 < 1 || t % 6 < 1 ? ROCK[3] : mix(ROCK[0], ROCK[2], hash2(Math.floor(t / 6), course, 66) * 0.6);
      col = mix(col, ROCK[3], d * 0.04);
      if (hash2(x, y, 67) > 0.95) col = mix(col, MOSS, 0.55);
    } else if (c === 3) { // the capstones: lit from the north-west
      const side = (u[i] + v[i]) / 5;
      col = s % 5 < 1 ? ROCK[2] : mix(ROCK[0], ROCK[1], hash2(Math.floor(s / 5), 0, 65) * 0.7);
      col = side > 0 ? mix(col, ROCK[2], Math.min(0.6, side * 0.5)) : mix(col, [236, 230, 214], Math.min(0.35, -side * 0.3));
      if (hash2(x, y, 68) > 0.93) col = mix(col, MOSS, 0.5);
    } else if (c === 6 || c === 7) { // hedge: leaf clumps, lit from the north-west, hawthorn flowers and haws
      const leaf = hash2(x, y, 71), shift = Math.floor(hash2(Math.floor(y / 5), 0, 73) * 5);
      const gx = x + shift, fx = gx % 5, fy = y % 5, clump = hash2(Math.floor(gx / 5), Math.floor(y / 5), 70);
      const side = c === 6 ? 0.7 + u[i] * 0.06 : (u[i] + v[i]) / 8;
      col = mix(HEDGE[1], HEDGE[2], clump * 0.7);
      if (fx + fy <= 2 && leaf > 0.3) col = mix(col, HEDGE[0], 0.7); // each clump lit on its upper left
      else if (fx + fy >= 6) col = mix(col, HEDGE[3], 0.45);
      if (leaf > 0.9) col = HEDGE[0];
      if (c === 6) col = mix(col, HEDGE[3], Math.min(0.85, side));
      else if (side < -0.3) col = mix(col, HEDGE_HI, Math.min(0.7, -side * 0.7));
      else if (side > 0.3) col = mix(col, HEDGE[3], Math.min(0.6, side * 0.5));
      if (c === 7 && leaf > 0.985) col = hash2(x, y, 72) > 0.5 ? HAWTHORN : HAW;
      // A soft dark edge where the hedge meets the ground.
      if (cls[i - 1] < 6 || cls[i + 1] < 6 || cls[i - W] < 6 || cls[i + W] < 6) col = mix(col, HEDGE[3], 0.65);
    } else if (c === 4) col = u[i] === 2 ? PICKET_DARK : u[i] ? FENCE_DARK : FENCE_LIGHT; // rails
    else if (u[i] === 2) col = v[i] === -9 ? PICKET_DARK : v[i] > -2 ? PICKET_DARK : PICKET; // pickets
    else col = v[i] === -9 ? FENCE_LIGHT : u[i] ? FENCE_DARK : FENCE; // posts
    p.setRGB(x, y, col[0], col[1], col[2]);
  }
}

function drawFlowers(p: PixBuf, f: Field, tx: number, ty: number) {
  for (let i = 0; i < 5; i++) {
    const x = tx * TILE + 2 + Math.floor(hash2(tx, ty, 30 + i) * 12), y = ty * TILE + 2 + Math.floor(hash2(tx, ty, 40 + i) * 12);
    if (f.kind[fi(f, x, y)] !== GRASS) continue;
    const petal = rgb(C.flower[Math.floor(hash2(tx, ty, 50 + i) * C.flower.length)]);
    for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) p.setRGB(x + dx, y + dy, petal[0], petal[1], petal[2]);
    p.setRGB(x, y, 242, 200, 74);
    p.tint(x, y + 2, 0.85);
  }
}

/**
 * RGBA pixels for a window of the world, addressed in world pixels. Plain memory rather than a
 * canvas, so the ground can be painted (and tested) without a DOM.
 */
export class PixBuf {
  readonly data: Uint8ClampedArray<ArrayBuffer>;
  constructor(readonly x0: number, readonly y0: number, readonly w: number, readonly h: number) {
    this.data = new Uint8ClampedArray(w * h * 4);
  }
  private at(x: number, y: number): number {
    const lx = x - this.x0, ly = y - this.y0;
    return lx < 0 || ly < 0 || lx >= this.w || ly >= this.h ? -1 : (ly * this.w + lx) * 4;
  }
  setRGB(x: number, y: number, r: number, g: number, b: number) {
    const o = this.at(x, y);
    if (o < 0) return;
    const d = this.data;
    d[o] = r; d[o + 1] = g; d[o + 2] = b; d[o + 3] = 255;
  }
  /** Multiply a pixel's colour (f < 1 darkens), adding `cool` to blue. */
  tint(x: number, y: number, f: number, cool = 0) {
    const o = this.at(x, y);
    if (o < 0) return;
    const d = this.data;
    d[o] = Math.min(255, d[o] * f); d[o + 1] = Math.min(255, d[o + 1] * f); d[o + 2] = Math.min(255, d[o + 2] * f + cool);
  }
}

// ── elevation (S11): hill shading from the map's heights, and cliff faces ──

/** The map's ground height at world pixel (x, y), bilinear between tile centres. */
const WORN_GRASS = rgb('#9aa45a'), EARTH = rgb('#9a7a52'), EARTH_DARK = rgb('#86684a'), EARTH_RIM = rgb('#6a5238'), PEBBLE = rgb('#c8b494');
const MUD = rgb('#5e4a34'), MUD_DARK = rgb('#4e3c2a'), MUD_WET = rgb('#8a7a66'), PUDDLE = rgb('#4e6670'), GLINT = rgb('#b8ccd4');

/**
 * Lived-on ground (MapData.wear), painted at the grass's own pixel quality: fixed palette tones,
 * never soft blends.
 * - Trodden grass yellows in dithered steps.
 * - Bare earth and mud are crisp patches of speckled tones, with a dark one-pixel rim where they
 *   meet the grass, and a few tufts of grass left at the edge.
 * - On a road, the worst of it holds puddles.
 */
function worn(c: RGB, x: number, y: number, v: number, road: boolean): RGB {
  const dither = hash2(x, y, 99), clump = hash2(x >> 1, y >> 1, 100); // texture in 2 × 2 clumps, like the grass
  if (road) { // now and then a puddle in a hollow of the road, rimmed with mud, a gleam of sky in it
    const q = (px: number, py: number) => vnoise(px / 7, py / 5, 96) * 0.7 + vnoise(px / 3, py / 3, 97) * 0.3 - (0.86 - (v - 0.6) * 0.1);
    if (v < 0.6 || q(x, y) < 0) return c;
    if (q(x, y) < 0.025 || q(x - 1, y) < 0 || q(x, y - 1) < 0) return MUD;
    return dither > 0.94 || (q(x - 1, y - 1) < 0.03 && dither > 0.5) ? GLINT : PUDDLE;
  }
  // How far into bare earth (> 0) or mud (> 0) this pixel is; the neighbours give the rim.
  const bare = (px: number, py: number) => v * 0.95 - (vnoise(px / 11, py / 11, 91) * 0.65 + vnoise(px / 4, py / 4, 92) * 0.35) - 0.12;
  const mud = (px: number, py: number) => (v > 0.6 ? vnoise(px / 9, py / 7, 93) - (0.82 + (1 - v) * 0.3) : -1);
  const edge = (f: (px: number, py: number) => number) => f(x - 1, y) <= 0 || f(x + 1, y) <= 0 || f(x, y - 1) <= 0 || f(x, y + 1) <= 0;
  if (mud(x, y) > 0) {
    if (edge(mud)) return EARTH_DARK;
    return dither > 0.95 ? MUD_WET : clump > 0.62 ? MUD_DARK : MUD;
  }
  if (bare(x, y) > 0) {
    if (edge(bare)) return dither > 0.7 ? WORN_GRASS : EARTH_RIM;
    const d = bare(x, y);
    if (d < 0.05 && dither > 0.82) return WORN_GRASS; // a tuft hanging on at the edge
    return dither > 0.96 ? PEBBLE : clump > 0.66 ? EARTH_DARK : EARTH;
  }
  // Trodden grass: yellowed in steps, dithered between them, so no pixel is a blend.
  const step = Math.floor(Math.min(1, v * 1.4) * 3 + dither * 0.999) / 3;
  return step > 0 ? mix(c, WORN_GRASS, step * 0.45) : c;
}

/**
 * Cartwheel ruts along a road: two darker grooves a third of the way in from each verge. The
 * road's width is measured across it, along whichever axis is narrower, within the field margin.
 */
function ruts(f: Field, x: number, y: number, c: RGB): RGB {
  const path = (px: number, py: number) => px >= f.x0 && py >= f.y0 && px < f.x0 + f.w && py < f.y0 + f.h && f.kind[fi(f, px, py)] === PATH;
  const reach = (dx: number, dy: number) => { let d = 0; while (d < 30 && path(x + dx * (d + 1), y + dy * (d + 1))) d++; return d; };
  const l = reach(-1, 0), r = reach(1, 0), u = reach(0, -1), d = reach(0, 1);
  const [a, wdt] = l + r <= u + d ? [l, l + r + 1] : [u, u + d + 1];
  if (wdt < 14 || wdt > 44 || Math.max(l + r, u + d) < 30) return c;
  const off = Math.min(Math.abs(a - wdt * 0.3), Math.abs(a - wdt * 0.7));
  if (off < 1) return mix(c, EARTH_DARK, 0.42);
  if (off < 2) return mix(c, [216, 190, 150], 0.18);
  return c;
}

function heightAt(hs: Float32Array, mw: number, mh: number, x: number, y: number): number {
  const gx = Math.max(0, Math.min(mw - 1.001, x / TILE - 0.5)), gy = Math.max(0, Math.min(mh - 1.001, y / TILE - 0.5));
  const i = Math.floor(gx), j = Math.floor(gy), fx = gx - i, fy = gy - j, o = j * mw + i;
  const top = hs[o] + (hs[o + 1] - hs[o]) * fx, bottom = hs[o + mw] + (hs[o + mw + 1] - hs[o + mw]) * fx;
  return top + (bottom - top) * fy;
}

/**
 * Light from the north-west: slopes facing it are a little brighter, slopes facing away darker,
 * and high ground a touch warmer. Returns a brightness factor around 1.
 */
function hillShade(hs: Float32Array, mw: number, mh: number, x: number, y: number): number {
  const d = 7, s = TILE / (2 * d);
  const dx = (heightAt(hs, mw, mh, x + d, y) - heightAt(hs, mw, mh, x - d, y)) * s;
  const dy = (heightAt(hs, mw, mh, x, y + d) - heightAt(hs, mw, mh, x, y - d)) * s;
  const lit = Math.max(-0.3, Math.min(0.22, (dx + dy) * 0.95));
  return 1 + lit + Math.min(0.06, heightAt(hs, mw, mh, x, y) * 0.02);
}

const HEDGE = [rgb('#6a9a44'), rgb('#4e8236'), rgb('#3a6a2a'), rgb('#24461a')], HEDGE_HI = rgb('#9ac45a');
const HAWTHORN = rgb('#f4efe0'), HAW = rgb('#b8403a');
const ROCK = [rgb('#b4ab98'), rgb('#9a907c'), rgb('#7c7262'), rgb('#5e5648')];
const MOSS = rgb('#6a8a3e');

/**
 * A cliff tile: the rock face where the ground steps up. Grass lips its top edge (unless the face
 * goes on above), strata and cracks run across it, it darkens toward its foot, and its open ends
 * catch the light (west) or fall into shade (east).
 */
function drawCliff(p: PixBuf, tx: number, ty: number, w: World) {
  const top = w.tile(tx, ty - 1) !== 'c', foot = w.tile(tx, ty + 1) !== 'c';
  const westEnd = w.tile(tx - 1, ty) !== 'c', eastEnd = w.tile(tx + 1, ty) !== 'c';
  for (let ly = 0; ly < TILE; ly++) for (let lx = 0; lx < TILE; lx++) {
    const x = tx * TILE + lx, y = ty * TILE + ly;
    const lip = top ? 2 + Math.floor(hash2(x >> 1, ty, 41) * 3) : -1;
    let c: RGB;
    if (ly <= lip) c = ly === lip ? G[3] : hash2(x, y, 42) > 0.5 ? G[1] : G[0];
    else {
      const t = ly / (TILE - 1);
      c = mix(ROCK[0], ROCK[2], Math.min(1, t * 0.9 + (hash2(x >> 2, y >> 1, 43) - 0.5) * 0.25));
      const band = (ly + Math.floor(hash2(x >> 3, ty, 44) * 4)) % 5;
      if (band === 0) c = mix(c, ROCK[3], 0.45); else if (band === 1) c = mix(c, ROCK[0], 0.3);
      if (hash2(x >> 1, ty * 13 + 5, 45) > 0.9 && ly > lip + 2) c = mix(c, ROCK[3], 0.7); // a crack
      if (ly < lip + 4 && hash2(x, y, 46) > 0.8) c = mix(c, MOSS, 0.6); // moss under the lip
      if (westEnd && lx < 3) c = mix(c, ROCK[0], 0.4 * (3 - lx) / 3);
      if (eastEnd && lx > 12) c = mix(c, ROCK[3], 0.35 * (lx - 12) / 3);
      if (foot && ly >= TILE - 2) c = mix(c, [52, 48, 40], 0.45);
    }
    p.setRGB(x, y, c[0], c[1], c[2]);
  }
}

/** One painted chunk: its pixel window and one or two animation frames (two only if it has water). */
export interface GroundChunk {
  x0: number; y0: number; w: number; h: number;
  frames: Uint8ClampedArray<ArrayBuffer>[];
}

/**
 * Paints the ground for `size` × `size` tiles starting at tile (tx0, ty0), clipped to the world.
 * A generator: it yields every few rows; drain it (see `paintGroundChunkNow`) to paint at once.
 */
export function* paintGroundChunk(world: World, tx0: number, ty0: number, size = CHUNK): Generator<void, GroundChunk> {
  const tx1 = Math.min(world.width, tx0 + size), ty1 = Math.min(world.height, ty0 + size);
  const x0 = tx0 * TILE, y0 = ty0 * TILE, w = (tx1 - tx0) * TILE, h = (ty1 - ty0) * TILE;
  // the field's window: the chunk plus a margin, clipped to the world
  const fx0 = Math.max(0, x0 - MARGIN), fy0 = Math.max(0, y0 - MARGIN);
  const fx1 = Math.min(world.width * TILE, x0 + w + MARGIN), fy1 = Math.min(world.height * TILE, y0 + h + MARGIN);
  const f = yield* buildField(world, fx0, fy0, fx1 - fx0, fy1 - fy0);

  const base = new PixBuf(x0, y0, w, h);
  const hs = world.map.heights;
  // Hill shading changes slowly: sample it every 4 px on a world-fixed grid, so chunks agree.
  const shadeAt = hs ? gridSampler(x0, y0, w, h, 4, (x, y) => hillShade(hs, world.width, world.height, x, y)) : null;
  const wr = world.map.wear;
  const wearAt = wr ? gridSampler(x0, y0, w, h, 4, (x, y) => heightAt(wr, world.width, world.height, x, y)) : null;
  let water = false;
  for (let y = y0; y < y0 + h; y++) {
    for (let x = x0; x < x0 + w; x++) {
      const k = f.kind[fi(f, x, y)];
      if (k === STRUCT) continue;
      if (k === WATER) water = true;
      let c = groundColor(f, x, y);
      if (k === PATH) c = ruts(f, x, y, c);
      if (wearAt && (k === GRASS || k === PATH)) { const v = wearAt(x, y); if (v > 0.02) c = worn(c, x, y, v, k === PATH); }
      if (shadeAt && k !== WATER) { const b = shadeAt(x, y); base.setRGB(x, y, c[0] * b, c[1] * b, c[2] * b * (b < 1 ? 1.03 : 1)); }
      else base.setRGB(x, y, c[0], c[1], c[2]);
    }
    if ((y - y0) % ROWS_PER_YIELD === 0) yield;
  }
  for (let ty = ty0; ty < ty1; ty++) {
    for (let tx = tx0; tx < tx1; tx++) {
      const t = world.tile(tx, ty);
      if (t === ',') drawFlowers(base, f, tx, ty);
      else if (t === 'c') drawCliff(base, tx, ty, world);
      else if (t === '#' || t === '_' || t === 'D') drawStructure(base, t, tx, ty, world);
      // shade on the ground just south of a wall's or a cliff's face
      const above = world.tile(tx, ty - 1);
      if ((above === '#' || above === 'c') && t !== '#' && t !== 'D' && t !== '_' && t !== 'c') {
        for (let y = 0; y < 4; y++) for (let x = 0; x < TILE; x++) {
          if (f.kind[fi(f, tx * TILE + x, ty * TILE + y)] !== WATER) base.tint(tx * TILE + x, ty * TILE + y, 0.74 + y * 0.065, 3);
        }
      }
    }
    if ((ty - ty0) % 3 === 0) yield;
  }
  if (world.map.boundaries) drawBoundaries(base, world.map.boundaries);
  const frames = [base.data];
  if (water) {
    const second = new PixBuf(x0, y0, w, h);
    second.data.set(base.data);
    frames.push(second.data);
    for (let frame = 0; frame < 2; frame++) {
      const p = frame === 0 ? base : second;
      for (let y = y0; y < y0 + h; y++) {
        for (let x = x0; x < x0 + w; x++) {
          if (f.kind[fi(f, x, y)] !== WATER) continue;
          const c = waterColor(f, x, y, frame);
          p.setRGB(x, y, c[0], c[1], c[2]);
        }
        if ((y - y0) % ROWS_PER_YIELD === 0) yield;
      }
    }
  }
  return { x0, y0, w, h, frames };
}

/** Paints a chunk in one go. */
export function paintGroundChunkNow(world: World, tx0: number, ty0: number, size = CHUNK): GroundChunk {
  const gen = paintGroundChunk(world, tx0, ty0, size);
  for (;;) {
    const r = gen.next();
    if (r.done) return r.value;
  }
}
