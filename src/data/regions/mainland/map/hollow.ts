import { type MapData, MapBuilder } from '../../../maps/builder';

/** Where the Hollow's mouth lets you out onto the mainland (the tile in front of it). */
export const HOLLOW_OUT = { x: 178, y: 33 } as const;
/** The root tangle across the first passage (map coordinates). */
export const TANGLE = { x: 16, y: 18 } as const;
/** Old Gnarl's spawn, in the middle of his hall. */
export const GNARL_SPAWN = { x: 52, y: 17 } as const;
/** Old Gnarl's hall. */
export const GNARL_HALL = { x: 44, y: 8, w: 16, h: 20 } as const;
/** Where the player starts on entering. */
export const HOLLOW_START = { x: 7, y: 18 } as const;

/**
 * Gnarlroot Hollow, Mossgrove (docs/08 S17, docs/04): a hollow in the hill grown full of oak roots.
 *
 * - The mouth glade, then a one-tile passage shut by a root tangle: cut it with any axe (it grows back).
 * - The treants' glade: gnarled treants and thornlings among the old trunks.
 * - A passage east to Old Gnarl's hall. He wakes saplings as he is hurt; they feed him until put out.
 */
export function buildHollow(): MapData {
  const m = new MapBuilder(62, 36, 'c');
  const out = 'You climb back out into the daylight.';

  // ── the mouth glade ──
  m.rect(3, 15, 9, 7, '.');
  m.link(3, 17, 'mainland', HOLLOW_OUT.x, HOLLOW_OUT.y, 'step', out);
  m.link(3, 18, 'mainland', HOLLOW_OUT.x, HOLLOW_OUT.y, 'step', out);
  for (const [x, y] of [[8, 16], [10, 20]] as const) m.spawn(x, y, 'thornling', 1, 0, 0, { packId: 'hollow:mouth' });
  m.obj(9, 15, 'willow_tree'); m.obj(5, 21, 'oak');

  // ── the first passage, shut by roots ──
  m.rect(12, 18, 10, 1, '=');
  m.obj(TANGLE.x, TANGLE.y, 'root_tangle');

  // ── the treants' glade ──
  m.rect(22, 10, 16, 16, '.');
  for (const [x, y] of [[24, 12], [30, 11], [35, 14], [25, 22], [33, 23]] as const) m.spawn(x, y, 'gnarled_treant', 1, 0, 0, { packId: 'hollow:glade' });
  for (const [x, y] of [[28, 16], [32, 20], [26, 18]] as const) m.spawn(x, y, 'thornling', 1, 0, 0, { packId: 'hollow:glade' });
  for (const [x, y] of [[23, 11], [36, 11], [36, 24], [23, 24], [29, 25]] as const) m.obj(x, y, 'oak');
  m.obj(30, 14, 'willow_tree');

  // ── the way to Old Gnarl ──
  m.rect(38, 17, 6, 3, '=');
  m.spawn(40, 18, 'gnarled_treant', 1, 0, 0, { packId: 'hollow:way' });
  m.rect(GNARL_HALL.x, GNARL_HALL.y, GNARL_HALL.w, GNARL_HALL.h, '.');
  for (const [x, y] of [[46, 10], [57, 10], [46, 25], [57, 25]] as const) m.obj(x, y, 'oak');
  m.spawn(GNARL_SPAWN.x, GNARL_SPAWN.y, 'old_gnarl');
  m.bossRoom('old_gnarl', GNARL_HALL.x - 1, GNARL_HALL.y - 1, GNARL_HALL.w + 2, GNARL_HALL.h + 2);

  return m.build('hollow', 'Gnarlroot Hollow', { x: HOLLOW_START.x, y: HOLLOW_START.y }, { x: HOLLOW_START.x, y: HOLLOW_START.y }, { backdrop: '#0b130c', dark: true });
}
