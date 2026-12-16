import type { Element } from '../game/combat';

/** Combat spells. Each cast uses up glyphs (carved by Inscription later; given out on Saltmarrow). */
export interface SpellDef {
  id: string;
  name: string;
  level: number;
  maxHit: number;
  /** Base XP per cast, plus 2 per damage dealt. */
  xp: number;
  glyphs: Record<string, number>;
  color: string;
  /** Its element: a monster weak to it takes about 25% more, one that resists it half (docs/03 §1.2). */
  element: Element;
}

export const SPELLS: SpellDef[] = [
  { id: 'gale_bolt', name: 'Gale Bolt', level: 1, maxHit: 2, xp: 5.5, glyphs: { gale_glyph: 1 }, color: '#d8f0ff', element: 'gale' },
  { id: 'tide_bolt', name: 'Tide Bolt', level: 5, maxHit: 4, xp: 7.5, glyphs: { gale_glyph: 1, tide_glyph: 1 }, color: '#5ab0f0', element: 'tide' },
  { id: 'stone_bolt', name: 'Stone Bolt', level: 9, maxHit: 6, xp: 9.5, glyphs: { gale_glyph: 1, stone_glyph: 1 }, color: '#b8a888', element: 'stone' },
  { id: 'ember_bolt', name: 'Ember Bolt', level: 13, maxHit: 8, xp: 11.5, glyphs: { gale_glyph: 2, ember_glyph: 1 }, color: '#f08a3a', element: 'ember' },
];
export const SPELL: Record<string, SpellDef> = Object.fromEntries(SPELLS.map((s) => [s.id, s]));

/**
 * Devotion blessings: toggled on in the Devotion tab, they drain Devotion points while active.
 * Points come back by praying at a shrine.
 */
export interface BlessingDef {
  id: string;
  name: string;
  level: number;
  desc: string;
  /** Points drained per tick while active. */
  drain: number;
  quest?: string;
  atk?: number; str?: number; def?: number;
  regen?: number;
}

export const BLESSINGS: BlessingDef[] = [
  { id: 'thick_skin', name: 'Thick Skin', level: 1, desc: '+5% Defence', drain: 1 / 20, def: 1.05 },
  { id: 'burst_strength', name: 'Burst of Strength', level: 4, desc: '+5% Strength', drain: 1 / 20, str: 1.05 },
  { id: 'clear_eye', name: 'Clear Eye', level: 7, desc: '+5% Attack', drain: 1 / 20, atk: 1.05 },
  { id: 'rapid_recovery', name: 'Rapid Recovery', level: 10, desc: 'Hitpoints regenerate twice as fast', drain: 1 / 60, regen: 2 },
  { id: 'protect_item', name: 'Protect Item', level: 25, desc: 'Keep one extra item on death', drain: 1 / 30, quest: 'elder_stump' },
];
export const BLESSING: Record<string, BlessingDef> = Object.fromEntries(BLESSINGS.map((b) => [b.id, b]));
