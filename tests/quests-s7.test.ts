import { describe, expect, it } from 'vitest';
import { FERRY_LANDING } from '../src/data/dialogues';
import { EAST_OX, TOWN_OY, port, town } from '../src/data/regions/mainland/map/layout';
import { buildMainland } from '../src/data/regions/mainland/map/mainland';
import { buildSaltmarrow } from '../src/data/maps/saltmarrow';
import { QUESTS } from '../src/data/quests';
import { Game } from '../src/game/game';
import type { WorldObject } from '../src/game/entities';
import { count } from '../src/game/inventory';
import { chebyshev, findPath } from '../src/game/pathfinding';
import { apply, packExplored, serialize, unpackExplored } from '../src/game/save';
import { xpForLevel, type Skill } from '../src/game/skills';
import { World } from '../src/game/world';

const run = (g: Game, ticks: number, until?: () => boolean) => {
  for (let i = 0; i < ticks; i++) { g.tick(); if (until?.()) return i; }
  return ticks;
};
const setLevel = (g: Game, s: Skill, lvl: number) => { g.player.xp[s] = xpForLevel(lvl); g.recalcLevels(); };
const npc = (g: Game, id: string) => g.npcs.find((n) => n.def.id === id)!;
const objAt = (g: Game, id: string, x?: number, y?: number) =>
  [...g.world.objects.values()].find((o) => o.def.id === id && (x === undefined || (o.x === x && o.y === y)))!;
/** Private game methods the tests call straight away, without walking over first. */
const act = (g: Game) => g as unknown as {
  objectOption(o: WorldObject, option: string): void;
  useItemOnObject(itemId: string, o: WorldObject): void;
  startCook(o: WorldObject, raw: string): void;
};

/** Talk to an NPC until the conversation ends, picking options whose text contains each of `picks` in turn. Returns what was said. */
function talk(g: Game, id: string, ...picks: string[]): string {
  g.startDialogue(npc(g, id));
  const said: string[] = [];
  for (let guard = 0; g.dialogue && guard < 30; guard++) {
    said.push(g.dialogueText());
    const opts = g.dialogueOptions();
    if (!opts.length) { g.advanceDialogue(); continue; }
    const want = picks.shift();
    const i = want === undefined ? -1 : opts.findIndex((o) => o.text.includes(want));
    if (i < 0) { g.endDialogue(); break; }
    g.advanceDialogue(i);
  }
  return said.join(' | ');
}

/** A game standing in Brindlewick's market, with Washed Ashore done. */
function inBrindlewick(seed = 42) {
  const g = new Game(buildSaltmarrow(), seed);
  g.player.quests.washed_ashore = 100;
  g.player.flags.ferried = true;
  g.enterMap('mainland', town(64, 60).x, town(64, 60).y);
  g.tick();
  return g;
}

describe("The Lantern's Call (main chapter 2)", () => {
  it('needs Washed Ashore', () => {
    const g = inBrindlewick();
    g.player.quests.washed_ashore = 30;
    talk(g, 'aldous', "I'll help");
    expect(g.questStage('lanterns_call')).toBe(0);
  });

  it('runs from the leaning altar flame to the flame leaning north', () => {
    const g = inBrindlewick();
    talk(g, 'aldous', "I'll help");
    expect(g.questStage('lanterns_call')).toBe(10);
    expect(g.isTracked('lanterns_call')).toBe(true);

    // Talk task: each of the three counts once, in any order; the stage moves on after the last talk.
    expect(talk(g, 'odo')).toContain('grey rot');
    expect(g.taskProgress('lanterns_call').filter((p) => p.have >= p.need).map((p) => p.label)).toEqual(['Farmer Odo']);
    talk(g, 'odo');
    expect(g.questVar('lanterns_call', 't_odo')).toBe(1);
    expect(g.talksLeft('lanterns_call')).toEqual(['bess', 'wynne']); // the map marks these two
    expect(talk(g, 'bess')).toContain('top of my field');
    expect(g.questStage('lanterns_call')).toBe(10);
    talk(g, 'wynne');
    expect(g.questStage('lanterns_call')).toBe(20);

    // Bess's own quest takes over once she's been asked.
    expect(talk(g, 'bess')).toContain('brake');

    const grey = objAt(g, 'blighted_wheat');
    act(g).objectOption(grey, 'Take-sample');
    expect(g.questStage('lanterns_call')).toBe(30);
    expect(g.canHandIn('lanterns_call')).toBe(true);

    talk(g, 'aldous');
    expect(g.questStage('lanterns_call')).toBe(40);
    expect(g.owned('blight_sample')).toBe(0);

    // Bones at the Saltmarrow-style shrine don't count; it must be the chapel altar.
    g.giveItem('bones', 2);
    const altar = objAt(g, 'altar');
    act(g).objectOption(altar, 'Offer');
    run(g, 10, () => g.questStage('lanterns_call') === 50);
    expect(g.questStage('lanterns_call')).toBe(50);

    talk(g, 'aldous');
    expect(g.questStage('lanterns_call')).toBe(100);
    expect(g.renown).toBeGreaterThanOrEqual(QUESTS.washed_ashore.renown + 2);

    // Chapel services: praying at the altar now heals.
    g.player.curHp = 3;
    act(g).objectOption(altar, 'Pray');
    expect(g.player.curHp).toBe(g.player.maxHp);
  });

  it('gives a new stalk if the first is lost, but only one', () => {
    const g = inBrindlewick();
    g.player.quests.lanterns_call = 30;
    const grey = objAt(g, 'blighted_wheat');
    act(g).objectOption(grey, 'Take-sample');
    act(g).objectOption(grey, 'Take-sample');
    expect(g.owned('blight_sample')).toBe(1);
  });
});

