import { CRITTERS, type CritterDef } from '../data/critters';
import type { MapData } from '../data/maps/builder';
import type { Rng } from '../core/rng';
import type { Facing } from './entities';
import type { Pt } from './pathfinding';
import type { World } from './world';

/** How far from the player critters still tick (the rest wait), and how many tick at most. */
export const CRITTER_ACTIVE_RANGE = 22;
export const CRITTER_BUDGET = 40;

/** Trees a squirrel can run up. */
const TREES = new Set(['tree', 'oak', 'pine', 'birch', 'apple_tree', 'cherry_tree', 'willow', 'alder', 'hawthorn']);

/**
 * A critter (docs/10 §4.1): moves on the tick like everything else and the renderer smooths it.
 * Not saved; built fresh with the map's area.
 */
export class Critter {
  px: number;
  py: number;
  facing: Facing = 'right';
  /** Off the ground (0 to 1), now and on the tick before, for a smooth take-off and landing. */
  air = 0;
  airPrev = 0;
  pose = 'idle';
  /** The step frame (0 or 1), flipped as it moves or beats its wings. */
  frame: 0 | 1 = 0;
  /** Reacting (fleeing or in flight) until this tick. */
  busyUntil = 0;
  /** Where a flight is headed. */
  target: Pt | null = null;
  /** Up a tree (a squirrel) until this tick. */
  hiddenUntil = 0;
  /** A call (a seal's bark) until this tick. */
  callUntil = 0;
  leader: Critter | null = null;

  constructor(public def: CritterDef, public x: number, public y: number, public home: Pt) {
    this.px = x; this.py = y;
    if ((x * 7 + y * 13) % 3 === 0) this.facing = 'left'; // a mixed flock, not all one way
    if (def.hover) this.air = this.airPrev = 1;
  }

  get hidden() { return this.hiddenUntil > 0; }
}

/** The critters a map's builder placed, ready to tick. Ducklings find their mother. */
export function makeCritters(map: MapData): Critter[] {
  const out = (map.critters ?? []).filter((c) => CRITTERS[c.id]).map((c) => new Critter(CRITTERS[c.id], c.x, c.y, { x: c.x, y: c.y }));
  for (const c of out) {
    if (!c.def.follow) continue;
    let best: Critter | null = null, bd = Infinity;
    for (const o of out) {
      if (o.def.id !== c.def.follow) continue;
      const d = Math.abs(o.x - c.x) + Math.abs(o.y - c.y);
      if (d < bd) { bd = d; best = o; }
    }
    c.leader = best;
  }
  return out;
}

const cheb = (a: Pt, b: Pt) => Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y));

/** Can a critter of this kind stand on (x, y)? */
function canStand(world: World, def: CritterDef, x: number, y: number): boolean {
  if (!world.inBounds(x, y)) return false;
  if (def.medium === 'air') return true;
  if (def.medium === 'water') return world.tile(x, y) === '~' && !world.objectAt(x, y);
  return world.walkable(x, y);
}

function stepTo(c: Critter, x: number, y: number) {
  if (x > c.x) c.facing = 'right'; else if (x < c.x) c.facing = 'left';
  c.x = x; c.y = y;
  c.frame = c.frame ? 0 : 1;
}

/** Steps up to `n` tiles toward (or, with `away`, away from) a point, on tiles it can stand on. */
function run(world: World, c: Critter, to: Pt, n: number, away = false, free = false) {
  for (let i = 0; i < n; i++) {
    let best: Pt | null = null, bd = away ? cheb(c, to) : Infinity;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1]] as const) {
      const q = { x: c.x + dx, y: c.y + dy };
      if (!free && !canStand(world, c.def, q.x, q.y)) continue;
      if (!world.inBounds(q.x, q.y) || cheb(q, c.home) > c.def.range + 6) continue;
      const d = away ? cheb(q, to) : Math.hypot(q.x - to.x, q.y - to.y);
      if (away ? d > bd : d < bd) { bd = d; best = q; }
    }
    if (!best) return;
    stepTo(c, best.x, best.y);
  }
}

/**
 * One tick for the critters near the player: calm ones wander and graze; a scared one flees,
 * takes off or dives up a tree; ducklings keep up with their mother; one standing where the
 * player stands steps aside. Uses its own random numbers, so the game's are untouched.
 */
