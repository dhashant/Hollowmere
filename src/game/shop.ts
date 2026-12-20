import { type ItemDef, itemCategory } from '../data/items';
import type { ShopDef } from '../data/shops';

/*
 * Shop pricing, kept free of game state so it can be tested on its own.
 *
 * `held` is how many of an item the shop holds right now, `base` its normal stock (0 for things it
 * doesn't stock). Selling to a shop raises `held`; each copy over `base` lowers what the shop pays by
 * SATURATION, down to a floor of 10% of value. Buying lowers `held`; each copy under `base` raises the
 * price by SCARCITY. Over time `held` drifts back to `base` (see restock).
 */

export const SATURATION = 0.04;
export const SCARCITY = 0.03;
/** Shops never pay less than this share of value for something they buy. */
export const PRICE_FLOOR = 0.1;
/** Boss and raid uniques sell for this share of value. */
export const UNIQUE_RATE = 0.1;
/** Ticks between restock steps (30 s); each step moves every stock line 1 toward normal. */
export const RESTOCK_TICKS = 50;

/** Can this item be sold at all? */
export const sellable = (d: ItemDef) => d.tradeable !== false;

/** Will this shop take the item? */
export function shopBuys(shop: ShopDef, d: ItemDef): boolean {
  if (!sellable(d)) return false;
  if (shop.buys === 'all') return true;
  return shop.buys.includes(itemCategory(d)) || (d.trade !== undefined && shop.buys.includes(d.trade));
}

/** Coins the shop pays for one more copy, while it holds `held` of them. */
export function payPrice(shop: ShopDef, d: ItemDef, held: number, base: number): number {
  if (!shopBuys(shop, d) || d.value <= 0) return 0;
  const rate = d.unique ? UNIQUE_RATE : shop.buyRate;
  const over = Math.max(0, held - base);
  const share = Math.max(PRICE_FLOOR, rate * (1 - SATURATION * over));
  return Math.max(1, Math.floor(d.value * Math.min(rate, share)));
}

/** Coins the shop charges for one copy, while it holds `held` of them. */
export function chargePrice(shop: ShopDef, d: ItemDef, held: number, base: number, mult = 1): number {
  const under = Math.max(0, base - held);
  return Math.max(1, Math.ceil(d.value * shop.sellRate * (1 + SCARCITY * under) * mult));
}

/** Total for selling `qty` copies one after another (each one saturates the next). */
export function payTotal(shop: ShopDef, d: ItemDef, qty: number, held: number, base: number): number {
  let total = 0;
  for (let i = 0; i < qty; i++) total += payPrice(shop, d, held + i, base);
  return total;
}

/** One restock step: every line moves 1 toward its normal level; lines at 0 with no normal stock go. */
export function restock(held: Record<string, number>, base: Record<string, number>) {
  for (const id of new Set([...Object.keys(held), ...Object.keys(base)])) {
    const h = held[id] ?? 0, b = base[id] ?? 0;
    if (h < b) held[id] = h + 1;
    else if (h > b) held[id] = h - 1;
    if ((held[id] ?? 0) <= 0 && b === 0) delete held[id];
  }
}
