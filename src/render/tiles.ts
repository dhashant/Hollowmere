import { TILE } from '../core/constants';
import { hash2 } from '../core/rng';
import type { TileCode } from '../data/maps/builder';
import type { World } from '../game/world';
import { roofTones } from './buildings';
import { C } from './palette';
import { Px, parseColor } from './px';

/*
 * Hand-painted ground. Terrain is decided per pixel, not per tile: each pixel looks up its tile
 * through a smooth noise warp, so the borders between sand, grass, path and water wander
 * organically instead of following the tile grid. Distance fields then add the soft touches:
 * turquoise shallows that deepen offshore, wet sand at the waterline, foam, grass creeping onto
 * paths, and gentle shade under grass lips and walls. Buildings stay crisp and tile-aligned.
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
    case '#': case '_': case 'D': return STRUCT;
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

/** Approximate euclidean distance (in pixels) to the nearest pixel where `hit` is true, capped. */
function distanceField(w: number, h: number, hit: (i: number) => boolean, cap = 40): Float32Array {
  const d = new Float32Array(w * h);
  for (let i = 0; i < d.length; i++) d[i] = hit(i) ? 0 : cap;
  const D = 1.414;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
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
  for (let y = h - 1; y >= 0; y--) for (let x = w - 1; x >= 0; x--) {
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
  return d;
}

// Precomputed colours
const G = C.grass.map(rgb), GHI = rgb(C.grassHi);
const MEADOW_WARM = rgb('#9cba52'), MEADOW_COOL = rgb('#4e9a5a');
const S = C.sand.map(rgb), WET = rgb(C.wetSand);
const P = C.path.map(rgb), ST = C.stone.map(rgb);
const W_SHALLOW = rgb(C.water[2]), W_MID_SHALLOW = rgb(C.waterShallow), W_MID = rgb(C.water[0]), W_DEEP = rgb(C.waterDeep);
const FOAM = rgb(C.foam), WHITE: RGB = [255, 255, 255];

interface Field {
  w: number; h: number;
  kind: Uint8Array;
  toLand: Float32Array; toWater: Float32Array; toGrass: Float32Array; toNonGrass: Float32Array;
}

/**
 * Majority filter (5x5): every ground pixel takes the most common ground kind around it. This
 * rounds off thin spurs and specks left by the warp, so staircase coasts read as smooth curves.
 */
function smoothKinds(kind: Uint8Array, w: number, h: number) {
  const src = kind.slice();
  const counts = new Int32Array(6);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = y * w + x;
    if (src[i] === STRUCT) continue;
    counts.fill(0);
    for (let dy = -2; dy <= 2; dy++) {
      const yy = Math.min(h - 1, Math.max(0, y + dy));
      for (let dx = -2; dx <= 2; dx++) counts[src[yy * w + Math.min(w - 1, Math.max(0, x + dx))]]++;
    }
    let best = src[i], bestN = counts[best];
    for (let k = 0; k < STRUCT; k++) if (counts[k] > bestN) { best = k; bestN = counts[k]; }
    kind[i] = best;
  }
}

function buildField(world: World): Field {
  const w = world.width * TILE, h = world.height * TILE;
  const kind = new Uint8Array(w * h);
  // Two warp octaves: a broad one rounds off tile corners and long straight edges, a fine one
  // adds a natural wobble. Broad displacement moves neighbouring pixels together, so 1-tile paths
  // and creeks shift and meander rather than pinching off.
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const base = kindOf(world.tile(Math.floor(x / TILE), Math.floor(y / TILE)));
    if (base === STRUCT) { kind[y * w + x] = STRUCT; continue; }
    const wx = x + (vnoise(x / 26, y / 26, 1) - 0.5) * 18 + (vnoise(x / 7, y / 7, 3) - 0.5) * 7;
    const wy = y + (vnoise(x / 26, y / 26, 2) - 0.5) * 18 + (vnoise(x / 7, y / 7, 4) - 0.5) * 7;
    const k = kindOf(world.tile(Math.floor(wx / TILE), Math.floor(wy / TILE)));
    kind[y * w + x] = k === STRUCT ? base : k;
  }
  smoothKinds(kind, w, h);
  return {
    w, h, kind,
    toLand: distanceField(w, h, (i) => kind[i] !== WATER),
    toWater: distanceField(w, h, (i) => kind[i] === WATER),
    toGrass: distanceField(w, h, (i) => kind[i] === GRASS),
    toNonGrass: distanceField(w, h, (i) => kind[i] !== GRASS),
  };
}

