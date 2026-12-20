import { hash2 } from '../../core/rng';
import { C } from '../palette';
import { type HiCanvas, Px, lh, lw, shade } from '../px';
import { K, registerScenery, SCENERY, VARIANTS } from './shared';

// ───────────────────────────── scenery ─────────────────────────────

/**
 * Painterly foliage clump: five tones by light direction (upper-left sun), broken up by 2x2 leaf
 * clusters so the edges between tones look like leaves rather than bands.
 */
export function foliage(p: Px, bx: number, by: number, rx: number, ry: number, leaves: string[], seed: number) {
  p.ellipse(bx, by, rx, ry, (_x, _y, nx, ny, fx, fy) => {
    const r = Math.hypot(nx, ny);
    const n1 = hash2(Math.floor(fx * 1.5), Math.floor(fy * 1.5), seed); // leaf-sized clusters
    if (r > 0.86 && n1 > 0.55) return null; // scalloped, leafy edge
    const l = -nx * 0.55 - ny * 0.85 + (hash2(Math.floor(fx * 0.7), Math.floor(fy * 0.7), seed + 7) - 0.5) * 0.4 + (n1 - 0.5) * 0.22;
    if (l > 0.8) return leaves[4];
    if (l > 0.42) return leaves[3];
    if (l > -0.05) return leaves[2];
    if (l > -0.5) return leaves[1];
    return leaves[0];
  });
}

export function treeSprite(leaves: string[], w: number, h: number, seed: number, fruit?: string): HTMLCanvasElement {
  const p = new Px(w, h, K);
  const cx = w / 2;
  // trunk with roots, shaded by the canopy above (wider for bigger trees)
  const tw = Math.max(4, Math.round(w / 6));
  const th = Math.round(h * 0.34);
  const tx = Math.floor(cx - tw / 2);
  p.rect(tx, h - th - 1, tw, th, C.trunk);
  p.rect(tx + tw - 1, h - th - 1, 1, th, C.trunkDark);
  p.rect(tx + 1, h - th + 3, 1, th - 6, shade(C.trunk, 0.15)); // bark highlight
  p.rect(tx, h - th - 1, tw, 2, C.trunkDark);
  p.set(tx - 1, h - 2, C.trunk); p.set(tx + tw, h - 2, C.trunkDark); p.set(tx - 1, h - 3, C.trunk);
  p.set(tx - 2, h - 2, C.trunkDark); p.set(tx + tw + 1, h - 2, C.trunkDark); // roots
  // bark grooves and a knot
  for (let i = 0; i < tw - 1; i++) {
    const gx = tx + 0.75 + i * 1.1 + (i % 2) * 0.3;
    for (let y = h - th + 1; y < h - 2; y += 0.5) if (hash2(Math.floor(gx * 2), Math.floor(y * 2), seed) > 0.3) p.dot(gx + Math.sin(y * 0.7 + i) * 0.3, y, shade(C.trunk, -0.28));
  }
  p.ellipse(tx + tw * 0.55, h - th * 0.45, 0.7, 0.9, C.trunkDark);
  p.dot(tx + tw * 0.55 - 0.5, h - th * 0.45 - 0.5, shade(C.trunk, 0.25));
  // a little grass tuft at the base
  for (const dx of [-2.5, -1.5, tw + 1, tw + 2]) p.line(tx + dx, h - 1, tx + dx + 0.5, h - 2.5, '#6aa84a', 0.5);
  // canopy: a cloud of overlapping clumps, darker ones at the back and bottom
  foliage(p, cx - w * 0.24, h * 0.55, w * 0.26, w * 0.21, leaves, seed);
  foliage(p, cx + w * 0.24, h * 0.55, w * 0.26, w * 0.21, leaves, seed + 1);
  foliage(p, cx, h * 0.5, w * 0.34, w * 0.26, leaves, seed + 4);
  foliage(p, cx - w * 0.14, h * 0.32, w * 0.3, w * 0.26, leaves, seed + 2);
  foliage(p, cx + w * 0.16, h * 0.3, w * 0.27, w * 0.24, leaves, seed + 5);
  foliage(p, cx - w * 0.02, h * 0.16, w * 0.24, w * 0.19, leaves, seed + 3);
  if (fruit) for (let i = 0; i < 14; i++) { // apples among the leaves
    const a = hash2(i, 0, seed + 40) * Math.PI * 2, r = Math.sqrt(hash2(i, 1, seed + 40));
    const fx = cx + Math.cos(a) * r * w * 0.4, fy = h * 0.38 + Math.sin(a) * r * h * 0.24;
    p.ellipse(fx, fy, 1, 1, (_x, _y, nx, ny) => (nx + ny < -0.5 ? shade(fruit, 0.35) : fruit));
  }
  p.light(0.16, 0.16);
  p.softOutline(0.55);
  return p.done();
}

