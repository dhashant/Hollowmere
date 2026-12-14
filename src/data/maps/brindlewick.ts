import type { MapBuilder, TileCode } from './builder';
import { EAST_OX, TOWN_OY, town } from './layout';
import { GOOSE_TRAPDOOR, TOWN_GRATE } from './sewers';

/** Brindlewick's home area (mainland coordinates): walking into it makes the chapel your respawn point. */
export const BRINDLEWICK_AREA = { ...town(40, 42), w: 50, h: 70, name: 'Brindlewick' };
/** Where you wake after dying, once you've reached Brindlewick: the chapel steps (mainland coordinates). */
export const BRINDLEWICK_RESPAWN = town(79, 53);

const SOFT: TileCode[] = ['.', ',', ':', 's'];
/** A mainland point in Brindlewick's own coordinates (the town is built shifted by EAST_OX, TOWN_OY). */
const local = (p: { x: number; y: number }) => ({ x: p.x - EAST_OX, y: p.y - TOWN_OY });

/**
 * A fence along a line of tiles, kept 4-connected so nothing slips through diagonally. Where it
 * crosses a road it puts a closed gate instead (returned, so guards can stand by them). Water is
 * left alone: rivers and the sea are already in the way. With `hedge`, it's a hedgerow instead.
 */
