import type { PlayerAction } from '../entities';
import { add, hasRoomFor } from '../inventory';
import { canStep, chebyshev, findPath, neighbours4, neighbours8, type Pt } from '../pathfinding';
import { GLYPH_REACH } from './shared';
import type { Game } from '../game';

/** Walk to a tile (clears any current action). */
export function walkTo(game: Game, x: number, y: number) {
  if (game.travel) return;
  const p = game.player;
  game.cancelActions();
  const path = findPath(game.world.walkable, p, [{ x, y }], { closestFallback: true, target: { x, y } });
  p.path = path ?? [];
  p.destination = { x, y };
}

export function interact(game: Game, action: PlayerAction) {
  if (game.travel) return;
  game.cancelActions();
  game.player.action = action;
  game.player.destination = null;
}

/**
 * What the action button would do right now: the nearest interactable thing, preferring the
 * tile the player is facing. Ground items under the player come first.
 */
export function contextAction(game: Game): { label: string; action: PlayerAction } | null {
  const p = game.player;
  const under = game.groundItems.find((g) => g.x === p.x && g.y === p.y);
  if (under) return { label: 'Take', action: { type: 'pickup', gi: under } };
  const f = { down: [0, 1], up: [0, -1], left: [-1, 0], right: [1, 0] }[p.facing];
  const tiles = [{ x: p.x + f[0], y: p.y + f[1] }, ...neighbours8(p)];
  for (const t of tiles) {
    const n = game.npcs.find((m) => !m.dead && m.x === t.x && m.y === t.y);
    if (n) {
      if (n.def.combat) return { label: 'Attack', action: { type: 'npc', npc: n, option: 'Attack' } };
      if (n.def.dialogue) return { label: 'Talk', action: { type: 'npc', npc: n, option: 'Talk-to' } };
    }
    const o = game.world.objectAt(t.x, t.y);
    if (o?.def.actions.length) return { label: o.def.actions[0].split(' ')[0], action: { type: 'object', obj: o, option: o.def.actions[0] } };
    const gi = game.groundItems.find((g) => g.x === t.x && g.y === t.y);
    if (gi) return { label: 'Take', action: { type: 'pickup', gi } };
  }
  return null;
}

export function cancelActions(game: Game) {
  const p = game.player;
  p.action = null;
  p.activity = null;
  p.combatTarget = null;
  p.path = [];
  if (game.dialogue) game.dialogue.npc.talkingUntil = game.tickCount + 3; // free the NPC to wander again
  game.dialogue = null;
  game.finishTalks();
  game.bankOpen = false;
  game.shopOpen = null;
  game.choice = null;
}

/**
 * Where the player will stand after the next tick, if they are moving: the same steps
 * `processPlayer` would take (a held or tapped direction, or the path; two at a run), without
 * taking them. Null when standing still or stunned. Shown as the "moving to" tile in boss fights.
 */
export function nextTile(game: Game): Pt | null {
  const p = game.player;
  if (game.tickCount + 1 < p.stunnedUntil) return null;
  const run = p.running && p.runEnergy > 0;
  const dir = p.heldDir ?? (p.tapDir && !p.action && !p.path.length ? p.tapDir : null);
  let x = p.x, y = p.y;
  if (dir) {
    for (let i = 0; i < (run ? 2 : 1); i++) {
      const tries = !(dir.dx && dir.dy) ? [[dir.dx, dir.dy]]
        : dir.slideY ? [[dir.dx, dir.dy], [0, dir.dy], [dir.dx, 0]] : [[dir.dx, dir.dy], [dir.dx, 0], [0, dir.dy]];
      const ok = tries.find(([dx, dy]) => canStep(game.world.walkable, x, y, dx, dy));
      if (!ok) break;
      x += ok[0]; y += ok[1];
    }
  } else {
    const steps = run && p.path.length > 1 ? 2 : 1;
    for (let i = 0; i < steps && i < p.path.length; i++) {
      const next = p.path[i];
      if (!canStep(game.world.walkable, x, y, next.x - x, next.y - y)) break;
      x = next.x; y = next.y;
    }
  }
  return x === p.x && y === p.y ? null : { x, y };
}

export function moveAlongPath(game: Game) {
  const p = game.player;
  const steps = p.running && p.runEnergy > 0 && p.path.length > 1 ? 2 : 1;
  let moved = 0;
  for (let i = 0; i < steps && p.path.length; i++) {
    const next = p.path[0];
    if (!canStep(game.world.walkable, p.x, p.y, next.x - p.x, next.y - p.y)) { p.path = []; break; }
    p.path.shift();
    p.stepTo(next.x, next.y);
    moved++;
  }
  if (moved === 2) p.runEnergy = Math.max(0, p.runEnergy - 0.8);
  if (p.runEnergy <= 0 && p.running) { p.running = false; game.touch(); }
  if (!p.path.length) p.destination = null;
  return moved > 0;
}

/**
 * Joystick / keyboard: start, change or release a held direction. A quick flick (pressed and let
 * go before the next tick) still takes its one step, unless `flick` is false (the stick was
 * dropped, not let go: the app went to the background, or the stick hid).
 */
export function setHeldDirection(game: Game, dir: { dx: number; dy: number; slideY?: boolean } | null, flick = true) {
  const p = game.player;
  if (dir && !p.heldDir) game.cancelActions();
  p.tapDir = flick && !dir && p.heldDir && !p.heldUsed ? p.heldDir : null;
  if (dir && (!p.heldDir || dir.dx !== p.heldDir.dx || dir.dy !== p.heldDir.dy)) p.heldUsed = false;
  p.heldDir = dir;
  if (dir) p.destination = null;
}

