import { FAMILIES, PATHS, SHARDS, shardOfFamily, shardPassive, type Path } from '../../data/shards';
import { item } from '../../data/items';
import type { Npc } from '../entities';
import type { Stack } from '../inventory';
import type { Game } from '../game';

/**
 * Shards and Paths (docs/07 §1, docs/03 §3): the Path chosen at a Shard, what it gives and what it
 * changes about a boss's drops. Phase 1 has Shard I (Old Gnarl).
 */

/** What a Shard's Path passives add up to for this player. */
export const passives = (game: Game) => shardPassive(game.player.paths);

/** Choose what to do with a Shard. Done once: a Path is kept. */
export function choosePath(game: Game, shard: number, path: Path) {
  const p = game.player;
  if (p.paths[shard] || !SHARDS[shard]) return;
  p.paths[shard] = path;
  p.curHp = Math.min(p.curHp, p.maxHp);
  game.message(`${SHARDS[shard].name}: you chose to ${PATHS[path].name}. ${SHARDS[shard].passiveText[path]}.`, 'quest');
  game.touch();
}

/** A hit's damage after the Shard passives (Draw adds a share; the odd point is rolled, so +3% still counts on small hits). */
export function boostDamage(game: Game, dmg: number): number {
  const m = passives(game).damage;
  if (m <= 0 || dmg <= 0) return dmg;
  const x = dmg * (1 + m);
  return Math.floor(x) + (game.rng() < x - Math.floor(x) ? 1 : 0);
}

/** A drop table's family id (a bow or set piece that has Path variants) becomes the variant of the Path chosen at its Shard; none before one is chosen. */
export function resolveDrop(game: Game, id: string): string | null {
  const fam = FAMILIES[id];
  if (!fam) return id;
  const shard = shardOfFamily(id);
  const path = shard === undefined ? undefined : game.player.paths[shard];
  return path ? fam[path] : null;
}

/**
 * A Shard boss's set piece (docs/03 §3): only after its Shard was dealt with (the story kill never
 * drops one), 1 in `chance` a kill, from the pieces you have not found; a long miss streak makes the
 * next kill certain.
 */
export function shardSetDrop(game: Game, n: Npc): Stack[] {
  const shard = n.def.shard;
  const def = shard ? SHARDS[shard] : undefined;
  const path = shard ? game.player.paths[shard] : undefined;
  if (!shard || !def || !path || n.summoned) return [];
  const p = game.player;
  const missing = def.set.pieces.map((f) => resolveDrop(game, f)!).filter((id) => !p.collectionLog[id]);
  if (!missing.length) return [];
  const misses = p.shardMisses[shard] ?? 0;
  if (misses + 1 < def.set.pity && game.rng() >= 1 / def.set.chance) { p.shardMisses[shard] = misses + 1; return []; }
  p.shardMisses[shard] = 0;
  return [{ id: missing[Math.floor(game.rng() * missing.length)], qty: 1 }];
}

/** The food a worn Mend piece adds to, plus the Shard passive: what a portion heals. */
export function foodHeal(game: Game, heals: number): number {
  let bonus = passives(game).food;
  for (const id of Object.values(game.player.equipment)) bonus += (id && item(id).equip?.foodBoost) || 0;
  if (bonus <= 0) return heals;
  const x = heals * (1 + bonus); // the odd point is rolled, so a small bonus still counts over a stack of food
  return Math.floor(x) + (game.rng() < x - Math.floor(x) ? 1 : 0);
}

/** Each tick: worn Shard gear that drinks from you (Rotwood Bow: a hit point every so often, never the last one), and poison on creatures. */
export function tickShards(game: Game) {
  const p = game.player;
  for (const n of game.npcs) {
    if (n.poisoned > 0 && !n.dead) {
      n.poisoned--;
      if (n.poisoned % 3 === 0) { game.hit(n, 1); if (n.curHp <= 0) game.killNpc(n, 'ranged'); }
    }
  }
  for (const id of Object.values(p.equipment)) {
    const every = id ? item(id).equip?.selfDrain : undefined;
    if (every && game.tickCount % every === 0 && p.curHp > 1) { p.curHp--; game.touch(); }
  }
}
