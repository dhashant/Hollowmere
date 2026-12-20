import { describe, expect, it } from 'vitest';
import { buildSaltmarrow } from '../src/data/maps/saltmarrow';
import { town } from '../src/data/regions/mainland/map/layout';
import { Game } from '../src/game/game';
import { count } from '../src/game/inventory';

const choose = (g: Game, text: string) => {
  const i = g.dialogueOptions().findIndex((o) => o.text.includes(text));
  expect(i, `option "${text}"`).toBeGreaterThanOrEqual(0);
  g.advanceDialogue(i);
};
const run = (g: Game, n: number) => { for (let i = 0; i < n; i++) g.tick(); };

function atHobb() {
  const g = new Game(buildSaltmarrow(), 3);
  g.player.quests.ore_and_anvil = 100;
  g.enterMap('mainland', town(79, 60).x, town(79, 60).y);
  g.tick();
  return g;
}

describe('Hammer Time', () => {
  it('Hobb asks for five bronze daggers, takes them, and teaches amounts', () => {
    const g = atHobb();
    expect(g.canChooseAmount).toBe(false);
    g.startDialogue(g.npcs.find((n) => n.def.id === 'hobb')!);
    choose(g, 'rush orders'); choose(g, 'do it');
    expect(g.questStage('hammer_time')).toBe(10);
    g.giveItem('bronze_dagger', 5);
    g.startDialogue(g.npcs.find((n) => n.def.id === 'hobb')!);
    expect(g.questStage('hammer_time')).toBe(100);
    expect(count(g.player.inventory, 'bronze_dagger')).toBe(0);
    expect(g.canChooseAmount).toBe(true);
  });

  it('makes only the amount chosen', () => {
    const g = atHobb();
    g.player.quests.hammer_time = 100;
    g.giveItem('hammer'); g.giveItem('bronze_bar', 6);
    g.startMake('bronze_dagger', undefined, 2);
    run(g, 60);
    expect(count(g.player.inventory, 'bronze_dagger')).toBe(2);
    expect(count(g.player.inventory, 'bronze_bar')).toBe(4);
    g.startMake('bronze_dagger');
    run(g, 80);
    expect(count(g.player.inventory, 'bronze_bar')).toBe(0);
  });
});
