import { hash2 } from '../../core/rng';
import { C } from '../palette';
import { Px, mix } from '../px';
import { K, registerScenery } from './shared';
import { foliage } from './scenery';

// ── Plants by habitat (docs/10 §3) ──────────────────────────────────────────────────────────
// Small plants are patches a little bigger than a tile (24 × 24, flat, drawn centred), so a drift
// of them reads as one growth rather than single sprites; bigger ones block like shrubs.

/** Points spread over a patch's oval, the same each time for one seed. */
export function patchSpots(seed: number, n: number, r: number, salt = 0): [number, number][] {
  const out: [number, number][] = [];
  for (let i = 0; i < n; i++) {
    const a = hash2(i, salt, seed) * Math.PI * 2, d = Math.sqrt(hash2(i, salt + 1, seed)) * r;
    out.push([12 + Math.cos(a) * d * 1.15, 13 + Math.sin(a) * d * 0.8]);
  }
  return out;
}

/** A few grass blades for a patch's footing. */
export function patchGrass(p: Px, seed: number, n: number, tones = ['#9cc45a', '#6e9e44', '#83b04e']) {
  for (const [i, [x, y]] of patchSpots(seed, n, 8, 50).entries()) {
    const top = y - 3 - hash2(i, 52, seed) * 3, lean = (hash2(i, 53, seed) - 0.5) * 2.5;
    p.line(x, y + 1.5, x + lean, top, tones[i % tones.length], 0.5);
  }
}

export type Bloom = 'poppy' | 'daisy' | 'buttercup' | 'cornflower';
/** A drift's patch of one meadow flower: leafy clumps with the flowers held up on stems. */
export function wildflowerSprite(kind: Bloom, seed: number): HTMLCanvasElement {
  const p = new Px(24, 24, K);
  patchGrass(p, seed, 10);
  const heads = patchSpots(seed, kind === 'poppy' ? 7 : 9, 6.5);
  for (const [x, y] of heads) p.ellipse(x, y + 1, 1.6, 0.8, (_x, _y, nx) => (nx < 0 ? '#6aa64c' : '#4e8a3c')); // the leaves
  for (const [i, [x, y]] of heads.entries()) {
    const hgt = 2.5 + hash2(i, 5, seed) * 3, fx = x + (hash2(i, 6, seed) - 0.5) * 1.4, fy = y - hgt;
    p.line(x, y + 1, fx, fy + 0.6, '#4e8a3c', 0.6);
    if (kind === 'poppy') {
      p.ellipse(fx, fy, 1.8, 1.4, (_x, _y, nx, ny) => (nx + ny < -0.5 ? '#ff8a5e' : nx + ny > 0.6 ? '#a82a22' : '#e0442e'));
      p.ellipse(fx, fy - 0.1, 0.5, 0.45, '#2e1a16');
    } else if (kind === 'daisy') {
      p.ellipse(fx, fy, 1.6, 1.2, (_x, _y, nx, ny) => (nx + ny > 0.7 ? '#e0dccc' : '#fffcf2'));
      p.ellipse(fx, fy, 0.6, 0.5, '#f2c43a');
    } else if (kind === 'buttercup') {
      p.ellipse(fx, fy, 1.4, 1.2, (_x, _y, nx, ny) => (nx + ny < -0.3 ? '#fff29a' : nx + ny > 0.6 ? '#d8a418' : '#f6d232'));
      p.dot(fx - 0.4, fy - 0.4, '#fffbe0');
    } else {
      p.ellipse(fx, fy, 1.6, 1.3, (_x, _y, nx, ny) => (Math.hypot(nx, ny) > 0.75 && hash2(Math.floor(Math.atan2(ny, nx) * 3), i, seed) > 0.5 ? null : nx + ny < -0.3 ? '#8aa6ff' : '#4e6ae0'));
      p.ellipse(fx, fy, 0.5, 0.45, '#2a2a7a');
    }
  }
  p.softOutline(0.3);
  return p.done();
}

/** Clover: low trefoil leaves with round pink-and-white heads. */
export function cloverSprite(seed: number): HTMLCanvasElement {
  const p = new Px(24, 24, K);
  for (const [i, [x, y]] of patchSpots(seed, 16, 8).entries()) {
    const g = i % 2 ? '#5e9a44' : '#74ae50';
    for (let k = 0; k < 3; k++) p.ellipse(x + Math.cos(k * 2.1 + i) * 0.8, y + Math.sin(k * 2.1 + i) * 0.6, 0.7, 0.6, g);
    p.dot(x, y, '#c8e4a0');
  }
  for (const [i, [x, y]] of patchSpots(seed, 6, 7, 20).entries()) {
    p.line(x, y + 1, x, y - 1.5, '#5e9040', 0.5);
    p.ellipse(x, y - 2, 1, 0.9, (_x, _y, nx, ny) => (nx + ny < 0 ? (i % 2 ? '#f6e4ee' : '#f2c2d8') : i % 2 ? '#d8c8d0' : '#d890b0'));
  }
  return p.done();
}