function groundColor(f: Field, x: number, y: number): RGB {
  const i = y * f.w + x;
  const k = f.kind[i];
  const h = hash2(x, y, 3);
  const hc = hash2(x >> 1, y >> 1, 4); // 2x2-clustered noise: painterly dabs rather than speckle
  if (k === GRASS) {
    const n = fbm(x / 18, y / 18, 11) + (hc - 0.5) * 0.07;
    let c = n < 0.36 ? G[1] : n > 0.64 ? G[2] : G[0];
    const m = fbm(x / 70, y / 70, 12); // broad meadow tint: sunny yellow-green to cool blue-green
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
  else if (dg <= 3 && y > 0 && f.kind[i - f.w] === GRASS) c = mix(c, [60, 70, 40], 0.18);
  return c;
}

function waterColor(f: Field, x: number, y: number, frame: number): RGB {
  const i = y * f.w + x;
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

function drawStructure(p: Px, code: TileCode, tx: number, ty: number, w: World) {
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

function drawFence(p: Px, tx: number, ty: number, w: World) {
  const ox = tx * TILE, oy = ty * TILE;
  const at = (dx: number, dy: number) => w.tile(tx + dx, ty + dy);
  const put = (x: number, y: number, c: RGB) => p.setRGB(ox + x, oy + y, c[0], c[1], c[2]);
  const h = at(-1, 0) === 'x' || at(1, 0) === 'x';
  const v = at(0, -1) === 'x' || at(0, 1) === 'x';
  // little contact shadow on the grass
  for (let x = 4; x < 12; x++) p.tint(ox + x, oy + 13, 0.82);
  if (h) for (let x = 0; x < TILE; x++) { put(x, 6, FENCE_LIGHT); put(x, 7, FENCE_DARK); put(x, 10, FENCE); put(x, 11, FENCE_DARK); }
  if (v) for (let y = 0; y < TILE; y++) { put(6, y, FENCE_LIGHT); put(9, y, FENCE); put(10, y, FENCE_DARK); }
  for (let y = 3; y < 13; y++) { put(7, y, FENCE_LIGHT); put(8, y, FENCE_DARK); }
  put(7, 2, FENCE_LIGHT); put(8, 2, FENCE);
}

function drawFlowers(p: Px, f: Field, tx: number, ty: number) {
  for (let i = 0; i < 5; i++) {
    const x = tx * TILE + 2 + Math.floor(hash2(tx, ty, 30 + i) * 12), y = ty * TILE + 2 + Math.floor(hash2(tx, ty, 40 + i) * 12);
    if (f.kind[y * f.w + x] !== GRASS) continue;
    const petal = rgb(C.flower[Math.floor(hash2(tx, ty, 50 + i) * C.flower.length)]);
    for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) p.setRGB(x + dx, y + dy, petal[0], petal[1], petal[2]);
    p.setRGB(x, y, 242, 200, 74);
    p.tint(x, y + 2, 0.85);
  }
}

/** Renders the whole ground layer (two water animation frames). */
export function renderGround(world: World): HTMLCanvasElement[] {
  const f = buildField(world);
  const base = new Px(f.w, f.h);
  for (let y = 0; y < f.h; y++) for (let x = 0; x < f.w; x++) {
    if (f.kind[y * f.w + x] === STRUCT) continue;
    const c = groundColor(f, x, y);
    base.setRGB(x, y, c[0], c[1], c[2]);
  }
  for (let ty = 0; ty < world.height; ty++) for (let tx = 0; tx < world.width; tx++) {
    const t = world.tile(tx, ty);
    if (t === ',') drawFlowers(base, f, tx, ty);
    else if (t === 'x') drawFence(base, tx, ty, world);
    else if (t === '#' || t === '_' || t === 'D') drawStructure(base, t, tx, ty, world);
    // shade on the ground just south of a wall's front face
    if (world.tile(tx, ty - 1) === '#' && t !== '#' && t !== 'D' && t !== '_') {
      for (let y = 0; y < 4; y++) for (let x = 0; x < TILE; x++) {
        const i = (ty * TILE + y) * f.w + tx * TILE + x;
        if (f.kind[i] !== WATER) base.tint(tx * TILE + x, ty * TILE + y, 0.74 + y * 0.065, 3);
      }
    }
  }
  const frames: HTMLCanvasElement[] = [];
  for (let frame = 0; frame < 2; frame++) {
    const p = frame === 0 ? base : new Px(f.w, f.h);
    if (frame > 0) p.copyFrom(base);
    for (let y = 0; y < f.h; y++) for (let x = 0; x < f.w; x++) {
      if (f.kind[y * f.w + x] !== WATER) continue;
      const c = waterColor(f, x, y, frame);
      p.setRGB(x, y, c[0], c[1], c[2]);
    }
    frames.push(p.done());
  }
  return frames;
}

/** One pixel per tile, for the minimap. */
export function minimapColor(code: TileCode): string {
  switch (code) {
    case '~': return C.water[0];
    case ':': return C.sand[0];
    case '=': return C.path[0];
    case 's': return C.stone[0];
    case '#': return C.wallTop;
    case '_': case 'D': return C.plank[0];
    case 'x': return C.fence;
    default: return C.grass[0];
  }
}
