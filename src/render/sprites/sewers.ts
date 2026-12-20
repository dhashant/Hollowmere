import { C } from '../palette';
import { Px } from '../px';
import { K, registerScenery } from './shared';

// ───────────────────────────── the Brindlewick Sewers ─────────────────────────────

/** Iron rungs up the sewer wall, with a little daylight through the grate above. */
export function sewerLadderSprite(): HTMLCanvasElement {
  const p = new Px(16, 24, K);
  p.rect(3, 0, 10, 2.6, '#c8c4a8');
  for (let x = 3.6; x < 13; x += 1.8) p.rect(x, 0, 0.8, 2.6, '#3a3430'); // the grate's shadow bars
  for (const x of [4, 11]) { p.rect(x, 2, 1.2, 21, '#6a5e56'); p.rect(x, 2, 0.4, 21, '#9a8a7a'); }
  for (let y = 5; y < 23; y += 3.4) { p.rect(5.2, y, 5.8, 1, '#8a6a4a'); p.rect(5.2, y + 0.7, 5.8, 0.3, '#5a4434'); }
  p.dot(5.4, 9.2, '#b0703e'); p.dot(10.4, 15.6, '#b0703e'); // rust
  p.light(0.12, 0.16);
  p.softOutline(0.5);
  return p.done();
}

/** Slow brown sewer water filling a tile; a few ripples, kept off the edges so tiles join up. */
export function sewerWaterSprite(): HTMLCanvasElement {
  const p = new Px(16, 16, K);
  p.rect(0, 0, 16, 16, '#3c4030');
  for (const [x, y, w] of [[2.5, 5, 2.5], [10, 10.5, 3]] as const) {
    p.line(x, y, x + w, y, '#4e5440', 0.5);
    p.line(x + 0.6, y + 0.6, x + w - 0.4, y + 0.6, '#33372a', 0.4);
  }
  p.dot(12.5, 3.5, '#5e6046'); p.dot(6, 12, '#565a42'); // scum
  return p.done();
}

/** A big iron valve wheel on a pipe stand, with a chain running off to the sluices. */
export function valveSprite(): HTMLCanvasElement {
  const p = new Px(16, 18, K);
  p.rect(6.8, 9, 2.4, 7, '#5a5e64'); p.rect(4.5, 15, 7, 2, '#4a4e54'); // stand
  p.ellipse(8, 7.5, 5.4, 5.4, (_x, _y, nx, ny) => {
    const r = Math.hypot(nx, ny);
    if (r > 0.78) return nx + ny < 0 ? '#c86a3a' : '#8a3e26';
    if (r < 0.26) return '#6a6e74';
    const a = Math.atan2(ny, nx);
    return Math.abs(Math.sin(a * 2)) < 0.2 ? '#a8502e' : null; // spokes
  });
  p.dot(8, 7.5, '#c8ccd0');
  for (let i = 0; i < 4; i++) p.ellipse(12 + i * 1.2, 14 + (i % 2) * 0.6, 0.7, 0.5, '#7a7a80'); // chain
  p.light(0.16, 0.16);
  p.softOutline(0.55);
  return p.done();
}

/** The mouth of an old overflow pipe in the wall: a dark round opening with a rusty rim and a trickle. */
export function sewerPipeSprite(): HTMLCanvasElement {
  const p = new Px(16, 16, K);
  p.rect(0, 2, 16, 12, '#6a5e54'); p.rect(0, 2, 16, 1.2, '#8a7c70'); // the wall face
  for (const y of [6, 10]) p.rect(0, y, 16, 0.5, '#54483e');
  p.ellipse(8, 8.5, 5.2, 4.6, (_x, _y, nx, ny) => (Math.hypot(nx, ny) > 0.78 ? (nx + ny < 0 ? '#b0703e' : '#7a4a2a') : '#1a1410'));
  p.ellipse(8, 9.6, 3, 1.6, '#2a241c');
  p.rect(7.4, 12.6, 1.2, 3, '#4e5440'); p.ellipse(8, 15, 2.4, 0.8, '#3c4030'); // the trickle
  p.light(0.12, 0.16);
  p.softOutline(0.5);
  return p.done();
}

/** An iron sluice gate across the tunnel: riveted plates between two stone posts. */
export function sluiceSprite(): HTMLCanvasElement {
  const p = new Px(16, 22, K);
  // Full tile width, so a row of them reads as one gate.
  p.rect(0, 6, 16, 15, '#5e5a54');
  for (const y of [9, 13, 17]) p.rect(0, y, 16, 0.8, '#3e3a36');
  for (let x = 2; x < 16; x += 4) for (const y of [7, 11, 15, 19]) p.dot(x, y, '#9a948a');
  p.rect(0, 6, 16, 1, '#7e7870');
  p.rect(0, 19.5, 16, 1.5, '#6a4a2e'); // rust line where the water sits
  p.light(0.12, 0.18);
  return p.done();
}