/** Rosebay willowherb: slender spires of pink flowers, buds at the tip, narrow leaves up the stem. */
export function willowherbSprite(seed: number, bloom: string): HTMLCanvasElement {
  const p = new Px(24, 24, K);
  for (const [i, [x, y]] of patchSpots(seed, 5, 6).entries()) {
    const top = y - 10 - hash2(i, 5, seed) * 4, lean = (hash2(i, 6, seed) - 0.5) * 1.5;
    const at = (t: number): [number, number] => [x + lean * (1 - (t - top) / (y - top)), t];
    p.line(x, y + 1, x + lean, top, '#4e7a3c', 0.5);
    for (let t = y - 1; t > top + 6; t -= 1.4) { // narrow leaves on the lower stem
      const [sx] = at(t), side = Math.floor(t) % 2 ? 1 : -1;
      p.line(sx, t, sx + side * 2, t - 0.8, side > 0 ? '#3e6a30' : '#5e9444', 0.5);
    }
    for (let t = top + 6; t > top; t -= 0.7) { // the spire: open flowers below, tighter towards the tip
      const [sx] = at(t), f = (t - top) / 6, w = 0.4 + f * 0.9;
      const c = f > 0.3 ? (Math.floor(t * 1.4) % 2 ? bloom : mix(bloom, '#ffffff', 0.35)) : mix(bloom, '#6a2a4a', 0.35);
      p.ellipse(sx + (Math.floor(t * 1.4) % 2 ? w * 0.4 : -w * 0.4), t, w, 0.45, c);
    }
  }
  p.softOutline(0.3);
  return p.done();
}

/** Thistles: spiny grey-green leaves and purple heads on green cups. */
export function thistleSprite(seed: number): HTMLCanvasElement {
  const p = new Px(24, 24, K);
  for (const [i, [x, y]] of patchSpots(seed, 4, 6).entries()) {
    for (const s of [-1, 1]) for (let k = 0; k < 3; k++) p.line(x, y + 1 - k * 1.5, x + s * (2.4 - k * 0.5), y - k * 1.5 - 0.6, '#6e8e66', 0.6);
    const top = y - 6 - hash2(i, 5, seed) * 3;
    p.line(x, y + 1, x, top, '#5e7e56', 0.6);
    for (const dx of [-1.6, 0, 1.6].slice(0, 2 + (i % 2))) {
      const hx = x + dx, hy = top + (dx ? 1 : 0);
      if (dx) p.line(x, hy + 1.5, hx, hy, '#5e7e56', 0.5);
      p.ellipse(hx, hy + 0.8, 1, 0.8, '#6e9a50');
      for (let k = -2; k <= 2; k++) p.line(hx + k * 0.35, hy, hx + k * 0.55, hy - 1.4, k % 2 ? '#b07ad0' : '#8a4aa8', 0.5);
    }
  }
  p.softOutline(0.35);
  return p.done();
}

/** A nettle patch: close upright stems with toothed leaves in pairs. */
export function nettleSprite(seed: number): HTMLCanvasElement {
  const p = new Px(24, 24, K);
  for (const [i, [x, y]] of patchSpots(seed, 10, 7).entries()) {
    const top = y - 5 - hash2(i, 5, seed) * 4, lean = (hash2(i, 6, seed) - 0.5) * 1.2;
    p.line(x, y + 1, x + lean, top, '#4a7434', 0.5);
    for (let t = y - 0.5; t > top; t -= 1.6) {
      const f = (t - top) / (y - top), lx = x + lean * (1 - f);
      for (const s of [-1, 1]) p.ellipse(lx + s * 0.9, t, 1, 0.5, s < 0 ? '#5e9444' : '#3e6a30');
    }
    p.dot(x + lean, top, '#86b860');
  }
  p.softOutline(0.35);
  return p.done();
}

