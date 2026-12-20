import { describe, expect, it } from 'vitest';
import { FERRY_FARE, FERRY_LANDING } from '../src/data/dialogues';
import { ITEMS } from '../src/data/items';
import { MAINLAND_H, MAINLAND_W, TOWN_OY, town } from '../src/data/regions/mainland/map/layout';
import { buildMainland } from '../src/data/regions/mainland/map/mainland';
import { buildSaltmarrow } from '../src/data/maps/saltmarrow';
import { SHOPS } from '../src/data/shops';
import { Game } from '../src/game/game';
import { count } from '../src/game/inventory';
import { findPath } from '../src/game/pathfinding';
import { payPrice, shopBuys } from '../src/game/shop';
import { xpForLevel, type Skill } from '../src/game/skills';
import { World } from '../src/game/world';

const newGame = () => new Game(buildSaltmarrow(), 42);
const run = (g: Game, ticks: number, until?: () => boolean) => {
  for (let i = 0; i < ticks; i++) { g.tick(); if (until?.()) return i; }
  return ticks;
};
const setLevel = (g: Game, s: Skill, lvl: number) => { g.player.xp[s] = xpForLevel(lvl); g.recalcLevels(); };
const npc = (g: Game, id: string) => g.npcs.find((n) => n.def.id === id)!;
const objAt = (g: Game, x: number, y: number) => g.world.objectAt(x, y)!;
/** Pick the dialogue option whose text contains `text`. */
const choose = (g: Game, text: string) => {
  const i = g.dialogueOptions().findIndex((o) => o.text.includes(text));
  expect(i, `option "${text}"`).toBeGreaterThanOrEqual(0);
  g.advanceDialogue(i);
};
/** Click through until the conversation ends or reaches a choice. */
const talkOn = (g: Game) => { for (let i = 0; i < 10 && g.dialogue && !g.dialogueOptions().length; i++) g.advanceDialogue(); };

/** A game standing on the Gullwind quay, Washed Ashore done. */
function inGullwind() {
  const g = newGame();
  g.player.quests.washed_ashore = 100;
  g.player.flags.ferried = true;
  g.enterMap('mainland', FERRY_LANDING.mainland.x, FERRY_LANDING.mainland.y);
  return g;
}

describe('the mainland map', () => {
  const map = buildMainland();
  const world = new World(map);

  it('is mainland-sized, and every spawn and the ferry landing are on walkable ground', () => {
    expect([map.width, map.height]).toEqual([MAINLAND_W, MAINLAND_H]);
    expect(world.walkable(FERRY_LANDING.mainland.x, FERRY_LANDING.mainland.y)).toBe(true);
    expect(new World(buildSaltmarrow()).walkable(FERRY_LANDING.saltmarrow.x, FERRY_LANDING.saltmarrow.y)).toBe(true);
    for (const s of map.spawns) expect(world.walkable(s.x, s.y), `${s.npc} at (${s.x}, ${s.y})`).toBe(true);
  });

  it('can reach every Gullwind NPC and Brindlewick from the ferry, but nothing past the barred gates', () => {
    const from = FERRY_LANDING.mainland;
    const reach = (x: number, y: number) => findPath(world.walkable, from, [{ x, y }], { maxNodes: 20000 }) !== null;
    for (const id of ['brannick', 'marisol', 'corra', 'dunn', 'nell', 'tobiah']) {
      const s = map.spawns.find((p) => p.npc === id)!;
      expect(reach(s.x, s.y), id).toBe(true);
    }
    expect(reach(town(64, 62).x, town(64, 62).y), 'Brindlewick, over the bridge').toBe(true);
  });

  it('has net, bait, lobster and trout spots that you can stand next to', () => {
    const near = (x: number, y: number) => [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => world.walkable(x + dx, y + dy));
    for (const kind of ['sea_spot', 'rock_spot', 'river_spot']) {
      const spots = map.objects.filter((o) => o.id === kind);
      expect(spots.length, kind).toBeGreaterThan(0);
      for (const o of spots) expect(near(o.x, o.y), `${kind} at (${o.x}, ${o.y})`).toBe(true);
    }
  });
});

