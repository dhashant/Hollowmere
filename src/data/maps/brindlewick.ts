import type { MapBuilder, TileCode } from './builder';
import { GOOSE_TRAPDOOR, TOWN_GRATE } from './sewers';

/** Brindlewick's home area: walking into it makes the chapel your respawn point. */
export const BRINDLEWICK_AREA = { x: 40, y: 42, w: 50, h: 70, name: 'Brindlewick' };
/** Where you wake after dying, once you've reached Brindlewick: the chapel steps. */
export const BRINDLEWICK_RESPAWN = { x: 79, y: 53 };

const SOFT: TileCode[] = ['.', ',', ':', 's'];

/**
 * A fence along a line of tiles, kept 4-connected so nothing slips through diagonally. Where it
 * crosses a road it puts a closed gate instead (returned, so guards can stand by them). Water is
 * left alone: rivers and the sea are already in the way.
 */
function fenceLine(m: MapBuilder, x0: number, y0: number, x1: number, y1: number, gates: { x: number; y: number }[]) {
  const put = (x: number, y: number) => {
    const t = m.get(x, y);
    if (t === '=') { if (!m.hasObj(x, y)) { m.obj(x, y, 'gate_closed'); gates.push({ x, y }); } }
    else if (SOFT.includes(t)) { m.set(x, y, 'x'); m.objects.delete(y * m.width + x); }
  };
  const steps = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)) || 1;
  let px = x0, py = y0;
  for (let s = 0; s <= steps; s++) {
    const x = Math.round(x0 + ((x1 - x0) * s) / steps), y = Math.round(y0 + ((y1 - y0) * s) / steps);
    if (x !== px && y !== py) put(x, py);
    put(x, y);
    px = x; py = y;
  }
}

/**
 * Brindlewick, the main hub (docs/08 §3.2): market square with four stalls, bank, inn, general
 * store, chapel, Hobb's and the forge, the militia post, cottages, graveyard, windmill and wheat
 * field north of the river; Odo's farm, the chicken coop and the cow pasture south of it. A fence
 * runs along the north and east edges, with barred gates on the roads to Mossgrove and Copperhill
 * until those regions are built. `riverY(x)` is the river's top row.
 */
