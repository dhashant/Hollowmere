import { describe, expect, it } from 'vitest';
import { CRITTERS } from '../src/data/critters';
import { town } from '../src/data/regions/mainland/map/layout';
import { buildMainland } from '../src/data/regions/mainland/map/mainland';
import { buildSaltmarrow } from '../src/data/maps/saltmarrow';
import { NPCS } from '../src/data/npcs';
import { CRITTER_ACTIVE_RANGE, CRITTER_BUDGET, tickCritters } from '../src/game/critters';
import { Game } from '../src/game/game';
import { findPath } from '../src/game/pathfinding';
import { World } from '../src/game/world';
import { mulberry32 } from '../src/core/rng';

const map = buildMainland();
const world = new World(map);
const nearWater = (x: number, y: number, r: number) => {
  for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) if (world.tile(x + i, y + j) === '~') return true;
  return false;
};

/** A game on the mainland, the player standing at (x, y). */
function mainland(x: number, y: number) {
  const g = new Game(buildSaltmarrow(), 42);
  g.enterMap('mainland', x, y);
  return g;
}

describe('S11c: critters', () => {
  it('spawn only where they can live', () => {
    expect(map.critters!.length).toBeGreaterThan(200);
    for (const c of map.critters!) {
      const def = CRITTERS[c.id];
      expect(def, c.id).toBeDefined();
      const where = `${c.id} at ${c.x},${c.y}`;
      if (def.medium === 'water') expect(world.tile(c.x, c.y), where).toBe('~');
      if (def.medium === 'land') expect(world.walkable(c.x, c.y), where).toBe(true);
      if (c.id === 'crab' || c.id === 'oystercatcher' || c.id === 'heron' || c.id === 'frog') expect(nearWater(c.x, c.y, 3), where).toBe(true);
      if (c.id === 'dragonfly') expect(nearWater(c.x, c.y, 1), where).toBe(true);
    }
    // every kind turns up somewhere
    const kinds = new Set(map.critters!.map((c) => c.id));
    for (const id of Object.keys(CRITTERS)) expect(kinds.has(id), id).toBe(true);
  });

  it('never block the way: the player walks onto a sheep\'s tile', () => {
    const sheep = map.critters!.find((c) => c.id === 'sheep')!;
    const g = mainland(sheep.x - 3, sheep.y);
    g.walkTo(sheep.x, sheep.y);
    for (let i = 0; i < 10; i++) g.tick();
    expect([g.player.x, g.player.y]).toEqual([sheep.x, sheep.y]);
  });

  it('only those near the player tick, and never more than the budget', () => {
    const g = mainland(town(64, 60).x, town(64, 60).y);
    const list = g.critters;
    for (const c of list) { c.px = -1; c.py = -1; }
    tickCritters(list, g.world, g.player, 1, mulberry32(1));
    const ticked = list.filter((c) => c.px !== -1);
    expect(ticked.length).toBeLessThanOrEqual(CRITTER_BUDGET);
    for (const c of ticked) expect(Math.max(Math.abs(c.x - g.player.x), Math.abs(c.y - g.player.y))).toBeLessThanOrEqual(CRITTER_ACTIVE_RANGE + 3);
  });

  it('ducklings keep up with their mother', () => {
    const pond = town(80, 86);
    const g = mainland(pond.x, pond.y + 4);
    const duckling = g.critters.find((c) => c.def.id === 'duckling' && c.leader)!;
    const mother = duckling.leader!;
    for (let i = 0; i < 60; i++) {
      g.tick();
      expect(Math.max(Math.abs(duckling.x - mother.x), Math.abs(duckling.y - mother.y))).toBeLessThanOrEqual(3);
    }
  });

  it('leave the game\'s own random numbers alone', () => {
    const a = mainland(town(64, 60).x, town(64, 60).y), b = mainland(town(64, 60).x, town(64, 60).y);
    b.critters.length = 0;
    for (let i = 0; i < 200; i++) { a.tick(); b.tick(); }
    expect(a.rngPick([1, 2, 3, 4, 5, 6, 7, 8, 9])).toBe(b.rngPick([1, 2, 3, 4, 5, 6, 7, 8, 9]));
  });
});

describe('S11c: town life', () => {
  const walkers = map.spawns.filter((s) => s.route);

  it('every routine walks between stops that can be reached', () => {
    expect(walkers.map((w) => w.npc).sort()).toEqual(
      ['angler', 'carter', 'dockhand', 'dockhand2', 'millhand', 'townsfolk', 'townsfolk', 'townsfolk2', 'townsfolk2', 'townsfolk3', 'townsfolk4'],
    );
    for (const w of walkers) {
      const r = w.route!;
      for (const [i, s] of r.entries()) {
        expect(world.walkable(s.x, s.y), `${w.npc} stop ${i}`).toBe(true);
        const next = r[(i + 1) % r.length];
        expect(findPath(world.walkable, s, [next], { maxNodes: 12000 }), `${w.npc} leg ${i}`).not.toBeNull();
      }
    }
  });

  it('a routine goes round: the miller\'s lad carries flour to the baker and comes back', () => {
    const g = mainland(town(64, 64).x, town(64, 64).y);
    const lad = g.npcs.find((n) => n.def.id === 'millhand')!;
    const [mill, baker] = lad.route!;
    let carried = false, atBaker = false, back = false;
    const trail: string[] = [];
    for (let i = 0; i < 400; i++) {
      g.tick();
      trail.push(`${lad.x},${lad.y}${lad.carry ? '*' : ''}`);
      if (lad.carry === 'sack') carried = true;
      if (lad.x === baker.x && lad.y === baker.y) atBaker = true;
      if (atBaker && Math.max(Math.abs(lad.x - mill.x), Math.abs(lad.y - mill.y)) <= 1) back = true;
    }
    expect(carried).toBe(true);
    expect(atBaker, trail.join(' ')).toBe(true);
    expect(back).toBe(true);
  });

  it('people near the player say a line now and then, one bubble at a time', () => {
    const g = mainland(town(64, 56).x, town(64, 56).y);
    const said = new Set<string>();
    for (let i = 0; i < 900; i++) {
      g.tick();
      const talking = g.npcs.filter((n) => n.say && g.tickCount < n.say.until);
      expect(talking.length).toBeLessThanOrEqual(1);
      for (const n of talking) { expect(NPCS[n.def.id].chatter).toContain(n.say!.text); said.add(n.say!.text); }
    }
    expect(said.size).toBeGreaterThan(2);
  }, 20000);
});
