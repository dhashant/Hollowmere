import { port, town } from './maps/layout';

export const STABLES = {
  gullwind: { name: 'Gullwind', npc: 'stablemaster_gullwind', landing: port(24, 62) },
  brindlewick: { name: 'Brindlewick', npc: 'stablemaster_brindlewick', landing: town(54, 52) },
} as const;

export type StableId = keyof typeof STABLES;

/** Approximate road distance between the Salt & Lantern and the Gilded Goose. */
export const GULLWIND_BRINDLEWICK_ROAD = 100;
