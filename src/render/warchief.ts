import { shade, type Px } from './px';

/*
 * Skarg the Warchief (docs/12): a hulking goblin, drawn facing right on a 36 × 36 sprite and
 * mirrored for left. A boss has a pose for each attack's wind-up and strike (`BossAttack.anim`),
 * plus `melee`, `call` and `dazed`: `raise` and `slam` for the overhead blow, `wind` and `sweep`
 * for the wide cleave, `call` for the horn.
 */
export function drawWarchief(p: Px, f: 0 | 1, pose = 'idle') {
  const skin = '#7ea84e', skinL = '#a2cc6c', skinD = '#567a34', skinDD = '#3c5a24';
  const hide = '#6a4a2e', hideD = '#46301e', bone = '#eadfc4', boneD = '#b8a888', iron = '#8e9096', ironD = '#55565c', paint = '#c8402e';
  if (pose === 'melee') pose = 'sweep';
  const G = 35;
  const walk = pose === 'idle' && f === 1;
  const dip = ({ raise: -0.8, slam: 1.6, wind: 0.6, sweep: 0.8, call: -0.6, dazed: 2.4 } as Record<string, number>)[pose] ?? 0; // how far the body drops
  const lean = ({ raise: -1.4, slam: 1.8, wind: -1.8, sweep: 1.6, call: -0.8, dazed: 2.2 } as Record<string, number>)[pose] ?? 0;
  const bx = lean * 0.5, by = dip;
  const shake = (pose === 'raise' || pose === 'wind') && f ? 0.4 : 0;

  // the far leg and the near leg, planted wide
  const stride = walk ? 1.2 : 0;
  p.ellipse(14.4 - stride, G - 3.4, 2.6, 3.6, skinD); p.ellipse(14.2 - stride, G - 0.8, 3.4, 1.3, hideD);
  p.ellipse(21.6 + stride, G - 3.6, 3, 3.8, skin); p.ellipse(22.6 + stride, G - 0.8, 3.8, 1.4, hide);

  // the war-cloak of a wolf pelt, hung from the shoulders
  p.ellipse(13.2 + bx * 0.4, 21 + by, 5.4, 8, (_x, _y, nx, ny) => (ny > 0.35 ? '#5e5a54' : nx < -0.3 ? '#8a847a' : '#74706a'));
  for (const x of [9.4, 11.4, 13.4, 15.2]) p.tri(x - 1, 27.4 + by, x + 1, 27.4 + by, x + (walk ? 0.5 : 0), 30.4 + by, '#4e4a44');

  // the body: broad, hunched, in a bone-studded hide jerkin
  p.ellipse(19 + bx, 21.4 + by, 8, 9, (_x, _y, nx, ny) => (ny > 0.55 ? skinD : nx + ny < -0.7 ? skinL : skin));
  p.ellipse(21 + bx, 22.4 + by, 6, 7.4, (_x, _y, nx, ny) => (ny > 0.6 ? hideD : nx + ny < -0.6 ? shade(hide, 0.2) : hide));
  for (const [x, y] of [[18, 18], [21, 17.4], [23.6, 19], [19.4, 21.4], [22.4, 22.4], [18.6, 25], [22, 26]] as const) p.ellipse(x + bx, y + by, 0.8, 0.8, bone);
  p.rect(14 + bx, 26.6 + by, 11, 1.4, '#2a1e16'); p.rect(18.6 + bx, 26.4 + by, 2, 1.8, '#d8b048'); // belt and buckle

  // the horn at his hip: a curled aurochs horn, a loop of cord
  if (pose !== 'call') { p.line(24 + bx, 26.6 + by, 26.6 + bx, 29.6 + by, boneD, 1.6); p.line(24 + bx, 26.6 + by, 26.4 + bx, 29.4 + by, bone, 0.6); }

  // the head: a heavy skull, a great nose, tusks, a bone-horned crown, a red war-stripe
  const hx = ({ slam: 1.4, sweep: 1.2, wind: -0.6, dazed: 1.6, call: 0.4 } as Record<string, number>)[pose] ?? 0, hy = (pose === 'dazed' ? 3 : pose === 'raise' ? -0.6 : pose === 'slam' ? 1.4 : 0) + by * 0.4;
  const cx = 22.6 + bx + hx + shake, cy = 10.2 + hy;
  p.tri(cx - 4, cy - 1, cx - 9, cy - 4.4, cx - 4.4, cy + 2, skinD); // the far ear, swept back
  p.ellipse(cx, cy, 6, 5.4, (_x, _y, nx, ny) => (ny > 0.55 ? skinD : nx + ny < -0.6 ? skinL : skin));
  p.tri(cx - 3.4, cy + 0.4, cx - 8.6, cy - 3, cx - 3.6, cy + 3, skin); // the near ear
  p.tri(cx - 3.6, cy + 0.2, cx - 7.4, cy - 2.4, cx - 3.8, cy + 2, '#d88a80');
  p.ellipse(cx + 6, cy + 1.4, 2.2, 1.7, skin); p.dot(cx + 7, cy + 0.6, skinL); // the nose
  p.rect(cx - 2, cy + 3, 8, 1.8, skinDD); // the heavy jaw line
  for (const x of [cx + 1, cx + 4.4]) p.tri(x - 0.8, cy + 3.2, x + 0.8, cy + 3.2, x + 0.2, cy + 0.6, bone); // tusks
  p.rect(cx + 1.6, cy - 3, 0.9, 6.4, paint); p.rect(cx + 3.4, cy - 2.4, 0.9, 5.4, paint); // war-stripes
  if (pose === 'dazed') { p.ellipse(cx + 3, cy - 0.6, 1.4, 1.4, '#f4ecd8'); p.dot(cx + 3.3, cy - 0.4, '#3a3026'); } else {
    p.ellipse(cx + 3, cy - 0.8, 1.5, 1.3, '#1e1612'); p.dot(cx + 3.4, cy - 0.9, '#ff5a30'); p.line(cx + 1, cy - 2.8, cx + 4.8, cy - 1.4, skinDD, 0.7);
  }
  if (pose === 'call') p.ellipse(cx + 4.4, cy + 3.4, 1.2, 0.9, '#2a1410'); // the mouth open round the horn
  for (const dx of [-3, 3.6]) { // the helm: a bone band with a pair of curved horns
    p.line(cx + dx, cy - 3.4, cx + dx * 1.7, cy - 8, bone, 1.4); p.line(cx + dx * 1.7, cy - 8, cx + dx * 1.2, cy - 10.4, boneD, 0.9);
  }
  p.rect(cx - 4.6, cy - 4.2, 10.4, 1.8, hideD); p.rect(cx - 4.6, cy - 4.4, 10.4, 0.7, bone);

  // the cleaver: a long iron blade on a bound haft, held by the near arm
  type Grip = { hand: [number, number]; a: number };
  const grips: Record<string, Grip> = {
    idle: { hand: [26, 24], a: -1.2 }, raise: { hand: [28, 15], a: -1.35 }, slam: { hand: [27, 21], a: 1.1 },
    wind: { hand: [11, 15], a: -2.5 }, sweep: { hand: [24, 19], a: -0.4 }, call: { hand: [27, 28], a: -1.35 }, dazed: { hand: [24, 28], a: 0.2 },
  };
  const gr = grips[pose] ?? grips.idle;
  const [hx0, hy0] = [gr.hand[0] + (pose === 'idle' ? 0 : bx), gr.hand[1] + (pose === 'idle' ? by : by * 0.6)];
  const cleaver = () => {
    const c = Math.cos(gr.a), s = Math.sin(gr.a), px = -s, py = c;
    const [x1, y1] = [hx0 + c * 5.5, hy0 + s * 5.5]; // the end of the haft
    const [x2, y2] = [hx0 + c * 11, hy0 + s * 11]; // the tip of the blade
    p.line(hx0 - c * 2, hy0 - s * 2, x1, y1, hideD, 1.3); p.line(hx0 - c * 2, hy0 - s * 2, x1, y1, hide, 0.6);
    p.tri(x1 + px * 3, y1 + py * 3, x1 - px * 1.1, y1 - py * 1.1, x2 + px * 2.2, y2 + py * 2.2, iron); // the broad edge
    p.tri(x1 - px * 1.1, y1 - py * 1.1, x2 - px * 0.4, y2 - py * 0.4, x2 + px * 2.2, y2 + py * 2.2, ironD);
    p.line(x1 + px * 2.7, y1 + py * 2.7, x2 + px * 2, y2 + py * 2, '#e8ecf0', 0.4); // the bright edge
    p.dot(x1 + px * 0.8, y1 + py * 0.8, bone);
  };
  if (pose === 'call') cleaver();
  // the near arm to the grip (or, calling, up with the horn)
  const sh: [number, number] = [22 + bx, 16.6 + by];
  if (pose === 'call') {
    p.line(sh[0], sh[1], cx + 4, cy + 3, skin, 2.4);
    p.line(cx + 3.6, cy + 3.4, cx + 10, cy - 3, boneD, 2.6); p.line(cx + 3.6, cy + 3.2, cx + 9.6, cy - 3.2, bone, 0.9); // the horn raised to his lips
    for (const [x, y, x2, y2] of [[11.4, -1, 13.4, -2.6], [12.4, 1.6, 14.4, 1.4], [10.4, -3.2, 11.4, -5.2]]) p.line(cx + x, cy + y, cx + x2, cy + y2, '#f4ece0', 0.4); // the sound
  } else {
    p.line(sh[0], sh[1], hx0, hy0, skin, 2.6); p.line(sh[0], sh[1] - 0.4, hx0, hy0 - 0.6, skinL, 0.7);
    p.ellipse(hx0, hy0, 1.7, 1.6, skin);
    if (pose !== 'call') cleaver();
  }
  // impact: dust off the ground on the slam, a pale arc on the sweep
  if (pose === 'slam') for (const [x, y, r] of [[31, 33.6, 1.5], [33.6, 33, 1.1], [29, 34.6, 1], [33, 35, 0.9]] as const) p.ellipse(x, y, r, r * 0.8, '#d8ccb0');
  if (pose === 'sweep') for (const [x, y, x2, y2] of [[32, 10, 35.4, 15], [33.6, 15, 35.8, 21], [32.4, 21, 35.2, 26]] as const) p.line(x, y, x2, y2, '#f4efe0', 0.5);
}
