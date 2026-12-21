import { shade, type Px } from './px';

/*
 * Gnarlroot Hollow's trees (docs/12): Old Gnarl, a great oak drowned in raw Song, drawn facing
 * right on a 36 × 36 sprite and mirrored for left; his saplings; and the gnarled treants.
 *
 * Old Gnarl has a pose for each attack's wind-up and strike (`BossAttack.anim`): `rumble` and
 * `burst` for the root burst, `wind` and `sweep` for the branch sweep, `call` when he wakes his
 * saplings, `dazed` when he is knocked off balance.
 */
const BARK = '#6a4a30', BARK_L = '#8e6c46', BARK_D = '#40301e', BARK_DD = '#2a2014', MOSS = '#6e9a48', LEAF = '#4e8a3c', LEAF_L = '#86bc52', GLOW = '#c8f4b0', GLASS = '#e8fbe4', GLASS_D = '#7ecf9a';

export function drawOldGnarl(p: Px, f: 0 | 1, pose = 'idle') {
  if (pose === 'melee') pose = 'sweep';
  const walk = pose === 'idle' && f === 1;
  const sag = pose === 'dazed' ? 2.4 : pose === 'burst' ? 1.4 : 0;
  const shake = (pose === 'rumble' || pose === 'wind') && f ? 0.6 : 0;
  const tx = 19 + shake, ty = 20 + sag; // the trunk's middle

  // the roots he stands on: they spread wide and grip, and writhe a little when he walks
  const s = walk ? 0.9 : 0;
  for (const [x, w] of [[9, 2.2], [13, 2.6], [19, 2.4], [25, 2.6], [30, 2.2]] as const) {
    p.line(tx - 1, 28 + sag * 0.5, x + (x < 19 ? -s : s), 34.4, BARK_D, w); p.line(tx - 1, 28 + sag * 0.5, x + (x < 19 ? -s : s), 34.2, BARK, w * 0.5);
    p.ellipse(x + (x < 19 ? -s : s), 34.8, w * 0.9, 1, BARK_DD);
  }
  // roots tearing up from the ground
  if (pose === 'rumble') for (const [x, h] of [[6, 4], [11, 6], [27, 5], [32, 3.6]] as const) p.tri(x - 1.2, 35, x + 1.2, 35, x + (x < 19 ? 0.6 : -0.6), 35 - h - (f ? 1 : 0), BARK_L);
  if (pose === 'burst') for (const [x, h] of [[4, 8], [9, 12], [14, 7], [24, 7], [29, 12], [33, 8]] as const) {
    p.tri(x - 1.6, 35, x + 1.6, 35, x + (x < 19 ? 1 : -1), 35 - h, BARK_L); p.tri(x, 35, x + 1.6, 35, x + (x < 19 ? 1 : -1), 35 - h, BARK_D);
  }

  // the trunk: a broad, ridged oak, mossy on the shoulder, with a hollow in the chest
  p.ellipse(tx, ty + 1, 8.6, 11.4, (_x, _y, nx, ny, fx) => (Math.sin(fx * 2.3) > 0.82 ? BARK_D : ny > 0.55 ? BARK_D : nx + ny < -0.8 ? BARK_L : BARK));
  p.ellipse(tx - 3, ty - 7, 4.4, 2.4, (_x, _y, _nx, ny) => (ny > 0.3 ? shade(MOSS, -0.25) : MOSS));
  p.ellipse(tx + 1, ty + 5, 3.3, 4.2, BARK_DD); // the hollow
  const glow = pose === 'call' ? 1.4 : 1;
  p.ellipse(tx + 1, ty + 5, 2.2 * glow, 2.9 * glow, (_x, _y, nx, ny) => (nx + ny < -0.4 ? GLASS : GLASS_D)); // the Shard in his chest
  p.dot(tx + 0.4, ty + 3.8, '#ffffff');
  for (const [x, y] of [[tx - 5.4, ty + 2], [tx + 6, ty - 2], [tx - 4, ty + 9]] as const) p.line(x, y, x + 1.4, y + 3.4, GLASS_D, 0.5); // glassy veins

  // the face: knotted brow, hollow eyes alight, a split-bark mouth
  const hx = ({ burst: 1.2, sweep: 1, dazed: 1.4 } as Record<string, number>)[pose] ?? 0, hy = pose === 'dazed' ? 3 : pose === 'rumble' ? -0.8 : 0;
  const cx = tx + 1 + hx, cy = 11 + hy + sag * 0.6;
  p.ellipse(cx, cy, 6.4, 5.6, (_x, _y, nx, ny) => (ny > 0.55 ? BARK_D : nx + ny < -0.7 ? BARK_L : BARK));
  p.line(cx - 6, cy - 3.4, cx + 0.4, cy - 2.2, BARK_DD, 1.3); p.line(cx + 6, cy - 3.4, cx + 0.4, cy - 2.2, BARK_DD, 1.3); // the brow
  for (const dx of [-2.6, 2.8]) {
    p.ellipse(cx + dx, cy - 0.6, 1.5, 1.7, '#1a120a');
    if (pose !== 'dazed') { p.ellipse(cx + dx, cy - 0.4, 0.9, 1.1, GLOW); p.dot(cx + dx - 0.2, cy - 0.8, '#ffffff'); } else p.line(cx + dx - 1, cy - 0.6, cx + dx + 1, cy - 0.6, GLOW, 0.4);
  }
  p.ellipse(cx + 0.4, cy + 3, 2.6, pose === 'call' ? 1.6 : 0.9, '#1a120a'); // the mouth
  p.line(cx - 2, cy + 3, cx + 2.8, cy + 3, BARK_L, 0.4);
  p.tri(cx + 0.6, cy + 0.6, cx - 0.4, cy + 2, cx + 2, cy + 1.6, BARK_D); // the knot of a nose
  // the crown: leaves and bare antlers of branch
  for (const dx of [-4.6, 0.6, 5.6]) { p.line(cx + dx * 0.8, cy - 4.6, cx + dx * 1.4, cy - 11, BARK_D, 1.4); p.line(cx + dx * 1.4, cy - 11, cx + dx * 1.7, cy - 13, BARK, 0.9); }
  for (const [x, y, r] of [[-5, -8, 3], [-1, -9.6, 3.6], [4, -9, 3.2], [7, -6, 2.6], [-7, -5, 2.4], [1.4, -6.4, 2.4]] as const) p.ellipse(cx + x, cy + y, r, r * 0.8, (_x, _y, nx, ny) => (ny > 0.4 ? shade(LEAF, -0.2) : nx + ny < -0.4 ? LEAF_L : LEAF));
  if (pose === 'call') for (const [x, y] of [[-8, -4], [9, -3], [-3, -12], [6, -11]] as const) p.dot(cx + x, cy + y, GLOW);

  // the arms: long limbs of bough ending in clawed twigs
  type Arm = { sh: [number, number]; el: [number, number]; hand: [number, number] };
  const far: Arm = { sh: [tx - 6.4, ty - 6], el: [tx - 10.4, ty - 0.6], hand: [tx - 10.8, ty + 6.4] };
  const near: Arm = { sh: [tx + 7, ty - 6], el: [tx + 11.4, ty], hand: [tx + 11.6, ty + 7.4] };
  if (pose === 'rumble' || pose === 'call') { far.el = [tx - 11, ty - 8]; far.hand = [tx - 10, ty - 15]; near.el = [tx + 12, ty - 8]; near.hand = [tx + 11, ty - 15]; }
  if (pose === 'burst') { far.el = [tx - 9, ty + 3]; far.hand = [tx - 8, ty + 12]; near.el = [tx + 11, ty + 3]; near.hand = [tx + 11, ty + 13]; }
  if (pose === 'wind') { near.el = [tx + 9, ty - 11]; near.hand = [tx + 3, ty - 17]; far.el = [tx - 9.6, ty - 1]; far.hand = [tx - 10, ty + 7]; }
  if (pose === 'sweep') { near.el = [tx + 10.4, ty - 4]; near.hand = [tx + 13.2, ty + 1.4]; far.hand = [tx - 9, ty + 4]; }
  if (pose === 'dazed') { far.hand = [tx - 9.6, ty + 10]; near.hand = [tx + 10, ty + 11]; near.el = [tx + 10.4, ty + 1.6]; }
  for (const [a, tint] of [[far, BARK_D], [near, BARK]] as const) {
    p.line(a.sh[0], a.sh[1], a.el[0], a.el[1], tint, 3.2); p.line(a.el[0], a.el[1], a.hand[0], a.hand[1], tint, 2.6);
    p.line(a.sh[0], a.sh[1] - 0.6, a.el[0], a.el[1] - 0.6, tint === BARK ? BARK_L : BARK, 0.8);
    const dir = a.hand[0] >= a.el[0] ? 1 : -1;
    for (const d of [-0.9, 0, 0.9]) p.line(a.hand[0], a.hand[1], a.hand[0] + d * 2.6 + dir * 0.4, a.hand[1] + 2.8, BARK_DD, 0.8); // claws
    p.ellipse(a.el[0], a.el[1], 1.4, 1.4, MOSS);
  }
  if (pose === 'sweep') for (const [x, y, x2, y2] of [[28, 7, 34, 12], [31, 14, 35.4, 20], [28, 22, 33, 27]] as const) p.line(x, y, x2, y2, '#e8f4d8', 0.5); // the arc
  if (pose === 'burst') for (const [x, y, r] of [[3, 34, 1.4], [33, 34.4, 1.6], [18, 35.4, 1], [10, 35, 0.9]] as const) p.ellipse(x, y, r, r * 0.8, '#bfae88');
}

