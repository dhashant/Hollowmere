import { hash2 } from '../core/rng';
import type { CreatureKind } from '../data/npcs';
import { C } from './palette';
import { type HiCanvas, Px, lh, lw, mirror, mix, shade } from './px';

/*
 * Creatures and scenery in a soft, hand-painted storybook style: puffy layered foliage that runs
 * from cool blue-green shadow to sunlit yellow-green, mossy stones, warm wood, and soft
 * self-coloured outlines. Characters live in characters.ts.
 */

/** Sprites are drawn at double resolution: smooth curves, finer outlines and half-pixel detail. */
const K = 2;

const cache = new Map<string, HTMLCanvasElement>();
function cached(key: string, make: () => HTMLCanvasElement) {
  let c = cache.get(key);
  if (!c) { c = make(); cache.set(key, c); }
  return c;
}

// ───────────────────────────── creatures (drawn facing right) ─────────────────────────────

/** Rat: a round grey-brown body, pink ears and nose, whiskers and a long curling tail. */
function drawRat(p: Px, f: 0 | 1) {
  const fur = '#9a8a7e', furL = '#c4b6a6', furD = '#6e6056', pink = '#e8a8a0';
  const sway = f ? 1 : 0;
  for (let t = 0; t <= 1; t += 0.02) p.dot(3.5 - t * 3 , 13 - Math.sin(t * Math.PI) * (2 + sway) - t * 1.5, pink); // tail
  for (const [x, d] of (f ? [[5, 0.5], [10, -0.5]] : [[5.5, 0], [9.5, 0]]) as [number, number][]) p.ellipse(x + d, 15, 1.1, 0.7, pink); // feet
  p.ellipse(7.5, 12.4, 4.6, 2.8, (_x, _y, nx, ny, fx, fy) => (ny > 0.45 ? furL : nx + ny < -0.6 ? shade(fur, 0.2) : (Math.floor(fx * 2) + Math.floor(fy * 2)) % 3 === 0 ? furD : fur));
  p.ellipse(11.8, 12, 2.6, 2.1, (_x, _y, nx, ny) => (nx + ny < -0.5 ? shade(fur, 0.2) : ny > 0.4 ? furL : fur));
  p.tri(13.5, 10.8, 15.6, 12.6, 13.5, 13.4, fur);
  p.ellipse(15.4, 12.4, 0.6, 0.6, pink);
  p.ellipse(10.8, 9.9, 1.3, 1.4, furD); p.ellipse(10.9, 10.1, 0.7, 0.8, pink); // ear
  p.dot(12.5, 11.5, '#1e1612'); p.dot(12.5, 11, '#ffffff');
  p.line(14, 13, 16, 13.8, '#f4ece0', 0.5); p.line(14, 12.8, 16, 12.2, '#f4ece0', 0.5); // whiskers
}

/**
 * Rat-King Grisk (36x36, feet on the bottom row, room above to rear up): a huge rat standing
 * upright like a king, on two big hind feet with his tail trailing behind. He wears a tattered,
 * patched crimson cape hanging from gold-trimmed shoulders and a bent drain-cover crown set with a
 * bottle-glass gem. He has a scarred brow, a gleaming yellow eye and long yellow teeth, and holds a
 * bent iron fork for a sceptre in his near paw. His far arm stays behind his body until a pose
 * raises it. Drawn as a little rig, so each pose moves the same parts:
 * - `idle`: standing (frame 1 steps, sways the tail, stirs the cape)
 * - `raise`: the slam's wind-up, tail curled high behind him and quivering
 * - `slam`: the tail brought over his head onto the ground in front, body crouched
 * - `rear`: the gnash's wind-up, up on his toes, far paw clawing the air, jaws chattering
 *   (frame 1 wide open)
 * - `bite` / `melee`: lunging, jaws wide
 * - `call`: summoning, sceptre lifted high in front of him, squealing
 * - `dazed`: slumped, eyes swirling, crown knocked askew
 */
function drawRatKing(p: Px, f: 0 | 1, pose = 'idle') {
  const fur = '#7e7064', furL = '#a89888', furD = '#574a40', furDD = '#3e342c', pink = '#e0989a', pinkD = '#b8707a';
  const cape = '#8a2e3a', capeD = shade(cape, -0.3), capeL = shade(cape, 0.18), gold = '#d8b048', goldD = '#a07a2a';
  const iron = '#8a8a82', ironD = '#55554f', tooth = '#e8d890', maw = '#4a1820', claw = '#f4ecd8';
  if (pose === 'melee') pose = 'bite';
  const G = 35; // the ground row
  const walk = pose === 'idle' && f === 1;
  const up = ({ rear: 1.4, call: 0.8, slam: -1.4, dazed: -1.6 } as Record<string, number>)[pose] ?? 0;
  const shake = (pose === 'raise' || pose === 'rear') && f ? 0.4 : 0;
  const hx = (({ bite: 1, rear: -1, slam: 0.8, dazed: 0.6 } as Record<string, number>)[pose] ?? 0) + shake;
  const hy = -up, by = -up * 0.6; // the head, and the shoulders, rise as he rears
  const mouth = pose === 'rear' ? (f ? 2 : 1) : pose === 'bite' ? 2 : pose === 'call' ? 1 : 0;
  const tail = (at: (t: number) => [number, number], w = 1.6) => {
    for (let t = 0; t <= 1; t += 0.012) {
      const [x, y] = at(t), r = w * (1 - t * 0.65);
      p.ellipse(x, y, r, r, Math.floor(t * 40) % 3 === 0 ? pinkD : pink);
    }
  };
  // the sceptre, a bent iron fork, in his near paw: planted on the ground, lifted to bite, or
  // thrust skyward behind his head to call (drawn behind the cape then)
  const shoulder: [number, number] = [21.6 + hx * 0.5, 17.6 + by];
  const [px, py] = ({ rear: [27.6, 21.6], bite: [28.4, 22], call: [16.2, 14], dazed: [27.6, 24] } as Record<string, [number, number]>)[pose] ?? [27.6, 22.6];
  const pawY = py + by, grounded = pose !== 'bite' && pose !== 'call';
  const lean = pose === 'dazed' ? 2.2 : pose === 'bite' ? 1.6 : pose === 'call' ? -0.6 : 0.3;
  const sceptre = () => {
    const bottom = grounded ? G - 0.4 : pawY + 11, top = Math.max(4.2, pawY - 12);
    const x = pose === 'call' ? px - 0.8 : px;
    p.line(x - lean * 0.4, bottom, x + lean, top, ironD, 1); p.line(x - lean * 0.4 - 0.2, bottom, x + lean - 0.2, top, iron, 0.5);
    p.rect(x + lean - 1.6, top - 0.8, 4, 1, iron);
    for (const dx of [-1.4, 0, 1.6]) p.line(x + lean + dx, top - 0.6, x + lean + dx * 1.3, top - 4, iron, 0.6);
    p.dot(x + lean - 1.4, top - 3.8, '#c8ccd4');
  };
  // the tail, behind him: trailing on the ground, or curled high for the slam
  if (pose === 'raise') tail((t) => [12 - Math.sin(t * Math.PI) * 9 + t * 4 + (f ? Math.sin(t * 9) * 0.6 : 0), 31 - t * 29]);
  else if (pose !== 'slam') tail((t) => [12 - t * 11, 33.4 - Math.sin(t * Math.PI) * (3 + (walk ? 1.2 : 0)) - t * 3]);
  if (pose === 'call') sceptre();
  // the cape, hanging from his shoulders down his back, with a ragged hem
  p.ellipse(14.6 + hx * 0.3, 23 + by, 6.8, 9.6 - by * 0.4, (_x, _y, nx, ny, fx, fy) => {
    if (Math.sin(fx * 1.8 + fy * 0.3) > 0.8) return capeD; // folds
    return ny > 0.4 ? capeD : nx + ny < -0.6 ? capeL : cape;
  });
  for (let x = 8.6; x <= 18; x += 2) p.tri(x - 1.2, 31, x + 1.2, 31, x + (walk ? 0.6 : 0), 33.2 + ((x * 7) % 3) * 0.4, capeD);
  p.rect(10, 22 + by, 3.2, 3, '#5e5a7a'); // a patch, sewn on badly
  for (const [x, y] of [[10.1, 22.1], [13.1, 22.1], [10.1, 24.9], [13.1, 24.9], [11.6, 22.1], [11.6, 24.9]]) p.dot(x, y + by, '#e8dcc0');
  // the far foot, behind; then the near haunch and foot
  const stride = walk ? 1 : 0, tip = pose === 'rear' ? 0.6 : 0;
  p.ellipse(17.4 - stride, G - 0.8 - tip * 0.5, 3.2, 1.2, pinkD);
  p.ellipse(18.8, 29.6 + by * 0.3, 5.4, 4.4, (_x, _y, nx, ny) => (ny > 0.5 ? furD : nx + ny < -0.6 ? furL : fur)); // haunch
  p.ellipse(21.4 + stride, G - 0.8 - tip, 3.4, 1.3, pink);
  for (const c of [24, 24.8]) p.dot(c + stride, G - 0.6 - tip, claw);
  // the body, upright and pear-shaped, with a pale belly and shaggy fur
  p.ellipse(19 + hx * 0.4, 23.4 + by, 7.2, 8.4 - by * 0.3, (_x, _y, nx, ny, fx, fy) => {
    if (ny > 0.6) return furD;
    if (nx + ny < -0.7) return furL;
    const tuft = hash2(Math.floor(fx * 1.5), Math.floor(fy * 2), 31);
    return tuft > 0.86 ? furD : tuft < 0.1 ? furL : fur;
  });
  p.ellipse(22 + hx * 0.5, 24.6 + by, 4, 6.4, (_x, _y, _nx, ny, fx, fy) => (ny > 0.6 ? shade(furL, -0.12) : hash2(Math.floor(fx * 1.5), Math.floor(fy * 2), 32) > 0.85 ? furL : '#c4b6a6'));
  // the gold-trimmed collar of the cape round his shoulders
  for (let t = 0; t <= 1; t += 0.02) { const x = 13 + t * 10 + hx * 0.4, y = 16.6 + by + Math.sin(t * Math.PI) * 1.6; p.dot(x, y, gold); p.dot(x, y + 0.6, goldD); }
  if (pose !== 'call') sceptre();
  // the far arm: hidden behind him, or reaching out with its claws as he rears
  if (pose === 'rear') {
    p.line(24 + hx, 19.4 + by, 30.4 + hx, 18.4 + by, furD, 1.9);
    p.ellipse(31 + hx, 18.2 + by, 1.5, 1.3, pinkD); for (const dy of [-1, 0, 1]) p.line(32 + hx, 18.2 + by + dy, 33.4 + hx, 17.6 + by + dy * 1.4, claw, 0.35);
  }
  // the near arm, from the shoulder to the paw on the sceptre
  p.line(shoulder[0], shoulder[1], px - 0.8, pawY - 0.6, fur, 2.2); p.line(shoulder[0] - 0.2, shoulder[1] - 0.4, px - 1.2, pawY - 1.4, furL, 0.6);
  p.ellipse(px, pawY, 1.8, 1.6, pink); for (const dy of [-1, 0, 1]) p.dot(px + 1.4, pawY + dy, claw);
  // the head: far ear, skull, snout and jaws
  p.ellipse(18.6 + hx, 6.4 + hy, 2.2, 2.6, furDD); p.ellipse(18.7 + hx, 6.6 + hy, 1.2, 1.6, pinkD);
  p.ellipse(22.4 + hx, 11.4 + hy, 5.6, 4.9, (_x, _y, nx, ny, fx, fy) => (nx + ny < -0.6 ? furL : ny > 0.55 ? furD : hash2(Math.floor(fx * 1.5), Math.floor(fy * 2), 33) > 0.88 ? furD : fur));
  const sx = 26.2 + hx, sy = hy; // where the snout starts
  if (mouth === 0) {
    p.tri(sx, 8.6 + sy, sx + 5.2, 12 + sy, sx, 14.8 + sy, fur); p.line(sx + 0.2, 13.6 + sy, sx + 4.2, 12.6 + sy, furD, 0.4);
    p.rect(sx + 1.6, 13.8 + sy, 0.9, 2, tooth); p.rect(sx + 2.7, 13.6 + sy, 0.9, 1.8, tooth);
  } else {
    const o = mouth === 2 ? 2.6 : 1.4; // how wide the jaws gape
    p.tri(sx - 0.2, 11.4 + sy, sx + 4.8, 12.2 + sy - o * 0.4, sx, 14.8 + sy + o * 0.6, maw); // the open mouth
    p.ellipse(sx + 1.4, 13.8 + sy + o * 0.4, 1.2, 0.7, pinkD); // tongue
    p.tri(sx, 8.6 + sy, sx + 5.2, 11.6 + sy - o * 0.5, sx, 12.2 + sy, fur); // the upper jaw, lifted
    p.line(sx, 15 + sy + o * 0.5, sx + 3.8, 13 + sy + o, furD, 1); // the lower jaw, dropped
    p.rect(sx + 1.8, 11.6 + sy - o * 0.3, 0.9, 1.8, tooth); p.rect(sx + 2.9, 11.4 + sy - o * 0.35, 0.9, 1.6, tooth);
    if (mouth === 2) { p.rect(sx + 2, 12.4 + sy + o * 0.7, 0.8, 1.2, tooth); p.rect(sx + 3, 12.2 + sy + o * 0.8, 0.8, 1.1, tooth); }
  }
  p.ellipse(sx + 4.8, 11.8 + sy - (mouth ? 0.8 : 0), 1.1, 1, pink); p.dot(sx + 5.1, 11.5 + sy - (mouth ? 0.8 : 0), '#f8c8c8'); // nose
  p.ellipse(21.2 + hx, 6.4 + hy, 2.4, 2.8, fur); p.ellipse(21.3 + hx, 6.7 + hy, 1.4, 1.8, pink); // the near ear, a notch bitten out
  p.tri(19.8 + hx, 5 + hy, 21.2 + hx, 4 + hy, 20.4 + hx, 6.2 + hy, furDD);
  const ex = 25.4 + hx, ey = 10.4 + hy;
  if (pose === 'dazed') { // eyes swirling
    p.ellipse(ex, ey + 0.2, 1.4, 1.4, '#f4ecd8');
    for (let a = 0; a < 6; a++) p.dot(ex + Math.cos(a * 1.3) * a * 0.22, ey + 0.2 + Math.sin(a * 1.3) * a * 0.22, '#3e342c');
  } else {
    p.ellipse(ex, ey, 1.4, 1.5, '#1e1612'); p.ellipse(ex + 0.2, ey, 0.8, 0.9, '#ffd040'); p.dot(ex - 0.1, ey - 0.5, '#ffffff');
    if (pose !== 'idle') p.line(ex - 1.6, ey - 2, ex + 1.4, ey - 1, furDD, 0.6); // a furious brow
  }
  p.line(ex - 1.6, ey - 2.8, ex + 1.2, ey - 1, '#c87070', 0.45); p.line(ex - 1, ey + 1.8, ex + 0.4, ey + 2.8, '#c87070', 0.35); // an old scar through the brow
  for (const [dy, e] of [[-0.6, -1.2], [0, 0.2], [0.6, 1.4]]) p.line(sx + 2.6, 12.8 + dy + sy, Math.min(35.8, sx + 5.6), 12.8 + dy + e + sy, '#d8d0c4', 0.25); // whiskers
  if (pose === 'call') for (const [x, y, x2, y2] of [[3, -5, 4.6, -6.8], [4.2, -2.6, 5.8, -3.4], [1.6, -6.2, 2.4, -8.2]]) p.line(sx + x, 11 + y + sy, sx + x2, 11 + y2 + sy, '#f4ece0', 0.4); // a squeal
  // the crown: a bent drain cover, iron with slots, gold-painted points and a bottle-glass gem; knocked askew when dazed
  const [cx, cy] = pose === 'dazed' ? [hx - 1.6, hy + 1.4] : [hx, hy];
  p.rect(19 + cx, 4.4 + cy, 8, 2.8, iron); p.rect(19 + cx, 6.6 + cy, 8, 0.6, ironD);
  for (const x of [20, 21.8, 24.4, 26]) p.rect(x + cx, 4.8 + cy, 0.6, 1.8, ironD);
  for (const x of [19.6, 22.2, 24.8, 26.8]) p.tri(x - 1.1 + cx, 4.6 + cy, x + 1.1 + cx, 4.6 + cy, x + cx, 1.2 + cy + (x === 22.2 ? 0 : 0.8), gold);
  for (const x of [19.6, 22.2, 24.8, 26.8]) p.dot(x - 0.3 + cx, 3.8 + cy, '#f4dc88');
  p.ellipse(23.1 + cx, 5.6 + cy, 1, 1, '#58c87a'); p.dot(22.8 + cx, 5.2 + cy, '#c8f8d8');
  p.dot(20.4 + cx, 5.6 + cy, gold); p.dot(26.4 + cx, 5.8 + cy, gold); // chipped paint
  // the slam: the tail brought over his head, smashing down in front, with dust flying
  if (pose === 'slam') {
    tail((t) => { const u = 1 - t; return [u * u * 12 + 2 * u * t * 22 + t * t * 33.6, u * u * 31 + 2 * u * t * -6 + t * t * 33.2]; }, 1.7);
    for (const [x, y, r] of [[31.6, 33.6, 1.4], [34.4, 33, 1.1], [29.8, 34.4, 1], [33.8, 34.6, 0.9]]) p.ellipse(x, y, r, r * 0.8, '#d0c4ae');
  }
}