export function tickCritters(list: Critter[], world: World, player: Pt, tick: number, rng: Rng) {
  const near = list.filter((c) => cheb(c, player) <= CRITTER_ACTIVE_RANGE);
  if (near.length > CRITTER_BUDGET) near.sort((a, b) => cheb(a, player) - cheb(b, player)).length = CRITTER_BUDGET;
  for (const c of near) {
    const d = c.def;
    c.px = c.x; c.py = c.y; c.airPrev = c.air;
    if (c.hiddenUntil) { // up a tree: come back down when the player has gone
      if (tick >= c.hiddenUntil && cheb(c, player) > (d.scare ?? 0)) c.hiddenUntil = 0;
      continue;
    }
    if (d.call && tick >= c.callUntil && rng() < d.call) c.callUntil = tick + 2;
    if (d.hover) { // drifting on the wing, wings always going
      c.frame = c.frame ? 0 : 1;
      if (rng() < d.move) {
        const q = { x: c.x + Math.floor(rng() * 3) - 1, y: c.y + Math.floor(rng() * 3) - 1 };
        if (cheb(q, c.home) <= d.range && world.inBounds(q.x, q.y)) stepTo(c, q.x, q.y);
      }
      continue;
    }
    // in flight: head for the landing spot, then come down
    if (c.target) {
      run(world, c, c.target, d.dash ?? 2, false, true);
      c.frame = c.frame ? 0 : 1;
      if (cheb(c, c.target) === 0) { c.target = null; c.air = 0; c.pose = 'idle'; c.busyUntil = tick + 6; }
      continue;
    }
    const scared = d.scare !== undefined && cheb(c, player) <= d.scare;
    if (scared && d.react === 'fly') {
      // take off, and land somewhere 5 to 9 tiles from home it can stand on
      for (let i = 0; i < 12; i++) {
        const a = rng() * Math.PI * 2, r = 5 + rng() * 4;
        const q = { x: c.home.x + Math.round(Math.cos(a) * r), y: c.home.y + Math.round(Math.sin(a) * r) };
        if (canStand(world, d, q.x, q.y) && cheb(q, player) > (d.scare ?? 0) + 2) { c.target = q; break; }
      }
      if (c.target) { c.air = 1; c.pose = 'fly'; c.home = c.target; run(world, c, c.target, 1, false, true); }
      continue;
    }
    if (scared && d.react === 'hide') {
      let tree: Pt | null = null, bd = 6;
      for (let j = -5; j <= 5; j++) for (let i = -5; i <= 5; i++) {
        const o = world.objectAt(c.x + i, c.y + j);
        if (o && TREES.has(o.def.sprite) && Math.max(Math.abs(i), Math.abs(j)) < bd) { bd = Math.max(Math.abs(i), Math.abs(j)); tree = { x: o.x, y: o.y }; }
      }
      if (tree) {
        run(world, c, tree, d.dash ?? 2);
        if (cheb(c, tree) <= 1) c.hiddenUntil = tick + 25 + Math.floor(rng() * 25);
        continue;
      }
    }
    if (scared && d.react) { // flee (or a squirrel with no tree near)
      c.pose = 'idle';
      run(world, c, player, d.dash ?? 1, true);
      c.busyUntil = tick + 4;
      continue;
    }
    if (c.leader) { // a duckling: keep a tile behind its mother, and not on top of her or a sibling
      if (cheb(c, c.leader) > 1) run(world, c, c.leader, 1);
      else if (near.some((o) => o !== c && o.def.medium === d.medium && o.x === c.x && o.y === c.y)) {
        const [dx, dy] = [[1, 0], [-1, 0], [0, 1], [0, -1]][Math.floor(rng() * 4)];
        if (canStand(world, d, c.x + dx, c.y + dy) && cheb({ x: c.x + dx, y: c.y + dy }, c.leader) <= 1) stepTo(c, c.x + dx, c.y + dy);
      }
      c.pose = d.swimPose && world.tile(c.x, c.y) === '~' ? d.swimPose : 'idle';
      continue;
    }
    // calm: out of the player's way, back toward home if it strayed, else wander and graze
    const blocked = c.x === player.x && c.y === player.y;
    if (blocked || (tick >= c.busyUntil && cheb(c, c.home) > d.range)) run(world, c, blocked ? { x: c.x + (rng() < 0.5 ? 1 : -1), y: c.y } : c.home, 1);
    else if (rng() < d.move) {
      const [dx, dy] = [[1, 0], [-1, 0], [0, 1], [0, -1]][Math.floor(rng() * 4)];
      const q = { x: c.x + dx, y: c.y + dy };
      if (cheb(q, c.home) <= d.range && canStand(world, d, q.x, q.y)) stepTo(c, q.x, q.y);
    }
    const onWater = world.tile(c.x, c.y) === '~';
    c.pose = onWater && d.swimPose ? d.swimPose : d.graze && rng() < d.graze ? 'graze' : d.graze && c.pose === 'graze' && rng() < 0.6 ? 'graze' : 'idle';
    if (d.id === 'rabbit' && c.pose === 'idle' && rng() < 0.2) c.pose = 'sit';
  }
}
