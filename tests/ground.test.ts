import { describe, expect, it } from 'vitest';
import { TILE } from '../src/core/constants';
import { MAP_BUILDERS } from '../src/data/maps';
import { World } from '../src/game/world';
import { GroundLayer, type GroundSurface } from '../src/render/ground';
import { CHUNK, paintGroundChunk, paintGroundChunkNow } from '../src/render/tiles';

/** Compares a chunk with the same window cut from a whole-map paint; returns the first differing pixel. */
function firstDiff(whole: { w: number; frames: Uint8ClampedArray[] }, part: { x0: number; y0: number; w: number; h: number; frames: Uint8ClampedArray[] }) {
  for (let f = 0; f < 2; f++) {
    const a = whole.frames[f] ?? whole.frames[0], b = part.frames[f] ?? part.frames[0];
    for (let y = 0; y < part.h; y++) for (let x = 0; x < part.w; x++) {
      const i = (y * part.w + x) * 4, j = ((part.y0 + y) * whole.w + part.x0 + x) * 4;
      for (let c = 0; c < 4; c++) if (a[j + c] !== b[i + c]) return { f, x: part.x0 + x, y: part.y0 + y };
    }
  }
  return null;
}

describe('chunked ground', () => {
  it('chunks match one whole-map paint pixel for pixel, so they meet without seams', () => {
    for (const id of ['saltmarrow', 'saltmarrow_cellar']) {
      const world = new World(MAP_BUILDERS[id]());
      const whole = paintGroundChunkNow(world, 0, 0, Math.max(world.width, world.height));
      expect(whole.w).toBe(world.width * TILE);
      for (let cy = 0; cy * CHUNK < world.height; cy++) for (let cx = 0; cx * CHUNK < world.width; cx++) {
        const part = paintGroundChunkNow(world, cx * CHUNK, cy * CHUNK);
        expect(firstDiff(whole, part), `${id} chunk ${cx},${cy}`).toBeNull();
      }
    }
  }, 60_000);

  it('clips edge chunks to the map, and keeps a second frame only where there is water', () => {
    const world = new World(MAP_BUILDERS.saltmarrow_cellar());
    const c = paintGroundChunkNow(world, 0, 0);
    expect([c.w, c.h]).toEqual([world.width * TILE, world.height * TILE]);
    expect(c.frames).toHaveLength(1); // a stone cellar has no water to animate
    const sea = paintGroundChunkNow(new World(MAP_BUILDERS.saltmarrow()), 32, 32);
    expect(sea.frames).toHaveLength(2);
  });

  it('paints in small steps, so a chunk can be spread over several frames', () => {
    const world = new World(MAP_BUILDERS.testfield());
    const gen = paintGroundChunk(world, 32, 32);
    const times: number[] = [];
    for (;;) {
      const t0 = performance.now();
      const r = gen.next();
      times.push(performance.now() - t0);
      if (r.done) break;
    }
    expect(times.length).toBeGreaterThan(20);
    // Generous for slow CI machines; a desktop takes a few milliseconds per step. One step may hit a
    // garbage-collection pause or JIT warm-up under load, so the second-slowest step is the one judged.
    times.sort((a, b) => b - a);
    expect(times[1]).toBeLessThan(60);
  });

  it('the test field is 176 × 128 and walkable from its start', () => {
    const map = MAP_BUILDERS.testfield();
    expect([map.width, map.height]).toEqual([176, 128]);
    const world = new World(map);
    expect(world.walkable(map.playerStart.x, map.playerStart.y)).toBe(true);
  });
});

// ── the chunk cache, with a fake surface instead of canvases ──

interface FakeImg { width: number; height: number; draws?: { x: number; y: number; w: number; h: number }[] }
const fakeSurface: GroundSurface<FakeImg> = {
  image: (_data, w, h) => ({ width: w, height: h }),
  blank: (w, h) => ({ width: w, height: h, draws: [] }),
  drawInto: (target, _img, x, y, w, h) => { target.draws?.push({ x, y, w, h }); },
};
const SPAN = CHUNK * TILE;