/** Chicken (chibi like the people): a big round head on a plump body, a neat red comb, short orange legs. */
function drawChicken(p: Px, f: 0 | 1) {
  const W = '#fbf6ea', S = '#e2d6c0', R = '#d8503e', Y = '#e8a840';
  const bob = f ? 0.5 : 0;
  const legs: [number, number][] = f ? [[6, -0.6], [8.6, 0.6]] : [[6.4, 0], [8.4, 0]];
  for (const [x, d] of legs) { p.line(x, 13.4, x + d, 15, Y, 0.7); p.line(x + d - 0.5, 15.4, x + d + 1, 15.4, Y, 0.5); }
  p.ellipse(2.8, 8.4 + bob, 1.4, 2.2, S); p.ellipse(3.8, 7.8 + bob, 1.2, 2, W); // tail tuft
  p.ellipse(7, 10.8 + bob, 4.6, 3.3, (_x, _y, nx, ny) => (ny > 0.5 ? S : nx + ny < -0.6 ? '#ffffff' : W));
  p.ellipse(6.2, 10.8 + bob, 2.8, 1.8, (_x, _y, _nx, ny) => (ny > 0.3 ? S : '#f4ede0')); // wing
  p.line(4.4, 11.4 + bob, 7.6, 11.6 + bob, '#d4c8b0', 0.5);
  for (const [x, y] of [[9.4, 3.6], [10.7, 3], [12, 3.5]]) p.ellipse(x, y + bob, 1, 1, R); // comb
  p.ellipse(10.6, 6.4 + bob, 3.2, 3, (_x, _y, nx, ny) => (nx + ny < -0.6 ? '#ffffff' : W)); // head
  p.tri(13.4, 5.9 + bob, 15.4, 6.7 + bob, 13.4, 7.5 + bob, Y); // beak
  p.ellipse(13.1, 8.5 + bob, 0.7, 0.9, R); // wattle
  eye(p, 11.8, 5.8 + bob);
}

/**
 * Stubby chibi legs for a four-legged creature seen side on (same proportions as the people: big
 * head, round body, short legs). Standing, the near front and back legs hide the far ones, so only
 * two show; walking, the near legs swing and the far pair steps out behind them, a shade darker.
 */
function legs4(p: Px, back: number, front: number, top: number, len: number, w: number, coat: string, foot: string, f: 0 | 1) {
  const leg = (x: number, lean: number, c: string) => {
    for (let t = 0; t <= 1; t += 0.1) p.rect(x - w / 2 + lean * t, top + len * t, w, 1, c);
    p.rect(x - w / 2 + lean - 0.1, top + len - 0.2, w + 0.2, 1, foot);
  };
  if (f) {
    const far = shade(coat, -0.22);
    leg(back + 1.4, 0.6, far); leg(front + 1.4, -0.6, far);
    leg(back - 0.4, -0.8, coat); leg(front - 0.2, 0.8, coat);
  } else {
    leg(back, 0, coat); leg(front, 0, coat);
  }
}

/** A big chibi eye: a dark oval with a highlight. */
function eye(p: Px, x: number, y: number) {
  p.ellipse(x, y, 0.7, 0.9, '#1e1612'); p.dot(x - 0.25, y - 0.35, '#ffffff');
}

/** Goat: a shaggy cream body, curved horns, a little beard and dark hooves. */
function drawGoat(p: Px, f: 0 | 1) {
  const W = '#efe6d4', S = '#cdbfa6', L = '#cfc2a8', K2 = '#3a3028', H = '#9a8a6a';
  legs4(p, 3.8, 8.6, 11.6, 2.8, 1.8, L, K2, f);
  p.tri(0.8, 7.6, 2.6, 8.2, 1.4, 9.8, S); // tail
  p.ellipse(6.2, 10, 4.6, 2.9, (_x, _y, nx, ny, fx, fy) => {
    if (ny > 0.5) return S;
    if (nx + ny < -0.7) return '#fffaf0';
    return (Math.floor(fx * 2) * 5 + Math.floor(fy * 2) * 3) % 7 === 0 ? S : W; // shaggy coat
  });
  for (let t = 0; t <= 1; t += 0.04) p.line(10.4 - t * 2.6, 3.6 - Math.sin(t * 2.4) * 1.8, 10.4 - t * 2.6, 3.6 - Math.sin(t * 2.4) * 1.8, H, 0.8); // horn
  p.ellipse(11.4, 6.6, 3.2, 3.1, (_x, _y, nx, ny) => (nx + ny < -0.5 ? '#fffaf0' : ny > 0.55 ? S : W)); // head
  p.ellipse(13.9, 8, 1.6, 1.3, (_x, _y, nx) => (nx > 0.3 ? '#d8a8a0' : W)); // muzzle
  p.tri(12, 9.2, 13.4, 9.2, 12.6, 11.6, S); // beard
  p.ellipse(9, 6.2, 1.6, 0.8, S); // ear
  eye(p, 12.4, 6.2);
}

/** Seagull (chibi): a round white body with grey wings, a big head, a yellow beak with a red spot, pink feet; flaps while it walks. */
function drawGull(p: Px, f: 0 | 1) {
  const W = '#fbfaf4', S = '#dcdcd8', G = '#9aa4ae', GD = '#5e6872', Y = '#f0c040', R = '#d8503e', P = '#e8a890';
  const legs: [number, number][] = f ? [[6.2, -0.6], [8.6, 0.6]] : [[6.6, 0], [8.4, 0]];
  for (const [x, d] of legs) { p.line(x, 13.2, x + d, 15, P, 0.6); p.line(x + d - 0.6, 15.4, x + d + 0.9, 15.4, P, 0.5); }
  p.tri(0.8, 9, 4.4, 9.4, 3.6, 11.6, GD); // tail tip
  p.ellipse(7, 10.8, 4.6, 3, (_x, _y, nx, ny) => (ny > 0.5 ? S : nx + ny < -0.6 ? '#ffffff' : W));
  if (f) { p.tri(3.6, 9.6, 9.6, 9, 5.4, 3.4, G); p.line(4.2, 9, 5.6, 3.8, GD, 0.6); } // wing up
  else { p.ellipse(6.2, 10, 3.8, 1.9, (_x, _y, _nx, ny) => (ny > 0.4 ? GD : G)); p.line(2.8, 10.2, 5.2, 11, '#2a2e34', 0.6); }
  p.ellipse(10.8, 6.8, 3, 2.8, (_x, _y, nx, ny) => (nx + ny < -0.6 ? '#ffffff' : W)); // head
  p.tri(13.4, 6.6, 15.8, 7.4, 13.4, 8.2, Y); // beak
  p.dot(14.8, 7.7, R);
  eye(p, 11.8, 6.2);
}

/** Cow: a big cream body with brown patches, a pink nose, little horns and a swishing tail. */
function drawCow(p: Px, f: 0 | 1) {
  const W = '#f4efe4', S = '#d8cfbe', B = '#7a5236', K2 = '#3a3028';
  legs4(p, 3.6, 9.4, 11.6, 2.8, 2.1, W, K2, f);
  p.line(1.2, 7.8, 0.8, 11 + (f ? 0.6 : 0), S, 0.6); p.ellipse(0.8, 11.4, 0.6, 0.8, B); // tail
  p.ellipse(6.4, 9.6, 5.4, 3.3, (_x, _y, nx, ny, fx, fy) => {
    if (ny > 0.55) return S;
    const patch = Math.sin(fx * 0.9) + Math.cos(fy * 1.3 + fx * 0.4) > 1.1;
    return patch ? B : nx + ny < -0.7 ? '#ffffff' : W;
  });
  p.line(10.6, 3.4, 10, 2, '#e8dcb8', 0.8); p.line(13.4, 3.4, 14, 2, '#e8dcb8', 0.8); // horns
  p.ellipse(12, 6.4, 3.4, 3.2, (_x, _y, nx, ny) => (nx + ny < -0.5 ? '#ffffff' : ny > 0.55 ? S : W)); // head
  p.ellipse(9.2, 5.4, 1.4, 0.7, B); // ear
  p.ellipse(14, 8.4, 1.9, 1.5, '#e8a8a0'); p.dot(13.7, 8.3, '#8a4a44'); p.dot(14.7, 8.4, '#8a4a44'); // nose
  eye(p, 12.6, 5.8);
}

/** A town dog (a scruffy brown-and-white mongrel): ears up, tail going. */
function drawDog(p: Px, f: 0 | 1) {
  const B = '#9a6a42', L = '#f2e8d8', D = '#5e3e26', N = '#2a201a';
  legs4(p, 4, 8.6, 12, 2.8, 1.9, B, L, f);
  p.line(2.6, 9.8, 1, 6.4 + (f ? -1 : 0.4), B, 1); // tail, wagging
  p.ellipse(6.4, 10.4, 4.3, 2.8, (_x, _y, nx, ny) => (ny > 0.35 ? L : nx + ny < -0.6 ? shade(B, 0.2) : B));
  p.line(8.6, 8.4, 9.6, 10.4, '#c8402e', 0.7); // a red collar
  p.ellipse(11.4, 7, 3.5, 3.3, (_x, _y, nx, ny) => (nx > 0.35 && ny > -0.2 ? L : nx + ny < -0.5 ? shade(B, 0.2) : B)); // head
  p.ellipse(14.2, 8.4, 1.7, 1.2, L); p.ellipse(15.4, 7.9, 0.6, 0.5, N); // muzzle and nose
  p.tri(8.6, 6, 9.6, 2.2, 11.2, 4.8, D); // ear
  eye(p, 12.4, 6.4);
}

/** A cat: tabby or black, sitting up with its tail curled round. */
function drawCat(fur: string, stripe: string, eye: string) {
  return (p: Px, f: 0 | 1) => {
    const L = shade(fur, 0.22);
    for (let t = 0; t <= 1; t += 0.03) p.dot(4.4 - t * 3, 14.4 - Math.sin(t * Math.PI) * (3 + (f ? 1 : 0)), fur); // tail
    p.ellipse(7.4, 12.2, 3.4, 3, (_x, _y, nx, ny, fx) => (Math.sin(fx * 3) > 0.6 ? stripe : nx + ny < -0.5 ? L : fur));
    p.tri(6.4, 5.2, 7, 1.6, 8.8, 4, fur); p.tri(10.2, 4, 12, 1.6, 12.6, 5.2, fur); // ears
    p.ellipse(9.5, 6.6, 3.5, 3.2, (_x, _y, nx, ny) => (nx + ny < -0.5 ? L : fur)); // head
    for (const x of [8.1, 10.9]) { p.ellipse(x, 6.4, 0.7, 0.9, eye); p.dot(x - 0.2, 6, '#ffffff'); }
    p.dot(9.5, 7.8, '#e8a0a0');
    for (const x of [6.2, 8.6]) p.ellipse(x, 15, 1.1, 0.7, L); // paws
  };
}

/** A horse (22x21): a bay or a dapple grey, standing tethered, with a saddle blanket. */
function drawHorse(coat: string, mane: string, blanket: string) {
  return (p: Px, f: 0 | 1) => {
    const L = shade(coat, 0.18), D = shade(coat, -0.25), hoof = '#3a3028';
    legs4(p, 4.6, 12.4, 14, 4.2, 2.4, coat, hoof, f);
    p.line(2.6, 10, 1.4 + (f ? 0.5 : 0), 16, mane, 1.5); // tail
    p.ellipse(8.6, 12, 6.4, 3.6, (_x, _y, nx, ny, fx, fy) => (ny > 0.5 ? D : nx + ny < -0.6 ? L : coat === '#c8c4bc' && (Math.floor(fx) * 3 + Math.floor(fy) * 5) % 7 === 0 ? '#a8a49c' : coat));
    p.rect(6, 8.6, 5.6, 4.4, blanket); p.rect(6, 12, 5.6, 1, shade(blanket, -0.3)); // saddle blanket
    p.line(12.6, 10.6, 14.6, 6.4, coat, 3.4); // neck
    p.line(12, 9.6, 13.6, 4.4, mane, 1.2); // mane
    p.tri(14.4, 3.2, 15, 0.4, 16.4, 2.8, coat); // ear
    p.ellipse(16.4, 5.4, 3.6, 3.2, (_x, _y, nx, ny) => (nx + ny < -0.4 ? L : ny > 0.5 ? D : coat)); // head
    p.ellipse(19.2, 7, 1.8, 1.5, D); p.dot(20.2, 6.8, '#1e1612'); // muzzle
    p.tri(15.2, 2.4, 16.6, 2.2, 15.6, 3.8, mane); // forelock, between the ears
    eye(p, 17, 4.8);
    p.line(19.6, 8.2, 21, 12, '#b08a5a', 0.4); // tether rope
  };
}

