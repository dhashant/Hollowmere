import type { Rng } from '../core/rng';

export type MeleeStyle = 'accurate' | 'aggressive' | 'defensive';

export interface Bonuses {
  atk: number; // melee accuracy
  str: number; // melee strength
  def: number; // defence against all
  rng?: number; // ranged accuracy
  rngStr?: number; // ranged strength (mostly from arrows)
  mag?: number; // magic accuracy
}

export const ZERO_BONUSES: Bonuses = { atk: 0, str: 0, def: 0, rng: 0, rngStr: 0, mag: 0 };

export function addBonuses(a: Bonuses, b: Partial<Bonuses>): Bonuses {
  return {
    atk: a.atk + (b.atk ?? 0), str: a.str + (b.str ?? 0), def: a.def + (b.def ?? 0),
    rng: (a.rng ?? 0) + (b.rng ?? 0), rngStr: (a.rngStr ?? 0) + (b.rngStr ?? 0), mag: (a.mag ?? 0) + (b.mag ?? 0),
  };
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
}

const STYLE_BONUS: Record<MeleeStyle, { atk: number; str: number; def: number }> = {
  accurate: { atk: 3, str: 0, def: 0 },
  aggressive: { atk: 0, str: 3, def: 0 },
  defensive: { atk: 0, str: 0, def: 3 },
};

export function styleBonus(style: MeleeStyle | undefined) {
  return style ? STYLE_BONUS[style] : { atk: 0, str: 0, def: 0 };
}

export function meleeMaxHit(a: Combatant): number {
  return maxHit(effective(a.strLevel, styleBonus(a.style).str), a.bonuses.str);
}

export function meleeHitChance(a: Combatant, d: Combatant): number {
  const att = attackRoll(effective(a.atkLevel, styleBonus(a.style).atk), a.bonuses.atk);
  const def = defenceRoll(effective(d.defLevel, styleBonus(d.style).def), d.bonuses.def);
  return hitChance(att, def);
}

/** Resolve one melee swing. Returns damage (0 = miss or zero roll). */
export function rollMelee(a: Combatant, d: Combatant, rng: Rng): number {
  if (rng() >= meleeHitChance(a, d)) return 0;
  return Math.floor(rng() * (meleeMaxHit(a) + 1));
}

/** One bow shot: accuracy and power both come from the Ranged level, power mostly from the arrows. */
export function rollRanged(rangedLevel: number, b: Bonuses, d: Combatant, rng: Rng): number {
  const att = attackRoll(effective(rangedLevel, 0), b.rng ?? 0);
  const def = defenceRoll(effective(d.defLevel, styleBonus(d.style).def), d.bonuses.def);
  if (rng() >= hitChance(att, def)) return 0;
  return Math.floor(rng() * (maxHit(effective(rangedLevel, 0), b.rngStr ?? 0) + 1));
}

export function rangedMaxHit(rangedLevel: number, b: Bonuses) {
  return maxHit(effective(rangedLevel, 0), b.rngStr ?? 0);
}

/** One spell: accuracy from the Magic level; the spell sets the max hit. */
export function rollMagic(magicLevel: number, b: Bonuses, spellMax: number, d: Combatant, rng: Rng): number {
  const att = attackRoll(effective(magicLevel, 0), b.mag ?? 0);
  const def = defenceRoll(effective(d.defLevel, 0), d.bonuses.def);
  if (rng() >= hitChance(att, def)) return -1; // splash
  return Math.floor(rng() * (spellMax + 1));
}

/** XP awarded per point of damage dealt with melee. */
export function meleeXp(style: MeleeStyle, damage: number): Partial<Record<'attack' | 'strength' | 'defence' | 'vitality', number>> {
  const main = damage * 4;
  const vit = Math.round(damage * 1.33 * 10) / 10;
  if (style === 'accurate') return { attack: main, vitality: vit };
  if (style === 'aggressive') return { strength: main, vitality: vit };
  return { defence: main, vitality: vit };
}
