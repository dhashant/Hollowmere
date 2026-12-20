/*
 * The mainland's size, and where the towns sit in it.
 *
 * Gullwind Port and Brindlewick were laid out on the first, 176 × 128 mainland. The mainland grew
 * (2026-12-14) so the wild regions around the towns are much bigger than the towns. The towns'
 * code still uses its own coordinates; the map builder shifts them TOWN_OY rows south. TOWN_OY is
 * a multiple of the fog cell (8 tiles), so older saves' explored fog moves over whole cells.
 *
 * In S11a (layout 3) the mainland grew EAST_OX columns to the west, so a journey (the lower river
 * and the River Road) lies between the two towns. Gullwind kept its columns; Brindlewick and all
 * the land east of Gull Water moved EAST_OX columns east. EAST_OX is a multiple of the fog cell too.
 */

/** How far east the land beyond Gull Water moved in layout 3. */
export const EAST_OX = 56;
export const MAINLAND_W = 288 + EAST_OX;
export const MAINLAND_H = 240;
/** How far south the towns' coordinates are shifted. */
export const TOWN_OY = 64;
/**
 * The mainland layout version stored in saves. Layout 1 saves are moved TOWN_OY rows south on
 * load, layout 2 saves EAST_OX columns east (east of Gull Water).
 */
export const MAINLAND_LAYOUT = 3;
/** Saves at layout 2 or older: positions at or east of this column were beyond Gull Water. */
export const OLD_EAST_FROM = 36;

/** A Brindlewick coordinate (as Brindlewick's code writes it, and the land east of Gull Water) on the mainland. */
export const town = (x: number, y: number) => ({ x: x + EAST_OX, y: y + TOWN_OY });
/** A Gullwind coordinate (as Gullwind's code writes it) on the mainland: the port never moved west or east. */
export const port = (x: number, y: number) => ({ x, y: y + TOWN_OY });

/** The north gateway in Brindlewick's town wall, where the road to Mossgrove leaves the town (a watchman stands here, and a militia guard just outside). */
export const NORTH_GATE = { x: 64 + EAST_OX, y: 105 };
