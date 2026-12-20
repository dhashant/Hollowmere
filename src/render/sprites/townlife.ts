import { hash2 } from '../../core/rng';
import { C } from '../palette';
import { Px, shade } from '../px';
import { K, registerScenery } from './shared';

// ───────────────────────────── town life (S11 polish) ─────────────────────────────

/** An iron street lamp: a fluted post, a lantern with warm glass, a little roof. */
export function streetLampSprite(): HTMLCanvasElement {
  const p = new Px(14, 34, K);
  const IRON = '#3a3c44', IRON_L = '#5a5e68';
  p.ellipse(7, 32, 3.6, 1.2, '#2a2a30');
  p.rect(5.5, 29, 3, 3, IRON); p.rect(6.3, 10, 1.4, 20, IRON); p.rect(6.3, 10, 0.5, 20, IRON_L);
  p.rect(4, 4, 6, 7, IRON); p.rect(4.8, 5, 4.4, 5, '#f6d27a'); p.rect(4.8, 5, 1.4, 5, '#fff0b8');
  p.line(7, 4.8, 7, 9.8, IRON, 0.4);
  p.tri(3, 4.4, 11, 4.4, 7, 1, IRON); p.dot(7, 0.6, IRON_L);
  p.light(0.12, 0.16);
  p.softOutline(0.5);
  return p.done();
}

/** A town bench: slatted seat and back on curly iron ends. */
export function townBenchSprite(w = 32): HTMLCanvasElement {
  const p = new Px(w, 14, K);
  for (const x of [3, w - 4.4]) { p.rect(x, 5, 1.4, 8, '#3a3c44'); p.ellipse(x + 0.7, 12.8, 1.2, 0.5, '#3a3c44'); }
  for (const y of [2, 4]) p.rect(2, y, w - 4, 1.4, C.plank[0]);
  for (const y of [7.4, 8.8]) p.rect(2, y, w - 4, 1.2, y < 8 ? C.plank[2] : C.plank[1]);
  p.light(0.14, 0.16);
  p.softOutline(0.5);
  return p.done();
}

/** A two-wheeled cart, its shafts resting on the ground: loaded with goods, or with hay. */
export function cartSprite(load: 'goods' | 'hay'): HTMLCanvasElement {
  const p = new Px(30, 24, K);
  p.line(22, 15, 29, 19.5, C.plank[1], 1.1); p.line(22, 17, 29, 21, C.plank[2], 1); // shafts
  if (load === 'hay') {
    p.ellipse(12, 9, 10.5, 6.5, (_x, _y, nx, ny) => (nx + ny < -0.6 ? '#f2dc8c' : ny > 0.4 ? '#b8963e' : '#dcbc62'));
    for (let i = 0; i < 9; i++) p.line(4 + i * 2, 5 + (i % 3), 5 + i * 2, 12, '#c8a44a', 0.35);
  } else {
    p.rect(4, 6, 7, 7, C.plank[0]); p.rect(4, 6, 7, 1.4, C.plank[2]); p.line(4.5, 7.5, 10.5, 12.5, C.plank[1]);
    p.ellipse(15, 9.6, 3.4, 3.6, '#c8b088'); p.ellipse(15, 6.4, 1.4, 0.8, '#a89068'); // a sack
    p.ellipse(19.4, 10.2, 2.6, 3, (x) => (x < 19 ? C.plank[2] : C.plank[0])); p.rect(17, 9, 5, 0.6, '#7a6e62'); // a keg
    p.ellipse(9, 5.4, 1.6, 1.2, '#d0402e'); p.ellipse(11.4, 5.2, 1.4, 1.1, '#7aa848'); // apples and cabbages on top
  }
  p.rect(2, 12.5, 21, 3.4, C.plank[1]); p.rect(2, 12.5, 21, 1, C.plank[2]); // the bed
  p.ellipse(9, 17.5, 5, 5, '#5a4030'); p.ellipse(9, 17.5, 3.8, 3.8, C.plank[0]); p.ellipse(9, 17.5, 1, 1, '#5a4030');
  for (let a = 0; a < 6; a++) p.line(9, 17.5, 9 + Math.cos(a * 1.05) * 3.6, 17.5 + Math.sin(a * 1.05) * 3.6, '#5a4030', 0.45); // spokes
  p.light(0.12, 0.16);
  p.softOutline(0.5);
  return p.done();
}