/** Ferns (green) or bracken (turning gold): arching fronds of leaflets that shorten to the tip. */
export function fernSprite(seed: number, tones: string[]): HTMLCanvasElement {
  const p = new Px(24, 24, K);
  const bx = 12, by = 18, fronds = 7;
  const order = Array.from({ length: fronds }, (_, i) => i).sort((a, b) => Math.abs(b - 3) - Math.abs(a - 3)); // the side fronds first, the upright ones over them
  for (const i of order) {
    const a = -Math.PI / 2 + (i / (fronds - 1) - 0.5) * 2.9 + (hash2(i, 0, seed) - 0.5) * 0.25, len = 8 + hash2(i, 1, seed) * 2.5;
    const side = Math.abs(i - 3) / 3, tone = tones[i % tones.length], lit = mix(tone, '#ffffff', 0.25), dark = mix(tone, '#1e3a1e', 0.3);
    const pt = (t: number): [number, number] => {
      const b = t / len;
      return [bx + Math.cos(a) * t, by + Math.sin(a) * t * (1 - side * 0.3) + b * b * (2 + side * 4)];
    };
    for (let t = 0.6; t <= len; t += 0.6) p.line(...pt(t - 0.6), ...pt(t), dark, 0.5); // the stalk
    for (let t = 1.2; t <= len; t += 1.2) { // leaflets in pairs, with daylight between them
      const [x, y] = pt(t), [x2, y2] = pt(t - 0.6), b = t / len, w = 2.3 * (1 - b) ** 0.8 + 0.4;
      const nx = -(y - y2), ny = x - x2, nl = Math.hypot(nx, ny) || 1;
      p.line(x, y, x + (nx / nl) * w, y + (ny / nl) * w + 0.6, tone, 0.55);
      p.line(x, y, x - (nx / nl) * w, y - (ny / nl) * w + 0.6, lit, 0.55);
    }
  }
  p.softOutline(0.4);
  return p.done();
}

/** Bluebells in the shade: strap leaves and arching stems hung with violet-blue bells. */
export function bluebellSprite(seed: number): HTMLCanvasElement {
  const p = new Px(24, 24, K);
  patchGrass(p, seed, 10, ['#3e7a40', '#4e8a46', '#5e9a4c']);
  for (const [i, [x, y]] of patchSpots(seed, 9, 7.5).entries()) {
    const top = y - 4 - hash2(i, 5, seed) * 2.5, lean = hash2(i, 6, seed) > 0.5 ? 1 : -1;
    p.line(x, y + 1, x + lean * 0.6, top, '#4e8a46', 0.5);
    for (let k = 0; k < 3; k++) {
      const bx = x + lean * (0.6 + k * 0.5), by = top + 0.6 + k * 0.9;
      p.ellipse(bx + lean * 0.3, by + 0.3, 0.6, 0.6, (_x, _y, nx) => (nx < 0 ? '#8a8af0' : '#5a5ac8'));
    }
  }
  return p.done();
}

/** Yellow flag irises at the water's edge: sword leaves and drooping yellow flowers. */
export function irisSprite(seed: number): HTMLCanvasElement {
  const p = new Px(24, 24, K);
  for (const [i, [x, y]] of patchSpots(seed, 6, 5.5).entries()) {
    for (const lean of [-1.6, -0.4, 0.8, 1.8]) p.line(x, y + 1.5, x + lean, y - 7 - hash2(i, Math.round(lean * 3 + 9), seed) * 3, lean < 0 ? '#5e9a48' : '#467a38', 0.6);
    if (i % 2 === 0 || hash2(i, 7, seed) > 0.5) {
      const fx = x + 0.4, fy = y - 8 - hash2(i, 8, seed) * 2;
      p.line(x + 0.2, y, fx, fy, '#467a38', 0.5);
      p.ellipse(fx - 0.9, fy + 0.6, 0.9, 0.6, '#f2c62e'); p.ellipse(fx + 0.9, fy + 0.6, 0.9, 0.6, '#d8a020');
      p.ellipse(fx, fy - 0.4, 0.6, 0.9, '#fbe070'); p.dot(fx, fy + 0.4, '#8a5a1a');
    }
  }
  p.softOutline(0.35);
  return p.done();
}