export const LEAF_WARM = ['#3f6a30', '#5a8a3a', '#7aa848', '#a2c45a', '#d0e07e'];
/** Cherry blossom: the same five tones, shadow to sunlit, in pink. */
export const BLOSSOM = ['#b8607a', '#d882a0', '#eca4bc', '#f6c4d4', '#fde4ec'];
export const LEAF_PINE = ['#1d4436', '#2a5a42', '#3a7050', '#56885c', '#7aa274'];
export const LEAF_BIRCH = ['#4e7e2e', '#6e9e38', '#90ba46', '#b4d25e', '#dcea8c'];
export const LEAF_ALDER = ['#24442e', '#34603a', '#4a7c42', '#6e9a52', '#9cbc70'];

/** A pine: a short trunk under stacked, drooping tiers of needles, darker below. */
export function pineSprite(w: number, h: number, seed: number): HTMLCanvasElement {
  const p = new Px(w, h, K);
  const cx = w / 2;
  p.rect(Math.floor(cx - 1.5), h - 8, 3, 7, C.trunk);
  p.rect(Math.floor(cx + 0.5), h - 8, 1, 7, C.trunkDark);
  for (const dx of [-2.5, 2]) p.line(cx + dx, h - 1, cx + dx + 0.5, h - 2.5, '#6aa84a', 0.5);
  const tiers = 4;
  for (let i = 0; i < tiers; i++) {
    const bottom = h - 6 - i * ((h - 12) / tiers), top = bottom - (h - 6) * 0.42;
    const half = (w / 2 - 0.5) * (1 - i * 0.2);
    p.tri(cx, Math.max(0, top), cx - half, bottom, cx + half, bottom, (x, y) => {
      const nx = (x - cx) / half, ny = (y - top) / (bottom - top);
      if (ny > 0.82 && hash2(Math.floor(x * 1.5), 0, seed + i) > 0.5) return null; // ragged hem
      const l = -nx * 0.8 + (0.5 - ny) * 0.5 + (hash2(Math.floor(x * 1.4), Math.floor(y * 1.4), seed + i) - 0.5) * 0.5;
      const t = l > 0.55 ? 4 : l > 0.15 ? 3 : l > -0.25 ? 2 : l > -0.6 ? 1 : 0;
      return LEAF_PINE[Math.max(0, t - (i === 0 ? 1 : 0))];
    });
  }
  p.softOutline(0.55);
  return p.done();
}

/** A birch: a slim white trunk with dark marks, under a light, airy crown. */
export function birchSprite(w: number, h: number, seed: number): HTMLCanvasElement {
  const p = new Px(w, h, K);
  const cx = w / 2, th = Math.round(h * 0.45);
  p.rect(Math.floor(cx - 1.5), h - th - 1, 3, th, '#ece6d8');
  p.rect(Math.floor(cx + 0.5), h - th - 1, 1, th, '#bdb4a2');
  for (let y = h - th + 1; y < h - 2; y += 3) if (hash2(y, 0, seed) > 0.3) p.rect(Math.floor(cx - 1.5 + (hash2(y, 1, seed) > 0.5 ? 1 : 0)), y, 2, 1, '#3a3430');
  for (const dx of [-2.5, 2]) p.line(cx + dx, h - 1, cx + dx + 0.5, h - 2.5, '#6aa84a', 0.5);
  foliage(p, cx - w * 0.2, h * 0.42, w * 0.26, w * 0.22, LEAF_BIRCH, seed);
  foliage(p, cx + w * 0.22, h * 0.46, w * 0.24, w * 0.2, LEAF_BIRCH, seed + 1);
  foliage(p, cx + w * 0.02, h * 0.26, w * 0.3, w * 0.25, LEAF_BIRCH, seed + 2);
  p.light(0.14, 0.14);
  p.softOutline(0.5);
  return p.done();
}

/** A big mossy boulder (blocks the way). */
export function boulderSprite(seed: number): HTMLCanvasElement {
  const p = new Px(22, 18, K);
  p.ellipse(11, 11, 9.5, 6.5, (x, y, nx, ny) => {
    const l = -nx * 0.5 - ny * 0.8 + (hash2(x >> 1, y >> 1, seed) - 0.5) * 0.35;
    if (ny < -0.35 && hash2(x >> 1, y, seed + 1) > 0.3) return l > 0.75 ? '#b4d070' : l > 0.3 ? '#86aa54' : '#6a8e44';
    return l > 0.45 ? C.rock[2] : l > -0.25 ? C.rock[1] : C.rock[0];
  });
  p.ellipse(16, 14.5, 4, 3, (_x, _y, nx, ny) => (-nx * 0.5 - ny * 0.8 > 0.3 ? C.rock[2] : C.rock[1]));
  p.line(8, 9, 9.5, 12.5, C.rock[3], 0.5); p.line(13, 8.5, 12.5, 11, C.rock[3], 0.5);
  p.light(0.16, 0.16);
  p.softOutline(0.55);
  return p.done();
}