export function fenceLine(m: MapBuilder, x0: number, y0: number, x1: number, y1: number, gates: { x: number; y: number }[], hedge = false) {
  const put = (x: number, y: number) => {
    const t = m.get(x, y);
    if (t === '=') { if (!m.hasObj(x, y)) { m.obj(x, y, 'gate_closed'); gates.push({ x, y }); } }
    else if (SOFT.includes(t)) { m.unobj(x, y); if (hedge) m.obj(x, y, 'hedge'); else m.set(x, y, 'x'); }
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
 * field north of the river; Odo's farm, the chicken coop and the cow pasture south of it. Laid out
 * in the towns' own coordinates (see layout.ts); the outskirts and the fence around them are built
 * in mainland.ts. `riverY(x)` is the river's top row.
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
  m.house(44, 50, 7, 6, 47, 'slate', false, { kind: 'bank' }); // bank
  m.obj(45, 51, 'bank_booth'); m.obj(49, 51, 'bookshelf'); m.obj(46, 53, 'rug_red'); m.obj(49, 54, 'potted_plant');
  m.obj(48, 51, 'candles');
  m.spawn(47, 52, 'tilda');
  road(47, 56, 47, 61);
  m.house(47, 43, 9, 6, 51, 'thatch', true, { kind: 'inn', sign: 'mug' }); // the Gilded Goose
  m.obj(54, 44, 'range'); m.obj(48, 44, 'barrel'); m.obj(49, 44, 'barrel'); m.obj(48, 46, 'table'); m.obj(53, 46, 'table'); m.obj(50, 45, 'rug_green');
  m.obj(50, 44, 'back_bar'); m.obj(51, 44, 'back_bar'); m.obj(49, 46, 'stool'); m.obj(52, 46, 'stool');
  m.spawn(51, 45, 'pell');
  m.spawn(49, 47, 'patron'); m.spawn(54, 45, 'patron2');
  const goose = local(GOOSE_TRAPDOOR);
  m.obj(goose.x, goose.y, 'trapdoor'); // Rats in the Cellar
  m.link(goose.x, goose.y, 'sewers', 4, 3, 'object', 'You climb down into the cellar. It smells of spilt ale and wet fur.');
  road(51, 49, 51, 61);
  m.house(57, 43, 6, 5, 59, 'terracotta', false, { kind: 'shop', sign: 'sack' }); // general store
  m.obj(58, 44, 'crate'); m.obj(61, 44, 'cupboard'); m.obj(58, 45, 'barrel');
  m.obj(59, 44, 'shelf_goods'); m.obj(60, 44, 'shelf_goods');
  m.spawn(60, 45, 'gus');
  road(59, 48, 59, 50);
  m.house(67, 43, 6, 5, 69, 'moss', false, { kind: 'shop', sign: 'map' }); // Fen's map room
  m.obj(68, 44, 'bookshelf'); m.obj(70, 44, 'bookshelf'); m.obj(71, 44, 'map_table'); m.obj(69, 45, 'rug_blue');
  m.spawn(70, 45, 'fen');
  road(69, 48, 69, 50);
  m.house(75, 43, 9, 9, 79, 'slate', false, { kind: 'chapel' }); // the Lantern Order chapel
  m.obj(79, 44, 'altar'); m.obj(76, 44, 'potted_plant'); m.obj(82, 44, 'potted_plant'); m.obj(78, 47, 'rug_red');
  m.obj(77, 44, 'candles'); m.obj(81, 44, 'candles');
  for (const y of [48, 50]) for (const x of [76, 77, 81, 82]) m.obj(x, y, 'pew');
  m.spawn(77, 49, 'worshipper'); m.spawn(81, 49, 'worshipper2');
  m.spawn(80, 46, 'aldous');
  road(79, 52, 79, 54); road(72, 54, 79, 54); road(72, 54, 72, 61);
  m.house(76, 56, 7, 5, 78, 'terracotta', true, { kind: 'shop', sign: 'sword' }); // Hobb's Arms & Armour
  m.obj(77, 57, 'cupboard'); m.obj(81, 57, 'crate'); m.obj(81, 58, 'barrel');
  m.obj(78, 57, 'weapon_rack'); m.obj(80, 57, 'armour_stand');
  m.spawn(79, 58, 'hobb');
  road(78, 61, 78, 61);
  m.blob(87, 57, 3, 2.5, 's', 0.15, 82, ['.', ',', ':']); // the forge yard
  m.obj(86, 56, 'furnace'); m.obj(88, 58, 'anvil'); m.obj(89, 56, 'barrel');
  road(83, 61, 86, 59);

  // ── south of the road, north of the river ──
  m.house(42, 66, 6, 5, 44, 'moss', false, { kind: 'shop', sign: 'herb' }); // Wynne's herb cottage
  m.obj(46, 67, 'potted_plant'); m.obj(43, 67, 'cupboard');
  m.obj(45, 67, 'herb_rack');
  m.spawn(44, 68, 'wynne');
  for (const [x, y] of [[42, 72], [45, 73], [49, 68]] as const) m.obj(x, y, 'herb_bush');
  m.house(50, 66, 6, 5, 52, 'terracotta', true, { kind: 'shop', sign: 'pot' }); // Yara's pottery
  m.obj(51, 67, 'barrel'); m.obj(54, 67, 'table');
  m.obj(52, 67, 'shelf_pots'); m.obj(53, 67, 'shelf_pots');
  m.spawn(53, 68, 'yara');
  // Their doors face south, so a lane runs along their fronts and up between them to the road.
  road(44, 71, 52, 71); road(48, 71, 48, 64);
  m.fence(56, 66, 8, 9, [{ x: 63, y: 70 }]); // the graveyard
  for (const [x, y] of [[58, 68], [60, 68], [58, 71], [60, 71], [62, 68], [58, 73], [61, 73]] as const) m.obj(x, y, 'tombstone');
  m.spawn(62, 71, 'moss');
  m.spawn(59, 70, 'duchess'); // A Hen's Tale: Odo's runaway hen
  const grate = local(TOWN_GRATE);
  m.obj(grate.x, grate.y, 'sewer_grate');
  m.link(grate.x, grate.y, 'sewers', 41, 21, 'object', 'You lift the grate and climb down the rungs into the dark.');
  m.house(70, 65, 6, 5, 72, 'slate', false, { kind: 'guard' }); // militia post
  m.obj(71, 66, 'crate'); m.obj(74, 66, 'barrel');
  m.obj(72, 66, 'weapon_rack'); m.obj(73, 66, 'armour_stand');
  m.spawn(73, 67, 'cord');
  m.house(78, 65, 5, 5, 80, 'thatch'); // cottages
  m.obj(79, 66, 'bed'); m.obj(80, 66, 'fireplace'); m.obj(81, 66, 'table');
  m.house(85, 65, 5, 5, 87, 'moss', true);
  m.obj(86, 66, 'bed_blue'); m.obj(87, 66, 'fireplace'); m.obj(88, 66, 'potted_plant');
  road(66, 70, 87, 70); // a lane along the doors of the militia post and the cottages, from the south road
  m.obj(69, 75, 'windmill');
  m.spawn(67, 75, 'bess');
  m.fence(73, 71, 15, Math.max(5, riverY(80) - 72), [{ x: 73, y: 73 }]); // the wheat field
  for (let y = 72; y < riverY(80) - 2; y++) for (let x = 74 + (y % 2); x < 87; x += 2) m.obj(x, y, 'wheat');
  for (const [x, y] of [[84, 72], [86, 72], [85, 73]] as const) m.obj(x, y, 'blighted_wheat'); // The Lantern's Call

  // ── south of the river: Odo's farm ──
  m.house(54, 90, 7, 5, 57, 'thatch', true);
  m.obj(55, 91, 'bed'); m.obj(57, 91, 'fireplace'); m.obj(59, 91, 'table'); m.obj(56, 92, 'rug_green'); m.obj(58, 92, 'stool');
  road(57, 95, 63, 95);
  m.spawn(58, 97, 'odo');
  m.obj(60, 97, 'tanning_rack');
  m.fence(43, 95, 9, 7, [{ x: 51, y: 98 }]); // chicken coop
  m.spawn(47, 98, 'chicken', 4, 2, 11);
  road(52, 98, 57, 96);
  m.fence(68, 92, 16, 11, [{ x: 68, y: 96 }]); // cow pasture
  m.spawn(76, 97, 'cow', 5, 4, 13);
  m.spawn(58, 103, 'farm_rat', 3, 3, 17);
  m.scatter(40, 86, 50, 24, ['oak', 'tree', 'birch'], 18, 91);

  // River fishing either side of the bridge: trout with bait, salmon (and trout) with a fly rod.
  for (const x of [57, 61, 69, 74]) m.obj(x, riverY(x), 'river_spot');

  // ── S10 town quests ──
  // Weeds and Wonders: three herbs Wynne's riddles describe, and three look-alikes.
  for (const [x, y, id] of [[63, 55, 'sweet_cicely_patch'], [48, 79, 'hemlock_patch'], [57, 67, 'feverfew_patch'],
    [68, 77, 'chamomile_patch'], [70, 78, 'comfrey_patch'], [91, 68, 'foxglove_patch']] as const) m.obj(x, y, id);
  m.spawn(63, 57, 'tam'); m.spawn(75, 53, 'mabb'); m.spawn(72, 52, 'jory'); // Cord's Warning
  m.spawn(67, 67, 'drill_rig'); // Militia Drill
  m.obj(60, 37, 'fallen_log'); // Bandages: where the woodcutters were hurt
  m.obj(52, 44, 'contract_board'); // in the Gilded Goose
  m.unobj(76, 76); m.obj(76, 76, 'bowed_wheat'); // Harvest Give

  // ── townsfolk ──
  m.spawn(62, 60, 'townsfolk'); m.spawn(67, 63, 'townsfolk2'); m.spawn(55, 62, 'townsfolk3'); m.spawn(75, 62, 'townsfolk4');
  m.spawn(66, 58, 'townsfolk'); m.spawn(48, 60, 'townsfolk2');

  // ── landmarks ──
  m.landmark(45, 52, 'bank', 'Bank');
  m.landmark(54, 45, 'tavern', 'The Gilded Goose (range, contracts)');
  m.landmark(60, 45, 'general', "Gus's general store · buys anything");
  m.landmark(59, 52, 'bakery', "Baker's stall · buys bread & grain");
  m.landmark(70, 52, 'silk', 'Silk stall · buys silk');
  m.landmark(59, 57, 'spice', 'Spice stall · buys spices');
  m.landmark(70, 57, 'gems', 'Gem stall · buys gems');
  m.landmark(70, 45, 'maps', "Fen's map room");
  m.landmark(44, 68, 'herbs', "Wynne's herb cottage");
  m.landmark(53, 68, 'pottery', "Yara's pottery");
  m.landmark(79, 45, 'shrine', 'Chapel altar');
  m.landmark(79, 58, 'arms', "Hobb's Arms & Armour · buys metal");
  m.landmark(87, 57, 'smithing', 'Forge');
  m.landmark(80, 74, 'forage', 'Wheat field');
  m.landmark(65, riverY(65), 'fishing', 'River (trout, salmon)');
  m.landmark(47, 98, 'chickens', 'Chicken coop');
  m.landmark(76, 97, 'goats', 'Cow pasture');
  m.landmark(60, 97, 'crafting', 'Tanning rack');
  m.landmark(58, 103, 'combat', 'Farm rats');
}
