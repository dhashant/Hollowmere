import { OBJECTS } from '../../data/objects';
import type { Npc, WorldObject } from '../entities';
import { chebyshev } from '../pathfinding';
import type { Game } from '../game';

/** A goblin this close to a gong, fighting you, rings it. */
export const GONG_REACH = 6;
/** Every goblin this close to the gong comes running (the war-band's `chaseRange` is long enough to keep after you). */
export const GONG_CALL = 14;
/** Ticks before a gong can ring again. */
export const GONG_COOLDOWN = 60;

/** The goblins of the Warren (not the boss: he has his own horn). */
export const isWarrenGoblin = (n: Npc) => n.def.family === 'goblinkin' && n.def.id.startsWith('goblin') && !n.def.boss;

/** Alarm gongs (docs/04: "alarm gongs summon packs if seen"): a goblin fighting you beside one rings it. */
export function tickGongs(game: Game) {
  if (game.map.id !== 'warren' || game.tickCount % 2) return;
  for (const o of game.world.objects.values()) {
    if (o.def.id !== 'alarm_gong' || (o.rungAt !== undefined && game.tickCount - o.rungAt < GONG_COOLDOWN)) continue;
    const ringer = game.npcs.find((n) => !n.dead && isWarrenGoblin(n) && n.target === game.player && chebyshev(n, o) <= GONG_REACH);
    if (!ringer) continue;
    o.rungAt = game.tickCount;
    let answered = 0;
    for (const n of game.npcs) {
      if (n.dead || n.target || !isWarrenGoblin(n) || chebyshev(n, o) > GONG_CALL || chebyshev(n, game.player) > (n.def.combat?.chaseRange ?? 0)) continue;
      n.target = game.player;
      answered++;
    }
    game.message(answered ? 'A gong clangs through the Warren, and goblins come running!' : 'A gong clangs through the Warren.', 'warn');
  }
}

/** Quietly stop a gong ringing (for good): it can't be rung again. */
export function muffleGong(game: Game, o: WorldObject) {
  o.def = OBJECTS.alarm_gong_muffled;
  game.message('You pack the gong’s edge with rag. It will only thud now.');
  game.touch();
}