/** A few pebbles in the grass (flat, walkable). */
export function pebblesSprite(seed: number): HTMLCanvasElement {
  const p = new Px(16, 16, K);
  for (let i = 0; i < 4; i++) {
    const x = 3 + hash2(i, 0, seed) * 10, y = 4 + hash2(i, 1, seed) * 9, r = 0.9 + hash2(i, 2, seed) * 1.2;
    p.ellipse(x, y, r, r * 0.7, (_x, _y, nx, ny) => (nx + ny < -0.3 ? C.rock[2] : nx + ny > 0.6 ? C.rock[0] : C.rock[1]));
  }
  return p.done();
}

/** Reeds and bulrushes for river banks and the bog. */
export function reedsSprite(seed: number): HTMLCanvasElement {
  const p = new Px(16, 20, K);
  for (let i = 0; i < 7; i++) {
    const x = 2.5 + i * 1.8 + (hash2(i, 0, seed) - 0.5), top = 4 + hash2(i, 1, seed) * 8, lean = (hash2(i, 2, seed) - 0.5) * 2;
    p.line(x, 19.5, x + lean, top, i % 2 ? '#6e9a48' : '#8ab456', 0.6);
    if (hash2(i, 3, seed) > 0.55) { p.ellipse(x + lean, top + 1.5, 0.8, 1.8, '#7a5236'); p.dot(x + lean - 0.3, top + 0.5, '#a8784e'); }
  }
  p.softOutline(0.45);
  return p.done();
}

/** A rounded shrub (blocks the way), sometimes in flower. */
export function shrubSprite(seed: number, flowers: string | null): HTMLCanvasElement {
  const p = new Px(18, 16, K);
  foliage(p, 6, 10.5, 4.6, 4, C.bushLeaf, seed);
  foliage(p, 12, 10.5, 4.6, 4, C.bushLeaf, seed + 1);
  foliage(p, 9, 7.5, 5.5, 4.6, C.bushLeaf, seed + 2);
  if (flowers) for (let i = 0; i < 6; i++) {
    const x = 4 + hash2(i, 0, seed) * 10, y = 5 + hash2(i, 1, seed) * 7;
    p.dot(x, y, flowers); p.dot(x + 0.5, y, flowers); p.dot(x, y + 0.5, '#fff6e0');
  }
  p.light(0.16, 0.16);
  p.softOutline(0.55);
  return p.done();
}

/** A fallen, mossy log (blocks the way). */
export function logSprite(): HTMLCanvasElement {
  const p = new Px(26, 12, K);
  p.rect(3, 5, 19, 5, C.trunk);
  p.rect(3, 9, 19, 1, C.trunkDark);
  p.rect(3, 5, 19, 1, shade(C.trunk, 0.18));
  for (let x = 5; x < 21; x += 3) p.dot(x, 7, C.trunkDark);
  p.ellipse(22, 7.5, 2, 2.6, (_x, _y, nx, ny) => (Math.hypot(nx, ny) > 0.7 ? '#c89a68' : '#e2bc88'));
  p.dot(22, 7.5, C.trunkDark);
  for (const x of [7, 8, 9, 14, 15]) p.rect(x, 4, 1, 2, '#7aa04e');
  p.rect(8, 4, 1, 1, '#a8c868');
  p.light(0.16, 0.16);
  p.softOutline(0.55);
  return p.done();
}

/** A ring of little toadstools (flat, walkable). */
export function mushroomsSprite(seed: number): HTMLCanvasElement {
  const p = new Px(16, 16, K);
  for (let i = 0; i < 3; i++) {
    const x = 4 + hash2(i, 0, seed) * 8, y = 7 + hash2(i, 1, seed) * 6;
    p.rect(Math.floor(x), Math.floor(y), 1, 2, '#efe6d2');
    p.ellipse(x + 0.5, y, 1.8, 1.1, (_x, _y, nx) => (nx < -0.2 ? '#e8705a' : '#c84a3a'));
    p.dot(x, y - 0.5, '#fff6e0');
  }
  return p.done();
}

/** A tuft of long grass (flat, walkable). */
export function tallGrassSprite(seed: number): HTMLCanvasElement {
  const p = new Px(16, 16, K);
  for (let i = 0; i < 9; i++) {
    const x = 3 + hash2(i, 0, seed) * 10, top = 5 + hash2(i, 1, seed) * 5, lean = (hash2(i, 2, seed) - 0.5) * 3;
    p.line(x, 14.5, x + lean, top, i % 3 === 0 ? '#9cc45a' : i % 3 === 1 ? '#6e9e44' : '#83b04e', 0.5);
  }
  return p.done();
}

/**
 * A patch of small things grown together (flat, walkable, drawn centred on its tile): long grass
 * (g), pebbles (p) and toadstools (m) in one image, a little bigger than a tile.
 */
