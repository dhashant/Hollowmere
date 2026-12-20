import { describe, expect, it } from 'vitest';
import { buildSaltmarrow } from '../src/data/maps/saltmarrow';
import { buildWarren, GONGS, SKARG_HALL } from '../src/data/regions/mainland/map/warren';
import { Game } from '../src/game/game';
import { findPath } from '../src/game/pathfinding';
import { GONG_COOLDOWN } from '../src/game/systems/warren';
import { World } from '../src/game/world';

const act = (g: Game) => g as unknown as { objectOption(o: unknown, opt: string): void };
const objs = (g: Game, id: string) => [...g.world.objects.values()].filter((o) => o.def.id === id);
const inWarren = (x = 7, y = 19) => { const g = new Game(buildSaltmarrow(), 11); g.enterMap('warren', x, y); g.tick(); return g; };

describe('the Goblin Warren', () => {
  it('opens from the Mossgrove cave mouth', () => {
    const g = new Game(buildSaltmarrow(), 11);
    const mouth = [...g.areaFor('mainland')!.world.objects.values()].find((o) => o.def.id === 'warren_entrance')!;
    g.enterMap('mainland', mouth.x, mouth.y + 3);
    act(g).objectOption(g.world.objects.get(g.world.key(mouth.x, mouth.y)), 'Enter');
    g.tick(); g.tick();
    expect(g.map.id).toBe('warren');
  });

  it('is one connected cave from the mouth to every room and Skarg’s hall', () => {
    const m = buildWarren();
    const w = new World(m);
    for (const [x, y] of [[16, 20], [27, 12], [38, 20], [27, 30], [SKARG_HALL.x + 5, SKARG_HALL.y + 8]]) {
      expect(findPath(w.walkable, m.playerStart, [{ x, y }]), `${x},${y}`).not.toBeNull();
    }
  });

  it('keeps goblins in the war-band: archers shoot, brutes and shamans guard the inner rooms', () => {
    const g = inWarren();
    const ids = g.npcs.map((n) => n.def.id);
    expect(ids.filter((i) => i === 'goblin_archer').length).toBeGreaterThanOrEqual(4);
    expect(ids).toContain('goblin_brute');
    expect(ids).toContain('goblin_shaman');
    expect(g.npcs.find((n) => n.def.id === 'goblin_archer')!.def.combat?.mode).toBe('ranged');
  });

  it('a gong rings when a goblin beside it fights you, and the Warren answers once', () => {
    const g = inWarren(14, 20);
    const gong = objs(g, 'alarm_gong').find((o) => o.x === GONGS[0][0] && o.y === GONGS[0][1])!;
    const near = g.npcs.find((n) => n.def.id === 'goblin_archer' && Math.abs(n.x - gong.x) < 6)!;
    near.target = g.player;
    const far = g.npcs.filter((n) => n !== near && n.def.id.startsWith('goblin') && !n.target && Math.max(Math.abs(n.x - gong.x), Math.abs(n.y - gong.y)) <= 14 && Math.max(Math.abs(n.x - g.player.x), Math.abs(n.y - g.player.y)) <= 14);
    expect(far.length).toBeGreaterThan(0);
    g.tick(); g.tick();
    expect(far.every((n) => n.target === g.player)).toBe(true);
    expect(gong.rungAt).toBeDefined();
    const first = gong.rungAt;
    for (let i = 0; i < 6; i++) g.tick();
    expect(gong.rungAt).toBe(first);
    expect(GONG_COOLDOWN).toBeGreaterThan(6);
  });

  it('a muffled gong stays quiet', () => {
    const g = inWarren(14, 20);
    const gong = objs(g, 'alarm_gong')[0];
    g.teleport(gong.x - 1, gong.y);
    act(g).objectOption(gong, 'Muffle');
    expect(gong.def.id).toBe('alarm_gong_muffled');
    g.npcs.find((n) => n.def.id === 'goblin_archer')!.target = g.player;
    g.tick(); g.tick();
    expect(gong.rungAt).toBeUndefined();
  });
});
