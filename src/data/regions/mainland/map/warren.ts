import { type MapData, MapBuilder } from '../../../maps/builder';
import { EAST_OX } from './layout';

/** Where the Warren mouth lets you out onto the mainland (the tile in front of it). */
export const WARREN_OUT = { x: 75 + EAST_OX + 1, y: 46 } as const;
/** The alarm gongs' tiles, for the Warren's tests (map coordinates). */
export const GONGS = [[15, 19], [27, 11], [33, 20], [28, 30]] as const;
/** Skarg's spawn, in the middle of his hall. */
export const SKARG_SPAWN = { x: 49, y: 15 } as const;
/** Skarg's hall. */
export const SKARG_HALL = { x: 43, y: 11, w: 12, h: 17 } as const;

/**
 * The Goblin Warren, Mossgrove (docs/08 S16, docs/04): the war-band's cave under the north road.
 *
 * - The mouth and the guard post, with the first gong and a few goblins.
 * - A long hall east to the barracks (goblins and war-band brutes).
 * - Off the hall, north: the archers' gallery, shooting down onto it. South: the shaman's den.
 * - Alarm gongs hang at the post, the gallery, the barracks and the den. A goblin that sees you
 *   fight beside one rings it and every goblin nearby answers; *Muffle* a gong in passing to keep it quiet.
 * - At the far end, Skarg's hall.
 */
export function buildWarren(): MapData {
  const m = new MapBuilder(58, 40, '#');

  // ── the mouth and the guard post ──
  m.rect(3, 17, 9, 6, 's');
  m.link(4, 17, 'mainland', WARREN_OUT.x, WARREN_OUT.y, 'step', 'You slip back out into the daylight.');
  m.link(5, 17, 'mainland', WARREN_OUT.x, WARREN_OUT.y, 'step', 'You slip back out into the daylight.');
  m.rect(12, 18, 6, 4, 's');
  m.obj(GONGS[0][0], GONGS[0][1], 'alarm_gong');
  m.obj(4, 21, 'soldiers_chest'); // *The Old Forms*: a dead soldier's papers, under the goblins' noses
  m.obj(13, 18, 'barrel'); m.obj(17, 21, 'crates');
  for (const [x, y] of [[9, 19], [14, 21]] as const) m.spawn(x, y, 'goblin', 1, 0, 0, { packId: 'warren:post' });
  m.spawn(16, 20, 'goblin_archer', 1, 0, 0, { packId: 'warren:post' });

  // ── the long hall ──
  m.rect(18, 19, 15, 2, 's');
  m.spawn(23, 19, 'goblin', 1, 0, 0, { packId: 'warren:hall' });
  m.spawn(29, 20, 'goblin', 1, 0, 0, { packId: 'warren:hall' });

  // ── the archers' gallery (north) ──
  m.rect(25, 15, 3, 4, 's');
  m.rect(20, 9, 17, 6, 's');
  m.obj(GONGS[1][0], GONGS[1][1], 'alarm_gong');
  for (const [x, y] of [[22, 11], [31, 10], [35, 13]] as const) m.spawn(x, y, 'goblin_archer', 1, 0, 0, { packId: 'warren:gallery' });
  m.spawn(26, 13, 'goblin', 1, 0, 0, { packId: 'warren:gallery' });
  m.obj(20, 9, 'barrels'); m.obj(36, 9, 'crates');

  // ── the barracks ──
  m.rect(33, 17, 9, 8, 's');
  m.obj(GONGS[2][0], GONGS[2][1], 'alarm_gong');
  for (const [x, y] of [[36, 18], [39, 22]] as const) m.spawn(x, y, 'goblin_brute', 1, 0, 0, { packId: 'warren:barracks' });
  for (const [x, y] of [[35, 23], [40, 19], [38, 24]] as const) m.spawn(x, y, 'goblin', 1, 0, 0, { packId: 'warren:barracks' });
  for (const [x, y] of [[34, 17], [41, 17], [34, 24], [41, 24]] as const) m.obj(x, y, 'bone_pile');

  // ── the shaman's den (south) ──
  m.rect(26, 21, 3, 5, 's');
  m.rect(21, 26, 13, 8, 's');
  m.obj(GONGS[3][0], GONGS[3][1], 'alarm_gong');
  for (const [x, y] of [[24, 29], [31, 31]] as const) m.spawn(x, y, 'goblin_shaman', 1, 0, 0, { packId: 'warren:den' });
  for (const [x, y] of [[23, 32], [30, 27]] as const) m.spawn(x, y, 'goblin', 1, 0, 0, { packId: 'warren:den' });
  m.obj(21, 33, 'bone_pile'); m.obj(33, 26, 'barrel');

  // ── the way to Skarg's hall ──
  m.rect(42, 20, 2, 2, 's');
  m.rect(SKARG_HALL.x, SKARG_HALL.y, SKARG_HALL.w, SKARG_HALL.h, 's');
  for (const [x, y] of [[44, 12], [53, 12], [44, 26], [53, 26]] as const) m.obj(x, y, 'bone_pile');
  m.spawn(SKARG_SPAWN.x, SKARG_SPAWN.y, 'skarg');
  m.bossRoom('skarg', SKARG_HALL.x - 1, SKARG_HALL.y - 1, SKARG_HALL.w + 2, SKARG_HALL.h + 2);

  return m.build('warren', 'Goblin Warren', { x: 7, y: 19 }, { x: 7, y: 19 }, { backdrop: '#0f0d0a', dark: true });
}