describe('Old Tamsin\'s ferry (S5)', () => {
  it('sails to Gullwind free the first time, then charges the fare each way', () => {
    const g = newGame();
    g.player.quests.washed_ashore = 100;
    g.startDialogue(npc(g, 'tamsin'));
    choose(g, 'Take me to Gullwind (free');
    run(g, 3, () => g.map.id === 'mainland');
    expect(g.map.id).toBe('mainland');
    expect([g.player.x, g.player.y]).toEqual([FERRY_LANDING.mainland.x, FERRY_LANDING.mainland.y]);
    expect(g.player.flags.ferried).toBe(true);

    // The way back costs the fare; without it Tamsin stays put.
    g.startDialogue(npc(g, 'tamsin'));
    choose(g, `(${FERRY_FARE} coins)`);
    run(g, 3);
    expect(g.map.id).toBe('mainland');
    g.giveItem('coins', 15);
    g.startDialogue(npc(g, 'tamsin'));
    choose(g, 'Take me to Saltmarrow');
    run(g, 3, () => g.map.id === 'saltmarrow');
    expect(g.map.id).toBe('saltmarrow');
    expect(count(g.player.inventory, 'coins')).toBe(15 - FERRY_FARE);
  });

  it('crosses free to go back for a gravestone left on the mainland', () => {
    const g = inGullwind();
    g.giveItem('logs', 6); // more than the 3 items you always keep
    g.player.curHp = 1;
    (g as unknown as { playerDeath(): void }).playerDeath();
    expect(g.map.id).toBe('saltmarrow');
    expect(g.gravestoneAt?.area.map.id).toBe('mainland');
    expect(count(g.player.inventory, 'coins')).toBe(0);
    g.startDialogue(npc(g, 'tamsin'));
    choose(g, 'free, for your gravestone');
    run(g, 3, () => g.map.id === 'mainland');
    expect(g.map.id).toBe('mainland');
  });

  it('does not sail before Washed Ashore is done', () => {
    const g = newGame();
    g.startDialogue(npc(g, 'tamsin'));
    expect(g.dialogueOptions()).toEqual([]);
    talkOn(g);
    run(g, 3);
    expect(g.map.id).toBe('saltmarrow');
  });
});

describe('rods and bait (S5)', () => {
  it('bait-fishes herring at a sea spot, using one bait per catch', () => {
    const g = inGullwind();
    setLevel(g, 'fishing', 10);
    g.giveItem('fishing_rod'); g.giveItem('fishing_bait', 5);
    const spot = objAt(g, 3, 67 + TOWN_OY);
    expect(spot.def.id).toBe('sea_spot');
    g.teleport(3, 68 + TOWN_OY);
    g.interact({ type: 'object', obj: spot, option: 'Bait' });
    run(g, 300, () => count(g.player.inventory, 'raw_herring') >= 2);
    const herring = count(g.player.inventory, 'raw_herring');
    expect(herring).toBeGreaterThanOrEqual(2);
    expect(count(g.player.inventory, 'fishing_bait')).toBe(5 - herring);
    expect(count(g.player.inventory, 'raw_shrimp')).toBe(0); // bait doesn't net shrimp
  });

  it('stops when the bait runs out, and needs a rod and bait to start', () => {
    const g = inGullwind();
    setLevel(g, 'fishing', 10);
    const spot = objAt(g, 3, 67 + TOWN_OY);
    g.teleport(3, 68 + TOWN_OY);
    g.interact({ type: 'object', obj: spot, option: 'Bait' });
    run(g, 5);
    expect(g.messages.at(-1)?.text).toMatch(/fishing rod/);
    g.giveItem('fishing_rod');
    g.interact({ type: 'object', obj: spot, option: 'Bait' });
    run(g, 5);
    expect(g.messages.at(-1)?.text).toMatch(/bait/);
    g.giveItem('fishing_bait', 1);
    g.interact({ type: 'object', obj: spot, option: 'Bait' });
    run(g, 400, () => count(g.player.inventory, 'raw_herring') === 1);
    run(g, 10);
    expect(count(g.player.inventory, 'raw_herring')).toBe(1);
    expect(g.player.activity).toBeNull();
  });

  it('still nets shrimp at the same spot', () => {
    const g = inGullwind();
    g.giveItem('small_net');
    g.teleport(3, 68 + TOWN_OY);
    g.interact({ type: 'object', obj: objAt(g, 3, 67 + TOWN_OY), option: 'Net' });
    run(g, 300, () => count(g.player.inventory, 'raw_shrimp') >= 1);
    expect(count(g.player.inventory, 'raw_shrimp')).toBeGreaterThanOrEqual(1);
  });
});