describe('Flour Power', () => {
  it('needs Cooking 5', () => {
    const g = inBrindlewick();
    setLevel(g, 'cooking', 4);
    expect(talk(g, 'bess', 'Can I help')).toContain('Cooking to 5');
    expect(g.questStage('flour_power')).toBe(0);
  });

  it('fixes the mill, grinds grain, bakes the first pie, and opens the mill', () => {
    const g = inBrindlewick();
    setLevel(g, 'cooking', 60); // no burnt pies in a test
    const mill = objAt(g, 'windmill');
    g.giveItem('grain', 1);
    act(g).useItemOnObject('grain', mill);
    expect(g.choice).toBeNull(); // the millstones aren't yours yet

    talk(g, 'bess', 'Can I help');
    expect(g.questStage('flour_power')).toBe(10);
    g.takeItem('hammer', count(g.player.inventory, 'hammer'));
    act(g).objectOption(mill, 'Grind');
    expect(g.questStage('flour_power')).toBe(10);
    g.giveItem('hammer');
    act(g).objectOption(mill, 'Grind');
    expect(g.questStage('flour_power')).toBe(20);

    g.giveItem('grain', 4);
    expect(talk(g, 'bess')).toContain("You've got 5");
    g.giveItem('grain', 2);
    talk(g, 'bess');
    expect(g.questStage('flour_power')).toBe(30);
    expect(count(g.player.inventory, 'grain')).toBe(1);
    expect(count(g.player.inventory, 'flour')).toBe(2);

    // Flour on raw beef, then the range.
    g.giveItem('raw_beef');
    const flour = g.player.inventory.findIndex((s) => s?.id === 'flour');
    const beef = g.player.inventory.findIndex((s) => s?.id === 'raw_beef');
    g.useItemOnItem(flour, beef);
    run(g, 10, () => count(g.player.inventory, 'raw_pie') > 0);
    expect(count(g.player.inventory, 'raw_pie')).toBe(1);
    act(g).startCook(objAt(g, 'range'), 'raw_pie');
    run(g, 10, () => g.questStage('flour_power') === 40);
    expect(count(g.player.inventory, 'meat_pie')).toBe(1);
    expect(g.questStage('flour_power')).toBe(40);

    talk(g, 'bess');
    expect(g.questStage('flour_power')).toBe(100);
    expect(count(g.player.inventory, 'meat_pie')).toBe(0);
    expect(count(g.player.inventory, 'flour')).toBe(6);

    // The mill is yours now.
    act(g).useItemOnObject('grain', mill);
    run(g, 10, () => count(g.player.inventory, 'grain') === 0);
    expect(count(g.player.inventory, 'flour')).toBe(7);
  });

  it('a meat pie takes two bites', () => {
    const g = inBrindlewick();
    setLevel(g, 'vitality', 20);
    g.giveItem('meat_pie');
    const i = g.player.inventory.findIndex((s) => s?.id === 'meat_pie');
    g.player.curHp = 1;
    g.eat(i);
    expect(g.player.inventory[i]?.id).toBe('half_meat_pie');
    expect(g.player.curHp).toBe(8);
    run(g, 4);
    g.eat(i);
    expect(g.player.inventory[i]).toBeNull();
    expect(g.player.curHp).toBe(15);
  });
});