/** A raised sluice gate: just the iron edge in its stone slot, and a puddle. */
export function sluiceOpenSprite(): HTMLCanvasElement {
  const p = new Px(16, 16, K);
  p.rect(0, 0, 16, 1.6, '#5e5a54'); p.rect(0, 1.2, 16, 0.6, '#3e3a36');
  p.ellipse(8, 9, 5, 2.4, '#454a36'); p.line(6, 9, 9, 9, '#5a6046', 0.4);
  p.softOutline(0.3);
  return p.done();
}

/** Grisk's throne: a heap of spoons, buckles, a teapot and string, crowned with a cushion. */
export function junkThroneSprite(): HTMLCanvasElement {
  const p = new Px(24, 24, K);
  p.ellipse(12, 19, 10, 4.5, (_x, _y, nx, ny) => (nx + ny < -0.3 ? '#8a7a5a' : ny > 0.4 ? '#4a3e30' : '#6a5a44'));
  p.rect(5, 6, 14, 12, '#7a5a3a'); p.rect(5, 6, 14, 2, '#9a7448'); // the back: an old crate
  p.tri(5, 6, 8, 1, 11, 6, '#d8b048'); p.tri(10, 6, 12, 0.5, 14, 6, '#d8b048'); p.tri(13, 6, 16, 1, 19, 6, '#d8b048'); // bent cutlery crown
  p.ellipse(12, 14, 5, 2.2, '#a8483c'); p.ellipse(12, 13.5, 4, 1.4, '#c86a5a'); // cushion
  p.ellipse(5, 17, 2, 1.6, '#4a7ac8'); p.rect(2.8, 16, 1.2, 0.8, '#4a7ac8'); // teapot
  p.line(15, 18, 21, 16, '#c8ccd0', 0.6); p.ellipse(21, 16, 1, 0.7, '#c8ccd0'); // spoon
  p.line(7, 20, 18, 21, '#c8a870', 0.4); // string
  p.dot(9, 18.5, '#e8c848'); p.dot(17, 19, '#e8c848'); // buttons and buckles
  p.light(0.16, 0.16);
  p.softOutline(0.55);
  return p.done();
}

/** A heap of old bones. */
export function bonePileSprite(): HTMLCanvasElement {
  const p = new Px(16, 14, K);
  p.ellipse(8, 10.5, 6.5, 2.6, '#5a5044');
  for (const [x0, y0, x1, y1] of [[3, 10, 10, 8], [6, 7, 13, 10], [4, 8.5, 9, 11.5], [9, 6.5, 12, 11]] as const) {
    p.line(x0, y0, x1, y1, '#e0d8c0', 1);
    p.ellipse(x0, y0, 0.9, 0.8, '#ece4cc'); p.ellipse(x1, y1, 0.9, 0.8, '#c8c0a8');
  }
  p.ellipse(11.5, 8, 1.6, 1.3, '#e8e0c8'); p.dot(11, 8, '#4a4038'); p.dot(12, 8, '#4a4038'); // a little skull
  p.softOutline(0.5);
  return p.done();
}

/** Corra's candle bench: a worktable with a wax pot on a little burner, moulds and hanging wicks. */
export function candleBenchSprite(): HTMLCanvasElement {
  const p = new Px(16, 18, K);
  p.rect(1, 8, 14, 3, C.plank[0]); p.rect(1, 8, 14, 1, C.plank[2]); // top
  for (const x of [2, 13]) p.rect(x, 11, 1.4, 6, C.plank[1]);
  p.ellipse(5, 6.6, 2.6, 1.8, (_x, _y, nx) => (nx < -0.3 ? '#8a8a92' : '#5a5a62')); p.ellipse(5, 5.6, 2, 0.7, '#f0e0b0'); // wax pot
  p.dot(4.4, 8.6, '#ff9a30'); p.dot(5.4, 8.6, '#ffd060');
  for (const [x, c] of [[9.5, '#d8483a'], [11.2, '#f4f0e4'], [12.9, '#5ac870']] as const) { p.rect(x - 0.5, 4, 1, 4, c); p.dot(x, 3.4, '#4a3a2a'); } // candles
  for (const x of [3, 7, 11]) p.line(x, 0, x, 2.6, '#e8dcc0', 0.4); // wicks on a line
  p.line(1, 0.4, 15, 0.4, '#8a6a4a', 0.4);
  p.light(0.14, 0.16);
  p.softOutline(0.55);
  return p.done();
}

/** A harbour signal post: a short wooden post with a glass lantern box, dark or lit in a colour. */
export function signalPostSprite(glow: string | null): HTMLCanvasElement {
  const p = new Px(16, 22, K);
  p.rect(7, 8, 2, 13, C.trunk); p.rect(8.2, 8, 0.8, 13, C.trunkDark); p.ellipse(8, 21, 3, 0.9, '#6a5a3a');
  p.rect(4.5, 2.5, 7, 6, '#4a4038'); p.tri(4, 2.5, 12, 2.5, 8, 0, '#5a4a3a');
  if (glow) {
    p.ellipse(8, 5.5, 2.6, 2.6, (_x, _y, nx, ny) => (nx * nx + ny * ny < 0.25 ? '#fff8e0' : glow));
    p.light(0.1, 0.1);
    p.softOutline(0.45);
    const c = p.done();
    return c;
  }
  p.rect(5.5, 3.5, 5, 4, '#6e7a84'); p.line(5.5, 3.5, 10.5, 7.5, '#8a96a0', 0.4);
  p.light(0.14, 0.16);
  p.softOutline(0.55);
  return p.done();
}

