import { type MapData, MapBuilder } from '../../../maps/builder';
import { EAST_OX } from './layout';

/** Where the quarry's mouth lets you out onto the mainland (the tile in front of it). */
export const QUARRY_OUT = { x: 259 + EAST_OX, y: 70 } as const;
/** Where the upper galleries' cracked floors drop you: the chamber below. */
export const QUARRY_DROP = { x: 8, y: 6 } as const;
/** The flag the collapse sets: the rubble is down for good and the Deepforge gate can be reached. */
export const COLLAPSE_FLAG = 'quarry_collapsed';

/**
 * Old Quarry Depths, Copperhill (docs/08 S15): an old working the kobolds have taken over.
 *
 * - The galleries (`quarry`): an entry hall, a long gallery and an east gallery, with kobolds, rock
 *   beetles and iron, coal and silver rocks. Three cracked floor tiles drop you into the depths.
 * - The depths (`quarry_depths`): a landing chamber (a rope ladder climbs back), a west run of cobalt
 *   rocks, and a great hall held up by three rotten pit props. Knock them out, the roof sheds a fall
 *   that shakes the rubble loose from the passage south, to the deep gem veins and the sealed
 *   Deepforge gate (it stays shut until Phase 2).
 */
export function buildQuarry(): MapData {
  const m = new MapBuilder(44, 28, '#');

  // ── the entry hall and the way south ──
  m.rect(9, 2, 8, 5, 's');
  m.link(12, 2, 'mainland', QUARRY_OUT.x, QUARRY_OUT.y, 'step', 'You climb back out into the daylight.');
  m.link(13, 2, 'mainland', QUARRY_OUT.x, QUARRY_OUT.y, 'step', 'You climb back out into the daylight.');
  m.rect(11, 7, 4, 6, 's');
  m.obj(9, 3, 'barrel'); m.obj(16, 3, 'crates');

  // ── the long gallery ──
  m.rect(4, 13, 24, 8, 's');
  for (const [x, y, id] of [
    [5, 14, 'iron_rock'], [8, 14, 'iron_rock'], [19, 14, 'coal_rock'], [22, 14, 'coal_rock'],
    [26, 16, 'silver_rock'], [5, 19, 'iron_rock'], [16, 20, 'silver_rock'],
  ] as const) m.obj(x, y, id);
  for (const [x, y] of [[7, 17], [13, 16], [20, 18], [24, 19]] as const) m.spawn(x, y, 'kobold');
  m.spawn(17, 16, 'rock_beetle');

  // ── the east gallery ──
  m.rect(28, 15, 12, 6, 's');
  for (const [x, y, id] of [[30, 15, 'coal_rock'], [37, 15, 'iron_rock'], [38, 19, 'silver_rock']] as const) m.obj(x, y, id);
  for (const [x, y] of [[31, 18], [35, 17], [38, 17]] as const) m.spawn(x, y, 'rock_beetle');
  m.spawn(33, 19, 'kobold');

  // ── cracked floors: the way down ──
  for (const [x, y] of [[8, 18], [21, 16], [34, 20]] as const) {
    m.obj(x, y, 'cracked_floor');
    m.link(x, y, 'quarry_depths', QUARRY_DROP.x, QUARRY_DROP.y, 'object', 'The stone gives way under you and you fall into the dark!');
  }

  return m.build('quarry', 'Old Quarry', { x: 12, y: 5 }, { x: 12, y: 5 }, { backdrop: '#100d0b', dark: true });
}

/** The pit props that hold the great hall's roof (map coordinates). */
export const PROPS = [[30, 5], [38, 6], [34, 12]] as const;
/** The passage the fall breaks open. */
export const RUBBLE = [[33, 18], [34, 18], [35, 18]] as const;

export function buildQuarryDepths(): MapData {
  const m = new MapBuilder(50, 36, '#');

  // ── the landing chamber, with the rope ladder back up ──
  m.rect(3, 3, 10, 7, 's');
  m.obj(8, 3, 'quarry_rope');
  m.link(8, 3, 'quarry', 21, 17, 'object', 'You haul yourself up the rope ladder to the gallery.');

  // ── the west run: cobalt, and beetles guarding it ──
  m.rect(5, 10, 3, 3, 's');
  m.rect(3, 13, 10, 12, 's');
  for (const [x, y] of [[4, 14], [11, 14], [4, 22], [12, 19]] as const) m.obj(x, y, 'cobalt_rock');
  m.obj(3, 18, 'clan_stone');
  for (const [x, y] of [[7, 16], [9, 20], [6, 23]] as const) m.spawn(x, y, 'rock_beetle');
  m.spawn(10, 15, 'kobold');

  // ── the tunnel east and the great hall ──
  m.rect(13, 5, 14, 3, 's');
  m.rect(27, 3, 14, 12, 's');
  for (const [x, y] of PROPS) m.obj(x, y, 'timber_prop');
  for (const [x, y] of [[29, 9], [36, 8], [38, 12]] as const) m.spawn(x, y, 'kobold');
  for (const [x, y] of [[32, 7], [35, 4]] as const) m.spawn(x, y, 'rock_beetle');
  m.obj(40, 3, 'barrels'); m.obj(27, 13, 'crates');

  // ── the passage south, choked with rubble, and the hall below it ──
  m.rect(33, 15, 3, 8, 's');
  for (const [x, y] of RUBBLE) m.obj(x, y, 'rubble_wall');
  m.rect(24, 23, 22, 10, 's');
  for (const [x, y] of [[26, 24], [43, 24]] as const) m.obj(x, y, 'deep_gem_rock');
  m.wide(33, 31, 'deepforge_gate');
  m.obj(30, 28, 'survey_post');
  for (const [x, y] of [[28, 27], [40, 27]] as const) m.spawn(x, y, 'rock_beetle');

  return m.build('quarry_depths', 'Old Quarry Depths', { x: 8, y: 6 }, { x: 8, y: 6 }, { backdrop: '#0b0a0c', dark: true });
}
