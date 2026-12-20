import { describe, expect, it } from 'vitest';
import { FERRY_LANDING } from '../src/data/dialogues';
import { ITEMS } from '../src/data/items';
import { BRINDLEWICK_AREA, BRINDLEWICK_RESPAWN } from '../src/data/regions/mainland/map/brindlewick';
import { EAST_OX as E, NORTH_GATE, town } from '../src/data/regions/mainland/map/layout';
import { buildMainland } from '../src/data/regions/mainland/map/mainland';
import { buildSaltmarrow } from '../src/data/maps/saltmarrow';
import { SHOPS } from '../src/data/shops';
import { Game, STALL_BAN_TICKS } from '../src/game/game';
import { count } from '../src/game/inventory';
import { findPath } from '../src/game/pathfinding';
import { payPrice, shopBuys } from '../src/game/shop';
import { xpForLevel, type Skill } from '../src/game/skills';
import { World } from '../src/game/world';

const run = (g: Game, ticks: number, until?: () => boolean) => {
  for (let i = 0; i < ticks; i++) { g.tick(); if (until?.()) return i; }
  return ticks;
};
const setLevel = (g: Game, s: Skill, lvl: number) => { g.player.xp[s] = xpForLevel(lvl); g.recalcLevels(); };
const npc = (g: Game, id: string) => g.npcs.find((n) => n.def.id === id)!;
const objOf = (g: Game, id: string) => [...g.world.objects.values()].find((o) => o.def.id === id)!;
const die = (g: Game) => { g.player.curHp = 1; (g as unknown as { playerDeath(): void }).playerDeath(); };
const choose = (g: Game, text: string) => {
  const i = g.dialogueOptions().findIndex((o) => o.text.includes(text));
  expect(i, `option "${text}"`).toBeGreaterThanOrEqual(0);
  g.advanceDialogue(i);
};

/** A game standing in Brindlewick's market, which counts as having arrived. */
function inBrindlewick(seed = 42) {
  const g = new Game(buildSaltmarrow(), seed);
  g.player.quests.washed_ashore = 100;
  g.player.flags.ferried = true;
  g.enterMap('mainland', town(64, 60).x, town(64, 60).y);
  g.tick();
  return g;
}

describe('the Brindlewick map', () => {
  const map = buildMainland();
  const world = new World(map);
  const from = FERRY_LANDING.mainland;
  const reach = (x: number, y: number) => findPath(world.walkable, from, [{ x, y }], { maxNodes: 30000 }) !== null;

  it('every Brindlewick NPC can be reached on foot from the Gullwind ferry', () => {
    const inside = (s: { x: number; y: number }) => s.x >= BRINDLEWICK_AREA.x && s.x < BRINDLEWICK_AREA.x + BRINDLEWICK_AREA.w
      && s.y >= BRINDLEWICK_AREA.y && s.y < BRINDLEWICK_AREA.y + BRINDLEWICK_AREA.h;
    const here = map.spawns.filter(inside);
    expect(here.length).toBeGreaterThan(30);
    for (const s of here) {
      // Stall-keepers stand behind their counters: you talk to them across it.
      const spots = [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]].map(([dx, dy]) => ({ x: s.x + dx, y: s.y + dy }));
      expect(spots.some((p) => world.walkable(p.x, p.y) && reach(p.x, p.y)), `${s.npc} at (${s.x}, ${s.y})`).toBe(true);
    }
    expect(reach(BRINDLEWICK_RESPAWN.x, BRINDLEWICK_RESPAWN.y), 'chapel steps').toBe(true);
  });

  it('has the north gate in the town wall: a watchman in it, a militia guard just outside, none in the open fields', () => {
    const near = (id: string) => map.spawns.filter((sp) => sp.npc === id && Math.abs(sp.x - NORTH_GATE.x) <= 4 && Math.abs(sp.y - NORTH_GATE.y) <= 4);
    expect(map.tiles[NORTH_GATE.y * map.width + NORTH_GATE.x], 'the gateway is a road').toBe('=');
    expect(near('watchman').length, 'watchman').toBeGreaterThan(0);
    expect(near('gate_guard').length, 'guard').toBe(1);
    // Every guard stands at a gate or a hedge: none out in the northern fields (the old gate was at y 86).
    expect(map.spawns.filter((sp) => sp.npc === 'gate_guard' && sp.x > 100 && sp.x < 140 && sp.y < 100)).toEqual([]);
    expect(reach(NORTH_GATE.x, NORTH_GATE.y)).toBe(true);
  });

  it('keeps the unbuilt regions behind barred gates', () => {
    // Flood-fill everything you can walk to from the ferry.
    const seen = new Uint8Array(map.width * map.height);
    const queue = [from];
    seen[from.y * map.width + from.x] = 1;
    while (queue.length) {
      const p = queue.pop()!;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const x = p.x + dx, y = p.y + dy;
        if (!world.walkable(x, y) || seen[y * map.width + x]) continue;
        seen[y * map.width + x] = 1;
        queue.push({ x, y });
      }
    }
    const reached = (x: number, y: number) => { const t = world.nearestFree(x, y); return !!seen[t.y * map.width + t.x]; };
    for (const [x, y, what] of [[224, 192, 'Fenwick'], [130, 236, 'the Sunscar road']] as const) {
      expect(reached(x + E, y), what).toBe(false);
    }
    for (const [x, y, what] of [[226 + E, 70, 'Copperhill'], [92 + E, 56, 'Mossgrove'], [110 + E, 160, 'the east outskirts'], [80 + E, 200, 'the south meadows'], [100 + E, 92, 'the north outskirts'], [NORTH_GATE.x, NORTH_GATE.y + 2, 'the north gate'], [70, 110, 'the River Road country'], [60, 160, 'the south bank of the lower river']] as const) {
      expect(reached(x, y), what).toBe(true);
    }
    expect(map.objects.filter((o) => o.id === 'gate_closed').length).toBeGreaterThanOrEqual(3);
  });

  it('bridges the stream on the east road', () => {
    // The Mossgrove stream runs down to the river at x 118; the outskirts east of it are reached only by the road's bridge.
    const east = world.nearestFree(140 + E, 118);
    expect(findPath(world.walkable, from, [east], { maxNodes: 60000 }), 'east of the stream').not.toBeNull();
    expect(map.tiles.filter((t, i) => t === '_' && i % map.width > 112 + E && i % map.width < 130 + E).length).toBeGreaterThan(0);
  });
});