/** A sapling: a knee-high sprout on two root-feet, dry-leaved and eager. It burns. */
export function drawSapling(p: Px, f: 0 | 1) {
  const dry = '#a89a48', dryL = '#d4c46a';
  for (const [x, lean] of (f ? [[5.6, -0.8], [9.6, 0.8]] : [[5.6, 0], [9.6, 0]]) as [number, number][]) p.line(x, 11.6, x + lean, 15, BARK_D, 1.3);
  p.line(7.6, 6, 7.6, 12, BARK, 2.2); p.line(7, 6, 7, 12, BARK_L, 0.6);
  p.line(7, 9, 3.4, 6.4, BARK, 0.9); p.line(8.4, 8.6, 12.4, 5.4, BARK, 0.9);
  for (const [x, y, r] of [[7.6, 3.6, 3], [4.4, 4.6, 2], [11.4, 4.2, 2.2], [3, 6, 1.4], [12.8, 5.2, 1.4]] as const) p.ellipse(x, y, r, r * 0.85, (_x, _y, nx, ny) => (ny > 0.4 ? shade(dry, -0.2) : nx + ny < -0.4 ? dryL : dry));
  p.dot(6.4, 7.4, '#1a120a'); p.dot(8.8, 7.4, '#1a120a'); p.dot(6.4, 7.2, GLOW); p.dot(8.8, 7.2, GLOW);
}

