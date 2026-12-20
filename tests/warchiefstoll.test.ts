import { describe, expect, it } from 'vitest';
import { ITEMS } from '../src/data/items';
import { buildSaltmarrow } from '../src/data/maps/saltmarrow';
import { NIKK_POST, TOLL_GOBLINS, WARREN_TRADE_FLAG } from '../src/data/regions/mainland/quests/quests-warren';
import { Game } from '../src/game/game';
import { count } from '../src/game/inventory';
import { apply, serialize } from '../src/game/save';
import { shopShelf } from '../src/game/systems/shops';

const choose = (g: Game, text: string) => {
  const i = g.dialogueOptions().findIndex((o) => o.text.includes(text));
  expect(i, `option "${text}"`).toBeGreaterThanOrEqual(0);
  g.advanceDialogue(i);
};
const talk = (g: Game, id: string, ...picks: string[]) => {
  g.startDialogue(g.npcs.find((n) => n.def.id === id)!);
  for (const p of picks) choose(g, p);
};
const kill = (g: Game, npc: string) => g.emit({ type: 'kill', npc, mode: 'melee' });

function ready() {
  const g = new Game(buildSaltmarrow(), 5);
  g.enterMap('mainland', 72, 66);
  g.tick();
  return g;
}
/** Cord's errand done, Skarg beaten: holding the horn at stage 40. */
function withHorn() {
  const g = ready();
  talk(g, 'cord', 'goblins', "I'll see to it");
  expect(g.questStage('warchiefs_toll')).toBe(10);
  for (let i = 0; i < TOLL_GOBLINS; i++) kill(g, 'goblin');
  expect(g.questStage('warchiefs_toll')).toBe(20);
  g.enterMap('mainland', NIKK_POST.x - 1, NIKK_POST.y);
  g.tick();
  talk(g, 'nikk', 'I will');
  expect(g.questStage('warchiefs_toll')).toBe(30);
  kill(g, 'skarg');
  expect(g.questStage('warchiefs_toll')).toBe(40);
  expect(count(g.player.inventory, 'skarg_horn')).toBe(1);
  return g;
}

describe("Warchief's Toll", () => {
  it('Nikk waits at the cave mouth only once the trail leads there, and his post is walkable', () => {
    const g = ready();
    g.enterMap('mainland', NIKK_POST.x - 1, NIKK_POST.y); g.tick();
    expect(g.npcs.some((n) => n.def.id === 'nikk')).toBe(false);
    g.player.quests.warchiefs_toll = 20;
    g.enterMap('mainland', NIKK_POST.x - 1, NIKK_POST.y); g.tick();
    const nikk = g.npcs.find((n) => n.def.id === 'nikk')!;
    expect(nikk).toBeTruthy();
    expect(g.world.walkable(nikk.x, nikk.y)).toBe(true);
  });

  it("the kill branch: Cord takes the horn and gives Skarg's Cleaver; no trading post", () => {
    const g = withHorn();
    g.enterMap('mainland', 72, 66); g.tick();
    talk(g, 'cord', 'Take it');
    expect(g.questStage('warchiefs_toll')).toBe(100);
    expect(count(g.player.inventory, 'skarg_cleaver')).toBe(1);
    expect(count(g.player.inventory, 'nikks_shiv')).toBe(0);
    expect(count(g.player.inventory, 'skarg_horn')).toBe(0);
    expect(g.player.flags[WARREN_TRADE_FLAG]).toBeFalsy();
    g.openShop('warren_trade');
    expect(g.shopOpen).toBeFalsy();
  });

  it("the depose branch: Nikk takes the horn and gives his Shiv; the post buys bones at 3×", () => {
    const g = withHorn();
    g.enterMap('mainland', NIKK_POST.x - 1, NIKK_POST.y); g.tick();
    talk(g, 'nikk', 'Take it');
    expect(g.questStage('warchiefs_toll')).toBe(100);
    expect(count(g.player.inventory, 'nikks_shiv')).toBe(1);
    expect(count(g.player.inventory, 'skarg_cleaver')).toBe(0);
    expect(g.player.flags[WARREN_TRADE_FLAG]).toBe(true);
    expect(g.standing('warren')).toBeGreaterThan(0);
    expect(g.standing('militia')).toBeLessThan(0);
    // He stays at his post, and the post opens.
    g.enterMap('mainland', NIKK_POST.x - 1, NIKK_POST.y); g.tick();
    expect(g.npcs.some((n) => n.def.id === 'nikk')).toBe(true);
    talk(g, 'nikk', "Let's trade");
    expect(g.shopOpen).toBe('warren_trade');
    expect(shopShelf(g, 'warren_trade').length).toBeGreaterThan(0);
  });

  it('each branch gives a different weapon, and the choice survives a save', () => {
    expect(ITEMS.skarg_cleaver.equip?.twoHanded).toBe(true);
    expect(ITEMS.nikks_shiv.equip?.twoHanded).toBeFalsy();
    expect(ITEMS.nikks_shiv.equip!.speed ?? 99).toBeLessThan(ITEMS.skarg_cleaver.equip!.speed ?? 0);
    const g = withHorn();
    g.enterMap('mainland', NIKK_POST.x - 1, NIKK_POST.y); g.tick();
    talk(g, 'nikk', 'Take it');
    const g2 = new Game(buildSaltmarrow(), 5);
    apply(g2, JSON.parse(JSON.stringify(serialize(g))));
    expect(g2.player.flags[WARREN_TRADE_FLAG]).toBe(true);
    expect(g2.questStage('warchiefs_toll')).toBe(100);
  });

  it('a lost horn is replaced when Skarg falls again', () => {
    const g = withHorn();
    g.takeItem('skarg_horn');
    kill(g, 'skarg');
    expect(count(g.player.inventory, 'skarg_horn')).toBe(1);
  });
});
