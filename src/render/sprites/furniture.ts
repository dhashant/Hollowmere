import { C } from '../palette';
import { Px, shade } from '../px';
import { K, registerScenery } from './shared';

// ───────────────────────────── furniture (house interiors) ─────────────────────────────

/** A woven rug, `w` × `h` tiles, drawn flat on the floor (top-left on its tile). */
export function rugSprite(w: number, h: number, base: string, trim: string, motif: string): HTMLCanvasElement {
  const W = w * 16, H = h * 16;
  const p = new Px(W, H, K);
  p.rect(1, 1, W - 2, H - 2, base);
  p.rect(2, 2, W - 4, 1, trim); p.rect(2, H - 3, W - 4, 1, trim);
  p.rect(2, 2, 1, H - 4, trim); p.rect(W - 3, 2, 1, H - 4, trim);
  // a row of diamonds down the middle
  for (let x = 6; x < W - 5; x += 6) {
    const cy = H / 2;
    p.tri(x, cy - 2.5, x - 2.5, cy, x + 2.5, cy, motif);
    p.tri(x, cy + 2.5, x - 2.5, cy, x + 2.5, cy, motif);
  }
  // fringe on the short ends
  for (let y = 2; y < H - 2; y += 2) { p.dot(1, y * 2, trim); p.dot(W * 2 - 2, y * 2, trim); }
  p.softOutline(0.25);
  return p.done();
}

/** A bed against the north wall: headboard, pillow, patchwork quilt. */
export function bedSprite(quilt: string): HTMLCanvasElement {
  const p = new Px(16, 26, K);
  p.rect(2, 1, 12, 4, C.plank[1]); // headboard
  p.rect(3, 2, 10, 1, C.plank[2]);
  p.rect(2, 5, 12, 20, C.plank[0]); // frame
  p.rect(3, 5, 10, 19, '#f3ead8'); // sheet
  p.ellipse(8, 8, 4, 2, '#fffaf0'); // pillow
  p.rect(3, 11, 10, 13, quilt);
  p.rect(3, 11, 10, 2, shade(quilt, 0.25)); // folded edge
  for (let y = 14; y < 24; y += 4) for (let x = 3; x < 13; x += 4) if ((x + y) % 8 === 2) p.rect(x, y, 4, 4, shade(quilt, -0.15));
  p.light(0.14, 0.16);
  p.softOutline(0.5);
  return p.done();
}

/** A tall bookshelf with three shelves of coloured spines. */
export function bookshelfSprite(): HTMLCanvasElement {
  const p = new Px(16, 24, K);
  p.rect(1, 1, 14, 23, C.plank[1]);
  p.rect(2, 2, 12, 21, '#4a3020');
  const spines = ['#b8483a', '#3f6fa8', '#5f9a4a', '#d0a040', '#8a5aa0', '#c87a40'];
  for (let shelf = 0; shelf < 3; shelf++) {
    const y0 = 3 + shelf * 7;
    let x = 2;
    let i = shelf * 2;
    while (x < 13) {
      const w = 1 + ((i * 7) % 2), tall = 5 - ((i * 5) % 2);
      p.rect(x, y0 + (5 - tall), w, tall, spines[i % spines.length]);
      x += w + (i % 4 === 3 ? 1 : 0);
      i++;
    }
    p.rect(2, y0 + 5, 12, 1, C.plank[2]); // shelf board
  }
  p.light(0.12, 0.18);
  p.softOutline(0.55);
  return p.done();
}

/** A table with a cloth, mugs and a candle, `w` logical pixels wide (32 is two tiles, as placed). */
export function tableSprite(w = 32): HTMLCanvasElement {
  const p = new Px(w, 16, K);
  p.rect(3, 9, 2, 6, C.plank[1]); p.rect(w - 5, 9, 2, 6, C.plank[1]); // legs
  p.rect(1, 5, w - 2, 5, C.plank[0]);
  p.rect(1, 5, w - 2, 1, C.plank[2]);
  p.rect(4, 5, w - 8, 6, '#e8dcc0'); // cloth
  p.rect(4, 10, w - 8, 1, '#c8b890');
  const mx = Math.round(w / 2) - 7;
  p.rect(mx, 3, 3, 3, '#b07848'); p.dot(mx * 2 + 7, 8, '#b07848'); // mug and handle
  p.rect(mx + 11, 3, 3, 3, '#c8c0b0'); p.ellipse(mx + 12.5, 3, 1.5, 0.6, '#e8e0cc'); // a plate of bread
  p.rect(mx + 5, 2, 1.5, 4, '#f6eed8'); p.dot((mx + 5) * 2 + 1, 3, '#ffd060'); // candle and flame
  p.light(0.14, 0.16);
  p.softOutline(0.5);
  return p.done();
}

