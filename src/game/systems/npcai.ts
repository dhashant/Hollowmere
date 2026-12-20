import type { RouteStop } from '../../data/maps/builder';
import { rollMagic, rollMelee, rollRanged } from '../combat';
import { STAFF_PARRY } from '../../data/weapons';
import type { Npc } from '../entities';
import { chebyshev, findPath, isCardinalAdjacent, neighbours4, type Pt } from '../pathfinding';
import { NPC_LEASH, CHASE_RANGE, BOSS_CHASE_RANGE, PACK_CALL_MAX, PACK_CALL_RANGE } from './shared';
import type { Game } from '../game';

export function occupied(game: Game, x: number, y: number, self: Npc) {
  if (game.player.x === x && game.player.y === y) return true;
  return game.npcs.some((o) => o !== self && !o.dead && o.x === x && o.y === y);
}

export function npcStep(game: Game, n: Npc, toward: Pt) {
  let best: Pt | null = null;
  let bestD = Math.abs(n.x - toward.x) + Math.abs(n.y - toward.y);
  for (const g of neighbours4(n)) {
    if (!game.world.walkable(g.x, g.y) || game.occupied(g.x, g.y, n) || !game.withinWanderArea(n, g.x, g.y)) continue;
    const d = Math.abs(g.x - toward.x) + Math.abs(g.y - toward.y);
    if (d < bestD) { bestD = d; best = g; }
  }
  if (best) n.stepTo(best.x, best.y);
}

export function withinWanderArea(_game: Game, n: Npc, x: number, y: number) {
  const a = n.wanderArea;
  return !a || (x >= a.x && y >= a.y && x < a.x + a.w && y < a.y + a.h);
}

export function alertPack(game: Game, n: Npc) {
  if (!n.packId) return;
  // Only the nearest couple of packmates close by answer the call, so a field of rats isn't one big fight.
  const near = game.npcs
    .filter((a) => a !== n && !a.dead && !a.target && a.packId === n.packId && chebyshev(a, n) <= PACK_CALL_RANGE && game.lineOfSight(a, game.player))
    .sort((a, b) => chebyshev(a, n) - chebyshev(b, n));
  for (const ally of near.slice(0, PACK_CALL_MAX)) ally.target = game.player;
}

/**
 * A townsperson's routine (docs/10 §4.3): walk to the next stop, stay a while milling about it,
 * then set off for the one after. The way is worked out once a leg, and again if they're pushed
 * off it. Uses the ambient random numbers, so the game's own are untouched.
 */
export function followRoute(game: Game, n: Npc, route: RouteStop[]) {
  const stop = route[n.leg];
  if (n.waitUntil) {
    if (game.tickCount >= n.waitUntil) {
      n.leg = (n.leg + 1) % route.length;
      n.waitUntil = 0;
      n.walk = [];
      n.carry = route[n.leg].carry;
    } else if (game.ambientRng() < 0.06) { // milling about: a step to a free tile beside the stop
      const g = neighbours4(n)[Math.floor(game.ambientRng() * 4)];
      if (chebyshev(g, stop) <= 1 && game.world.walkable(g.x, g.y) && !game.occupied(g.x, g.y, n)) n.stepTo(g.x, g.y);
    }
    return;
  }
  const arrive = () => { n.waitUntil = game.tickCount + stop.wait; n.carry = undefined; n.walk = []; n.onWay = false; }; // and put it down
  if (n.x === stop.x && n.y === stop.y) { arrive(); return; }
  const next = n.walk[0];
  if (!next) {
    // A way runs out short of its stop only when the stop is taken or out of reach: stay here this round.
    if (n.onWay) { n.onWay = false; arrive(); return; }
    n.walk = findPath(game.world.walkable, n, [stop], { maxNodes: 12000, closestFallback: true }) ?? [];
    n.onWay = true;
    return;
  }
  if (chebyshev(next, n) !== 1) { n.walk = []; n.onWay = false; return; } // pushed off the way: find it again next tick
  if (game.occupied(next.x, next.y, n)) {
    // Someone's in the way. At the stop itself, this will do; otherwise now and then look for a
    // short way round them (a small search, so a crowd never costs much).
    if (next.x === stop.x && next.y === stop.y) { arrive(); return; }
    if (game.ambientRng() < 0.35) {
      const free = (x: number, y: number) => game.world.walkable(x, y) && !game.occupied(x, y, n);
      const round = findPath(free, n, [n.walk[Math.min(4, n.walk.length - 1)]], { maxNodes: 300 });
      if (round) n.walk = [...round, ...n.walk.slice(Math.min(4, n.walk.length - 1) + 1)];
    }
    return;
  }
  n.walk.shift();
  n.stepTo(next.x, next.y);
}

/**
 * Now and then a townsperson near the player says one of their lines in a bubble (docs/10 §4.3).
 * One bubble at a time, so the street never becomes a wall of text.
 */
