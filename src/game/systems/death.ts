import { GRAVESTONE_TICKS } from '../../core/constants';
import { EQUIP_SLOTS, item } from '../../data/items';
import { OBJECTS } from '../../data/objects';
import { add, count, emptyInventory, remove, type Stack } from '../inventory';
import type { Game } from '../game';

export function playerDeath(game: Game) {
  const p = game.player;
  game.message('Oh dear, you are dead!', 'warn');
  game.sound('defeat');
  const keepCount = p.blessings.includes('protect_item') && game.questStage('elder_stump') >= 100 ? 4 : 3;
  // Gather everything; keep the most valuable stacks (by unit value).
  const all: Stack[] = [];
  for (const s of p.inventory) if (s) all.push({ ...s });
  for (const slot of EQUIP_SLOTS) { const id = p.equipment[slot]; if (id) all.push({ id, qty: slot === 'ammo' ? p.ammoQty : 1 }); }
  p.ammoQty = 0;
  p.blessings = [];
  p.devPoints = p.levels.devotion;
  game.pendingHits = [];
  all.sort((a, b) => item(b.id).value - item(a.id).value);
  const kept = all.slice(0, keepCount);
  const lost = all.slice(keepCount);

  p.inventory = emptyInventory();
  p.equipment = {};
  for (const s of kept) add(p.inventory, s.id, s.qty);

  // Replace any old gravestone, on whichever map it was left.
  const old = game.gravestoneAt;
  if (old) { old.area.world.objects.delete(old.area.world.key(old.obj.x, old.obj.y)); game.message('Your previous gravestone has crumbled.', 'warn'); }
  if (lost.length) {
    const pos = game.world.nearestFree(p.x, p.y);
    const def = OBJECTS.gravestone;
    game.world.objects.set(game.world.key(pos.x, pos.y), {
      x: pos.x, y: pos.y, def, base: def, restoreAt: 0, items: lost, expiresAt: game.tickCount + GRAVESTONE_TICKS,
    });
    game.message('Your items are in a gravestone where you died. It will last 20 minutes.', 'warn');
  }
  for (const n of game.npcs) if (n.target === p) n.target = null;
  p.curHp = p.maxHp;
  p.splats = [];
  // Respawn at home: Brindlewick's chapel once you've reached it, Saltmarrow before that.
  const home = game.areaFor(game.respawnMap)!;
  if (home === game.area) game.teleport(home.map.respawn.x, home.map.respawn.y);
  else game.enterMap(home.map.id, home.map.respawn.x, home.map.respawn.y);
  game.touch();
}

/** Coins Gravedigger Moss charges to fetch your gravestone: 5% of what's in it, at least 10. */
export function gravestoneFee(game: Game): number {
  const gs = game.gravestoneAt;
  if (!gs?.obj.items) return 0;
  const value = gs.obj.items.reduce((n, s) => n + item(s.id).value * s.qty, 0);
  return Math.max(10, Math.ceil(value * 0.05));
}

/**
 * Have your gravestone's contents brought to your bank, for gravestoneFee() coins from your bag,
 * then your bank. Returns false (with a message) if there's nothing to fetch or you can't pay.
 */
export function fetchGravestone(game: Game): boolean {
  const gs = game.gravestoneAt;
  if (!gs?.obj.items) { game.message("You don't have a gravestone anywhere."); return false; }
  const fee = game.gravestoneFee();
  const p = game.player;
  const bag = count(p.inventory, 'coins');
  const banked = p.bank.find((b) => b.id === 'coins');
  if (bag + (banked?.qty ?? 0) < fee) { game.message(`You need ${fee} coins for that.`, 'warn'); return false; }
  const fromBag = Math.min(bag, fee);
  remove(p.inventory, 'coins', fromBag);
  if (fee > fromBag && banked) banked.qty -= fee - fromBag;
  p.bank = p.bank.filter((b) => b.qty > 0);
  for (const s of gs.obj.items) {
    const b = p.bank.find((x) => x.id === s.id);
    if (b) b.qty += s.qty; else p.bank.push({ id: s.id, qty: s.qty });
  }
  gs.area.world.objects.delete(gs.area.world.key(gs.obj.x, gs.obj.y));
  game.message(`Moss sends a lad for your things. They're in your bank now. (${fee} coins)`, 'quest');
  game.touch();
  return true;
}