export function clumpSprite(kinds: string, seed: number): HTMLCanvasElement {
  const p = new Px(24, 24, K);
  const spot = (i: number, s: number, r: number): [number, number] => {
    const a = hash2(i, s, seed) * Math.PI * 2, d = Math.sqrt(hash2(i, s + 1, seed)) * r;
    return [12 + Math.cos(a) * d * 1.15, 13 + Math.sin(a) * d * 0.85];
  };
  if (kinds.includes('p')) for (let i = 0; i < 7; i++) {
    const [x, y] = spot(i, 10, 8), r = 0.9 + hash2(i, 12, seed) * 1.3;
    p.ellipse(x, y, r, r * 0.7, (_x, _y, nx, ny) => (nx + ny < -0.3 ? C.rock[2] : nx + ny > 0.6 ? C.rock[0] : C.rock[1]));
  }
  if (kinds.includes('g')) for (let i = 0; i < 18; i++) {
    const [x, y] = spot(i, 20, 8), top = y - 5 - hash2(i, 22, seed) * 4, lean = (hash2(i, 23, seed) - 0.5) * 3;
    p.line(x, y + 2, x + lean, top, i % 3 === 0 ? '#9cc45a' : i % 3 === 1 ? '#6e9e44' : '#83b04e', 0.5);
  }
  if (kinds.includes('m')) for (let i = 0; i < 5; i++) {
    const [x, y] = spot(i, 30, 7);
    p.rect(Math.floor(x), Math.floor(y), 1, 2, '#efe6d2');
    p.ellipse(x + 0.5, y, 1.8, 1.1, (_x, _y, nx) => (nx < -0.2 ? '#e8705a' : '#c84a3a'));
    p.dot(x, y - 0.5, '#fff6e0');
  }
  return p.done();
}

/** A blocking piece of scenery with the small things it took in growing round its foot. */
export function withFoot(base: HTMLCanvasElement, kinds: string, seed: number): HTMLCanvasElement {
  const w = Math.max(lw(base), 24), h = Math.max(lh(base), 18);
  const c: HiCanvas = document.createElement('canvas');
  c.width = w * K; c.height = h * K; c.k = K;
  const ctx = c.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;
  const foot = clumpSprite(kinds, seed);
  ctx.drawImage(foot, ((w - 24) / 2) * K, (h - 20) * K);
  ctx.drawImage(base, ((w - lw(base)) / 2) * K, (h - lh(base)) * K);
  return c;
}

export function bushSprite(kind: 'herb' | 'berry' | 'empty'): HTMLCanvasElement {
  const p = new Px(16, 16, K);
  const leaves = kind === 'empty' ? ['#4e5a40', '#626e4a', '#78845a', '#929e70', '#aab488'] : C.bushLeaf;
  foliage(p, 5.5, 11, 4, 3.6, leaves, 7);
  foliage(p, 10.5, 11, 4, 3.6, leaves, 8);
  foliage(p, 8, 8.5, 5, 4.2, leaves, kind === 'herb' ? 5 : 6);
  if (kind === 'berry') for (const [x, y] of [[5, 9], [9, 8], [11, 11], [7, 12], [4, 12]]) { p.set(x, y, '#c8324a'); p.set(x, y - 1, '#f2a0a8'); }
  if (kind === 'herb') for (const [x, y] of [[6, 6], [9, 5], [11, 8]]) { p.line(x, y, x, y + 3, '#cfe890'); p.set(x - 1, y, '#f0ffc8'); p.set(x + 1, y + 1, '#f0ffc8'); }
  p.light(0.16, 0.16);
  p.softOutline(0.55);
  return p.done();
}

export function rockSprite(ore: string | null, seed: number, small = false): HTMLCanvasElement {
  const p = new Px(16, 16, K);
  const rx = small ? 5 : 7, ry = small ? 4 : 5.5;
  p.ellipse(8, 16 - ry - 1.5, rx, ry, (x, y, nx, ny) => {
    const l = -nx * 0.5 - ny * 0.8 + (hash2(x >> 1, y >> 1, seed) - 0.5) * 0.3;
    if (ny < -0.45 && hash2(x, y, seed + 1) > 0.35) return l > 0.7 ? '#a8c868' : '#7aa04e'; // moss cap
    return l > 0.45 ? C.rock[2] : l > -0.25 ? C.rock[1] : C.rock[0];
  });
  // cracks
  p.line(6, 16 - ry * 1.4, 7.5, 16 - ry * 0.9, C.rock[3], 0.5); p.line(7.5, 16 - ry * 0.9, 7, 16 - ry * 0.4, C.rock[3], 0.5);
  p.line(10.5, 16 - ry, 11.5, 16 - ry * 0.5, C.rock[3], 0.5);
  if (ore) {
    for (const [ox, oy] of [[5, 10], [9, 9], [7, 12], [11, 11], [4, 12]]) {
      p.ellipse(ox + 0.5, oy + 0.5, 0.9, 0.8, (_x, _y, nx, ny) => (nx + ny < -0.4 ? shade(ore, 0.45) : nx + ny > 0.5 ? shade(ore, -0.3) : ore));
      p.dot(ox, oy, '#ffffff');
    }
  }
  p.light(0.16, 0.16);
  p.softOutline(0.55);
  return p.done();
}

export function stumpSprite(): HTMLCanvasElement {
  const p = new Px(16, 16, K);
  p.rect(5, 10, 6, 5, C.trunk);
  p.rect(9, 10, 2, 5, C.trunkDark);
  p.ellipse(8, 10, 3, 1.5, '#e2bc88');
  p.set(8, 10, C.trunkDark);
  p.set(4, 14, '#7aa04e'); p.set(11, 14, '#7aa04e'); p.set(5, 14, '#a8c868');
  p.light(0.16, 0.16);
  p.softOutline(0.55);
  return p.done();
}

