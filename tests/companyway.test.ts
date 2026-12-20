import { describe, expect, it } from 'vitest';
import { ITEMS } from '../src/data/items';
import { SHOPS } from '../src/data/shops';
import { buildSaltmarrow } from '../src/data/maps/saltmarrow';
import { EAST_OX } from '../src/data/regions/mainland/map/layout';
import { Game } from '../src/game/game';
import { count } from '../src/game/inventory';
import { apply, serialize } from '../src/game/save';
import { shopShelf } from '../src/game/systems/shops';
import { xpForLevel, type Skill } from '../src/game/skills';
import { COMPANY_DISCOUNT_FLAG, KOBOLD_TRADE_FLAG, WARRENS_OPEN_FLAG } from '../src/game/systems/delving';

const setLevel = (g: Game, s: Skill, lvl: number) => { g.player.xp[s] = xpForLevel(lvl); g.recalcLevels(); };
const act = (g: Game) => g as unknown as { objectOption(o: unknown, opt: string): void };
const objOf = (g: Game, id: string) => [...g.world.objects.values()].find((o) => o.def.id === id)!;
const choose = (g: Game, text: string) => {
  const i = g.dialogueOptions().findIndex((o) => o.text.includes(text));
  expect(i, `option "${text}"`).toBeGreaterThanOrEqual(0);
  g.advanceDialogue(i);
};
const talk = (g: Game, id: string, ...picks: string[]) => {
  g.startDialogue(g.npcs.find((n) => n.def.id === id)!);
  for (const p of picks) choose(g, p);
};

/** A player who finished The Copper Seam, down in the depths with the stone to read. */
function ready() {
  const g = new Game(buildSaltmarrow(), 5);
  g.enterMap('mainland', EAST_OX + 236, 74);
  g.player.quests.ore_and_anvil = 100; g.player.quests.copper_seam = 100;
  setLevel(g, 'mining', 25); setLevel(g, 'smithing', 22);
  g.tick();
  return g;
}
function toStoneRead(g: Game) {
  talk(g, 'duggan', 'work for the Company', 'take a look');
  expect(g.questStage('company_way')).toBe(10);
  g.enterMap('quarry_depths', 5, 18);
  act(g).objectOption(objOf(g, 'clan_stone'), 'Read');
  expect(g.questStage('company_way')).toBe(20);
  g.enterMap('mainland', EAST_OX + 237, 74);
}

describe('The Company Way', () => {
  it('needs Mining 25 and Smithing 22 first', () => {
    const g = ready();
    setLevel(g, 'mining', 10);
    talk(g, 'duggan', 'work for the Company');
    expect(g.dialogueOptions().some((o) => o.text.includes('take a look'))).toBe(false);
  });

  it('the Company side: Hobb cuts his prices and the Warrens open', () => {
    const g = ready();
    const before = shopShelf(g, 'hobb')[0].price;
    toStoneRead(g);
    talk(g, 'duggan', 'Company’s to take');
    expect(g.questStage('company_way')).toBe(100);
    expect(g.player.flags[COMPANY_DISCOUNT_FLAG]).toBe(true);
    expect(g.player.flags[WARRENS_OPEN_FLAG]).toBe(true);
    expect(g.player.flags[KOBOLD_TRADE_FLAG]).toBeFalsy();
    expect(g.owned('ore_box')).toBe(1);
    expect(g.standing('delving_company')).toBeGreaterThan(0);
    expect(g.standing('burrowen')).toBeLessThan(0);
    expect(shopShelf(g, 'hobb')[0].price).toBeLessThan(before);
    g.enterMap('mainland', EAST_OX + 237, 74);
    g.startDialogue(g.npcs.find((n) => n.def.id === 'hobb')!);
    expect(g.dialogueText()).toContain('fifteen off');
  });

  it('the Burrowen side: Snik appears and trades, and Hobb stays full price', () => {
    const g = ready();
    const before = shopShelf(g, 'hobb')[0].price;
    toStoneRead(g);
    talk(g, 'granna', 'hall is Burrowen');
    expect(g.questStage('company_way')).toBe(100);
    expect(g.player.flags[KOBOLD_TRADE_FLAG]).toBe(true);
    expect(g.player.flags[WARRENS_OPEN_FLAG]).toBeFalsy();
    expect(g.standing('burrowen')).toBeGreaterThan(0);
    g.enterMap('mainland', EAST_OX + 261, 73);
    expect(g.npcs.some((n) => n.def.id === 'snik')).toBe(true);
    expect(SHOPS[g.npcs.find((n) => n.def.id === 'snik')!.def.shop!]).toBeDefined();
    expect(shopShelf(g, 'hobb')[0].price).toBe(before);
  });

  it('keeps the choice across a save', () => {
    const g = ready();
    toStoneRead(g);
    talk(g, 'granna', 'hall is Burrowen');
    const h = new Game(buildSaltmarrow(), 5);
    apply(h, serialize(g));
    expect(h.player.flags[KOBOLD_TRADE_FLAG]).toBe(true);
    expect(h.standing('burrowen')).toBeGreaterThan(0);
  });
});

describe('the ore box', () => {
  it('catches mined ore up to its cap and empties into the pack', () => {
    const g = ready();
    expect(ITEMS.ore_box.use).toBe('Empty');
    g.giveItem('ore_box');
    for (let i = 0; i < 30; i++) g.stowOre('iron_ore');
    expect(g.player.oreBox.iron_ore).toBe(28);
    expect(g.stowOre('logs')).toBe(false);
    const slot = g.player.inventory.findIndex((s) => s?.id === 'ore_box');
    g.useItem(slot);
    // ore does not stack, so only what fits in the pack comes out
    expect(count(g.player.inventory, 'iron_ore') + g.player.oreBox.iron_ore).toBe(28);
    expect(count(g.player.inventory, 'iron_ore')).toBeGreaterThan(20);
  });

  it('does nothing without the box', () => {
    const g = ready();
    expect(g.stowOre('iron_ore')).toBe(false);
  });
});

describe('mining with a full pack', () => {
  it('stops without paying XP for ore that did not fit', () => {
    const g = ready();
    g.enterMap('quarry', 12, 6);
    g.giveItem('iron_pickaxe');
    while (g.player.inventory.filter((s) => !s).length > 1) g.giveItem('logs'); // one slot left
    const xp0 = g.player.xp.mining;
    const rock = objOf(g, 'iron_rock');
    g.teleport(rock.x, rock.y + 1);
    act(g).objectOption(rock, 'Mine');
    for (let i = 0; i < 400 && g.player.activity; i++) g.tick();
    expect(g.player.activity).toBeNull();
    expect(count(g.player.inventory, 'iron_ore')).toBe(1);
    expect(g.player.xp.mining - xp0).toBeLessThan(40); // one iron ore is worth 35
  });
});
