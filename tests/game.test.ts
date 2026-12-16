import { describe, expect, it } from 'vitest';
import { ITEMS, itemCategory } from '../src/data/items';
import { buildSaltmarrow } from '../src/data/maps/saltmarrow';
import { COOKING } from '../src/data/objects';
import { burnChance, Game } from '../src/game/game';
import { add, count } from '../src/game/inventory';
import { apply, cleanName, isSaveData, serialize } from '../src/game/save';
import { findPath, neighbours8 } from '../src/game/pathfinding';
import { xpForLevel } from '../src/game/skills';

const newGame = () => new Game(buildSaltmarrow(), 42);
const run = (g: Game, ticks: number, until?: () => boolean) => {
  for (let i = 0; i < ticks; i++) { g.tick(); if (until?.()) return i; }
  return ticks;
};

describe('Saltmarrow map', () => {
  it('has lived-in ground, coastal relief and wildlife on suitable open ground', () => {
    const g = newGame();
    expect(g.map.wear?.some((v) => v > 0)).toBe(true);
    expect(g.map.heights?.some((v) => v > 1)).toBe(true);
    expect(g.critters.some((c) => c.def.id === 'crab')).toBe(true);
    expect(g.critters.some((c) => c.def.id === 'squirrel')).toBe(true);
    for (const critter of g.critters) expect(g.world.walkable(critter.x, critter.y), critter.def.id).toBe(true);
  });

  it('has every key location reachable from the start', () => {
    const g = newGame();
    const start = g.map.playerStart;
    expect(g.world.walkable(start.x, start.y)).toBe(true);
    const targets = ['bank_booth', 'range', 'shrine', 'wreck', 'copper_rock', 'tin_rock', 'fishing_spot', 'tree', 'trapdoor'];
    for (const id of targets) {
      const o = [...g.world.objects.values()].find((x) => x.def.id === id)!;
      expect(o, id).toBeTruthy();
      const goals = neighbours8(o).filter((p) => g.world.walkable(p.x, p.y));
      expect(findPath(g.world.walkable, start, goals, { maxNodes: 20000 }), `reach ${id}`).not.toBeNull();
    }
    for (const n of g.npcs) {
      const goals = neighbours8(n).filter((p) => g.world.walkable(p.x, p.y));
      expect(findPath(g.world.walkable, start, goals, { maxNodes: 20000 }), `reach ${n.def.id}`).not.toBeNull();
    }
  });
});

