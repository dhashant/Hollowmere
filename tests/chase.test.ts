import { describe, expect, it } from 'vitest';
import { buildSaltmarrow } from '../src/data/maps/saltmarrow';
import { NPCS } from '../src/data/npcs';
import { Game } from '../src/game/game';
import { Npc } from '../src/game/entities';

describe('giving up the chase', () => {
  it('drops the target once the player is past the creature\'s chase range', () => {
    const g = new Game(buildSaltmarrow(), 42);
    g.teleport(10, 10);
    const rat = new Npc(NPCS.giant_rat, { x: 12, y: 10 });
    g.npcs.push(rat);
    rat.target = g.player;
    g.teleport(10 + 20, 10);
    g.tick();
    expect(rat.target).toBeNull();
  });

  it('keeps chasing while the player is close', () => {
    const g = new Game(buildSaltmarrow(), 42);
    g.teleport(10, 10);
    const rat = new Npc(NPCS.giant_rat, { x: 13, y: 10 });
    g.npcs.push(rat);
    rat.target = g.player;
    g.tick();
    expect(rat.target).toBe(g.player);
  });

  it('gives chickens a shorter chase than rats, and no packs on the island', () => {
    expect(NPCS.chicken.combat!.chaseRange).toBeLessThan(NPCS.giant_rat.combat!.chaseRange!);
    const g = new Game(buildSaltmarrow(), 42);
    expect(g.npcs.filter((n) => n.def.id === 'chicken').every((n) => !n.packId)).toBe(true);
  });
});
