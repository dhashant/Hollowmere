import { describe, expect, it } from 'vitest';
import { OBJECTS } from '../src/data/objects';
import { buildSaltmarrow } from '../src/data/maps/saltmarrow';
import { buildSewers, GOOSE_TRAPDOOR, GRISK_LAIR, SHORTCUT_FLAG, TOWN_GRATE } from '../src/data/regions/mainland/map/sewers';
import { HOME_TP_COOLDOWN } from '../src/core/constants';
import type { AttackMode } from '../src/game/combat';
import type { Npc, WorldObject } from '../src/game/entities';
import { Game } from '../src/game/game';
import { findPath } from '../src/game/pathfinding';
import { apply, serialize } from '../src/game/save';
import { World } from '../src/game/world';

const run = (g: Game, ticks: number, until?: () => boolean) => {
  for (let i = 0; i < ticks; i++) { g.tick(); if (until?.()) return i; }
  return ticks;
};
const npc = (g: Game, id: string) => g.npcs.find((n) => n.def.id === id && !n.dead)!;
const objAt = (g: Game, id: string, x?: number, y?: number) =>
  [...g.world.objects.values()].find((o) => o.def.id === id && (x === undefined || (o.x === x && o.y === y)))!;
const act = (g: Game) => g as unknown as {
  objectOption(o: WorldObject, option: string): void;
  killNpc(n: Npc, mode: AttackMode): void;
  hitBoss(n: Npc, dmg: number): void;
};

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

/** A game standing in the Gilded Goose, with Washed Ashore done. */
function inGoose(seed = 42) {
  const g = new Game(buildSaltmarrow(), seed);
  g.player.quests.washed_ashore = 100;
  g.player.flags.ferried = true;
  g.enterMap('mainland', GOOSE_TRAPDOOR.out.x, GOOSE_TRAPDOOR.out.y);
  g.tick();
  return g;
}

describe('the Brindlewick Sewers map', () => {
  it('reaches the lair from the cellar only once the sluice is up, and the shortcut ladder from the lair', () => {
    const m = buildSewers();
    const w = new World(m);
    const lair = { x: GRISK_LAIR.x, y: GRISK_LAIR.y - 2 };
    expect(findPath(w.walkable, m.playerStart, [{ x: 38, y: 4 }])).not.toBeNull(); // the valve's side
    expect(findPath(w.walkable, m.playerStart, [lair])).toBeNull();
    for (const o of w.objects.values()) if (o.def.id === 'sluice') o.def = OBJECTS.sluice_open;
    expect(findPath(w.walkable, m.playerStart, [lair])).not.toBeNull();
    expect(findPath(w.walkable, lair, [{ x: 41, y: 21 }])).not.toBeNull(); // under the shortcut ladder
    expect(findPath(w.walkable, lair, [{ x: 33, y: 17 }])).not.toBeNull(); // the far valve
  });

  it('a narrow pipe (Agility 5) drops from the first tunnel into the rat runs', () => {
    const g = inGoose();
    g.enterMap('sewers', 18, 8);
    const pipe = objAt(g, 'sewer_pipe', 18, 9);
    act(g).objectOption(pipe, 'Squeeze-through');
    expect(g.player.y).toBe(8); // Agility 1
    g.player.xp.agility = 400; g.recalcLevels();
    act(g).objectOption(pipe, 'Squeeze-through');
    expect({ x: g.player.x, y: g.player.y }).toEqual({ x: 18, y: 10 });
  });

  it('the valve lifts every sluice gate', () => {
    const g = inGoose();
    g.enterMap('sewers', 37, 4);
    act(g).objectOption(objAt(g, 'valve', 38, 3), 'Turn');
    expect([...g.world.objects.values()].filter((o) => o.def.id === 'sluice')).toHaveLength(0);
    expect([...g.world.objects.values()].filter((o) => o.def.id === 'sluice_open')).toHaveLength(3);
    expect(g.world.walkable(35, 13)).toBe(true);
  });
});