/** Frog (Wil, Tobiah's apprentice, read a glyph backwards): squat and green, with big gold eyes. */
function drawFrog(p: Px, f: 0 | 1) {
  const G = '#6aae4a', GL = '#9ad070', GD = '#3e7a32', belly = '#e8e0a0';
  const lift = f ? -1.2 : 0;
  p.ellipse(4.5, 14 + lift * 0.3, 2.6, 1.2, GD); p.ellipse(11.8, 14.2, 1.6, 0.9, GD); // back and front feet
  p.ellipse(8, 11.6 + lift, 5.4, 3.6, (_x, _y, nx, ny, fx, fy) => (ny > 0.5 ? belly : nx + ny < -0.6 ? GL : (Math.floor(fx * 1.5) * 5 + Math.floor(fy * 1.5) * 3) % 7 === 0 ? GD : G));
  for (const x of [9.6, 12.4]) {
    p.ellipse(x, 8.2 + lift, 1.7, 1.7, (_x, _y, nx, ny) => (nx + ny < -0.4 ? GL : G));
    p.ellipse(x + 0.3, 8.3 + lift, 1, 1, '#f0c040'); p.ellipse(x + 0.4, 8.4 + lift, 0.5, 0.7, '#1e1612'); p.dot(x, 7.9 + lift, '#ffffff');
  }
  p.line(11, 12.4 + lift, 14, 12 + lift, '#2e5a24', 0.5); // a wide, unimpressed mouth
}

/** The Straw Sergeant: a stuffed sack on a post, with a padded swinging arm and a rope to work it. */
function drawDummy(p: Px, f: 0 | 1) {
  const straw = '#e0c070', strawD = '#b8963e', sack = '#c8b088';
  p.rect(7.2, 9, 1.6, 7, C.trunkDark); p.ellipse(8, 15.6, 3.6, 0.8, '#6a5a3a'); // post and base
  p.ellipse(8, 8, 3.6, 4.4, (_x, _y, nx, ny, fx, fy) => (Math.sin(fx * 2.2 + fy * 0.7) > 0.6 ? strawD : nx + ny < -0.5 ? '#f0e0b0' : sack));
  p.ellipse(8, 3, 2.4, 2.3, (_x, _y, nx, ny) => (nx + ny < -0.4 ? '#f4dc90' : straw)); // head
  for (const x of [6, 7.4, 9, 10.2]) p.line(x, 1.2, x + (x - 8) * 0.4, -0.2, strawD, 0.4); // straw hair
  p.dot(7.2, 3, '#4a3a2a'); p.dot(8.8, 3, '#4a3a2a'); p.line(7.2, 4.2, 8.8, 4.2, '#8a5a3a', 0.4); // stitched face
  const ay = f ? 4 : 7; // the arm: level, or raised to swing
  p.line(9, 7, 15, ay, C.trunk, 0.9); p.ellipse(15, ay, 1.4, 1.2, '#a8483c'); // padded end
  p.line(5, 6, 1.2, 9.5, '#c8b088', 0.5); // the rope
}

// ── Critters (docs/10 §4.1): small, light creatures that bring each habitat to life ──
// Poses: 'idle' (f = a step), 'graze' (head down), 'fly' (wings beating, f = up or down),
// 'swim' (sitting on the water), 'sit', 'bark' (a seal's).

/** Rabbit: a round brown body, a big head with tall ears, a white scut; it hops (f) and sits up. */
function drawRabbit(p: Px, f: 0 | 1, pose = 'idle') {
  const B = '#a8805a', L = '#d0ac82', D = '#7a5a3e', W = '#fbf6ea', N = '#e8a0a0';
  const hop = pose !== 'graze' && f ? -2 : 0, stretch = f && pose !== 'graze' ? 1.2 : 0;
  if (pose === 'sit') { // upright, ears high
    p.ellipse(7.4, 12, 3.6, 3.4, (_x, _y, nx, ny) => (ny > 0.4 ? L : nx + ny < -0.5 ? shade(B, 0.18) : B));
    p.ellipse(4, 13.4, 1.4, 1.2, W);
    for (const [x, lean] of [[8.6, -0.6], [10.6, 0.4]] as const) { p.line(x, 6, x + lean, 1.2, B, 1.3); p.line(x + 0.2, 5.4, x + lean + 0.1, 2.2, N, 0.4); }
    p.ellipse(9.6, 7.4, 3, 2.8, (_x, _y, nx, ny) => (nx + ny < -0.5 ? shade(B, 0.2) : B));
    p.ellipse(12.2, 8.4, 0.6, 0.5, N);
    eye(p, 10.6, 7);
    p.ellipse(8, 15, 1.4, 0.6, L); p.ellipse(10.4, 14.8, 0.9, 0.6, L);
    return;
  }
  const down = pose === 'graze' ? 2.2 : 0;
  p.ellipse(3.2 - stretch, 11 + hop, 1.4, 1.3, W); // scut
  p.ellipse(4.6 - stretch, 14 + hop * 0.5, 2.2, 1, D); // back foot
  p.ellipse(6.6, 11.6 + hop, 3.8 + stretch * 0.6, 2.8, (_x, _y, nx, ny) => (ny > 0.45 ? L : nx + ny < -0.6 ? shade(B, 0.18) : B));
  p.ellipse(10.2 + stretch, 14 + hop * 0.6, 0.9, 0.7, L); // front paw
  const hx = 10.6 + stretch, hy = 8.2 + hop + down;
  for (const [dx, lean] of [[-1.4, -1.8], [-0.2, -1]] as const) { p.line(hx + dx, hy - 1.4, hx + dx + lean, hy - 6 + down * 0.6, B, 1.3); p.line(hx + dx + 0.1, hy - 2, hx + dx + lean * 0.8, hy - 5 + down * 0.6, N, 0.4); }
  p.ellipse(hx, hy, 3, 2.7, (_x, _y, nx, ny) => (nx + ny < -0.5 ? shade(B, 0.2) : ny > 0.5 ? L : B));
  p.ellipse(hx + 2.7, hy + 0.8, 0.6, 0.5, N);
  eye(p, hx + 1, hy - 0.4);
}

/** A butterfly: two pairs of patterned wings, open and closed in turn. */
function drawButterfly(p: Px, f: 0 | 1) {
  const O = '#f08a3a', D = '#5a2e1a', Y = '#f6d870';
  const open = f ? 0.45 : 1;
  for (const s of [-1, 1]) {
    p.ellipse(8 + s * 2.4 * open, 7, 2.4 * open, 2.4, (_x, _y, nx, ny) => (Math.hypot(nx, ny) > 0.78 ? D : nx * s > 0.3 && ny < 0 ? Y : O));
    p.ellipse(8 + s * 1.8 * open, 10, 1.6 * open, 1.6, (_x, _y, nx, ny) => (Math.hypot(nx, ny) > 0.75 ? D : O));
  }
  p.line(8, 5.6, 8, 11, D, 0.7);
  p.line(8, 5.6, 7, 3.8, D, 0.3); p.line(8, 5.6, 9, 3.8, D, 0.3);
}

/** A bumblebee: a fuzzy round body in stripes, with blurred wings. */
function drawBee(p: Px, f: 0 | 1) {
  const Y = '#f2c43a', K2 = '#2a2218';
  p.ellipse(7, f ? 6.2 : 6.8, 2, 1.4, '#e8f4f8'); p.ellipse(9, f ? 6.6 : 6.2, 1.8, 1.2, '#d0e4ec'); // wings
  p.ellipse(8, 9, 2.6, 2, (_x, _y, nx) => (Math.floor((nx + 1) * 2.2) % 2 ? K2 : Y));
  p.ellipse(10.4, 8.8, 1, 1, K2); p.dot(10.8, 8.5, '#ffffff');
}

/** A sheep: a cloud of cream wool with a black face and legs; grazing, the head goes down. */
function drawSheep(p: Px, f: 0 | 1, pose = 'idle') {
  const W = '#f4eee0', S = '#d8ceb8', K2 = '#2e2824', KL = '#4a423c';
  legs4(p, 4.4, 9.4, 12.4, 2.6, 1.6, K2, K2, pose === 'graze' ? 0 : f);
  p.ellipse(6.8, 9.8, 5.2, 3.6, (_x, _y, nx, ny, fx, fy) => {
    const curl = (Math.floor(fx * 1.6) * 3 + Math.floor(fy * 1.6) * 5) % 6 === 0;
    return ny > 0.55 ? S : curl ? S : nx + ny < -0.6 ? '#ffffff' : W;
  });
  const down = pose === 'graze' ? 3.4 : 0, hx = 12 + down * 0.3, hy = 7 + down;
  p.ellipse(hx - 1.6, hy - 1.6, 1.4, 0.7, KL); // ear
  p.ellipse(hx, hy, 2.4, 2.6, (_x, _y, nx, ny) => (nx + ny < -0.5 ? KL : K2)); // face
  p.ellipse(hx - 0.6, hy - 2.2, 2, 1.2, W); // wool cap
  if (!down) eye(p, hx + 0.6, hy - 0.4); else p.line(hx + 1.6, hy + 2.6, hx + 2.4, hy + 3, '#6aa84a', 0.5); // a mouthful of grass
}

/** A pig: pink and round, a big snout, flop ears and a curly tail; it roots with its nose down. */
function drawPig(p: Px, f: 0 | 1, pose = 'idle') {
  const P = '#f0a8a0', L = '#fac8c0', D = '#c87870', mud = '#8a6a4a';
  legs4(p, 4.4, 9.4, 12.6, 2.4, 1.9, P, D, pose === 'graze' ? 0 : f);
  for (let t = 0; t <= 1; t += 0.05) p.dot(1.8 - Math.cos(t * 6) * 0.8, 9 - Math.sin(t * 6) * 0.8 - t, D); // curly tail
  p.ellipse(6.8, 10.4, 5, 3.4, (_x, _y, nx, ny, fx) => (ny > 0.55 ? (fx > 4 && fx < 8 ? mud : D) : nx + ny < -0.6 ? L : P));
  const down = pose === 'graze' ? 2.6 : 0, hx = 11.8, hy = 8 + down;
  p.ellipse(hx, hy, 3.1, 3, (_x, _y, nx, ny) => (nx + ny < -0.5 ? L : P));
  p.tri(hx - 1.8, hy - 2.2, hx - 0.2, hy - 4.2, hx + 0.6, hy - 1.8, D); // ear
  p.ellipse(hx + 2.8, hy + 0.8, 1.2, 1.3, (_x, _y, nx) => (nx > 0.3 ? D : L)); // snout
  p.dot(hx + 3.2, hy + 0.4, '#8a4a44'); p.dot(hx + 3.2, hy + 1.2, '#8a4a44');
  eye(p, hx + 0.6, hy - 0.6);
}

/** A roe deer (20 × 20): russet, white rump, big ears; it watches with its head up, then bounds (f). */
function drawDeer(p: Px, f: 0 | 1, pose = 'idle') {
  const B = '#b07848', L = '#d8a878', D = '#7a5232', W = '#f6efe2', hoof = '#3a2a1e';
  const leap = pose === 'bound' ? 1 : 0;
  if (leap) {
    for (const [x0, x1, y1] of [[5.4, 1.4, 14.6], [12.2, 17, 12.6]] as const) { p.line(x0, 11.2, x1, y1, B, 1.6); p.ellipse(x1, y1 + 0.3, 0.8, 0.5, hoof); } // legs stretched fore and aft
  } else legs4(p, 5.6, 12.2, 13.4, 4.6, 1.5, B, hoof, f);
  const lift = leap ? -2.5 : 0;
  p.ellipse(4, 10.6 + lift, 1.6, 1.8, W); // the white rump
  p.ellipse(8.8, 11.4 + lift, 5.6, 3, (_x, _y, nx, ny) => (ny > 0.5 ? L : nx + ny < -0.6 ? shade(B, 0.18) : B));
  p.line(13, 10 + lift, 14.6, 6 + lift, B, 2.6); // neck
  const hx = 15.4, hy = 5.4 + lift;
  for (const [dx, lean] of [[-1.6, -1.4], [-0.4, -0.4]] as const) p.ellipse(hx + dx + lean * 0.5, hy - 2.4, 0.9, 1.7, dx < -1 ? D : B); // ears
  p.ellipse(hx, hy, 2.8, 2.5, (_x, _y, nx, ny) => (nx + ny < -0.5 ? shade(B, 0.2) : B));
  p.ellipse(hx + 2.4, hy + 1, 1.2, 1, L); p.dot(hx + 3.2, hy + 0.8, '#1e1612');
  eye(p, hx + 0.6, hy - 0.4);
}

/** A red squirrel: a small russet body under a huge curled tail, ear tufts, sitting up. */
function drawSquirrel(p: Px, f: 0 | 1, pose = 'idle') {
  const R = '#c8642e', L = '#e8a060', D = '#8a3e1c', W = '#f6e8d0';
  const run = pose !== 'sit' && f ? 1 : 0;
  for (let t = 0; t <= 1; t += 0.03) { // the tail: a curl up over the back
    const a = t * 3.6, r = 4.2 - t * 1.8;
    p.ellipse(5 - Math.sin(a) * r * 0.8 - run, 11 - t * 6 - Math.cos(a) * 0.6, 1.8 - t * 0.6, 1.6 - t * 0.5, t > 0.85 ? L : R);
  }
  p.ellipse(8.4, 12, 2.8, 2.8, (_x, _y, nx, ny) => (nx > 0.2 && ny > -0.2 ? W : nx + ny < -0.5 ? L : R));
  p.ellipse(7.4 + run, 14.6, 1.4, 0.6, D); p.ellipse(10 - run * 0.5, 14.4, 0.8, 0.6, R);
  p.ellipse(10.4, 8.4, 2.6, 2.4, (_x, _y, nx, ny) => (nx + ny < -0.5 ? L : R)); // head
  p.tri(8.6, 6.6, 9, 4, 10.2, 6.2, R); p.line(9, 4.4, 8.8, 3.4, D, 0.5); // ear and tuft
  p.ellipse(12.6, 9, 0.5, 0.4, '#3a2218');
  eye(p, 11, 8);
}

