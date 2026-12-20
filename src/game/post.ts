import { BRINDLEWICK_COPPERHILL_ROAD, GULLWIND_BRINDLEWICK_ROAD, STABLES, type StableId } from '../data/regions/mainland/map/stables';
import { count } from './inventory';
import type { Game } from './game';

export const stableFlag = (id: StableId) => `stable_${id}`;
export function postFare(from: StableId, to: StableId) {
  const road = from === 'gullwind' || to === 'gullwind'
    ? GULLWIND_BRINDLEWICK_ROAD + (from === 'copperhill' || to === 'copperhill' ? BRINDLEWICK_COPPERHILL_ROAD : 0)
    : BRINDLEWICK_COPPERHILL_ROAD;
  return 15 + Math.ceil(road / 4);
}

/** Hire a horse only between previously visited stables, with the fare in the pack. */
export function ridePost(g: Game, from: StableId, to: StableId) {
  if (g.travel || g.player.curHp <= 0) { g.message('You cannot ride just now.', 'warn'); return; }
  if (g.map.id !== 'mainland' || from === to || !g.player.flags[stableFlag(from)] || !g.player.flags[stableFlag(to)]) {
    g.message('You must reach both stables on foot before hiring a horse.', 'warn'); return;
  }
  if (g.player.combatTarget || g.tickCount - g.player.lastCombatTick < 10 || g.npcs.some((n) => !n.dead && n.target === g.player)) {
    g.message('The horses will not leave while you are in a fight.', 'warn'); return;
  }
  if (g.owned('sealed_parcel')) { g.message('The sealed parcel must travel by foot, not by horse.', 'warn'); return; }
  const fare = postFare(from, to);
  if (count(g.player.inventory, 'coins') < fare) { g.message(`The ride costs ${fare} coins.`, 'warn'); return; }
  const destination = STABLES[to];
  g.takeItem('coins', fare);
  g.startTravel('mainland', destination.landing.x, destination.landing.y, `You ride the post road to ${destination.name}.`);
}