/** Water lilies on still water: notched round pads, a flower or two open among them. */
export function lilySprite(seed: number): HTMLCanvasElement {
  const p = new Px(24, 24, K);
  for (const [i, [x, y]] of patchSpots(seed, 6, 7.5).entries()) {
    const r = 1.6 + hash2(i, 5, seed) * 1.2, notch = hash2(i, 6, seed) * Math.PI * 2;
    p.ellipse(x, y, r, r * 0.72, (fx, fy, nx, ny) => {
      const a = Math.atan2(ny, nx), d = Math.abs(((a - notch + Math.PI * 3) % (Math.PI * 2)) - Math.PI);
      if (d > Math.PI - 0.35 && Math.hypot(nx, ny) > 0.15) return null; // the notch
      return nx + ny < -0.4 ? '#7ab45a' : Math.hypot(nx, ny) > 0.82 ? '#3e7436' : hash2(Math.floor(fx * 3), Math.floor(fy * 3), seed) > 0.85 ? '#6aa44e' : '#55904a';
    });
  }
  for (const [i, [x, y]] of patchSpots(seed + 3, 2, 5, 30).entries()) {
    const petal = i ? '#f6c4d4' : '#fbf6ea';
    for (let k = 0; k < 6; k++) p.ellipse(x + Math.cos(k * 1.05) * 0.9, y - 0.4 + Math.sin(k * 1.05) * 0.6, 0.7, 0.5, k < 3 ? petal : mix(petal, '#b88a9a', 0.25));
    p.dot(x, y - 0.5, '#f2c43a');
  }
  return p.done();
}

/** Marram grass on the dunes: stiff pale blades in tufts on the sand. */
export function marramSprite(seed: number): HTMLCanvasElement {
  const p = new Px(24, 24, K);
  for (const [i, [x, y]] of patchSpots(seed, 5, 7).entries()) {
    for (let k = 0; k < 6; k++) {
      const lean = (k - 2.5) * 0.9 + (hash2(i, k, seed) - 0.5), top = y - 5 - hash2(i, k + 9, seed) * 4;
      p.line(x + (k - 2.5) * 0.3, y + 1, x + lean, top, k % 2 ? '#a8b67a' : '#c8c894', 0.5);
    }
  }
  p.softOutline(0.3);
  return p.done();
}

/** Sea thrift: low green cushions under round pink heads. */
export function thriftSprite(seed: number): HTMLCanvasElement {
  const p = new Px(24, 24, K);
  for (const [i, [x, y]] of patchSpots(seed, 4, 6.5).entries()) {
    p.ellipse(x, y + 0.6, 2.4, 1.2, (_x, _y, nx, ny) => (nx + ny < -0.3 ? '#8aae5a' : '#5e8a44'));
    for (let k = 0; k < 3; k++) {
      const hx = x + (k - 1) * 1.3, hy = y - 2.2 - hash2(i, k, seed) * 1.6;
      p.line(hx, y, hx, hy, '#6a9048', 0.5);
      p.ellipse(hx, hy, 0.95, 0.85, (_x, _y, nx, ny) => (nx + ny < 0 ? '#fbc0d8' : '#e080a8'));
    }
  }
  p.softOutline(0.35);
  return p.done();
}

/** Sea lavender on the salt marsh: wiry stems branching into sprays of lilac. */
export function seaLavenderSprite(seed: number): HTMLCanvasElement {
  const p = new Px(24, 24, K);
  for (const [i, [x, y]] of patchSpots(seed, 5, 7).entries()) {
    p.ellipse(x, y + 0.8, 1.6, 0.6, '#6a8a5a');
    for (let k = 0; k < 3; k++) {
      const tx = x + (k - 1) * 1.6 + (hash2(i, k, seed) - 0.5), ty = y - 3 - hash2(i, k + 5, seed) * 2.5;
      p.line(x, y + 0.5, tx, ty, '#7a8a6a', 0.5);
      for (let j = 0; j < 4; j++) p.dot(tx + (j - 1.5) * 0.5, ty - (j % 2) * 0.5, j % 2 ? '#c0a8e8' : '#9a80d0');
    }
  }
  return p.done();
}

/** Shells washed up on the sand: scallop fans and a whelk or two. */
export function shellsSprite(seed: number): HTMLCanvasElement {
  const p = new Px(24, 24, K);
  for (const [i, [x, y]] of patchSpots(seed, 6, 7).entries()) {
    if (i % 3 === 2) { // a whelk: a pointed spiral
      p.ellipse(x, y, 1.2, 0.8, (_x, _y, nx) => (nx < 0 ? '#e8d8c0' : '#b8a088'));
      p.line(x + 1, y, x + 2.2, y - 0.4, '#c8b49a', 0.6);
      p.dot(x - 0.3, y - 0.2, '#8a7058');
      continue;
    }
    const tone = i % 2 ? '#f2d8c8' : '#f4e6d0', dark = i % 2 ? '#c89a88' : '#c8b08a';
    p.ellipse(x, y, 1.4, 1.1, (_x, _y, nx, ny) => (ny > 0.55 ? null : Math.floor((Math.atan2(ny, nx) + 4) * 2.5) % 2 ? tone : dark));
    p.rect(Math.floor(x), Math.floor(y + 0.6), 1, 1, dark);
  }
  return p.done();
}