describe('Rats in the Cellar', () => {
  it('runs from Pell to the Rat-King and back, and opens the sewer shortcut', () => {
    const g = inGoose();
    // Before the quest the grate is bolted.
    g.teleport(TOWN_GRATE.out.x, TOWN_GRATE.out.y);
    act(g).objectOption(objAt(g, 'sewer_grate'), 'Climb-down');
    expect(g.travel).toBeNull();
    g.teleport(GOOSE_TRAPDOOR.out.x, GOOSE_TRAPDOOR.out.y);

    talk(g, 'pell', 'Something', 'clear them');
    expect(g.questStage('rats_in_cellar')).toBe(10);
    act(g).objectOption(objAt(g, 'trapdoor', GOOSE_TRAPDOOR.x, GOOSE_TRAPDOOR.y), 'Climb-down');
    run(g, 2);
    expect(g.map.id).toBe('sewers');

    // Four giant rats down here (the ones up in town don't count).
    for (let i = 0; i < 4; i++) act(g).killNpc(npc(g, 'giant_rat'), 'melee');
    expect(g.questStage('rats_in_cellar')).toBe(20);

    g.teleport(GRISK_LAIR.x - 1, GRISK_LAIR.y - 4);
    g.tick();
    expect(g.questStage('rats_in_cellar')).toBe(30);
    act(g).killNpc(npc(g, 'grisk'), 'melee');
    expect(g.questStage('rats_in_cellar')).toBe(40);

    // The shortcut ladder is still bolted from above until Pell hears the news.
    g.teleport(41, 21);
    act(g).objectOption(objAt(g, 'sewer_ladder'), 'Climb-up');
    expect(g.travel).toBeNull();

    g.enterMap('mainland', GOOSE_TRAPDOOR.out.x, GOOSE_TRAPDOOR.out.y);
    g.tick();
    talk(g, 'pell');
    expect(g.questStage('rats_in_cellar')).toBe(100);
    expect(g.player.flags[SHORTCUT_FLAG]).toBe(true);

    g.teleport(TOWN_GRATE.out.x, TOWN_GRATE.out.y);
    act(g).objectOption(objAt(g, 'sewer_grate'), 'Climb-down');
    run(g, 2);
    expect(g.map.id).toBe('sewers');
    expect(Math.abs(g.player.x - 41) + Math.abs(g.player.y - 21)).toBeLessThanOrEqual(1);
  });
});

