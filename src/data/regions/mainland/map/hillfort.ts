import { type MapData, MapBuilder } from '../../../maps/builder';
import { EAST_OX } from './layout';

/** Where the fort's track lets you out onto the mainland (the tile in front of its arch). */
export const FORT_OUT = { x: 91 + EAST_OX, y: 48 } as const;
/** The ditch, gate, winch, sluice and ballista (map coordinates). */
export const DITCH = { x0: 8, x1: 35, y0: 17, y1: 19, causeway: [21, 22] } as const;
export const GATE = [[21, 16], [22, 16]] as const;
export const WINCH = { x: 11, y: 24 } as const;
export const SLUICE = { x: 32, y: 23 } as const;
export const BALLISTA = { x: 21, y: 21 } as const;
export const FLAGPOLE = { x: 22, y: 4 } as const;
/** The yard the garrison holds, inside the wall. */
export const YARD = { x: 9, y: 8, w: 26, h: 8 } as const;
/** Flags the defences set: kept for good, and set again when you come back. */
export const FORT_GATE_FLAG = 'fort_gate_up';
export const FORT_FLOOD_FLAG = 'fort_flooded';
export const FORT_BANNER_FLAG = 'fort_banner';

/**
 * The Hill Fort (docs/08 S16d, The Hill Fort): a small Glass War fort the war-band has taken.
 *
 * - The approach: a grassy slope with the winch hut (west), the sluice (east), and a ballista on a mound.
 * - The ditch (dry) across the front, crossed by a two-tile causeway to the portcullis in the curtain wall.
 *   Archers walk the stone strip behind it and shoot through the bars.
 * - The yard: goblins and brutes. Past them a gap in the keep wall, and the keep's flagpole.
 */
export function buildHillFort(): MapData {
  const m = new MapBuilder(44, 34, 'c');

  // ── the slope and the track down ──
  m.rect(8, 20, 28, 13, '.');
  m.rect(21, 20, 2, 13, '=');
  m.link(21, 32, 'mainland', FORT_OUT.x, FORT_OUT.y, 'step', 'You walk back down the track.');
  m.link(22, 32, 'mainland', FORT_OUT.x, FORT_OUT.y, 'step', 'You walk back down the track.');
  m.obj(WINCH.x, WINCH.y, 'fort_winch');
  m.obj(SLUICE.x, SLUICE.y, 'fort_sluice');
  m.obj(BALLISTA.x, BALLISTA.y, 'ballista');
  for (const [x, y] of [[13, 27], [30, 28], [17, 30], [26, 22]] as const) m.obj(x, y, 'boulder');

  // ── the ditch, dry, and the causeway ──
  m.rect(DITCH.x0, DITCH.y0, DITCH.x1 - DITCH.x0 + 1, DITCH.y1 - DITCH.y0 + 1, 's');
  for (let y = DITCH.y0; y <= DITCH.y1; y++) for (let x = DITCH.x0; x <= DITCH.x1; x++) if (!(DITCH.causeway as readonly number[]).includes(x)) m.obj(x, y, 'ditch_dry');
  for (const x of DITCH.causeway) for (let y = DITCH.y0; y <= DITCH.y1; y++) m.set(x, y, '_');

  // ── the curtain wall, with its portcullis ──
  m.rect(DITCH.x0 - 1, 16, DITCH.x1 - DITCH.x0 + 3, 1, '#');
  m.rect(GATE[0][0], 16, 2, 1, 's');
  for (const [x, y] of GATE) m.obj(x, y, 'fort_gate');

  // ── the yard, and the walk behind the wall ──
  m.rect(YARD.x, YARD.y, YARD.w, YARD.h, 's');
  const inYard = { x: YARD.x, y: YARD.y, w: YARD.w, h: YARD.h };
  const garrison = (x: number, y: number, id: string) => m.spawn(x, y, id, 1, 0, 0, { packId: 'fort:garrison', wanderArea: inYard });
  for (const [x, y] of [[14, 11], [18, 10], [26, 12], [30, 10]] as const) garrison(x, y, 'goblin');
  for (const [x, y] of [[20, 11], [24, 11]] as const) garrison(x, y, 'goblin_brute');
  for (const x of GATE.map((g) => g[0])) garrison(x, 15, 'goblin_archer');
  for (const [x, y] of [[12, 14], [31, 14]] as const) m.obj(x, y, 'barrel');
  m.obj(17, 14, 'crates'); m.obj(28, 9, 'crates');

  // ── the keep, with a gap in its wall and the flagpole in its court ──
  m.rect(15, 2, 14, 6, '#');
  m.rect(16, 3, 12, 4, 's');
  m.rect(21, 7, 2, 1, 's');
  m.obj(FLAGPOLE.x, FLAGPOLE.y, 'fort_flagpole');

  return m.build('hill_fort', 'Hill Fort', { x: 21, y: 30 }, { x: 21, y: 30 }, { backdrop: '#26332a' });
}