/** A hitching rail: two posts and a worn bar. */
export function hitchingRailSprite(w = 32): HTMLCanvasElement {
  const p = new Px(w, 14, K);
  for (const x of [3, w / 2 - 1, w - 4.6]) p.rect(x, 4, 1.6, 9, C.trunkDark);
  p.rect(1, 5, w - 2, 1.4, C.trunk); p.line(w / 4, 6.4, w / 4 + 0.4, 9, '#8a6a3a', 0.4); p.line(w * 0.75, 6.4, w * 0.75 + 0.4, 9, '#8a6a3a', 0.4);
  p.light(0.14, 0.16);
  p.softOutline(0.5);
  return p.done();
}

/** A stone water trough, brimming. */
export function troughSprite(): HTMLCanvasElement {
  const p = new Px(18, 12, K);
  p.rect(1, 4, 16, 7, C.stone[1]); p.rect(1, 4, 16, 1.2, C.stone[0]); p.rect(14.5, 4, 2.5, 7, C.stone[2]);
  p.rect(2.2, 4.4, 13.4, 2, '#5a8aa8'); p.rect(3, 4.6, 5, 0.6, '#a8d0e0');
  p.ellipse(9, 11.4, 8, 0.8, '#4a6a3a');
  p.light(0.14, 0.16);
  p.softOutline(0.5);
  return p.done();
}

/** Sacks of grain or flour, slumped against each other. */
export function sacksSprite(): HTMLCanvasElement {
  const p = new Px(16, 14, K);
  for (const [x, y, r, c] of [[5, 9, 3.6, '#c8b088'], [11, 9.4, 3.4, '#b89c74'], [8, 5.6, 3, '#d8c49c']] as [number, number, number, string][]) {
    p.ellipse(x, y, r, r * 1.05, (_x, _y, nx, ny) => (nx + ny < -0.5 ? shade(c, 0.12) : ny > 0.5 ? shade(c, -0.2) : c));
    p.ellipse(x, y - r * 0.9, 1.2, 0.6, shade(c, -0.25));
  }
  p.softOutline(0.5);
  return p.done();
}

/** A stack of split logs under a scrap of roof. */
export function firewoodSprite(): HTMLCanvasElement {
  const p = new Px(16, 16, K);
  p.rect(1, 3, 14, 1.6, '#6a5a4a');
  for (let r = 0; r < 3; r++) for (let c = 0; c < 4 - (r % 2); c++) {
    const x = 3 + c * 3.4 + (r % 2) * 1.7, y = 13 - r * 3;
    p.ellipse(x, y, 1.7, 1.5, '#8a5a32'); p.ellipse(x, y, 1, 0.9, '#d8b07a'); p.dot(x, y, '#a87a4a');
  }
  p.softOutline(0.5);
  return p.done();
}

/** What a busy street leaves: scraps of paper, a core, crumbs of straw. */
export function litterSprite(seed: number): HTMLCanvasElement {
  const p = new Px(16, 16, K);
  for (let i = 0; i < 6; i++) {
    const x = 2 + hash2(i, seed, 81) * 12, y = 4 + hash2(i, seed, 82) * 10, k = hash2(i, seed, 83);
    if (k < 0.35) { p.rect(x, y, 1.6, 1.2, '#ece4d0'); p.dot(x + 0.4, y + 0.4, '#c8bca0'); }
    else if (k < 0.55) { p.ellipse(x, y, 0.8, 1, '#e8d8a0'); p.dot(x, y - 0.8, '#6a4a2e'); }
    else p.line(x, y, x + 1.6, y - 0.6, '#d8b858', 0.35);
  }
  return p.done();
}