export function chairSprite(): HTMLCanvasElement {
  const p = new Px(16, 16, K);
  p.rect(4, 2, 8, 6, C.plank[1]); // back
  p.rect(5, 3, 6, 1, C.plank[2]);
  p.rect(4, 8, 8, 3, C.plank[0]); // seat
  p.rect(4, 11, 1.5, 4, C.plank[1]); p.rect(10.5, 11, 1.5, 4, C.plank[1]);
  p.light(0.14, 0.16);
  p.softOutline(0.5);
  return p.done();
}

/** A painted cupboard with plates on top. */
export function cupboardSprite(): HTMLCanvasElement {
  const p = new Px(16, 22, K);
  p.rect(1, 5, 14, 16, '#6f8f7a');
  p.rect(1, 5, 14, 2, '#86a890');
  p.rect(2, 8, 5.5, 12, '#5f7d69'); p.rect(8.5, 8, 5.5, 12, '#5f7d69'); // doors
  p.dot(14, 28, '#e0c070'); p.dot(18, 28, '#e0c070'); // knobs
  p.ellipse(5, 4, 2.5, 1.2, '#f2efe6'); p.ellipse(10.5, 3.5, 3, 1.4, '#e6eef6'); // plates
  p.ellipse(10.5, 3.5, 1.5, 0.7, '#9ab8d8');
  p.light(0.14, 0.18);
  p.softOutline(0.55);
  return p.done();
}

export function pottedPlantSprite(): HTMLCanvasElement {
  const p = new Px(16, 18, K);
  p.tri(4, 11, 12, 11, 8, 18, '#c0703e');
  p.rect(5, 11, 6, 6, '#c0703e');
  p.rect(4, 10, 8, 2, '#d88a52'); // rim
  for (const [x, y, r] of [[8, 5, 3.5], [5, 7, 2.8], [11, 7, 2.8], [8, 2.5, 2.2]] as const) {
    p.ellipse(x, y, r, r * 0.8, (_x, yy) => (yy < y ? '#7fbf5a' : '#4f9a48'));
  }
  p.light(0.14, 0.16);
  p.softOutline(0.5);
  return p.done();
}

/** A heap of fishing net with cork floats. */
export function netPileSprite(): HTMLCanvasElement {
  const p = new Px(16, 14, K);
  p.ellipse(8, 9, 7, 4, '#a89470');
  for (let x = 2; x < 15; x += 2) p.line(x, 6, x + 2, 13, '#7a6a4e');
  for (let x = 3; x < 15; x += 3) p.line(x + 2, 6, x - 1, 13, '#7a6a4e');
  p.ellipse(5, 7, 1.4, 1.1, '#e0a050'); p.ellipse(11, 8, 1.4, 1.1, '#e0a050'); p.ellipse(8, 11, 1.4, 1.1, '#e0a050');
  p.light(0.14, 0.16);
  p.softOutline(0.5);
  return p.done();
}

/** A wicker lobster pot: a domed cage of withies on a flat base, with an entrance funnel. */
export function drawPot(p: Px, cx: number, cy: number, s: number) {
  const wick = '#c8a060', dark = '#8a6a3a', light = '#ecd096';
  p.ellipse(cx, cy, 5 * s, 4 * s, (_x, _y, nx, ny) => (Math.abs(Math.sin(nx * 6)) < 0.2 ? dark : ny < -0.5 ? light : ny > 0.6 ? dark : wick));
  p.rect(cx - 5 * s, cy + 2.5 * s, 10 * s, 1.5 * s, dark);
  p.ellipse(cx - 1.5 * s, cy, 1.6 * s, 1.4 * s, '#3a2a1a'); // entrance funnel
}