describe('Brindlewick as home (S6)', () => {
  it('respawns on Saltmarrow until you reach Brindlewick, then at the chapel', () => {
    const g = new Game(buildSaltmarrow(), 42);
    g.enterMap('mainland', FERRY_LANDING.mainland.x, FERRY_LANDING.mainland.y);
    die(g);
    expect(g.map.id).toBe('saltmarrow');

    const h = inBrindlewick();
    expect(h.player.flags.home_mainland).toBe(true);
    expect(h.messages.some((m) => m.text.includes('Welcome to Brindlewick'))).toBe(true);
    h.enterMap('saltmarrow', 31, 21);
    die(h);
    expect([h.map.id, h.player.x, h.player.y]).toEqual(['mainland', BRINDLEWICK_RESPAWN.x, BRINDLEWICK_RESPAWN.y]);
  });

  it('Gravedigger Moss fetches your gravestone to the bank for a fee', () => {
    const g = inBrindlewick();
    g.giveItem('iron_platebody'); g.giveItem('iron_sword'); g.giveItem('bronze_sword'); g.giveItem('logs', 4);
    die(g);
    const gs = g.gravestoneAt!;
    expect(gs.obj.items?.map((s) => s.id)).toEqual(['logs', 'logs', 'logs', 'logs']); // the 3 most valuable were kept
    const fee = g.gravestoneFee();
    expect(fee).toBe(10); // 5% of 4 logs is less than the minimum

    g.startDialogue(npc(g, 'moss'));
    choose(g, 'fetch them');
    expect(g.gravestoneAt).toBeDefined(); // no coins: refused
    g.giveItem('coins', 25);
    g.startDialogue(npc(g, 'moss'));
    choose(g, 'fetch them');
    expect(g.gravestoneAt).toBeUndefined();
    expect(count(g.player.inventory, 'coins')).toBe(25 - fee);
    expect(g.player.bank.find((b) => b.id === 'logs')?.qty).toBe(4);
  });

  it('takes the fee from the bank when the bag is short', () => {
    const g = inBrindlewick();
    g.giveItem('logs', 6);
    die(g);
    g.giveItem('coins', 4);
    g.player.bank.push({ id: 'coins', qty: 20 });
    expect(g.fetchGravestone()).toBe(true);
    expect(count(g.player.inventory, 'coins')).toBe(0);
    expect(g.player.bank.find((b) => b.id === 'coins')?.qty).toBe(14);
  });
});

