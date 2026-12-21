import type { MapLink } from '../../data/maps/builder';
import { MAP_BUILDERS } from '../../data/maps';
import { type Area, FOG_CELL, SIGHT } from './shared';
import { COLLAPSE_FLAG } from '../../data/regions/mainland/map/quarry';
import { applyFort } from './fort';
import { applyHollow } from './hollow';
import { collapseQuarry } from './objects';
import type { Game } from '../game';

/** A map's state, built on first visit. Null for an unknown id. */
export function areaFor(game: Game, id: string): Area | null {
  let a = game.areas.get(id);
  if (!a && MAP_BUILDERS[id]) { a = game.makeArea(MAP_BUILDERS[id]()); game.areas.set(id, a); }
  return a ?? null;
}

/** Move to another map now (no fade). The player lands on (x, y), or the nearest free tile. */
export function enterMap(game: Game, id: string, x: number, y: number): boolean {
  const a = game.areaFor(id);
  if (!a) return false;
  for (const n of game.npcs) if (n.target === game.player) n.target = null;
  game.cancelActions();
  game.area = a;
  game.travel = null;
  game.projectiles = [];
  game.pendingHits = [];
  let pos = a.world.walkable(x, y) ? { x, y } : a.world.nearestFree(x, y);
  if (!a.world.walkable(pos.x, pos.y)) pos = a.map.playerStart; // nowhere sensible nearby (off the map)
  game.teleport(pos.x, pos.y);
  if (id === 'quarry_depths' && game.player.flags[COLLAPSE_FLAG]) collapseQuarry(game, false); // the fall stays down
  if (id === 'mainland') applyHollow(game); // the roots you cut from the Hollow's mouth stay cut
  if (id === 'hill_fort') applyFort(game); // the gate, the flood and the banner stay as you left them
  game.syncQuestWorld();
  game.mapSeq++;
  game.touch();
  return true;
}

/** Start a trip to another map: it happens next tick, so the screen has time to fade out. */
export function startTravel(game: Game, to: string, x: number, y: number, text?: string) {
  if (game.travel) return;
  if (!game.areas.has(to) && !MAP_BUILDERS[to]) { game.message("That way doesn't lead anywhere yet.", 'warn'); return; }
  game.cancelActions();
  game.travel = { to, x, y, at: game.tickCount + 1 };
  if (text) game.message(text);
  game.touch();
}

/** The link of a kind on a tile of the current map, if any. */
export function linkAt(game: Game, x: number, y: number, kind: MapLink['kind']): MapLink | undefined {
  return game.map.links.find((l) => l.kind === kind && l.x === x && l.y === y);
}

export function teleport(game: Game, x: number, y: number) {
  const p = game.player;
  p.x = p.px = x;
  p.y = p.py = y;
  p.path = [];
  p.action = null;
  p.activity = null;
  p.combatTarget = null;
  p.destination = null;
}

/** Mark the fog cells around the player as seen, on maps with fog. */
export function explore(game: Game) {
  const m = game.map, p = game.player;
  if (!m.fog) return;
  const cw = Math.ceil(m.width / FOG_CELL), ch = Math.ceil(m.height / FOG_CELL);
  let cells = p.explored[m.id];
  if (cells?.length !== cw * ch) { // first visit, or a save packed to a whole number of hex digits
    const fresh = new Uint8Array(cw * ch);
    if (cells) fresh.set(cells.subarray(0, fresh.length));
    cells = p.explored[m.id] = fresh;
  }
  const cx0 = Math.max(0, Math.floor((p.x - SIGHT) / FOG_CELL)), cx1 = Math.min(cw - 1, Math.floor((p.x + SIGHT) / FOG_CELL));
  const cy0 = Math.max(0, Math.floor((p.y - SIGHT) / FOG_CELL)), cy1 = Math.min(ch - 1, Math.floor((p.y + SIGHT) / FOG_CELL));
  for (let cy = cy0; cy <= cy1; cy++) for (let cx = cx0; cx <= cx1; cx++) cells[cy * cw + cx] = 1;
}

/** Whether the whole of a map is charted (no fog): maps without fog, or charted by Fen. */
export function charted(game: Game, mapId = game.map.id) {
  return !game.areaFor(mapId)?.map.fog || !!game.player.flags[`charted_${mapId}`];
}

/** Whether the player has seen this tile of the current map (for the world map's fog). */
export function seen(game: Game, x: number, y: number) {
  if (game.charted()) return true;
  const cells = game.player.explored[game.map.id];
  const cw = Math.ceil(game.map.width / FOG_CELL);
  return !!cells?.[Math.floor(y / FOG_CELL) * cw + Math.floor(x / FOG_CELL)];
}

/** Reaching a map's home area makes it where you respawn. */
export function checkHomeArea(game: Game) {
  const a = game.map.homeArea, p = game.player, flag = `home_${game.map.id}`;
  if (!a || p.flags[flag] || p.x < a.x || p.y < a.y || p.x >= a.x + a.w || p.y >= a.y + a.h) return;
  p.flags[flag] = true;
  game.message(`Welcome to ${a.name}. From now on, if you fall, you'll wake at its chapel.`, 'quest');
}
