import type { MapData } from '../../../maps/builder';
import { buildRehearsalMeadow } from './meadow';

/** Map builders this region adds, by map id (found by data/maps/index.ts). */
export const MAPS: Record<string, () => MapData> = {
  rehearsal_meadow: buildRehearsalMeadow,
};