describe('market stalls (S6)', () => {
  it('trades, and after a caught theft refuses to trade until the ban runs out', () => {
    let g: Game | null = null;
    // Find a seed where the first theft fails.
    for (let seed = 1; seed < 200 && !g; seed++) {
      const t = inBrindlewick(seed);
      setLevel(t, 'thieving', 5);
      const stall = objOf(t, 'baker_stall');
      t.teleport(stall.x, stall.y + 1);
      t.interact({ type: 'object', obj: stall, option: 'Steal-from' });
      run(t, 2);
      if (t.stallBans.baker) g = t;
    }
    expect(g).not.toBeNull();
    const t = g!;
    const stall = objOf(t, 'baker_stall');
    t.interact({ type: 'object', obj: stall, option: 'Trade' });
    run(t, 2);
    expect(t.shopOpen).toBeNull();
    t.startDialogue(npc(t, 'baker_keeper'));
    choose(t, "Let's trade");
    expect(t.shopOpen).toBeNull();
    t.tickCount += STALL_BAN_TICKS;
    t.interact({ type: 'object', obj: stall, option: 'Trade' });
    run(t, 2);
    expect(t.shopOpen).toBe('baker');
  });

  it('pays out loot and Thieving XP on a clean theft, and needs the level', () => {
    const g = inBrindlewick(7);
    const stall = objOf(g, 'gem_stall');
    g.teleport(stall.x, stall.y + 1);
    g.interact({ type: 'object', obj: stall, option: 'Steal-from' });
    run(g, 2);
    expect(g.messages.at(-1)?.text).toMatch(/Thieving level 20/);
    setLevel(g, 'thieving', 99);
    const xp = g.player.xp.thieving;
    g.interact({ type: 'object', obj: stall, option: 'Steal-from' });
    run(g, 2);
    expect(count(g.player.inventory, 'sapphire') + count(g.player.inventory, 'emerald')).toBe(1);
    expect(g.player.xp.thieving).toBeGreaterThan(xp);
  });
});

describe('Brindlewick shops and skills (S6)', () => {
  it('Hobb buys metal gear at 60%, Gus buys anything at 40%, stalls buy their own goods', () => {
    expect(shopBuys(SHOPS.hobb, ITEMS.iron_platebody)).toBe(true);
    expect(shopBuys(SHOPS.hobb, ITEMS.leather_body)).toBe(false);
    expect(payPrice(SHOPS.hobb, ITEMS.iron_platebody, 0, 0)).toBeGreaterThan(payPrice(SHOPS.general, ITEMS.iron_platebody, 0, 0));
    expect(shopBuys(SHOPS.general, ITEMS.logs)).toBe(true);
    expect(shopBuys(SHOPS.baker, ITEMS.bread)).toBe(true);
    expect(shopBuys(SHOPS.baker, ITEMS.silk)).toBe(false);
    expect(shopBuys(SHOPS.chandler, ITEMS.silk) && shopBuys(SHOPS.chandler, ITEMS.sapphire)).toBe(true);
  });

  it('fly-fishes salmon on the river with feathers', () => {
    const g = inBrindlewick();
    setLevel(g, 'fishing', 30);
    g.giveItem('fly_rod'); g.giveItem('feather', 20);
    const spot = objOf(g, 'river_spot');
    const stand = [[0, -1], [0, 1], [1, 0], [-1, 0]].map(([dx, dy]) => ({ x: spot.x + dx, y: spot.y + dy })).find((p) => g.world.walkable(p.x, p.y))!;
    g.teleport(stand.x, stand.y);
    g.interact({ type: 'object', obj: spot, option: 'Lure' });
    run(g, 600, () => count(g.player.inventory, 'raw_salmon') + count(g.player.inventory, 'raw_trout') >= 3);
    const fish = count(g.player.inventory, 'raw_salmon') + count(g.player.inventory, 'raw_trout');
    expect(fish).toBeGreaterThanOrEqual(3);
    expect(count(g.player.inventory, 'feather')).toBe(20 - fish);
  });

  it('offers bones at the chapel altar and tans cowhide at the farm', () => {
    const g = inBrindlewick();
    g.giveItem('bones', 2);
    const altar = objOf(g, 'altar');
    g.teleport(altar.x, altar.y + 1);
    const xp = g.player.xp.devotion;
    g.interact({ type: 'object', obj: altar, option: 'Offer bones' });
    run(g, 10);
    expect(g.player.xp.devotion).toBeGreaterThan(xp);
    g.giveItem('cowhide');
    const rack = objOf(g, 'tanning_rack');
    g.teleport(rack.x, rack.y + 1);
    g.interact({ type: 'object', obj: rack, option: 'Tan' });
    run(g, 10);
    expect(count(g.player.inventory, 'leather')).toBe(1);
  });
});