export function buildBrindlewick(m: MapBuilder, riverY: (x: number) => number) {
  const road = (x0: number, y0: number, x1: number, y1: number, w = 1) => m.line(x0, y0, x1, y1, '=', w, SOFT);

  // ── roads and the bridge over the river ──
  road(64, 62, 64, 108, 2); // south road to the farms
  for (let y = 70; y < 92; y++) for (const x of [64, 65]) if (m.get(x, y) === '~') m.set(x, y, '_');

  // ── market square ──
  m.blob(64.5, 54, 7.5, 4.2, 's', 0.12, 81, ['.', ',', ':', '=']);
  m.obj(59, 52, 'baker_stall'); m.spawn(59, 51, 'baker_keeper');
  m.obj(70, 52, 'silk_stall'); m.spawn(70, 51, 'silk_keeper');
  m.obj(59, 57, 'spice_stall'); m.spawn(59, 56, 'spice_keeper');
  m.obj(70, 57, 'gem_stall'); m.spawn(70, 56, 'gems_keeper');
  m.obj(62, 54, 'well');

  // ── north of the road ──
  m.house(44, 50, 7, 6, 47, 'slate'); // bank
  m.obj(45, 51, 'bank_booth'); m.obj(49, 51, 'bookshelf'); m.obj(46, 53, 'rug_red'); m.obj(49, 54, 'potted_plant');
  m.spawn(47, 52, 'tilda');
  road(47, 56, 47, 61);
  m.house(47, 43, 9, 6, 51, 'thatch', true); // the Gilded Goose
  m.obj(54, 44, 'range'); m.obj(48, 44, 'barrel'); m.obj(49, 44, 'barrel'); m.obj(48, 46, 'table'); m.obj(53, 46, 'table'); m.obj(50, 45, 'rug_green');
  m.spawn(51, 45, 'pell');
  m.obj(GOOSE_TRAPDOOR.x, GOOSE_TRAPDOOR.y, 'trapdoor'); // Rats in the Cellar
  m.link(GOOSE_TRAPDOOR.x, GOOSE_TRAPDOOR.y, 'sewers', 4, 3, 'object', 'You climb down into the cellar. It smells of spilt ale and wet fur.');
  road(51, 49, 51, 61);
  m.house(57, 43, 6, 5, 59, 'terracotta'); // general store
  m.obj(58, 44, 'crate'); m.obj(61, 44, 'cupboard'); m.obj(58, 45, 'barrel');
  m.spawn(60, 45, 'gus');
  road(59, 48, 59, 50);
  m.house(67, 43, 6, 5, 69, 'moss'); // Fen's map room
  m.obj(68, 44, 'bookshelf'); m.obj(71, 44, 'table'); m.obj(69, 45, 'rug_blue');
  m.spawn(70, 45, 'fen');
  road(69, 48, 69, 50);
  m.house(75, 43, 9, 9, 79, 'slate'); // the Lantern Order chapel
  m.obj(79, 44, 'altar'); m.obj(76, 44, 'potted_plant'); m.obj(82, 44, 'potted_plant'); m.obj(78, 47, 'rug_red');
  for (const x of [76, 77, 81, 82]) m.obj(x, 48, 'chair');
  m.spawn(80, 46, 'aldous');
  road(79, 52, 79, 54); road(72, 54, 79, 54); road(72, 54, 72, 61);
  m.house(76, 56, 7, 5, 78, 'slate'); // Hobb's Arms & Armour
  m.obj(77, 57, 'cupboard'); m.obj(81, 57, 'crate'); m.obj(81, 58, 'barrel');
  m.spawn(79, 58, 'hobb');
  road(78, 61, 78, 61);
  m.blob(87, 57, 3, 2.5, 's', 0.15, 82, ['.', ',', ':']); // the forge yard
  m.obj(86, 56, 'furnace'); m.obj(88, 58, 'anvil'); m.obj(89, 56, 'barrel');
  road(83, 61, 86, 59);

  // ── south of the road, north of the river ──
  m.house(42, 66, 6, 5, 44, 'moss'); // Wynne's herb cottage
  m.obj(46, 67, 'potted_plant'); m.obj(43, 67, 'cupboard');
  m.spawn(44, 68, 'wynne');
  for (const [x, y] of [[42, 72], [45, 73], [49, 68]] as const) m.obj(x, y, 'herb_bush');
  road(44, 71, 44, 64);
  m.house(50, 66, 6, 5, 52, 'terracotta', true); // Yara's pottery
  m.obj(51, 67, 'barrel'); m.obj(54, 67, 'table');
  m.spawn(53, 68, 'yara');
  road(52, 71, 52, 64);
  m.fence(56, 66, 8, 9, [{ x: 63, y: 70 }]); // the graveyard
  for (const [x, y] of [[58, 68], [60, 68], [58, 71], [60, 71], [62, 68], [58, 73], [61, 73]] as const) m.obj(x, y, 'tombstone');
  m.spawn(62, 71, 'moss');
  m.spawn(59, 70, 'duchess'); // A Hen's Tale: Odo's runaway hen
  m.obj(TOWN_GRATE.x, TOWN_GRATE.y, 'sewer_grate');
  m.link(TOWN_GRATE.x, TOWN_GRATE.y, 'sewers', 41, 21, 'object', 'You lift the grate and climb down the rungs into the dark.');
  m.house(70, 65, 6, 5, 72, 'slate'); // militia post
  m.obj(71, 66, 'crate'); m.obj(74, 66, 'barrel');
  m.spawn(73, 67, 'cord');
  m.house(78, 65, 5, 5, 80, 'thatch'); // cottages
  m.obj(79, 66, 'bed'); m.obj(81, 66, 'table');
  m.house(85, 65, 5, 5, 87, 'moss', true);
  m.obj(86, 66, 'bed_blue'); m.obj(88, 66, 'potted_plant');
  for (const x of [80, 87]) road(x, 64, x, 64);
  m.obj(69, 75, 'windmill');
  m.spawn(67, 75, 'bess');
  m.fence(73, 71, 15, Math.max(5, riverY(80) - 72), [{ x: 73, y: 73 }]); // the wheat field
  for (let y = 72; y < riverY(80) - 2; y++) for (let x = 74 + (y % 2); x < 87; x += 2) m.obj(x, y, 'wheat');
  for (const [x, y] of [[84, 72], [86, 72], [85, 73]] as const) m.obj(x, y, 'blighted_wheat'); // The Lantern's Call

  // ── south of the river: Odo's farm ──
  m.house(54, 90, 7, 5, 57, 'thatch', true);
  m.obj(55, 91, 'bed'); m.obj(59, 91, 'table'); m.obj(56, 92, 'rug_green');
  road(57, 95, 63, 95);
  m.spawn(58, 97, 'odo');
  m.obj(60, 97, 'tanning_rack');
  m.fence(43, 95, 9, 7, [{ x: 51, y: 98 }]); // chicken coop
  m.spawn(47, 98, 'chicken', 4, 2, 11);
  road(52, 98, 57, 96);
  m.fence(68, 92, 16, 11, [{ x: 68, y: 96 }]); // cow pasture
  m.spawn(76, 97, 'cow', 5, 4, 13);
  m.spawn(58, 103, 'farm_rat', 3, 3, 17);
  m.scatter(40, 86, 50, 24, ['oak', 'tree'], 18, 91);

  // River fishing either side of the bridge: trout with bait, salmon (and trout) with a fly rod.
  for (const x of [57, 61, 69, 74]) m.obj(x, riverY(x), 'river_spot');

  // ── townsfolk ──
  m.spawn(62, 60, 'townsfolk'); m.spawn(67, 63, 'townsfolk2'); m.spawn(55, 62, 'townsfolk3'); m.spawn(75, 62, 'townsfolk4');
  m.spawn(66, 58, 'townsfolk'); m.spawn(48, 60, 'townsfolk2');

  // ── the fence and its gates (north to Mossgrove, east to Copperhill and Fenwick) ──
  const gates: { x: number; y: number }[] = [];
  const north: [number, number][] = [[30, 40], [48, 41], [58, 39], [72, 40], [84, 41], [93, 40]];
  const east: [number, number][] = [[93, 40], [94, 54], [92, 70], [94, 88], [93, 104], [95, 127]];
  for (const line of [north, east]) for (let i = 1; i < line.length; i++) fenceLine(m, line[i - 1][0], line[i - 1][1], line[i][0], line[i][1], gates);
  // Where a road runs along the fence, keep only the first three gates of the run and fence the rest.
  for (let i = gates.length - 1; i >= 3; i--) {
    const g = gates[i], run = gates.slice(i - 3, i).every((h, k) => Math.abs(h.x - g.x) + Math.abs(h.y - g.y) === 3 - k);
    if (run) { m.objects.delete(g.y * m.width + g.x); m.set(g.x, g.y, 'x'); gates.splice(i, 1); }
  }
  const north0 = gates.find((g) => g.y < 45), east0 = gates.find((g) => g.x > 88);
  if (north0) m.spawn(north0.x, north0.y + 2, 'gate_guard');
  if (east0) m.spawn(east0.x - 2, east0.y, 'gate_guard');

  // ── landmarks ──
  m.landmark(45, 52, 'bank', 'Bank');
  m.landmark(54, 45, 'cooking', 'The Gilded Goose');
  m.landmark(60, 45, 'shop', 'General store');
  m.landmark(64, 54, 'shop', 'Market');
  m.landmark(79, 45, 'shrine', 'Chapel altar');
  m.landmark(79, 58, 'shop', "Hobb's Arms & Armour");
  m.landmark(87, 57, 'smithing', 'Forge');
  m.landmark(80, 74, 'forage', 'Wheat field');
  m.landmark(65, riverY(65), 'fishing', 'River (trout, salmon)');
  m.landmark(47, 98, 'chickens', 'Chicken coop');
  m.landmark(76, 97, 'goats', 'Cow pasture');
  m.landmark(60, 97, 'crafting', 'Tanning rack');
  m.landmark(58, 103, 'combat', 'Farm rats');
}
