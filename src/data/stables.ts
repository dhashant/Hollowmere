import { EAST_OX, port, town } from './maps/layout';

export const STABLES = {
  gullwind: { name: 'Gullwind', npc: 'stablemaster_gullwind', landing: port(24, 62) },
  brindlewick: { name: 'Brindlewick', npc: 'stablemaster_brindlewick', landing: town(54, 52) },
  copperhill: { name: 'Copperhill', npc: 'stablemaster_copperhill', landing: { x: EAST_OX + 225, y: 72 } },
} as const;

export type StableId = keyof typeof STABLES;

/** Approximate road distance between the Salt & Lantern and the Gilded Goose. */
export const GULLWIND_BRINDLEWICK_ROAD = 100;
export const BRINDLEWICK_COPPERHILL_ROAD = 195;
