import { Px } from '../px';
import { blockedCaveSprite } from './plants';
import { K, registerScenery } from './shared';

// ───────────────────────────── Gnarlroot Hollow (S17) ───────────────────

const ROOT = '#765439', ROOT_L = '#9a7450', ROOT_D = '#4a3624', SAP = '#7ac060';

/** Roots knotted across a passage: a barred mass of writhing wood, one tile. */
export function rootTangleSprite(): HTMLCanvasElement {
  const p = new Px(16, 16, K);
  for (const [x1, y1, x2, y2, w] of [[1, 2, 14, 14, 2.2], [14, 1, 2, 14, 2], [8, 0, 8, 15, 2.4], [0, 8, 15, 6, 1.8], [3, 0, 12, 15, 1.4]] as const) {
    p.line(x1, y1, x2, y2, ROOT_D, w); p.line(x1, y1 - 0.6, x2, y2 - 0.6, ROOT, w * 0.6); p.line(x1 - 0.4, y1 - 0.8, x2 - 0.4, y2 - 1, ROOT_L, w * 0.2);
  }
  for (const [x, y] of [[4, 5], [11, 4], [7, 11], [12, 11]] as const) p.ellipse(x, y, 1.2, 1, '#5e8a42'); // moss
  p.softOutline(0.5);
  return p.done();
}

/** What is left once cut: low stumps of root, and a drip of sap. */
export function rootCutSprite(): HTMLCanvasElement {
  const p = new Px(16, 16, K);
  for (const [x, y, r] of [[3, 12, 2], [8, 13, 2.4], [13, 11.5, 1.8], [6, 8.6, 1.6], [11, 8, 1.5]] as const) {
    p.ellipse(x, y, r, r * 0.7, ROOT_D); p.ellipse(x, y - 0.4, r * 0.8, r * 0.5, '#d8c8a0'); p.dot(x, y - 0.4, SAP);
  }
  p.line(6, 8.6, 8, 12, ROOT, 1); p.line(11, 8, 9.4, 12, ROOT, 0.9);
  p.softOutline(0.5);
  return p.done();
}

/** Fallen boughs in a heap, with leaves; `bare` is what is left once gathered. */
export function deadfallSprite(bare: boolean): HTMLCanvasElement {
  const p = new Px(16, 16, K);
  const sticks: [number, number, number, number][] = bare ? [[3, 13, 8, 12]] : [[2, 12, 13, 9], [3, 9, 12, 13], [5, 14, 14, 11], [2, 14, 9, 8], [7, 8, 13, 13]];
  for (const [x1, y1, x2, y2] of sticks) { p.line(x1, y1, x2, y2, ROOT_D, 1.8); p.line(x1, y1 - 0.5, x2, y2 - 0.5, ROOT_L, 0.7); }
  if (!bare) for (const [x, y] of [[4, 11], [9, 10], [12, 12], [7, 13]] as const) p.ellipse(x, y, 1.3, 0.8, '#a8a048');
  p.softOutline(0.5);
  return p.done();
}

registerScenery({
  deadfall: () => deadfallSprite(false),
  deadfall_bare: () => deadfallSprite(true),
  root_tangle: rootTangleSprite,
  root_cut: rootCutSprite,
  hollow_mouth: () => blockedCaveSprite('cut'),
});
