import type { MapData } from './builder';
import { buildSaltmarrowCellar } from './cellar';
import { buildSaltmarrow } from './saltmarrow';

/** Every map by id. Maps are built when first visited; the save stores the id of the current one. */
export const MAP_BUILDERS: Record<string, () => MapData> = {
  saltmarrow: buildSaltmarrow,
  saltmarrow_cellar: buildSaltmarrowCellar,
};

/** The map new games start on, and where the player respawns. */
export const HOME_MAP = 'saltmarrow';
