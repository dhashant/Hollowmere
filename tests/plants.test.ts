import { describe, expect, it } from 'vitest';
import { buildMainland, PLANT_PATCHES } from '../src/data/regions/mainland/map/mainland';
import { OBJECTS } from '../src/data/objects';

// S11b: plants by habitat (docs/10 §3).
const map = buildMainland();
const tile = (x: number, y: number) => map.tiles[y * map.width + x];
const at = new Map(map.objects.map((o) => [`${o.x},${o.y}`, o.id]));
const objs = (id: string) => map.objects.filter((o) => o.id === id);
/** The nearest distance (in tiles, Chebyshev) from (x, y) to a tile that passes `test`, up to r. */
const within = (x: number, y: number, r: number, test: (t: string) => boolean) => {
  for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) if (test(tile(x + i, y + j))) return true;
  return false;
};

describe('S11b: plants by habitat', () => {
  it('grows every plant somewhere, and plenty of each', () => {
    for (const id of PLANT_PATCHES) expect(objs(id).length, id).toBeGreaterThan(10);
    for (const id of ['alder', 'hazel', 'hawthorn', 'elder', 'old_stump', 'veg_bed', 'herb_pots', 'climbing_rose']) expect(objs(id).length, id).toBeGreaterThan(0);
  });

  it('puts each plant in its habitat', () => {
    for (const o of objs('lilies')) expect(tile(o.x, o.y), `lilies at ${o.x},${o.y}`).toBe('~');
    for (const id of ['marram', 'thrift', 'sea_lavender', 'shells', 'driftwood']) {
      for (const o of objs(id)) expect(within(o.x, o.y, 2, (t) => t === '~'), `${id} at ${o.x},${o.y} is by water`).toBe(true);
    }
    // yellow flags stand at the water's edge, or out in the bog's wet meadows
    const flags = objs('irises'), wet = flags.filter((o) => within(o.x, o.y, 3, (t) => t === '~')).length;
    expect(wet / flags.length).toBeGreaterThan(0.6);
    // the shore's plants are by the sea, the river's irises up the river and in the bog: never the same stretch
    const shore = new Set(['marram', 'thrift', 'sea_lavender', 'shells', 'driftwood']);
    for (const o of map.objects) {
      if (!shore.has(o.id)) continue;
      for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) expect(at.get(`${o.x + i},${o.y + j}`), `${o.id} beside irises`).not.toBe('irises');
    }
    // wood-edge plants stand near trees (the edge runs a little way out from a grove)
    const trees = new Set(['tree', 'oak', 'pine', 'birch']);
    const nearTree = (x: number, y: number) => {
      for (let j = -6; j <= 6; j++) for (let i = -6; i <= 6; i++) if (trees.has(at.get(`${x + i},${y + j}`) ?? '')) return true;
      return false;
    };
    for (const id of ['ferns', 'hazel', 'hawthorn', 'elder']) {
      const list = objs(id), near = list.filter((o) => nearTree(o.x, o.y)).length;
      expect(near / list.length, id).toBeGreaterThan(0.8);
    }
  });

  it('sows meadow flowers in drifts, one kind to a patch', () => {
    const meadow = new Set(['poppies', 'daisies', 'buttercups', 'cornflowers', 'clover']);
    const flowers = map.objects.filter((o) => meadow.has(o.id) && !within(o.x, o.y, 3, (t) => t === '=')); // roadsides mix
    let same = 0, all = 0;
    for (const o of flowers) for (const p of flowers) {
      if (p === o || Math.max(Math.abs(p.x - o.x), Math.abs(p.y - o.y)) > 3) continue;
      all++;
      if (p.id === o.id) same++;
    }
    expect(all).toBeGreaterThan(200);
    expect(same / all).toBeGreaterThan(0.75); // confetti would be about one in five
  });

  it('keeps plants walkable, and blocking ones off roads with a way round', () => {
    for (const id of PLANT_PATCHES) expect(OBJECTS[id].blocks, id).toBe(false);
    const grown = new Set(['alder', 'hazel', 'hawthorn', 'elder', 'old_stump']);
    for (const o of map.objects) {
      if (!grown.has(o.id)) continue;
      expect(tile(o.x, o.y), `${o.id} at ${o.x},${o.y}`).not.toBe('=');
      for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
        const n = at.get(`${o.x + i},${o.y + j}`);
        if ((i || j) && n) expect(OBJECTS[n].blocks, `${o.id}@${o.x},${o.y} beside ${n}`).toBe(false);
      }
    }
  });
});