/** Loose straw trodden into the ground by a stable or a cart. */
export function strawSprite(): HTMLCanvasElement {
  const p = new Px(16, 16, K);
  for (let i = 0; i < 26; i++) {
    const x = 2 + hash2(i, 5, 84) * 12, y = 3 + hash2(i, 6, 84) * 11, a = hash2(i, 7, 84) * Math.PI;
    p.line(x, y, x + Math.cos(a) * 2, y + Math.sin(a) * 0.8, hash2(i, 8, 84) > 0.5 ? '#e0c46a' : '#c8a44a', 0.35);
  }
  return p.done();
}

/** Hollyhocks: tall cottage-garden spires of blooms against a wall. */
export function hollyhockSprite(bloom: string): HTMLCanvasElement {
  const p = new Px(16, 30, K);
  for (const [x, top] of [[5, 4], [9, 1.5], [12, 6]] as const) {
    p.line(x, 28, x, top, '#4a7a32', 0.8);
    for (let y = top; y < 24; y += 2.6) p.ellipse(x + ((y * 7) % 2 ? 0.6 : -0.6), y, 1.7, 1.3, (_x, _y, nx, ny) => (nx + ny < -0.4 ? shade(bloom, 0.25) : bloom));
    for (let y = 18; y < 27; y += 3) p.ellipse(x + 1.8, y, 1.8, 1, '#5a8a3a');
  }
  p.softOutline(0.45);
  return p.done();
}

/** A clump of lavender, purple spikes over grey-green leaves. */
export function lavenderSprite(): HTMLCanvasElement {
  const p = new Px(16, 14, K);
  p.ellipse(8, 11, 6, 3, '#7a9a78');
  for (let i = 0; i < 11; i++) {
    const x = 3 + i, h = 4 + hash2(i, 1, 85) * 4;
    p.line(x, 10, x + (i - 5) * 0.15, 10 - h, '#8aa888', 0.3);
    p.ellipse(x + (i - 5) * 0.15, 10 - h, 0.6, 1.4, i % 3 ? '#8a6ac8' : '#a88ae0');
  }
  p.softOutline(0.45);
  return p.done();
}

/** A rose bush, deep green and spotted with blooms. */
export function roseBushSprite(bloom: string): HTMLCanvasElement {
  const p = new Px(16, 16, K);
  p.ellipse(8, 9.5, 6.5, 5.5, (_x, _y, nx, ny, fx, fy) => ((Math.floor(fx) + Math.floor(fy)) % 3 === 0 ? '#3e6a2c' : nx + ny < -0.5 ? '#6a9a44' : '#4e7e36'));
  for (let i = 0; i < 7; i++) {
    const x = 3.5 + hash2(i, 2, 86) * 9, y = 5.5 + hash2(i, 3, 86) * 7;
    p.ellipse(x, y, 1.1, 1, bloom); p.dot(x - 0.3, y - 0.3, shade(bloom, 0.35));
  }
  p.light(0.12, 0.14);
  p.softOutline(0.5);
  return p.done();
}

/** A half-barrel planter spilling flowers. */
export function planterSprite(): HTMLCanvasElement {
  const p = new Px(16, 16, K);
  p.ellipse(8, 7.5, 6, 3.6, '#5a8a3a');
  for (let i = 0; i < 9; i++) {
    const x = 3 + hash2(i, 4, 87) * 10, y = 5 + hash2(i, 5, 87) * 4;
    p.ellipse(x, y, 1, 1, C.flower[Math.floor(hash2(i, 6, 87) * C.flower.length)]);
  }
  p.rect(2.5, 9, 11, 5.5, C.plank[0]); p.rect(2.5, 9, 11, 1, C.plank[2]); p.rect(11, 9, 2.5, 5.5, C.plank[1]);
  for (const y of [10.6, 13]) p.rect(2.5, y, 11, 0.6, '#5a5048');
  p.light(0.14, 0.16);
  p.softOutline(0.5);
  return p.done();
}

