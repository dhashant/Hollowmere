import { isCardinalAdjacent } from '../pathfinding';
import { item } from '../../data/items';
import type { Npc } from '../entities';
import { add, count } from '../inventory';
import { emptyOreBox } from './delving';
import { UNIQUE_RATE, sellable } from '../shop';
import { GROUND_ITEM_TICKS, SELL_CONFIRM_COINS } from './shared';
import type { Game } from '../game';

export function giveItem(game: Game, id: string, qty = 1) {
  const added = add(game.player.inventory, id, qty);
  if (added < qty) game.dropGround(game.player.x, game.player.y, id, qty - added);
  game.touch();
}

/** The camp sawyer turns one log into one plank, using the slot freed by the log. */
export function sawPlank(game: Game) {
  if (count(game.player.inventory, 'logs') < 1) { game.message('Bring a log to be sawn.', 'warn'); return; }
  if (count(game.player.inventory, 'coins') < 5) { game.message('Sawing a plank costs 5 coins.', 'warn'); return; }
  game.takeItem('logs');
  game.takeItem('coins', 5);
  game.markItemUsed('logs');
  game.giveItem('plank');
  game.recordItemSource('plank', 'Sawn at the woodcutters’ camp');
  game.message('The sawyer turns your log into a plank.');
}

/** How many the player owns anywhere: bag, bank and worn (including the ammo stack). */
export function owned(game: Game, id: string): number {
  const p = game.player;
  const worn = Object.entries(p.equipment).reduce((n, [slot, e]) => n + (e === id ? (slot === 'ammo' ? p.ammoQty : 1) : 0), 0);
  return count(p.inventory, id) + (p.bank.find((b) => b.id === id)?.qty ?? 0) + worn;
}

/** True if the player still owns both starter gathering tools somewhere (teachers only replace lost ones). */
export function hasAnyTool(game: Game) {
  return ['bronze_axe', 'small_net'].every((t) => game.owned(t) > 0);
}

export function dropGround(game: Game, x: number, y: number, id: string, qty: number) {
  const ex = item(id).stackable ? game.groundItems.find((g) => g.x === x && g.y === y && g.id === id) : undefined;
  if (ex) { ex.qty += qty; ex.expiresAt = game.tickCount + GROUND_ITEM_TICKS; return; }
  if (item(id).stackable) {
    game.groundItems.push({ x, y, id, qty, expiresAt: game.tickCount + GROUND_ITEM_TICKS, uid: game.groundUid++ });
  } else {
    for (let i = 0; i < qty; i++) game.groundItems.push({ x, y, id, qty: 1, expiresAt: game.tickCount + GROUND_ITEM_TICKS, uid: game.groundUid++ });
  }
}

/** An item's own action from the bag menu (`ItemDef.use`: Hum, Read...). */
export function useItem(game: Game, slot: number) {
  const s = game.player.inventory[slot];
  if (!s) return;
  if (s.id === 'ore_box') { emptyOreBox(game); return; }
  if (!game.questHook((q) => q.onItem?.(game, s.id, slot))) game.message('Nothing interesting happens.');
}

export function drop(game: Game, slotIndex: number) {
  const p = game.player;
  const s = p.inventory[slotIndex];
  if (!s) return;
  p.inventory[slotIndex] = null;
  game.dropGround(p.x, p.y, s.id, s.qty);
  game.touch();
}

/** Drop every item marked as junk from the bag. Returns how many were dropped. */
export function dropJunk(game: Game): number {
  const p = game.player;
  let n = 0;
  p.inventory.forEach((s, i) => { if (s && game.isJunk(s.id)) { n += s.qty; game.drop(i); } });
  if (n) game.message(`You drop ${n} junk item${n === 1 ? '' : 's'}.`);
  return n;
}

export function examineItem(game: Game, id: string) {
  const d = item(id);
  game.markItemSeen(id);
  const note = id === 'coins' ? ''
    : !sellable(d) ? "can't be sold"
    : d.unique ? `worth ${d.value} coins · shops pay ${Math.floor(d.value * UNIQUE_RATE)}`
    : `worth ${d.value} coins · shops pay ${Math.max(d.value ? 1 : 0, Math.floor(d.value * 0.4))}–${Math.max(d.value ? 1 : 0, Math.floor(d.value * 0.6))}`;
  game.message(`${d.examine}${note ? ` <span style="opacity:.75">(${note})</span>` : ''}`);
  game.touch();
}

/** Drag-and-drop in the inventory: swap two slots (either may be empty). */
export function swapInventory(game: Game, a: number, b: number) {
  const inv = game.player.inventory;
  if (a === b || a < 0 || b < 0 || a >= inv.length || b >= inv.length) return;
  [inv[a], inv[b]] = [inv[b], inv[a]];
  game.touch();
}

/** A tinderbox on a sapling: it catches like tinder and is gone (the quick way to stop Old Gnarl healing). */
function burn(game: Game, n: Npc) {
  if (!isCardinalAdjacent(game.player, n)) { game.message('Stand next to it to set it alight.', 'warn'); return; }
  game.player.face(n);
  game.message(`You strike a spark. The ${n.def.name.toLowerCase()} catches, and goes up in a rush of dry leaves.`, 'quest');
  game.hit(n, n.curHp, undefined, true);
  n.curHp = 0;
  game.killNpc(n, 'melee');
  game.touch();
}

/** Using an item on a shopkeeper sells all of it in the bag, unless it's worth a lot (then the shop opens to confirm). */
export function useItemOnNpc(game: Game, itemId: string, n: Npc) {
  if (game.questHook((q) => q.onUseItem?.(game, itemId, { npc: n }))) return;
  if (itemId === 'tinderbox' && n.def.combat?.flammable && !n.dead) { burn(game, n); return; }
  const shopId = n.def.shop;
  if (!shopId) { game.message('Nothing interesting happens.'); return; }
  game.openShop(shopId);
  const qty = count(game.player.inventory, itemId);
  if (!qty) return;
  if (game.sellQuote(itemId, qty) >= SELL_CONFIRM_COINS) {
    game.message('That is worth a lot. Sell it from the shop screen to confirm.', 'warn');
    return;
  }
  game.sell(itemId, qty);
}