/** A gnarled treant: a walking stump with a bough for an arm, 20 × 22. */
export function drawTreant(p: Px, f: 0 | 1, pose = 'idle') {
  const lift = f ? 0.8 : 0;
  for (const [x, l] of [[6.6, -lift], [13.4, lift]] as const) { p.line(x, 15, x + l, 20.6, BARK_D, 3); p.ellipse(x + l, 21, 2.6, 1, BARK_DD); }
  p.ellipse(10, 11.4, 6.6, 7.6, (_x, _y, nx, ny, fx) => (Math.sin(fx * 2.4) > 0.8 || ny > 0.6 ? BARK_D : nx + ny < -0.7 ? BARK_L : BARK));
  p.ellipse(6.8, 5.6, 3.4, 1.8, MOSS);
  const raise = pose === 'melee' ? -4 : 0;
  p.line(15.4, 8, 18.6, 11 + raise, BARK, 2.2); p.line(18.6, 11 + raise, 19, 15 + raise, BARK_D, 1.8);
  p.line(4.6, 8, 1.6, 12, BARK_D, 2);
  for (const dx of [-3.4, 0, 3.4]) { p.line(10 + dx, 4.6, 10 + dx * 1.6, 1.4, BARK_D, 1); p.ellipse(10 + dx * 1.6, 1.8, 1.9, 1.5, dx === 0 ? LEAF_L : LEAF); }
  p.ellipse(11.8, 8.6, 1.5, 1.5, BARK_DD); p.dot(11.8, 8.4, GLOW);
  p.ellipse(7.4, 8.8, 1.1, 1.3, BARK_DD); p.dot(7.4, 8.6, GLOW);
  p.line(8, 12.4, 12.4, 12.4, BARK_DD, 0.8);
}