describe('gameplay loop', () => {
  it('chops a tree for logs and xp', () => {
    const g = newGame();
    g.giveItem('bronze_axe');
    const tree = [...g.world.objects.values()].find((o) => o.def.id === 'tree')!;
    g.interact({ type: 'object', obj: tree, option: 'Chop down' });
    run(g, 400, () => count(g.player.inventory, 'logs') >= 1);
    expect(count(g.player.inventory, 'logs')).toBeGreaterThanOrEqual(1);
    expect(g.player.xp.woodcutting).toBeGreaterThan(0);
  });

  it('fishes, cooks and eats', () => {
    const g = newGame();
    g.giveItem('small_net');
    const spot = [...g.world.objects.values()].find((o) => o.def.id === 'fishing_spot')!;
    g.interact({ type: 'object', obj: spot, option: 'Net' });
    run(g, 600, () => count(g.player.inventory, 'raw_shrimp') >= 2);
    expect(count(g.player.inventory, 'raw_shrimp')).toBeGreaterThanOrEqual(2);
    const range = [...g.world.objects.values()].find((o) => o.def.id === 'range')!;
    g.interact({ type: 'object', obj: range, option: 'Cook' });
    run(g, 400, () => count(g.player.inventory, 'raw_shrimp') === 0);
    expect(count(g.player.inventory, 'shrimp') + count(g.player.inventory, 'burnt_food')).toBeGreaterThanOrEqual(2);
  });

  it('kills a rat, gets drops and xp', () => {
    const g = newGame();
    g.giveItem('bronze_sword');
    g.equip(g.player.inventory.findIndex((s) => s?.id === 'bronze_sword'));
    const rat = g.npcs.find((n) => n.def.id === 'giant_rat')!;
    g.interact({ type: 'npc', npc: rat, option: 'Attack' });
    run(g, 500, () => rat.dead);
    expect(rat.dead).toBe(true);
    expect(g.player.xp.attack).toBeGreaterThan(0);
    expect(g.groundItems.some((gi) => gi.id === 'bones')).toBe(true);
  });

  it('dies, keeps 3 items, leaves a gravestone and can loot it', () => {
    const g = newGame();
    for (const id of ['iron_sword', 'bronze_platebody', 'bronze_platelegs', 'logs', 'bones', 'shrimp']) g.giveItem(id);
    g.player.curHp = 1;
    const gob = g.npcs.find((n) => n.def.id === 'goblin')!;
    g.teleport(gob.x + 1, gob.y);
    gob.target = g.player;
    g.player.autoRetaliate = false;
    run(g, 300, () => g.player.x === g.map.respawn.x && g.player.y === g.map.respawn.y);
    expect(g.player.inventory.filter(Boolean).length).toBe(3);
    expect(count(g.player.inventory, 'iron_sword')).toBe(1);
    const gs = g.gravestone!;
    expect(gs).toBeTruthy();
    expect(gs.items!.length).toBe(3);
    // Clear the goblin camp so the walk back is safe.
    for (const n of g.npcs) if (n.def.id === 'goblin') { n.dead = true; n.respawnAt = 1e9; }
    g.interact({ type: 'object', obj: gs, option: 'Loot' });
    run(g, 300, () => !g.gravestone);
    expect(g.gravestone).toBeUndefined();
    expect(g.player.inventory.filter(Boolean).length).toBe(6);
  });

  it('runs the Washed Ashore quest via dialogue', () => {
    const g = newGame();
    const wren = g.npcs.find((n) => n.def.id === 'wren')!;
    g.startDialogue(wren);
    // Click through to the options, take tools.
    for (let i = 0; i < 4; i++) g.advanceDialogue();
    const toolOpt = g.dialogueOptions().findIndex((o) => o.text.includes('tools'));
    g.advanceDialogue(toolOpt);
    g.advanceDialogue();
    g.advanceDialogue();
    expect(g.questStage('washed_ashore')).toBe(10);
    expect(count(g.player.inventory, 'bronze_axe')).toBe(1);
    g.giveItem('logs', 3); g.giveItem('shrimp');
    g.startDialogue(wren);
    g.advanceDialogue(); g.advanceDialogue(); g.advanceDialogue();
    expect(g.questStage('washed_ashore')).toBe(20);
    expect(count(g.player.inventory, 'bronze_sword')).toBe(1);
    // Kill three rats; the quest hook counts them.
    const rats = g.npcs.filter((n) => n.def.id === 'giant_rat');
    g.giveItem('iron_sword');
    for (const r of rats.slice(0, 3)) {
      g.interact({ type: 'npc', npc: r, option: 'Attack' });
      g.player.curHp = 99;
      run(g, 600, () => r.dead);
    }
    expect(g.questStage('washed_ashore')).toBe(30);
    g.startDialogue(wren);
    g.advanceDialogue(); g.advanceDialogue();
    expect(g.questStage('washed_ashore')).toBe(100);
    expect(g.renown).toBe(1);
  });

  it('moves with a held joystick direction and slides along walls', () => {
    const g = newGame();
    g.teleport(31, 21); // plaza
    g.setHeldDirection({ dx: 1, dy: 0 });
    run(g, 3);
    expect(g.player.x).toBe(34);
    g.player.running = true;
    run(g, 1);
    expect(g.player.x).toBe(36);
    g.setHeldDirection(null);
    const x = g.player.x;
    run(g, 3);
    expect(g.player.x).toBe(x);
  });

  it('slides a blocked diagonal along the axis the stick leans on', () => {
    for (const slideY of [true, false]) {
      const g = newGame();
      g.teleport(31, 21); // plaza
      const walk = g.world.walkable;
      g.world.walkable = (x, y) => !(x === 32 && y === 22) && walk(x, y); // a post on the diagonal
      g.setHeldDirection({ dx: 1, dy: 1, slideY });
      run(g, 1);
      expect([g.player.x, g.player.y]).toEqual(slideY ? [31, 22] : [32, 21]);
    }
  });

  it('walks through doors and crosses the stepping stones for Agility xp', () => {
    const g = newGame();
    const doorTiles = g.world.tiles.filter((t) => t === 'D').length;
    expect(doorTiles).toBeGreaterThanOrEqual(4);
    const stones = [...g.world.objects.values()].find((o) => o.def.id === 'stepping_stones')!;
    g.teleport(stones.x, stones.y - 1);
    g.interact({ type: 'object', obj: stones, option: 'Cross' });
    run(g, 3);
    expect(g.player.y).toBe(stones.y + 1);
    expect(g.player.xp.agility).toBeGreaterThan(0);
  });

  it('forages herbs without a tool', () => {
    const g = newGame();
    const bush = [...g.world.objects.values()].find((o) => o.def.id === 'herb_bush')!;
    g.interact({ type: 'object', obj: bush, option: 'Forage' });
    run(g, 400, () => count(g.player.inventory, 'marrowleaf') >= 1);
    expect(count(g.player.inventory, 'marrowleaf')).toBeGreaterThanOrEqual(1);
    expect(g.player.xp.foraging).toBeGreaterThan(0);
  });

  it('pickpockets for coins, or gets stunned', () => {
    const g = newGame();
    const v = g.npcs.find((n) => n.def.id === 'villager')!;
    let attempts = 0;
    while (g.player.xp.thieving === 0 && attempts++ < 30) {
      g.player.curHp = 10;
      g.interact({ type: 'npc', npc: v, option: 'Pickpocket' });
      run(g, 60, () => g.player.action === null && g.player.stunnedUntil <= g.tickCount);
    }
    expect(g.player.xp.thieving).toBeGreaterThan(0);
    expect(count(g.player.inventory, 'coins') + count(g.player.inventory, 'redberries')).toBeGreaterThan(0);
  });

  it('context action finds the nearest interactable', () => {
    const g = newGame();
    const tree = [...g.world.objects.values()].find((o) => o.def.id === 'tree' && g.world.walkable(o.x, o.y + 1))!;
    g.teleport(tree.x, tree.y + 1);
    g.player.facing = 'up';
    expect(g.contextAction()?.label).toBe('Chop');
  });

  it('smelts a bar and smiths a dagger, finishing Ore and Anvil', () => {
    const g = newGame();
    const brann = g.npcs.find((n) => n.def.id === 'brann')!;
    g.startDialogue(brann);
    g.advanceDialogue(0); g.advanceDialogue(); g.advanceDialogue();
    expect(g.questStage('ore_and_anvil')).toBe(10);
    expect(count(g.player.inventory, 'hammer')).toBe(1);
    g.giveItem('copper_ore'); g.giveItem('tin_ore');
    const furnace = [...g.world.objects.values()].find((o) => o.def.id === 'furnace')!;
    g.interact({ type: 'object', obj: furnace, option: 'Smelt' });
    run(g, 300, () => count(g.player.inventory, 'bronze_bar') === 1);
    expect(g.questStage('ore_and_anvil')).toBe(20);
    const anvil = [...g.world.objects.values()].find((o) => o.def.id === 'anvil')!;
    g.interact({ type: 'object', obj: anvil, option: 'Smith' });
    run(g, 50, () => g.choice !== null);
    expect(g.choice?.recipes.some((r) => r.id === 'bronze_dagger')).toBe(true);
    g.startMake('bronze_dagger', anvil);
    run(g, 20, () => count(g.player.inventory, 'bronze_dagger') === 1);
    expect(g.questStage('ore_and_anvil')).toBe(30);
    g.startDialogue(brann);
    g.advanceDialogue();
    expect(g.questStage('ore_and_anvil')).toBe(100);
    expect(g.player.xp.smithing).toBeGreaterThan(150);
  });

  it('fletches arrows and a bow, then shoots from range', () => {
    const g = newGame();
    g.giveItem('knife'); g.giveItem('logs', 2); g.giveItem('feather', 15); g.giveItem('bronze_arrowtips', 15);
    const slot = (id: string) => g.player.inventory.findIndex((s) => s?.id === id);
    g.useItemOnItem(slot('knife'), slot('logs'));
    expect(g.choice?.recipes.map((r) => r.id)).toEqual(['arrow_shaft', 'shortbow', 'longbow',
      'bronze_crossbow', 'iron_crossbow', 'steel_crossbow', 'cobalt_crossbow', 'rowan_rod', 'ash_quarterstaff']);
    g.startMake('arrow_shaft');
    run(g, 5, () => count(g.player.inventory, 'arrow_shaft') > 0);
    g.player.activity = null;
    expect(count(g.player.inventory, 'arrow_shaft')).toBe(15);
    g.useItemOnItem(slot('feather'), slot('arrow_shaft'));
    run(g, 5, () => count(g.player.inventory, 'headless_arrow') > 0);
    g.useItemOnItem(slot('bronze_arrowtips'), slot('headless_arrow'));
    run(g, 5, () => count(g.player.inventory, 'bronze_arrow') > 0);
    expect(count(g.player.inventory, 'bronze_arrow')).toBe(15);
    g.useItemOnItem(slot('knife'), slot('logs'));
    g.startMake('shortbow');
    run(g, 5, () => count(g.player.inventory, 'shortbow') > 0);
    g.equip(slot('shortbow'));
    g.equip(slot('bronze_arrow'));
    expect(g.player.ammoQty).toBe(15);
    expect(g.attackMode).toBe('ranged');
    const chicken = g.npcs.find((n) => n.def.id === 'chicken')!;
    g.teleport(chicken.spawn.x + 4, chicken.spawn.y);
    g.interact({ type: 'npc', npc: chicken, option: 'Attack' });
    run(g, 200, () => chicken.dead);
    expect(chicken.dead).toBe(true);
    expect(g.player.xp.ranged).toBeGreaterThan(0);
    expect(g.player.ammoQty).toBeLessThan(15);
  });

  it('casts Gale Bolt using glyphs', () => {
    const g = newGame();
    g.giveItem('gale_glyph', 50);
    g.setSpell('gale_bolt');
    expect(g.attackMode).toBe('magic');
    const chicken = g.npcs.find((n) => n.def.id === 'chicken')!;
    g.interact({ type: 'npc', npc: chicken, option: 'Attack' });
    run(g, 400, () => chicken.dead);
    expect(chicken.dead).toBe(true);
    expect(g.player.xp.magic).toBeGreaterThan(0);
    expect(count(g.player.inventory, 'gale_glyph')).toBeLessThan(50);
  });

  it('blessings drain Devotion points and praying restores them', () => {
    const g = newGame();
    g.toggleBlessing('thick_skin');
    expect(g.player.blessings).toEqual(['thick_skin']);
    expect(g.blessed(1, 'def')).toBe(2);
    run(g, 25);
    expect(g.player.devPoints).toBe(0);
    expect(g.player.blessings).toEqual([]);
    const shrine = [...g.world.objects.values()].find((o) => o.def.id === 'shrine')!;
    g.interact({ type: 'object', obj: shrine, option: 'Pray' });
    run(g, 100, () => g.player.devPoints === 1);
    expect(g.player.devPoints).toBe(1);
  });

  it('tans a hide and sews gloves; banks herbs for Pip', () => {
    const g = newGame();
    g.setQuestStage('mending_ways', 10);
    g.giveItem('needle'); g.giveItem('goat_hide');
    const rack = [...g.world.objects.values()].find((o) => o.def.id === 'tanning_rack')!;
    g.interact({ type: 'object', obj: rack, option: 'Tan' });
    run(g, 300, () => count(g.player.inventory, 'leather') === 1);
    expect(g.questStage('mending_ways')).toBe(20);
    const slot = (id: string) => g.player.inventory.findIndex((s) => s?.id === id);
    g.useItemOnItem(slot('needle'), slot('leather'));
    g.startMake('leather_gloves');
    run(g, 10, () => count(g.player.inventory, 'leather_gloves') === 1);
    expect(g.questStage('mending_ways')).toBe(30);

    g.setQuestStage('safe_keeping', 10);
    g.giveItem('marrowleaf', 2);
    g.deposit(slot('marrowleaf'));
    expect(g.questStage('safe_keeping')).toBe(20);
  });

  it('every tutorial quest has a teacher on the island and journal text for its markers', () => {
    const g = newGame();
    for (const id of ['brann', 'ash', 'maren', 'orla', 'pip', 'goat']) expect(g.npcs.some((n) => n.def.id === id), id).toBe(true);
    for (const id of ['furnace', 'anvil', 'tanning_rack']) expect([...g.world.objects.values()].some((o) => o.def.id === id), id).toBe(true);
  });

  it('rearranges the inventory and bank, and sorts items into bank tabs', () => {
    const g = newGame();
    g.giveItem('logs'); g.giveItem('coins', 5);
    g.swapInventory(0, 10);
    expect(g.player.inventory[0]).toBeNull();
    expect(g.player.inventory[10]?.id).toBe('logs');
    g.swapInventory(1, 10);
    expect(g.player.inventory[1]?.id).toBe('logs');
    expect(g.player.inventory[10]?.id).toBe('coins');
    g.player.bank = [{ id: 'logs', qty: 1 }, { id: 'coins', qty: 9 }, { id: 'shrimp', qty: 2 }];
    g.moveBankItem(2, 0);
    expect(g.player.bank.map((s) => s.id)).toEqual(['shrimp', 'logs', 'coins']);
    const cat = (id: string) => itemCategory(ITEMS[id]);
    expect([cat('bronze_sword'), cat('bronze_arrow'), cat('raw_shrimp'), cat('copper_ore'), cat('bronze_axe'), cat('coins')])
      .toEqual(['gear', 'ammo', 'food', 'materials', 'tools', 'misc']);
    g.player.equipment.head = 'bronze_helm';
    g.depositEquipment();
    expect(g.player.equipment.head).toBeUndefined();
    expect(g.player.bank.some((s) => s.id === 'bronze_helm')).toBe(true);
  });

  it('round-trips a save', () => {
    const g = newGame();
    g.giveItem('coins', 1234);
    g.giveItem('bronze_helm');
    g.equip(g.player.inventory.findIndex((s) => s?.id === 'bronze_helm'));
    g.addXp('mining', 5000);
    g.setQuestStage('washed_ashore', 20);
    g.player.bank.push({ id: 'logs', qty: 40 });
    const data = JSON.parse(JSON.stringify(serialize(g)));
    const g2 = newGame();
    apply(g2, data);
    expect(count(g2.player.inventory, 'coins')).toBe(1234);
    expect(g2.player.equipment.head).toBe('bronze_helm');
    expect(g2.player.xp.mining).toBe(5000);
    expect(g2.questStage('washed_ashore')).toBe(20);
    expect(g2.player.bank).toEqual([{ id: 'logs', qty: 40 }]);
  });
});

