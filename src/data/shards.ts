/*
 * The Shards and the Paths (docs/07 §1, docs/03 §3). The Choirglass broke into seven Shards. Each
 * time one is recovered the player chooses what to do with it: Draw it, Seal it or Mend with it.
 * The Path chosen at a Shard decides which variant of that Shard boss's unique and set drops, and
 * gives a passive. Phase 1 holds Shard I (Old Gnarl); the rest arrive with their bosses.
 */

export type Path = 'draw' | 'seal' | 'mend';
export const PATH_IDS: Path[] = ['draw', 'seal', 'mend'];

export interface PathInfo {
  name: string;
  /** The Path's mark in text (the character screen's three-pointed star). */
  glyph: string;
  theme: string;
}

export const PATHS: Record<Path, PathInfo> = {
  draw: { name: 'Draw', glyph: '✦', theme: 'Use the power: hits harder, and pays for it.' },
  seal: { name: 'Seal', glyph: '◆', theme: 'Lock the power away: steady, guarded, hard to hurt.' },
  mend: { name: 'Mend', glyph: '❀', theme: 'Give the power back slowly: healing and sustain.' },
};

/** What a Shard's Path passive does (docs/07 §1, point 2). The three passives of a Shard stack across Shards. */
export interface ShardPassive {
  /** Added to the damage of every hit, as a share (0.03 is +3%). */
  damage?: number;
  /** Taken off maximum HP, as a share. */
  maxHp?: number;
  /** Added to the Defence level in a fight. */
  defence?: number;
  /** Added to what food heals, as a share. */
  food?: number;
}

export interface ShardDef {
  n: number;
  name: string;
  /** The boss whose kill gives the Shard. */
  boss: string;
  /** The set it drops: item families (see `variantId`), one piece picked from those not yet found. */
  set: { name: string; pieces: string[]; chance: number; /** A miss streak after which the next kill is certain. */ pity: number };
  /** The boss's signature weapon family and its drop chance. */
  weapon: { family: string; chance: number };
  passive: Record<Path, ShardPassive>;
  passiveText: Record<Path, string>;
}

export const SHARDS: Record<number, ShardDef> = {
  1: {
    n: 1, name: 'Shard I', boss: 'old_gnarl',
    set: { name: 'Thornheart', pieces: ['thornheart_helm', 'thornheart_body', 'thornheart_legs', 'thornheart_gloves'], chance: 64, pity: 160 },
    weapon: { family: 'gnarlwood_bow', chance: 40 },
    passive: { draw: { damage: 0.03, maxHp: 0.02 }, seal: { defence: 2 }, mend: { food: 0.05 } },
    passiveText: { draw: '+3% damage, −2% maximum HP', seal: '+2 Defence levels', mend: '+5% from food' },
  },
};

/** Item families: one item id per Path. A drop table names the family; the Path chosen at its Shard picks the item. */
export const FAMILIES: Record<string, Record<Path, string>> = {
  gnarlwood_bow: { draw: 'rotwood_bow', seal: 'ironbark_bow', mend: 'greenheart_bow' },
  thornheart_helm: variants('thornheart_helm'),
  thornheart_body: variants('thornheart_body'),
  thornheart_legs: variants('thornheart_legs'),
  thornheart_gloves: variants('thornheart_gloves'),
};

function variants(family: string): Record<Path, string> {
  return { draw: `${family}_draw`, seal: `${family}_seal`, mend: `${family}_mend` };
}

/** The shard a family belongs to. */
export function shardOfFamily(family: string): number | undefined {
  for (const s of Object.values(SHARDS)) if (s.weapon.family === family || s.set.pieces.includes(family)) return s.n;
  return undefined;
}

/** The passives of every Shard the player has dealt with, added up. */
export function shardPassive(paths: Record<number, Path>): Required<ShardPassive> {
  const out = { damage: 0, maxHp: 0, defence: 0, food: 0 };
  for (const [n, path] of Object.entries(paths)) {
    const pass = SHARDS[+n]?.passive[path];
    if (!pass) continue;
    out.damage += pass.damage ?? 0; out.maxHp += pass.maxHp ?? 0; out.defence += pass.defence ?? 0; out.food += pass.food ?? 0;
  }
  return out;
}

/** How many Shards were dealt with in a Path (docs/07 §1: Affinity, 0 to 7). */
export function affinity(paths: Record<number, Path>, path: Path): number {
  return Object.values(paths).filter((p) => p === path).length;
}
