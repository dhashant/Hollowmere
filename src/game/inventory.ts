import { INVENTORY_SIZE } from '../core/constants';
import { item } from '../data/items';

export interface Stack { id: string; qty: number }
export type Inventory = (Stack | null)[];

export const emptyInventory = (): Inventory => new Array(INVENTORY_SIZE).fill(null);

export function freeSlots(inv: Inventory): number {
  return inv.filter((s) => s === null).length;
}

export function count(inv: Inventory, id: string): number {
  return inv.reduce((n, s) => n + (s && s.id === id ? s.qty : 0), 0);
}

export function hasRoomFor(inv: Inventory, id: string, qty = 1): boolean {
  if (item(id).stackable) return inv.some((s) => s?.id === id) || freeSlots(inv) > 0;
  return freeSlots(inv) >= qty;
}

/** Adds as much as fits. Returns the quantity actually added. */
export function add(inv: Inventory, id: string, qty = 1): number {
  if (item(id).stackable) {
    const s = inv.find((x) => x?.id === id);
    if (s) { s.qty += qty; return qty; }
    const i = inv.indexOf(null);
    if (i < 0) return 0;
    inv[i] = { id, qty };
    return qty;
  }
  let added = 0;
  while (added < qty) {
    const i = inv.indexOf(null);
    if (i < 0) break;
    inv[i] = { id, qty: 1 };
    added++;
  }
  return added;
}

/** Removes up to qty. Returns the quantity removed. */
export function remove(inv: Inventory, id: string, qty = 1): number {
  let removed = 0;
  for (let i = 0; i < inv.length && removed < qty; i++) {
    const s = inv[i];
    if (!s || s.id !== id) continue;
    const take = Math.min(s.qty, qty - removed);
    s.qty -= take;
    removed += take;
    if (s.qty <= 0) inv[i] = null;
  }
  return removed;
}
