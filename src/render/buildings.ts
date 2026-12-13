import { TILE } from '../core/constants';
import { hash2 } from '../core/rng';
import type { Building, BuildingStyle } from '../data/maps/builder';
import { C } from './palette';
import { Px, parseColor } from './px';

/*
 * Storybook cottages seen from outside, in 3/4 view: a two-tile-tall front (plaster over a stone
 * footing, timber posts, shuttered windows with flower boxes, an arched door and a lantern) under a
 * big soft hipped roof that rises above the footprint. The renderer fades this away while the
 * player is inside, revealing the floor plan drawn on the ground layer.
 */

type RGB = [number, number, number];
const rgb = (c: string): RGB => { const [r, g, b] = parseColor(c); return [r, g, b]; };
const mix = (a: RGB, b: RGB, t: number): RGB => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const mul = (a: RGB, f: number): RGB => [a[0] * f, a[1] * f, a[2] * f];

interface Look { roof: [string, string, string]; plaster: string; timber: string; shutter: string }
const LOOKS: Record<BuildingStyle, Look> = {
  terracotta: { roof: ['#c8664a', '#94452f', '#e8946c'], plaster: '#f0e2c2', timber: '#7a5638', shutter: '#7a9a5a' },
  slate: { roof: ['#6f8399', '#4a5a70', '#9cb0c4'], plaster: '#f4eee2', timber: '#6a5444', shutter: '#5a7fa0' },
  thatch: { roof: ['#caa25c', '#94703a', '#ecce8a'], plaster: '#ead4a8', timber: '#7a5638', shutter: '#a85a3c' },
  moss: { roof: ['#7c9c56', '#54723a', '#aac67c'], plaster: '#f2dcc4', timber: '#6e4e34', shutter: '#4f8a86' },
  lighthouse: { roof: ['#b85a44', '#86402e', '#dc8a6a'], plaster: '#f6f1e6', timber: '#6a5444', shutter: '#5a7fa0' },
};

/** Roof colour, for the minimap. */
export const roofColor = (s: BuildingStyle) => LOOKS[s].roof[0];
/** Roof [base, dark, light], for the wall tops of the floor plan seen from inside. */
export const roofTones = (s: BuildingStyle) => LOOKS[s].roof;

const EAVE = 4; // roof overhang past the walls, each side
const FH = 32; // height of the front wall
const LIFT = 12; // how far the roof rises above the north wall

export interface BuildingArt {
  canvas: HTMLCanvasElement;
  /** World-pixel position of the canvas's top-left corner. */
  ox: number; oy: number;
  /** World-pixel top-left of the door leaf (12x21). */
  doorX: number; doorY: number;
  /** World-pixel point where chimney smoke rises from. */
  smoke?: { x: number; y: number };
}

function vnoise(x: number, y: number, seed: number) {
  const xi = Math.floor(x), yi = Math.floor(y), tx = x - xi, ty = y - yi;
  const sx = tx * tx * (3 - 2 * tx), sy = ty * ty * (3 - 2 * ty);
  const a = hash2(xi, yi, seed), b = hash2(xi + 1, yi, seed), c = hash2(xi, yi + 1, seed), d = hash2(xi + 1, yi + 1, seed);
  return a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy;
}

/** Arched door shape, 12 wide x 21 tall. */
const inArch = (x: number, y: number) =>
  x >= 0 && x < 12 && y >= 0 && y < 21 && (y >= 6 || (x + 0.5 - 6) ** 2 + (y + 0.5 - 6.5) ** 2 <= 36);

const STONE = C.stone.map(rgb);
const FLOWERS = [rgb('#e8506a'), rgb('#f6e4ea'), rgb('#f29ab0'), rgb('#f2c84a'), rgb('#b8a8f0')];
const LEAF = rgb('#5c9a48');
const MOSS = rgb('#6f8f4a');
const DARK_IN = rgb('#3a2a20');