/** Driftwood: a bleached, twisted branch lying on the shore. */
export function driftwoodSprite(seed: number): HTMLCanvasElement {
  const p = new Px(24, 24, K);
  const a = (hash2(0, 0, seed) - 0.5) * 0.7, cx = 12, cy = 14;
  const ex = Math.cos(a) * 8, ey = Math.sin(a) * 4;
  p.line(cx - ex, cy - ey + 0.6, cx + ex, cy + ey + 0.6, '#8a7e6e', 1.8);
  p.line(cx - ex, cy - ey, cx + ex, cy + ey, '#d4cab8', 1.4);
  p.line(cx - ex * 0.8, cy - ey * 0.8 - 0.3, cx + ex * 0.7, cy + ey * 0.7 - 0.3, '#ece4d4', 0.5);
  for (const [t, s] of [[-0.4, -1], [0.3, 1], [0.6, -1]] as const) {
    const bx = cx + ex * t, by = cy + ey * t;
    p.line(bx, by, bx + 2.4 + s * 0.5, by + s * 2.6, '#c8bca8', 0.7);
  }
  p.ellipse(cx + ex, cy + ey, 0.9, 1, '#b8aa94'); p.dot(cx + ex, cy + ey, '#8a7e6e');
  p.softOutline(0.45);
  return p.done();
}

/** Hazel: a coppiced clump of thin grey stems under soft leaves, catkins hanging. */
export function hazelSprite(seed: number): HTMLCanvasElement {
  const p = new Px(22, 24, K);
  for (let i = 0; i < 5; i++) {
    const bx = 8.5 + i * 1.2, tx = 4 + i * 3.4 + (hash2(i, 0, seed) - 0.5) * 2;
    p.line(bx, 23, tx, 10, i % 2 ? '#8a7a66' : '#a8987e', 0.8);
  }
  const leaves = ['#3a6a34', '#4e8040', '#6a9a4c', '#90b862', '#bcd882'];
  foliage(p, 6, 10, 5, 4.5, leaves, seed);
  foliage(p, 16, 10, 5, 4.5, leaves, seed + 1);
  foliage(p, 11, 6.5, 6, 5, leaves, seed + 2);
  for (let i = 0; i < 7; i++) {
    const x = 3 + hash2(i, 3, seed) * 16, y = 6 + hash2(i, 4, seed) * 7;
    p.line(x, y, x + 0.2, y + 2, '#d8c860', 0.6);
  }
  p.light(0.14, 0.14);
  p.softOutline(0.55);
  return p.done();
}

/** Hawthorn in blossom: a small, crooked tree frothing with flowers. */
export function hawthornSprite(seed: number, petals: string[]): HTMLCanvasElement {
  const p = new Px(26, 30, K);
  p.line(13, 29, 12, 18, C.trunk, 2.4); p.line(12, 20, 8, 15, C.trunk, 1.2); p.line(12.5, 19, 17, 14, C.trunkDark, 1.2);
  p.line(13.6, 29, 13, 19, C.trunkDark, 0.6);
  const leaves = ['#3a6232', '#4e7a3a', '#6a9446', petals[0], petals[1]];
  foliage(p, 8, 13, 6, 5, leaves, seed);
  foliage(p, 18, 13, 6, 5, leaves, seed + 1);
  foliage(p, 13, 8, 7, 6, leaves, seed + 2);
  for (let i = 0; i < 22; i++) p.dot(3 + hash2(i, 0, seed) * 20, 3 + hash2(i, 1, seed) * 14, petals[2]);
  for (const dx of [-2.5, 2]) p.line(13 + dx, 29, 13 + dx + 0.5, 27.5, '#6aa84a', 0.5);
  p.light(0.14, 0.14);
  p.softOutline(0.55);
  return p.done();
}

/** Elder: a rangy shrub carrying flat plates of cream flowers. */
export function elderSprite(seed: number): HTMLCanvasElement {
  const p = new Px(20, 20, K);
  const leaves = ['#2e5a38', '#3e7040', '#5a8c48', '#84b060', '#b4d482'];
  foliage(p, 6, 12, 5, 4.4, leaves, seed);
  foliage(p, 14, 12, 5, 4.4, leaves, seed + 1);
  foliage(p, 10, 8, 6, 5, leaves, seed + 2);
  for (let i = 0; i < 6; i++) {
    const x = 4 + hash2(i, 0, seed) * 12, y = 5 + hash2(i, 1, seed) * 8;
    p.ellipse(x, y, 1.8, 0.8, (_x, _y, nx, ny) => (nx + ny < 0 ? '#fbf4dc' : '#e2d8b4'));
    p.dot(x - 0.5, y - 0.3, '#ffffff');
  }
  p.light(0.14, 0.14);
  p.softOutline(0.55);
  return p.done();
}