export function steppingStones(): HTMLCanvasElement {
  const p = new Px(16, 16, K);
  for (const [x, y, r] of [[4, 5, 3], [11, 8, 3.2], [5, 12, 2.8]] as const) {
    p.ellipse(x, y, r, r * 0.7, (_x, _y, nx, ny) => (-nx - ny > 0.6 ? C.stone[2] : ny > 0.3 ? C.stone[3] : C.stone[0]));
    p.set(x - 1, y - 1, '#a8c868');
  }
  p.light(0.16, 0.16);
  p.softOutline(0.5);
  return p.done();
}

export function rangeSprite(): HTMLCanvasElement {
  const p = new Px(16, 16, K);
  p.rect(1, 4, 14, 11, '#8a7e70');
  p.rect(1, 4, 14, 2, '#b0a494');
  p.rect(12, 6, 3, 9, '#6e6458');
  p.rect(3, 8, 9, 5, '#3a2e26');
  p.rect(4, 10, 7, 2, '#e8743a');
  p.rect(5, 11, 5, 1, '#f6d060');
  p.set(6, 10, '#f6d060');
  p.rect(2, 1, 3, 3, '#7a6e62');
  p.light(0.16, 0.16);
  p.softOutline(0.55);
  return p.done();
}

/** A squat stone furnace with a glowing mouth and a short chimney. */
export function furnaceSprite(): HTMLCanvasElement {
  const p = new Px(16, 22, K);
  p.rect(2, 8, 12, 13, C.stone[1]);
  for (let y = 9; y < 21; y += 3) for (let x = 2 + ((y / 3) % 2 ? 0 : 2); x < 14; x += 4) p.rect(x, y, 3, 1, C.stone[2]);
  p.rect(11, 8, 3, 13, C.stone[0]);
  p.rect(5, 1, 6, 8, C.stone[1]); p.rect(9, 1, 2, 8, C.stone[0]); p.rect(4, 0, 8, 2, C.stone[2]);
  p.ellipse(7.5, 16, 3.5, 3, '#3a2a22');
  p.rect(5, 16, 6, 3, '#3a2a22');
  p.rect(5, 17, 6, 2, '#e8743a'); p.rect(6, 16, 4, 1, '#f6b04a'); p.set(7, 17, '#fff0a0'); p.set(8, 18, '#f6d060');
  p.light(0.16, 0.16);
  p.softOutline(0.55);
  return p.done();
}

export function anvilSprite(): HTMLCanvasElement {
  const p = new Px(16, 16, K);
  p.rect(3, 13, 10, 2, '#6a4a2e'); p.rect(4, 11, 8, 2, '#8a5e3a'); // wooden stump
  p.rect(6, 8, 4, 3, '#55555e');
  p.rect(2, 5, 11, 3, '#6a6a74'); p.tri(13, 5, 15, 5, 13, 7, '#6a6a74');
  p.rect(2, 5, 11, 1, '#a4a4ae'); p.set(14, 5, '#a4a4ae');
  p.line(8, 2, 11, 4, '#8a5e3c'); p.rect(6, 2, 3, 2, '#9a9ca4'); // hammer resting on top
  p.light(0.16, 0.16);
  p.softOutline(0.55);
  return p.done();
}

export function tanningRackSprite(): HTMLCanvasElement {
  const p = new Px(16, 18, K);
  p.rect(1, 2, 2, 15, C.trunk); p.rect(13, 2, 2, 15, C.trunkDark);
  p.rect(1, 2, 14, 2, C.trunk);
  p.ellipse(8, 9, 5, 5.5, (x, y) => ((x * 3 + y * 5) % 7 === 0 ? '#b88a5a' : '#d0a272'));
  p.rect(3, 4, 1, 10, '#e8dcc0'); p.rect(12, 4, 1, 10, '#e8dcc0'); // lacing
  p.rect(1, 14, 14, 1, C.trunkDark);
  p.light(0.16, 0.16);
  p.softOutline(0.55);
  return p.done();
}

export function archeryTarget(): HTMLCanvasElement {
  const p = new Px(16, 18, K);
  p.line(4, 17, 6, 10, C.trunk); p.line(12, 17, 10, 10, C.trunkDark);
  p.ellipse(8, 7.5, 6.5, 6.5, (_x, _y, nx, ny) => {
    const r = Math.hypot(nx, ny);
    return r > 0.8 ? '#e8d8a8' : r > 0.55 ? '#d8503e' : r > 0.3 ? '#f6f0e0' : '#e8b030';
  });
  p.line(9, 6, 13, 3, '#8a5e3c'); p.set(13, 2, '#f0ecdc'); // an arrow stuck in it
  p.light(0.16, 0.16);
  p.softOutline(0.55);
  return p.done();
}

