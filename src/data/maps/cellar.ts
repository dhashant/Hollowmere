import { type MapData, MapBuilder } from './builder';

/**
 * The kitchen cellar under Saltmarrow village: a small stone room reached by the kitchen trapdoor.
 * It is the first map you can travel to, and the test bed for moving between maps.
 */
export function buildSaltmarrowCellar(): MapData {
  const m = new MapBuilder(14, 10, '#');
  m.rect(1, 1, 12, 8, 's');
  m.obj(2, 1, 'ladder_up');
  m.link(2, 1, 'saltmarrow', 39, 15, 'object', 'You climb back up into the kitchen.');
  for (const [x, y] of [[9, 1], [10, 1], [12, 1], [12, 2], [1, 8], [12, 8]] as const) m.obj(x, y, 'crate');
  for (const [x, y] of [[11, 1], [1, 5], [1, 6], [6, 8]] as const) m.obj(x, y, 'barrel');
  m.spawn(8, 5, 'giant_rat', 2, 2, 7);
  return m.build('saltmarrow_cellar', 'Kitchen cellar', { x: 2, y: 2 }, { x: 2, y: 2 }, { backdrop: '#17120e', dark: true });
}
