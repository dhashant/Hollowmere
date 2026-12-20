import { Px } from '../px';
import { K, registerScenery } from './shared';

// ───────────────────────────── the Hill Fort (S16d) ───────────────────

const STONE = '#8a8678', STONE_LIGHT = '#aaa692', STONE_DARK = '#605c52', IRON = '#4a4e54', IRON_LIGHT = '#8a8e96', WOOD = '#7a5a3a', WOOD_LIGHT = '#a07a4c';

/** The old gatehouse arch at the foot of the track: weathered stone round a dark opening. Two tiles wide. */
export function fortArchSprite(): HTMLCanvasElement {
  const p = new Px(32, 26, K);
  p.rect(2, 8, 28, 16, STONE); p.rect(2, 8, 28, 1.6, STONE_LIGHT); p.rect(26, 8, 4, 16, STONE_DARK);
  for (const [x, y] of [[5, 12], [12, 10], [20, 13], [24, 18], [8, 19]] as const) p.line(x, y, x + 4, y, STONE_DARK, 0.4);
  p.ellipse(16, 24, 8, 12, '#15130f');
  p.rect(8, 12, 16, 12, '#15130f');
  p.rect(7, 10, 18, 2, STONE_LIGHT); // lintel
  for (const x of [3, 29]) p.ellipse(x, 24, 3, 1.5, '#789b50');
  p.rect(2, 6, 4, 3, STONE_LIGHT); p.rect(26, 6, 4, 3, STONE_LIGHT); // merlons
  p.softOutline(0.5);
  return p.done();
}

/** A raised portcullis? No: the shut one. Iron bars between two stone posts. */
export function fortGateSprite(): HTMLCanvasElement {
  const p = new Px(16, 22, K);
  for (const x of [0, 13]) { p.rect(x, 2, 3, 20, STONE); p.rect(x, 2, 1, 20, STONE_LIGHT); p.rect(x + 2, 2, 1, 20, STONE_DARK); }
  p.rect(0, 0, 16, 3, STONE_LIGHT); p.rect(0, 2.4, 16, 0.8, STONE_DARK);
  for (let x = 4; x <= 11; x += 2) { p.rect(x, 3, 1, 19, IRON); p.rect(x, 3, 0.4, 19, IRON_LIGHT); p.dot(x + 0.5, 21.5, IRON); }
  for (const y of [8, 14]) p.rect(3, y, 10, 1, IRON);
  p.softOutline(0.5);
  return p.done();
}

/** The portcullis wound up: only the bar-tips show in the slot, and a worn threshold. Flat. */
export function fortGateOpenSprite(): HTMLCanvasElement {
  const p = new Px(16, 16, K);
  for (const x of [0, 13]) { p.rect(x, 0, 3, 16, STONE); p.rect(x, 0, 1, 16, STONE_LIGHT); p.rect(x + 2, 0, 1, 16, STONE_DARK); }
  p.rect(3, 12, 10, 4, '#6a5a42'); // worn threshold
  for (let x = 4; x <= 11; x += 2) p.rect(x, 0, 1, 1.5, IRON);
  return p.done();
}

/** A winch: a timber drum on a frame, with a crank and a chain going off to the gate. */
export function fortWinchSprite(): HTMLCanvasElement {
  const p = new Px(16, 18, K);
  p.rect(1, 14, 14, 3, STONE_DARK);
  for (const x of [2, 12]) { p.rect(x, 5, 2, 10, WOOD); p.rect(x, 5, 0.7, 10, WOOD_LIGHT); }
  p.rect(3, 6, 10, 7, '#6a4a2e'); p.rect(3, 6, 10, 1.6, WOOD_LIGHT);
  for (const x of [5, 8, 11]) p.line(x, 6.5, x, 12.5, '#3e2a18', 0.4);
  p.line(8, 9, 14.5, 5, IRON, 0.9); p.dot(14.8, 4.6, IRON_LIGHT); // crank
  p.line(2.5, 13, 0, 15.5, IRON, 0.5);
  p.softOutline(0.4);
  return p.done();
}

/** The sluice: a stone housing with an iron lever, set at the ditch's edge. */
export function fortSluiceSprite(open: boolean): HTMLCanvasElement {
  const p = new Px(16, 18, K);
  p.rect(1, 8, 14, 9, STONE); p.rect(1, 8, 14, 1.4, STONE_LIGHT); p.rect(11, 8, 4, 9, STONE_DARK);
  p.rect(5, 11, 6, 6, '#1a2c3a');
  if (open) {
    p.line(8, 11, 13, 14, IRON, 1.1); p.dot(13.4, 14.4, IRON_LIGHT);
    p.rect(5, 14, 6, 3, '#4a86b0'); p.line(5.5, 15, 10, 15, '#8ac0e0', 0.4);
  } else {
    p.line(8, 11, 8, 2, IRON, 1.1); p.dot(8, 1.6, IRON_LIGHT);
    p.rect(5, 16, 6, 1, '#2a3e4c');
  }
  p.softOutline(0.4);
  return p.done();
}

