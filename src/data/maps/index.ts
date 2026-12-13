import type { MapData } from './builder';
import { buildSaltmarrowCellar } from './cellar';
import { buildMainland } from './mainland';
import { buildSaltmarrow } from './saltmarrow';
import { buildTestfield } from './testfield';

/** Every map by id. Maps are built when first visited; the save stores the id of the current one. */
export const MAP_BUILDERS: Record<string, () => MapData> = {
  saltmarrow: buildSaltmarrow,
  saltmarrow_cellar: buildSaltmarrowCellar,
  /** Gullwind Port and, as they are built, the other early regions (docs/08). */
  mainland: buildMainland,
  /** Developer map for measuring ground rendering; nothing links to it. */
  testfield: buildTestfield,
};

/** The map new games start on, and where the player respawns. */
export const HOME_MAP = 'saltmarrow';
