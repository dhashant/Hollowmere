import { describe, expect, it } from 'vitest';
import { buildSaltmarrow } from '../src/data/maps/saltmarrow';
import { buildQuarry, buildQuarryDepths, COLLAPSE_FLAG, PROPS, RUBBLE } from '../src/data/regions/mainland/map/quarry';
import { EAST_OX } from '../src/data/regions/mainland/map/layout';
import { Game } from '../src/game/game';
import { findPath } from '../src/game/pathfinding';
import { World } from '../src/game/world';

const act = (g: Game) => g as unknown as { objectOption(o: unknown, opt: string): void };
const objs = (g: Game, id: string) => [...g.world.objects.values()].filter((o) => o.def.id === id);
const depths = () => { const g = new Game(buildSaltmarrow(), 7); g.enterMap('quarry_depths', 8, 6); g.tick(); return g; };

describe('Old Quarry Depths', () => {
  it('opens from the mainland rim and leads down through the cracked floors', () => {
    const g = new Game(buildSaltmarrow(), 7);
    g.enterMap('mainland', 259 + EAST_OX, 70);
    const mouth = [...g.world.objects.values()].find((o) => o.def.id === 'quarry_entrance')!;
    act(g).objectOption(mouth, 'Enter');
    g.tick(); g.tick();
    expect(g.map.id).toBe('quarry');
    const crack = objs(g, 'cracked_floor')[0];
    expect(objs(g, 'cracked_floor')).toHaveLength(3);
    act(g).objectOption(crack, 'Jump down');
    g.tick(); g.tick();
    expect(g.map.id).toBe('quarry_depths');
  });

  it('keeps the galleries connected and the depths split by the rubble', () => {
    const up = new World(buildQuarry());
    expect(findPath(up.walkable, buildQuarry().playerStart, [{ x: 34, y: 18 }])).not.toBeNull();
    const m = buildQuarryDepths();
    const w = new World(m);
    expect(findPath(w.walkable, m.playerStart, [{ x: 34, y: 14 }])).not.toBeNull(); // the great hall
    expect(findPath(w.walkable, m.playerStart, [{ x: 34, y: 25 }])).toBeNull(); // the hall below: cut off
    expect(findPath(w.walkable, m.playerStart, [{ x: 5, y: 15 }])).not.toBeNull(); // the cobalt run
  });

  it('collapses once all three props are knocked out, and stays collapsed', () => {
    const g = depths();
    expect(objs(g, 'timber_prop')).toHaveLength(PROPS.length);
    expect(objs(g, 'rubble_wall')).toHaveLength(RUBBLE.length);
    for (const o of objs(g, 'timber_prop')) {
      expect(g.player.flags[COLLAPSE_FLAG]).toBeFalsy();
      act(g).objectOption(o, 'Knock out');
    }
    expect(g.player.flags[COLLAPSE_FLAG]).toBe(true);
    expect(objs(g, 'rubble_wall')).toHaveLength(0);
    expect(g.world.walkable(34, 18)).toBe(true);
    // leave and come back: the fall is still down
    g.enterMap('quarry', 12, 5);
    g.enterMap('quarry_depths', 8, 6);
    expect(objs(g, 'rubble_wall')).toHaveLength(0);
    expect(objs(g, 'timber_prop')).toHaveLength(0);
  });

  it('keeps the Deepforge gate shut', () => {
    const g = depths();
    const gate = objs(g, 'deepforge_gate')[0];
    expect(gate.def.blocks).toBe(true);
    expect(gate.def.actions).not.toContain('Open');
  });
});