/** A robin: a round brown bird with an orange breast; hops on the ground, wings out when it flies. */
function drawRobin(p: Px, f: 0 | 1, pose = 'idle') {
  const B = '#8a6a4a', O = '#f07a3a', W = '#f4ecdc', L = '#3a2a1e';
  const fly = pose === 'fly', lift = fly ? -3 : f ? -0.6 : 0;
  if (!fly) for (const x of [7.4, 8.8]) p.line(x, 13 + lift, x, 14.6, L, 0.4);
  p.tri(3, 10 + lift, 5.6, 9.6 + lift, 5, 11.6 + lift, B); // tail
  p.ellipse(8, 11 + lift, 3.2, 2.6, (_x, _y, nx, ny) => (ny > 0.5 ? W : nx > 0.1 && ny > -0.4 ? O : B));
  if (fly) { const up = f ? -3.6 : 2; p.tri(6, 9.6 + lift, 9.6, 9.6 + lift, 7, 9.6 + lift + up, shade(B, -0.1)); }
  else p.ellipse(7.2, 10.6 + lift, 1.8, 1.3, shade(B, -0.08));
  p.ellipse(10.4, 8.6 + lift, 2.2, 2.1, (_x, _y, nx, ny) => (nx > 0.2 && ny > -0.1 ? O : B));
  p.tri(12.4, 8.2 + lift, 13.8, 8.7 + lift, 12.4, 9.2 + lift, L);
  eye(p, 11, 8.1 + lift);
}

/** A pigeon: plump and grey with a green-purple sheen on the neck; it pecks (f) and flaps off. */
function drawPigeon(p: Px, f: 0 | 1, pose = 'idle') {
  const G = '#9aa0ac', L = '#c4c8d0', D = '#6a7080', sheen = '#6aa088', pink = '#d88a8a';
  const fly = pose === 'fly', lift = fly ? -3 : 0, peck = !fly && f ? 1.6 : 0;
  if (!fly) for (const x of [7, 8.6]) p.line(x, 13, x, 14.8, pink, 0.5);
  p.tri(2.4, 10.6 + lift, 5, 10 + lift, 4.6, 12.2 + lift, D);
  p.ellipse(7.6, 11 + lift, 3.6, 2.6, (_x, _y, nx, ny) => (ny > 0.5 ? D : nx + ny < -0.6 ? L : G));
  if (fly) { const up = f ? -4 : 2.4; p.tri(5.4, 9.8 + lift, 10, 9.8 + lift, 7, 9.8 + lift + up, L); }
  else { p.ellipse(6.8, 10.6, 2.2, 1.4, L); p.line(5.4, 11.2, 7.4, 11.6, D, 0.5); }
  const hx = 10.6, hy = 8.4 + lift + peck;
  p.ellipse(hx - 0.6, hy + 1.2, 1.6, 1.4, sheen); // the neck
  p.ellipse(hx, hy, 2, 1.9, (_x, _y, nx, ny) => (nx + ny < -0.4 ? L : G));
  p.tri(hx + 1.8, hy, hx + 3, hy + 0.5, hx + 1.8, hy + 0.9, '#3a3438');
  eye(p, hx + 0.4, hy - 0.4);
}

/** A duck (a mallard drake): green head, white collar, grey body; swimming, it sits low with a ripple. */
function drawDuck(p: Px, f: 0 | 1, pose = 'idle') {
  const G = '#3e8a5a', GL = '#6ab07a', Wc = '#f4f0e4', B = '#b8b0a4', BR = '#8a5a3e', Y = '#f0b03a', blue = '#4a6ad0';
  const swim = pose === 'swim', bob = swim && f ? 0.4 : 0, by = swim ? 11.4 + bob : 10.4;
  if (!swim) for (const x of [7, 8.6]) { p.line(x, 12.6, x + (f ? (x < 8 ? -0.5 : 0.5) : 0), 14.8, Y, 0.6); p.ellipse(x + 0.4, 15, 0.9, 0.4, Y); }
  p.tri(2.2, 8.8 + (by - 10.4), 4.6, 9.6 + (by - 10.4), 4, 11 + (by - 10.4), '#2a2a2e'); // tail curl
  p.ellipse(7.6, by, 4.6, 2.6, (_x, _y, nx, ny) => (nx > 0.55 ? BR : ny > 0.45 ? shade(B, -0.1) : nx + ny < -0.6 ? '#d8d2c8' : B));
  p.ellipse(6.6, by - 0.4, 2.6, 1.2, (_x, _y, nx) => (nx > 0.3 ? blue : '#9a9288')); // wing with its blue patch
  p.line(10.4, by - 2, 10.8, by - 0.6, Wc, 0.6); // collar
  p.ellipse(11.2, by - 4, 2.4, 2.2, (_x, _y, nx, ny) => (nx + ny < -0.4 ? GL : G));
  p.ellipse(13.6, by - 3.4, 1.4, 0.7, Y);
  eye(p, 11.8, by - 4.4);
  if (swim) { p.line(2.4, by + 2.4, 13, by + 2.4, '#bfe4ee', 0.6); p.line(1.4 + bob * 2, by + 3.2, 3.6 + bob * 2, by + 3.2, '#e8f8fc', 0.5); }
}

/** A duckling: a tiny yellow ball of fluff that paddles after its mother. */
function drawDuckling(p: Px, f: 0 | 1, pose = 'idle') {
  const Y = '#f8dc5a', L = '#fcf0a8', D = '#d8b03a', O = '#f09a3a';
  const swim = pose === 'swim', by = swim ? 12.4 + (f ? 0.3 : 0) : 11.6;
  if (!swim) for (const x of [7.4, 8.6]) p.line(x, 13, x, 14.6, O, 0.5);
  p.ellipse(7.8, by, 2.6, 1.9, (_x, _y, nx, ny) => (ny > 0.4 ? D : nx + ny < -0.5 ? L : Y));
  p.ellipse(9.8, by - 2.4, 1.8, 1.7, (_x, _y, nx, ny) => (nx + ny < -0.4 ? L : Y));
  p.ellipse(11.6, by - 2, 0.8, 0.45, O);
  p.dot(10.2, by - 2.8, '#1e1612');
  if (swim) p.line(4.6, by + 1.8, 11, by + 1.8, '#bfe4ee', 0.5);
}

/** A grey heron (16 × 24): tall and still on long legs in the shallows; wings wide when it flies. */
function drawHeron(p: Px, f: 0 | 1, pose = 'idle') {
  const G = '#9aa4ac', L = '#d8dee2', D = '#5a646e', K2 = '#2a2e34', Y = '#e8c04a';
  if (pose === 'fly') {
    const up = f ? -5 : 3;
    p.tri(3, 13, 13, 13, 7, 13 + up, G); p.tri(4, 13, 12, 13, 8.6, 13 + up * 0.7, D);
    p.ellipse(8, 13.6, 3.6, 1.6, L);
    p.line(11, 13, 13, 12.6, L, 1); p.ellipse(13.4, 12.6, 1.2, 1, L); p.line(14.4, 12.6, 16, 12.8, Y, 0.5);
    p.line(4.6, 14, 0.4, 14.6, K2, 0.4);
    return;
  }
  for (const x of [7.2, 8.4]) { for (let y = 17; y < 23.4; y += 0.5) p.dot(x + (f ? (y - 17) * 0.06 : 0), y, '#7a7a62'); p.ellipse(x + 0.4, 23.5, 1, 0.4, '#7a7a62'); } // long, thin legs
  p.tri(3, 13.6, 6, 12, 5.4, 16.4, D); // tail plumes
  p.ellipse(7.6, 14.2, 3.4, 3.4, (_x, _y, nx, ny) => (ny > 0.5 ? L : nx < -0.2 ? D : G));
  p.line(9.4, 11.6, 10.2, 6, L, 1.2); // the neck, held up
  p.ellipse(10.6, 5, 1.6, 1.4, L);
  p.line(9.4, 4.4, 7.6, 5.6, K2, 0.5); // the black crest
  p.line(11.8, 5.2, 15.4, 5.8, Y, 0.6); // dagger bill
  p.dot(10.9, 4.7, '#1e1612');
}

/** A dragonfly: a slim blue body and four glassy wings, a blur when they beat. */
function drawDragonfly(p: Px, f: 0 | 1) {
  const B = '#3a7ad8', L = '#8ac8f0';
  for (const [y, s] of [[6.6, 1], [9.4, -1]] as const) { // four glassy wings, veined
    const dy = f ? -s * 0.8 : 0;
    p.ellipse(7.4, y + dy, 1.2, 2.2, '#e4f4fa'); p.ellipse(9.8, y + dy, 1.1, 2, '#d4ecf6');
    p.line(7.4, 8, 7.4, y + dy - s * 1.6, '#a8c8d8', 0.3);
  }
  for (let x = 2.5; x < 11; x += 0.5) p.ellipse(x, 8.1, 0.55, 0.55, Math.floor(x * 2) % 3 ? B : '#1e3a6a'); // the ringed body
  p.ellipse(11.6, 7.9, 1.3, 1.2, L);
  p.dot(12.1, 7.5, '#1e2e4a');
}

/** A shore crab: a wide red-orange shell on spindly legs, claws held up; it scuttles sideways. */
function drawCrab(p: Px, f: 0 | 1) {
  const R = '#d8603a', L = '#f08a5a', D = '#9a3a22';
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) p.line(8 + s * 2, 12 + i * 0.6, 8 + s * (4.4 + i * 0.4), 14.2 + i * 0.4 - (f && i % 2 ? 0.8 : 0), D, 0.5);
  p.ellipse(8, 11.6, 3.8, 2.2, (_x, _y, nx, ny) => (nx + ny < -0.5 ? L : ny > 0.4 ? D : R));
  for (const s of [-1, 1]) {
    p.line(8 + s * 2.6, 10.6, 8 + s * 4.2, 8.4 - (f ? 0.4 : 0), R, 0.7);
    p.ellipse(8 + s * 4.6, 7.8 - (f ? 0.4 : 0), 1.3, 1, (_x, _y, nx, ny) => (nx + ny < -0.3 ? L : R));
  }
  for (const x of [7, 9]) { p.line(x, 10, x, 8.6, D, 0.4); p.ellipse(x, 8.4, 0.5, 0.5, '#1e1612'); }
}

/** An oystercatcher: black above, white below, a long orange bill and pink legs. */
function drawOystercatcher(p: Px, f: 0 | 1, pose = 'idle') {
  const K2 = '#2a2628', W = '#f6f4ee', O = '#f0702a', P = '#e8a0a0';
  const fly = pose === 'fly', lift = fly ? -3 : 0;
  if (!fly) for (const [x, d] of (f ? [[7, -0.6], [8.6, 0.6]] : [[7.2, 0], [8.4, 0]]) as [number, number][]) p.line(x, 12.4, x + d, 15, P, 0.5);
  p.ellipse(7.6, 10.6 + lift, 3.6, 2.4, (_x, _y, _nx, ny) => (ny > 0.15 ? W : K2));
  if (fly) { const up = f ? -4 : 2.4; p.tri(5, 9.4 + lift, 10, 9.4 + lift, 7, 9.4 + lift + up, K2); p.line(5.4, 9.4 + lift + up * 0.4, 9.4, 9.4 + lift, W, 0.5); }
  p.ellipse(10.8, 7.6 + lift, 2, 1.9, K2);
  p.line(12.4, 7.8 + lift, 15.6, 8.6 + lift, O, 0.7);
  p.ellipse(11.2, 7.2 + lift, 0.6, 0.6, '#e83a2a'); p.dot(11.1, 7.1 + lift, '#1e1612');
}

/** A grey seal (24 × 14) lolling on the rocks; it lifts its head to bark (f). */
function drawSeal(p: Px, f: 0 | 1) {
  const G = '#8a9098', L = '#b4bac0', D = '#5e646c', spot = '#6e747c';
  p.tri(1, 9, 4, 10.4, 1.6, 12.6, D); p.tri(1.4, 11.6, 4, 10.8, 2.6, 13.4, G); // tail flippers
  p.ellipse(10, 10.6, 8.4, 2.9, (_x, _y, nx, ny, fx, fy) => (ny > 0.5 ? D : nx + ny < -0.6 ? L : (Math.floor(fx * 0.9) * 5 + Math.floor(fy * 0.9) * 3) % 9 === 0 ? spot : G));
  p.ellipse(13, 12.8, 1.8, 0.7, D); // fore flipper
  const lift = f ? -3 : 0, hx = 18.6, hy = 8.6 + lift;
  if (f) p.line(16.4, 9.6, 18, 7, G, 3);
  p.ellipse(hx, hy, 3, 2.7, (_x, _y, nx, ny) => (nx + ny < -0.4 ? L : G));
  p.ellipse(hx + 2.4, hy + 0.8, 1.3, 1.1, L); p.dot(hx + 3.3, hy + 0.3, '#2a2a2e');
  for (const dy of [0.6, 1.3]) p.line(hx + 2.8, hy + dy, hx + 4.4, hy + dy + 0.3, '#e8e8e8', 0.3); // whiskers
  eye(p, hx + 0.8, hy - 0.6);
  if (f) p.ellipse(hx + 3, hy + 2, 0.7, 0.5, '#5a2a2a'); // barking
}

/** Each creature's drawing; a boss's also takes a pose (its attacks' `anim`, plus `melee`, `call` and `dazed`). */
const CREATURES: Record<CreatureKind, (p: Px, f: 0 | 1, pose?: string) => void> = {
  rat: drawRat, chicken: drawChicken, goat: drawGoat, gull: drawGull, cow: drawCow, rat_king: drawRatKing, frog: drawFrog, dummy: drawDummy,
  dog: drawDog, cat: drawCat('#d88a44', '#a85a28', '#6aa84a'), cat_black: drawCat('#3a3438', '#2a2428', '#e8c040'),
  horse: drawHorse('#8a5232', '#2e2420', '#3a5a8a'), horse_grey: drawHorse('#c8c4bc', '#f0ece4', '#8a3a3a'),
  rabbit: drawRabbit, butterfly: drawButterfly, bee: drawBee, sheep: drawSheep, pig: drawPig, deer: drawDeer, squirrel: drawSquirrel,
  robin: drawRobin, pigeon: drawPigeon, duck: drawDuck, duckling: drawDuckling, heron: drawHeron, dragonfly: drawDragonfly,
  crab: drawCrab, oystercatcher: drawOystercatcher, seal: drawSeal,
};
export const CREATURE_KINDS = Object.keys(CREATURES) as CreatureKind[];
/** Creatures bigger than a tile. */
const CREATURE_SIZE: Partial<Record<CreatureKind, [number, number]>> = { rat_king: [36, 36], horse: [22, 21], horse_grey: [22, 21], deer: [20, 20], heron: [16, 24], seal: [24, 14] };

