import { hash2 } from '../../core/rng';
import { MapBuilder } from './builder';

/**
 * Developer map: a 176 × 128 stretch (the first mainland's size) of meadow with lakes, a river, beaches,
 * paths, rocky patches and woods. It exists to measure chunked ground rendering
 * (`?bench=1`, or `goto testfield`); no link leads here.
 */
export function buildTestfield() {
  const W = 176, H = 128;
  const m = new MapBuilder(W, H, '.');
  // a ragged sea along the south and east edges
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const coast = Math.min(H - 1 - y, W - 1 - x) + (hash2(x >> 2, y >> 2, 3) - 0.5) * 6;
    if (coast < 6) m.set(x, y, '~');
  }
  // lakes
  const lakes: [number, number, number, number][] = [[40, 30, 9, 6], [120, 40, 12, 8], [70, 90, 7, 10], [150, 95, 6, 5], [20, 100, 8, 6]];
  lakes.forEach(([cx, cy, rx, ry], i) => { m.blob(cx, cy, rx, ry, '~', 0.25, 10 + i); });
  // a river winding from the north edge to the sea
  let rx = 96;
  for (let y = 0; y < H; y++) {
    rx += Math.round((hash2(0, y >> 2, 21) - 0.5) * 2);
    for (let w = 0; w < 3; w++) m.set(rx + w, y, '~');
  }
  m.edge('.', '~', ':', 1); // beaches
  // rocky patches and flower meadows
  for (let i = 0; i < 14; i++) m.blob(10 + hash2(i, 0, 31) * 150, 8 + hash2(i, 1, 31) * 108, 3 + hash2(i, 2, 31) * 5, 2 + hash2(i, 3, 31) * 4, 's', 0.3, 40 + i, ['.']);
  for (let i = 0; i < 24; i++) m.blob(8 + hash2(i, 0, 51) * 155, 6 + hash2(i, 1, 51) * 112, 2 + hash2(i, 2, 51) * 4, 2 + hash2(i, 3, 51) * 3, ',', 0.3, 60 + i, ['.']);
  // paths: a cross-country road and a few branches, with a bridge over the river
  m.line(4, 60, 150, 64, '=', 2, ['.', ',', 's', ':']);
  m.line(30, 6, 34, 118, '=', 2, ['.', ',', 's', ':']);
  m.line(140, 10, 120, 110, '=', 2, ['.', ',', 's', ':']);
  for (let y = 60; y < 66; y++) for (let x = 90; x < 106; x++) if (m.get(x, y) === '~') m.set(x, y, '=');
  // woods
  for (let i = 0; i < 260; i++) {
    const x = Math.floor(hash2(i, 0, 71) * W), y = Math.floor(hash2(i, 1, 71) * H);
    if (m.get(x, y) === '.' && hash2(x >> 3, y >> 3, 72) > 0.45) m.obj(x, y, hash2(i, 2, 71) > 0.8 ? 'oak' : 'tree');
  }
  m.set(30, 64, '=');
  return m.build('testfield', 'Test field', { x: 30, y: 62 }, { x: 30, y: 62 });
}