export function buildingArt(b: Building): BuildingArt {
  const L = LOOKS[b.style];
  const tower = b.style === 'lighthouse';
  const TOP = 30;
  const W = b.w * TILE + EAVE * 2, H = TOP + b.h * TILE;
  const p = new Px(W, H);
  const put = (x: number, y: number, c: RGB) => p.setRGB(x, y, c[0], c[1], c[2]);
  const seed = b.x * 31 + b.y * 17;

  const [roof, roofDark, roofLight] = L.roof.map(rgb) as [RGB, RGB, RGB];
  const plaster = rgb(L.plaster), timber = rgb(L.timber), timberDark = mul(timber, 0.72), shutter = rgb(L.shutter);

  const fx0 = EAVE, fx1 = EAVE + b.w * TILE - 1, fBot = H - 1, fTop = H - FH;
  const rTop = TOP - LIFT, rBot = fTop + 5;
  const ridge = rTop + Math.round((rBot - rTop) * 0.3);

  // ── front wall
  for (let y = fTop; y <= fBot; y++) for (let x = fx0; x <= fx1; x++) {
    let c: RGB;
    if (y >= fBot - 4) {
      // stone footing of rounded, irregular stones
      const row = Math.floor((fBot - y) / 2.5);
      const sx = Math.floor((x + row * 3 + Math.floor(hash2(row, b.x, 5) * 4)) / 5);
      const mortar = (x + row * 3 + Math.floor(hash2(row, b.x, 5) * 4)) % 5 === 0 || y === fBot - 2;
      c = mortar ? STONE[3] : STONE[Math.floor(hash2(sx, row + seed, 6) * 3)];
    } else if (y === fBot - 5) c = timberDark; // sill rail
    else {
      c = hash2(x, y + seed, 7) > 0.92 ? mul(plaster, 0.94) : plaster;
      if (y > fBot - 9) c = mix(c, rgb(C.wallDark), 0.2); // a little weathering near the ground
    }
    put(x, y, c);
  }
  // beam under the eaves, corner posts
  for (let x = fx0; x <= fx1; x++) { put(x, fTop + 6, timber); put(x, fTop + 7, timberDark); }
  for (let y = fTop + 6; y < fBot - 4; y++) {
    put(fx0, y, timberDark); put(fx0 + 1, y, timber);
    put(fx1 - 1, y, timber); put(fx1, y, timberDark);
  }

  // windows: on tiles at least two away from the door, never two side by side
  const dI = b.door.x - b.x;
  const wins: number[] = [];
  for (let i = 1; i <= b.w - 2; i++) if (Math.abs(i - dI) >= 2 && !wins.includes(i - 1)) wins.push(i);
  if (!wins.length) for (const i of [dI + 1, dI - 1]) if (i >= 1 && i <= b.w - 2) { wins.push(i); break; }
  const glass = rgb(C.glass);
  for (const i of wins) {
    const cx = fx0 + i * TILE + 8, wy = fTop + 11;
    for (let y = wy; y < wy + 9; y++) for (let x = cx - 5; x <= cx + 4; x++) {
      const frame = x === cx - 5 || x === cx + 4 || y === wy || y === wy + 8;
      const mull = x === cx || y === wy + 4;
      put(x, y, frame ? timberDark : mull ? timber : mix(glass, rgb('#e8f6f8'), y < wy + 3 ? 0.4 : 0));
    }
    put(cx - 4, wy + 1, rgb('#ffffff')); put(cx - 3, wy + 1, rgb('#ffffff')); put(cx - 4, wy + 2, rgb('#ffffff'));
    // shutters
    for (let y = wy; y < wy + 9; y++) for (const x0 of [cx - 8, cx + 5]) for (let x = x0; x < x0 + 3; x++) {
      put(x, y, (y - wy) % 3 === 2 ? mul(shutter, 0.8) : x === x0 ? mul(shutter, 1.1) : shutter);
    }
    // flower box
    for (let x = cx - 6; x <= cx + 5; x++) { put(x, wy + 9, timber); put(x, wy + 10, timberDark); }
    for (let x = cx - 5; x <= cx + 4; x++) {
      const h = hash2(x, wy + seed, 8);
      put(x, wy + 8, h > 0.35 ? FLOWERS[Math.floor(hash2(x, seed, 9) * FLOWERS.length)] : LEAF);
      if (h > 0.7) put(x, wy + 7, LEAF);
    }
  }

  // arched doorway with a timber frame, a stone step and a little lantern
  const dx0 = fx0 + dI * TILE + 2, dy0 = fBot - 20;
  const drawDoorway = () => {
    for (let y = -1; y <= 21; y++) for (let x = -1; x <= 12; x++) {
      if (inArch(x, y)) put(dx0 + x, dy0 + y, mix(DARK_IN, rgb('#1e1612'), y < 8 ? 0.5 : 0));
      else if (inArch(x - 1, y) || inArch(x + 1, y) || inArch(x, y - 1) || inArch(x, y + 1)) put(dx0 + x, dy0 + y, timberDark);
    }
    for (let x = dx0 - 2; x <= dx0 + 13; x++) { put(x, fBot - 1, STONE[2]); put(x, fBot, STONE[1]); }
    const lx = dx0 + 15, ly = dy0 + 5;
    if (lx + 1 < fx1 - 1) {
      put(lx - 1, ly - 1, timberDark); put(lx, ly - 1, timberDark);
      put(lx, ly, rgb('#4a3a32')); put(lx, ly + 1, rgb('#ffd870')); put(lx, ly + 2, rgb('#ffe9a0')); put(lx, ly + 3, rgb('#4a3a32'));
    }
  };
  if (!tower) drawDoorway();

  // soft shadow cast by the eaves onto the front wall
  for (let y = fTop + 6; y < fTop + 11; y++) for (let x = fx0; x <= fx1; x++) p.tint(x, y, 0.74 + (y - fTop - 6) * 0.05, 4);

  // ── roof
  const thatch = b.style === 'thatch';
  const hipW = Math.min(22, Math.round(W * 0.22));
  const course = b.style === 'slate' ? 3 : 4;
  for (let y = rTop; y <= rBot + 1; y++) for (let x = 1; x <= W - 2; x++) {
    // silhouette: back slope narrows toward the top; thatch gets a lumpy, rounded eave
    if (y < ridge) {
      const t = (y - rTop) / (ridge - rTop);
      const inset = Math.round((1 - Math.sqrt(t)) * 7);
      if (x < 1 + inset || x > W - 2 - inset) continue;
    }
    const bottom = thatch ? rBot + Math.round(Math.sin(x * 0.55 + seed) * 1.2) : rBot;
    if (y > bottom) continue;
    if ((x === 1 || x === W - 2) && y >= bottom - 1) continue;

    let c: RGB;
    if (y < ridge) {
      // back slope: darker, foreshortened
      c = mix(roof, roofDark, 0.45);
      if (!thatch && (y - rTop) % 3 === 2) c = mul(c, 0.88);
    } else if (y <= ridge + 1) {
      c = y === ridge ? roofLight : roofDark; // ridge cap
    } else {
      const s = (y - ridge) / (rBot - ridge);
      const hip = Math.round((1 - s) * hipW);
      const ry = y - ridge - 2;
      if (thatch) {
        const streak = hash2(x, Math.floor(ry / 3) + seed, 10);
        c = mix(roof, streak > 0.5 ? roofLight : roofDark, Math.abs(streak - 0.5) * 0.5);
        if (ry % 6 === 5) c = mix(c, roofDark, 0.45); // layered bundles
      } else {
        const band = Math.floor(ry / course), ly = ry % course;
        const lx = (x + (band % 2 ? 3 : 0)) % 6;
        c = roof;
        if (ly === course - 1 || lx === 0) c = roofDark;
        else if (ly === 0 && lx >= 2 && lx <= 4) c = mix(roof, roofLight, 0.6);
        else if (hash2(x, y + seed, 11) > 0.9) c = mix(roof, roofLight, 0.3);
      }
      if (x < 1 + hip) c = mix(c, roofLight, 0.3); // left hip catches the light
      else if (x > W - 2 - hip) c = mul(c, 0.74); // right hip in shade
      if (x === 1 + hip || x === W - 2 - hip) c = mul(c, 0.82); // hip seams
    }
    // soft moss on older roofs, gentle light from the upper left, dark eave edge
    if (b.style !== 'slate' && b.style !== 'moss') {
      const m = vnoise(x / 7, y / 5, seed + 3) * 0.7 + vnoise(x / 3, y / 3, seed + 4) * 0.3;
      if (m > 0.7) c = mix(c, MOSS, Math.min(0.65, (m - 0.7) * 4));
    }
    c = mul(c, 1.06 - (x / W) * 0.12);
    if (y >= bottom - 1) c = mul(c, 0.72);
    put(x, y, c);
  }

  // ── chimney
  let smoke: { x: number; y: number } | undefined;
  if (b.chimney) {
    const chx = Math.round(W * 0.7), top = rTop - 12;
    for (let y = top; y <= ridge + 7; y++) for (let x = chx; x < chx + 7; x++) {
      const row = Math.floor((y - top) / 3);
      const mortar = (y - top) % 3 === 2 || (x - chx + (row % 2 ? 2 : 0)) % 4 === 0;
      let c = mortar ? STONE[3] : STONE[Math.floor(hash2(x >> 1, row, 12) * 3)];
      if (x === chx + 6) c = mul(c, 0.8);
      put(x, y, c);
    }
    for (let x = chx - 1; x <= chx + 7; x++) { put(x, top, STONE[2]); put(x, top + 1, STONE[1]); }
    for (let x = chx + 1; x < chx + 6; x++) put(x, top, rgb('#3a2e28'));
    smoke = { x: b.x * TILE - EAVE + chx + 3, y: b.y * TILE - TOP + top };
  }

  // ── lighthouse: a striped tower rising from the front of the keeper's cottage, door in its base.
  // Its height is measured from the doorstep (not the canvas top) so the lamp stays within the
  // ~6 tiles of view above a player standing on the path outside.
  if (tower) {
    const cx = fx0 + dI * TILE + 8;
    const red = rgb('#c4503c'), white = rgb('#f6f1e6');
    const t0 = Math.max(0, fBot - 86); // top of the dome
    const bodyTop = t0 + 24, baseH = fBot - bodyTop;
    for (let y = bodyTop; y <= fBot; y++) {
      const half = 11 + ((y - bodyTop) / baseH) * 5;
      for (let x = Math.floor(cx - half); x <= Math.ceil(cx + half); x++) {
        const n = (x + 0.5 - cx) / half;
        if (Math.abs(n) > 1) continue;
        let c: RGB;
        if (y >= fBot - 4) c = STONE[(x + y) % 3 === 0 ? 1 : 0];
        else c = Math.floor((y - bodyTop) / 12) % 2 === 1 ? red : white;
        c = mul(c, n > 0.5 ? 0.8 : n > 0.2 ? 0.92 : n < -0.6 ? 1.05 : 1);
        put(x, y, c);
      }
    }
    // little round windows up the tower
    for (const wy of [bodyTop + 16, bodyTop + 36]) p.ellipse(cx, wy, 2.6, 3, (_x, y) => (y < wy ? '#a8d8e8' : '#5a7a90'));
    // gallery rail, lamp room with a warm glow, and a domed cap
    for (let x = Math.floor(cx - 14); x <= Math.ceil(cx + 14); x++) { put(x, t0 + 20, rgb('#5e4c40')); put(x, t0 + 21, rgb('#4a3a32')); put(x, t0 + 22, rgb('#3a2e28')); put(x, t0 + 23, rgb('#3a2e28')); }
    for (let x = Math.floor(cx - 14); x <= Math.ceil(cx + 14); x += 3) for (let y = t0 + 17; y < t0 + 20; y++) put(x, y, rgb('#4a3a32'));
    for (let y = t0 + 9; y < t0 + 20; y++) for (let x = Math.floor(cx - 8); x <= Math.ceil(cx + 8); x++) {
      const bar = (x - Math.floor(cx - 8)) % 5 === 0;
      put(x, y, bar ? rgb('#4a3a32') : mix(rgb('#ffe08a'), rgb('#fffbe6'), y < t0 + 13 ? 0.7 : 0.2));
    }
    p.ellipse(cx, t0 + 10, 10, 8, (x, y) => (y <= t0 + 9 ? (x > cx + 3 ? '#783428' : y < t0 + 5 ? '#c46048' : '#aa4836') : null));
    p.rect(Math.floor(cx), t0, 1, 3, '#3a2e28');
    drawDoorway();
  }

  p.softOutline(0.55);
  return {
    canvas: p.done(),
    ox: b.x * TILE - EAVE, oy: b.y * TILE - TOP,
    doorX: b.door.x * TILE + 2, doorY: (b.y + b.h) * TILE - 21,
    smoke,
  };
}

let leaf: HTMLCanvasElement | null = null;
/** Closed wooden door leaf for the arched doorway, 12x21. */
export function doorLeaf(): HTMLCanvasElement {
  if (leaf) return leaf;
  const p = new Px(12, 21);
  const wood = rgb('#9a6a40'), dark = rgb('#6e4628'), light = rgb('#b8844e'), iron = rgb('#4a3e38');
  for (let y = 0; y < 21; y++) for (let x = 0; x < 12; x++) {
    if (!inArch(x, y)) continue;
    let c = x % 4 === 3 ? dark : x % 4 === 0 ? light : wood;
    if (y === 7 || y === 15) c = iron;
    p.setRGB(x, y, c[0], c[1], c[2]);
  }
  p.set(9, 11, '#e2b450');
  p.set(9, 12, '#9a7430');
  leaf = p.done();
  return leaf;
}