/** An old stump gone soft: moss on its top and bracket fungus up its side. */
export function oldStumpSprite(seed: number): HTMLCanvasElement {
  const p = new Px(18, 16, K);
  p.rect(4, 8, 10, 7, C.trunk);
  p.rect(11, 8, 3, 7, C.trunkDark);
  p.set(3, 14, C.trunk); p.set(14, 14, C.trunkDark); p.set(2, 14, C.trunkDark); // roots
  p.ellipse(9, 8, 5, 2, (fx, fy, nx, ny) => (Math.hypot(nx, ny) > 0.7 ? '#86aa54' : hash2(Math.floor(fx * 2), Math.floor(fy * 2), seed) > 0.4 ? '#9ec062' : '#b8763e'));
  for (const [x, y] of [[5, 11], [6, 12.6], [12, 10.5]] as const) {
    p.ellipse(x + 0.5, y, 1.6, 0.6, (_x, _y, _nx, ny) => (ny < 0 ? '#f0c27a' : '#c08a4a'));
  }
  p.set(4, 14, '#7aa04e'); p.set(13, 14, '#7aa04e');
  p.light(0.16, 0.16);
  p.softOutline(0.55);
  return p.done();
}

export function elderStumpSprite(): HTMLCanvasElement {
  const p = new Px(30, 25, K);
  p.rect(5, 10, 20, 12, '#765439');
  p.rect(20, 10, 5, 12, '#533e30');
  p.tri(5, 17, 1, 24, 9, 22, '#765439');
  p.tri(24, 17, 29, 24, 21, 22, '#533e30');
  p.ellipse(15, 10, 10, 4, '#a28150');
  p.ellipse(15, 10, 7, 2.5, '#bca16c');
  p.ellipse(15, 10, 3.5, 1.2, '#8e704b');
  for (const [x, y] of [[5, 9], [9, 7], [21, 8], [25, 10], [4, 21], [24, 21]]) p.ellipse(x, y, 2.2, 1.2, '#789b50');
  for (const [x, y] of [[8, 15], [20, 18], [7, 19]]) p.ellipse(x, y, 2, 0.8, '#e0bf80');
  p.softOutline(0.55);
  return p.done();
}

export function singingStoneSprite(): HTMLCanvasElement {
  const p = new Px(16, 24, K);
  p.tri(2, 22, 4, 3, 10, 1, '#8d9482');
  p.tri(2, 22, 10, 1, 14, 22, '#747f70');
  p.line(8, 4, 7, 12, '#4e6058', 1);
  p.line(7, 12, 9, 18, '#4e6058', 0.8);
  p.ellipse(4, 21, 3, 1.2, '#6d9650');
  p.softOutline(0.55);
  return p.done();
}

export function blockedCaveSprite(roots: boolean | 'cut'): HTMLCanvasElement {
  const p = new Px(32, 24, K);
  p.ellipse(16, 15, 15, 9, '#777c6b');
  p.ellipse(16, 16, 9, 7, '#30362e');
  if (roots === 'cut') {
    p.ellipse(16, 17, 8, 5.5, '#0e1a12'); // a green dark, and a glow in it
    p.ellipse(17, 18, 3.4, 2.2, '#2e5a3c'); p.ellipse(17, 18, 1.8, 1.1, '#9ad8a0');
    for (const [x, y, lean] of [[6, 7, -1], [10, 5, -1], [22, 5, 1], [26, 7, 1]] as const) { p.line(x, y, x + lean, 14, '#765439', 1.8); p.ellipse(x + lean, 14.4, 1.5, 0.8, '#d8c8a0'); } // the cut ends
  } else if (roots) {
    for (const [x, lean] of [[8, 3], [13, -2], [19, 3], [24, -2]]) p.line(x, 6, x + lean, 22, '#765439', 1.8);
  } else {
    for (const [x, y, r] of [[10, 19, 3], [16, 18, 4], [22, 19, 3], [13, 14, 3], [19, 13, 3]]) p.ellipse(x, y, r, r * 0.8, '#a09f87');
  }
  for (const x of [3, 27]) p.ellipse(x, 20, 3, 1.5, '#789b50');
  p.softOutline(0.55);
  return p.done();
}

export function woodlandWaterfallSprite(): HTMLCanvasElement {
  const p = new Px(16, 20, K);
  p.ellipse(8, 5, 8, 4, '#7b8d78');
  p.rect(5, 4, 6, 12, '#a9d8d0');
  p.line(6, 5, 6, 14, '#e8f4dc', 0.8);
  p.line(9, 7, 9, 15, '#d6f0e2', 0.6);
  p.ellipse(8, 16, 6, 2, '#d4ece0');
  p.softOutline(0.5);
  return p.done();
}

