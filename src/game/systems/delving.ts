import { item } from '../../data/items';
import { add, count, freeSlots } from '../inventory';
import type { Game } from '../game';

/** Flags *The Company Way* sets (docs/07): the branch taken, and what it opened. */
export const COMPANY_DISCOUNT_FLAG = 'company_discount';
export const KOBOLD_TRADE_FLAG = 'kobold_trade';
export const WARRENS_OPEN_FLAG = 'warrens_open';
/** Hobb's price cut for those the Delving Company favours. */
export const COMPANY_DISCOUNT = 0.85;

/** What the ore box takes, and how many of each it holds. */
export const BOX_ORES = ['copper_ore', 'tin_ore', 'iron_ore', 'silver_ore', 'coal', 'cobalt_ore'] as const;
export const BOX_CAP = 28;

/** Standing with a faction or people (docs/07 §2), from −1000 to +1000. */
export function standing(game: Game, id: string): number { return game.player.standing[id] ?? 0; }
export function addStanding(game: Game, id: string, n: number) {
  game.player.standing[id] = Math.max(-1000, Math.min(1000, standing(game, id) + n));
  game.touch();
}

/** Multiplier on a shop's prices for this player (a standing perk). */
export function shopMult(game: Game, shopId: string): number {
  return shopId === 'hobb' && game.player.flags[COMPANY_DISCOUNT_FLAG] ? COMPANY_DISCOUNT : 1;
}

/** Mined ore goes into the ore box if you carry one and it has room. True when stowed. */
export function stowOre(game: Game, id: string): boolean {
  const p = game.player;
  if (!(BOX_ORES as readonly string[]).includes(id) || count(p.inventory, 'ore_box') === 0) return false;
  if ((p.oreBox[id] ?? 0) >= BOX_CAP) return false;
  p.oreBox[id] = (p.oreBox[id] ?? 0) + 1;
  return true;
}

/** The ore box's Empty action: move what fits into the bag. */
export function emptyOreBox(game: Game) {
  const p = game.player;
  const held = BOX_ORES.filter((id) => (p.oreBox[id] ?? 0) > 0);
  if (!held.length) { game.message(`The ore box is empty. It holds up to ${BOX_CAP} of each ore you mine.`); return; }
  let moved = 0;
  for (const id of held) {
    while ((p.oreBox[id] ?? 0) > 0 && (freeSlots(p.inventory) > 0 || count(p.inventory, id) > 0) && add(p.inventory, id, 1) === 1) { p.oreBox[id]--; moved++; }
  }
  const left = held.reduce((n, id) => n + (p.oreBox[id] ?? 0), 0);
  game.message(`You tip ${moved} ore into your pack.${left ? ` ${left} left in the box (your pack is full).` : ''}`);
  game.touch();
}

/** What the box holds, for its tooltip and examine text. */
export function oreBoxContents(game: Game): string {
  const parts = BOX_ORES.filter((id) => (game.player.oreBox[id] ?? 0) > 0).map((id) => `${game.player.oreBox[id]} ${item(id).name.toLowerCase()}`);
  return parts.length ? parts.join(', ') : 'nothing';
}
