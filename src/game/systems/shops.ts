import { item } from '../../data/items';
import { SHOPS } from '../../data/shops';
import { add, count, hasRoomFor, remove } from '../inventory';
import { chargePrice, payTotal, sellable, shopBuys } from '../shop';
import { shopMult } from './delving';
import type { Game } from '../game';

/** A shop's normal stock as a lookup. */
export function shopBase(_game: Game, id: string): Record<string, number> {
  return Object.fromEntries((SHOPS[id]?.stock ?? []).map((s) => [s.item, s.qty]));
}

/** What a shop holds now (filled from its normal stock the first time it's asked for). */
export function shopHeld(game: Game, id: string): Record<string, number> {
  game.shopStock[id] ??= game.shopBase(id);
  return game.shopStock[id];
}

/** The shop's shelf, normal stock first and then anything the player sold it. */
export function shopShelf(game: Game, id: string): { id: string; qty: number; price: number }[] {
  const shop = SHOPS[id];
  const held = game.shopHeld(id), base = game.shopBase(id);
  const ids = [...shop.stock.map((s) => s.item), ...Object.keys(held).filter((k) => !(k in base))];
  return ids.map((i) => ({ id: i, qty: held[i] ?? 0, price: chargePrice(shop, item(i), held[i] ?? 0, base[i] ?? 0, shopMult(game, id)) }));
}

export function openShop(game: Game, id: string) {
  if (!SHOPS[id]) return;
  if (id === 'glyphs' && game.questStage('spellbound') < 100) { game.message('Tobiah: "Glyphs? Not while my apprentice is a frog."'); return; }
  if (id === 'ranger' && game.questStage('lost_in_the_woods') < 100) { game.message('Ilsa: "Please help me find my apprentice first."'); return; }
  if (id === 'warren_trade' && !game.player.flags.warren_trade) { game.message('Nikk: "Not yet. Bring me what I asked for."'); return; }
  if ((game.stallBans[id] ?? 0) > game.tickCount) {
    if (game.dialogue) game.endDialogue();
    game.message(`${SHOPS[id].name}: "Not to you, thief! Come back when I've forgotten your face."`, 'warn');
    return;
  }
  if (game.dialogue) game.endDialogue(); // also frees the NPC to wander again
  game.bankOpen = false;
  game.shopOpen = id;
  game.shopHeld(id);
  for (const stock of game.shopShelf(id)) game.recordItemSource(stock.id, `Sold at ${SHOPS[id].name}`, true);
  game.touch();
}

/** What the open shop would pay for `qty` of an item from the bag right now (0 if it won't buy it). */
export function sellQuote(game: Game, itemId: string, qty: number): number {
  const shop = game.shopOpen ? SHOPS[game.shopOpen] : undefined;
  if (!shop) return 0;
  qty = Math.min(qty, count(game.player.inventory, itemId)); // never price more than the bag holds (or Infinity)
  const d = item(itemId), sid = d.bundleOf ?? itemId; // a bundle is priced as the item, against the same stock
  return payTotal(shop, d, qty, game.shopHeld(shop.id)[sid] ?? 0, game.shopBase(shop.id)[sid] ?? 0);
}

/** Buy up to `qty` from the open shop, one at a time while coins, stock and bag space last. */
export function buy(game: Game, itemId: string, qty: number): number {
  const shop = game.shopOpen ? SHOPS[game.shopOpen] : undefined;
  if (!shop) return 0;
  const p = game.player, d = item(itemId);
  const held = game.shopHeld(shop.id), base = game.shopBase(shop.id)[itemId] ?? 0;
  let bought = 0, spent = 0;
  let stop = '';
  while (bought < qty) {
    if ((held[itemId] ?? 0) <= 0) { stop = 'The shop has run out of that.'; break; }
    const price = chargePrice(shop, d, held[itemId], base, shopMult(game, shop.id));
    if (count(p.inventory, 'coins') < price) { stop = "You don't have enough coins."; break; }
    if (!hasRoomFor(p.inventory, itemId)) { stop = "You don't have enough inventory space."; break; }
    remove(p.inventory, 'coins', price);
    add(p.inventory, itemId, 1);
    held[itemId]--;
    bought++;
    spent += price;
  }
  if (bought) {
    game.sound('coins');
    game.recordItemSource(itemId, `Bought from ${shop.name}`);
    game.message(`You buy ${bought > 1 ? `${bought} × ` : ''}${d.name.toLowerCase()} for ${spent} coins.`);
  }
  if (stop && bought < qty) game.message(stop, 'warn');
  game.touch();
  return bought;
}

/** Sell up to `qty` of an item from the bag to the open shop. Returns coins earned. */
export function sell(game: Game, itemId: string, qty: number): number {
  const shop = game.shopOpen ? SHOPS[game.shopOpen] : undefined;
  if (!shop) return 0;
  const p = game.player, d = item(itemId);
  if (!sellable(d)) { game.message(`You can't sell the ${d.name.toLowerCase()}.`, 'warn'); return 0; }
  if (!shopBuys(shop, d)) { game.message(`${shop.name} doesn't buy that.`, 'warn'); return 0; }
  const n = Math.min(qty, count(p.inventory, itemId));
  if (n <= 0) return 0;
  const sid = d.bundleOf ?? itemId; // a bundle sells as the item, into the same stock
  const held = game.shopHeld(shop.id), base = game.shopBase(shop.id)[sid] ?? 0;
  const coins = payTotal(shop, d, n, held[sid] ?? 0, base);
  remove(p.inventory, itemId, n);
  if (coins > 0 && !hasRoomFor(p.inventory, 'coins')) {
    add(p.inventory, itemId, n); // nowhere to put the coins: undo
    game.message("You don't have room for the coins.", 'warn');
    return 0;
  }
  if (coins > 0) add(p.inventory, 'coins', coins);
  if (coins > 0) game.sound('coins');
  held[sid] = (held[sid] ?? 0) + n;
  game.message(`You sell ${n > 1 ? `${n} × ` : ''}${d.name.toLowerCase()} for ${coins} coin${coins === 1 ? '' : 's'}.`);
  game.touch();
  return coins;
}

/** Junk in the bag that the open shop will take, and what it would pay for all of it. */
export function junkQuote(game: Game): { items: number; coins: number } {
  const shop = game.shopOpen ? SHOPS[game.shopOpen] : undefined;
  if (!shop) return { items: 0, coins: 0 };
  let items = 0, coins = 0;
  for (const id of game.player.junk) {
    const n = count(game.player.inventory, id);
    if (!n || !shopBuys(shop, item(id))) continue;
    items += n;
    coins += game.sellQuote(id, n);
  }
  return { items, coins };
}

/** Sell every item marked as junk that the open shop buys. */
export function sellJunk(game: Game): number {
  const shop = game.shopOpen ? SHOPS[game.shopOpen] : undefined;
  if (!shop) return 0;
  let total = 0;
  for (const id of game.player.junk) {
    const n = count(game.player.inventory, id);
    if (n && shopBuys(shop, item(id))) total += game.sell(id, n);
  }
  if (!total) game.message('You have no junk this shop will buy.');
  return total;
}

export function toggleJunk(game: Game, id: string) {
  const p = game.player;
  if (!sellable(item(id))) { game.message("That can't be sold, so it can't be junk.", 'warn'); return; }
  p.junk = game.isJunk(id) ? p.junk.filter((j) => j !== id) : [...p.junk, id];
  game.message(game.isJunk(id) ? `${item(id).name} marked as junk: sell it all at any shop with "Sell junk".` : `${item(id).name} is no longer junk.`);
  game.touch();
}
