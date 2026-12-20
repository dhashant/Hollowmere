import type { MapData } from '../../../maps/builder';

/** Map builders this region adds, by map id (found by data/maps/index.ts). */
export const MAPS: Record<string, () => MapData> = {};
