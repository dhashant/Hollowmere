import { describe, expect, it } from 'vitest';
import { MAP_BUILDERS } from '../src/data/maps';
import { buildSaltmarrow } from '../src/data/maps/saltmarrow';
import { OBJECTS } from '../src/data/objects';
import { Game } from '../src/game/game';
import { add, count } from '../src/game/inventory';
import { apply, serialize } from '../src/game/save';
import { World } from '../src/game/world';

const newGame = () => new Game(buildSaltmarrow(), 42);
const run = (g: Game, ticks: number, until?: () => boolean) => {
  for (let i = 0; i < ticks; i++) { g.tick(); if (until?.()) return i; }
  return ticks;
};
const objAt = (g: Game, id: string) => [...g.world.objects.values()].find((o) => o.def.id === id)!;
const roundTrip = (g: Game) => { const g2 = newGame(); apply(g2, JSON.parse(JSON.stringify(serialize(g)))); return g2; };

describe('map data', () => {
  it('every map builds under its own id, and every link leads to a walkable tile on a real map', () => {
    for (const [id, build] of Object.entries(MAP_BUILDERS)) {
      const map = build();
      expect(map.id).toBe(id);
      const world = new World(map);
      expect(world.walkable(map.playerStart.x, map.playerStart.y), `${id} start`).toBe(true);
      expect(world.walkable(map.respawn.x, map.respawn.y), `${id} respawn`).toBe(true);
      for (const l of map.links) {
        expect(MAP_BUILDERS[l.to], `${id} → ${l.to}`).toBeTruthy();
        const dest = MAP_BUILDERS[l.to]();
        expect(new World(dest).walkable(l.tx, l.ty), `${id} → ${l.to} lands on (${l.tx}, ${l.ty})`).toBe(true);
        // Landing on another link would bounce the player straight back.
        expect(dest.links.some((d) => d.kind === 'step' && d.x === l.tx && d.y === l.ty), `${id} → ${l.to} lands on a step link`).toBe(false);
        if (l.kind === 'object') {
          const o = world.objectAt(l.x, l.y);
          expect(o?.def.actions.length, `${id} link at (${l.x}, ${l.y}) needs an object with an action`).toBeGreaterThan(0);
        }
      }
    }
    expect(OBJECTS.trapdoor && OBJECTS.ladder_up).toBeTruthy();
  }, 30000);

  it('garden plants never grow over a wall, fence or hedge', () => {
    // A tall plant just south of one grows up through it; any plant just north of one hides its rails.
    const tall = new Set(['hollyhock', 'climbing_rose']);
    const garden = new Set([...tall, 'rose_bush', 'lavender', 'herb_pots', 'beehive', 'planter']);
    const boundary = (map: { tiles: string[] | string; width: number; height: number }, x: number, y: number) =>
      y >= 0 && y < map.height && 'xhw'.includes(map.tiles[y * map.width + x]);
    for (const [id, build] of Object.entries(MAP_BUILDERS)) {
      const map = build();
      for (const o of map.objects) {
        if (tall.has(o.id)) expect(boundary(map, o.x, o.y - 1), `${id}: ${o.id} at (${o.x}, ${o.y}) under a boundary`).toBe(false);
        if (garden.has(o.id)) expect(boundary(map, o.x, o.y + 1), `${id}: ${o.id} at (${o.x}, ${o.y}) over a boundary`).toBe(false);
      }
    }
  });
});

