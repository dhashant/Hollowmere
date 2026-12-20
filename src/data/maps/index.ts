import type { MapData } from './builder';
import { buildSaltmarrowCellar } from './cellar';
import { buildSaltmarrow } from './saltmarrow';
import { buildTestfield } from './testfield';

/** Maps of the regions, found by folder (`regions/<id>/map/maps.ts` exports `MAPS`). */
const packMaps = import.meta.glob<{ MAPS: Record<string, () => MapData> }>('../regions/*/map/maps.ts', { eager: true });

/** Every map by id. Maps are built when first visited; the save stores the id of the current one. */
export const MAP_BUILDERS: Record<string, () => MapData> = {
  saltmarrow: buildSaltmarrow,
  saltmarrow_cellar: buildSaltmarrowCellar,
  /** Developer map for measuring ground rendering; nothing links to it. */
  testfield: buildTestfield,
  ...Object.assign({}, ...Object.values(packMaps).map((m) => m.MAPS)),
};

/** The map new games start on, and where the player respawns. */
export const HOME_MAP = 'saltmarrow';