export function woodlandMushroomsSprite(): HTMLCanvasElement {
  const p = new Px(16, 13, K);
  for (const [x, y, r] of [[4, 8, 2.5], [9, 6, 3.5], [12, 9, 2]]) {
    p.rect(x - 0.6, y, 1.2, 3, '#e8d8ba');
    p.ellipse(x, y, r, r * 0.55, '#a58462');
    p.ellipse(x - 0.6, y - 0.4, r * 0.4, 0.4, '#d7bd98');
  }
  p.softOutline(0.5);
  return p.done();
}

/** A vegetable bed in rows, two tiles long: cabbages, carrot tops or bean rows in dark soil. */
export function vegBedSprite(seed: number): HTMLCanvasElement {
  const p = new Px(30, 14, K);
  p.rect(1, 3, 28, 10, '#6a4a32');
  p.rect(1, 12, 28, 1, '#4e3424');
  p.rect(0, 3, 1, 10, '#8a6a4a'); p.rect(29, 3, 1, 10, '#5a4030'); p.rect(1, 2, 28, 1, '#9a7a56'); // the plank edging
  for (let row = 0; row < 3; row++) {
    const y = 5 + row * 3, kind = (row + seed) % 3;
    p.rect(2, y + 1, 26, 1, '#58402c');
    for (let x = 3.5; x < 27; x += 3) {
      if (kind === 0) p.ellipse(x, y, 1.3, 1.1, (_x, _y, nx, ny) => (nx + ny < -0.3 ? '#b8dc8e' : Math.hypot(nx, ny) < 0.4 ? '#d8ecb0' : '#6aa452'));
      else if (kind === 1) for (const d of [-0.6, 0, 0.6]) p.line(x, y + 0.8, x + d, y - 1.2, '#5e9a40', 0.5);
      else { p.ellipse(x, y, 1, 1.2, '#4e8a3c'); p.dot(x - 0.3, y - 0.4, '#8ac060'); p.dot(x + 0.4, y + 0.3, '#e8d070'); }
    }
  }
  p.softOutline(0.45);
  return p.done();
}

/** Herb pots by a door: three clay pots of rosemary, mint and thyme. */
export function herbPotsSprite(): HTMLCanvasElement {
  const p = new Px(16, 14, K);
  for (const [x, w, h, leaf] of [[4, 4, 4, '#5e8a5a'], [9.5, 5, 5, '#6ab05a'], [13, 3, 3, '#8a9e6a']] as const) {
    const top = 13 - h, left = Math.floor(x - w / 2);
    p.rect(left, top, w, h, '#c06a3e');
    p.rect(left, top, w, 1, '#d8865a');
    p.rect(left + w - 1, top + 1, 1, h - 1, '#8e4a2c');
    foliage(p, x, top - 1.2, w * 0.55, 2, ['#3a6232', leaf, mix(leaf, '#ffffff', 0.2), mix(leaf, '#ffffff', 0.35), mix(leaf, '#ffffff', 0.5)], Math.round(x * 7));
  }
  p.softOutline(0.5);
  return p.done();
}

/** A climbing rose on its trellis against a cottage wall. */
export function climbingRoseSprite(bloom: string): HTMLCanvasElement {
  const p = new Px(16, 26, K);
  for (const x of [3, 8, 13]) p.rect(x, 2, 1, 23, '#a8865e');
  for (const y of [6, 13, 20]) p.rect(2, y, 13, 1, '#a8865e');
  const leaves = ['#2e5a32', '#3e7040', '#56884a', '#7aa85a', '#a8cc7a'];
  foliage(p, 8, 20, 6, 4.5, leaves, 71);
  foliage(p, 6, 12, 4.5, 5, leaves, 72);
  foliage(p, 10, 6, 5, 4, leaves, 73);
  for (let i = 0; i < 12; i++) {
    const x = 3 + hash2(i, 0, 74) * 10, y = 3 + hash2(i, 1, 74) * 20;
    p.ellipse(x, y, 0.9, 0.8, (_x, _y, nx, ny) => (nx + ny < 0 ? mix(bloom, '#ffffff', 0.4) : bloom));
  }
  p.softOutline(0.5);
  return p.done();
}