describe("A Hen's Tale", () => {
  it('finds Duchess, gets the charm, hears out Lord Bertram, and earns the mask', () => {
    const g = inBrindlewick();
    talk(g, 'odo', 'look for her');
    expect(g.questStage('hens_tale')).toBe(10);
    expect(talk(g, 'duchess')).toContain('Bwaak');
    expect(g.questStage('hens_tale')).toBe(20);

    expect(talk(g, 'wynne')).toContain('5 feathers and a bone');
    expect(g.questStage('hens_tale')).toBe(20);
    g.giveItem('feather', 7);
    g.giveItem('bones', 1);
    expect(g.taskProgress('hens_tale').every((p) => p.have >= p.need)).toBe(true);
    talk(g, 'wynne');
    expect(g.questStage('hens_tale')).toBe(30);
    expect(count(g.player.inventory, 'feather')).toBe(2);
    expect(count(g.player.inventory, 'hen_charm')).toBe(1);

    expect(talk(g, 'duchess')).toContain('Lord Bertram Quill');
    expect(g.questStage('hens_tale')).toBe(40);
    talk(g, 'odo');
    expect(g.questStage('hens_tale')).toBe(100);

    const mask = g.player.inventory.findIndex((s) => s?.id === 'chicken_mask');
    expect(mask).toBeGreaterThanOrEqual(0);
    g.equip(mask);
    expect(g.player.equipment.head).toBe('chicken_mask');
    expect(talk(g, 'duchess')).not.toContain('Bwaak'); // with the charm he always has something to say
  });

  it('Wynne replaces a lost charm', () => {
    const g = inBrindlewick();
    g.player.quests.hens_tale = 100;
    talk(g, 'wynne');
    expect(g.owned('hen_charm')).toBe(1);
  });
});

describe('The Unfinished Map', () => {
  const map = buildMainland();
  const world = new World(map);
  const places = QUESTS.unfinished_map.tasks![10];

  it('every place can be reached on foot from the ferry', () => {
    expect(places.kind).toBe('visit');
    if (places.kind !== 'visit') return;
    expect(places.places.length).toBe(8);
    const from = FERRY_LANDING.mainland;
    for (const pl of places.places) {
      const goals: { x: number; y: number }[] = [];
      const r = pl.r ?? 3;
      for (let y = pl.y - r; y <= pl.y + r; y++) for (let x = pl.x - r; x <= pl.x + r; x++) if (world.walkable(x, y)) goals.push({ x, y });
      expect(findPath(world.walkable, from, goals, { maxNodes: 30000 }), pl.label).not.toBeNull();
    }
  });

  it('walks the 8 places in any order, then Fen charts the whole mainland', () => {
    const g = inBrindlewick();
    expect(g.charted()).toBe(false);
    expect(g.seen(140, 26)).toBe(false); // Copperhill, beyond the gates
    talk(g, 'fen', 'walk it');
    expect(g.questStage('unfinished_map')).toBe(10);
    if (places.kind !== 'visit') return;
    expect(g.placesLeft('unfinished_map').length).toBe(8);
    for (const pl of [...places.places].reverse()) {
      // stand on a walkable tile inside the place's radius
      let spot = { x: pl.x, y: pl.y };
      for (let d = 0; d <= 3 && !g.world.walkable(spot.x, spot.y); d++)
        for (const [dx, dy] of [[d, 0], [-d, 0], [0, d], [0, -d]]) if (g.world.walkable(pl.x + dx, pl.y + dy)) { spot = { x: pl.x + dx, y: pl.y + dy }; break; }
      expect(chebyshev(spot, pl)).toBeLessThanOrEqual(pl.r ?? 3);
      g.teleport(spot.x, spot.y);
      g.tick();
      expect(g.questVar('unfinished_map', `v_${pl.id}`), pl.label).toBe(1);
    }
    expect(g.questStage('unfinished_map')).toBe(20);
    talk(g, 'fen');
    expect(g.questStage('unfinished_map')).toBe(100);
    expect(g.charted()).toBe(true);
    expect(g.seen(140, 26)).toBe(true);
  });
});

