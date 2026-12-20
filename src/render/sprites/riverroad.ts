import { hash2 } from '../../core/rng';
import { C } from '../palette';
import { Px } from '../px';
import { K, registerScenery } from './shared';
import { foliage } from './scenery';

// ───────────────────────────── the River Road country (S11a) ─────────────────────────────

/** A laid hedgerow of hawthorn and hazel: a dense, lumpy green bank with blossom or haws. */
export function hedgeSprite(seed: number, bloom: string): HTMLCanvasElement {
  const p = new Px(16, 18, K);
  const leaves = ['#2e5a2a', '#3e6e30', '#56883a', '#78a44a', '#a2c46a'];
  foliage(p, 4, 11, 5, 5, leaves, seed);
  foliage(p, 12, 11, 5, 5, leaves, seed + 1);
  foliage(p, 8, 8, 6, 5.5, leaves, seed + 2);
  for (let i = 0; i < 9; i++) p.dot(2 + hash2(i, 0, seed) * 12, 4 + hash2(i, 1, seed) * 10, bloom);
  p.ellipse(8, 16.6, 7.5, 1.2, '#4a6a34');
  p.softOutline(0.5);
  return p.done();
}

/** Samphire: little jointed green fingers on the mud. */
export function samphireSprite(): HTMLCanvasElement {
  const p = new Px(16, 12, K);
  for (let i = 0; i < 9; i++) {
    const x = 2 + hash2(i, 0, 61) * 12, y = 5 + hash2(i, 1, 61) * 6, hgt = 2 + hash2(i, 2, 61) * 2.5;
    p.line(x, y + hgt, x + (hash2(i, 3, 61) - 0.5), y, i % 3 ? '#6a9a3a' : '#8ab84a', 0.7);
    p.dot(x, y + hgt * 0.5, '#4a7a2a');
  }
  p.softOutline(0.35);
  return p.done();
}

/** A straw skep on a stone, with a few bees about. */
export function beehiveSprite(): HTMLCanvasElement {
  const p = new Px(16, 18, K);
  p.rect(3, 14, 10, 3, C.stone[1]);
  p.ellipse(8, 10, 5.5, 5.5, (_x, y, nx) => (Math.floor(y * 1.2) % 2 ? (nx < -0.3 ? '#f0cc78' : '#d8aa52') : nx < -0.3 ? '#e0b860' : '#b88a3e'));
  p.rect(2.5, 13, 11, 1.4, '#b88a3e');
  p.ellipse(8, 12.5, 1.3, 1, '#3a2a1a'); // the door
  for (const [x, y] of [[13.5, 4], [2.5, 6], [12, 2]] as const) { p.dot(x, y, '#2a2018'); p.dot(x + 0.5, y, '#f0c840'); }
  p.softOutline(0.5);
  return p.done();
}

/** A washing line between two posts, with a shirt, a sheet and a sock; `flap` 1 is the wind's gust. */
export function washingLineSprite(flap = 0): HTMLCanvasElement {
  const p = new Px(28, 22, K);
  for (const x of [2, 25]) p.rect(x, 3, 1.4, 18, C.trunkDark);
  for (let x = 3; x <= 25; x += 0.25) p.dot(x, 4.5 + Math.sin(((x - 3) / 22) * Math.PI) * 1.5, '#e8e0d0');
  const sag = (x: number) => 4.5 + Math.sin(((x - 3) / 22) * Math.PI) * 1.5;
  // in a gust the hems swing out east and the sleeves lift
  p.rect(5 + flap * 0.5, sag(5) + 0.5, 5, 6 - flap, '#d8e4f0'); p.rect(4, sag(5) + 0.5 - flap * 0.5, 7, 2, '#d8e4f0'); // shirt
  for (let r = 0; r < 9; r++) p.rect(12 + flap * (r / 8) * 1.5, sag(14) + 0.5 + r, 6, 1, r === 8 ? '#e0d8c8' : '#f6f0e2'); // sheet
  p.rect(20, sag(21) + 0.5, 2, 4 - flap, '#c8503a'); p.rect(20 + flap, sag(21) + 4 - flap, 3.5, 1.6, '#c8503a'); // sock
  p.light(0.12, 0.14);
  p.softOutline(0.45);
  return p.done();
}

/** A round hay bale, rolled and tied. */
export function hayBaleSprite(): HTMLCanvasElement {
  const p = new Px(16, 16, K);
  p.ellipse(8, 9.5, 6.5, 5.5, (_x, _y, nx, ny) => (nx + ny < -0.6 ? '#f2dc8c' : ny > 0.5 ? '#b8963e' : '#dcbc62'));
  for (let i = 0; i < 6; i++) p.line(3 + i * 2, 6 + (i % 2), 4 + i * 2, 13 - (i % 2), '#c8a44a', 0.35);
  p.rect(2, 8.5, 12, 0.7, '#8a6a3a');
  p.softOutline(0.5);
  return p.done();
}

