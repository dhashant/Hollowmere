import { describe, expect, it } from 'vitest';
import { ITEMS, bundleId, item } from '../src/data/items';
import { buildSaltmarrow } from '../src/data/maps/saltmarrow';
import { Game } from '../src/game/game';
import { count, freeSlots } from '../src/game/inventory';
import { apply, serialize } from '../src/game/save';

/* S11 fixes and conveniences (docs/10 §5): making with a full bag, choosing what to cook, dropping
 * all junk, and withdrawing from the bank as a bundle. */

const newGame = () => new Game(buildSaltmarrow(), 42);
const run = (g: Game, ticks: number, until?: () => boolean) => {
  for (let i = 0; i < ticks; i++) { g.tick(); if (until?.()) return i; }
  return ticks;
};
const find = (g: Game, id: string) => [...g.world.objects.values()].find((o) => o.def.id === id)!;
const fill = (g: Game, id: string) => { while (freeSlots(g.player.inventory)) g.giveItem(id); };

describe('making with a full bag', () => {
  it('smelts a bar when every slot is full: the ore frees room for it', () => {
    const g = newGame();
    g.giveItem('copper_ore'); g.giveItem('tin_ore');
    fill(g, 'logs');
    expect(freeSlots(g.player.inventory)).toBe(0);
    g.interact({ type: 'object', obj: find(g, 'furnace'), option: 'Smelt' });
    run(g, 300, () => count(g.player.inventory, 'bronze_bar') === 1);
    expect(count(g.player.inventory, 'bronze_bar')).toBe(1);
    expect(count(g.player.inventory, 'copper_ore')).toBe(0);
  });
});

describe('choosing what to cook', () => {
  const cookGame = () => {
    const g = newGame();
    for (let i = 0; i < 2; i++) { g.giveItem('raw_shrimp'); g.giveItem('raw_sardine'); }
    return g;
  };

  it('asks which food when you carry more than one kind, and cooks only that one', () => {
    const g = cookGame();
    const range = find(g, 'range');
    g.interact({ type: 'object', obj: range, option: 'Cook' });
    run(g, 200, () => g.choice !== null);
    expect(g.choice?.cook).toEqual(expect.arrayContaining(['raw_shrimp', 'raw_sardine']));
    g.cook(range, 'raw_sardine');
    run(g, 200, () => count(g.player.inventory, 'raw_sardine') === 0);
    expect(count(g.player.inventory, 'raw_sardine')).toBe(0);
    expect(count(g.player.inventory, 'raw_shrimp')).toBe(2);
  });

  it('remembers the choice for the next Cook while you still have that food', () => {
    const g = cookGame();
    const range = find(g, 'range');
    g.lastCook = 'raw_shrimp';
    g.interact({ type: 'object', obj: range, option: 'Cook' });
    run(g, 300, () => count(g.player.inventory, 'raw_shrimp') === 0);
    expect(g.choice).toBeNull();
    expect(count(g.player.inventory, 'raw_shrimp')).toBe(0);
    expect(count(g.player.inventory, 'raw_sardine')).toBe(2);
  });

  it('cooks a named food from the range menu (Cook:<raw>)', () => {
    const g = cookGame();
    g.interact({ type: 'object', obj: find(g, 'range'), option: 'Cook:raw_shrimp' });
    run(g, 300, () => count(g.player.inventory, 'raw_shrimp') === 0);
    expect(count(g.player.inventory, 'raw_shrimp')).toBe(0);
    expect(count(g.player.inventory, 'raw_sardine')).toBe(2);
    expect(g.lastCook).toBe('raw_shrimp');
  });
});

describe('dropping all junk', () => {
  it('drops every junk item and nothing else', () => {
    const g = newGame();
    g.giveItem('bones'); g.giveItem('bones'); g.giveItem('burnt_food'); g.giveItem('logs');
    g.toggleJunk('bones'); g.toggleJunk('burnt_food');
    expect(g.dropJunk()).toBe(3);
    expect(count(g.player.inventory, 'bones') + count(g.player.inventory, 'burnt_food')).toBe(0);
    expect(count(g.player.inventory, 'logs')).toBe(1);
    expect(g.groundItems.filter((gi) => gi.id === 'bones').length).toBeGreaterThanOrEqual(1);
  });
});

describe('bank bundles', () => {
  const bankGame = () => { const g = newGame(); g.player.bank = [{ id: 'raw_shrimp', qty: 50 }]; return g; };

  it('exist only for items that do not stack and can be sold', () => {
    expect(ITEMS[bundleId('raw_shrimp')]?.stackable).toBe(true);
    expect(ITEMS[bundleId('coins')]).toBeUndefined();
    expect(ITEMS[bundleId('hesper_letter')]).toBeUndefined();
    const b = item(bundleId('shrimp'));
    expect(b.food).toBeUndefined();
    expect(b.equip).toBeUndefined();
    expect(item(bundleId('bronze_sword')).equip).toBeUndefined();
  });

  it('withdraws as one slot that never counts as the real item', () => {
    const g = bankGame();
    g.withdraw(0, Infinity, true);
    expect(g.player.inventory.filter(Boolean).length).toBe(1);
    expect(count(g.player.inventory, bundleId('raw_shrimp'))).toBe(50);
    expect(count(g.player.inventory, 'raw_shrimp')).toBe(0);
    expect(g.player.bank.length).toBe(0);
  });

  it('sells at the price of the item, into the same shop stock', () => {
    const a = bankGame(), b = bankGame();
    a.withdraw(0, 10, false);
    b.withdraw(0, 10, true);
    a.openShop('marisol'); b.openShop('marisol');
    const loose = a.sell('raw_shrimp', 10), bundled = b.sell(bundleId('raw_shrimp'), 10);
    expect(bundled).toBeGreaterThan(0);
    expect(bundled).toBe(loose);
    expect(b.shopHeld('marisol')[bundleId('raw_shrimp')]).toBeUndefined();
    expect(b.shopHeld('marisol').raw_shrimp).toBe(a.shopHeld('marisol').raw_shrimp);
  });

  it('is quoted at what it sells for, even once the shop holds some of the item', () => {
    const g = bankGame();
    g.withdraw(0, 10, false);
    g.openShop('marisol');
    g.sell('raw_shrimp', 10); // the shop now holds shrimp, so it pays less
    g.withdraw(0, 10, true);
    const quote = g.sellQuote(bundleId('raw_shrimp'), 10);
    expect(g.sell(bundleId('raw_shrimp'), 10)).toBe(quote);
  });

  it('unties back into the item in the bank, and survives a save', () => {
    const g = bankGame();
    g.withdraw(0, 20, true);
    const g2 = newGame();
    apply(g2, JSON.parse(JSON.stringify(serialize(g))));
    expect(count(g2.player.inventory, bundleId('raw_shrimp'))).toBe(20);
    g2.deposit(g2.player.inventory.findIndex((s) => s?.id === bundleId('raw_shrimp')));
    expect(g2.player.bank).toEqual([{ id: 'raw_shrimp', qty: 50 }]);
  });
});