describe('ground chunk cache', () => {
  const world = new World(MAP_BUILDERS.testfield());

  it('paints the chunks in view at once and blits exactly the view', () => {
    const g = new GroundLayer(world, fakeSurface);
    const blits: { sw: number; sh: number }[] = [];
    // a 300 × 200 px view straddling four chunks
    g.draw(SPAN - 150, SPAN - 100, SPAN + 150, SPAN + 100, 0, (_img, _sx, _sy, sw, sh) => blits.push({ sw, sh }));
    expect(blits).toHaveLength(4);
    expect(blits.reduce((a, b) => a + b.sw * b.sh, 0)).toBe(300 * 200);
    expect(g.stats().syncPaints).toBeGreaterThanOrEqual(4);
  });

  it('paints ahead in the background, so walking across the map never stalls', () => {
    const g = new GroundLayer(world, fakeSurface);
    const view = (x: number, y: number) => [x, y, x + 420, y + 200] as const;
    g.draw(...view(400, 900), 0, () => {});
    const atArrival = g.stats().syncPaints;
    // run east one tile per step, giving the painter a generous slice each step
    for (let x = 400; x < 2400; x += TILE) {
      g.draw(...view(x, 900), 0, () => {});
      g.work(...view(x, 900), 50);
    }
    expect(g.stats().syncPaints).toBe(atArrival);
  }, 60_000);

  it('keeps to its byte budget, but never drops chunks near the view', () => {
    const g = new GroundLayer(world, fakeSurface, 1); // a budget of one byte: only kept chunks survive
    for (let i = 0; i < 40; i++) {
      g.draw(100, 100, 500, 300, 0, () => {});
      g.work(100, 100, 500, 300, 50);
    }
    const s = g.stats();
    expect(s.mapped).toBeGreaterThan(s.chunks); // map-only chunks were painted, then dropped
    expect(s.chunks).toBeGreaterThan(0); // the ones near the view stayed
    const before = s.syncPaints;
    g.draw(100, 100, 500, 300, 0, () => {});
    expect(g.stats().syncPaints).toBe(before);
  }, 60_000);

  it('fills the map image with every chunk, once each', () => {
    const g = new GroundLayer(world, fakeSurface);
    g.draw(0, 0, 400, 200, 0, () => {});
    let more = true;
    for (let i = 0; i < 400 && more; i++) more = g.work(0, 0, 400, 200, 50);
    expect(more).toBe(false);
    expect(g.stats().mapped).toBe(g.cols * g.rows);
    expect(g.mapImage.draws).toHaveLength(g.cols * g.rows);
  }, 60_000);

  it('with the world map open, fills the map image out from the map\'s centre first', () => {
    const g = new GroundLayer(world, fakeSurface);
    g.draw(8, 8, 24, 24, 0, () => {});
    // a generous slice, so the chunks near the view are done and the map image is next
    for (let i = 0; i < 20 && g.stats().mapped < 9; i++) g.work(8, 8, 24, 24, 50);
    const far = { x: (g.cols - 0.5) * SPAN, y: (g.rows - 0.5) * SPAN, ms: 50 };
    // the chunk under way is finished first; the next one is the far corner, not one near the view
    const corner = () => g.pending === g.cols * g.rows - 1
      || !!g.mapImage.draws?.some((d) => d.x === (g.cols - 1) * SPAN * g.mapK && d.y === (g.rows - 1) * SPAN * g.mapK);
    for (let i = 0; i < 6 && !corner(); i++) g.work(8, 8, 24, 24, 0.01, far);
    expect(corner()).toBe(true);
  }, 60_000);

  it('drops a map-image job as soon as a chunk near the view is missing', () => {
    const g = new GroundLayer(world, fakeSurface);
    // a small view in the top-left chunk: nothing else is near, so the painter starts on the map image
    g.draw(8, 8, 24, 24, 0, () => {});
    g.work(8, 8, 24, 24, 0.01);
    const mapJob = g.pending;
    expect(mapJob).toBeGreaterThanOrEqual(0);
    // step to the chunk edge on the side the map job isn't on: that neighbour is now near
    const right = mapJob !== 1;
    const v: [number, number, number, number] = right ? [SPAN - 40, 8, SPAN - 24, 24] : [8, SPAN - 40, 24, SPAN - 24];
    g.draw(...v, 0, () => {});
    g.work(...v, 0.01);
    expect(g.pending).toBe(right ? 1 : g.cols);
  });
});