export function bankSprite(): HTMLCanvasElement {
  const p = new Px(16, 16, K);
  p.rect(1, 6, 14, 9, '#9a6a44');
  p.rect(1, 6, 14, 3, '#c08a5a');
  p.rect(12, 6, 3, 9, '#7a5034');
  p.rect(1, 9, 14, 1, '#e2b450');
  p.rect(7, 10, 2, 3, '#e2b450');
  p.set(7, 10, '#fbe8a8');
  p.light(0.16, 0.16);
  p.softOutline(0.55);
  return p.done();
}

export function shrineSprite(): HTMLCanvasElement {
  const p = new Px(16, 20, K);
  p.rect(3, 16, 10, 3, C.stone[0]);
  p.rect(5, 6, 6, 10, C.stone[2]);
  p.rect(9, 6, 2, 10, C.stone[0]);
  p.rect(4, 4, 8, 2, C.stone[2]);
  p.set(4, 4, '#a8c868'); p.set(5, 4, '#7aa04e'); p.set(10, 4, '#7aa04e'); p.set(5, 15, '#7aa04e'); p.set(3, 16, '#a8c868');
  p.ellipse(8, 10, 2, 2, '#f6dc7a');
  p.set(7, 9, '#ffffff');
  p.light(0.16, 0.16);
  p.softOutline(0.5);
  p.set(13, 3, '#fff6c8'); p.set(13, 1, '#fff6c8'); p.set(12, 2, '#fff6c8'); p.set(14, 2, '#fff6c8');
  return p.done();
}

export function wreckSprite(): HTMLCanvasElement {
  const p = new Px(32, 20, K);
  p.ellipse(16, 13, 14, 6, (x, y) => (y < 11 ? C.plank[2] : (x + y) % 4 === 0 ? C.plank[1] : C.plank[0]));
  for (let x = 4; x < 28; x += 4) p.line(x, 9, x, 18, C.trunkDark);
  p.rect(14, 0, 2, 12, C.trunk);
  p.tri(16, 1, 16, 9, 24, 6, '#f6efe0');
  p.line(16, 9, 24, 6, '#d2c6b0');
  p.light(0.16, 0.16);
  p.softOutline(0.55);
  return p.done();
}

export function barrelSprite(): HTMLCanvasElement {
  const p = new Px(16, 16, K);
  p.ellipse(8, 10, 5, 5.5, (x) => (x < 6 ? C.plank[2] : x > 10 ? C.plank[1] : C.plank[0]));
  p.rect(3, 7, 10, 1, '#7a6e62');
  p.rect(3, 12, 10, 1, '#7a6e62');
  p.ellipse(8, 5.5, 4, 1.5, C.plank[2]);
  p.light(0.16, 0.16);
  p.softOutline(0.55);
  return p.done();
}

export function crateSprite(): HTMLCanvasElement {
  const p = new Px(16, 16, K);
  p.rect(2, 4, 12, 11, C.plank[0]);
  p.rect(2, 4, 12, 2, C.plank[2]);
  p.rect(12, 4, 2, 11, C.plank[1]);
  p.line(3, 7, 11, 14, C.plank[1]);
  p.rect(2, 9, 12, 1, C.plank[1]);
  p.light(0.16, 0.16);
  p.softOutline(0.55);
  return p.done();
}

/** One barrel drawn into a group sprite, its base at (cx, by). */
export function barrelAt(p: Px, cx: number, by: number, r = 4.6): void {
  const h = r * 1.15;
  p.ellipse(cx, by - h, r, h, (x) => (x < cx - r * 0.4 ? C.plank[2] : x > cx + r * 0.4 ? C.plank[1] : C.plank[0]));
  p.rect(cx - r + 0.4, by - h * 1.55, r * 2 - 0.8, 0.9, '#7a6e62');
  p.rect(cx - r + 0.4, by - h * 0.45, r * 2 - 0.8, 0.9, '#7a6e62');
  p.ellipse(cx, by - h * 1.9, r * 0.8, 1.3, C.plank[2]);
  p.ellipse(cx, by - h * 1.9, r * 0.5, 0.7, C.plank[1]);
}

/** One crate drawn into a group sprite: top-left (x, y), size s. */
export function crateAt(p: Px, x: number, y: number, s: number): void {
  p.rect(x, y, s, s, C.plank[0]);
  p.rect(x, y, s, 1.6, C.plank[2]);
  p.rect(x + s - 1.6, y, 1.6, s, C.plank[1]);
  p.line(x + 1, y + 2.6, x + s - 2.4, y + s - 0.6, C.plank[1]);
  p.rect(x, y + s / 2 + 0.6, s - 1.6, 0.9, C.plank[1]);
}

/** Three barrels huddled together: two at the back, one in front. */
export function barrelsSprite(): HTMLCanvasElement {
  const p = new Px(20, 18, K);
  barrelAt(p, 6, 12.5); barrelAt(p, 14, 12); barrelAt(p, 10, 17.5);
  p.light(0.16, 0.16);
  p.softOutline(0.55);
  return p.done();
}

