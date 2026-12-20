import { describe, expect, it } from 'vitest';
import { buildMainland } from '../src/data/regions/mainland/map/mainland';
import { buildSaltmarrow } from '../src/data/maps/saltmarrow';
import { NPCS } from '../src/data/npcs';
import { STABLES, type StableId } from '../src/data/regions/mainland/map/stables';
import { Npc } from '../src/game/entities';
import { Game } from '../src/game/game';
import { count } from '../src/game/inventory';
import { findPath } from '../src/game/pathfinding';
import { postFare, stableFlag } from '../src/game/post';
import { apply, serialize } from '../src/game/save';
import { World } from '../src/game/world';

const game = () => {
  const g = new Game(buildSaltmarrow(), 42);
  g.enterMap('mainland', STABLES.gullwind.landing.x, STABLES.gullwind.landing.y);
  return g;
};

function talk(g: Game, id: StableId) {
  const npc = g.npcs.find((n) => n.def.id === STABLES[id].npc);
  if (!npc) throw new Error(`Missing ${id} stablemaster`);
  const spot = g.world.nearestFree(npc.x, npc.y);
  g.teleport(spot.x, spot.y);
  g.startDialogue(npc);
}

function chooseRide(g: Game, destination: StableId) {
  const index = g.dialogueOptions().findIndex((o) => o.text.includes(`Ride to ${STABLES[destination].name}`));
  expect(index).toBeGreaterThanOrEqual(0);
  g.advanceDialogue(index);
}

describe('S14 post-horses', () => {
  it('places all stablemasters on reachable ground beside their inns', () => {
    const map = buildMainland(), world = new World(map);
    for (const id of ['gullwind', 'brindlewick', 'copperhill'] as const) {
      const stable = STABLES[id], spawn = map.spawns.find((s) => s.npc === stable.npc);
      expect(spawn, id).toBeTruthy();
      expect(world.walkable(stable.landing.x, stable.landing.y), id).toBe(true);
      expect(Math.max(Math.abs(spawn!.x - stable.landing.x), Math.abs(spawn!.y - stable.landing.y)), id).toBeLessThanOrEqual(5);
      expect(findPath(world.walkable, stable.landing, [world.nearestFree(spawn!.x, spawn!.y)], { maxNodes: 80000 }), id).not.toBeNull();
    }
    for (const id of ['brindlewick', 'copperhill'] as const) {
      expect(findPath(world.walkable, STABLES.gullwind.landing, [STABLES[id].landing], { maxNodes: 80000 }), id).not.toBeNull();
    }
  });

  it('rides all six directed routes between discovered stables', () => {
    const ids = ['gullwind', 'brindlewick', 'copperhill'] as const;
    for (const from of ids) for (const to of ids) {
      if (from === to) continue;
      const g = game();
      for (const id of ids) g.player.flags[stableFlag(id)] = true;
      const fare = postFare(from, to);
      g.giveItem('coins', fare);
      talk(g, from); chooseRide(g, to);
      expect(g.travel, `${from} to ${to}`).not.toBeNull();
      expect(count(g.player.inventory, 'coins')).toBe(0);
      g.tick();
      expect([g.player.x, g.player.y]).toEqual([STABLES[to].landing.x, STABLES[to].landing.y]);
    }
  });

  it('only offers discovered stops, persists discovery and charges for a ride in either direction', () => {
    const g = game();
    talk(g, 'gullwind');
    expect(g.player.flags[stableFlag('gullwind')]).toBe(true);
    expect(g.dialogueOptions().some((o) => o.text.includes('Ride to'))).toBe(false);
    g.endDialogue();
    talk(g, 'brindlewick');
    expect(g.dialogueOptions().some((o) => o.text.includes('Gullwind'))).toBe(true);
    const saved = structuredClone(serialize(g));
    const restored = game();
    apply(restored, saved);
    expect(restored.player.flags[stableFlag('gullwind')]).toBe(true);
    expect(restored.player.flags[stableFlag('brindlewick')]).toBe(true);
    restored.giveItem('coins', postFare('brindlewick', 'gullwind') * 2);
    talk(restored, 'brindlewick');
    chooseRide(restored, 'gullwind');
    expect(count(restored.player.inventory, 'coins')).toBe(postFare('brindlewick', 'gullwind'));
    expect(restored.travel).not.toBeNull();
    restored.tick();
    expect([restored.player.x, restored.player.y]).toEqual([STABLES.gullwind.landing.x, STABLES.gullwind.landing.y]);
    talk(restored, 'gullwind');
    chooseRide(restored, 'brindlewick');
    restored.tick();
    expect([restored.player.x, restored.player.y]).toEqual([STABLES.brindlewick.landing.x, STABLES.brindlewick.landing.y]);
    expect(count(restored.player.inventory, 'coins')).toBe(0);
  });

  it('refuses without fare, in combat, and with a parcel in the pack or bank', () => {
    const g = game();
    talk(g, 'gullwind'); g.endDialogue();
    talk(g, 'brindlewick');
    chooseRide(g, 'gullwind');
    expect(g.travel).toBeNull();
    expect(g.messages.at(-1)?.text).toContain(`${postFare('brindlewick', 'gullwind')} coins`);
    g.giveItem('coins', postFare('brindlewick', 'gullwind'));
    g.player.lastCombatTick = g.tickCount;
    talk(g, 'brindlewick'); chooseRide(g, 'gullwind');
    expect(g.travel).toBeNull();
    g.player.lastCombatTick = g.tickCount - 10;
    const enemy = new Npc(NPCS.goblin, { x: g.player.x + 2, y: g.player.y });
    enemy.target = g.player;
    g.npcs.push(enemy);
    talk(g, 'brindlewick'); chooseRide(g, 'gullwind');
    expect(g.travel).toBeNull();
    enemy.target = null;
    g.giveItem('sealed_parcel');
    talk(g, 'brindlewick'); chooseRide(g, 'gullwind');
    expect(g.travel).toBeNull();
    g.takeItem('sealed_parcel');
    g.player.bank.push({ id: 'sealed_parcel', qty: 1 });
    talk(g, 'brindlewick'); chooseRide(g, 'gullwind');
    expect(g.travel).toBeNull();
    expect(count(g.player.inventory, 'coins')).toBe(postFare('brindlewick', 'gullwind'));
    expect(g.messages.at(-1)?.text).toContain('parcel');
  });
});
