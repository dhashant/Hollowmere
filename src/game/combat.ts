import type { Rng } from '../core/rng';

export type MeleeStyle = 'accurate' | 'aggressive' | 'defensive';

/** How a melee hit lands (docs/03 §1.2). */
export type MeleeType = 'point' | 'edge' | 'blunt';
/** Every kind of hit a defence is rated against. */
export type DamageType = MeleeType | 'ranged' | 'magic';
export const DAMAGE_TYPES: DamageType[] = ['point', 'edge', 'blunt', 'ranged', 'magic'];
/** Spell elements: a monster can be weak to one or resist one. */
export type Element = 'gale' | 'tide' | 'stone' | 'ember';
/** What a weakness or resistance names: a damage type or an element. */
export type Affinity = DamageType | Element;

export interface Bonuses {
  atk: number; // melee accuracy
  str: number; // melee strength
  def: number; // defence against all
  rng?: number; // ranged accuracy
  rngStr?: number; // ranged strength (mostly from arrows)
  mag?: number; // magic accuracy
  /** Defence against one type, added to `def` (plate turns an edge, not a blunt blow). */
  defT?: Partial<Record<DamageType, number>>;
}

export const ZERO_BONUSES: Bonuses = { atk: 0, str: 0, def: 0, rng: 0, rngStr: 0, mag: 0 };

export function addBonuses(a: Bonuses, b: Partial<Bonuses>): Bonuses {
  const out: Bonuses = {
    atk: a.atk + (b.atk ?? 0), str: a.str + (b.str ?? 0), def: a.def + (b.def ?? 0),
    rng: (a.rng ?? 0) + (b.rng ?? 0), rngStr: (a.rngStr ?? 0) + (b.rngStr ?? 0), mag: (a.mag ?? 0) + (b.mag ?? 0),
  };
  if (a.defT || b.defT) {
    out.defT = {};
    for (const t of DAMAGE_TYPES) {
      const v = (a.defT?.[t] ?? 0) + (b.defT?.[t] ?? 0);
      if (v) out.defT[t] = v;
    }
  }
  return out;
}

/** The defence bonus against one type of hit. */
export function defenceFor(b: Bonuses, type: DamageType): number {
  return b.def + (b.defT?.[type] ?? 0);
}

/** The weakest of the five defences: what a hit to a weakness meets. */
export function lowestDefence(b: Bonuses): number {
  return Math.min(...DAMAGE_TYPES.map((t) => defenceFor(b, t)));
}

export type AttackMode = 'melee' | 'ranged' | 'magic';

/** Effective level = base level + style bonus + 8. */
export function effective(level: number, styleBonus: number): number {
  return level + styleBonus + 8;
}

export function attackRoll(effAtk: number, atkBonus: number): number {
  return effAtk * (atkBonus + 64);
}

export function defenceRoll(effDef: number, defBonus: number): number {
  return effDef * (defBonus + 64);
}

export function hitChance(att: number, def: number): number {
  return att > def ? 1 - (def + 2) / (2 * (att + 1)) : att / (2 * (def + 1));
}

export function maxHit(effStr: number, strBonus: number): number {
  return Math.floor(0.5 + (effStr * (strBonus + 64)) / 640);
}

export interface Combatant {
  atkLevel: number;
  strLevel: number;
  defLevel: number;
  bonuses: Bonuses;
  style?: MeleeStyle;
  /** The type of hit this combatant deals (melee: from the weapon and style; default blunt, a fist). */
  type?: DamageType;
  /** What else the hit counts as for weaknesses: a sling stone is ranged but also blunt. */
  also?: Affinity;
  /** Takes the lowest defence from a hit of this type or element. */
  weakness?: Affinity;
  /** Hits of this type or element do half damage. */
  resist?: Affinity;
  /** Share of the target's positive defence bonus that this attacker's hits ignore (flails). */
  pierce?: number;
}

/** Whether a hit of `type` (counting `also`) finds the target's weakness or resistance. */
export function affinity(a: { type?: DamageType; also?: Affinity }, d: Combatant): 'weak' | 'resist' | null {
  const t = a.type ?? 'blunt';
  if (d.weakness && (d.weakness === t || d.weakness === a.also)) return 'weak';
  if (d.resist && (d.resist === t || d.resist === a.also)) return 'resist';
  return null;
}

/** The defence bonus the target puts up against this attacker's hit. */
export function defenceAgainst(a: { type?: DamageType; also?: Affinity; pierce?: number }, d: Combatant): number {
  const type = a.type ?? 'blunt';
  let b = affinity(a, d) === 'weak' ? lowestDefence(d.bonuses) : defenceFor(d.bonuses, type);
  if (a.pierce && b > 0) b = Math.round(b * (1 - a.pierce));
  return b;
}