describe('moving between maps (S3)', () => {
  it('climbs down the kitchen trapdoor into the cellar and back up', () => {
    const g = newGame();
    g.teleport(39, 15);
    g.interact({ type: 'object', obj: objAt(g, 'trapdoor'), option: 'Climb-down' });
    run(g, 10, () => g.map.id === 'saltmarrow_cellar');
    expect(g.map.id).toBe('saltmarrow_cellar');
    expect([g.player.x, g.player.y]).toEqual([2, 2]);
    expect(g.npcs.every((n) => n.def.id === 'giant_rat')).toBe(true);
    g.interact({ type: 'object', obj: objAt(g, 'ladder_up'), option: 'Climb-up' });
    run(g, 10, () => g.map.id === 'saltmarrow');
    expect(g.map.id).toBe('saltmarrow');
    expect([g.player.x, g.player.y]).toEqual([39, 15]);
  });

  it('waits one tick before moving (for the fade) and ignores input meanwhile', () => {
    const g = newGame();
    g.teleport(39, 15);
    g.startTravel('saltmarrow_cellar', 2, 2);
    expect(g.travel).not.toBeNull();
    g.walkTo(31, 21);
    expect(g.player.path).toEqual([]);
    const seq = g.mapSeq;
    g.tick();
    expect(g.map.id).toBe('saltmarrow_cellar');
    expect(g.travel).toBeNull();
    expect(g.mapSeq).toBe(seq + 1);
  });

  it('each map keeps its own state while you are away', () => {
    const g = newGame();
    g.enterMap('saltmarrow_cellar', 2, 2);
    const rat = g.npcs[0];
    rat.dead = true;
    rat.respawnAt = g.tickCount + 1000;
    g.enterMap('saltmarrow', 39, 15);
    run(g, 20);
    g.enterMap('saltmarrow_cellar', 2, 2);
    expect(g.npcs[0]).toBe(rat);
    expect(rat.dead).toBe(true);
    g.tickCount = rat.respawnAt; // time passes; it respawns on the next tick here
    g.tick();
    expect(rat.dead).toBe(false);
  });

  it('a step link (a doorway or cave mouth) fires when walked onto', () => {
    const g = newGame();
    g.map.links.push({ x: 31, y: 22, to: 'saltmarrow_cellar', tx: 5, ty: 5, kind: 'step' });
    g.teleport(31, 21);
    g.walkTo(31, 22);
    run(g, 6, () => g.map.id === 'saltmarrow_cellar');
    expect(g.map.id).toBe('saltmarrow_cellar');
    expect([g.player.x, g.player.y]).toEqual([5, 5]);
  });

  it('walking away from (or leaving the map during) a conversation frees the NPC', () => {
    const g = newGame();
    const juno = g.npcs.find((n) => n.def.id === 'juno')!;
    g.startDialogue(juno);
    g.walkTo(31, 21);
    expect(g.dialogue).toBeNull();
    expect(juno.talkingUntil).toBeLessThanOrEqual(g.tickCount + 3);
    g.startDialogue(juno);
    g.enterMap('saltmarrow_cellar', 2, 2);
    expect(juno.talkingUntil).toBeLessThanOrEqual(g.tickCount + 3);
  });

  it('refuses links to maps that do not exist yet', () => {
    const g = newGame();
    g.startTravel('gullwind', 1, 1);
    expect(g.travel).toBeNull();
    expect(g.enterMap('nowhere', 1, 1)).toBe(false);
    expect(g.map.id).toBe('saltmarrow');
  });

  it('saves and loads on either side', () => {
    const g = newGame();
    g.enterMap('saltmarrow_cellar', 5, 4);
    const down = roundTrip(g);
    expect(down.map.id).toBe('saltmarrow_cellar');
    expect([down.player.x, down.player.y]).toEqual([5, 4]);
    down.enterMap('saltmarrow', 39, 15);
    const up = roundTrip(down);
    expect(up.map.id).toBe('saltmarrow');
    expect([up.player.x, up.player.y]).toEqual([39, 15]);
  });

  it('older saves, unknown maps and bad positions load somewhere safe', () => {
    const g = newGame();
    g.teleport(31, 21);
    const data = JSON.parse(JSON.stringify(serialize(g)));
    delete data.map; // a save from before S3
    const a = newGame(); apply(a, data);
    expect([a.map.id, a.player.x, a.player.y]).toEqual(['saltmarrow', 31, 21]);
    data.map = 'atlantis';
    const b = newGame(); apply(b, data);
    expect(b.map.id).toBe('saltmarrow');
    data.map = 'saltmarrow_cellar';
    data.player.x = 40; data.player.y = 40; // off the cellar
    const c = newGame(); apply(c, data);
    expect([c.map.id, c.player.x, c.player.y]).toEqual(['saltmarrow', c.map.respawn.x, c.map.respawn.y]);
  });

  it('dying underground leaves the gravestone there and respawns at home; it survives a save', () => {
    const g = newGame();
    g.enterMap('saltmarrow_cellar', 5, 4);
    add(g.player.inventory, 'logs', 5);
    for (const id of ['bronze_sword', 'wooden_shield', 'iron_sword']) add(g.player.inventory, id, 1);
    g.player.curHp = 1;
    (g as unknown as { playerDeath(): void }).playerDeath();
    expect(g.map.id).toBe('saltmarrow');
    expect([g.player.x, g.player.y]).toEqual([g.map.respawn.x, g.map.respawn.y]);
    expect(g.gravestone).toBeUndefined(); // not on this map
    expect(g.gravestoneAt?.area.map.id).toBe('saltmarrow_cellar');
    const g2 = roundTrip(g);
    expect(g2.gravestoneAt?.area.map.id).toBe('saltmarrow_cellar');
    expect(g2.gravestoneAt?.obj.items?.some((s) => s.id === 'logs')).toBe(true);
    expect(count(g2.player.inventory, 'iron_sword')).toBe(1); // the 3 most valuable were kept
  });
});

