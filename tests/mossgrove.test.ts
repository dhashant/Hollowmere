import { describe, expect, it } from 'vitest';
import { DIALOGUES } from '../src/data/dialogues';
import { EAST_OX, town } from '../src/data/regions/mainland/map/layout';
import { ITEMS } from '../src/data/items';
import { buildMainland } from '../src/data/regions/mainland/map/mainland';
import { buildSaltmarrow } from '../src/data/maps/saltmarrow';
import { OBJECTS } from '../src/data/objects';
import { RECIPE } from '../src/data/recipes';
import { QUESTS } from '../src/data/quests';
import { SHOPS } from '../src/data/shops';
import { Game } from '../src/game/game';
import { Npc } from '../src/game/entities';
import { NPCS } from '../src/data/npcs';
import { simulateMany } from '../src/game/bossSim';
import { count, freeSlots } from '../src/game/inventory';
import { findPath } from '../src/game/pathfinding';
import { World } from '../src/game/world';
import { xpForLevel } from '../src/game/skills';
import { apply, serialize } from '../src/game/save';
import { canStartQuest } from '../src/game/trees';

const map = buildMainland();
const world = new World(map);
const bank = world.nearestFree(town(47, 57).x, town(47, 57).y);
const spawn = (id: string) => map.spawns.find((s) => s.npc === id)!;
const path = (x: number, y: number) => findPath(world.walkable, bank, [world.nearestFree(x, y)], { maxNodes: 80000 });
const game = () => new Game(buildSaltmarrow(), 42);