/** A lobster pot snagged in rope and weed on the end of a breakwater. */
export function snaggedPotSprite(): HTMLCanvasElement {
  const p = new Px(16, 16, K);
  drawPot(p, 8, 10, 0.95);
  for (let t = 0; t <= 1; t += 0.03) p.dot(1 + t * 14, 6 + Math.sin(t * 9) * 1.6 + t * 4, '#d8c8a0'); // rope
  for (const [x, y] of [[3, 13], [12, 12], [6, 7], [11, 6]] as const) { p.line(x, y, x - 1, y - 2.5, '#4a7a4a', 0.7); p.line(x, y, x + 1, y - 2, '#5a9a5a', 0.6); } // weed
  p.light(0.14, 0.16);
  p.softOutline(0.55);
  return p.done();
}

/** A wooden signpost with two arrow boards. */
export function signpostSprite(): HTMLCanvasElement {
  const p = new Px(16, 20, K);
  p.rect(7, 4, 2, 15, C.trunk); p.rect(8.2, 4, 0.8, 15, C.trunkDark);
  p.rect(8.5, 4.5, 6, 3, C.plank[0]); p.tri(14.5, 4.5, 16, 6, 14.5, 7.5, C.plank[0]);
  p.rect(1.5, 9, 6, 3, C.plank[2]); p.tri(1.5, 9, 0, 10.5, 1.5, 12, C.plank[2]);
  p.line(10, 6, 13.5, 6, C.plank[1], 0.5); p.line(2.5, 10.5, 6, 10.5, C.plank[1], 0.5);
  p.ellipse(8, 19, 3, 1, '#6a8a4a');
  p.light(0.14, 0.16);
  p.softOutline(0.55);
  return p.done();
}

/** The dark lighthouse lamp: a brass housing around cold, smoky glass. */
export function coldLampSprite(): HTMLCanvasElement {
  const p = new Px(16, 18, K);
  p.rect(3, 14, 10, 3, '#7a6a52');
  p.rect(4, 5, 8, 9, '#5a6670');
  p.ellipse(8, 9.5, 3, 3.5, (_x, _y, nx, ny) => (nx + ny < -0.6 ? '#a8b4bc' : '#6e7a84'));
  for (const x of [4, 11.4]) p.rect(x, 5, 0.8, 9, '#c8a040');
  p.tri(3, 5, 13, 5, 8, 1, '#c8a040');
  p.light(0.14, 0.16);
  p.softOutline(0.55);
  return p.done();
}

/** A market stall: a wooden counter of goods under a striped awning on two poles. */
export function stallSprite(awning: string, goods: string[]): HTMLCanvasElement {
  const p = new Px(32, 30, K);
  for (const x of [2, 29]) p.rect(x, 6, 1.5, 22, C.trunkDark);
  for (let x = 0; x < 32; x += 4) p.rect(x, 2, 4, 6, (x / 4) % 2 ? '#f6eedc' : awning); // awning
  for (let x = 0; x < 32; x += 4) p.tri(x, 8, x + 4, 8, x + 2, 10.5, (x / 4) % 2 ? '#f6eedc' : awning); // scalloped edge
  p.rect(1, 18, 30, 10, C.plank[0]); p.rect(1, 18, 30, 2, C.plank[2]); p.rect(1, 26, 30, 2, C.plank[1]);
  goods.forEach((g, i) => { const x = 5 + i * 6; p.ellipse(x, 16.5, 2.6, 2, g); p.dot(x - 1, 15.6, shade(g, 0.5)); });
  p.light(0.14, 0.16);
  p.softOutline(0.55);
  return p.done();
}

/** The Lantern Order's altar: a pale stone table with a lantern burning on it. */
export function altarSprite(): HTMLCanvasElement {
  const p = new Px(24, 20, K);
  p.rect(2, 10, 20, 9, '#d8d0c0'); p.rect(2, 10, 20, 2, '#f0ead8'); p.rect(19, 10, 3, 9, '#b8b0a0');
  p.rect(1, 9, 22, 1.5, '#c8a040'); // gold trim
  p.rect(10, 3, 4, 6, '#c8a040'); p.rect(10.8, 4, 2.4, 4, '#ffe8a0'); p.dot(12, 5.5, '#fff8e0');
  p.tri(9.5, 3, 14.5, 3, 12, 0.5, '#a8802a');
  p.light(0.14, 0.16);
  p.softOutline(0.5);
  return p.done();
}