describe('things that stand together are one image (docs/11 §1.3)', () => {
  // Pieces that would show gaps beside their own kind (barrels and crates beside each other, the
  // small scatter beside anything grown): each has a group sprite or a long version.
  const SINGLE = new Set(['barrel', 'crate', 'pew', 'back_bar', 'shelf_goods', 'tall_grass', 'pebbles', 'mushrooms']);
  const FOOT = new Set(['boulder', 'shrub', 'reeds', 'fallen_log']);
  for (const [id, build] of Object.entries(MAP_BUILDERS)) {
    if (id === 'testfield') continue; // the benchmark's scatter, never played
    it(`${id}: no single pieces side by side`, () => {
      const m = build();
      const at = new Map(m.objects.map((o) => [`${o.x},${o.y}`, o.id]));
      const bad: string[] = [];
      for (const o of m.objects) {
        if (!SINGLE.has(o.id)) continue;
        for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
          const n = at.get(`${o.x + i},${o.y + j}`);
          if (!(i || j) || !n) continue;
          const goods = (s: string) => s === 'barrel' || s === 'crate', small = (s: string) => s === 'tall_grass' || s === 'pebbles' || s === 'mushrooms';
          if (n === o.id || (goods(o.id) && goods(n)) || (small(o.id) && (small(n) || FOOT.has(n)))) bad.push(`${o.id}@${o.x},${o.y}+${n}`);
        }
      }
      expect(bad.slice(0, 5)).toEqual([]);
      // Patches drawn centred (clumps, wildflowers, ferns, lilies…) are a little bigger than a tile:
      // two side by side would overlap as two images, so each keeps a tile from the next.
      const patch = (id: string | undefined) => !!id && !!OBJECTS[id]?.centre;
      const touching = m.objects.filter((o) => patch(o.id) && [[1, 0], [0, 1], [1, 1], [-1, 1]].some(([i, j]) => patch(at.get(`${o.x + i},${o.y + j}`))));
      expect(touching.slice(0, 5).map((o) => `${o.id}@${o.x},${o.y}`)).toEqual([]);
      for (const o of m.objects) expect(OBJECTS[o.id], o.id).toBeTruthy();
    });

    it(`${id}: long furniture keeps its other half`, () => {
      const m = build();
      const at = new Map(m.objects.map((o) => [`${o.x},${o.y}`, o.id]));
      const bad: string[] = [];
      for (const o of m.objects) {
        const wide = OBJECTS[o.id]?.wide;
        if (wide) for (let i = 1; i < wide; i++) if (at.get(`${o.x + i},${o.y}`) !== `${o.id}_part`) bad.push(`${o.id}@${o.x},${o.y}`);
        if (o.id.endsWith('_part') && !OBJECTS[at.get(`${o.x - 1},${o.y}`) ?? '']?.wide && !at.get(`${o.x - 1},${o.y}`)?.endsWith('_part')) bad.push(`orphan ${o.id}@${o.x},${o.y}`);
      }
      expect(bad.slice(0, 5)).toEqual([]);
    });
  }
});
