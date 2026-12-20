import { type MapData, MapBuilder } from '../../../maps/builder';
import { town } from './layout';

/** Where the Gilded Goose's trapdoor is, on the mainland, and where you climb out beside it (mainland coordinates). */
export const GOOSE_TRAPDOOR = { ...town(54, 47), out: town(53, 47) } as const;
/** The town's sewer grate by the graveyard (Brindlewick), and the tile beside it you climb out to. */
export const TOWN_GRATE = { ...town(67, 72), out: town(67, 73) } as const;
/** Grisk's spawn, in the middle of his lair. */
export const GRISK_LAIR = { x: 37, y: 28 } as const;
/** The flag *Rats in the Cellar* sets: the grate and the lair ladder open for good. */
export const SHORTCUT_FLAG = 'sewer_shortcut';

/**
 * The Brindlewick Sewers (docs/08 S8), under the town and reached through the Gilded Goose's cellar.
 *
 * - The cellar: giant rats at Pell's ale. A hole in its east wall opens onto the first tunnel.
 * - The first tunnel runs east beside a channel of sewer water (planks cross it) to the junction.
 * - In the junction a valve lifts the sluice gate that blocks the way south.
 * - South of the sluice: the rat runs to the west (sewer rats; a narrow pipe, Agility 5, drops into them
 *   from the first tunnel) and Grisk's antechamber, whose ladder climbs to the town grate (opened by
 *   *Rats in the Cellar*), then Rat-King Grisk's lair.
 */
export function buildSewers(): MapData {
  const m = new MapBuilder(50, 35, '#');
  const water = (x0: number, y0: number, x1: number, y1: number) => {
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) m.obj(x, y, 'sewer_water');
  };

  // ── the Goose's cellar ──
  m.rect(2, 2, 11, 7, 's');
  m.obj(3, 2, 'ladder_goose');
  m.link(3, 2, 'mainland', GOOSE_TRAPDOOR.out.x, GOOSE_TRAPDOOR.out.y, 'object', 'You climb back up into the Gilded Goose.');
  for (const [x, y] of [[12, 2], [2, 8], [12, 8]] as const) m.obj(x, y, 'barrel');
  m.obj(6, 2, 'barrels'); m.obj(9, 2, 'crates'); m.obj(2, 5, 'crates');
  for (const [x, y] of [[6, 5], [9, 6], [5, 7], [10, 4]] as const) m.spawn(x, y, 'giant_rat');

  // ── the hole, and the first tunnel east beside the channel ──
  m.rect(13, 5, 2, 2, 's');
  m.rect(15, 4, 15, 5, 's');
  water(15, 6, 29, 6);
  for (const x of [21, 22]) { m.objects.delete(6 * m.width + x); m.set(x, 6, '_'); } // planks over the channel
  for (const [x, y] of [[18, 4], [26, 8], [24, 4]] as const) m.spawn(x, y, 'sewer_rat');

  // ── the junction: the valve and the sluice gate ──
  m.rect(30, 2, 10, 10, 's');
  water(31, 6, 33, 7);
  m.obj(38, 3, 'valve');
  m.rect(34, 12, 3, 9, 's'); // the way south
  for (const x of [34, 35, 36]) m.obj(x, 13, 'sluice');
  m.obj(33, 16, 'valve'); // a second wheel on the far side, so nobody is shut in

  // ── beyond the sluice: the rat runs (west) ──
  m.rect(22, 16, 12, 2, 's');
  m.rect(6, 10, 16, 12, 's');
  m.set(18, 9, 's'); m.obj(18, 9, 'sewer_pipe'); // Agility 5: from the first tunnel straight down into the runs
  water(8, 17, 19, 17);
  for (const x of [13, 14]) { m.objects.delete(17 * m.width + x); m.set(x, 17, '_'); }
  for (const [x, y] of [[9, 12], [16, 14], [11, 20], [18, 20], [7, 19]] as const) {
    m.spawn(x, y, 'sewer_rat', 1, 0, 0, { packId: 'west-run', wanderArea: { x: 6, y: 10, w: 16, h: 12 } });
  }
  for (const [x, y] of [[6, 10], [21, 10], [6, 21]] as const) m.obj(x, y, 'barrel');

  // ── the antechamber: the shortcut ladder up to the town grate ──
  m.rect(30, 20, 13, 3, 's');
  m.obj(41, 20, 'sewer_ladder');
  m.link(41, 20, 'mainland', TOWN_GRATE.out.x, TOWN_GRATE.out.y, 'object', 'You climb the rungs and shove the grate aside. Daylight! You are by the graveyard.');

  // ── Grisk's lair ──
  m.blob(37, 28, 8.5, 5.2, 's', 0.1, 7, ['#']);
  m.rect(35, 23, 5, 2, 's');
  m.obj(37, 24, 'junk_throne');
  for (const [x, y] of [[31, 26], [43, 26], [32, 31], [42, 31], [36, 32]] as const) m.obj(x, y, 'bone_pile');
  m.spawn(GRISK_LAIR.x, GRISK_LAIR.y, 'grisk');
  m.bossRoom('grisk', 31, 22, 14, 12);

  return m.build('sewers', 'Brindlewick Sewers', { x: 4, y: 3 }, { x: 4, y: 3 }, { backdrop: '#100d0b', dark: true });
}
