import { describe, expect, it } from 'vitest';
import { ITEMS, type ItemDef } from '../src/data/items';
import { buildSaltmarrow } from '../src/data/maps/saltmarrow';
import { SHOPS, type ShopDef } from '../src/data/shops';
import { Game } from '../src/game/game';
import { add, count } from '../src/game/inventory';
import { apply, serialize } from '../src/game/save';
import { PRICE_FLOOR, RESTOCK_TICKS, chargePrice, payPrice, payTotal, restock, sellable, shopBuys } from '../src/game/shop';

const general: ShopDef = { id: 't', name: 'Test', owner: 'juno', buys: 'all', buyRate: 0.4, sellRate: 1.3, stock: [] };
const smithy: ShopDef = { ...general, buys: ['gear'], buyRate: 0.6 };
const thing = (value: number, extra: Partial<ItemDef> = {}): ItemDef => ({ id: 'x', name: 'X', examine: '', icon: '', value, ...extra });

describe('shop pricing', () => {
  it('pays the buy rate of value, rounded down, at least 1 coin', () => {
    expect(payPrice(general, thing(100), 0, 0)).toBe(40);
    expect(payPrice(smithy, ITEMS.iron_sword, 0, 0)).toBe(Math.floor(78 * 0.6));
    expect(payPrice(general, thing(1), 0, 0)).toBe(1);
    expect(payPrice(general, thing(0), 0, 0)).toBe(0);
  });

  it('specialists only buy their own categories', () => {
    expect(shopBuys(smithy, ITEMS.iron_sword)).toBe(true);
    expect(shopBuys(smithy, ITEMS.logs)).toBe(false);
    expect(payPrice(smithy, ITEMS.logs, 0, 0)).toBe(0);
  });

  it('untradeable items cannot be sold; uniques sell for 10%', () => {
    expect(sellable(ITEMS.coins)).toBe(false);
    expect(sellable(ITEMS.crucible_cape)).toBe(false);
    expect(payPrice(general, ITEMS.crucible_cape, 0, 0)).toBe(0);
    const plate = ITEMS.kragmaw_plate;
    expect(payPrice(smithy, plate, 0, 0)).toBe(Math.floor(plate.value * 0.1));
  });

  it('pays 4% less per copy held over normal stock, down to a 10% floor', () => {
    expect(payPrice(general, thing(100), 5, 5)).toBe(40);
    expect(payPrice(general, thing(100), 6, 5)).toBe(38); // 40% × 0.96
    expect(payPrice(general, thing(100), 10, 0)).toBe(24); // 40% × 0.6
    expect(payPrice(general, thing(100), 500, 0)).toBe(100 * PRICE_FLOOR);
  });

  it('a batch sale saturates as it goes', () => {
    const total = payTotal(general, thing(100), 3, 0, 0);
    expect(total).toBe(40 + 38 + 36);
    expect(payTotal(general, thing(100), 0, 0, 0)).toBe(0);
  });

  it('charges the sell rate, rounded up, and more when stock runs low', () => {
    expect(chargePrice(general, thing(10), 2, 2)).toBe(13);
    expect(chargePrice(general, thing(100), 0, 2)).toBe(Math.ceil(100 * 1.3 * 1.06));
    expect(chargePrice(general, thing(0), 1, 1)).toBe(1);
  });

  it('never pays more than it charges', () => {
    for (const d of Object.values(ITEMS)) {
      if (!sellable(d)) continue;
      expect(payPrice(smithy, d, 0, 0), d.id).toBeLessThanOrEqual(chargePrice(general, d, 0, 0));
    }
  });

  it('restock moves each line one step toward normal and drops empty extras', () => {
    const held: Record<string, number> = { a: 0, b: 5, c: 1 };
    const base = { a: 2, b: 2 };
    restock(held, base);
    expect(held).toEqual({ a: 1, b: 4 });
    restock(held, base); restock(held, base); restock(held, base);
    expect(held).toEqual({ a: 2, b: 2 });
  });
});

const newGame = () => new Game(buildSaltmarrow(), 42);
const shopGame = () => { const g = newGame(); g.openShop('juno'); return g; };

