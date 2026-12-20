import { describe, expect, it } from 'vitest';
import { buildSaltmarrow } from '../src/data/maps/saltmarrow';
import { buildWarren, GONGS, SKARG_HALL } from '../src/data/regions/mainland/map/warren';
import { NPCS } from '../src/data/npcs';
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

describe('Skarg and the war-band drops', () => {
  it('puts Skarg alone in his hall, and drops Warbone from him and the brutes', async () => {
    const { NPCS } = await import('../src/data/npcs');
    const { ITEMS } = await import('../src/data/items');
    const g = inWarren();
    expect(g.npcs.filter((n) => n.def.id === 'skarg')).toHaveLength(1);
    const rare = (id: string) => (NPCS[id].combat!.drops!.rare ?? []).map((r) => r.drop.item);
    const main = (id: string) => (NPCS[id].combat!.drops!.main ?? []).map((m) => m.drop?.item);
    expect(rare('skarg')).toContain('skarg_cleaver');
    expect(main('skarg')).toContain('warbone_platebody');
    expect(rare('goblin_brute')).toContain('warbone_helm');
    // between iron and steel
    const def = (id: string) => ITEMS[id].equip!.bonuses.def!;
    for (const k of ['helm', 'platebody', 'platelegs']) {
      expect(def(`warbone_${k}`)).toBeGreaterThan(def(`iron_${k}`));
      expect(def(`warbone_${k}`)).toBeLessThan(def(`steel_${k}`));
    }
    expect(ITEMS.warbone_platebody.equip!.reqs!.defence).toBe(15);
  });
});

describe('Skarg\'s horn', () => {
  it('calls archers to the far side of the hall, not beside him', () => {
    const g = inWarren(47, 24);
    const boss = g.npcs.find((n) => n.def.id === 'skarg')!;
    g.summon(boss, 'goblin_archer', 2, 'edge');
    const adds = g.npcs.filter((n) => n.summoned);
    expect(adds).toHaveLength(2);
    for (const a of adds) expect(Math.max(Math.abs(a.x - boss.x), Math.abs(a.y - boss.y))).toBeGreaterThanOrEqual(5);
    expect(NPCS.skarg.boss!.phases[1].summon?.npc).toBe('goblin_archer');
  });
});