/** A creature's sprite size in logical pixels (most are one tile). */
export function creatureSize(kind: string): [number, number] {
  return CREATURE_SIZE[kind as CreatureKind] ?? [16, 16];
}

/** Empty rows above a creature's head when it stands still (room to rear up into), so its health bar sits just above it. */
const CREATURE_TOP: Partial<Record<CreatureKind, number>> = { rat_king: 1 };
export function creatureTop(kind: string): number {
  return CREATURE_TOP[kind as CreatureKind] ?? 0;
}

export function creature(kind: CreatureKind, facing: 'down' | 'up' | 'left' | 'right', frame: 0 | 1, pose = 'idle'): HTMLCanvasElement {
  const left = facing === 'left';
  return cached(`cr|${kind}|${frame}|${left}|${pose}`, () => {
    const [w, h] = CREATURE_SIZE[kind] ?? [16, 16];
    const p = new Px(w, h, K);
    CREATURES[kind](p, frame, pose);
    p.light(0.14, 0.14);
    p.softOutline(0.62);
    const c = p.done();
    return left ? mirror(c) : c;
  });
}

// ───────────────────────────── scenery ─────────────────────────────

/**
 * Painterly foliage clump: five tones by light direction (upper-left sun), broken up by 2x2 leaf
 * clusters so the edges between tones look like leaves rather than bands.
 */