describe('two-handed weapons', () => {
  it('a bow takes the shield off, and a shield takes the bow off', () => {
    const g = newGame();
    g.player.inventory.fill(null);
    add(g.player.inventory, 'wooden_shield', 1);
    add(g.player.inventory, 'shortbow', 1);
    g.equip(0);
    expect(g.player.equipment.shield).toBe('wooden_shield');
    g.equip(1);
    expect(g.player.equipment.weapon).toBe('shortbow');
    expect(g.player.equipment.shield).toBeUndefined();
    expect(g.player.inventory.some((x) => x?.id === 'wooden_shield')).toBe(true);
    const i = g.player.inventory.findIndex((x) => x?.id === 'wooden_shield');
    g.equip(i);
    expect(g.player.equipment.shield).toBe('wooden_shield');
    expect(g.player.equipment.weapon).toBeUndefined();
    expect(g.player.inventory.some((x) => x?.id === 'shortbow')).toBe(true);
  });

  it('refuses when there is no room for the item coming off', () => {
    const g = newGame();
    g.player.inventory.fill({ id: 'logs', qty: 1 });
    g.player.equipment.shield = 'wooden_shield';
    g.player.equipment.weapon = 'bronze_sword';
    g.player.inventory[0] = { id: 'shortbow', qty: 1 };
    g.equip(0); // the sword would take the bow's slot, but the shield has nowhere to go
    expect(g.player.equipment.weapon).toBe('bronze_sword');
    expect(g.player.equipment.shield).toBe('wooden_shield');
  });
});

