import { hash2 } from '../core/rng';
import type { CreatureKind } from '../data/npcs';
import { C } from './palette';
import { Px, mirror, shade } from './px';
import { drawOldGnarl, drawSapling, drawTreant } from './gnarl';
import { drawWarchief } from './warchief';

/*
 * Creatures, critters and bosses (split out of sprites.ts): chibi animals in the storybook style,
 * drawn facing right and mirrored for left. Rules: docs/12. Check with `?sprites=creatures`.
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

function drawWolf(p: Px, f: 0 | 1) {
  const fur = '#807f78', light = '#c4beb0', dark = '#54544f';
  legs4(p, 4, 9, 12, 2.8, 1.8, fur, dark, f);
  p.tri(3, 10, 0, 7 + (f ? 1 : 0), 2, 12, dark);
  p.ellipse(6.5, 10.5, 4.5, 3, (_x, _y, nx, ny) => ny > 0.4 ? light : nx + ny < -0.5 ? '#a9a69a' : fur);
  p.tri(8.5, 5.2, 9.5, 1.8, 11.2, 4.5, dark);
  p.tri(11.5, 4.2, 13.2, 2, 13.8, 5.8, fur);
  p.ellipse(11.2, 7, 3.4, 3.2, fur);
  p.ellipse(13.7, 8.6, 2, 1.3, light);
  p.dot(15.1, 8.1, '#252321');
  eye(p, 12.1, 6.4);
}

function drawForestSpider(p: Px, f: 0 | 1) {
  const leg = '#56443b', shell = '#80634c', pale = '#d8c6a4';
  const tips = [2, 6, 11, 15];
  for (let i = 0; i < 4; i++) {
    const y = 6 + i * 1.5, tip = tips[i] + (f ? (i % 2 ? 0.8 : -0.8) : 0);
    p.line(6, y, 2.5, tip + (i < 2 ? 1 : -1), leg, 0.9);
    p.line(2.5, tip + (i < 2 ? 1 : -1), 0.5, tip, leg, 0.8);
    p.line(10, y, 13.5, tip + (i < 2 ? 1 : -1), leg, 0.9);
    p.line(13.5, tip + (i < 2 ? 1 : -1), 15.5, tip, leg, 0.8);
  }
  p.ellipse(8, 6.5, 4, 4, shell);
  p.ellipse(8, 10.2, 3.1, 2.7, leg);
  p.ellipse(7, 5, 1.5, 0.8, pale);
  p.dot(6.8, 10.4, '#f4e3ba'); p.dot(9.2, 10.4, '#f4e3ba');
}

function drawRockBeetle(p: Px, f: 0 | 1) {
  const dark = '#5c5144', shell = '#887b68', light = '#c0ad91';
  for (const [x, d] of (f ? [[3.5, -0.8], [6.5, 0.6], [9.5, -0.6], [12.5, 0.8]] : [[4, 0], [6.5, 0], [9.5, 0], [12, 0]]) as [number, number][]) {
    p.line(x, 11, x + d, 14.5, dark, 1.2);
  }
  p.ellipse(7, 10, 5.3, 3.8, (_x, _y, nx, ny) => nx + ny < -0.5 ? light : ny > 0.4 ? dark : shell);
  p.line(6.7, 7, 7, 13, dark, 0.7);
  p.ellipse(12, 10.5, 2.6, 2.4, shell);
  p.dot(13, 9.8, '#2e2924'); p.dot(13, 9.3, '#f8ead0');
  p.line(12, 8.7, 13.2, 6.7, dark, 0.7); p.line(13.5, 9, 15, 7.8, dark, 0.7);
}

function drawThornling(p: Px, f: 0 | 1) {
  const bark = '#70543c', leaves = '#6e8050', light = '#a6ad70';
  for (const [x, lean] of (f ? [[5, -0.8], [10, 0.8]] : [[5, 0], [10, 0]]) as [number, number][]) {
    p.line(x, 11, x + lean, 15, bark, 1.5);
  }
  p.line(4, 8, 1, 5, bark, 1); p.line(11, 8, 14, 4, bark, 1);
  p.tri(1, 5, 0, 3, 3, 4, light); p.tri(14, 4, 15, 2, 12, 3, light);
  p.ellipse(7.5, 9, 5, 4, leaves);
  p.ellipse(7.5, 5.5, 3.8, 3.2, light);
  p.dot(6.4, 5.4, '#28291d'); p.dot(9, 5.4, '#28291d');
  p.line(6.8, 7, 8.4, 7, bark, 0.5);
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
  rat: drawRat, chicken: drawChicken, goat: drawGoat, gull: drawGull, cow: drawCow, rat_king: drawRatKing, warchief: drawWarchief, frog: drawFrog, dummy: drawDummy,
  dog: drawDog, wolf: drawWolf, forest_spider: drawForestSpider, thornling: drawThornling, rock_beetle: drawRockBeetle, old_gnarl: drawOldGnarl, sapling: drawSapling, treant: drawTreant,
  cat: drawCat('#d88a44', '#a85a28', '#6aa84a'), cat_black: drawCat('#3a3438', '#2a2428', '#e8c040'),
  horse: drawHorse('#8a5232', '#2e2420', '#3a5a8a'), horse_grey: drawHorse('#c8c4bc', '#f0ece4', '#8a3a3a'),
  rabbit: drawRabbit, butterfly: drawButterfly, bee: drawBee, sheep: drawSheep, pig: drawPig, deer: drawDeer, squirrel: drawSquirrel,
  robin: drawRobin, pigeon: drawPigeon, duck: drawDuck, duckling: drawDuckling, heron: drawHeron, dragonfly: drawDragonfly,
  crab: drawCrab, oystercatcher: drawOystercatcher, seal: drawSeal,
};
export const CREATURE_KINDS = Object.keys(CREATURES) as CreatureKind[];
/** Creatures bigger than a tile. */
const CREATURE_SIZE: Partial<Record<CreatureKind, [number, number]>> = { rat_king: [36, 36], warchief: [36, 36], old_gnarl: [36, 36], treant: [20, 22], horse: [22, 21], horse_grey: [22, 21], deer: [20, 20], heron: [16, 24], seal: [24, 14] };

/** A creature's sprite size in logical pixels (most are one tile). */
export function creatureSize(kind: string): [number, number] {
  return CREATURE_SIZE[kind as CreatureKind] ?? [16, 16];
}

/** Empty rows above a creature's head when it stands still (room to rear up into), so its health bar sits just above it. */
const CREATURE_TOP: Partial<Record<CreatureKind, number>> = { rat_king: 1, warchief: 0, old_gnarl: 0 };
export function creatureTop(kind: string): number {
  return CREATURE_TOP[kind as CreatureKind] ?? 0;
}

export function creature(kind: CreatureKind, facing: 'down' | 'up' | 'left' | 'right', frame: 0 | 1, pose = 'idle'): HTMLCanvasElement {
  const left = facing === 'left';
  return cached(`cr|${kind}|${frame}|${left}|${pose}`, () => {
    const [w, h] = CREATURE_SIZE[kind] ?? [16, 16];
    const p = new Px(w, h, K);
    CREATURES[kind](p, frame, pose);
    if (kind !== 'wolf' && kind !== 'forest_spider' && kind !== 'thornling' && kind !== 'rock_beetle' && kind !== 'sapling' && kind !== 'treant' && kind !== 'old_gnarl') p.light(0.14, 0.14);
    p.softOutline(0.62);
    const c = p.done();
    return left ? mirror(c) : c;
  });
}