/** An old lamp-road lamp: a tall iron post with a cage lantern, cold and rusty, or relit. */
export function oldLampSprite(lit: boolean): HTMLCanvasElement {
  const p = new Px(16, 28, K);
  p.rect(7.3, 7, 1.4, 20, '#4a4a52'); p.rect(6, 26, 4, 1.5, '#3a3a42');
  p.line(8, 7, 11.5, 4.5, '#4a4a52', 0.6);
  p.rect(9.5, 4.5, 4, 5, lit ? '#ffcf60' : '#5e6670'); p.rect(9.3, 4.2, 4.4, 0.8, '#3a3a42'); p.rect(9.3, 9.2, 4.4, 0.8, '#3a3a42');
  if (lit) { p.ellipse(11.5, 7, 1.2, 1.6, '#fff8d8'); }
  else { p.dot(10.5, 6, '#8a5a3a'); p.dot(12, 8, '#8a5a3a'); } // rust
  p.light(0.12, 0.16);
  p.softOutline(0.5);
  return p.done();
}

/** Harvest Give: a sheaf that leans hard to the west, towards the town; or the same tied with red. */
export function bowedWheatSprite(tied: boolean): HTMLCanvasElement {
  const p = new Px(16, 18, K);
  for (let i = 0; i < 7; i++) {
    const x = 4 + i * 1.6, top = 4 + (i % 3);
    const lean = -3.2 - (i % 2) * 0.6;
    p.line(x, 17, x + lean, top, '#e0bc58', 0.6);
    p.ellipse(x + lean, top, 0.9, 2, (_x, _y, nx) => (nx < 0 ? '#ffe088' : '#e0b048'));
  }
  if (tied) { p.rect(5.4, 11, 6, 1.3, '#d8302a'); p.tri(11, 11, 13.5, 13.5, 12.2, 10.2, '#e84a3a'); }
  p.softOutline(0.45);
  return p.done();
}

/** A slate scorched black in the middle, carved with three strokes. */
export function scorchedSlateSprite(): HTMLCanvasElement {
  const p = new Px(16, 12, K);
  p.ellipse(8, 7.5, 6.5, 3.6, (_x, _y, nx, ny) => (nx + ny < -0.5 ? '#9aa0a8' : '#6e747c'));
  p.ellipse(8, 7.4, 2.2, 1.8, '#2a2624');
  for (let x = 2.8; x <= 5.4; x += 0.2) p.dot(x, 7.4 + Math.sin(x * 2.4) * 0.8, '#7ae0c8'); // a wave
  for (let t = 0; t <= 1; t += 0.05) p.dot(11 + Math.cos(t * 5) * t * 1.6, 7.4 + Math.sin(t * 5) * t * 1.6, '#7ae0c8'); // a curl
  p.softOutline(0.5);
  return p.done();
}

/** Pell's contract board: a cork board on two legs, pinned with notes and a drawing of a rat. */
export function contractBoardSprite(): HTMLCanvasElement {
  const p = new Px(16, 20, K);
  for (const x of [3, 12]) p.rect(x, 8, 1.4, 11, C.trunkDark);
  p.rect(1.5, 2, 13, 10, C.plank[1]); p.rect(2.5, 3, 11, 8, '#c8a070');
  for (const [x, y, w, hh] of [[3.5, 4, 4, 3], [8.5, 3.6, 4, 4], [5, 7.6, 4.5, 2.6]] as const) { p.rect(x, y, w, hh, '#f4ecd8'); p.dot(x + w / 2, y + 0.3, '#c8402e'); }
  p.ellipse(10.5, 5.6, 1.2, 0.8, '#8a7a6e'); p.line(9.3, 5.8, 8.8, 6.6, '#8a7a6e', 0.3); // the rat drawing
  p.light(0.14, 0.16);
  p.softOutline(0.55);
  return p.done();
}

registerScenery({
  candle_bench: candleBenchSprite,
  signal_post: () => signalPostSprite(null),
  signal_red: () => signalPostSprite('#ff6a4a'),
  signal_white: () => signalPostSprite('#fff2c8'),
  signal_green: () => signalPostSprite('#6ae87a'),
  old_lamp: () => oldLampSprite(false),
  old_lamp_lit: () => oldLampSprite(true),
  wheat_bowed: () => bowedWheatSprite(false),
  sheaf_given: () => bowedWheatSprite(true),
  scorched_slate: scorchedSlateSprite,
  contract_board: contractBoardSprite,
  sewer_ladder: sewerLadderSprite,
  sewer_water: sewerWaterSprite,
  valve: valveSprite,
  sluice: sluiceSprite,
  sewer_pipe: sewerPipeSprite,
  sluice_open: sluiceOpenSprite,
  junk_throne: junkThroneSprite,
  bone_pile: bonePileSprite,
});
