import { describe, expect, it } from 'vitest';
import { FERRY_LANDING } from '../src/data/dialogues';
import { BRINDLEWICK_AREA } from '../src/data/regions/mainland/map/brindlewick';
import { EAST_OX, port, town } from '../src/data/regions/mainland/map/layout';
import { buildMainland, lowerRiver } from '../src/data/regions/mainland/map/mainland';
import { buildSaltmarrow } from '../src/data/maps/saltmarrow';
import { COOKING, OBJECTS } from '../src/data/objects';
import { Game } from '../src/game/game';
import { count } from '../src/game/inventory';
import { findPath, type Pt } from '../src/game/pathfinding';
import { World } from '../src/game/world';

const map = buildMainland();
const world = new World(map);
const path = (a: Pt, b: Pt) => findPath(world.walkable, a, [b], { maxNodes: 80000 });
const objs = (id: string) => map.objects.filter((o) => o.id === id);
const spawn = (id: string) => map.spawns.find((s) => s.npc === id)!;

describe('S11a: the River Road', () => {
  it('the mainland grew west, and Gullwind kept its columns', () => {
    expect(map.width).toBe(288 + EAST_OX);
    expect(FERRY_LANDING.mainland).toEqual(port(5, 62));
    expect(map.playerStart).toEqual(port(5, 62));
    expect(BRINDLEWICK_AREA.x).toBe(40 + EAST_OX);
  });

  it('walks from the ferry to Brindlewick\'s bank, along a road of 60 to 100 tiles', () => {
    const bank = world.nearestFree(town(47, 57).x, town(47, 57).y);
    expect(path(FERRY_LANDING.mainland, bank), 'ferry to bank').not.toBeNull();
    // On the road only: from the Gull Water bridge's east end to Brindlewick's west lane.
    const road = (x: number, y: number) => world.walkable(x, y) && (world.tile(x, y) === '=' || world.tile(x, y) === '_');
    const start = port(37, 62), end = town(40, 62);
    const onRoad = findPath(road, { x: start.x, y: start.y }, [end], { maxNodes: 80000 });
    expect(onRoad, 'the road is unbroken').not.toBeNull();
    expect(onRoad!.length).toBeGreaterThanOrEqual(56);
    expect(onRoad!.length).toBeLessThanOrEqual(100);
  });

  it('reaches every gate from the bank', () => {
    const bank = world.nearestFree(town(47, 57).x, town(47, 57).y);
    const guards = map.spawns.filter((s) => s.npc === 'gate_guard');
    expect(guards.length).toBeGreaterThanOrEqual(2);
    for (const gd of guards) expect(path(bank, gd), `guard at ${gd.x},${gd.y}`).not.toBeNull();
  });

  it('puts the farm, the crossroads, the weir and the Saltings along it', () => {
    expect(spawn('maud')).toBeTruthy();
    for (const id of ['milestone', 'wayside_lamp', 'eel_trap', 'willow', 'beehive', 'apple_tree', 'hay_bale', 'scarecrow', 'washing_line', 'samphire']) {
      expect(objs(id).length, id).toBeGreaterThan(0);
    }
    const bank = world.nearestFree(town(47, 57).x, town(47, 57).y);
    expect(path(bank, world.nearestFree(spawn('maud').x, spawn('maud').y)), 'Farmer Maud').not.toBeNull();
    // The weir is a stone sill across the river: the south bank is reached over it.
    const [top, bot] = lowerRiver(72);
    for (let y = top; y <= bot; y++) expect(world.walkable(72, y + 64), `weir row ${y}`).toBe(true);
    // And the boardwalk crosses the estuary at the Saltings.
    const north = port(46, top - 4), south = port(46, 97);
    expect(path(north, south), 'the boardwalk').not.toBeNull();
  });

  it('keeps blocking scenery off roads, doors and where NPCs stand', () => {
    const spots = new Set(map.spawns.map((s) => s.y * map.width + s.x));
    const deliberate = new Set(['gate_closed', 'river_spot', 'eel_trap', 'lamp_road_stones']);
    for (const o of map.objects) {
      const def = OBJECTS[o.id];
      if (!def?.blocks || deliberate.has(o.id)) continue;
      const t = map.tiles[o.y * map.width + o.x];
      expect(t === '=' || t === 'D', `${o.id} on a road or door at ${o.x},${o.y}`).toBe(false);
      expect(spots.has(o.y * map.width + o.x), `${o.id} on a spawn at ${o.x},${o.y}`).toBe(false);
    }
  });

  it('has hills, a cliff you climb only at its gaps, and a cairn on the Knoll', () => {
    expect(map.heights).toBeDefined();
    expect(map.heights!.length).toBe(map.width * map.height);
    expect(Math.max(...map.heights!)).toBeGreaterThan(1);
    // Harrow Edge: a cliff row under the old lamp road, blocking, with ways up at x 44–46 and 70–72.
    const row = (x: number) => [...Array(12).keys()].map((k) => port(x, 34 + k)).filter((p) => world.tile(p.x, p.y) === 'c');
    expect(row(60).length).toBeGreaterThan(0);
    expect(row(45).length).toBe(0);
    const c = row(60)[0];
    expect(world.walkable(c.x, c.y)).toBe(false);
    const below = world.nearestFree(port(60, 46).x, port(60, 46).y), above = world.nearestFree(port(60, 36).x, port(60, 36).y);
    const up = path(below, above);
    expect(up, 'a way up').not.toBeNull();
    expect(up!.length, 'round by a gap, not straight up').toBeGreaterThan(14);
    expect(objs('cairn').length).toBe(1);
  });

  it('walls Brindlewick close round its houses, with watched gateways, and hedges the outskirts', () => {
    const wall = map.tiles.filter((t) => t === 'w').length;
    expect(wall).toBeGreaterThan(100);
    expect(world.walkable(town(50, 41).x, town(50, 41).y), 'the north wall').toBe(false);
    expect(map.spawns.filter((s) => s.npc === 'watchman' && s.x < EAST_OX + 100).length).toBe(4);
    expect(objs('gate_pier').length).toBe(6);
    // Through the west gateway from the River Road, and out of the north one to the old lamp road.
    const bank = world.nearestFree(town(47, 57).x, town(47, 57).y);
    expect(path(world.nearestFree(town(30, 62).x, town(30, 62).y), bank)!.length).toBeLessThan(30);
    expect(path(bank, world.nearestFree(town(56, 39).x, town(56, 39).y))!.length).toBeLessThan(40);
    // The outer ring is hedgerow now, not fence, and every wall, fence and hedge is drawn along a smooth line.
    expect(map.tiles.filter((t) => t === 'h').length).toBeGreaterThan(200);
    expect(map.boundaries!.map((b) => b.kind)).toEqual(expect.arrayContaining(['stone', 'fence', 'hedge']));
    for (const b of map.boundaries!) {
      for (let i = 4; i < b.pts.length; i += 4) expect(Math.hypot(b.pts[i] - b.pts[i - 4], b.pts[i + 1] - b.pts[i - 3])).toBeLessThan(1.5);
    }
  });

  it('makes the towns lived in: worn ground, animals, carts, lamps, gardens', () => {
    expect(map.wear).toBeDefined();
    const at = (p: { x: number; y: number }) => map.wear![p.y * map.width + p.x];
    expect(at(town(51, 50)), 'by the Goose').toBeGreaterThan(0.5);
    expect(at(town(51, 20)), 'out in the fields').toBe(0);
    for (const id of ['horse', 'horse_grey', 'dog', 'cat', 'cat_black', 'sheepdog']) expect(spawn(id), id).toBeTruthy();
    for (const id of ['street_lamp', 'town_bench_long', 'cart_goods_long', 'cart_hay_long', 'hitching_rail_long', 'trough', 'litter', 'straw', 'hollyhock', 'rose_bush', 'lavender', 'planter', 'cherry_tree', 'field_gate', 'garden_gate']) {
      expect(objs(id).length, id).toBeGreaterThan(0);
    }
    expect(map.boundaries!.some((b) => b.kind === 'picket')).toBe(true);
    // Every animal can get about (and can be reached to be patted).
    const bank = world.nearestFree(town(47, 57).x, town(47, 57).y);
    for (const id of ['dog', 'cat', 'horse']) expect(path(bank, world.nearestFree(spawn(id).x, spawn(id).y)), id).not.toBeNull();
  });

  it('Farmer Maud sells eggs and milk, and eggs fry on a range', () => {
    const g = new Game(buildSaltmarrow(), 42);
    g.player.quests.washed_ashore = 100;
    g.enterMap('mainland', spawn('maud').x, spawn('maud').y + 1);
    g.giveItem('coins', 100);
    g.openShop('thistledown');
    expect(g.buy('egg', 2)).toBe(2);
    expect(g.buy('milk', 1)).toBe(1);
    expect(count(g.player.inventory, 'egg')).toBe(2);
    expect(COOKING.find((c) => c.raw === 'egg')?.cooked).toBe('fried_egg');
  });
});
