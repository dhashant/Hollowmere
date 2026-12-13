/*
 * The mainland's size, and where the towns sit in it.
 *
 * Gullwind Port and Brindlewick were laid out on the first, 176 × 128 mainland. The mainland grew
 * (2026-12-14) so the wild regions around the towns are much bigger than the towns. The towns'
 * code still uses its own coordinates; the map builder shifts them TOWN_OY rows south. TOWN_OY is
 * a multiple of the fog cell (8 tiles), so older saves' explored fog moves over whole cells.
 */

export const MAINLAND_W = 288;
export const MAINLAND_H = 240;
/** How far south the towns' coordinates are shifted. */
export const TOWN_OY = 64;
/** The mainland layout version stored in saves; older saves are moved TOWN_OY rows south on load. */
export const MAINLAND_LAYOUT = 2;

/** A town coordinate (as the towns' code writes it) on the mainland. */
export const town = (x: number, y: number) => ({ x, y: y + TOWN_OY });

/** Where the north road leaves Brindlewick's outskirts for Mossgrove: a barred gate until S9. */
export const NORTH_GATE = { x: 64, y: 86 };