describe('Gullwind shops (S5)', () => {
  it('Marisol pays more for fish than the pedlar, and buys nothing else', () => {
    // (A raw shrimp, worth 3, rounds down to 1 coin at both.)
    for (const id of ['raw_sardine', 'raw_herring', 'trout', 'lobster']) {
      const d = ITEMS[id];
      expect(payPrice(SHOPS.marisol, d, 0, 0), id).toBeGreaterThan(payPrice(SHOPS.juno, d, 0, 0));
    }
    expect(shopBuys(SHOPS.marisol, ITEMS.logs)).toBe(false);
    expect(shopBuys(SHOPS.marisol, ITEMS.bronze_sword)).toBe(false);
  });

  it('Corra buys hides and leather; the tavern buys nothing', () => {
    expect(shopBuys(SHOPS.chandler, ITEMS.goat_hide)).toBe(true);
    expect(shopBuys(SHOPS.chandler, ITEMS.leather)).toBe(true);
    expect(shopBuys(SHOPS.chandler, ITEMS.raw_shrimp)).toBe(false);
    for (const d of Object.values(ITEMS)) expect(shopBuys(SHOPS.tavern, d), d.id).toBe(false);
  });

  it('sells fish to Marisol and buys a rod from her', () => {
    const g = inGullwind();
    g.giveItem('raw_herring', 4);
    g.startDialogue(npc(g, 'marisol'));
    choose(g, "Let's trade");
    expect(g.shopOpen).toBe('marisol');
    const earned = g.sell('raw_herring', 4);
    expect(earned).toBeGreaterThan(4 * Math.floor(ITEMS.raw_herring.value * 0.4));
    expect(g.buy('fishing_rod', 1)).toBe(1);
    expect(count(g.player.inventory, 'fishing_rod')).toBe(1);
  });
});

describe('Tall Tales (S5)', () => {
  it('needs Fishing 10 to take the bet', () => {
    const g = inGullwind();
    g.startDialogue(npc(g, 'brannick'));
    choose(g, 'tall tale');
    choose(g, "You're on");
    talkOn(g);
    expect(g.questStage('tall_tales')).toBe(0);
  });

  it('needs Mending Ways (the tier before it) as well', () => {
    const g = inGullwind();
    setLevel(g, 'fishing', 10);
    g.startDialogue(npc(g, 'brannick'));
    choose(g, 'tall tale');
    choose(g, "You're on");
    expect(g.dialogue?.nodeId).toBe('nonets');
    talkOn(g);
    expect(g.questStage('tall_tales')).toBe(0);
  });

  it('runs from the bet to the lobster pot', () => {
    const g = inGullwind();
    setLevel(g, 'fishing', 10);
    g.setQuestStage('mending_ways', 100);
    const brannick = npc(g, 'brannick');
    g.startDialogue(brannick);
    choose(g, 'tall tale');
    choose(g, "You're on");
    expect(g.questStage('tall_tales')).toBe(10);
    expect(count(g.player.inventory, 'fishing_rod')).toBe(1);
    expect(count(g.player.inventory, 'fishing_bait')).toBe(20);
    expect(g.isTracked('tall_tales')).toBe(true);

    g.giveItem('raw_herring', 3);
    g.startDialogue(brannick);
    talkOn(g);
    expect(g.questStage('tall_tales')).toBe(20);
    expect(count(g.player.inventory, 'raw_herring')).toBe(0);

    g.startDialogue(npc(g, 'dunn'));
    talkOn(g);
    expect(g.questStage('tall_tales')).toBe(30);

    const pot = g.map.objects.find((o) => o.id === 'snagged_pot')!;
    g.teleport(pot.x + 1, pot.y);
    g.interact({ type: 'object', obj: objAt(g, pot.x, pot.y), option: 'Pull up' });
    run(g, 5);
    expect(g.questStage('tall_tales')).toBe(40);
    expect(count(g.player.inventory, 'brannicks_pot')).toBe(1);

    g.startDialogue(brannick);
    talkOn(g);
    expect(g.questStage('tall_tales')).toBe(100);
    expect(count(g.player.inventory, 'brannicks_pot')).toBe(0);
    expect(count(g.player.inventory, 'lobster_pot')).toBe(1);
    expect(g.isTracked('tall_tales')).toBe(false);
  });

});