describe('Juno and the shop in play', () => {
  it('Juno stands on Saltmarrow and her Trade option opens the shop', () => {
    const g = newGame();
    const juno = g.npcs.find((n) => n.def.id === 'juno')!;
    expect(juno).toBeTruthy();
    g.interact({ type: 'npc', npc: juno, option: 'Trade' });
    for (let i = 0; i < 60 && !g.shopOpen; i++) g.tick();
    expect(g.shopOpen).toBe('juno');
  });

  it('her dialogue opens the shop', () => {
    const g = newGame();
    g.startDialogue(g.npcs.find((n) => n.def.id === 'juno')!);
    while (g.dialogue && !g.dialogueOptions().length) g.advanceDialogue();
    g.advanceDialogue(g.dialogueOptions().findIndex((o) => o.text === "Let's trade."));
    expect(g.dialogue).toBeNull();
    expect(g.shopOpen).toBe('juno');
  });

  it('sells for coins and the shop holds the item afterwards', () => {
    const g = shopGame();
    add(g.player.inventory, 'logs', 5);
    const coins = g.sell('logs', 5);
    expect(coins).toBe(g.player.inventory.reduce((n, s) => n + (s?.id === 'coins' ? s.qty : 0), 0));
    expect(coins).toBe(payTotal(SHOPS.juno, ITEMS.logs, 5, 0, 0));
    expect(count(g.player.inventory, 'logs')).toBe(0);
    expect(g.shopHeld('juno').logs).toBe(5);
    expect(g.shopShelf('juno').some((x) => x.id === 'logs')).toBe(true);
  });

  it('quotes never exceed what the bag holds, even for "All"', () => {
    const g = shopGame();
    add(g.player.inventory, 'logs', 2);
    expect(g.sellQuote('logs', Infinity)).toBe(g.sellQuote('logs', 2));
  });

  it('opening the shop from dialogue frees the shopkeeper', () => {
    const g = newGame();
    const juno = g.npcs.find((n) => n.def.id === 'juno')!;
    g.startDialogue(juno);
    g.openShop('juno');
    expect(g.dialogue).toBeNull();
    expect(juno.talkingUntil).toBeLessThan(g.tickCount + 10);
  });

  it('takes burnt food for nothing, to clear the bag', () => {
    const g = shopGame();
    add(g.player.inventory, 'burnt_food', 2);
    expect(g.sell('burnt_food', 2)).toBe(0);
    expect(count(g.player.inventory, 'burnt_food')).toBe(0);
  });

  it('refuses untradeable items', () => {
    const g = shopGame();
    add(g.player.inventory, 'crucible_cape', 1);
    expect(g.sell('crucible_cape', 1)).toBe(0);
    expect(count(g.player.inventory, 'crucible_cape')).toBe(1);
  });

  it('buys while coins last and stops when short', () => {
    const g = shopGame();
    const price = chargePrice(SHOPS.juno, ITEMS.hammer, 2, 2);
    add(g.player.inventory, 'coins', price + 1);
    expect(g.buy('hammer', 5)).toBe(1);
    expect(count(g.player.inventory, 'hammer')).toBe(1);
    expect(count(g.player.inventory, 'coins')).toBe(1);
    expect(g.shopHeld('juno').hammer).toBe(1);
  });

  it('stops buying when the shop runs out or the bag is full', () => {
    const g = shopGame();
    add(g.player.inventory, 'coins', 10_000);
    expect(g.buy('hammer', 10)).toBe(2);
    const g2 = shopGame();
    add(g2.player.inventory, 'coins', 10_000);
    while (g2.player.inventory.some((s) => !s)) add(g2.player.inventory, 'logs', 1);
    expect(g2.buy('knife', 1)).toBe(0);
    expect(g2.buy('feather', 3)).toBe(0);
  });

  it("won't sell when there is nowhere to put the coins", () => {
    const g = shopGame();
    add(g.player.inventory, 'feather', 10);
    while (g.player.inventory.some((s) => !s)) add(g.player.inventory, 'logs', 1);
    expect(g.sell('feather', 5)).toBe(0); // the feather stack stays, so no slot frees up
    expect(count(g.player.inventory, 'feather')).toBe(10);
    expect(g.sell('logs', 1)).toBeGreaterThan(0); // selling a whole slot makes room
  });

  it('restocks over time, both ways', () => {
    const g = shopGame();
    add(g.player.inventory, 'coins', 10_000);
    add(g.player.inventory, 'logs', 3);
    g.buy('hammer', 2);
    g.sell('logs', 3);
    for (let i = 0; i < RESTOCK_TICKS * 3; i++) g.tick();
    expect(g.shopHeld('juno').hammer).toBe(2);
    expect(g.shopHeld('juno').logs).toBeUndefined();
  });

  it('marks junk and sells all of it at once', () => {
    const g = shopGame();
    add(g.player.inventory, 'bones', 4);
    add(g.player.inventory, 'logs', 2);
    g.toggleJunk('bones');
    expect(g.isJunk('bones')).toBe(true);
    const quote = g.junkQuote();
    expect(quote.items).toBe(4);
    expect(g.sellJunk()).toBe(quote.coins);
    expect(count(g.player.inventory, 'bones')).toBe(0);
    expect(count(g.player.inventory, 'logs')).toBe(2);
    g.toggleJunk('coins');
    expect(g.isJunk('coins')).toBe(false);
  });

  it('using an item on Juno sells it; valuable sales wait for confirmation', () => {
    const g = newGame();
    const juno = g.npcs.find((n) => n.def.id === 'juno')!;
    g.teleport(juno.x + 1, juno.y);
    add(g.player.inventory, 'logs', 3);
    g.interact({ type: 'use-on-npc', itemId: 'logs', npc: juno });
    for (let i = 0; i < 10 && count(g.player.inventory, 'logs'); i++) g.tick();
    expect(count(g.player.inventory, 'logs')).toBe(0);
    expect(g.shopOpen).toBe('juno');
    add(g.player.inventory, 'cobalt_platebody', 1);
    g.interact({ type: 'use-on-npc', itemId: 'cobalt_platebody', npc: juno });
    for (let i = 0; i < 10; i++) g.tick();
    expect(count(g.player.inventory, 'cobalt_platebody')).toBe(1);
  });

  it('saves and restores shop stock and junk marks; older saves get defaults', () => {
    const g = shopGame();
    add(g.player.inventory, 'logs', 2);
    g.sell('logs', 2);
    g.toggleJunk('bones');
    const data = JSON.parse(JSON.stringify(serialize(g)));
    const g2 = newGame();
    apply(g2, data);
    expect(g2.shopHeld('juno').logs).toBe(2);
    expect(g2.player.junk).toEqual(['bones']);

    delete data.shops;
    delete data.player.junk;
    const g3 = newGame();
    apply(g3, data);
    expect(g3.player.junk).toEqual([]);
    expect(g3.shopHeld('juno').hammer).toBe(2);

    data.shops = { juno: { logs: -5, nope: 3, hammer: 1.7 }, fake: { logs: 1 } };
    data.player.junk = ['coins', 'nope', 'bones'];
    const g4 = newGame();
    apply(g4, data);
    const { logs, hammer, knife } = g4.shopStock.juno;
    expect({ logs, hammer, knife }).toEqual({ logs: 0, hammer: 1, knife: 2 }); // knife: missing line refills to normal
    expect(Object.keys(g4.shopStock)).toEqual(['juno']);
    expect(g4.player.junk).toEqual(['bones']);

    data.player.junk = ['bones', 'bones'];
    const g5 = newGame();
    apply(g5, data);
    expect(g5.player.junk).toEqual(['bones']);
  });

  it('teachers only replace tools the player has lost', () => {
    const g = newGame();
    g.player.bank.push({ id: 'bronze_axe', qty: 1 });
    g.giveItem('small_net');
    expect(g.hasAnyTool()).toBe(true);
    g.player.bank = [];
    expect(g.hasAnyTool()).toBe(false);
  });

  it('examine shows what shops pay, or that it cannot be sold', () => {
    const g = newGame();
    g.examineItem('iron_sword');
    expect(g.messages.at(-1)!.text).toContain('shops pay 31–46');
    g.examineItem('crucible_cape');
    expect(g.messages.at(-1)!.text).toContain("can't be sold");
  });
});