/** A wooden field gate, swung open against its post. */
export function fieldGateSprite(): HTMLCanvasElement {
  const p = new Px(16, 18, K);
  p.rect(1, 2, 2.4, 15, C.trunkDark); p.rect(1, 2, 2.4, 1.2, C.trunk);
  for (const y of [5, 8, 11, 14]) p.line(3.4, y, 9, y - 3, C.plank[0], 1);
  p.line(3.4, 14, 9, 2, C.plank[1], 0.9); p.line(9, 2, 9, 11, C.plank[1], 1);
  p.light(0.14, 0.16);
  p.softOutline(0.5);
  return p.done();
}

/** A white garden gate, ajar. */
export function gardenGateSprite(): HTMLCanvasElement {
  const p = new Px(16, 14, K);
  p.rect(1, 2, 2, 11, '#e8e2d4');
  for (let i = 0; i < 4; i++) { const x = 4 + i * 2.2; p.rect(x, 4 + i * 0.6, 1.4, 8, '#f4f0e6'); p.tri(x, 4 + i * 0.6, x + 1.4, 4 + i * 0.6, x + 0.7, 3 + i * 0.6, '#f4f0e6'); }
  p.line(3, 6, 12, 8, '#d8d0c0', 0.8); p.line(3, 10.4, 12, 12.2, '#d8d0c0', 0.8);
  p.softOutline(0.5);
  return p.done();
}

/** A walkers' cairn: a rough cone of piled stones. */
export function cairnSprite(): HTMLCanvasElement {
  const p = new Px(16, 22, K);
  const stones: [number, number, number][] = [[4, 18, 3.4], [8, 19, 3.6], [12, 18, 3.2], [6, 14.5, 3], [10.5, 14.8, 2.9], [8, 11, 2.7], [7.5, 7.5, 2.2], [8.5, 4.6, 1.7]];
  stones.forEach(([x, y, r], i) => {
    p.ellipse(x, y, r, r * 0.75, (_x, _y, nx, ny) => (nx + ny < -0.5 ? C.stone[2] : i % 3 ? C.stone[0] : C.stone[1]));
  });
  p.ellipse(8, 21, 6.5, 1, '#6a8a4a');
  p.light(0.14, 0.16);
  p.softOutline(0.5);
  return p.done();
}

registerScenery({
  cairn: cairnSprite,
  street_lamp: streetLampSprite,
  town_bench_long: () => townBenchSprite(32),
  cart_goods_long: () => cartSprite('goods'),
  cart_hay_long: () => cartSprite('hay'),
  hitching_rail_long: () => hitchingRailSprite(32),
  trough: troughSprite,
  sacks: sacksSprite,
  firewood: firewoodSprite,
  litter: () => litterSprite(1),
  'litter#1': () => litterSprite(2),
  'litter#2': () => litterSprite(3),
  straw: strawSprite,
  hollyhock: () => hollyhockSprite('#e86a9a'),
  'hollyhock#1': () => hollyhockSprite('#f4e8f0'),
  'hollyhock#2': () => hollyhockSprite('#c8344a'),
  lavender: lavenderSprite,
  rose_bush: () => roseBushSprite('#d8304a'),
  'rose_bush#1': () => roseBushSprite('#f4a0b8'),
  'rose_bush#2': () => roseBushSprite('#f8f0e0'),
  planter: planterSprite,
  field_gate: fieldGateSprite,
  garden_gate: gardenGateSprite,
}, { litter: 3, hollyhock: 3, rose_bush: 3 });
