import { describe, expect, it } from 'vitest';
import { DIALOGUES } from '../src/data/dialogues';
import { EAST_OX, town } from '../src/data/maps/layout';
import { ITEMS } from '../src/data/items';
import { buildMainland } from '../src/data/maps/mainland';
import { buildSaltmarrow } from '../src/data/maps/saltmarrow';
import { OBJECTS } from '../src/data/objects';
import { RECIPE } from '../src/data/recipes';
import { SHOPS } from '../src/data/shops';
import { Game } from '../src/game/game';
import { simulateMany } from '../src/game/bossSim';
import { count, freeSlots } from '../src/game/inventory';
import { findPath } from '../src/game/pathfinding';
import { World } from '../src/game/world';

const map = buildMainland();
const world = new World(map);
const bank = world.nearestFree(town(47, 57).x, town(47, 57).y);
const spawn = (id: string) => map.spawns.find((s) => s.npc === id)!;
const path = (x: number, y: number) => findPath(world.walkable, bank, [world.nearestFree(x, y)], { maxNodes: 80000 });
const game = () => new Game(buildSaltmarrow(), 42);

describe('Mossgrove', () => {
  it('opens the northern road to the camp and lodge but keeps the other gates barred', () => {
    for (const id of ['camp_sawyer', 'camp_cook', 'ranger_ilsa']) {
      expect(spawn(id), id).toBeTruthy();
      expect(path(spawn(id).x, spawn(id).y), id).not.toBeNull();
    }
    expect(map.objects.some((o) => o.id === 'gate_closed' && o.x > EAST_OX + 140 && o.y < 200)).toBe(true);
    expect(map.objects.some((o) => o.id === 'gate_closed' && o.y > 220)).toBe(true);
    expect(path(EAST_OX + 226, 70), 'Copperhill remains closed').toBeNull();
    expect(path(EAST_OX + 224, 192), 'Fenwick remains closed').toBeNull();
    expect(path(EAST_OX + 130, 239), 'the Sunscar road remains closed').toBeNull();
  });

  it('places reachable landmarks and working woodland resources', () => {
    for (const id of ['elder_stump', 'singing_stone', 'warren_entrance', 'hollow_entrance']) {
      const o = map.objects.find((v) => v.id === id);
      expect(o, id).toBeTruthy();
      expect(path(o!.x, o!.y), id).not.toBeNull();
    }
    const willow = map.objects.find((o) => o.id === 'willow_tree');
    expect(willow).toBeTruthy();
    expect(OBJECTS.willow_tree.resource?.yields[0]).toMatchObject({ item: 'willow_logs', level: 30 });
    expect(OBJECTS.woodland_herbs.resource?.yields[0]).toMatchObject({ item: 'comfrey', level: 15 });
    expect(OBJECTS.woodland_mushrooms.resource?.yields[0]).toMatchObject({ item: 'woodland_mushroom', level: 10 });
    expect(RECIPE.willow_shafts.inputs.willow_logs).toBe(1);
    expect(map.objects.some((o) => o.id === 'river_spot' && o.y < 60 && o.x > EAST_OX + 80 && o.x < EAST_OX + 110)).toBe(true);
    expect(map.objects.some((o) => o.id === 'woodland_waterfall')).toBe(true);
    expect(SHOPS.camp_axes.stock.map((s) => s.item)).toEqual(expect.arrayContaining(['bronze_axe', 'iron_axe', 'steel_axe']));
    expect(ITEMS.steel_axe.tool!.power).toBeGreaterThan(ITEMS.iron_axe.tool!.power);
  });

  it('keeps each monster group on walkable ground within its assigned area', () => {
    for (const id of ['goblin', 'forest_spider', 'wolf', 'thornling']) {
      const group = map.spawns.filter((s) => s.npc === id && s.packId?.startsWith('mossgrove:'));
      expect(group.length, id).toBeGreaterThan(1);
      for (const s of group) {
        expect(world.walkable(s.x, s.y), `${id} at ${s.x},${s.y}`).toBe(true);
        expect(path(s.x, s.y), `${id} at ${s.x},${s.y}`).not.toBeNull();
        expect(s.wanderArea).toBeDefined();
        const a = s.wanderArea!;
        expect(s.x).toBeGreaterThanOrEqual(a.x);
        expect(s.y).toBeGreaterThanOrEqual(a.y);
        expect(s.x).toBeLessThan(a.x + a.w);
        expect(s.y).toBeLessThan(a.y + a.h);
      }
    }
  });

  it('lets a prepared early-game fighter defeat each woodland foe', () => {
    for (const id of ['goblin', 'forest_spider', 'wolf', 'thornling']) {
      const target = spawn(id);
      const result = simulateMany({
        map: 'mainland', boss: id, start: { x: target.x, y: target.y + 3 }, bot: 'skilled', maxTicks: 300,
        loadout: { levels: { attack: 10, strength: 10, defence: 10, vitality: 15 }, gear: ['bronze_sword', 'wooden_shield', 'bronze_platebody'], food: { id: 'trout', qty: 6 }, style: 'aggressive' },
      }, 8);
      expect(result.rate, id).toBeGreaterThanOrEqual(0.75);
    }
  }, 30000);

  it('saws a log only when the fee is available, even with a full inventory', () => {
    const g = game();
    g.giveItem('logs');
    g.sawPlank();
    expect(count(g.player.inventory, 'logs')).toBe(1);
    expect(count(g.player.inventory, 'plank')).toBe(0);
    g.giveItem('coins', 6);
    while (freeSlots(g.player.inventory)) g.giveItem('bones');
    g.sawPlank();
    expect(count(g.player.inventory, 'logs')).toBe(0);
    expect(count(g.player.inventory, 'coins')).toBe(1);
    expect(count(g.player.inventory, 'plank')).toBe(1);
    g.sawPlank();
    expect(count(g.player.inventory, 'plank')).toBe(1);
    expect(count(g.player.inventory, 'coins')).toBe(1);
    expect(DIALOGUES.camp_sawyer.nodes.a.options?.some((o) => o.action)).toBe(true);
  });

  it('makes a usable shield from a plank and a hammer', () => {
    const g = game();
    g.giveItem('plank'); g.giveItem('hammer');
    const index = (id: string) => g.player.inventory.findIndex((s) => s?.id === id);
    g.useItemOnItem(index('plank'), index('hammer'));
    for (let i = 0; i < 10; i++) g.tick();
    expect(count(g.player.inventory, 'plank')).toBe(0);
    expect(count(g.player.inventory, 'wooden_shield')).toBe(1);
  });
});