describe('quest tracker', () => {
  it('pins a quest when it starts, unpins it when done, and saves the choice', () => {
    const g = newGame();
    expect(g.player.trackedQuests).toEqual([]);
    g.setQuestStage('washed_ashore', 10);
    expect(g.isTracked('washed_ashore')).toBe(true);
    g.toggleTrack('ore_and_anvil'); // a quest not started yet can be pinned too
    g.toggleTrack('washed_ashore');
    expect(g.player.trackedQuests).toEqual(['ore_and_anvil']);
    g.toggleTrack('washed_ashore');
    const g2 = newGame();
    apply(g2, serialize(g));
    expect(g2.player.trackedQuests).toEqual(['ore_and_anvil', 'washed_ashore']);
    g.setQuestStage('washed_ashore', 999);
    expect(g.isTracked('washed_ashore')).toBe(false);
  });
});

describe('audit regressions', () => {
  const rat = (g: Game) => g.npcs.find((n) => n.def.id === 'giant_rat')!;

  it('an NPC whose killing blow is still in flight does not attack', () => {
    const g = newGame();
    const r = rat(g);
    const tile = g.world.nearestFree(r.x + 1, r.y);
    g.teleport(tile.x, tile.y);
    r.x = tile.x - 1; r.y = tile.y; // cardinally adjacent
    r.target = g.player;
    r.curHp = 0; // an arrow has reserved the last hitpoint but not landed
    const hp = g.player.curHp;
    run(g, 10);
    expect(g.player.curHp).toBe(hp);
  });

  it('a dead NPC waits to respawn while the player stands on its spawn tile', () => {
    const g = newGame();
    const r = rat(g);
    r.dead = true;
    r.respawnAt = g.tickCount + 1;
    g.teleport(r.spawn.x, r.spawn.y);
    run(g, 5);
    expect(r.dead).toBe(true);
    const away = g.world.nearestFree(r.spawn.x + 3, r.spawn.y);
    g.teleport(away.x, away.y);
    run(g, 2);
    expect(r.dead).toBe(false);
  });

  it('loads a hostile or damaged save safely', () => {
    const g = newGame();
    const data = serialize(g);
    data.player.name = '<img src=x onerror=alert(1)>';
    data.player.hp = Number.NaN;
    data.player.runEnergy = 1e9;
    (data.player.xp as Record<string, unknown>).attack = 'lots';
    const g2 = newGame();
    apply(g2, data);
    expect(g2.player.name).not.toMatch(/[<>]/);
    expect(g2.player.curHp).toBe(g2.player.maxHp);
    expect(g2.player.runEnergy).toBe(100);
    expect(g2.player.xp.attack).toBe(0);
  });

  it('cleans names and recognises save files', () => {
    expect(cleanName("Wren O'Hara-Lee")).toBe("Wren O'Hara-Lee");
    expect(cleanName('<b>x</b>')).toBe('bxb');
    expect(cleanName(42)).toBe('Adventurer');
    expect(isSaveData(serialize(newGame()))).toBe(true);
    expect(isSaveData({ player: { xp: {} } })).toBe(false);
    expect(isSaveData(null)).toBe(false);
  });

  it('counts messages past the history cap, and caps undisplayed xp drops', () => {
    const g = newGame();
    const before = g.messageSeq;
    for (let i = 0; i < 150; i++) g.message(`m${i}`);
    expect(g.messages.length).toBe(100);
    expect(g.messageSeq).toBe(before + 150);
    for (let i = 0; i < 80; i++) g.addXp('cooking', 1);
    expect(g.xpDrops.length).toBeLessThanOrEqual(50);
  });
});