describe('Mossgrove', () => {
  it('opens the northern road to the camp and lodge but keeps the other gates barred', () => {
    for (const id of ['camp_sawyer', 'camp_cook', 'ranger_ilsa', 'thessaly']) {
      expect(spawn(id), id).toBeTruthy();
      expect(path(spawn(id).x, spawn(id).y), id).not.toBeNull();
    }
    expect(map.objects.some((o) => o.id === 'gate_closed' && o.x > EAST_OX + 140 && o.y < 200)).toBe(true);
    expect(map.objects.some((o) => o.id === 'gate_closed' && o.y > 220)).toBe(true);
    expect(path(EAST_OX + 226, 70), 'Copperhill is open').not.toBeNull();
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

  it('places reachable repeatable early hunting and slate-gathering activities', () => {
    for (const id of ['animal_tracks', 'slate_rock']) {
      const object = map.objects.find((o) => o.id === id);
      expect(object, id).toBeTruthy();
      expect(path(object!.x, object!.y), id).not.toBeNull();
    }
    const g = game();
    const tracks = OBJECTS.animal_tracks.resource!;
    expect(tracks.skill).toBe('hunting');
    expect(tracks.yields[0].level).toBe(1);
    g.enterMap('mainland', EAST_OX + 76, 64);
    const object = [...g.world.objects.values()].find((o) => o.def.id === 'animal_tracks')!;
    g.teleport(g.world.nearestFree(object.x, object.y).x, g.world.nearestFree(object.x, object.y).y);
    g.interact({ type: 'object', obj: object, option: 'Follow' });
    for (let i = 0; i < 100; i++) g.tick();
    expect(g.player.xp.hunting).toBeGreaterThan(0);
    expect(count(g.player.inventory, 'feather')).toBeGreaterThan(0);
  });

  it('keeps an older save on the mainland if a new object occupies its position', () => {
    const g = game();
    const save = serialize(g);
    save.map = 'mainland';
    const rock = map.objects.find((o) => o.id === 'slate_rock')!;
    save.player.x = rock.x;
    save.player.y = rock.y;
    apply(g, save);
    expect(g.map.id).toBe('mainland');
    expect(g.world.walkable(g.player.x, g.player.y)).toBe(true);
    expect(Math.max(Math.abs(g.player.x - rock.x), Math.abs(g.player.y - rock.y))).toBeLessThanOrEqual(1);
  });

  it('trains the early artisan skills and makes the new ranged equipment', () => {
    const g = game();
    g.giveItem('knife'); g.giveItem('marrowleaf'); g.giveItem('jug'); g.giveItem('slate_chip');
    g.startMake('herbal_infusion');
    for (let i = 0; i < 6; i++) g.tick();
    expect(count(g.player.inventory, 'herbal_infusion')).toBe(1);
    expect(g.player.xp.alchemy).toBeGreaterThan(0);
    g.startMake('gale_glyph');
    for (let i = 0; i < 6; i++) g.tick();
    expect(count(g.player.inventory, 'gale_glyph')).toBe(2);
    expect(g.player.xp.inscription).toBeGreaterThan(0);

    g.player.xp.fletching = xpForLevel(30); g.recalcLevels();
    g.giveItem('oak_logs'); g.giveItem('willow_logs');
    for (const id of ['oak_shortbow', 'willow_shortbow']) {
      g.startMake(id);
      for (let i = 0; i < 6; i++) g.tick();
      expect(count(g.player.inventory, id)).toBe(1);
    }
    expect(ITEMS.steel_pickaxe.tool!.power).toBeGreaterThan(ITEMS.iron_pickaxe.tool!.power);
  });

  it('lets a qualified woodcutter complete the camp quest after a save round-trip', () => {
    const g = game();
    const id = 'woodcutters_camp';
    expect(canStartQuest(g, id)).toBe(false);
    g.player.quests.feathers_and_flight = 100;
    g.player.xp.woodcutting = xpForLevel(10);
    g.player.xp.fletching = xpForLevel(8);
    g.recalcLevels();
    expect(canStartQuest(g, id)).toBe(true);
    g.enterMap('mainland', EAST_OX + 82, 63);
    const sawyer = g.npcs.find((n) => n.def.id === 'camp_sawyer')!;
    g.startDialogue(sawyer);
    g.advanceDialogue(g.dialogueOptions().findIndex((o) => o.text.includes('work at the camp')));
    g.advanceDialogue(g.dialogueOptions().findIndex((o) => o.text.includes("I'll have a look")));
    expect(g.questStage(id)).toBe(10);
    g.endDialogue();
    const oak = [...g.world.objects.values()].find((o) => o.def.id === 'weeping_oak')!;
    expect(oak).toBeTruthy();
    const stand = g.world.nearestFree(oak.x, oak.y);
    g.teleport(stand.x, stand.y);
    g.interact({ type: 'object', obj: oak, option: 'Inspect' });
    for (let i = 0; i < 10 && g.questStage(id) === 10; i++) g.tick();
    expect(g.questStage(id)).toBe(20);

    const restored = game();
    apply(restored, structuredClone(serialize(g)));
    expect(restored.questStage(id)).toBe(20);
    restored.giveItem('knife'); restored.giveItem('logs');
    restored.startMake('shortbow');
    for (let i = 0; i < 6; i++) restored.tick();
    expect(restored.questStage(id)).toBe(30);
    restored.startDialogue(restored.npcs.find((n) => n.def.id === 'camp_sawyer')!);
    expect(restored.questStage(id)).toBe(QUESTS[id].completeStage);
    expect(count(restored.player.inventory, 'iron_axe')).toBe(1);
  });

  it('finds the ranger apprentice and only then opens the ranger shop', () => {
    const g = game();
    const id = 'lost_in_the_woods';
    g.player.quests.feathers_and_flight = 100;
    g.player.xp.ranged = xpForLevel(10); g.recalcLevels();
    g.enterMap('mainland', EAST_OX + 93, 28);
    g.openShop('ranger');
    expect(g.shopOpen).toBeNull();
    const ilsa = g.npcs.find((n) => n.def.id === 'ranger_ilsa')!;
    g.startDialogue(ilsa);
    g.advanceDialogue(g.dialogueOptions().findIndex((o) => o.text.includes('something wrong')));
    g.advanceDialogue(g.dialogueOptions().findIndex((o) => o.text.includes("I'll look")));
    expect(g.questStage(id)).toBe(10);
    g.endDialogue();
    const apprentice = g.npcs.find((n) => n.def.id === 'ranger_apprentice')!;
    expect(apprentice).toBeTruthy();
    g.startDialogue(apprentice);
    expect(g.questStage(id)).toBe(20);
    g.endDialogue();
    g.startDialogue(ilsa);
    expect(g.questStage(id)).toBe(100);
    g.endDialogue();
    g.openShop('ranger');
    expect(g.shopOpen).toBe('ranger');
  });

  it('unlocks a two-arrow Straight Shot for the alpha encounter and restores the quest enemy on load', () => {
    const g = game();
    g.player.quests.feathers_and_flight = 100;
    g.player.quests.lost_in_the_woods = 100;
    g.player.xp.ranged = xpForLevel(25); g.recalcLevels();
    g.enterMap('mainland', EAST_OX + 93, 28);
    const ilsa = g.npcs.find((n) => n.def.id === 'ranger_ilsa')!;
    g.startDialogue(ilsa);
    g.advanceDialogue(g.dialogueOptions().findIndex((o) => o.text.includes('lodge safe')));
    g.advanceDialogue(g.dialogueOptions().findIndex((o) => o.text.includes("I'm ready")));
    expect(g.questStage('wolf_at_the_door')).toBe(10);
    g.endDialogue();

    const restored = game();
    apply(restored, structuredClone(serialize(g)));
    const wolf = restored.npcs.find((n) => n.def.id === 'alpha_wolf')!;
    expect(wolf).toBeTruthy();
    restored.player.xp.vitality = xpForLevel(50); restored.recalcLevels();
    restored.player.curHp = restored.player.maxHp;
    restored.giveItem('shortbow'); restored.giveItem('bronze_arrow', 200);
    restored.equip(restored.player.inventory.findIndex((s) => s?.id === 'shortbow'));
    restored.equip(restored.player.inventory.findIndex((s) => s?.id === 'bronze_arrow'));
    restored.toggleStraightShot();
    const spot = restored.world.nearestFree(wolf.x, wolf.y + 1);
    restored.teleport(spot.x, spot.y);
    restored.interact({ type: 'npc', npc: wolf, option: 'Attack' });
    for (let i = 0; i < 30 && restored.player.ammoQty === 200; i++) restored.tick();
    expect(restored.player.ammoQty).toBe(198);
    expect(restored.straightShot).toBe(false);
    for (let i = 0; i < 300 && restored.questStage('wolf_at_the_door') === 10; i++) restored.tick();
    expect(restored.questStage('wolf_at_the_door')).toBe(20);
    restored.startDialogue(restored.npcs.find((n) => n.def.id === 'ranger_ilsa')!);
    expect(restored.questStage('wolf_at_the_door')).toBe(100);
    expect(count(restored.player.inventory, 'ranger_boots')).toBe(1);
  });

  it('finishes chapter 3 through the stump and Aldous after its prerequisites', () => {
    const g = game();
    g.enterMap('mainland', EAST_OX + 99, 55);
    const stump = [...g.world.objects.values()].find((o) => o.def.id === 'elder_stump')!;
    const listen = () => {
      const spot = g.world.nearestFree(stump.x, stump.y + 1);
      g.teleport(spot.x, spot.y);
      g.interact({ type: 'object', obj: stump, option: 'Listen' });
      for (let i = 0; i < 20; i++) g.tick();
    };
    listen();
    expect(g.questStage('elder_stump')).toBe(0);
    g.player.quests.lanterns_call = 100;
    g.player.quests.woodcutters_camp = 100;
    listen();
    expect(g.questStage('elder_stump')).toBe(10);
    const restored = game();
    apply(restored, structuredClone(serialize(g)));
    restored.startDialogue(restored.npcs.find((n) => n.def.id === 'aldous')!);
    expect(restored.questStage('elder_stump')).toBe(20);
    restored.endDialogue();
    const old = g;
    apply(old, structuredClone(serialize(restored)));
    listen();
    expect(g.questStage('elder_stump')).toBe(100);
  });

  it('gates Protect Item and preserves one extra stack only when active', () => {
    const g = game();
    g.player.xp.devotion = xpForLevel(25); g.recalcLevels();
    g.player.devPoints = 25;
    g.toggleFavourite('protect_item');
    g.toggleBlessing('protect_item');
    g.quickBless();
    expect(g.player.blessings).not.toContain('protect_item');
    g.player.quests.elder_stump = 100;
    g.quickBless();
    expect(g.player.blessings).toContain('protect_item');
    for (const id of ['iron_sword', 'bronze_platebody', 'bronze_platelegs', 'logs', 'bones']) g.giveItem(id);
    (g as unknown as { playerDeath(): void }).playerDeath();
    expect(g.player.inventory.filter(Boolean)).toHaveLength(4);
    expect(g.gravestone!.items).toHaveLength(1);
    expect(g.player.blessings).toEqual([]);
  });

  it('grants the chapel altar bonus after chapter 3 but not at a shrine', () => {
    const g = game();
    g.enterMap('mainland', town(47, 57).x, town(47, 57).y);
    const offer = (id: 'altar' | 'shrine') => {
      if (id === 'shrine') g.enterMap('saltmarrow', 30, 30);
      const object = [...g.world.objects.values()].find((o) => o.def.id === id)!;
      const spot = g.world.nearestFree(object.x, object.y + 1);
      g.teleport(spot.x, spot.y);
      g.giveItem('bones');
      const before = g.player.xp.devotion;
      g.interact({ type: 'object', obj: object, option: 'Offer bones' });
      for (let i = 0; i < 10; i++) g.tick();
      return g.player.xp.devotion - before;
    };
    const base = offer('altar');
    expect(base).toBeGreaterThan(0);
    g.player.quests.elder_stump = 100;
    expect(offer('altar')).toBe(base * 1.5);
    expect(offer('shrine')).toBe(base);
  });

  it('teaches tracking through the signs, a retryable snare and a saved reward', () => {
    const g = game();
    g.player.quests.wick_and_wax = 100;
    g.player.xp.hunting = xpForLevel(10); g.player.xp.crafting = xpForLevel(8); g.recalcLevels();
    g.enterMap('mainland', EAST_OX + 93, 28);
    const ilsa = g.npcs.find((n) => n.def.id === 'ranger_ilsa')!;
    const choose = (text: string) => {
      const i = g.dialogueOptions().findIndex((o) => o.text.includes(text));
      expect(i, text).toBeGreaterThanOrEqual(0);
      g.advanceDialogue(i);
    };
    g.startDialogue(ilsa);
    choose('teach me to read tracks'); choose('I will try');
    expect(count(g.player.inventory, 'hunter_snare')).toBe(1);
    g.endDialogue();
    const tracks = [...g.world.objects.values()].find((o) => o.def.id === 'animal_tracks')!;
    const use = (option: string, ticks = 8) => {
      const spot = g.world.nearestFree(tracks.x, tracks.y);
      g.teleport(spot.x, spot.y);
      g.interact({ type: 'object', obj: tracks, option });
      for (let i = 0; i < ticks; i++) g.tick();
    };
    use('Set hare snare');
    expect(g.questStage('tracks_in_the_moss')).toBe(10);
    for (const clue of ['Read tracks', 'Read droppings', 'Read grass']) use(clue);
    use('Set bird snare');
    expect(count(g.player.inventory, 'hare_pelt')).toBe(0);
    const restored = game();
    apply(restored, structuredClone(serialize(g)));
    expect(restored.questVar('tracks_in_the_moss', 'grass')).toBe(1);
    use('Set hare snare', 100);
    expect(g.questStage('tracks_in_the_moss')).toBe(20);
    expect(count(g.player.inventory, 'hunter_snare')).toBe(1);
    g.startDialogue(ilsa);
    expect(g.questStage('tracks_in_the_moss')).toBe(100);
    expect(count(g.player.inventory, 'hunters_pouch')).toBe(1);
    expect(RECIPE.hunter_snare.quest).toBe('tracks_in_the_moss');
  });

  it('teaches giving forage and opens chapter 3 through Root and Remedy', () => {
    const g = game();
    g.player.quests.weeds_and_wonders = 100;
    g.player.quests.lanterns_call = 100;
    g.player.xp.foraging = xpForLevel(10); g.player.xp.alchemy = xpForLevel(5); g.recalcLevels();
    g.enterMap('mainland', EAST_OX + 103, 53);
    const healer = g.npcs.find((n) => n.def.id === 'thessaly')!;
    expect(healer).toBeTruthy();
    g.startDialogue(healer);
    g.advanceDialogue(g.dialogueOptions().findIndex((o) => o.text.includes('teach me')));
    g.advanceDialogue(g.dialogueOptions().findIndex((o) => o.text.includes('I will try')));
    g.endDialogue();
    expect(g.questStage('take_whats_given')).toBe(10);
    const patch = [...g.world.objects.values()].find((o) => o.def.id === 'herb_bush')!;
    const spot = g.world.nearestFree(patch.x, patch.y);
    g.teleport(spot.x, spot.y);
    g.interact({ type: 'object', obj: patch, option: 'Give back' });
    for (let i = 0; i < 80 && g.questStage('take_whats_given') === 10; i++) g.tick();
    expect(g.questStage('take_whats_given')).toBe(20);
    expect(count(g.player.inventory, 'marrowleaf')).toBe(2);
    expect(count(g.player.inventory, 'redberries')).toBe(0);
    g.startDialogue(healer);
    expect(g.questStage('take_whats_given')).toBe(100);
    expect(g.player.lore).toContain('lament_1');
    expect(canStartQuest(g, 'elder_stump')).toBe(true);
    const restored = game();
    apply(restored, structuredClone(serialize(g)));
    expect(canStartQuest(restored, 'elder_stump')).toBe(true);
    restored.endDialogue();
    const stump = [...restored.world.objects.values()].find((o) => o.def.id === 'elder_stump')!;
    const listen = () => {
      const position = restored.world.nearestFree(stump.x, stump.y);
      restored.teleport(position.x, position.y);
      restored.interact({ type: 'object', obj: stump, option: 'Listen' });
      for (let i = 0; i < 10; i++) restored.tick();
    };
    listen();
    expect(restored.questStage('elder_stump')).toBe(10);
    restored.startDialogue(restored.npcs.find((n) => n.def.id === 'aldous')!);
    restored.endDialogue();
    listen();
    expect(restored.questStage('elder_stump')).toBe(100);
  });

  it('applies the hunter pouch bonus only while it is carried', () => {
    const g = game();
    g.enterMap('mainland', EAST_OX + 76, 64);
    g.giveItem('hunters_pouch');
    const tracks = [...g.world.objects.values()].find((o) => o.def.id === 'animal_tracks')!;
    const follow = () => {
      const spot = g.world.nearestFree(tracks.x, tracks.y);
      g.teleport(spot.x, spot.y);
      g.interact({ type: 'object', obj: tracks, option: 'Follow' });
      for (let i = 0; i < 6; i++) g.tick();
    };
    g.rng = () => 0;
    follow();
    expect(g.player.xp.hunting).toBe(37.5);
    g.takeItem('hunters_pouch');
    follow();
    expect(g.player.xp.hunting).toBe(67.5);
  });

  it('stops a snare when its tool is removed and never consumes a berry with a full bag', () => {
    const g = game();
    g.enterMap('mainland', EAST_OX + 76, 64);
    g.player.quests.tracks_in_the_moss = 100;
    g.player.quests.take_whats_given = 100;
    g.player.xp.hunting = xpForLevel(10); g.recalcLevels();
    g.giveItem('hunter_snare');
    const tracks = [...g.world.objects.values()].find((o) => o.def.id === 'animal_tracks')!;
    let spot = g.world.nearestFree(tracks.x, tracks.y);
    g.teleport(spot.x, spot.y);
    g.interact({ type: 'object', obj: tracks, option: 'Set hare snare' });
    for (let i = 0; i < 3; i++) g.tick();
    expect(g.player.activity?.type).toBe('gather');
    g.takeItem('hunter_snare');
    for (let i = 0; i < 20; i++) g.tick();
    expect(g.player.activity).toBeNull();
    expect(count(g.player.inventory, 'hare_pelt')).toBe(0);

    g.giveItem('redberries');
    while (freeSlots(g.player.inventory)) g.giveItem('bones');
    const patch = [...g.world.objects.values()].find((o) => o.def.id === 'herb_bush')!;
    spot = g.world.nearestFree(patch.x, patch.y);
    g.teleport(spot.x, spot.y);
    g.interact({ type: 'object', obj: patch, option: 'Give back' });
    for (let i = 0; i < 10; i++) g.tick();
    expect(count(g.player.inventory, 'redberries')).toBe(1);
    expect(count(g.player.inventory, 'marrowleaf')).toBe(0);

    g.takeItem('bones');
    g.interact({ type: 'object', obj: patch, option: 'Give back' });
    for (let i = 0; i < 10 && !g.player.activity; i++) g.tick();
    expect(g.player.activity?.type).toBe('gather');
    g.giveItem('bones');
    g.rng = () => 0;
    for (let i = 0; i < 10; i++) g.tick();
    expect(g.player.activity).toBeNull();
    expect(count(g.player.inventory, 'redberries')).toBe(1);
    expect(count(g.player.inventory, 'marrowleaf')).toBe(0);
  });

  it('teaches the stone echo only after using a glyph and reporting back', () => {
    const g = game();
    g.player.quests.spellbound = 100;
    g.player.xp.magic = xpForLevel(10); g.player.xp.inscription = xpForLevel(5); g.recalcLevels();
    g.enterMap('mainland', EAST_OX + 107, 34);
    const tobiah = g.npcs.find((n) => n.def.id === 'tobiah')!;
    g.startDialogue(tobiah);
    g.advanceDialogue(g.dialogueOptions().findIndex((o) => o.text.includes('old stones')));
    g.advanceDialogue(g.dialogueOptions().findIndex((o) => o.text.includes('I will try')));
    expect(g.questStage('scratch_and_catch')).toBe(10);
    g.endDialogue();
    g.giveItem('gale_glyph');
    const stone = [...g.world.objects.values()].find((o) => o.def.id === 'singing_stone')!;
    const spot = g.world.nearestFree(stone.x, stone.y);
    g.teleport(spot.x, spot.y);
    g.interact({ type: 'use-on-object', itemId: 'gale_glyph', obj: stone });
    for (let i = 0; i < 12 && g.questStage('scratch_and_catch') === 10; i++) g.tick();
    expect(g.questStage('scratch_and_catch')).toBe(20);
    expect(count(g.player.inventory, 'gale_glyph')).toBe(0);
    const restored = game();
    apply(restored, structuredClone(serialize(g)));
    restored.startDialogue(restored.npcs.find((n) => n.def.id === 'tobiah')!);
    expect(restored.questStage('scratch_and_catch')).toBe(100);
  });

  it('only strengthens successful magic hits close to the stone after the quest', () => {
    const g = game();
    g.enterMap('mainland', EAST_OX + 107, 34);
    g.player.spell = 'gale_bolt';
    let rolls = 0;
    g.rng = () => (++rolls % 2 ? 0 : 0.99);
    g.giveItem('gale_glyph', 3);
    const cast = () => {
      const target = new Npc(NPCS.wolf, { x: g.player.x + 1, y: g.player.y });
      (g as unknown as { castAt(n: Npc): boolean }).castAt(target);
      return target.maxHp - target.curHp;
    };
    const base = cast();
    expect(base).toBeGreaterThan(0);
    g.player.quests.scratch_and_catch = 100;
    expect(cast()).toBe(Math.ceil(base * 1.15));
    g.teleport(EAST_OX + 76, 64);
    expect(cast()).toBe(base);
  });
});