/** Crates stacked as they came off the cart: two on the ground, one on top. */
export function cratesSprite(): HTMLCanvasElement {
  const p = new Px(20, 20, K);
  crateAt(p, 1, 10, 9); crateAt(p, 10, 11, 8.5); crateAt(p, 5, 2.5, 8.5);
  p.light(0.16, 0.16);
  p.softOutline(0.55);
  return p.done();
}

/** A pile of goods waiting to be carried in: crates, a keg and a sack. */
export function goodsSprite(): HTMLCanvasElement {
  const p = new Px(20, 18, K);
  crateAt(p, 1, 7, 9); crateAt(p, 2.5, 0.5, 7);
  barrelAt(p, 14.5, 13, 4);
  p.ellipse(10.5, 14, 3.4, 3.6, (_x, _y, nx, ny) => (nx + ny < -0.5 ? '#d8c49c' : ny > 0.5 ? '#a8906a' : '#c8b088'));
  p.ellipse(10.5, 10.8, 1.3, 0.7, '#a08860');
  p.light(0.16, 0.16);
  p.softOutline(0.55);
  return p.done();
}

/** An open hatch in the floor: the lid propped up behind a dark square with the top of a ladder showing. */
export function trapdoorSprite(): HTMLCanvasElement {
  const p = new Px(16, 16, K);
  p.rect(2.5, 7.5, 11, 7.5, C.plank[1]); // frame
  p.rect(3.5, 8.5, 9, 5.5, '#1e1610'); // the hole
  p.rect(3.5, 8.5, 9, 1, '#2e2218');
  for (const x of [5.5, 10]) p.rect(x, 9.5, 1, 4.5, C.plank[1]); // ladder rails
  for (const y of [10.5, 12.5]) p.rect(5.5, y, 5.5, 0.8, C.plank[0]);
  // the lid, swung up and leaning back
  p.tri(3, 7.5, 13, 7.5, 12, 1.5, C.plank[0]);
  p.tri(3, 7.5, 12, 1.5, 4, 1.5, C.plank[0]);
  for (const x of [5.3, 7.8, 10.3]) p.line(x, 7.2, x + 0.4, 1.8, C.plank[1], 0.4);
  p.rect(3.6, 1.5, 8.6, 0.8, C.plank[2]);
  p.ellipse(8, 4.6, 1.2, 1, null); p.ellipse(8, 4.6, 1.3, 1.1, (_x, _y, nx, ny) => (Math.hypot(nx, ny) > 0.55 ? '#5a5a64' : null)); // iron ring
  p.light(0.14, 0.16);
  p.softOutline(0.55);
  return p.done();
}

/** A wooden ladder leaning on the cellar wall, with daylight from the hatch above. */
export function ladderSprite(): HTMLCanvasElement {
  const p = new Px(16, 24, K);
  p.rect(3, 0, 10, 3, '#f4e2b0'); // light from the open hatch
  p.rect(3, 2.4, 10, 0.6, '#d8c08a');
  for (const x of [4, 11]) { p.rect(x, 0.5, 1.6, 23, C.plank[1]); p.rect(x, 0.5, 0.6, 23, C.plank[2]); }
  for (let y = 4; y < 23; y += 3.2) { p.rect(5.6, y, 5.4, 1.2, C.plank[0]); p.rect(5.6, y + 0.9, 5.4, 0.3, C.plank[1]); }
  p.light(0.14, 0.16);
  p.softOutline(0.55);
  return p.done();
}

export function gravestoneSprite(): HTMLCanvasElement {
  const p = new Px(16, 16, K);
  p.rect(4, 5, 8, 10, C.stone[2]);
  p.ellipse(8, 5, 4, 3, C.stone[2]);
  p.rect(10, 5, 2, 10, C.stone[0]);
  p.rect(7, 6, 2, 6, C.stone[3]);
  p.rect(5, 8, 6, 2, C.stone[3]);
  p.set(4, 14, '#7aa04e'); p.set(5, 14, '#a8c868'); p.set(11, 14, '#7aa04e');
  p.light(0.16, 0.16);
  p.softOutline(0.55);
  return p.done();
}

/**
 * Doors. "h" doors sit in a horizontal wall (you walk through them north/south); "v" doors in a
 * vertical wall. Closed doors are drawn shut; open ones swing aside when someone is near.
 */
export function doorSprite(orient: 'h' | 'v', open: boolean): HTMLCanvasElement {
  const p = new Px(16, 16, K);
  const wood = '#8a5e3a', woodLight = '#a87448', woodDark = '#6a4428', iron = '#5a5048';
  if (orient === 'h') {
    // A door in a thin south wall, seen from above (the house's roof is faded away): posts at
    // either end of the wall line, and a plank leaf that swings inward when someone is near.
    p.rect(0, 11, 2, 5, C.timber); p.rect(14, 11, 2, 5, '#5a3e28'); // door posts
    if (!open) {
      p.rect(2, 12, 12, 3, wood);
      for (const x of [4, 8, 12]) p.rect(x, 12, 1, 3, woodDark);
      p.rect(2, 12, 12, 1, woodLight);
      p.set(10, 13, iron);
    } else {
      p.rect(2, 2, 3, 11, wood); // swung inward
      p.rect(2, 2, 1, 11, woodLight); p.rect(4, 2, 1, 11, woodDark);
      p.set(3, 7, iron);
    }
  } else {
    p.rect(0, 0, 16, 2, '#5a3e28');
    if (!open) {
      p.rect(6, 0, 4, 16, wood);
      p.rect(9, 0, 1, 16, woodDark);
      p.rect(6, 4, 4, 1, iron); p.rect(6, 11, 4, 1, iron);
    } else {
      p.rect(6, 0, 9, 3, wood);
      p.rect(6, 2, 9, 1, woodDark);
    }
  }
  p.light(0.16, 0.16);
  p.softOutline(0.5);
  return p.done();
}

