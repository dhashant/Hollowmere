import { describe, expect, it } from 'vitest';
import { buildSaltmarrow } from '../src/data/maps/saltmarrow';
import { Game } from '../src/game/game';
import { count, freeSlots } from '../src/game/inventory';
import { xpForLevel } from '../src/game/skills';

function earnAxe(woodcutting: number, fletching: number, axe: string, next: string, seed: number) {
  const g = new Game(buildSaltmarrow(), seed);
  g.player.quests.lost_in_the_woods = 100;
  g.player.xp.woodcutting = xpForLevel(woodcutting);
  g.player.xp.fletching = xpForLevel(fletching);
  g.recalcLevels();
  g.giveItem(axe); g.giveItem('knife');
  g.openShop('camp_axes');
  const price = g.shopShelf('camp_axes').find((s) => s.id === next)!.price;
  const tree = [...g.world.objects.values()].find((o) => o.def.id === 'tree')!;
  const spot = g.world.nearestFree(tree.x, tree.y);
  g.teleport(spot.x, spot.y);
  while (count(g.player.inventory, 'coins') < price && g.tickCount < 8000) {
    g.closeShop();
    while (freeSlots(g.player.inventory) > 0 && g.tickCount < 8000) {
      if (!g.player.activity && tree.def === tree.base) g.interact({ type: 'object', obj: tree, option: 'Chop down' });
      g.tick();
    }
    g.startMake('shortbow');
    while (g.player.activity?.type === 'make') g.tick();
    // Allow travel to the ranger and back instead of selling during gathering.
    for (let i = 0; i < 40; i++) g.tick();
    g.openShop('ranger');
    g.sell('shortbow', Infinity);
  }
  return { minutes: g.tickCount * 0.6 / 60, price, coins: count(g.player.inventory, 'coins') };
}

describe('S13 tool economy', () => {
  it('funds the next axe in 30–60 minutes of chopping, making and selling', () => {
    for (const seed of [11, 42, 99]) {
      for (const [woodcutting, fletching, axe, next] of [[10, 8, 'bronze_axe', 'iron_axe'], [20, 15, 'iron_axe', 'steel_axe']] as const) {
        const result = earnAxe(woodcutting, fletching, axe, next, seed);
        expect(result.coins, `${next}, seed ${seed}`).toBeGreaterThanOrEqual(result.price);
        expect(result.minutes, `${next}, seed ${seed}`).toBeGreaterThanOrEqual(30);
        expect(result.minutes, `${next}, seed ${seed}`).toBeLessThanOrEqual(60);
      }
    }
  }, 30000);
});
