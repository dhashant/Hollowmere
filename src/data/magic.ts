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
}

export const SPELLS: SpellDef[] = [
  { id: 'gale_bolt', name: 'Gale Bolt', level: 1, maxHit: 2, xp: 5.5, glyphs: { gale_glyph: 1 }, color: '#d8f0ff' },
  { id: 'tide_bolt', name: 'Tide Bolt', level: 5, maxHit: 4, xp: 7.5, glyphs: { gale_glyph: 1, tide_glyph: 1 }, color: '#5ab0f0' },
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
  atk?: number; str?: number; def?: number;
  regen?: number;
}

export const BLESSINGS: BlessingDef[] = [
  { id: 'thick_skin', name: 'Thick Skin', level: 1, desc: '+5% Defence', drain: 1 / 20, def: 1.05 },
  { id: 'burst_strength', name: 'Burst of Strength', level: 4, desc: '+5% Strength', drain: 1 / 20, str: 1.05 },
  { id: 'clear_eye', name: 'Clear Eye', level: 7, desc: '+5% Attack', drain: 1 / 20, atk: 1.05 },
  { id: 'rapid_recovery', name: 'Rapid Recovery', level: 10, desc: 'Hitpoints regenerate twice as fast', drain: 1 / 60, regen: 2 },
];
export const BLESSING: Record<string, BlessingDef> = Object.fromEntries(BLESSINGS.map((b) => [b.id, b]));