/** Bulrushes: a thicker stand of reeds, most of them topped with brown cigars. */
export function bulrushSprite(seed: number): HTMLCanvasElement {
  const p = new Px(18, 22, K);
  for (let i = 0; i < 6; i++) {
    const x = 3 + i * 2.3 + (hash2(i, 0, seed) - 0.5), top = 4 + hash2(i, 1, seed) * 6, lean = (hash2(i, 2, seed) - 0.5) * 1.6;
    p.line(x - 0.8, 21.5, x - 1.6 + lean, top + 4, '#5e8a40', 0.5); // a leaf
    p.line(x, 21.5, x + lean, top, i % 2 ? '#6e9a48' : '#8ab456', 0.6);
    if (i % 3 !== 1) { p.ellipse(x + lean, top + 2, 0.9, 2.1, (_x, _y, nx) => (nx < -0.2 ? '#9a6a44' : '#6a4228')); p.line(x + lean, top + 0.2, x + lean, top - 1, '#8ab456', 0.4); }
  }
  p.softOutline(0.45);
  return p.done();
}

registerScenery({
  elder_stump: elderStumpSprite,
  singing_stone: singingStoneSprite,
  blocked_cave: () => blockedCaveSprite(false),
  rooted_cave: () => blockedCaveSprite(true),
  woodland_waterfall: woodlandWaterfallSprite,
  woodland_mushrooms: woodlandMushroomsSprite,
  poppies: () => wildflowerSprite('poppy', 3),
  'poppies#1': () => wildflowerSprite('poppy', 9),
  daisies: () => wildflowerSprite('daisy', 4),
  'daisies#1': () => wildflowerSprite('daisy', 10),
  buttercups: () => wildflowerSprite('buttercup', 5),
  'buttercups#1': () => wildflowerSprite('buttercup', 11),
  cornflowers: () => wildflowerSprite('cornflower', 6),
  'cornflowers#1': () => wildflowerSprite('cornflower', 12),
  clover: () => cloverSprite(3),
  'clover#1': () => cloverSprite(8),
  willowherb: () => willowherbSprite(3, '#d04a9a'),
  'willowherb#1': () => willowherbSprite(7, '#e870b8'),
  thistles: () => thistleSprite(3),
  'thistles#1': () => thistleSprite(8),
  nettles: () => nettleSprite(3),
  'nettles#1': () => nettleSprite(9),
  ferns: () => fernSprite(3, ['#4e8a3c', '#5e9a44', '#3e7434']),
  'ferns#1': () => fernSprite(8, ['#5e9a44', '#4e8a3c', '#6aa84c']),
  'ferns#2': () => fernSprite(12, ['#a0943a', '#b8883a', '#8a9a3a']),
  bluebells: () => bluebellSprite(3),
  'bluebells#1': () => bluebellSprite(9),
  irises: () => irisSprite(3),
  'irises#1': () => irisSprite(8),
  lilies: () => lilySprite(3),
  'lilies#1': () => lilySprite(9),
  marram: () => marramSprite(3),
  'marram#1': () => marramSprite(8),
  thrift: () => thriftSprite(3),
  'thrift#1': () => thriftSprite(8),
  sea_lavender: () => seaLavenderSprite(3),
  'sea_lavender#1': () => seaLavenderSprite(8),
  shells: () => shellsSprite(3),
  'shells#1': () => shellsSprite(8),
  driftwood: () => driftwoodSprite(3),
  'driftwood#1': () => driftwoodSprite(8),
  hazel: () => hazelSprite(3),
  'hazel#1': () => hazelSprite(9),
  hawthorn: () => hawthornSprite(3, ['#e8eedc', '#fbfaf2', '#ffffff']),
  'hawthorn#1': () => hawthornSprite(9, ['#f2d4dc', '#fbe8ee', '#f8c8d8']),
  elder: () => elderSprite(3),
  'elder#1': () => elderSprite(9),
  old_stump: () => oldStumpSprite(3),
  'old_stump#1': () => oldStumpSprite(9),
  'reeds#2': () => bulrushSprite(4),
  veg_bed: () => vegBedSprite(0),
  'veg_bed#1': () => vegBedSprite(1),
  'veg_bed#2': () => vegBedSprite(2),
  herb_pots: herbPotsSprite,
  climbing_rose: () => climbingRoseSprite('#d84a64'),
  'climbing_rose#1': () => climbingRoseSprite('#f4a0b8'),
}, { poppies: 2, daisies: 2, buttercups: 2, cornflowers: 2, clover: 2, willowherb: 2, thistles: 2, nettles: 2, ferns: 3, bluebells: 2, irises: 2, lilies: 2, marram: 2, thrift: 2, sea_lavender: 2, shells: 2, driftwood: 2, hazel: 2, hawthorn: 2, elder: 2, old_stump: 2, veg_bed: 3, climbing_rose: 2 });