/** The dry ditch: a trench of packed earth, old stones and weeds. Flat and walkable. */
export function ditchDrySprite(): HTMLCanvasElement {
  const p = new Px(16, 16, K);
  p.rect(0, 0, 16, 16, '#6e5c44');
  p.rect(0, 0, 16, 2, '#554632'); p.rect(0, 14, 16, 2, '#554632');
  for (const [x, y, r] of [[3, 6, 1.6], [10, 9, 1.8], [7, 3.5, 1.1], [13, 12, 1.2]] as const) { p.ellipse(x, y, r, r * 0.8, '#8a7a62'); p.ellipse(x - 0.3, y - 0.3, r * 0.5, r * 0.4, '#a89880'); }
  for (const [x, y] of [[5, 11], [12, 5], [2, 13]] as const) { p.line(x, y, x - 0.4, y - 1.6, '#789b50', 0.4); p.line(x, y, x + 0.5, y - 1.4, '#8aab5c', 0.4); }
  return p.done();
}

/** The same ditch once the sluice is open: dark green water, with a bit of glint. */
export function ditchWaterSprite(): HTMLCanvasElement {
  const p = new Px(16, 16, K);
  p.rect(0, 0, 16, 16, '#3a6e7a');
  p.rect(0, 0, 16, 2, '#2e5a64'); p.rect(0, 14, 16, 2, '#2e5a64');
  for (const [x, y, w] of [[2.5, 5, 3], [9, 9.5, 3.5], [5, 12.5, 2.5]] as const) {
    p.line(x, y, x + w, y, '#7ab4c0', 0.5); p.line(x + 0.6, y + 0.7, x + w - 0.4, y + 0.7, '#2c5660', 0.4);
  }
  p.dot(12, 4, '#a8d4dc'); p.dot(4, 9, '#8cc0cc');
  return p.done();
}

/** A ballista on a mound: a timber frame, two stout arms, a cord and a long bolt laid in the groove. */
export function ballistaSprite(): HTMLCanvasElement {
  const p = new Px(20, 18, K);
  p.ellipse(10, 16.5, 9, 2.2, '#5a7a3c');
  p.rect(3, 9, 14, 6, WOOD); p.rect(3, 9, 14, 1.4, WOOD_LIGHT);
  p.rect(2, 13, 3, 4, '#5a3e26'); p.rect(15, 13, 3, 4, '#5a3e26'); // feet
  p.rect(6.5, 6, 7, 3, '#6a4a2e');
  p.line(10, 8, 1.5, 3, '#5a3e26', 1.4); p.line(10, 8, 18.5, 3, '#5a3e26', 1.4); // arms
  p.line(1.5, 3, 10, 8.4, '#d8cfb4', 0.35); p.line(18.5, 3, 10, 8.4, '#d8cfb4', 0.35); // cord
  p.line(10, 8, 10, 1.6, IRON_LIGHT, 0.8); p.dot(10, 1.2, IRON);
  p.softOutline(0.4);
  return p.done();
}

/** The keep's flagpole: bare, or flying the militia's banner. */
export function fortFlagpoleSprite(flying: boolean): HTMLCanvasElement {
  const p = new Px(16, 32, K);
  p.rect(3, 29, 10, 3, STONE_DARK); p.rect(3, 29, 10, 1, STONE_LIGHT);
  p.rect(7.2, 3, 1.6, 27, WOOD); p.rect(7.2, 3, 0.6, 27, WOOD_LIGHT);
  p.dot(8, 2.4, '#e8c060');
  if (flying) {
    p.rect(8.8, 4, 6.4, 7, '#b83c30'); p.rect(8.8, 4, 6.4, 1.2, '#d85a48');
    p.rect(8.8, 7, 6.4, 1.2, '#e8c060');
    p.line(15.2, 4, 13.6, 7.5, '#8a2a22', 0.4);
  } else {
    p.line(8, 5, 8, 14, '#c8bea0', 0.3);
  }
  p.softOutline(0.4);
  return p.done();
}

registerScenery({
  fort_arch: fortArchSprite,
  fort_gate: fortGateSprite,
  fort_gate_open: fortGateOpenSprite,
  fort_winch: fortWinchSprite,
  fort_sluice: () => fortSluiceSprite(false),
  fort_sluice_open: () => fortSluiceSprite(true),
  ditch_dry: ditchDrySprite,
  ditch_water: ditchWaterSprite,
  ballista: ballistaSprite,
  fort_flagpole: () => fortFlagpoleSprite(false),
  fort_flagpole_up: () => fortFlagpoleSprite(true),
});