const STYLE_BONUS: Record<MeleeStyle, { atk: number; str: number; def: number }> = {
  accurate: { atk: 3, str: 0, def: 0 },
  aggressive: { atk: 0, str: 3, def: 0 },
  defensive: { atk: 0, str: 0, def: 3 },
};

export function styleBonus(style: MeleeStyle | undefined) {
  return style ? STYLE_BONUS[style] : { atk: 0, str: 0, def: 0 };
}

/** A hit to a weakness: about 25% harder, and always at least one more. */
export const weakMax = (max: number) => max + Math.max(1, Math.floor(max * 0.25));

/** The max hit after the target's weakness (harder) or resistance (half). */
const resisted = (max: number, a: { type?: DamageType; also?: Affinity }, d: Combatant) => {
  const f = affinity(a, d);
  return f === 'weak' ? weakMax(max) : f === 'resist' ? Math.floor(max / 2) : max;
};

export function meleeMaxHit(a: Combatant, d?: Combatant): number {
  const max = maxHit(effective(a.strLevel, styleBonus(a.style).str), a.bonuses.str);
  return d ? resisted(max, a, d) : max;
}

export function meleeHitChance(a: Combatant, d: Combatant): number {
  const att = attackRoll(effective(a.atkLevel, styleBonus(a.style).atk), a.bonuses.atk);
  const def = defenceRoll(effective(d.defLevel, styleBonus(d.style).def), defenceAgainst(a, d));
  return hitChance(att, def);
}

/** Resolve one melee swing. Returns damage (0 = miss or zero roll). */
export function rollMelee(a: Combatant, d: Combatant, rng: Rng): number {
  if (rng() >= meleeHitChance(a, d)) return 0;
  return Math.floor(rng() * (meleeMaxHit(a, d) + 1));
}

/** Average damage a tick: hit chance × average hit ÷ attack speed. For balance checks and tests. */
export function meleeDps(a: Combatant, d: Combatant, speed: number): number {
  return (meleeHitChance(a, d) * meleeMaxHit(a, d)) / 2 / speed;
}

/** What a ranged shot is, for defences and weaknesses: a sling stone also counts as blunt. */
export interface Shot { type: 'ranged'; also?: Affinity }

export function rangedHitChance(rangedLevel: number, b: Bonuses, d: Combatant, shot: Shot = { type: 'ranged' }): number {
  const att = attackRoll(effective(rangedLevel, 0), b.rng ?? 0);
  const def = defenceRoll(effective(d.defLevel, styleBonus(d.style).def), defenceAgainst(shot, d));
  return hitChance(att, def);
}

/** One bow or sling shot: accuracy and power both come from the Ranged level, power mostly from the ammo. */
export function rollRanged(rangedLevel: number, b: Bonuses, d: Combatant, rng: Rng, shot: Shot = { type: 'ranged' }): number {
  if (rng() >= rangedHitChance(rangedLevel, b, d, shot)) return 0;
  return Math.floor(rng() * (resisted(maxHit(effective(rangedLevel, 0), b.rngStr ?? 0), shot, d) + 1));
}

/**
 * The most a spell can hit this target: about 25% more on a weakness (its element, or magic), half
 * on a resistance. `scale` is the caster's own factor (a wand's quicker, weaker casts).
 */
export function spellMaxHit(spellMax: number, element: Element | undefined, d: Combatant, scale = 1): number {
  return resisted(Math.max(1, Math.floor(spellMax * scale)), { type: 'magic', also: element }, d);
}

/** One spell: accuracy from the Magic level; the spell sets the max hit. */
export function rollMagic(magicLevel: number, b: Bonuses, spellMax: number, d: Combatant, rng: Rng, element?: Element, scale = 1): number {
  const att = attackRoll(effective(magicLevel, 0), b.mag ?? 0);
  const def = defenceRoll(effective(d.defLevel, 0), defenceAgainst({ type: 'magic', also: element }, d));
  if (rng() >= hitChance(att, def)) return -1; // splash
  return Math.floor(rng() * (spellMaxHit(spellMax, element, d, scale) + 1));
}

/** XP awarded per point of damage dealt with melee. */
export function meleeXp(style: MeleeStyle, damage: number): Partial<Record<'attack' | 'strength' | 'defence' | 'vitality', number>> {
  const main = damage * 4;
  const vit = Math.round(damage * 1.33 * 10) / 10;
  if (style === 'accurate') return { attack: main, vitality: vit };
  if (style === 'aggressive') return { strength: main, vitality: vit };
  return { defence: main, vitality: vit };
}
