import { bundleId, EQUIP_SLOTS, ITEMS, item } from '../../data/items';
import { add, count, freeSlots, hasRoomFor, remove } from '../inventory';
import type { Game } from '../game';

/** Drag-and-drop in the bank: move an item to a new position, shifting the others along. */
export function moveBankItem(game: Game, from: number, to: number) {
  const bank = game.player.bank;
  if (from === to || from < 0 || from >= bank.length) return;
  const [s] = bank.splice(from, 1);
  bank.splice(Math.max(0, Math.min(bank.length, to)), 0, s);
  game.touch();
}

export function deposit(game: Game, slotIndex: number, all = true) {
  const p = game.player;
  const s = p.inventory[slotIndex];
  if (!s) return;
  const qty = all ? count(p.inventory, s.id) : (item(s.id).stackable ? s.qty : 1);
  remove(p.inventory, s.id, qty);
  const id = item(s.id).bundleOf ?? s.id; // a bundle is untied in the bank
  const b = p.bank.find((x) => x.id === id);
  if (b) b.qty += qty; else p.bank.push({ id, qty });
  game.emit({ type: 'deposit', item: id });
  game.touch();
}

export function depositAll(game: Game) {
  game.player.inventory.forEach((s, i) => { if (s) game.deposit(i); });
}

/** Bank everything you're wearing. */
export function depositEquipment(game: Game) {
  const p = game.player;
  for (const slot of EQUIP_SLOTS) {
    const id = p.equipment[slot];
    if (!id) continue;
    const qty = slot === 'ammo' ? p.ammoQty : 1;
    delete p.equipment[slot];
    const b = p.bank.find((x) => x.id === id);
    if (b) b.qty += qty; else p.bank.push({ id, qty });
  }
  p.ammoQty = 0;
  game.touch();
}

/** Take up to `qty` of a bank slot. With `bundle`, items that don't stack come out as one bundle. */
export function withdraw(game: Game, bankIndex: number, qty: number, bundle = false) {
  const p = game.player;
  const b = p.bank[bankIndex];
  if (!b) return;
  const bid = bundleId(b.id);
  if (bundle && ITEMS[bid]) {
    if (!hasRoomFor(p.inventory, bid)) { game.message("You don't have enough inventory space.", 'warn'); return; }
    const n = add(p.inventory, bid, Math.min(qty, b.qty));
    b.qty -= n;
    if (b.qty <= 0) p.bank.splice(bankIndex, 1);
    game.touch();
    return;
  }
  let want = Math.min(qty, b.qty);
  if (!item(b.id).stackable) want = Math.min(want, freeSlots(p.inventory));
  if (want <= 0 || !hasRoomFor(p.inventory, b.id)) { game.message("You don't have enough inventory space.", 'warn'); return; }
  const added = add(p.inventory, b.id, want);
  b.qty -= added;
  if (b.qty <= 0) p.bank.splice(bankIndex, 1);
  game.touch();
}

export function openBank(game: Game) {
  if (game.dialogue) game.endDialogue();
  game.shopOpen = null;
  game.bankOpen = true;
  game.touch();
}