describe('the boss framework', () => {
  function atGrisk() {
    const g = inGoose();
    g.enterMap('sewers', GRISK_LAIR.x, GRISK_LAIR.y - 1);
    const grisk = npc(g, 'grisk');
    g.startCombat(grisk);
    return { g, grisk };
  }

  it('speaks when the fight starts, then telegraphs a special on marked tiles', () => {
    const { g, grisk } = atGrisk();
    g.tick();
    expect(grisk.boss).not.toBeNull();
    expect(grisk.say?.text).toContain('royal drain');
    run(g, 20, () => !!grisk.boss?.cast);
    const cast = grisk.boss!.cast!;
    expect(cast.tiles.length).toBeGreaterThan(0);
    expect(cast.release).toBeGreaterThan(g.tickCount);
  });

  it('a hit during the gnash wind-up stuns him and cancels it', () => {
    const { g, grisk } = atGrisk();
    g.tick();
    const gnash = grisk.def.boss!.attacks.find((a) => a.id === 'gnash')!;
    grisk.boss!.cast = { atk: gnash, release: g.tickCount + 3, tiles: [{ x: g.player.x, y: g.player.y }] };
    act(g).hitBoss(grisk, 0); // a miss does nothing
    expect(grisk.boss!.cast).not.toBeNull();
    act(g).hitBoss(grisk, 2);
    expect(grisk.boss!.cast).toBeNull();
    expect(grisk.boss!.stunnedUntil).toBe(g.tickCount + gnash.interrupt!);
  });

  it('a special that lands takes a share of max HP, armour or not', () => {
    const { g, grisk } = atGrisk();
    g.player.combatTarget = null;
    run(g, 3, () => !!grisk.boss);
    const slam = grisk.def.boss!.attacks.find((a) => a.id === 'slam')!;
    grisk.boss!.cast = { atk: slam, release: g.tickCount + 1, tiles: [{ x: g.player.x, y: g.player.y }] };
    grisk.boss!.stunnedUntil = 0;
    const before = g.player.curHp;
    g.tick();
    expect(before - g.player.curHp).toBeGreaterThanOrEqual(Math.min(before, Math.ceil(slam.share * g.player.maxHp)));
  });

  it('tick dodging: a special is judged on where the player stands after moving on the landing tick', () => {
    // The player moves before the boss acts, so a step off on the very tick it lands dodges it,
    // and a step onto a marked tile on that tick is hit.
    const land = (marked: 'here' | 'there', stepOn: 'before' | 'landing' | 'never') => {
      const { g, grisk } = atGrisk();
      g.player.combatTarget = null;
      run(g, 3, () => !!grisk.boss);
      const p = g.player, from = { x: p.x, y: p.y };
      const off = [[0, -1], [-1, 0], [1, 0]].map(([dx, dy]) => ({ x: from.x + dx, y: from.y + dy }))
        .find((q) => g.world.walkable(q.x, q.y) && !(q.x === grisk.x && q.y === grisk.y))!;
      const slam = grisk.def.boss!.attacks.find((a) => a.id === 'slam')!;
      grisk.boss!.cast = { atk: slam, release: g.tickCount + 2, tiles: [marked === 'here' ? from : off] };
      grisk.boss!.stunnedUntil = 0;
      const before = p.curHp;
      if (stepOn === 'before') g.walkTo(off.x, off.y);
      g.tick(); // the tick before the landing
      if (stepOn === 'landing') {
        g.walkTo(off.x, off.y);
        expect(g.nextTile()).toEqual(off); // the "moving to" marker shows where the step goes
      }
      g.tick(); // the landing tick
      return before - p.curHp;
    };
    expect(land('here', 'never')).toBeGreaterThan(0); // stood on it
    expect(land('here', 'before')).toBe(0); // stepped off early
    expect(land('here', 'landing')).toBe(0); // stepped off on the tick: a tick dodge
    expect(land('there', 'landing')).toBeGreaterThan(0); // stepped onto it on the tick
  });

  it('calls his subjects below half HP, and starts over when the player leaves', () => {
    const { g, grisk } = atGrisk();
    g.tick();
    grisk.curHp = Math.floor(grisk.maxHp * 0.45);
    g.player.combatTarget = null;
    g.tick();
    expect(grisk.boss!.phase).toBe(1);
    expect(g.npcs.filter((n) => n.summoned)).toHaveLength(2);
    expect(grisk.say?.text).toContain('subjects');

    g.enterMap('mainland', GOOSE_TRAPDOOR.out.x, GOOSE_TRAPDOOR.out.y);
    g.enterMap('sewers', 4, 3);
    g.tick();
    expect(grisk.curHp).toBe(grisk.maxHp);
    expect(grisk.boss).toBeNull();
    expect(g.npcs.filter((n) => n.summoned)).toHaveLength(0);
  });

  it('summoned adds never respawn', () => {
    const { g, grisk } = atGrisk();
    g.tick();
    grisk.curHp = Math.floor(grisk.maxHp * 0.45);
    g.tick();
    const add = g.npcs.find((n) => n.summoned)!;
    act(g).killNpc(add, 'melee');
    expect(g.npcs.includes(add)).toBe(false);
    // When he falls, the rest of his court scatters, and he stays down until he respawns.
    act(g).killNpc(grisk, 'melee');
    expect(g.npcs.filter((n) => n.summoned)).toHaveLength(0);
    expect(grisk.dead).toBe(true);
    expect(grisk.boss).toBeNull();
  });
});

describe("Lantern's Return (home teleport)", () => {
  it('sends you to your respawn point, then waits 20 minutes', () => {
    const g = inGoose();
    g.player.flags.home_mainland = true;
    g.enterMap('sewers', 4, 3);
    g.player.lastCombatTick = -100;
    g.homeTeleport();
    run(g, 2);
    expect(g.map.id).toBe('mainland');
    expect(g.homeTpWait).toBe(HOME_TP_COOLDOWN - 2);
    g.homeTeleport();
    expect(g.travel).toBeNull();
    // The cooldown survives a save.
    const g2 = new Game(buildSaltmarrow(), 1);
    apply(g2, structuredClone(serialize(g)));
    expect(g2.homeTpWait).toBe(HOME_TP_COOLDOWN - 2);
  });

  it("doesn't work mid-fight", () => {
    const g = inGoose();
    g.player.lastCombatTick = g.tickCount;
    g.homeTeleport();
    expect(g.travel).toBeNull();
  });
});
