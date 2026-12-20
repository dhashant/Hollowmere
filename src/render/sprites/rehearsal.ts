import { Px, shade } from '../px';
import { K, registerScenery } from './shared';

/** A mossy waymarker stone: a squat grey standing stone, moss on top, a carved arrow, grass at its foot. */
function meadowStone(): HTMLCanvasElement {
  const p = new Px(16, 20, K);
  const stone = '#9a9a92';
  // the body: a rounded, slightly leaning slab, lit from the upper left
  p.ellipse(8, 17, 6.2, 1.8, '#5e7a48'); // grass shadow at the foot
  p.ellipse(8, 11, 5, 7.6, (_x, _y, nx, ny) => (nx + ny < -0.6 ? shade(stone, 0.3) : nx + ny > 0.7 ? shade(stone, -0.28) : stone));
  // moss cap and drips down the shaded side
  p.ellipse(7.6, 4.6, 3.6, 1.9, '#6f9a4c');
  p.ellipse(6.6, 4, 1.8, 0.8, '#8fba62');
  for (const [x, y, r] of [[11.4, 6.4, 0.9], [4.4, 8, 1.1], [5.6, 13.6, 1.2], [10.8, 14, 0.9]] as const) p.ellipse(x, y, r, r, '#6f9a4c');
  // a carved waymark arrow and two cracks
  p.line(8, 12.5, 8, 7.6, '#6a6a64', 0.6);
  p.line(6.4, 9, 8, 7.4, '#6a6a64', 0.6);
  p.line(9.6, 9, 8, 7.4, '#6a6a64', 0.6);
  p.line(10.4, 10.6, 9.6, 13, shade(stone, -0.3), 0.4);
  // grass tufts and a daisy
  for (const x of [3, 5, 11, 13]) p.line(x, 18, x + (x < 8 ? -0.6 : 0.6), 16.4, '#7aa856', 0.5);
  p.dot(12.6, 16.2, '#fcf8ee');
  p.softOutline(0.5);
  return p.done();
}

registerScenery({ meadow_stone: meadowStone });