export function chatter(game: Game) {
  const p = game.player, t = game.tickCount;
  if (game.npcs.some((n) => n.say && t < n.say.until)) return;
  for (const n of game.npcs) {
    const lines = n.def.chatter;
    if (!lines || n.dead || n.talkingUntil > t || t < n.chatAt || chebyshev(n, p) > 7) continue;
    if (game.ambientRng() >= 0.02) continue;
    n.say = { text: lines[Math.floor(game.ambientRng() * lines.length)], until: t + 5 };
    n.chatAt = t + 60 + Math.floor(game.ambientRng() * 80);
    return;
  }
}

export function processNpc(game: Game, n: Npc) {
  // curHp can reach 0 a tick before death: an arrow or spell has reserved the killing blow but not landed yet.
  if (n.dead || n.curHp <= 0) return;
  const c = n.def.combat;
  const p = game.player;
  if (n.talkingUntil > game.tickCount) return;

  if (n.boss && !n.target) game.resetBoss(n); // the player left or fell: the fight starts over

  if (c && n.target) {
    game.recordCreatureSeen(n);
    const chase = c.chaseRange ?? (n.def.boss ? BOSS_CHASE_RANGE : CHASE_RANGE);
    if (chebyshev(n, n.spawn) > NPC_LEASH || chebyshev(n, p) > chase || p.curHp <= 0) { n.target = null; if (n.boss) game.resetBoss(n); return; }
    if (n.def.boss && game.bossTick(n)) return;
    if (n.staggeredUntil > game.tickCount) return;
    const mode = c.mode ?? 'melee';
    const range = mode === 'melee' ? 1 : Math.max(1, c.range ?? 5);
    const distance = chebyshev(n, p);
    const canAttack = mode === 'melee'
      ? isCardinalAdjacent(n, p)
      : distance > 0 && distance <= range && game.lineOfSight(n, p);
    if (!canAttack) {
      game.npcStep(n, p);
      return;
    }
    n.face(p);
    if (n.attackCooldown > 0) return;
    n.attackCooldown = c.speed;
    n.lastAttackTick = game.tickCount;
    p.lastCombatTick = n.lastCombatTick = game.tickCount;
    if (mode === 'ranged') {
      const dmg = rollRanged(c.atk, c.bonuses, game.playerCombatant(), game.rng);
      game.launchAtPlayer(n, dmg, mode, 'arrow', '#c8a878');
    } else if (mode === 'magic') {
      const colors: Record<string, string> = { gale: '#d8f0ff', tide: '#5ab0f0', stone: '#b8a888', ember: '#f08a3a' };
      const dmg = Math.max(0, rollMagic(c.atk, c.bonuses, c.maxHit ?? c.str, game.playerCombatant(), game.rng, c.element));
      game.launchAtPlayer(n, dmg, mode, 'spell', colors[c.element ?? ''] ?? '#d8c8f0');
    } else {
      let dmg = Math.min(p.curHp, rollMelee(game.npcCombatant(n), game.playerCombatant(), game.rng));
      // A quarterstaff turns aside one melee hit in five: it lands at half.
      if (dmg > 0 && game.weaponFamily === 'quarterstaff' && game.rng() < STAFF_PARRY) dmg = Math.floor(dmg / 2);
      game.hit(p, dmg);
      if (p.curHp <= 0) game.playerDeath();
    }
    game.touch();
    if (!p.combatTarget && !p.action && !p.path.length && p.autoRetaliate) p.combatTarget = n;
    return;
  }

  if (c?.aggressive && chebyshev(n, p) <= (c.aggroRange ?? 3) && (n.def.boss || game.combatLevel <= c.level * 2 + 1) && p.curHp > 0 && !(!n.def.boss && game.kin(n))) {
    n.target = p;
    game.alertPack(n);
    return;
  }

  if (n.heldUntil > game.tickCount) return; // bound by a glyph
  // A creature that won't be caught: hop to the free tile furthest from the player, most ticks.
  if (n.def.flee && chebyshev(n, p) <= n.def.flee) {
    if (game.rng() < 0.7) {
      const far = neighbours4(n).filter((q) => game.world.walkable(q.x, q.y) && !game.occupied(q.x, q.y, n) && game.withinWanderArea(n, q.x, q.y) && chebyshev(q, n.spawn) <= (n.def.wander ?? 0))
        .sort((a, b) => chebyshev(b, p) - chebyshev(a, p))[0];
      if (far && chebyshev(far, p) > chebyshev(n, p)) n.stepTo(far.x, far.y);
    }
    return;
  }
  if (n.route) { game.followRoute(n, n.route); return; }
  // Idle: drift back toward spawn if far, otherwise wander.
  const wander = n.def.wander ?? 0;
  if (chebyshev(n, n.spawn) > wander + 1 || !game.withinWanderArea(n, n.x, n.y)) { game.npcStep(n, n.spawn); return; }
  if (wander > 0 && game.rng() < 0.12) {
    const dirs = neighbours4(n);
    const g = dirs[Math.floor(game.rng() * 4)];
    if (chebyshev(g, n.spawn) <= wander && game.world.walkable(g.x, g.y) && !game.occupied(g.x, g.y, n) && game.withinWanderArea(n, g.x, g.y)) n.stepTo(g.x, g.y);
  }
}
