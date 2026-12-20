import type { MapData } from '../../../maps/builder';
import { buildMainland } from './mainland';
import { buildQuarry, buildQuarryDepths } from './quarry';
import { buildSewers } from './sewers';

/** Map builders this region adds, by map id (found by data/maps/index.ts). */
export const MAPS: Record<string, () => MapData> = {
  /** Gullwind Port, the River Road, Brindlewick, Mossgrove and Copperhill, on one map. */
  mainland: buildMainland,
  /** Under Brindlewick, through the Gilded Goose's cellar: Rat-King Grisk (Rats in the Cellar). */
  sewers: buildSewers,
  /** Copperhill's Old Quarry Depths: the upper galleries, and the depths below the cracked floor. */
  quarry: buildQuarry,
  quarry_depths: buildQuarryDepths,
};