describe('world-map fog', () => {
  it('reveals what you walk past, and keeps it in the save', () => {
    const g = inBrindlewick();
    const bw = town(64, 60), gw = port(5, 62);
    expect(g.seen(bw.x, bw.y)).toBe(true);
    expect(g.seen(64, 20)).toBe(false);
    expect(g.seen(gw.x, gw.y)).toBe(false); // Gullwind, not visited in this test
    g.teleport(5, 62 + TOWN_OY);
    g.tick();
    expect(g.seen(5, 62 + TOWN_OY)).toBe(true);

    const h = new Game(buildSaltmarrow(), 7);
    apply(h, JSON.parse(JSON.stringify(serialize(g))));
    expect(h.map.id).toBe('mainland');
    expect(h.seen(gw.x, gw.y)).toBe(true);
    expect(h.seen(bw.x, bw.y)).toBe(true);
    expect(h.seen(64, 20)).toBe(false);
  });

  it('moves saves from the first mainland onto the bigger one', () => {
    const g = inBrindlewick();
    const data = JSON.parse(JSON.stringify(serialize(g)));
    // Rewrite it as an old save: town coordinates, the old 22 × 16 fog grid, no layout.
    delete data.layout;
    data.player.y -= TOWN_OY;
    data.player.x -= EAST_OX;
    const old = new Uint8Array(22 * 16);
    old[7 * 22 + 8] = 1; // the cell holding (64, 60) in the old layout
    old[7 * 22 + 0] = 1; // and one in Gullwind's columns, (5, 60)
    data.player.explored = packExplored({ mainland: old });
    const h = new Game(buildSaltmarrow(), 7);
    apply(h, data);
    expect([h.map.id, h.player.x, h.player.y]).toEqual(['mainland', g.player.x, g.player.y]);
    const bw = town(64, 60);
    expect(h.seen(bw.x, bw.y)).toBe(true);
    expect(h.seen(64, 60 + TOWN_OY)).toBe(false); // where Brindlewick stood before the River Road
    expect(h.seen(5, 60 + TOWN_OY)).toBe(true); // Gullwind didn't move
    expect(h.seen(64, 60)).toBe(false);
    expect(serialize(h).layout).toBe(3);
  });

  it('moves layout 2 saves east of Gull Water, and leaves Gullwind where it was', () => {
    const g = inBrindlewick();
    const data = JSON.parse(JSON.stringify(serialize(g)));
    data.layout = 2;
    data.player.x -= EAST_OX;
    data.player.questVars = { lamp_roads: { lamps: 0b1110001 } }; // lamps 0, 4, 5, 6 (the old west three)
    data.gravestone = { x: 20, y: 62 + TOWN_OY, items: [], ticksLeft: 50, map: 'mainland' };
    const old = new Uint8Array(36 * 30);
    old[15 * 36 + 15] = 1; // (120..127, 120..127): Brindlewick's old columns
    old[15 * 36 + 1] = 1; // Gullwind
    data.player.explored = packExplored({ mainland: old });
    const h = new Game(buildSaltmarrow(), 7);
    apply(h, data);
    expect([h.player.x, h.player.y]).toEqual([g.player.x, g.player.y]);
    expect(h.gravestoneAt?.obj.x).toBe(20);
    expect(h.player.questVars.lamp_roads.lamps).toBe(0b111000001);
    expect(h.seen(15 * 8 + EAST_OX, 15 * 8)).toBe(true);
    expect(h.seen(15 * 8, 15 * 8)).toBe(false);
    expect(h.seen(8, 15 * 8)).toBe(true);
  });

  it('Saltmarrow has no fog', () => {
    const g = new Game(buildSaltmarrow(), 1);
    expect(g.charted()).toBe(true);
    expect(g.seen(0, 0)).toBe(true);
  });

  it('packs and unpacks cells, and ignores junk', () => {
    const cells = new Uint8Array(352);
    for (const i of [0, 5, 17, 351]) cells[i] = 1;
    const back = unpackExplored(packExplored({ mainland: cells }));
    expect([...back.mainland.slice(0, 352)]).toEqual([...cells]);
    expect(unpackExplored({ mainland: '<b>', other: 5 })).toEqual({});
    expect(unpackExplored('nope')).toEqual({});
  });
});