/** A windmill: a round stone tower with a cap and four canvas sails, turned `turn` eighths of a quarter round. */
export function windmillSprite(turn = 0): HTMLCanvasElement {
  const p = new Px(48, 72, K);
  p.tri(14, 70, 34, 70, 24, 22, '#e8dcc4'); p.rect(14, 46, 20, 24, '#e8dcc4');
  p.ellipse(24, 46, 10, 24, (_x, _y, nx) => (nx < -0.5 ? '#f4ead8' : nx > 0.5 ? '#c8b89e' : '#e2d4ba'));
  p.rect(21, 60, 6, 10, '#6a4a2e'); p.ellipse(24, 60, 3, 2, '#6a4a2e'); // door
  p.rect(22, 40, 4, 4, '#4a5a6a'); // window
  p.ellipse(24, 22, 9, 5, '#8a5a3a'); p.ellipse(24, 21, 8, 3.5, '#a86a42'); // cap
  const sail = (ang: number) => {
    const cx = 24, cy = 24, c = Math.cos(ang), s2 = Math.sin(ang);
    for (let t = 2; t < 22; t += 0.5) {
      const x = cx + c * t, y = cy + s2 * t;
      p.line(x - s2 * 0, y, x - s2 * 4, y + c * 4, t % 4 < 0.5 ? '#8a6444' : '#f4eee0', 0.6);
    }
    p.line(cx, cy, cx + c * 22, cy + s2 * 22, '#6a4a2e', 0.8);
  };
  const a0 = 0.4 + (turn * Math.PI) / 16;
  for (const a of [a0, a0 + Math.PI / 2, a0 + Math.PI, a0 + Math.PI * 1.5]) sail(a);
  p.ellipse(24, 24, 1.6, 1.6, '#4a3424');
  p.light(0.12, 0.16);
  p.softOutline(0.5);
  return p.done();
}

/** A clump of ripe wheat, or its stubble once picked. */
/** Wheat: golden, cut to stubble, or rotted grey and drooping (The Lantern's Call). */
export function wheatSprite(cut: boolean, blight = false): HTMLCanvasElement {
  const p = new Px(16, 18, K);
  for (let i = 0; i < 7; i++) {
    const x = 2.5 + i * 1.9, top = cut ? 13 : blight ? 6 + (i % 3) * 1.5 : 3 + (i % 3);
    const lean = blight ? (i % 2 ? 1.6 : -1.4) : i % 2 ? 0.6 : -0.6;
    p.line(x, 17, x + lean, top, cut ? '#c8a860' : blight ? '#8e8c7e' : '#d8b450', 0.6);
    if (blight) p.ellipse(x + lean * 1.3, top + 1, 1.3, 1, (_x, _y, nx) => (nx < 0 ? '#b2b0a2' : '#7e7c72')); // heads hanging
    else if (!cut) p.ellipse(x + lean, top, 0.9, 2, (_x, _y, nx) => (nx < 0 ? '#f6d878' : '#d8a840'));
  }
  if (blight) for (const [x, y] of [[4, 16.5], [9, 16.8], [12.5, 16.4]] as const) p.ellipse(x, y, 1.6, 0.8, '#5e6a4c'); // mould at the roots
  p.softOutline(0.45);
  return p.done();
}

/** An old, mossy tombstone. */
export function tombstoneSprite(): HTMLCanvasElement {
  const p = new Px(16, 18, K);
  p.rect(4, 6, 8, 10, '#a8a8a0'); p.ellipse(8, 6, 4, 3, '#a8a8a0'); p.rect(10, 6, 2, 10, '#8a8a84');
  p.line(6, 8, 10, 8, '#7a7a74', 0.5); p.line(6, 10, 9, 10, '#7a7a74', 0.5);
  p.ellipse(5, 15.5, 2, 1, '#7aa04e'); p.dot(4.5, 9, '#7aa04e');
  p.ellipse(8, 16.8, 5, 1, '#6a8a4a');
  p.light(0.14, 0.16);
  p.softOutline(0.5);
  return p.done();
}