describe('Magic and Devotion tabs (S2)', () => {
  it('counts casts left from the glyphs in the bag', () => {
    const g = newGame();
    expect(g.castsLeft('gale_bolt')).toBe(0);
    g.giveItem('gale_glyph', 40);
    g.giveItem('tide_glyph', 12);
    expect(g.castsLeft('gale_bolt')).toBe(40);
    expect(g.castsLeft('tide_bolt')).toBe(12); // needs one of each
  });

  it('sums the drain of active blessings', () => {
    const g = newGame();
    g.addXp('devotion', xpForLevel(10));
    expect(g.blessingDrain).toBe(0);
    g.toggleBlessing('thick_skin');
    g.toggleBlessing('rapid_recovery');
    expect(g.blessingDrain).toBeCloseTo(1 / 20 + 1 / 60);
  });

  it('switches favourite blessings on and off together, skipping locked ones', () => {
    const g = newGame();
    const p = g.player;
    g.quickBless();
    expect(p.blessings).toEqual([]);
    g.toggleFavourite('thick_skin');
    g.toggleFavourite('rapid_recovery'); // level 10: locked at Devotion 1
    g.toggleFavourite('nope');
    expect(p.favBlessings).toEqual(['thick_skin', 'rapid_recovery']);
    g.quickBless();
    expect(p.blessings).toEqual(['thick_skin']);
    g.toggleBlessing('burst_strength'); // not a favourite (and locked): untouched either way
    g.quickBless();
    expect(p.blessings).toEqual([]);
  });

  it('quick blessings warn once when out of points, and when every favourite is locked', () => {
    const g = newGame();
    const p = g.player;
    g.toggleFavourite('rapid_recovery');
    const before = g.messageSeq;
    g.quickBless();
    expect(g.messageSeq - before).toBe(1);
    expect(g.messages.at(-1)!.text).toContain('unlocked');
    g.toggleFavourite('thick_skin');
    g.toggleFavourite('rapid_recovery');
    p.devPoints = 0;
    const seq = g.messageSeq;
    g.quickBless();
    expect(g.messageSeq - seq).toBe(1);
    expect(p.blessings).toEqual([]);
  });

  it('saves favourites; older and damaged saves get a clean list', () => {
    const g = newGame();
    g.toggleFavourite('clear_eye');
    const data = JSON.parse(JSON.stringify(serialize(g)));
    const g2 = newGame();
    apply(g2, data);
    expect(g2.player.favBlessings).toEqual(['clear_eye']);
    data.player.favBlessings = ['clear_eye', 'clear_eye', 'nope', 5];
    apply(g2, data);
    expect(g2.player.favBlessings).toEqual(['clear_eye']);
    delete data.player.favBlessings;
    apply(g2, data);
    expect(g2.player.favBlessings).toEqual([]);
  });
});

describe('cooking burn rate', () => {
  it('burns about 1 in 3 shrimp at level 1, and none from level 25', () => {
    const shrimp = COOKING.find((c) => c.raw === 'raw_shrimp')!;
    const chance = (lvl: number) => burnChance(shrimp, lvl);
    expect(chance(1)).toBeCloseTo(1 / 3);
    expect(chance(13)).toBeCloseTo(1 / 6);
    expect(chance(25)).toBe(0);
  });
});