/** Step toward the held direction, sliding along walls when a diagonal is blocked. */
export function moveHeld(game: Game, d: { dx: number; dy: number; slideY?: boolean }) {
  const p = game.player;
  p.heldUsed = true;
  const steps = p.running && p.runEnergy > 0 ? 2 : 1;
  let moved = 0;
  for (let i = 0; i < steps; i++) {
    const tries = !(d.dx && d.dy) ? [[d.dx, d.dy]]
      : d.slideY ? [[d.dx, d.dy], [0, d.dy], [d.dx, 0]] : [[d.dx, d.dy], [d.dx, 0], [0, d.dy]];
    const ok = tries.find(([dx, dy]) => canStep(game.world.walkable, p.x, p.y, dx, dy));
    if (!ok) { p.face({ x: p.x + d.dx, y: p.y + d.dy }); break; }
    p.stepTo(p.x + ok[0], p.y + ok[1]);
    moved++;
  }
  if (moved === 2) p.runEnergy = Math.max(0, p.runEnergy - 0.8);
  if (p.runEnergy <= 0 && p.running) { p.running = false; game.touch(); }
}

export function processPlayer(game: Game) {
  const p = game.player;
  const runningNow = p.running && (p.path.length > 1 || !!p.heldDir);
  // Lamp Roads: Ness's lamplighter breathing, run energy comes back half as fast again.
  if (!runningNow) p.runEnergy = Math.min(100, p.runEnergy + (game.questStage('lamp_roads') >= 100 ? 0.525 : 0.35));
  if (game.tickCount < p.stunnedUntil) return;

  if (p.heldDir) { game.moveHeld(p.heldDir); return; }
  if (p.tapDir) {
    const d = p.tapDir;
    p.tapDir = null;
    if (!p.action && !p.path.length) { game.moveHeld(d); return; }
  }

  const a = p.action;
  if (a) {
    if ((a.type === 'npc' || a.type === 'use-on-npc') && a.npc.dead) { p.action = null; }
    else {
      const reached = game.reached(a);
      if (!reached) {
        game.pathToward(a);
        game.moveAlongPath();
      }
      if (reached || game.reached(a)) {
        p.path = [];
        p.action = null;
        game.performAction(a);
      }
    }
  } else if (p.path.length) {
    game.moveAlongPath();
  }

  if (p.combatTarget) game.processPlayerCombat();
  if (p.activity) game.processActivity();
}

export function actionTarget(_game: Game, a: PlayerAction): Pt {
  if (a.type === 'npc' || a.type === 'use-on-npc') return a.npc;
  if (a.type === 'pickup') return a.gi;
  return a.obj;
}

export function reached(game: Game, a: PlayerAction): boolean {
  const p = game.player;
  if (a.type === 'pickup') return p.x === a.gi.x && p.y === a.gi.y;
  if (a.type === 'npc' && a.option === 'Attack') return game.inAttackRange(a.npc);
  // A glyph is thrown, so it works from a few tiles off (a frog that hops away can still be caught).
  if (a.type === 'use-on-npc' && a.itemId.endsWith('_glyph')) return chebyshev(p, a.npc) <= GLYPH_REACH && game.lineOfSight(p, a.npc);
  // Objects and conversations work from any of the 8 surrounding tiles.
  return chebyshev(p, game.actionTarget(a)) === 1;
}

export function pathToward(game: Game, a: PlayerAction) {
  const p = game.player;
  const t = game.actionTarget(a);
  let goals: Pt[];
  if (a.type === 'pickup') goals = [t];
  else if (a.type === 'npc' && a.option === 'Attack') goals = neighbours4(t).filter((g) => game.world.walkable(g.x, g.y));
  else goals = neighbours8(t).filter((g) => game.world.walkable(g.x, g.y));
  const last = p.path[p.path.length - 1];
  if (last && goals.some((g) => g.x === last.x && g.y === last.y)) return; // existing path still good
  p.path = findPath(game.world.walkable, p, goals, { target: t }) ?? [];
  if (!p.path.length && !game.reached(a)) {
    game.message("I can't reach that.", 'warn');
    p.action = null;
  }
}

export function performAction(game: Game, a: PlayerAction) {
  const p = game.player;
  if (a.type === 'pickup') {
    if (!game.groundItems.includes(a.gi)) return;
    if (!hasRoomFor(p.inventory, a.gi.id, a.gi.qty)) { game.message("You don't have enough inventory space.", 'warn'); return; }
    add(p.inventory, a.gi.id, a.gi.qty);
    game.groundItems = game.groundItems.filter((g) => g !== a.gi);
    game.touch();
    return;
  }
  if (a.type === 'use-on-npc') {
    p.face(a.npc);
    game.useItemOnNpc(a.itemId, a.npc);
    return;
  }
  if (a.type === 'npc') {
    p.face(a.npc);
    if (a.option === 'Talk-to') game.startDialogue(a.npc);
    else if (a.option === 'Pickpocket') game.pickpocket(a.npc);
    else if (a.option === 'Trade') game.openShop(a.npc.def.shop ?? '');
    else game.startCombat(a.npc);
    return;
  }
  p.face(a.obj);
  if (a.type === 'use-on-object') { game.useItemOnObject(a.itemId, a.obj); return; }
  game.objectOption(a.obj, a.option);
}