/** A rusty sewer grate set in the ground. */
export function sewerGrateSprite(): HTMLCanvasElement {
  const p = new Px(16, 16, K);
  p.rect(2, 2, 12, 12, '#5a5a58'); p.rect(3, 3, 10, 10, '#1e1a18');
  for (let x = 4; x < 13; x += 2) p.rect(x, 3, 0.8, 10, '#8a6a4a');
  p.softOutline(0.4);
  return p.done();
}

/** A barred wooden gate between two posts. */
export function gateSprite(): HTMLCanvasElement {
  const p = new Px(16, 20, K);
  for (const x of [1, 13]) { p.rect(x, 3, 2.5, 16, C.trunkDark); p.rect(x, 3, 2.5, 1.5, C.trunk); }
  for (const y of [7, 11, 15]) p.rect(3, y, 10, 1.6, C.plank[0]);
  p.line(3.5, 16, 12.5, 7.5, C.plank[1], 1.2);
  p.light(0.14, 0.16);
  p.softOutline(0.55);
  return p.done();
}

/** A stone well with a little roof and a bucket. */
export function wellSprite(): HTMLCanvasElement {
  const p = new Px(20, 24, K);
  for (const x of [3, 15.5]) p.rect(x, 6, 1.5, 10, C.trunkDark);
  p.tri(1, 7, 19, 7, 10, 1, '#a8483c'); p.tri(3, 7, 17, 7, 10, 2.5, '#c8604a');
  p.ellipse(10, 18, 8, 4.5, (_x, _y, nx, ny) => (nx + ny < -0.4 ? C.stone[2] : ny > 0.4 ? C.stone[3] : C.stone[0]));
  p.ellipse(10, 16.5, 6, 2.5, '#2a3a4a');
  p.line(10, 7, 10, 12, '#8a7a5a', 0.5); p.rect(8.8, 12, 2.4, 2, '#8a6444');
  p.light(0.14, 0.16);
  p.softOutline(0.5);
  return p.done();
}

registerScenery({
  baker_stall: () => stallSprite('#c8743e', ['#d8a058', '#e8c070', '#c88a48', '#f0d090']),
  silk_stall: () => stallSprite('#8a4aa0', ['#c84a8a', '#4a7ac8', '#e8c848', '#4aa88a']),
  spice_stall: () => stallSprite('#c8402e', ['#d8502e', '#e8a030', '#8a5a2e', '#c8c040']),
  gem_stall: () => stallSprite('#2e5a8a', ['#4a6ae8', '#3ac870', '#e84a6a', '#a8a8c8']),
  altar: altarSprite,
  windmill: () => windmillSprite(),
  ...Object.fromEntries([1, 2, 3, 4, 5, 6, 7].map((i) => [`windmill@${i}`, () => windmillSprite(i)])),
  wheat: () => wheatSprite(false),
  wheat_cut: () => wheatSprite(true),
  wheat_blight: () => wheatSprite(false, true),
  tombstone: tombstoneSprite,
  sewer_grate: sewerGrateSprite,
  gate: gateSprite,
  well: wellSprite,
  snagged_pot: snaggedPotSprite,
  signpost: signpostSprite,
  lamp_cold: coldLampSprite,
  rug_red: () => rugSprite(3, 2, '#a8483c', '#e0b060', '#f0d8a0'),
  rug_blue: () => rugSprite(2, 1, '#46689a', '#d8c48a', '#e8e0c0'),
  rug_green: () => rugSprite(2, 1, '#5a7e4a', '#d8b878', '#e8dca8'),
  bed: () => bedSprite('#c86a5a'),
  bed_blue: () => bedSprite('#5a7ab0'),
  bookshelf: bookshelfSprite,
  table_long: () => tableSprite(32),
  chair: chairSprite,
  cupboard: cupboardSprite,
  potted_plant: pottedPlantSprite,
  net_pile: netPileSprite,
});
