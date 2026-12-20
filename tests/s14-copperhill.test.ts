import { describe, expect, it } from 'vitest';
import { EAST_OX, town } from '../src/data/regions/mainland/map/layout';
import { buildMainland } from '../src/data/regions/mainland/map/mainland';
import { buildSaltmarrow } from '../src/data/maps/saltmarrow';
import { ITEMS } from '../src/data/items';
import { QUESTS } from '../src/data/quests';
import { RECIPE } from '../src/data/recipes';
import { SHOPS } from '../src/data/shops';
import { DIALOGUES } from '../src/data/dialogues';
import { Game } from '../src/game/game';
import { count } from '../src/game/inventory';
import { findPath, neighbours8 } from '../src/game/pathfinding';
import { apply, serialize } from '../src/game/save';
import { payPrice, payTotal } from '../src/game/shop';
import { xpForLevel } from '../src/game/skills';
import { canStartQuest } from '../src/game/trees';
import { World } from '../src/game/world';

const map = buildMainland(), world = new World(map);
const from = town(47, 57);
const reachable = (p: { x: number; y: number }) =>
  findPath(world.walkable, world.nearestFree(from.x, from.y), [p, ...neighbours8(p)].filter((q) => world.walkable(q.x, q.y)), { maxNodes: 80000 });