function foliage(p: Px, bx: number, by: number, rx: number, ry: number, leaves: string[], seed: number) {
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

function treeSprite(leaves: string[], w: number, h: number, seed: number, fruit?: string): HTMLCanvasElement {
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

const LEAF_WARM = ['#3f6a30', '#5a8a3a', '#7aa848', '#a2c45a', '#d0e07e'];
/** Cherry blossom: the same five tones, shadow to sunlit, in pink. */
const BLOSSOM = ['#b8607a', '#d882a0', '#eca4bc', '#f6c4d4', '#fde4ec'];
const LEAF_PINE = ['#1d4436', '#2a5a42', '#3a7050', '#56885c', '#7aa274'];
const LEAF_BIRCH = ['#4e7e2e', '#6e9e38', '#90ba46', '#b4d25e', '#dcea8c'];
const LEAF_ALDER = ['#24442e', '#34603a', '#4a7c42', '#6e9a52', '#9cbc70'];

/** A pine: a short trunk under stacked, drooping tiers of needles, darker below. */
function pineSprite(w: number, h: number, seed: number): HTMLCanvasElement {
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
function birchSprite(w: number, h: number, seed: number): HTMLCanvasElement {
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
function boulderSprite(seed: number): HTMLCanvasElement {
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
function pebblesSprite(seed: number): HTMLCanvasElement {
  const p = new Px(16, 16, K);
  for (let i = 0; i < 4; i++) {
    const x = 3 + hash2(i, 0, seed) * 10, y = 4 + hash2(i, 1, seed) * 9, r = 0.9 + hash2(i, 2, seed) * 1.2;
    p.ellipse(x, y, r, r * 0.7, (_x, _y, nx, ny) => (nx + ny < -0.3 ? C.rock[2] : nx + ny > 0.6 ? C.rock[0] : C.rock[1]));
  }
  return p.done();
}

/** Reeds and bulrushes for river banks and the bog. */
function reedsSprite(seed: number): HTMLCanvasElement {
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
function shrubSprite(seed: number, flowers: string | null): HTMLCanvasElement {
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
function logSprite(): HTMLCanvasElement {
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
function mushroomsSprite(seed: number): HTMLCanvasElement {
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
function tallGrassSprite(seed: number): HTMLCanvasElement {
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
function clumpSprite(kinds: string, seed: number): HTMLCanvasElement {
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
function withFoot(base: HTMLCanvasElement, kinds: string, seed: number): HTMLCanvasElement {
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

function bushSprite(kind: 'herb' | 'berry' | 'empty'): HTMLCanvasElement {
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

function rockSprite(ore: string | null, seed: number, small = false): HTMLCanvasElement {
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

function stumpSprite(): HTMLCanvasElement {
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

function steppingStones(): HTMLCanvasElement {
  const p = new Px(16, 16, K);
  for (const [x, y, r] of [[4, 5, 3], [11, 8, 3.2], [5, 12, 2.8]] as const) {
    p.ellipse(x, y, r, r * 0.7, (_x, _y, nx, ny) => (-nx - ny > 0.6 ? C.stone[2] : ny > 0.3 ? C.stone[3] : C.stone[0]));
    p.set(x - 1, y - 1, '#a8c868');
  }
  p.light(0.16, 0.16);
  p.softOutline(0.5);
  return p.done();
}

function rangeSprite(): HTMLCanvasElement {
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
function furnaceSprite(): HTMLCanvasElement {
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

function anvilSprite(): HTMLCanvasElement {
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

function tanningRackSprite(): HTMLCanvasElement {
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

function archeryTarget(): HTMLCanvasElement {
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

function bankSprite(): HTMLCanvasElement {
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

function shrineSprite(): HTMLCanvasElement {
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

function wreckSprite(): HTMLCanvasElement {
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

function barrelSprite(): HTMLCanvasElement {
  const p = new Px(16, 16, K);
  p.ellipse(8, 10, 5, 5.5, (x) => (x < 6 ? C.plank[2] : x > 10 ? C.plank[1] : C.plank[0]));
  p.rect(3, 7, 10, 1, '#7a6e62');
  p.rect(3, 12, 10, 1, '#7a6e62');
  p.ellipse(8, 5.5, 4, 1.5, C.plank[2]);
  p.light(0.16, 0.16);
  p.softOutline(0.55);
  return p.done();
}

function crateSprite(): HTMLCanvasElement {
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
function barrelAt(p: Px, cx: number, by: number, r = 4.6): void {
  const h = r * 1.15;
  p.ellipse(cx, by - h, r, h, (x) => (x < cx - r * 0.4 ? C.plank[2] : x > cx + r * 0.4 ? C.plank[1] : C.plank[0]));
  p.rect(cx - r + 0.4, by - h * 1.55, r * 2 - 0.8, 0.9, '#7a6e62');
  p.rect(cx - r + 0.4, by - h * 0.45, r * 2 - 0.8, 0.9, '#7a6e62');
  p.ellipse(cx, by - h * 1.9, r * 0.8, 1.3, C.plank[2]);
  p.ellipse(cx, by - h * 1.9, r * 0.5, 0.7, C.plank[1]);
}

/** One crate drawn into a group sprite: top-left (x, y), size s. */
function crateAt(p: Px, x: number, y: number, s: number): void {
  p.rect(x, y, s, s, C.plank[0]);
  p.rect(x, y, s, 1.6, C.plank[2]);
  p.rect(x + s - 1.6, y, 1.6, s, C.plank[1]);
  p.line(x + 1, y + 2.6, x + s - 2.4, y + s - 0.6, C.plank[1]);
  p.rect(x, y + s / 2 + 0.6, s - 1.6, 0.9, C.plank[1]);
}

/** Three barrels huddled together: two at the back, one in front. */
function barrelsSprite(): HTMLCanvasElement {
  const p = new Px(20, 18, K);
  barrelAt(p, 6, 12.5); barrelAt(p, 14, 12); barrelAt(p, 10, 17.5);
  p.light(0.16, 0.16);
  p.softOutline(0.55);
  return p.done();
}

/** Crates stacked as they came off the cart: two on the ground, one on top. */
function cratesSprite(): HTMLCanvasElement {
  const p = new Px(20, 20, K);
  crateAt(p, 1, 10, 9); crateAt(p, 10, 11, 8.5); crateAt(p, 5, 2.5, 8.5);
  p.light(0.16, 0.16);
  p.softOutline(0.55);
  return p.done();
}

/** A pile of goods waiting to be carried in: crates, a keg and a sack. */
function goodsSprite(): HTMLCanvasElement {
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
function trapdoorSprite(): HTMLCanvasElement {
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
function ladderSprite(): HTMLCanvasElement {
  const p = new Px(16, 24, K);
  p.rect(3, 0, 10, 3, '#f4e2b0'); // light from the open hatch
  p.rect(3, 2.4, 10, 0.6, '#d8c08a');
  for (const x of [4, 11]) { p.rect(x, 0.5, 1.6, 23, C.plank[1]); p.rect(x, 0.5, 0.6, 23, C.plank[2]); }
  for (let y = 4; y < 23; y += 3.2) { p.rect(5.6, y, 5.4, 1.2, C.plank[0]); p.rect(5.6, y + 0.9, 5.4, 0.3, C.plank[1]); }
  p.light(0.14, 0.16);
  p.softOutline(0.55);
  return p.done();
}

function gravestoneSprite(): HTMLCanvasElement {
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
function doorSprite(orient: 'h' | 'v', open: boolean): HTMLCanvasElement {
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

// ───────────────────────────── furniture (house interiors) ─────────────────────────────

/** A woven rug, `w` × `h` tiles, drawn flat on the floor (top-left on its tile). */
function rugSprite(w: number, h: number, base: string, trim: string, motif: string): HTMLCanvasElement {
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
function bedSprite(quilt: string): HTMLCanvasElement {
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
function bookshelfSprite(): HTMLCanvasElement {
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

/** A small table with a cloth, a mug and a candle. */
function tableSprite(): HTMLCanvasElement {
  const p = new Px(16, 16, K);
  p.rect(3, 9, 2, 6, C.plank[1]); p.rect(11, 9, 2, 6, C.plank[1]); // legs
  p.rect(1, 5, 14, 5, C.plank[0]);
  p.rect(1, 5, 14, 1, C.plank[2]);
  p.rect(4, 5, 8, 6, '#e8dcc0'); // cloth
  p.rect(4, 10, 8, 1, '#c8b890');
  p.rect(5, 3, 3, 3, '#b07848'); p.dot(15, 8, '#b07848'); // mug and handle
  p.rect(10, 2, 1.5, 4, '#f6eed8'); p.dot(21, 3, '#ffd060'); // candle and flame
  p.light(0.14, 0.16);
  p.softOutline(0.5);
  return p.done();
}

function chairSprite(): HTMLCanvasElement {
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
function cupboardSprite(): HTMLCanvasElement {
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

function pottedPlantSprite(): HTMLCanvasElement {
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
function netPileSprite(): HTMLCanvasElement {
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
function snaggedPotSprite(): HTMLCanvasElement {
  const p = new Px(16, 16, K);
  drawPot(p, 8, 10, 0.95);
  for (let t = 0; t <= 1; t += 0.03) p.dot(1 + t * 14, 6 + Math.sin(t * 9) * 1.6 + t * 4, '#d8c8a0'); // rope
  for (const [x, y] of [[3, 13], [12, 12], [6, 7], [11, 6]] as const) { p.line(x, y, x - 1, y - 2.5, '#4a7a4a', 0.7); p.line(x, y, x + 1, y - 2, '#5a9a5a', 0.6); } // weed
  p.light(0.14, 0.16);
  p.softOutline(0.55);
  return p.done();
}

/** A wooden signpost with two arrow boards. */
function signpostSprite(): HTMLCanvasElement {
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
function coldLampSprite(): HTMLCanvasElement {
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
function stallSprite(awning: string, goods: string[]): HTMLCanvasElement {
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
function altarSprite(): HTMLCanvasElement {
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
function windmillSprite(turn = 0): HTMLCanvasElement {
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
function wheatSprite(cut: boolean, blight = false): HTMLCanvasElement {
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
function tombstoneSprite(): HTMLCanvasElement {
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
function sewerGrateSprite(): HTMLCanvasElement {
  const p = new Px(16, 16, K);
  p.rect(2, 2, 12, 12, '#5a5a58'); p.rect(3, 3, 10, 10, '#1e1a18');
  for (let x = 4; x < 13; x += 2) p.rect(x, 3, 0.8, 10, '#8a6a4a');
  p.softOutline(0.4);
  return p.done();
}

/** A barred wooden gate between two posts. */
function gateSprite(): HTMLCanvasElement {
  const p = new Px(16, 20, K);
  for (const x of [1, 13]) { p.rect(x, 3, 2.5, 16, C.trunkDark); p.rect(x, 3, 2.5, 1.5, C.trunk); }
  for (const y of [7, 11, 15]) p.rect(3, y, 10, 1.6, C.plank[0]);
  p.line(3.5, 16, 12.5, 7.5, C.plank[1], 1.2);
  p.light(0.14, 0.16);
  p.softOutline(0.55);
  return p.done();
}

/** A stone well with a little roof and a bucket. */
function wellSprite(): HTMLCanvasElement {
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

// ───────────────────────────── the Brindlewick Sewers ─────────────────────────────

/** Iron rungs up the sewer wall, with a little daylight through the grate above. */
function sewerLadderSprite(): HTMLCanvasElement {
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
function sewerWaterSprite(): HTMLCanvasElement {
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
function valveSprite(): HTMLCanvasElement {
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
function sewerPipeSprite(): HTMLCanvasElement {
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
function sluiceSprite(): HTMLCanvasElement {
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
function sluiceOpenSprite(): HTMLCanvasElement {
  const p = new Px(16, 16, K);
  p.rect(0, 0, 16, 1.6, '#5e5a54'); p.rect(0, 1.2, 16, 0.6, '#3e3a36');
  p.ellipse(8, 9, 5, 2.4, '#454a36'); p.line(6, 9, 9, 9, '#5a6046', 0.4);
  p.softOutline(0.3);
  return p.done();
}

/** Grisk's throne: a heap of spoons, buckles, a teapot and string, crowned with a cushion. */
function junkThroneSprite(): HTMLCanvasElement {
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
function bonePileSprite(): HTMLCanvasElement {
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
function candleBenchSprite(): HTMLCanvasElement {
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
function signalPostSprite(glow: string | null): HTMLCanvasElement {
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
function oldLampSprite(lit: boolean): HTMLCanvasElement {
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
function bowedWheatSprite(tied: boolean): HTMLCanvasElement {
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
function scorchedSlateSprite(): HTMLCanvasElement {
  const p = new Px(16, 12, K);
  p.ellipse(8, 7.5, 6.5, 3.6, (_x, _y, nx, ny) => (nx + ny < -0.5 ? '#9aa0a8' : '#6e747c'));
  p.ellipse(8, 7.4, 2.2, 1.8, '#2a2624');
  for (let x = 2.8; x <= 5.4; x += 0.2) p.dot(x, 7.4 + Math.sin(x * 2.4) * 0.8, '#7ae0c8'); // a wave
  for (let t = 0; t <= 1; t += 0.05) p.dot(11 + Math.cos(t * 5) * t * 1.6, 7.4 + Math.sin(t * 5) * t * 1.6, '#7ae0c8'); // a curl
  p.softOutline(0.5);
  return p.done();
}

/** Pell's contract board: a cork board on two legs, pinned with notes and a drawing of a rat. */
function contractBoardSprite(): HTMLCanvasElement {
  const p = new Px(16, 20, K);
  for (const x of [3, 12]) p.rect(x, 8, 1.4, 11, C.trunkDark);
  p.rect(1.5, 2, 13, 10, C.plank[1]); p.rect(2.5, 3, 11, 8, '#c8a070');
  for (const [x, y, w, hh] of [[3.5, 4, 4, 3], [8.5, 3.6, 4, 4], [5, 7.6, 4.5, 2.6]] as const) { p.rect(x, y, w, hh, '#f4ecd8'); p.dot(x + w / 2, y + 0.3, '#c8402e'); }
  p.ellipse(10.5, 5.6, 1.2, 0.8, '#8a7a6e'); p.line(9.3, 5.8, 8.8, 6.6, '#8a7a6e', 0.3); // the rat drawing
  p.light(0.14, 0.16);
  p.softOutline(0.55);
  return p.done();
}

// ───────────────────────────── the River Road country (S11a) ─────────────────────────────

/** A laid hedgerow of hawthorn and hazel: a dense, lumpy green bank with blossom or haws. */
function hedgeSprite(seed: number, bloom: string): HTMLCanvasElement {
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
function samphireSprite(): HTMLCanvasElement {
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
function beehiveSprite(): HTMLCanvasElement {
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
function washingLineSprite(flap = 0): HTMLCanvasElement {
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
function hayBaleSprite(): HTMLCanvasElement {
  const p = new Px(16, 16, K);
  p.ellipse(8, 9.5, 6.5, 5.5, (_x, _y, nx, ny) => (nx + ny < -0.6 ? '#f2dc8c' : ny > 0.5 ? '#b8963e' : '#dcbc62'));
  for (let i = 0; i < 6; i++) p.line(3 + i * 2, 6 + (i % 2), 4 + i * 2, 13 - (i % 2), '#c8a44a', 0.35);
  p.rect(2, 8.5, 12, 0.7, '#8a6a3a');
  p.softOutline(0.5);
  return p.done();
}

/** A scarecrow in a patched coat and straw hat, arms out. */
function scarecrowSprite(): HTMLCanvasElement {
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
function milestoneSprite(): HTMLCanvasElement {
  const p = new Px(16, 18, K);
  p.rect(4, 6, 8, 11, '#c8c2b2'); p.ellipse(8, 6, 4, 3, '#c8c2b2'); p.rect(10, 6, 2, 11, '#a8a294');
  for (const y of [8, 10.5, 13]) p.line(5.5, y, 9.5, y, '#8a8478', 0.5);
  p.ellipse(5, 16, 2, 1, '#7aa04e');
  p.ellipse(8, 17.2, 5.5, 0.9, '#6a8a4a');
  p.light(0.14, 0.16);
  p.softOutline(0.5);
  return p.done();
}

/** A plank bench on two stones. */
function benchSprite(): HTMLCanvasElement {
  const p = new Px(16, 12, K);
  for (const x of [2.5, 10.5]) p.rect(x, 6, 3, 5, C.stone[1]);
  p.rect(1, 4.5, 14, 2, C.plank[0]); p.rect(1, 6, 14, 0.8, C.plank[1]);
  p.light(0.14, 0.16);
  p.softOutline(0.5);
  return p.done();
}

/** A long wicker eel trap on a stake, half in the water. */
function eelTrapSprite(): HTMLCanvasElement {
  const p = new Px(16, 14, K);
  p.rect(12, 1, 1.2, 11, C.trunkDark);
  p.ellipse(7, 8, 6, 2.6, (_x, _y, nx) => (Math.abs(Math.sin(nx * 8)) < 0.25 ? '#8a6a3a' : '#c8a060'));
  p.ellipse(1.8, 8, 1, 1.6, '#3a2a1a');
  p.rect(0, 9.6, 16, 0.6, '#9ac8d8');
  p.softOutline(0.45);
  return p.done();
}

/** A weeping willow: a stout trunk under a fall of long, trailing green strands. */
function willowSprite(): HTMLCanvasElement {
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
function gatePierSprite(): HTMLCanvasElement {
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

// ───────────────────────────── town life (S11 polish) ─────────────────────────────

/** An iron street lamp: a fluted post, a lantern with warm glass, a little roof. */
function streetLampSprite(): HTMLCanvasElement {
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
function townBenchSprite(): HTMLCanvasElement {
  const p = new Px(18, 14, K);
  for (const x of [2, 14]) { p.rect(x, 5, 1.4, 8, '#3a3c44'); p.ellipse(x + 0.7, 12.8, 1.2, 0.5, '#3a3c44'); }
  for (const y of [2, 4]) p.rect(1, y, 16, 1.4, C.plank[0]);
  for (const y of [7.4, 8.8]) p.rect(1, y, 16, 1.2, y < 8 ? C.plank[2] : C.plank[1]);
  p.light(0.14, 0.16);
  p.softOutline(0.5);
  return p.done();
}

/** A two-wheeled cart, its shafts resting on the ground: loaded with goods, or with hay. */
function cartSprite(load: 'goods' | 'hay'): HTMLCanvasElement {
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
function hitchingRailSprite(): HTMLCanvasElement {
  const p = new Px(16, 14, K);
  for (const x of [2, 12.5]) p.rect(x, 4, 1.6, 9, C.trunkDark);
  p.rect(1, 5, 14, 1.4, C.trunk); p.line(8, 6.4, 8.4, 9, '#8a6a3a', 0.4);
  p.light(0.14, 0.16);
  p.softOutline(0.5);
  return p.done();
}

/** A stone water trough, brimming. */
function troughSprite(): HTMLCanvasElement {
  const p = new Px(18, 12, K);
  p.rect(1, 4, 16, 7, C.stone[1]); p.rect(1, 4, 16, 1.2, C.stone[0]); p.rect(14.5, 4, 2.5, 7, C.stone[2]);
  p.rect(2.2, 4.4, 13.4, 2, '#5a8aa8'); p.rect(3, 4.6, 5, 0.6, '#a8d0e0');
  p.ellipse(9, 11.4, 8, 0.8, '#4a6a3a');
  p.light(0.14, 0.16);
  p.softOutline(0.5);
  return p.done();
}

/** Sacks of grain or flour, slumped against each other. */
function sacksSprite(): HTMLCanvasElement {
  const p = new Px(16, 14, K);
  for (const [x, y, r, c] of [[5, 9, 3.6, '#c8b088'], [11, 9.4, 3.4, '#b89c74'], [8, 5.6, 3, '#d8c49c']] as [number, number, number, string][]) {
    p.ellipse(x, y, r, r * 1.05, (_x, _y, nx, ny) => (nx + ny < -0.5 ? shade(c, 0.12) : ny > 0.5 ? shade(c, -0.2) : c));
    p.ellipse(x, y - r * 0.9, 1.2, 0.6, shade(c, -0.25));
  }
  p.softOutline(0.5);
  return p.done();
}

/** A stack of split logs under a scrap of roof. */
function firewoodSprite(): HTMLCanvasElement {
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
function litterSprite(seed: number): HTMLCanvasElement {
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
function strawSprite(): HTMLCanvasElement {
  const p = new Px(16, 16, K);
  for (let i = 0; i < 26; i++) {
    const x = 2 + hash2(i, 5, 84) * 12, y = 3 + hash2(i, 6, 84) * 11, a = hash2(i, 7, 84) * Math.PI;
    p.line(x, y, x + Math.cos(a) * 2, y + Math.sin(a) * 0.8, hash2(i, 8, 84) > 0.5 ? '#e0c46a' : '#c8a44a', 0.35);
  }
  return p.done();
}

/** Hollyhocks: tall cottage-garden spires of blooms against a wall. */
function hollyhockSprite(bloom: string): HTMLCanvasElement {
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
function lavenderSprite(): HTMLCanvasElement {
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
function roseBushSprite(bloom: string): HTMLCanvasElement {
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
function planterSprite(): HTMLCanvasElement {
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
function fieldGateSprite(): HTMLCanvasElement {
  const p = new Px(16, 18, K);
  p.rect(1, 2, 2.4, 15, C.trunkDark); p.rect(1, 2, 2.4, 1.2, C.trunk);
  for (const y of [5, 8, 11, 14]) p.line(3.4, y, 9, y - 3, C.plank[0], 1);
  p.line(3.4, 14, 9, 2, C.plank[1], 0.9); p.line(9, 2, 9, 11, C.plank[1], 1);
  p.light(0.14, 0.16);
  p.softOutline(0.5);
  return p.done();
}

/** A white garden gate, ajar. */
function gardenGateSprite(): HTMLCanvasElement {
  const p = new Px(16, 14, K);
  p.rect(1, 2, 2, 11, '#e8e2d4');
  for (let i = 0; i < 4; i++) { const x = 4 + i * 2.2; p.rect(x, 4 + i * 0.6, 1.4, 8, '#f4f0e6'); p.tri(x, 4 + i * 0.6, x + 1.4, 4 + i * 0.6, x + 0.7, 3 + i * 0.6, '#f4f0e6'); }
  p.line(3, 6, 12, 8, '#d8d0c0', 0.8); p.line(3, 10.4, 12, 12.2, '#d8d0c0', 0.8);
  p.softOutline(0.5);
  return p.done();
}

/** A walkers' cairn: a rough cone of piled stones. */
function cairnSprite(): HTMLCanvasElement {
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

// ───────────────────────────── interiors (S11 polish) ─────────────────────────────

/** A back bar: a shelf of bottles and a cask over a wooden counter. */
function backBarSprite(seed: number, w = 16): HTMLCanvasElement {
  const p = new Px(w, 22, K);
  p.rect(1, 1, w - 2, 10, C.plank[1]); p.rect(1, 5, w - 2, 1, C.plank[2]); p.rect(1, 10, w - 2, 1, C.plank[2]);
  const glass = ['#4a8a5a', '#8a3a2e', '#c8a040', '#5a6aa8', '#e8e0d0'];
  for (let i = 0; i < Math.floor((w - 3) / 2.6); i++) {
    const x = 2.2 + i * 2.6, c = glass[Math.floor(hash2(i, 0, seed) * glass.length)];
    p.rect(x, 2.2, 1.6, 2.8, c); p.rect(x + 0.4, 1.4, 0.8, 1, shade(c, -0.2)); p.dot(x + 0.3, 2.8, '#ffffff');
    if (i % 2 === 0) p.ellipse(x + 1, 8.2, 1, 1.4, '#c8b070'); // mugs on the lower shelf
  }
  p.rect(0, 12, w, 9, C.plank[0]); p.rect(0, 12, w, 2, C.plank[2]); p.rect(0, 19, w, 2, C.plank[1]);
  for (let x = 5; x < w - 2; x += 5) p.rect(x, 14, 0.6, 5, C.plank[1]);
  p.light(0.14, 0.16);
  p.softOutline(0.5);
  return p.done();
}

/** A small round stool. */
function stoolSprite(): HTMLCanvasElement {
  const p = new Px(16, 14, K);
  for (const x of [5, 10]) p.rect(x, 7, 1.2, 6, C.plank[1]);
  p.ellipse(8, 6.5, 4.5, 2, (_x, _y, _nx, ny) => (ny < 0 ? C.plank[2] : C.plank[0]));
  p.softOutline(0.45);
  return p.done();
}

/** A chapel pew: a long bench with a back, seen from behind. */
function pewSprite(w = 16): HTMLCanvasElement {
  const p = new Px(w, 16, K);
  p.rect(0, 3, w, 7, C.plank[1]); p.rect(0, 3, w, 1.5, C.plank[2]); // back
  p.rect(0, 10, w, 2, C.plank[0]); // seat
  for (const x of w > 16 ? [1, w / 2 - 0.7, w - 2] : [1, 14]) p.rect(x, 12, 1.4, 3, C.trunkDark);
  p.line(0, 6.5, w, 6.5, shade(C.plank[1], -0.15), 0.4);
  p.light(0.12, 0.14);
  p.softOutline(0.45);
  return p.done();
}

/** A tall iron candle stand with three lit candles. */
function candlesSprite(): HTMLCanvasElement {
  const p = new Px(16, 22, K);
  p.ellipse(8, 9, 6, 6, '#ffe8a018');
  p.rect(7.4, 8, 1.2, 12, '#4a4038'); p.ellipse(8, 20.5, 3, 1, '#4a4038');
  p.rect(3, 8, 10, 1, '#4a4038');
  for (const x of [3.5, 8, 12.5]) {
    p.rect(x - 0.7, 4.5, 1.4, 3.5, '#f6eed8');
    p.ellipse(x, 3.4, 0.6, 1.1, '#ffd060'); p.dot(x, 3.6, '#fff8e0');
  }
  p.softOutline(0.4);
  return p.done();
}

/** A stone fireplace with a crackling fire and a kettle on the hook. */
function fireplaceSprite(): HTMLCanvasElement {
  const p = new Px(16, 20, K);
  p.rect(1, 2, 14, 17, C.stone[0]); p.rect(1, 2, 14, 2, C.stone[2]); p.rect(13, 2, 2, 17, C.stone[3]);
  for (let y = 5; y < 18; y += 3) for (let x = 1 + ((y / 3) % 2) * 2; x < 14; x += 4) p.rect(x, y, 0.5, 2.5, C.stone[1]);
  p.rect(3.5, 8, 9, 10, '#2a1e18'); p.ellipse(8, 8, 4.5, 2.2, '#2a1e18');
  p.ellipse(8, 15.5, 3.6, 2.6, '#e86a2a'); p.ellipse(8, 15.8, 2.2, 1.8, '#ffc040'); p.ellipse(8, 16.4, 1, 0.9, '#fff0b0');
  p.rect(4, 17, 8, 1, '#6a4a2e');
  p.ellipse(8, 11, 1.6, 1.3, '#3a3a40'); p.line(8, 8, 8, 9.8, '#3a3a40', 0.4); // kettle
  p.light(0.12, 0.16);
  p.softOutline(0.5);
  return p.done();
}

/** Shop shelves stocked with goods: jars and sacks, bolts of cloth, or pots. */
function shelfSprite(goods: string[], w = 16): HTMLCanvasElement {
  const p = new Px(w, 22, K);
  p.rect(1, 1, w - 2, 20, C.plank[1]); p.rect(2, 2, w - 4, 18, shade(C.plank[1], -0.25));
  for (const y of [7, 13, 19]) p.rect(1, y, w - 2, 1.2, C.plank[2]);
  if (w > 16) p.rect(w / 2 - 0.5, 2, 1, 18, C.plank[1]); // the upright between the two bays
  for (let row = 0; row < 3; row++) for (let i = 0; i < (w > 16 ? 7 : 3); i++) {
    if (w > 16 && i === 3) continue;
    const c = goods[(row * 3 + i) % goods.length], x = 3.5 + i * 4, y = 4.5 + row * 6;
    p.ellipse(x, y, 1.5, 2, (_x, _y, nx) => (nx < -0.2 ? shade(c, 0.3) : c));
  }
  p.light(0.12, 0.16);
  p.softOutline(0.5);
  return p.done();
}

/** A wooden rack of swords, a spear and an axe. */
function weaponRackSprite(): HTMLCanvasElement {
  const p = new Px(16, 22, K);
  p.rect(1, 6, 14, 1.4, C.plank[0]); p.rect(1, 16, 14, 1.4, C.plank[0]);
  for (const x of [1, 14]) p.rect(x, 4, 1.4, 17, C.plank[1]);
  for (const x of [4, 7]) { p.rect(x, 2, 1.2, 15, '#c8ccd4'); p.rect(x - 1, 14, 3.2, 1, '#8a6a3a'); p.rect(x, 15, 1.2, 3, '#5a3e2a'); }
  p.line(10.5, 1, 10.5, 19, '#8a6444', 0.8); p.tri(9.5, 3, 11.5, 3, 10.5, 0, '#c8ccd4'); // spear
  p.rect(12, 8, 1, 10, '#8a6444'); p.ellipse(12, 8.5, 1.8, 1.8, '#a8acb4'); // axe
  p.light(0.12, 0.16);
  p.softOutline(0.5);
  return p.done();
}

/** A wooden stand wearing a suit of mail and a helm. */
function armourStandSprite(): HTMLCanvasElement {
  const p = new Px(16, 24, K);
  p.rect(7.4, 14, 1.2, 8, C.plank[1]); p.rect(4, 22, 8, 1.4, C.plank[1]);
  p.rect(4, 8, 8, 8, '#9aa0a8'); p.rect(2.6, 8, 2, 3, '#b4bac2'); p.rect(11.4, 8, 2, 3, '#7a8088');
  for (let y = 9; y < 16; y += 1.5) p.line(4, y, 12, y, '#80868e', 0.3);
  p.rect(4, 14, 8, 1, '#8a5a3a');
  p.ellipse(8, 5, 3, 3, (_x, _y, nx) => (nx < 0 ? '#b4bac2' : '#7a8088')); p.rect(5, 5, 6, 0.8, '#5a6068');
  p.light(0.14, 0.16);
  p.softOutline(0.5);
  return p.done();
}

/** A table spread with a half-drawn map, a compass and a candle. */
function mapTableSprite(): HTMLCanvasElement {
  const p = new Px(16, 16, K);
  p.rect(3, 9, 2, 6, C.plank[1]); p.rect(11, 9, 2, 6, C.plank[1]);
  p.rect(1, 5, 14, 5, C.plank[0]); p.rect(1, 5, 14, 1, C.plank[2]);
  p.rect(2.5, 4, 9, 5, '#efe2c0'); p.line(3.5, 7.5, 6, 5.5, '#6a8ab0', 0.4); p.line(6, 5.5, 10, 7, '#8a6a3a', 0.4); p.dot(8, 6.2, '#c8402e');
  p.ellipse(13, 6.5, 1.3, 1.1, '#c8a040'); p.dot(13, 6.5, '#2a2018');
  p.light(0.14, 0.16);
  p.softOutline(0.5);
  return p.done();
}

/** Bunches of herbs hung upside down to dry from a rack. */
function herbRackSprite(): HTMLCanvasElement {
  const p = new Px(16, 20, K);
  for (const x of [1, 14]) p.rect(x, 2, 1.4, 17, C.plank[1]);
  p.rect(1, 3, 14, 1.2, C.plank[0]);
  const herbs = ['#6a9a4a', '#8a7aa8', '#a8b85a', '#5a8a6a'];
  herbs.forEach((c, i) => { const x = 4 + i * 2.6; p.line(x, 4, x, 6, '#c8b088', 0.3); p.tri(x - 1.2, 6, x + 1.2, 6, x, 11, c); p.dot(x, 7, shade(c, 0.3)); });
  p.rect(2, 15, 12, 3, '#a8784a'); p.ellipse(5, 15, 1.6, 1, '#6a9a4a'); p.ellipse(10, 15, 1.6, 1, '#c8a058'); // baskets
  p.softOutline(0.45);
  return p.done();
}

/** A black iron cauldron bubbling green over a small fire. */
function cauldronSprite(): HTMLCanvasElement {
  const p = new Px(16, 16, K);
  p.ellipse(8, 14, 4, 1.5, '#e8702a'); p.ellipse(8, 14.2, 2, 0.8, '#ffd060');
  p.ellipse(8, 9.5, 6, 4.5, (_x, _y, nx, ny) => (nx + ny < -0.6 ? '#5a5a62' : '#2e2e34'));
  p.ellipse(8, 6, 5.5, 1.6, '#6ae08a'); p.ellipse(8, 6, 4, 1, '#9af0a8');
  for (const [x, y] of [[6, 4], [9.5, 3], [11, 4.6]] as const) p.ellipse(x, y, 0.8, 0.8, '#c8f8c8');
  p.softOutline(0.5);
  return p.done();
}

// ── Plants by habitat (docs/10 §3) ──────────────────────────────────────────────────────────
// Small plants are patches a little bigger than a tile (24 × 24, flat, drawn centred), so a drift
// of them reads as one growth rather than single sprites; bigger ones block like shrubs.

/** Points spread over a patch's oval, the same each time for one seed. */
function patchSpots(seed: number, n: number, r: number, salt = 0): [number, number][] {
  const out: [number, number][] = [];
  for (let i = 0; i < n; i++) {
    const a = hash2(i, salt, seed) * Math.PI * 2, d = Math.sqrt(hash2(i, salt + 1, seed)) * r;
    out.push([12 + Math.cos(a) * d * 1.15, 13 + Math.sin(a) * d * 0.8]);
  }
  return out;
}

/** A few grass blades for a patch's footing. */
function patchGrass(p: Px, seed: number, n: number, tones = ['#9cc45a', '#6e9e44', '#83b04e']) {
  for (const [i, [x, y]] of patchSpots(seed, n, 8, 50).entries()) {
    const top = y - 3 - hash2(i, 52, seed) * 3, lean = (hash2(i, 53, seed) - 0.5) * 2.5;
    p.line(x, y + 1.5, x + lean, top, tones[i % tones.length], 0.5);
  }
}

type Bloom = 'poppy' | 'daisy' | 'buttercup' | 'cornflower';
/** A drift's patch of one meadow flower: leafy clumps with the flowers held up on stems. */
function wildflowerSprite(kind: Bloom, seed: number): HTMLCanvasElement {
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
function cloverSprite(seed: number): HTMLCanvasElement {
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
function willowherbSprite(seed: number, bloom: string): HTMLCanvasElement {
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
function thistleSprite(seed: number): HTMLCanvasElement {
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
function nettleSprite(seed: number): HTMLCanvasElement {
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
function fernSprite(seed: number, tones: string[]): HTMLCanvasElement {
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
function bluebellSprite(seed: number): HTMLCanvasElement {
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
function irisSprite(seed: number): HTMLCanvasElement {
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
function lilySprite(seed: number): HTMLCanvasElement {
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
function marramSprite(seed: number): HTMLCanvasElement {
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
function thriftSprite(seed: number): HTMLCanvasElement {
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
function seaLavenderSprite(seed: number): HTMLCanvasElement {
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
function shellsSprite(seed: number): HTMLCanvasElement {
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
function driftwoodSprite(seed: number): HTMLCanvasElement {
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
function hazelSprite(seed: number): HTMLCanvasElement {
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
function hawthornSprite(seed: number, petals: string[]): HTMLCanvasElement {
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
function elderSprite(seed: number): HTMLCanvasElement {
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
function oldStumpSprite(seed: number): HTMLCanvasElement {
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

/** A vegetable bed in rows, two tiles long: cabbages, carrot tops or bean rows in dark soil. */
function vegBedSprite(seed: number): HTMLCanvasElement {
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
function herbPotsSprite(): HTMLCanvasElement {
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
function climbingRoseSprite(bloom: string): HTMLCanvasElement {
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
function bulrushSprite(seed: number): HTMLCanvasElement {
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

const SCENERY: Record<string, () => HTMLCanvasElement> = {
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
  sewer_ladder: sewerLadderSprite,
  sewer_water: sewerWaterSprite,
  valve: valveSprite,
  sluice: sluiceSprite,
  sewer_pipe: sewerPipeSprite,
  sluice_open: sluiceOpenSprite,
  junk_throne: junkThroneSprite,
  bone_pile: bonePileSprite,
  gate: gateSprite,
  well: wellSprite,
  snagged_pot: snaggedPotSprite,
  signpost: signpostSprite,
  lamp_cold: coldLampSprite,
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
  rug_red: () => rugSprite(3, 2, '#a8483c', '#e0b060', '#f0d8a0'),
  rug_blue: () => rugSprite(2, 1, '#46689a', '#d8c48a', '#e8e0c0'),
  rug_green: () => rugSprite(2, 1, '#5a7e4a', '#d8b878', '#e8dca8'),
  bed: () => bedSprite('#c86a5a'),
  bed_blue: () => bedSprite('#5a7ab0'),
  bookshelf: bookshelfSprite,
  table: tableSprite,
  chair: chairSprite,
  cupboard: cupboardSprite,
  potted_plant: pottedPlantSprite,
  net_pile: netPileSprite,
  hedge: () => hedgeSprite(41, '#f6f0f0'),
  'hedge#1': () => hedgeSprite(47, '#c8402e'),
  'hedge#2': () => hedgeSprite(53, '#f6f0f0'),
  samphire: samphireSprite,
  beehive: beehiveSprite,
  washing_line: () => washingLineSprite(),
  'washing_line@1': () => washingLineSprite(1),
  apple_tree: () => treeSprite(LEAF_WARM, 30, 40, 29, '#d0402e'),
  'apple_tree#1': () => treeSprite(C.leaf, 28, 38, 31, '#e0a030'),
  hay_bale: hayBaleSprite,
  scarecrow: scarecrowSprite,
  milestone: milestoneSprite,
  bench: benchSprite,
  eel_trap: eelTrapSprite,
  willow: willowSprite,
  cairn: cairnSprite,
  street_lamp: streetLampSprite,
  town_bench: townBenchSprite,
  cart_goods: () => cartSprite('goods'),
  cart_hay: () => cartSprite('hay'),
  hitching_rail: hitchingRailSprite,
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
  cherry_tree: () => treeSprite(BLOSSOM, 30, 40, 37),
  'cherry_tree#1': () => treeSprite(BLOSSOM, 28, 36, 41),
  field_gate: fieldGateSprite,
  garden_gate: gardenGateSprite,
  gate_pier: gatePierSprite,
  back_bar: () => backBarSprite(3),
  'back_bar#1': () => backBarSprite(8),
  stool: stoolSprite,
  pew: () => pewSprite(),
  candles: candlesSprite,
  fireplace: fireplaceSprite,
  shelf_goods: () => shelfSprite(['#c8a050', '#8a5a3a', '#e8e0c8', '#6a8a4a', '#c8402e']),
  shelf_goods_long: () => shelfSprite(['#c8a050', '#8a5a3a', '#e8e0c8', '#6a8a4a', '#c8402e'], 32),
  pew_long: () => pewSprite(32),
  back_bar_long: () => backBarSprite(5, 32),
  shelf_cloth: () => shelfSprite(['#c84a8a', '#4a7ac8', '#e8c848', '#4aa88a', '#f0e8d8']),
  shelf_pots: () => shelfSprite(['#c87a5a', '#a8603e', '#d8a070', '#8aa8a0']),
  shelf_candles: () => shelfSprite(['#f6eed8', '#e8c848', '#c8402e', '#6ae87a']),
  weapon_rack: weaponRackSprite,
  armour_stand: armourStandSprite,
  map_table: mapTableSprite,
  herb_rack: herbRackSprite,
  cauldron: cauldronSprite,
  // plants by habitat (docs/10 §3)
  poppies: () => wildflowerSprite('poppy', 3), 'poppies#1': () => wildflowerSprite('poppy', 9),
  daisies: () => wildflowerSprite('daisy', 4), 'daisies#1': () => wildflowerSprite('daisy', 10),
  buttercups: () => wildflowerSprite('buttercup', 5), 'buttercups#1': () => wildflowerSprite('buttercup', 11),
  cornflowers: () => wildflowerSprite('cornflower', 6), 'cornflowers#1': () => wildflowerSprite('cornflower', 12),
  clover: () => cloverSprite(3), 'clover#1': () => cloverSprite(8),
  willowherb: () => willowherbSprite(3, '#d04a9a'), 'willowherb#1': () => willowherbSprite(7, '#e870b8'),
  thistles: () => thistleSprite(3), 'thistles#1': () => thistleSprite(8),
  nettles: () => nettleSprite(3), 'nettles#1': () => nettleSprite(9),
  ferns: () => fernSprite(3, ['#4e8a3c', '#5e9a44', '#3e7434']), 'ferns#1': () => fernSprite(8, ['#5e9a44', '#4e8a3c', '#6aa84c']),
  'ferns#2': () => fernSprite(12, ['#a0943a', '#b8883a', '#8a9a3a']), // bracken
  bluebells: () => bluebellSprite(3), 'bluebells#1': () => bluebellSprite(9),
  irises: () => irisSprite(3), 'irises#1': () => irisSprite(8),
  lilies: () => lilySprite(3), 'lilies#1': () => lilySprite(9),
  marram: () => marramSprite(3), 'marram#1': () => marramSprite(8),
  thrift: () => thriftSprite(3), 'thrift#1': () => thriftSprite(8),
  sea_lavender: () => seaLavenderSprite(3), 'sea_lavender#1': () => seaLavenderSprite(8),
  shells: () => shellsSprite(3), 'shells#1': () => shellsSprite(8),
  driftwood: () => driftwoodSprite(3), 'driftwood#1': () => driftwoodSprite(8),
  alder: () => treeSprite(LEAF_ALDER, 26, 38, 61, '#5a3a2a'), 'alder#1': () => treeSprite(LEAF_ALDER, 24, 34, 67),
  hazel: () => hazelSprite(3), 'hazel#1': () => hazelSprite(9),
  hawthorn: () => hawthornSprite(3, ['#e8eedc', '#fbfaf2', '#ffffff']), 'hawthorn#1': () => hawthornSprite(9, ['#f2d4dc', '#fbe8ee', '#f8c8d8']),
  elder: () => elderSprite(3), 'elder#1': () => elderSprite(9),
  old_stump: () => oldStumpSprite(3), 'old_stump#1': () => oldStumpSprite(9),
  'reeds#2': () => bulrushSprite(4),
  veg_bed: () => vegBedSprite(0), 'veg_bed#1': () => vegBedSprite(1), 'veg_bed#2': () => vegBedSprite(2),
  herb_pots: herbPotsSprite,
  climbing_rose: () => climbingRoseSprite('#d84a64'), 'climbing_rose#1': () => climbingRoseSprite('#f4a0b8'),
};

/** How many looks a piece of scenery has; each object picks one by where it stands. */
const VARIANTS: Record<string, number> = { litter: 3, hollyhock: 3, rose_bush: 3, cherry_tree: 2, back_bar: 2, hedge: 3, apple_tree: 2, tree: 3, oak: 2, pine: 2, birch: 2, boulder: 2, pebbles: 2, reeds: 3, shrub: 3, tall_grass: 2,
  poppies: 2, daisies: 2, buttercups: 2, cornflowers: 2, clover: 2, willowherb: 2, thistles: 2, nettles: 2, ferns: 3, bluebells: 2, irises: 2, lilies: 2,
  marram: 2, thrift: 2, sea_lavender: 2, shells: 2, driftwood: 2, alder: 2, hazel: 2, hawthorn: 2, elder: 2, old_stump: 2, veg_bed: 3, climbing_rose: 2 };

/** The sprite for scenery `id` standing on tile (x, y): one of its variants, mirrored on some tiles. */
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

export function sceneryAt(id: string, x: number, y: number): HTMLCanvasElement | null {
  const n = VARIANTS[id];
  if (!n) return scenery(id);
  const v = Math.floor(hash2(x, y, 77) * n);
  return scenery(v ? `${id}#${v}` : id);
}

/** Scenery that moves (docs/10 §4.2): frames and milliseconds a frame. Each one keeps its own phase. */
const ANIMATED: Record<string, [number, number]> = { windmill: [8, 260], washing_line: [2, 480] };
export function isAnimated(id: string): boolean { return id in ANIMATED; }
export function animatedScenery(id: string, x: number, y: number, now: number): HTMLCanvasElement | null {
  const [n, ms] = ANIMATED[id];
  // the washing flaps in uneven gusts, not on a beat
  const t = id === 'washing_line' ? now / ms + Math.sin(now / 1700 + x) * 1.3 : now / ms;
  const f = Math.floor(t + hash2(x, y, 78) * n) % n;
  return scenery(f ? `${id}@${f}` : id);
}

export function scenery(id: string): HTMLCanvasElement | null {
  const make = SCENERY[id];
  return make ? cached(`sc|${id}`, make) : null;
}

/** What a townsperson carries in their arms on a routine (docs/10 §4.3): a crate or a sack of flour. */
export function carried(kind: 'crate' | 'sack'): HTMLCanvasElement {
  return cached(`carry|${kind}`, () => {
    const p = new Px(10, 9, K);
    if (kind === 'crate') {
      p.rect(1, 2, 8, 6.5, '#b07a44');
      p.rect(1, 2, 8, 1, '#cc9660'); // the lit top edge
      for (const y of [4.2, 6.3]) p.rect(1, y, 8, 0.5, '#8a5a30'); // planks
      for (const x of [1, 8.2]) p.rect(x, 2, 0.8, 6.5, '#7a4e2a'); // corner posts
      p.line(1.6, 7.8, 8.2, 2.6, '#9a6838', 0.4); // the brace
    } else {
      p.ellipse(5, 5.6, 3.8, 3.2, (_x, _y, nx, ny) => (nx + ny < -0.5 ? '#f6eedc' : ny > 0.45 ? '#c8b894' : '#e6dac0'));
      p.ellipse(5, 2.4, 1.8, 1.2, '#e6dac0'); // the gathered neck
      p.rect(3.6, 2.6, 2.8, 0.6, '#a8885a'); // the tie
      p.rect(3.4, 5, 3.2, 1.4, '#b8c8d8'); // a miller's mark
    }
    p.softOutline(0.55);
    return p.done();
  });
}

export function door(orient: 'h' | 'v', open: boolean): HTMLCanvasElement {
  return cached(`door|${orient}|${open}`, () => doorSprite(orient, open));
}

/** Two-tone blade (lit upper face, shaded lower face) coming to a point. */
function bladeShape(p: Px, gx: number, gy: number, tx: number, ty: number, w: number, color: string) {
  const L = Math.hypot(tx - gx, ty - gy);
  let nx = -(ty - gy) / L, ny = (tx - gx) / L;
  if (nx + ny > 0) { nx = -nx; ny = -ny; }
  p.tri(gx + nx * w / 2, gy + ny * w / 2, gx, gy, tx, ty, shade(color, 0.4));
  p.tri(gx, gy, gx - nx * w / 2, gy - ny * w / 2, tx, ty, shade(color, -0.08));
}

/**
 * Weapon in hand, 9x11. The grip is at the bottom-left (about x=2, y=10) and the head points up
 * and to the right, away from a right-facing character. Pass `flip` for the mirror image (grip at
 * bottom-right, pointing left). Every shape stays a pixel inside the canvas so its outline isn't
 * clipped.
 */
export function weaponOverlay(color: string, kind: string, flip = false, forward = false): HTMLCanvasElement {
  return cached(`wpn|${color}|${kind}|${flip}|${forward}`, () => {
    let p: Px;
    if (forward) {
      // Held out in front (side views), 13x9: grip at (1.5, 7), head pointing forward and a little up.
      p = new Px(13, 9, K);
      if (kind === 'bow') {
        for (let y = 1; y <= 8; y += 0.25) { const t = (y - 4.5) / 3.5; p.dot(3.2 + 2.2 * (1 - t * t), y, color); p.dot(3.7 + 2.2 * (1 - t * t), y, shade(color, 0.2)); }
        p.line(3.2, 1, 3.2, 8, '#f0ecdc', 0.5);
      } else if (kind === 'staff') {
        p.line(1, 8, 9, 2, color, 1);
        p.ellipse(10, 1.8, 1.4, 1.4, (_x, _y, nx, ny) => (nx + ny < -0.3 ? '#ffffff' : '#9ad0f0'));
      } else if (kind === 'flail') {
        p.line(1, 8, 6.6, 2.2, '#a87850', 0.9); // handstaff, raised
        p.dot(7.2, 1.8, '#c8ccd4'); p.dot(7.9, 2.1, '#8a8c94'); // chain over the top
        p.line(8.4, 2.6, 10.6, 7.6, '#6a4428', 1.6); // the swingle hanging down from it
        for (const y of [3.8, 6.6]) p.line(8.6 + (y - 2.6) * 0.44 - 0.8, y, 8.6 + (y - 2.6) * 0.44 + 0.8, y, color, 0.6); // bands
        p.dot(9.8, 5, shade(color, 0.5)); p.dot(10.6, 7, shade(color, 0.5));
      } else if (kind === 'falchion') {
        p.tri(2.6, 6.2, 10.6, 1.6, 3.4, 7.8, shade(color, 0.38));
        p.tri(3.4, 7.8, 10.6, 1.6, 12.2, 3.4, shade(color, -0.1)); // the swell toward the clipped tip
        p.line(1.8, 4.9, 2.8, 7.9, '#7a5a34', 0.8); // crossguard
        p.line(1, 7.4, 2, 7, '#5a3a1e', 0.8); // grip
      } else if (kind === 'bill') {
        p.line(0, 8.6, 8.4, 3.6, '#c8a878', 0.8);
        p.tri(7.6, 4.2, 10, 1.2, 11, 4.2, shade(color, 0.3));
        p.tri(7.6, 4.2, 11, 4.2, 9.6, 5.4, shade(color, -0.1));
        p.ellipse(11.2, 4.6, 1.2, 1.2, (_x, _y, nx, ny) => (nx < -0.2 && ny < 0.3 ? null : ny < -0.3 ? null : color)); // hook
        p.tri(10, 1.4, 10.8, 1.2, 12.8, 0, shade(color, 0.5)); // spike
        p.line(7.2, 4.2, 7.8, 4.8, '#c8503a', 0.7);
      } else if (kind === 'quarterstaff') {
        p.line(0, 8.4, 12.6, 0.6, '#b08a5a', 0.9);
        const cap = color === C.metal.iron ? color : '#7a5a3a';
        p.ellipse(12.4, 0.8, 0.7, 0.7, cap);
      } else if (kind === 'wand') {
        p.line(1, 8, 7, 4.4, '#7a3a2a', 0.7);
        for (const [x, y] of [[7.6, 3.8], [8.4, 4.4], [8.2, 3.2]] as const) p.ellipse(x, y, 0.6, 0.6, '#d8342a');
      } else if (kind === 'sling') {
        for (let t = 0; t <= 1; t += 0.05) { p.dot(1.5 + 2 * t, 7 + 1.2 * t, '#d8c49a'); p.dot(1.5 + 2.6 * t, 7 + 0.6 * t, '#c8b088'); }
        p.ellipse(4.6, 8, 1.2, 0.9, '#8a5a34');
      } else if (kind === 'axe' || kind === 'pickaxe') {
        p.line(1, 8, 8, 3.5, C.trunk, 1);
        if (kind === 'axe') p.ellipse(8.6, 2.6, 1.8, 1.8, (_x, _y, nx) => (nx < -0.3 ? null : nx > 0.5 ? shade(color, 0.5) : color));
        else { p.line(6.5, 1, 8.5, 2.6, color, 0.8); p.line(8.5, 2.6, 10, 5.5, color, 0.8); }
      } else {
        const tip = kind === 'dagger' ? [7.5, 4.6] : [11.6, 2.4];
        bladeShape(p, 2.6, 6.4, tip[0], tip[1], 2.1, color);
        p.line(1.8, 4.9, 2.8, 7.9, '#7a5a34', 0.8); // crossguard
        p.line(1, 7.4, 2, 7, '#5a3a1e', 0.8); // grip
      }
    } else {
      p = new Px(9, 11, K);
      if (kind === 'bow') {
        for (let y = 1; y <= 10; y += 0.25) { const t = (y - 5.5) / 4.5; p.dot(2.2 + 3 * (1 - t * t), y, color); p.dot(2.7 + 3 * (1 - t * t), y, shade(color, 0.2)); }
        p.line(2.2, 1, 2.2, 10, '#f0ecdc', 0.5);
      } else if (kind === 'staff') {
        p.line(1.5, 10, 5.5, 2.5, color, 1);
        p.ellipse(6, 2, 1.4, 1.4, (_x, _y, nx, ny) => (nx + ny < -0.3 ? '#ffffff' : '#9ad0f0'));
      } else if (kind === 'flail') {
        p.line(1.5, 10, 4, 2.2, '#a87850', 0.9); // handstaff, raised
        p.dot(4.6, 1.6, '#c8ccd4'); p.dot(5.4, 1.8, '#8a8c94'); // chain over the top
        p.line(6, 2.4, 7.4, 7, '#6a4428', 1.6); // the swingle hanging down
        for (const y of [3.6, 6]) p.line(6.2 + (y - 2.4) * 0.3 - 0.8, y, 6.2 + (y - 2.4) * 0.3 + 0.8, y, color, 0.6);
        p.dot(7, 4.8, shade(color, 0.5));
      } else if (kind === 'falchion') {
        p.tri(2.2, 9, 5.4, 0.6, 3.6, 9, shade(color, 0.38));
        p.tri(3.6, 9, 5.4, 0.6, 7, 2.6, shade(color, -0.1));
        p.line(1, 9, 4.4, 9, '#7a5a34', 0.8); // crossguard
        p.line(2.3, 9.6, 2.1, 10.2, '#5a3a1e', 0.8); // grip
      } else if (kind === 'bill') {
        p.line(1.6, 11, 4.8, 3.6, '#c8a878', 0.8);
        p.tri(4.2, 4.4, 5.2, 0.6, 6.8, 3.6, shade(color, 0.3));
        p.tri(4.2, 4.4, 6.8, 3.6, 5.8, 5.4, shade(color, -0.1));
        p.ellipse(7, 4.6, 1.2, 1.2, (_x, _y, nx, ny) => (nx < -0.2 && ny < 0.3 ? null : ny < -0.3 ? null : color)); // hook
        p.line(4, 4.6, 4.8, 5, '#c8503a', 0.7);
      } else if (kind === 'quarterstaff') {
        p.line(1.4, 11, 6.2, 0, '#b08a5a', 0.9);
        p.ellipse(6, 0.4, 0.7, 0.7, color === C.metal.iron ? color : '#7a5a3a');
      } else if (kind === 'wand') {
        p.line(2, 10, 4.6, 4.6, '#7a3a2a', 0.7);
        for (const [x, y] of [[4.8, 3.8], [5.6, 4.4], [5.4, 3.2]] as const) p.ellipse(x, y, 0.6, 0.6, '#d8342a');
      } else if (kind === 'sling') {
        for (let t = 0; t <= 1; t += 0.05) { p.dot(2.3 + 0.8 * t, 9.4 + 1 * t, '#d8c49a'); p.dot(2.3 + 1.6 * t, 9.4 + 0.6 * t, '#c8b088'); }
        p.ellipse(4, 10.2, 1, 0.7, '#8a5a34');
      } else if (kind === 'axe' || kind === 'pickaxe') {
        p.line(1.5, 10, 5.5, 3, C.trunk, 1);
        if (kind === 'axe') p.ellipse(6, 2.4, 1.8, 1.8, (_x, _y, nx) => (nx < -0.3 ? null : nx > 0.5 ? shade(color, 0.5) : color));
        else { p.line(2.5, 2, 5.5, 2.5, color, 0.8); p.line(5.5, 2.5, 7.5, 4.5, color, 0.8); }
      } else {
        const tip = kind === 'dagger' ? [5, 4.5] : [6.6, 1.2];
        bladeShape(p, 2.6, 9, tip[0], tip[1], 1.7, color);
        p.line(1, 9, 4.4, 9, '#7a5a34', 0.8); // crossguard
        p.line(2.3, 9.6, 2.1, 10.2, '#5a3a1e', 0.8); // grip
      }
    }
    p.softOutline(0.6);
    const c = p.done();
    return flip ? mirror(c) : c;
  });
}

export function shieldOverlay(color: string): HTMLCanvasElement {
  return cached(`shd|${color}`, () => {
    const p = new Px(7, 8, K);
    p.ellipse(3.5, 4, 3, 3.6, (x) => (x < 3 ? shade(color, 0.3) : color));
    p.set(3, 4, shade(color, -0.4));
    p.softOutline(0.6);
    return p.done();
  });
}