/** A scarecrow in a patched coat and straw hat, arms out. */
export function scarecrowSprite(): HTMLCanvasElement {
  const p = new Px(18, 26, K);
  p.rect(8.3, 6, 1.4, 19, C.trunkDark); p.rect(1, 10, 16, 1.2, C.trunk);
  p.rect(5, 10, 8, 8, '#5a6a8a'); p.rect(9.5, 12, 2, 2, '#a8604a'); // coat and patch
  for (const x of [1.5, 15.5]) p.line(x, 11, x, 13.5, '#e8c870', 0.6); // straw hands
  p.ellipse(9, 6.5, 2.8, 2.8, '#e8d8a8'); p.dot(8, 6, '#2a2018'); p.dot(10, 6, '#2a2018');
  p.ellipse(9, 4, 5, 1.2, '#c8a44a'); p.ellipse(9, 3, 2.6, 2, '#d8b45a');
  p.softOutline(0.5);
  return p.done();
}

/** A squat milestone, its face carved. */
export function milestoneSprite(): HTMLCanvasElement {
  const p = new Px(16, 18, K);
  p.rect(4, 6, 8, 11, '#c8c2b2'); p.ellipse(8, 6, 4, 3, '#c8c2b2'); p.rect(10, 6, 2, 11, '#a8a294');
  for (const y of [8, 10.5, 13]) p.line(5.5, y, 9.5, y, '#8a8478', 0.5);
  p.ellipse(5, 16, 2, 1, '#7aa04e');
  p.ellipse(8, 17.2, 5.5, 0.9, '#6a8a4a');
  p.light(0.14, 0.16);
  p.softOutline(0.5);
  return p.done();
}

/** A plank bench on two stones, `w` logical pixels wide (32 is two tiles, as placed). */
export function benchSprite(w = 32): HTMLCanvasElement {
  const p = new Px(w, 12, K);
  for (const x of [3.5, w - 6.5]) p.rect(x, 6, 3, 5, C.stone[1]);
  p.rect(1, 4.5, w - 2, 2, C.plank[0]); p.rect(1, 6, w - 2, 0.8, C.plank[1]);
  p.light(0.14, 0.16);
  p.softOutline(0.5);
  return p.done();
}

/** A long wicker eel trap on a stake, half in the water. */
export function eelTrapSprite(): HTMLCanvasElement {
  const p = new Px(16, 14, K);
  p.rect(12, 1, 1.2, 11, C.trunkDark);
  p.ellipse(7, 8, 6, 2.6, (_x, _y, nx) => (Math.abs(Math.sin(nx * 8)) < 0.25 ? '#8a6a3a' : '#c8a060'));
  p.ellipse(1.8, 8, 1, 1.6, '#3a2a1a');
  p.rect(0, 9.6, 16, 0.6, '#9ac8d8');
  p.softOutline(0.45);
  return p.done();
}

/** A weeping willow: a stout trunk under a fall of long, trailing green strands. */
export function willowSprite(): HTMLCanvasElement {
  const w = 40, h = 46, p = new Px(w, h, K);
  p.rect(17, 24, 6, 21, C.trunk); p.rect(21, 24, 2, 21, C.trunkDark);
  const leaves = ['#4e7a3a', '#6a9a46', '#88b456', '#a8cc6e', '#cce48e'];
  foliage(p, 20, 14, 15, 10, leaves, 33);
  for (let i = 0; i < 26; i++) { // the trailing strands
    const x0 = 5 + (i / 25) * 30 + (hash2(i, 0, 34) - 0.5) * 2, y0 = 12 + Math.abs(x0 - 20) * 0.3;
    const len = 18 + hash2(i, 1, 34) * 14;
    for (let t = 0; t < len; t += 0.5) p.dot(x0 + Math.sin(t * 0.25 + i) * 0.5 + (x0 - 20) * t * 0.012, y0 + t, leaves[1 + ((i + Math.floor(t / 6)) % 4)]);
  }
  p.softOutline(0.5);
  return p.done();
}

/** A gate pier: a squared stone pillar with a capstone and a lantern on a bracket. */
export function gatePierSprite(): HTMLCanvasElement {
  const p = new Px(16, 30, K);
  p.rect(3, 8, 10, 20, C.stone[1]);
  for (let y = 8; y < 28; y += 4) { p.rect(3, y, 10, 1, C.stone[3]); p.rect(y % 8 ? 7 : 5, y, 1, 4, C.stone[3]); p.rect(y % 8 ? 10 : 9, y + 1, 1, 3, C.stone[2]); }
  p.rect(10, 8, 3, 20, C.stone[2]);
  p.rect(2, 5, 12, 3, C.stone[0]);
  p.rect(2, 7, 12, 1, C.stone[2]);
  p.ellipse(8, 4, 3, 2, C.stone[0]);
  p.rect(13, 12, 2, 1, '#3a3028');
  p.rect(13, 13, 2, 3, '#f0c860');
  p.rect(13, 16, 2, 1, '#3a3028');
  p.light(0.16, 0.2);
  p.softOutline(0.55);
  return p.done();
}

registerScenery({
  hedge: () => hedgeSprite(41, '#f6f0f0'),
  'hedge#1': () => hedgeSprite(47, '#c8402e'),
  'hedge#2': () => hedgeSprite(53, '#f6f0f0'),
  samphire: samphireSprite,
  beehive: beehiveSprite,
  washing_line: () => washingLineSprite(),
  'washing_line@1': () => washingLineSprite(1),
  hay_bale: hayBaleSprite,
  scarecrow: scarecrowSprite,
  milestone: milestoneSprite,
  bench_long: () => benchSprite(32),
  eel_trap: eelTrapSprite,
  willow: willowSprite,
  gate_pier: gatePierSprite,
}, { hedge: 3 });