registerScenery({
  tree: () => treeSprite(C.leaf, 30, 42, 3),
  'tree#1': () => treeSprite(C.leaf, 28, 38, 11),
  'tree#2': () => treeSprite(LEAF_WARM, 32, 44, 17),
  oak: () => treeSprite(C.oakLeaf, 38, 50, 9),
  'oak#1': () => treeSprite(C.oakLeaf, 42, 54, 23),
  pine: () => pineSprite(24, 46, 5),
  'pine#1': () => pineSprite(20, 38, 13),
  birch: () => birchSprite(24, 40, 7),
  'birch#1': () => birchSprite(22, 36, 19),
  boulder: () => boulderSprite(3),
  'boulder#1': () => boulderSprite(8),
  pebbles: () => pebblesSprite(4),
  'pebbles#1': () => pebblesSprite(9),
  reeds: () => reedsSprite(2),
  'reeds#1': () => reedsSprite(6),
  shrub: () => shrubSprite(5, null),
  'shrub#1': () => shrubSprite(12, '#f2a0c0'),
  'shrub#2': () => shrubSprite(21, '#f6e070'),
  fallen_log: logSprite,
  mushrooms: () => mushroomsSprite(3),
  tall_grass: () => tallGrassSprite(5),
  'tall_grass#1': () => tallGrassSprite(11),
  stump: stumpSprite,
  herb_bush: () => bushSprite('herb'),
  berry_bush: () => bushSprite('berry'),
  bush_empty: () => bushSprite('empty'),
  stepping_stones: steppingStones,
  copper_rock: () => rockSprite(C.ore.copper, 4),
  tin_rock: () => rockSprite(C.ore.tin, 5),
  clay_rock: () => rockSprite(C.ore.clay, 7),
  iron_rock: () => rockSprite(C.ore.iron, 8),
  silver_rock: () => rockSprite(C.ore.silver, 9),
  coal_rock: () => rockSprite(C.ore.coal, 10),
  gem_rock: () => rockSprite(C.ore.cobalt, 11),
  rock_empty: () => rockSprite(null, 6, true),
  range: rangeSprite,
  bank: bankSprite,
  shrine: shrineSprite,
  wreck: wreckSprite,
  barrel: barrelSprite,
  crate: crateSprite,
  barrels: barrelsSprite,
  crates: cratesSprite,
  goods: goodsSprite,
  trapdoor: trapdoorSprite,
  ladder: ladderSprite,
  gravestone: gravestoneSprite,
  furnace: furnaceSprite,
  anvil: anvilSprite,
  tanning_rack: tanningRackSprite,
  archery_target: archeryTarget,
  apple_tree: () => treeSprite(LEAF_WARM, 30, 40, 29, '#d0402e'),
  'apple_tree#1': () => treeSprite(C.leaf, 28, 38, 31, '#e0a030'),
  cherry_tree: () => treeSprite(BLOSSOM, 30, 40, 37),
  'cherry_tree#1': () => treeSprite(BLOSSOM, 28, 36, 41),
  alder: () => treeSprite(LEAF_ALDER, 26, 38, 61, '#5a3a2a'),
  'alder#1': () => treeSprite(LEAF_ALDER, 24, 34, 67),
}, { cherry_tree: 2, apple_tree: 2, tree: 3, oak: 2, pine: 2, birch: 2, boulder: 2, pebbles: 2, reeds: 3, shrub: 3, tall_grass: 2, alder: 2 });

/** Group sprites for scenery that grew together (`gatherClutter` in mainland.ts). */
export const CLUMP_KINDS = ['g', 'p', 'm', 'gp', 'gm', 'pm', 'gpm'];
for (const k of CLUMP_KINDS) {
  SCENERY[`clump_${k}`] = () => clumpSprite(k, 3);
  SCENERY[`clump_${k}#1`] = () => clumpSprite(k, 17);
  VARIANTS[`clump_${k}`] = 2;
  for (const base of ['boulder', 'shrub', 'reeds', 'fallen_log']) {
    const n = VARIANTS[base] ?? 1;
    for (let v = 0; v < n; v++) SCENERY[`${base}+${k}${v ? `#${v}` : ''}`] = () => withFoot(SCENERY[v ? `${base}#${v}` : base](), k, 5 + v);
    if (n > 1) VARIANTS[`${base}+${k}`] = n;
  }
}