describe('S14 Copperhill', () => {
  it('places the village, forge, ores and inhabitants within reach', () => {
    for (const id of ['granna', 'deryn', 'stablemaster_copperhill', 'copperhill_miner', 'kobold', 'rock_beetle', 'road_bandit']) {
      const spawn = map.spawns.find((s) => s.npc === id);
      expect(spawn, id).toBeDefined();
      expect(world.walkable(spawn!.x, spawn!.y), id).toBe(true);
      expect(reachable(spawn!), id).not.toBeNull();
    }
    for (const [id, min] of [['furnace', 2], ['anvil', 3], ['copper_seam', 1], ['clay_rock', 1],
      ['iron_rock', 1], ['silver_rock', 1], ['coal_rock', 1], ['gem_rock', 1], ['quarry_entrance', 1]] as const) {
      const objects = map.objects.filter((o) => o.id === id && o.x > EAST_OX + 200 && o.y < 100);
      expect(objects.length, id).toBeGreaterThanOrEqual(min);
      for (const o of objects) expect(reachable(o), `${id} at ${o.x},${o.y}`).not.toBeNull();
    }
    const inn = map.spawns.filter((s) => ['patron', 'patron2'].includes(s.npc) && s.x > EAST_OX + 210 && s.y < 70);
    expect(inn).toHaveLength(2);
    for (const s of inn) {
      expect(world.walkable(s.x, s.y)).toBe(true);
      expect(map.spawns.filter((other) => other.x === s.x && other.y === s.y)).toHaveLength(1);
      expect(reachable(s)).not.toBeNull();
    }
    for (const [x, y, id] of [[216, 65, 'fireplace'], [221, 65, 'table_long'], [217, 67, 'stool'], [221, 67, 'bed'],
      [231, 65, 'barrels'], [241, 67, 'bed']] as const) {
      expect(map.objects.some((o) => o.x === EAST_OX + x && o.y === y && o.id === id), id).toBe(true);
    }
    expect(map.landmarks.some((l) => l.kind === 'ore' && l.label.includes('buys ore'))).toBe(true);
  });

  it('requires training and the previous tier, and preserves seam progress and lamp replacement', () => {
    const g = new Game(buildSaltmarrow(), 42);
    g.enterMap('mainland', EAST_OX + 239, 80);
    expect(canStartQuest(g, 'copper_seam')).toBe(false);
    g.player.quests.ore_and_anvil = 100;
    g.player.xp.mining = xpForLevel(10); g.player.xp.smithing = xpForLevel(8); g.recalcLevels();
    expect(canStartQuest(g, 'copper_seam')).toBe(true);
    const seam = [...g.world.objects.values()].find((o) => o.def.id === 'copper_seam')!;
    const act = (option: string) => QUESTS.copper_seam.onObject!(g, seam, option);
    g.setQuestStage('copper_seam', 10);
    act('Tap twice');
    expect(g.questStage('copper_seam')).toBe(10);
    act('Inspect');
    const save = structuredClone(serialize(g));
    const restored = new Game(buildSaltmarrow(), 17);
    apply(restored, save);
    expect(restored.questVar('copper_seam', 'seen')).toBe(1);
    const restoredSeam = [...restored.world.objects.values()].find((o) => o.def.id === 'copper_seam')!;
    QUESTS.copper_seam.onObject!(restored, restoredSeam, 'Listen');
    QUESTS.copper_seam.onObject!(restored, restoredSeam, 'Tap twice');
    expect(restored.questStage('copper_seam')).toBe(20);
    DIALOGUES.granna.nodes.finish.action!(restored);
    expect(restored.questStage('copper_seam')).toBe(100);
    expect(count(restored.player.inventory, 'miners_lamp')).toBe(1);
    restored.takeItem('miners_lamp');
    DIALOGUES.granna.nodes.replace.action!(restored);
    expect(count(restored.player.inventory, 'miners_lamp')).toBe(1);
  });

  it('smelts and forges steel, with more value than its ore at the merchant', () => {
    const g = new Game(buildSaltmarrow(), 42);
    g.player.xp.smithing = xpForLevel(34); g.recalcLevels();
    g.giveItem('iron_ore'); g.giveItem('coal', 2); g.giveItem('hammer');
    g.startMake('steel_bar');
    for (let i = 0; i < 5; i++) g.tick();
    expect(count(g.player.inventory, 'steel_bar')).toBe(1);
    g.startMake('steel_dagger');
    for (let i = 0; i < 5; i++) g.tick();
    expect(count(g.player.inventory, 'steel_dagger')).toBe(1);
    expect(RECIPE.iron_bar.failure).toEqual({ below: 30, chance: 0.5 });
    const shop = SHOPS.copperhill_ore;
    expect(payPrice(shop, ITEMS.steel_bar, 0, 0)).toBeGreaterThan(
      payPrice(shop, ITEMS.iron_ore, 0, 0) + payTotal(shop, ITEMS.coal, 2, 20, 20));
    expect(payPrice(shop, ITEMS.iron_bar, 0, 0) * 0.5).toBeGreaterThan(payPrice(shop, ITEMS.iron_ore, 0, 0));
  });

  it('makes each new weapon family and its ammunition', () => {
    const g = new Game(buildSaltmarrow(), 42);
    g.player.xp.smithing = xpForLevel(99); g.player.xp.fletching = xpForLevel(99); g.recalcLevels();
    g.giveItem('hammer'); g.giveItem('knife');
    for (const id of ['bronze_warhammer', 'iron_poleaxe', 'steel_bolt', 'longbow', 'bronze_crossbow']) {
      const recipe = RECIPE[id];
      for (const [ingredient, qty] of Object.entries(recipe.inputs)) g.giveItem(ingredient, qty);
      g.startMake(id);
      for (let i = 0; i < recipe.ticks + 1; i++) g.tick();
      expect(count(g.player.inventory, id), id).toBe(recipe.qty);
    }
  });

  it('only risks losing iron ore before smithing level 30', () => {
    for (const [level, roll, bars] of [[12, 0.1, 0], [12, 0.9, 1], [30, 0.1, 1]] as const) {
      const g = new Game(buildSaltmarrow(), 42);
      g.player.xp.smithing = xpForLevel(level); g.recalcLevels();
      g.rng = () => roll;
      g.giveItem('iron_ore');
      g.startMake('iron_bar');
      for (let i = 0; i < 5; i++) g.tick();
      expect(count(g.player.inventory, 'iron_bar'), `${level}, ${roll}`).toBe(bars);
      expect(count(g.player.inventory, 'iron_ore')).toBe(0);
    }
  });

  it('relocates an older mainland save from a newly blocked wall tile', () => {
    const g = new Game(buildSaltmarrow(), 42);
    const save = serialize(g);
    save.map = 'mainland'; save.player.x = EAST_OX + 211; save.player.y = 70;
    expect(world.walkable(save.player.x, save.player.y)).toBe(false);
    apply(g, save);
    expect(g.map.id).toBe('mainland');
    expect(g.world.walkable(g.player.x, g.player.y)).toBe(true);
    expect(Math.max(Math.abs(g.player.x - save.player.x), Math.abs(g.player.y - save.player.y))).toBeLessThan(3);
  });
});
