import { hash2 } from '../../../../core/rng';
import { BRINDLEWICK_AREA, BRINDLEWICK_RESPAWN, buildBrindlewick } from './brindlewick';
import { MapBuilder, type MapData, type TileCode } from '../../../maps/builder';
import { OBJECTS } from '../../../objects';
import { HOLLOW_START } from './hollow';
import { EAST_OX as E, MAINLAND_H as H, MAINLAND_W as W, NORTH_GATE, TOWN_OY, port } from './layout';

/** The old mainland's width: the land east of Gull Water is laid out in its coordinates, shifted E columns east. */
const OW = W - E;

/** Smooth 1-D noise in [-1, 1] along `t`, for wobbling coastlines. */
function wobble(t: number, seed: number, scale = 6): number {
  const i = Math.floor(t / scale), f = t / scale - i;
  const a = hash2(i, 0, seed), b = hash2(i + 1, 0, seed);
  const s = f * f * (3 - 2 * f);
  return (a + (b - a) * s) * 2 - 1;
}

/** Smooth 2-D value noise in [0, 1), features about `scale` tiles across. */
function noise(x: number, y: number, seed: number, scale: number): number {
  const fx = x / scale, fy = y / scale, xi = Math.floor(fx), yi = Math.floor(fy);
  const tx = fx - xi, ty = fy - yi, sx = tx * tx * (3 - 2 * tx), sy = ty * ty * (3 - 2 * ty);
  const a = hash2(xi, yi, seed), b = hash2(xi + 1, yi, seed), c = hash2(xi, yi + 1, seed), d = hash2(xi + 1, yi + 1, seed);
  return a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy;
}
const fbm = (x: number, y: number, seed: number, scale: number) => noise(x, y, seed, scale) * 0.65 + noise(x, y, seed + 5, scale / 2.3) * 0.35;

// ── the towns' coastlines, in the towns' own coordinates (y as the towns' code writes it) ──

/** West edge of Gullwind's land at row y: a ragged coast with the lighthouse point and the cove. */
function gullCoast(y: number): number {
  let x = 7 + Math.round(wobble(y, 3, 5));
  if (y >= 37 && y <= 47) x -= Math.round(4 * Math.sin(((y - 37) / 10) * Math.PI)); // lighthouse point
  if (y >= 85 && y <= 101) x += Math.round(6 * Math.sin(((y - 85) / 16) * Math.PI)); // smugglers' cove
  return x;
}

/** East edge of Gullwind's land at row y: the tidal inlet (Gull Water) runs beyond it, widening to the south. */
function gullEast(y: number): number {
  return 33 + Math.round(wobble(y, 5, 7)) - (y > 80 ? Math.round((y - 80) / 10) : 0);
}

/** West edge of the land beyond the inlet. */
function eastWest(y: number): number { return 37 + Math.round(wobble(y, 7, 8)); }

/** The first mainland's land east of the inlet (kept, so the towns stand exactly where they did). */
function inOldEastLand(x: number, y: number): boolean {
  const dx = (x - 100) / 70, dy = (y - 63) / 58;
  const a = Math.atan2(dy, dx) * 30;
  const edge = 1 + wobble(a, 13, 4) * 0.16 + wobble(a, 14, 1.5) * 0.05;
  return x < 171 && y > 4 && y < 123 && dx ** 4 + dy ** 4 < edge ** 4;
}

/**
 * The river's top row at x, in the towns' coordinates: through Brindlewick, then winding wider
 * and further south-east into Fenwick Bog.
 */
function riverY(x: number): number {
  const meander = x > 100 ? Math.round(wobble(x, 29, 13) * 5 * Math.min(1, (x - 100) / 24)) : 0;
  return 80 + Math.round(wobble(x, 23, 9) * 2) + (x > 120 ? Math.round((x - 120) / 3) : 0) + meander;
}

/**
 * The lower river (S11a), in Gullwind's coordinates (mainland columns, the towns' rows): its top and
 * bottom rows at column x. It leaves Brindlewick 3 tiles wide, bends, and widens into the reedy
 * estuary where it meets Gull Water.
 */
export function lowerRiver(x: number): [number, number] {
  const base = riverY(x - E);
  const t = Math.max(0, Math.min(1, (E + 30 - x) / (E - 6)));
  const bend = Math.round(wobble(x, 113, 11) * 3 * Math.max(0, Math.min(1, (E + 34 - x) / 10, (x - 34) / 10)));
  const wide = Math.round(t * t * 6);
  return [base + bend - Math.round(wide * 0.3), base + bend + 2 + wide];
}

/** The new land between Gull Water and Brindlewick's outskirts (S11a), in Gullwind's coordinates. */
function inRiverland(x: number, ly: number): boolean {
  if (x > E + 50 || x < eastWest(ly)) return false;
  const north = 29 + Math.round(wobble(x, 111, 7) * 2);
  const south = 114 + Math.round(wobble(x, 112, 8) * 4 + wobble(x, 114, 3));
  return ly >= north && ly <= south;
}

// ── the wider mainland, in the old mainland's coordinates (shifted E columns east) ──

/** The mainland beyond the inlet: a big landmass whose coast wanders in bays, coves and headlands. */
function inLand(x: number, y: number): boolean {
  const dx = Math.abs(x - 160) / 112, dy = Math.abs(y - 120) / 104;
  const a = Math.atan2(y - 120, x - 160) * 40;
  const edge = 1 + (fbm(x, y, 43, 26) - 0.5) * 0.42 + wobble(a, 41, 4) * 0.05 + wobble(a, 42, 1.4) * 0.02;
  return x < OW - 4 && y > 3 && y < H - 4 && dx ** 3 + dy ** 3 < edge;
}

/** West coast of the land beyond the inlet at mainland row y: Gull Water by the towns, open sea north and south. */
function westCoast(y: number): number {
  const ly = y - TOWN_OY;
  if (ly >= 30 && ly <= 128) return eastWest(ly);
  if (ly < 30) return eastWest(30) + Math.round((30 - ly) * 0.32 + (wobble(y, 51, 11) * 6 + wobble(y, 52, 4) * 2) * Math.min(1, (30 - ly) / 10));
  return eastWest(128) + Math.round((ly - 128) * 0.55 + (wobble(y, 53, 9) * 4 + wobble(y, 54, 3)) * Math.min(1, (ly - 128) / 10));
}

/** The Sunscar road's isthmus: a neck of land running off the south edge of the map. */
const isthmus = (x: number, y: number) => y >= 220 && x >= 121 + Math.round(wobble(y, 57, 5) * 2) && x <= 139 + Math.round(wobble(y, 58, 5) * 2);

/**
 * Hedgerows round Brindlewick's outskirts (old mainland coordinates), with the militia's barred
 * gates where the roads leave. They hold back the regions not built yet; each goes when its region
 * opens (docs/10 §1c).
 */
const EAST_HEDGE: [number, number][] = [[150, 0], [151, 20], [150, 38], [147, 60], [146, 87.5], [150.5, 91], [152, 104], [149, 127], [151, 150], [148, 175], [152, 200], [150, 239]];
const SOUTH_HEDGE: [number, number][] = [[108, 230], [124, 229], [140, 230], [156, 229]];

type Region = 'town' | 'outskirts' | 'mossgrove' | 'copperhill' | 'fenwick' | 'wilds';
/** Which part of the mainland a tile belongs to, for its scenery. */
function regionAt(gx: number, y: number): Region {
  if (gx < 36 && y > 92 && y < 180) return 'town'; // Gullwind
  const x = gx - E; // the rest is laid out in the old mainland's coordinates
  if (x >= 37 && x <= 97 && y >= 100 && y <= 176) return 'town'; // Brindlewick
  if (y < 86 + wobble(x, 61, 9) * 2 && x < 160 + wobble(y, 62, 9) * 8) return 'mossgrove';
  if (x >= 150 && y < 112 + wobble(x, 63, 9) * 6) return 'copperhill';
  if (x >= 156 && y >= 138 + wobble(x, 64, 9) * 6) return 'fenwick';
  if (x < 150 && y >= 86) return 'outskirts';
  return 'wilds';
}

/**
 * The mainland (344 × 240). Gullwind Port fills the western headland. Gull Water, a tidal inlet,
 * separates it from the lower river's country: the River Road runs east from the bridge along the
 * river's north bank, past the Saltings, Thistledown Farm and the Old Weir, to Brindlewick (S11a).
 * Brindlewick sits in a ring of outskirts (meadows, copses, a stream, the south meadows down to the
 * Sunscar border), fenced off from the regions beyond: Mossgrove Woods to the north, Copperhill's
 * hills to the north-east, Fenwick Bog to the south-east. Those regions are rough terrain until
 * their sessions (S9–S17).
 *
 * Three frames of coordinates (see layout.ts): Gullwind and the River Road use mainland columns
 * and the towns' rows (`port`); Brindlewick uses the towns' coordinates shifted E columns east
 * (`town`); the land beyond is laid out in the old mainland's coordinates, shifted E columns east.
 */
export function buildMainland(): MapData {
  const m = new MapBuilder(W, H, '~');
  const SOFT: TileCode[] = ['.', ',', ':', 's'];

  // ── land ──
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const ly = y - TOWN_OY, ex = x - E;
    const gull = ly >= 36 + Math.round(wobble(x, 9, 5)) && ly <= 107 + Math.round(wobble(x, 11, 5)) && x >= gullCoast(ly) && x <= gullEast(ly);
    const east = ex >= westCoast(y) && (inLand(ex, y) || inOldEastLand(ex, ly));
    if (gull || east || inRiverland(x, ly) || isthmus(ex, y)) m.set(x, y, '.');
  }

  // ── water: Gullwind's brook, the river, Fenwick's pools, Mossgrove's stream and lake, tarns and ponds ──
  m.shifted(0, TOWN_OY, () => {
    for (let x = 8; x <= 27; x++) { // the brook that runs into the sea south of Gullwind (trout at its mouth)
      const y = 91 + Math.round(wobble(x, 19, 6));
      m.set(x, y, '~'); m.set(x, y + 1, '~');
    }
    m.blob(28, 91.5, 2.2, 1.8, '~', 0.1, 20); // the spring pool it rises from
    for (let x = 35; x <= E + 34; x++) { // the lower river, out to Gull Water
      const [top, bot] = lowerRiver(x);
      for (let y = top; y <= bot; y++) m.set(x, y, '~');
    }
  });
  m.shifted(E, 0, () => {
    for (let x = 34; x <= 246; x++) {
      const w = x > 150 ? 4 : 3;
      for (let i = 0; i < w; i++) m.set(x, riverY(x) + TOWN_OY + i, '~');
    }
    for (let i = 0; i < 34; i++) {
      const x = 170 + hash2(i, 0, 25) * 100, y = 150 + hash2(i, 1, 25) * 75;
      m.blob(x, y, 1.5 + hash2(i, 2, 25) * 3.5, 1 + hash2(i, 3, 25) * 2.5, '~', 0.35, 30 + i, ['.']);
    }
    m.blob(147, 24, 2.2, 1.6, '~', 0.2, 27, ['.']); // the spring the Mossgrove stream rises from
    m.curve([[147, 25], [142, 36], [132, 52], [127, 74], [124, 98], [120, 118], [118, riverY(118) + TOWN_OY + 1]], '~', 2, { only: ['.'], wander: 3, seed: 21 });
    m.blob(96, 42, 8, 5, '~', 0.18, 22, ['.']); // Mossgrove's lake
    m.blob(236, 56, 4, 3, '~', 0.2, 23, ['.']); // a tarn above Copperhill
    m.blob(104, 200, 4, 2.6, '~', 0.2, 24, ['.']); // a pond in the south meadows
    m.blob(126, 104, 2.5, 1.8, '~', 0.2, 26, ['.']); // and one by the stream
  });

  m.edge('.', '~', ':', 1); // beaches and sandy banks

  // Stony ground on Copperhill, flower meadows around the towns and to the south.
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    if (m.get(x, y) !== '.') continue;
    const r = regionAt(x, y);
    if (r === 'copperhill' && fbm(x, y, 71, 9) > 0.56) m.set(x, y, 's');
    else if ((r === 'outskirts' || r === 'wilds') && fbm(x, y, 72, 7) > 0.66) m.set(x, y, ',');
    else if (r === 'mossgrove' && fbm(x, y, 73, 6) > 0.74) m.set(x, y, ',');
  }

  // ── the towns, each in its own coordinates, and the River Road between them ──
  let quiet: Quiet[] = [];
  m.shifted(0, TOWN_OY, () => {
    buildGullwind(m, SOFT);
    quiet = buildRiverland(m, SOFT).map((r) => ({ ...r, y: r.y + TOWN_OY }));
    buildOldRoad(m, SOFT);
  });
  m.shifted(E, TOWN_OY, () => {
    m.line(37, 62, 64, 62, '=', 2, SOFT); // the west lane into Brindlewick, where the River Road arrives
    buildBrindlewick(m, riverY);
  });
  m.shifted(0, TOWN_OY, () => gullwindLife(m));

  m.shifted(E, 0, () => {
    // ── roads beyond the towns, winding, with bridges where they cross water ──
    const road = (pts: [number, number][], seed: number) => m.curve(pts, '=', 2, { only: SOFT, bridge: true, wander: 1.4, seed });
    const T = (x: number, y: number): [number, number] => [x, y + TOWN_OY];
    const gate = { x: NORTH_GATE.x - E, y: NORTH_GATE.y };
    road([T(64, 62), T(64, 44), [64, 96], [64, 86], [66, 74], [74, 58], [86, 40], [100, 32], [112, 30]], 3); // north into Mossgrove
    road([T(64, 62), T(96, 63), [118, 126], [136, 124], [149, 127], [172, 121], [198, 118], [222, 100], [232, 76]], 4); // east to Copperhill
    road([[198, 118], [204, 138], [212, 158], [222, 178]], 5); // down to Fenwick
    road([[112, 30], [140, 32], [170, 38], [204, 52], [232, 76]], 6); // through the woods to the hills
    road([T(64, 104), [66, 182], [78, 196], [100, 210], [122, 222], [130, 239]], 7); // south to the Sunscar border

    townWall(m);
    m.shifted(0, TOWN_OY, () => brindlewickLife(m)); // dressed last, once the roads and the watch are in

    // ── hedgerows round the outskirts, with barred gates on the roads (until each region is built) ──
    const gates: { x: number; y: number }[] = [];
    for (const line of [EAST_HEDGE.slice(8), SOUTH_HEDGE, [[151, 150], [149, 140], [190, 140], [235, 140], [287, 140]] as [number, number][]]) {
      // Where a road runs along the hedge, only its first three tiles are gated; the hedge takes the rest.
      for (const c of m.boundary('hedge', line, { roadRun: 3 })) if (c.road) {
        m.obj(c.x, c.y, 'gate_closed');
        gates.push(c);
      }
    }
    /** A signpost by a gate, on the nearest free verge (never on the road itself). */
    const sign = (x0: number, y0: number) => {
      for (let r = 0; r < 4; r++) for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) {
        const x = x0 + i, y = y0 + j;
        if (Math.max(Math.abs(i), Math.abs(j)) !== r || !SOFT.includes(m.get(x, y)) || m.hasObj(x, y)) continue;
        m.obj(x, y, 'signpost_gate');
        return;
      }
    };
    const woodlandGate = gates.find((g) => g.x > 140 && g.y < 90);
    const eastGate = gates.find((g) => g.x > 140 && g.y >= 90 && g.y < 200), southGate = gates.find((g) => g.y > 220);
    m.spawnNear(gate.x + 1, gate.y - 2, 'gate_guard'); // the militia post just outside the town wall's north gateway
    if (woodlandGate) { m.spawn(woodlandGate.x - 2, woodlandGate.y, 'gate_guard'); sign(woodlandGate.x - 3, woodlandGate.y - 2); }
    if (eastGate) { m.spawnNear(eastGate.x, eastGate.y - 2, 'gate_guard'); sign(eastGate.x - 3, eastGate.y - 2); }
    if (southGate) { m.spawn(southGate.x, southGate.y - 2, 'gate_guard'); sign(southGate.x - 2, southGate.y - 3); }

    buildMossgrove(m, SOFT);
    buildCopperhill(m, SOFT);

    // Gulls on the beaches nearest the south and north shores (the coast is noise, so search for sand).
    const beach = (x0: number, y0: number) => {
      for (let r = 0; r < 30; r++) for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) {
        if (Math.max(Math.abs(i), Math.abs(j)) !== r) continue;
        if (m.get(x0 + i, y0 + j) === ':' && !m.hasObj(x0 + i, y0 + j)) return { x: x0 + i, y: y0 + j };
      }
      return { x: x0, y: y0 };
    };
    for (const [x, y, n] of [[110, 228, 3], [48, 80, 2], [232, 26, 2]] as const) {
      for (let i = 0; i < n; i++) { const b = beach(x + i * 4, y); m.spawn(b.x, b.y, 'gull'); }
    }
  });

  quiet.push({ x: E + 45, y: TOWN_OY + 87, w: 9, h: 7 }); // Odo's cottage garden
  quiet.push({ x: E + 75, y: 58, w: 20, h: 19 }, { x: E + 87, y: 23, w: 12, h: 10 });
  quiet.push({ x: E + 211, y: 62, w: 40, h: 29 });
  decorate(m, quiet);
  gatherClutter(m);
  shapeLand(m);
  // Lived-on ground: the towns' streets and yards, the farmyards.
  m.shifted(E, TOWN_OY, () => { m.wearArea(38, 41, 56, 40); m.wearArea(50, 85, 18, 18, 1.2); });
  m.shifted(0, TOWN_OY, () => { m.wearArea(2, 36, 32, 60, 0.9); m.wearArea(50, 44, 18, 14, 1.2); });

  // ── landmarks beyond the gates (charted by The Unfinished Map) ──
  m.shifted(E, 0, () => {
    m.landmark(92, 52, 'woodcutting', 'Mossgrove Woods');
    m.landmark(226, 70, 'mining', 'Copperhill');
    m.landmark(224, 192, 'forage', 'Fenwick Bog');
  });

  return m.build('mainland', 'The Mainland', port(5, 62), BRINDLEWICK_RESPAWN, { homeArea: BRINDLEWICK_AREA, fog: true });
}

/** Copperhill's working village, forge and accessible surface mine. */
function buildCopperhill(m: MapBuilder, soft: TileCode[]) {
  m.boundary('stone', [[211, 61], [250, 61], [250, 91], [211, 91], [211, 61]], { roadRun: 4 });
  m.house(215, 64, 9, 6, 219, 'slate', true, { kind: 'inn', sign: 'mug' });
  for (const [x, y, id] of [[216, 65, 'fireplace'], [221, 65, 'table_long'], [217, 67, 'stool'], [221, 67, 'bed'],
    [223, 65, 'barrels'], [219, 67, 'stool']] as const) m.obj(x, y, id);
  m.house(230, 64, 8, 6, 234, 'slate', true, { kind: 'shop', sign: 'axe' });
  for (const [x, y, id] of [[231, 65, 'barrels'], [236, 65, 'crates'], [235, 67, 'table_long']] as const) m.obj(x, y, id);
  m.house(240, 66, 7, 5, 243, 'slate', true);
  for (const [x, y, id] of [[241, 67, 'bed'], [245, 67, 'fireplace'], [243, 68, 'table_long']] as const) m.obj(x, y, id);
  m.line(219, 70, 225, 75, '=', 1, soft);
  m.line(234, 70, 232, 76, '=', 1, soft);
  m.line(243, 71, 238, 78, '=', 1, soft);
  place(m, [[234, 79, 'furnace'], [236, 79, 'furnace'], [233, 82, 'anvil'],
    [235, 82, 'anvil'], [237, 82, 'anvil'], [238, 80, 'copper_seam'],
    [230, 82, 'crates'], [231, 84, 'barrels'], [218, 72, 'hitching_rail_long'],
    [224, 71, 'trough'], [220, 74, 'straw'], [223, 74, 'straw'],
    [228, 74, 'street_lamp'], [229, 85, 'cart_goods_long'], [227, 85, 'sacks']]);
  m.spawn(216, 68, 'patron'); m.spawn(222, 68, 'patron2');
  m.spawn(225, 73, 'stablemaster_copperhill');
  m.spawn(222, 73, 'horse'); m.spawn(220, 73, 'horse_grey');
  m.spawn(233, 67, 'deryn'); m.spawn(240, 79, 'granna'); m.spawn(236, 72, 'duggan');
  for (const [x, y] of [[228, 77], [231, 80], [241, 84], [244, 79], [244, 69]] as const) m.spawnNear(x, y, 'copperhill_miner');
  m.spawnNear(211, 78, 'watchman'); m.spawnNear(232, 90, 'watchman');
  m.wearArea(211, 61, 40, 31, 1.1);
  m.landmark(234, 78, 'smithing', 'Copperhill forge');
  m.landmark(234, 69, 'ore', 'Ore and tools · buys ore');
  m.blob(258, 79, 10, 11, 's', 0.18, 87, soft);
  m.wearArea(251, 69, 17, 20, 1.2);
  place(m, [[253, 72, 'cart_goods_long'], [251, 74, 'crates'], [264, 74, 'firewood'],
    [264, 86, 'barrels'], [191, 110, 'firewood'], [189, 111, 'crates'], [190, 109, 'range']]);
  for (const [x, y, id] of [
    [255, 75, 'iron_rock'], [258, 76, 'iron_rock'], [255, 79, 'iron_rock'],
    [260, 80, 'coal_rock'], [262, 77, 'coal_rock'], [259, 83, 'silver_rock'],
    [252, 83, 'clay_rock'], [263, 83, 'gem_rock'],
  ] as const) m.prop(x, y, id);
  m.wide(259, 68, 'quarry_entrance');
  m.link(259, 68, 'quarry', 12, 5, 'object', 'You duck under the lintel into the dark.');
  m.link(260, 68, 'quarry', 12, 5, 'object', 'You duck under the lintel into the dark.');
  m.landmark(259, 68, 'mining', 'Old Quarry Depths');
  for (const [x, y, id] of [[255, 70, 'kobold'], [260, 72, 'kobold'],
    [263, 87, 'rock_beetle'], [258, 89, 'rock_beetle'],
    [188, 117, 'road_bandit'], [193, 113, 'road_bandit']] as const) m.spawnNear(x, y, id);
}

/** A working camp and lodge, with small groups kept to their own parts of the woods. */
function buildMossgrove(m: MapBuilder, soft: TileCode[]) {
  m.house(79, 61, 7, 5, 82, 'thatch', true, { kind: 'shop', sign: 'axe' });
  m.obj(80, 62, 'fireplace'); m.obj(83, 62, 'table_long'); m.obj(85, 63, 'stool');
  m.house(89, 70, 6, 5, 92, 'thatch', true);
  m.obj(90, 71, 'bed'); m.obj(93, 71, 'fireplace'); m.obj(92, 72, 'table_long');
  m.line(82, 66, 77, 59, '=', 1, soft);
  m.line(83, 67, 92, 75, '=', 1, soft);
  m.spawn(82, 63, 'camp_sawyer');
  m.spawnNear(88, 68, 'camp_cook');
  m.spawnNear(103, 53, 'thessaly');
  m.prop(76, 64, 'animal_tracks');
  m.prop(78, 70, 'slate_rock');
  place(m, [[87, 64, 'firewood'], [88, 66, 'barrels'], [85, 68, 'straw'], [90, 67, 'crates'], [88, 69, 'range']]);
  m.wearArea(77, 60, 18, 16, 1.1);
  m.landmark(82, 65, 'woodshop', "Woodcutters' camp · buys logs and planks");
  m.landmark(88, 69, 'cooking', 'Woodcutters’ camp range');

  m.house(89, 25, 7, 5, 92, 'moss', true);
  m.obj(90, 26, 'bed'); m.obj(94, 26, 'fireplace'); m.obj(92, 27, 'table_long');
  m.line(92, 30, 96, 32, '=', 1, soft);
  m.spawn(93, 28, 'ranger_ilsa');
  m.wearArea(88, 24, 9, 8, 0.8);
  cliffLine(m, { x0: 104, x1: 122, gaps: [[107, 109], [119, 120]], y: (x) => 15 + Math.round(wobble(x, 161, 6)) }, soft);
  const wide = (x0: number, y0: number, id: string) => {
    for (let r = 0; r <= 5; r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
      if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
      const x = x0 + dx, y = y0 + dy;
      if (!soft.includes(m.get(x, y)) || !soft.includes(m.get(x + 1, y)) || m.hasObj(x, y) || m.hasObj(x + 1, y)) continue;
      m.wide(x, y, id);
      return { x, y };
    }
    throw new Error(`No space for ${id} in Mossgrove`);
  };
  const stump = wide(99, 55, 'elder_stump');
  m.prop(107, 34, 'singing_stone');
  m.prop(97, 58, 'weeping_oak');
  const warren = wide(75, 43, 'warren_entrance');
  const fort = wide(91, 47, 'fort_entrance');
  const hollow = wide(123, 30, 'hollow_entrance');
  if (m.get(147, 24) === '~') m.obj(147, 24, 'woodland_waterfall');
  // The Sleeping Grove: old oaks east of the weeping oak (a Hollin sleeper in every trunk), with their deadfall at the edge.
  for (const [x, y] of [[109, 61], [112, 63], [108, 65], [113, 60]] as const) m.prop(x, y, 'sleeping_oak', false, 3);
  for (const [x, y] of [[111, 62], [110, 64], [112, 66]] as const) m.prop(x, y, 'deadfall', true, 3);
  m.landmark(stump.x, stump.y, 'woodcutting', 'Elder Stump');
  m.landmark(107, 34, 'forage', 'Singing stone');
  m.link(warren.x, warren.y, 'warren', 7, 19, 'object', 'You duck into the cave. It smells of smoke and wet goblin.');
  m.link(warren.x + 1, warren.y, 'warren', 7, 19, 'object', 'You duck into the cave. It smells of smoke and wet goblin.');
  m.link(fort.x, fort.y, 'hill_fort', 21, 30, 'object', 'You climb the stony track to the fort.');
  m.link(fort.x + 1, fort.y, 'hill_fort', 21, 30, 'object', 'You climb the stony track to the fort.');
  m.landmark(fort.x, fort.y, 'combat', 'Hill Fort');
  m.landmark(warren.x, warren.y, 'combat', 'Goblin Warren');
  m.link(hollow.x, hollow.y, 'hollow', HOLLOW_START.x, HOLLOW_START.y, 'object', 'You duck under the cut roots. The air is green and warm.');
  m.link(hollow.x + 1, hollow.y, 'hollow', HOLLOW_START.x, HOLLOW_START.y, 'object', 'You duck under the cut roots. The air is green and warm.');
  m.landmark(hollow.x, hollow.y, 'combat', 'Gnarlroot Hollow');
  m.landmark(112, 20, 'combat', 'Wolf ridge');
  m.landmark(113, 53, 'combat', 'Spider glade');
  for (const [x, y] of [[88, 46], [104, 45], [104, 39]] as const) m.prop(x, y, 'willow_tree');
  if (!m.prop(104, 51, 'herb_bush')) throw new Error('No space for the healer’s herb patch');
  m.prop(106, 49, 'woodland_herbs');
  m.prop(102, 52, 'woodland_mushrooms');
  m.prop(109, 57, 'woodland_mushrooms');
  for (let y = 44; y <= 49; y++) {
    let placed = false;
    for (let x = 89; x <= 104; x++) {
      if (m.get(x, y) !== '~' || m.hasObj(x, y)) continue;
      if (![[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => soft.includes(m.get(x + dx, y + dy)))) continue;
      m.obj(x, y, 'river_spot'); placed = true; break;
    }
    if (placed) break;
  }

  const group = (id: string, points: [number, number][], area: { x: number; y: number; w: number; h: number }) => {
    for (const [x, y] of points) m.spawn(x, y, id, 1, 0, 0, { packId: `mossgrove:${id}`, wanderArea: area });
  };
  group('goblin', [[78, 51], [81, 50], [83, 52]], { x: 74, y: 46, w: 13, h: 11 });
  group('forest_spider', [[111, 53], [114, 55], [117, 52]], { x: 107, y: 48, w: 14, h: 12 });
  group('wolf', [[111, 20], [114, 22], [117, 20]], { x: 107, y: 16, w: 15, h: 11 });
  group('thornling', [[124, 37], [127, 40]], { x: 120, y: 33, w: 12, h: 12 });
}

/**
 * Brindlewick's town wall (old mainland coordinates, so Brindlewick's own columns and rows + 64):
 * dry stone close round the houses in straight runs between corners at odd angles, north, west
 * and east, from the river and back to it, so the river guards the south. Roads pass through open gateways between stone piers,
 * each with a watchman; a fourth watches the bridge.
 */
function townWall(m: MapBuilder) {
  // Corners where the builders turned: an uneven polygon, not a rectangle.
  const line: [number, number][] = [
    [37.6, 145], [38.6, 124], [38.1, 112], [42.6, 105.4], [63.8, 105.4], [83.5, 103.2], [92.6, 107.4], [93.4, 126], [92.9, 145],
  ];
  const chain = m.boundary('stone', line);
  const centre = { x: 65.5, y: 125 };
  for (let i = 0; i < chain.length; i++) {
    if (!chain[i].road || chain[i - 1]?.road) continue; // the start of a gateway
    let j = i;
    while (chain[j + 1]?.road) j++;
    const piers = [chain[i - 1], chain[j + 1]].filter((c) => c && !c.road);
    for (const p of piers) m.obj(p.x, p.y, 'gate_pier');
    const p = piers[piers.length - 1] ?? chain[j];
    const dx = centre.x - p.x, dy = centre.y - p.y;
    m.spawnNear(p.x + (Math.abs(dx) > Math.abs(dy) ? Math.sign(dx) : 0), p.y + (Math.abs(dx) > Math.abs(dy) ? 0 : Math.sign(dy)), 'watchman');
  }
  // The bridge on the south road: a watchman at its north end.
  for (let y = 105; y < H; y++) if (m.get(64, y) === '_' || m.get(65, y) === '_') { m.spawnNear(66, y - 2, 'watchman'); break; }
}

// ── town life (S11 polish): what makes a street look lived in ──

type Props = [number, number, string][];
const place = (m: MapBuilder, props: Props) => {
  for (const [x, y, id] of props) {
    if (id === 'veg_bed') { if (!m.hasObj(x, y) && !m.hasObj(x + 1, y)) m.wide(x, y, id); continue; } // two tiles long, laid exactly
    m.prop(x, y, id, id === 'litter' || id === 'straw');
  }
};

/** Brindlewick, in its own coordinates: horses at the Goose, a busy market, lamps, gardens, pets. */
function brindlewickLife(m: MapBuilder) {
  place(m, [
    // The Gilded Goose: a hitching rail, a trough, straw, firewood by the wall.
    [53, 50, 'hitching_rail_long'], [56, 50, 'trough'], [53, 52, 'straw'], [55, 52, 'straw'], [46, 46, 'firewood'],
    // The market square: a carrier's cart being unloaded beside it, its load stacked by the wheel;
    // sacks of flour by the baker's stall; litter where the crowd stands, round the stalls.
    [74, 53, 'cart_goods_long'], [76, 53, 'goods'], [73, 55, 'straw'],
    [58, 53, 'sacks'], [60, 53, 'litter'], [69, 53, 'litter'], [60, 58, 'litter'], [69, 58, 'litter'], [64, 55, 'litter'],
    [66, 54, 'town_bench_long'], [57, 53, 'town_bench_long'],
    // Street lamps along the lanes.
    [49, 60, 'street_lamp'], [62, 60, 'street_lamp'], [74, 61, 'street_lamp'], [61, 64, 'street_lamp'],
    [54, 72, 'street_lamp'], [72, 71, 'street_lamp'], [42, 60, 'street_lamp'],
    // Flowers at the shop fronts and the chapel.
    [45, 56, 'planter'], [58, 49, 'planter'], [71, 49, 'planter'], [75, 53, 'cherry_tree'], [84, 52, 'cherry_tree'], [77, 54, 'rose_bush'], [81, 54, 'lavender'],
    // The cottages: hollyhocks against the walls, roses, lavender, firewood.
    [77, 66, 'hollyhock'], [83, 66, 'hollyhock'], [84, 66, 'rose_bush'], [90, 66, 'hollyhock'], [83, 68, 'firewood'], [77, 69, 'lavender'], [84, 69, 'lavender'],
    // Wynne's and Yara's: herbs and pots.
    [41, 67, 'lavender'], [41, 69, 'rose_bush'], [49, 67, 'hollyhock'], [56, 70, 'planter'], [43, 71, 'herb_pots'],
    // Their vegetable plot across the lane, and roses climbing the cottage walls.
    [47, 73, 'veg_bed'], [50, 73, 'veg_bed'], [47, 75, 'veg_bed'], [50, 75, 'veg_bed'], [41, 68, 'climbing_rose'], [77, 67, 'climbing_rose'],
    // The windmill: a hay cart, straw, sacks.
    [65, 77, 'cart_hay_long'], [67, 78, 'straw'], [71, 76, 'sacks'], [64, 74, 'straw'],
  ]);
  // Pigeons in the market square; pigs in the pen by Odo's.
  for (const [x, y] of [[62, 56], [64, 57], [67, 55], [65, 58], [60, 57]] as const) m.critter(x, y, 'pigeon');
  for (const [x, y] of [[46, 97], [48, 98]] as const) m.critter(x, y, 'pig');
  // The duck pond in the south meadow, with reeds at its rim, lilies, a bench, and its ducks.
  m.blob(80, 86, 3.4, 2.1, '~', 0.2, 131, ['.', ',']);
  for (const [x, y] of [[77, 87], [83, 85]] as const) if (m.get(x, y) !== '~' && !m.hasObj(x, y)) m.obj(x, y, 'reeds');
  for (const [x, y] of [[79, 85], [82, 87]] as const) if (m.get(x, y) === '~') m.obj(x, y, 'lilies');
  m.prop(80, 89, 'bench_long');
  m.critter(80, 86, 'duck'); m.critter(81, 86, 'duckling'); m.critter(81, 87, 'duckling'); m.critter(78, 86, 'duck');
  // Odo's farmhouse gets a picket-fenced cottage garden.
  m.fence(46, 88, 7, 5, [{ x: 52, y: 90 }], 'picket');
  place(m, [[49, 89, 'rose_bush'], [51, 89, 'rose_bush'], [47, 90, 'hollyhock'], [50, 90, 'lavender'], [52, 95, 'firewood'], [62, 96, 'straw'], [56, 97, 'cart_hay_long']]);
  for (const [x, y, id] of [[53, 51, 'horse'], [55, 51, 'horse_grey'], [62, 56, 'dog'], [75, 70, 'dog'], [50, 50, 'cat'], [86, 62, 'cat_black']] as const) m.spawnNear(x, y, id);
  m.spawnNear(56, 52, 'stablemaster_brindlewick');
}

/** Gullwind, in Gullwind's coordinates: a harbour town of carts, crates, gulls' leavings and cats. */
function gullwindLife(m: MapBuilder) {
  place(m, [
    // The quay: a cart being loaded from the dock yard, its sacks and kegs waiting by the wheel.
    [10, 77, 'cart_goods_long'], [12, 77, 'sacks'], [11, 75, 'litter'], [14, 76, 'litter'], [22, 74, 'litter'], [26, 63, 'litter'],
    // The Salt & Lantern: a hitching rail, a trough, straw.
    [24, 61, 'hitching_rail_long'], [27, 61, 'trough'], [23, 62, 'straw'], [18, 63, 'litter'],
    // Lamps and benches along the harbour street.
    [20, 64, 'street_lamp'], [28, 60, 'street_lamp'], [15, 74, 'street_lamp'], [9, 44, 'street_lamp'], [14, 39, 'town_bench_long'], [26, 76, 'town_bench_long'],
    // Flowers: planters by the doors, roses and hollyhocks by the cottages.
    [17, 60, 'planter'], [9, 47, 'planter'], [16, 52, 'rose_bush'], [21, 82, 'hollyhock'], [27, 80, 'rose_bush'], [13, 86, 'lavender'], [20, 86, 'firewood'],
    // Herb pots by a door, a rose up a cottage wall, and a vegetable patch behind the last cottage.
    [10, 71, 'herb_pots'], [17, 67, 'climbing_rose'], [28, 78, 'veg_bed'], [29, 80, 'veg_bed'],
  ]);
  for (const [x, y, id] of [[25, 60, 'horse_grey'], [20, 48, 'dog'], [25, 78, 'cat'], [14, 71, 'cat_black']] as const) m.spawnNear(x, y, id);
  m.spawnNear(29, 62, 'stablemaster_gullwind');
  for (const [x, y] of [[13, 76], [18, 75], [16, 77]] as const) m.critter(x, y, 'pigeon');
  // Seals loll on the sand under the headland, each a few rows apart.
  for (const y0 of [38, 45, 52]) {
    for (let x = 1; x < 14; x++) if (m.get(x, y0) === ':' && !m.hasObj(x, y0)) { m.critter(x, y0, 'seal'); break; }
  }
}

/** A rectangle (mainland coordinates) the scenery scatter leaves alone: a farmyard, the weir. */
type Quiet = { x: number; y: number; w: number; h: number };

/**
 * Where the old coast road's lamps stand (Lamp Roads), in Gullwind's coordinates (`port`), from
 * Brindlewick west to the lighthouse. The two at 78 and 50 were added with the River Road country (S11a).
 */
export const OLD_LAMPS: [number, number][] = [[E + 60, 39], [E + 54, 38], [E + 48, 37], [E + 42, 36], [78, 35], [50, 34], [30, 36], [22, 36], [14, 37]];
/** The old road's broken crossing over Gull Water: the footings stand on (35, 37), in Gullwind's coordinates. */
export const OLD_CROSSING = { x: 35, y: 37 };

/**
 * The old coast road (Lamp Roads), in Gullwind's coordinates: from Brindlewick's north road west
 * along the top of the outskirts and the River Road country, over Gull Water by the old bridge's
 * footings (Agility 10), and along the cliff top to the lighthouse door. Its lamps stand dark until
 * the quest lights them.
 */
function buildOldRoad(m: MapBuilder, soft: TileCode[]) {
  const seg = (x0: number, y0: number, x1: number, y1: number) => {
    m.line(x0, y0, x1, y1, '=', 1, soft);
    const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0));
    for (let i = 0; i <= n; i++) { // clear any tree the cliff-top scatter put in the way
      const x = Math.round(x0 + ((x1 - x0) * i) / n), y = Math.round(y0 + ((y1 - y0) * i) / n);
      m.unobj(x, y);
    }
  };
  m.set(OLD_CROSSING.x - 1, OLD_CROSSING.y, '.');
  seg(E + 63, 40, E + 36, 37);
  seg(E + 36, 37, 64, 34);
  seg(64, 34, 36, 37);
  seg(34, 37, 12, 38);
  seg(12, 38, 8, 44);
  seg(8, 44, 6, 45);
  m.obj(OLD_CROSSING.x, OLD_CROSSING.y, 'lamp_road_stones');
  for (const [x, y] of OLD_LAMPS) { m.unobj(x, y); m.obj(x, y, 'old_lamp'); }
}

// ── elevation (S11): cliff lines and the height field ──

/** Harrow Edge, the escarpment above Thistledown Farm (Gullwind's coordinates): its face row at column x. */
const HARROW = { x0: 38, x1: 90, gaps: [[44, 46], [70, 72]] as [number, number][], y: (x: number) => 40 + Math.round(wobble(x, 121, 13) * 1.6) };
/** The cliff behind Gullwind's harbour: the headland steps up behind the bank and the inn. */
const GULL_EDGE = { x0: 11, x1: 26, gaps: [] as [number, number][], y: (_x: number) => 51 };
/** The Knoll, a round hill on the lower river's south bank, with a cairn on top (Gullwind's coordinates). */
const KNOLL = { x: 76, y: 102, r: 7 };

/**
 * A cliff face along row `edge(x)` from x0 to x1, skipping the gaps (where paths climb). It's kept
 * 4-connected, so nothing slips through diagonally, and laid only on open ground: a road crossing
 * it leaves a ramp.
 */
function cliffLine(m: MapBuilder, line: typeof HARROW, soft: TileCode[]) {
  let py: number | null = null;
  const put = (x: number, y: number) => { if (soft.includes(m.get(x, y))) { m.unobj(x, y); m.set(x, y, 'c'); } };
  for (let x = line.x0; x <= line.x1; x++) {
    if (line.gaps.some(([a, b]) => x >= a && x <= b)) { py = null; continue; }
    const y = line.y(x);
    if (py !== null) for (let yy = Math.min(py, y); yy <= Math.max(py, y); yy++) put(x, yy);
    put(x, y);
    py = y;
  }
}

/**
 * The ground's height per tile (MapData.heights): rolling hills from noise, bigger toward
 * Copperhill and gentler in the towns and the bog, sinking into valleys along the water, plus the
 * Knoll. Purely for the ground's shading. Cliff lines aren't in it: their rock faces show the step,
 * and a step in a smooth field would shade as streaks along the foot.
 */
function shapeLand(m: MapBuilder) {
  const n = W * H, hs = new Float32Array(n);
  // Distance to water, in tiles (4-neighbour, capped).
  const dw = new Uint8Array(n).fill(255), queue: number[] = [];
  for (let i = 0; i < n; i++) if (m.tiles[i] === '~') { dw[i] = 0; queue.push(i); }
  for (let q = 0; q < queue.length; q++) {
    const i = queue[q], d = dw[i];
    if (d >= 12) continue;
    const x = i % W;
    for (const j of [x > 0 ? i - 1 : -1, x < W - 1 ? i + 1 : -1, i - W, i + W]) if (j >= 0 && j < n && dw[j] > d + 1) { dw[j] = d + 1; queue.push(j); }
  }
  // How hilly each region is, blurred so the change is gradual.
  const AMP: Record<Region, number> = { town: 0.35, outskirts: 1.2, wilds: 1.5, mossgrove: 1.6, copperhill: 3, fenwick: 0.25 };
  let amp = new Float32Array(n);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) amp[y * W + x] = AMP[regionAt(x, y)];
  for (let pass = 0; pass < 2; pass++) for (const horiz of [true, false]) {
    const out = new Float32Array(n), r = 6;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      let sum = 0, cnt = 0;
      for (let k = -r; k <= r; k++) {
        const xx = horiz ? x + k : x, yy = horiz ? y : y + k;
        if (xx < 0 || yy < 0 || xx >= W || yy >= H) continue;
        sum += amp[yy * W + xx]; cnt++;
      }
      out[y * W + x] = sum / cnt;
    }
    amp = out;
  }
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = y * W + x, ly = y - TOWN_OY;
    if (m.tiles[i] === '~') continue;
    const valley = Math.min(1, dw[i] / 8), v = valley * valley * (3 - 2 * valley);
    let h = Math.max(0, fbm(x, y, 201, 22) - 0.25) * 2.2 * amp[i] * v;
    h += 1.6 * Math.exp(-((x - KNOLL.x) ** 2 + (ly - KNOLL.y) ** 2) / (KNOLL.r * KNOLL.r));
    hs[i] = h;
  }
  m.heights = hs;
}

/**
 * The River Road country (S11a), in Gullwind's coordinates: the road from Gull Water's bridge east
 * along the lower river's north bank to Brindlewick's west lane, and what's along it. The Saltings
 * (salt marsh and mudflats at the estuary, with a boardwalk over to the south bank), Thistledown
 * Farm (farmhouse, orchard, beehives, a hedged sheep field), the wayside lamp and milestone at the
 * farm track, and the Old Weir (a stone weir you can cross, an eel trap, fishing, a willow and a
 * bench). Returns the rectangles the scenery scatter should leave alone.
 */
function buildRiverland(m: MapBuilder, soft: TileCode[]): Quiet[] {
  // The River Road: about 60 tiles of winding road, well clear of the river.
  m.curve([[eastWest(62), 62], [44, 64], [52, 67], [61, 68], [70, 67], [80, 64], [88, 62], [E + 37, 62]], '=', 2, { only: soft, wander: 1.4, seed: 101 });
  /** The road's top row at column x. */
  const rt = (x: number) => { for (let y = 55; y < 76; y++) if (m.get(x, y) === '=') return y; return 66; };

  // ── the Saltings, where the river meets Gull Water ──
  m.blob(44, 91, 7, 4, ':', 0.3, 102, ['.', ',']); // mudflats on the south bank
  m.blob(43, 74, 5, 2, ':', 0.3, 103, ['.', ',']); // and a strip on the north
  m.blob(41, 92, 1.6, 1, '~', 0.3, 104, [':']); m.blob(47, 90, 1.4, 1, '~', 0.3, 105, [':']); // tidal pools
  m.line(46, rt(46) + 2, 46, 97, '_', 1, ['~', ':']); // the boardwalk, over the mud and water to the south bank
  for (const [x, y] of [[44, 76], [48, 75], [42, 89], [49, 93], [44, 95]] as const) if (m.get(x, y) === ':' && !m.hasObj(x, y)) m.obj(x, y, 'samphire');

  // ── Thistledown Farm, north of the road halfway along ──
  m.house(56, 47, 7, 5, 59, 'thatch', true); // the farmhouse
  m.obj(57, 48, 'bed'); m.obj(59, 48, 'fireplace'); m.obj(60, 48, 'table_long'); m.obj(58, 49, 'rug_green'); m.obj(61, 49, 'stool');
  const track = 59, tr = rt(track);
  m.line(track, 52, track, tr - 1, '=', 1, soft); // the farm track, down to the road
  m.spawn(60, 54, 'maud');
  m.spawnNear(64, 56, 'sheepdog');
  // The yard by the door: the hay cart with its sacks, straw where it's been forked; logs against the wall.
  place(m, [[64, 55, 'cart_hay_long'], [62, 55, 'sacks'], [63, 57, 'straw'], [61, 56, 'straw'], [63, 50, 'firewood']]);
  // The bee garden, west of the house: hives in a row among the flowers the bees work, fenced in.
  m.fence(49, 44, 6, 10, [{ x: 54, y: 49 }], 'picket');
  for (const y of [46, 48, 50]) m.obj(51, y, 'beehive');
  // A row is kept clear inside the south fence, so nothing grows over the rails.
  place(m, [[53, 46, 'lavender'], [53, 47, 'lavender'], [53, 50, 'lavender'], [50, 51, 'hollyhock'], [53, 51, 'rose_bush'], [52, 51, 'lavender']]);
  m.obj(63, 53, 'washing_line');
  // The kitchen garden south-west of the house: vegetable beds in rows, paths between.
  for (const y of [55, 57, 59]) for (const x of [46, 49, 52]) if (!m.hasObj(x, y) && !m.hasObj(x + 1, y)) m.wide(x, y, 'veg_bed');
  for (let y = 45; y <= 51; y += 3) for (let x = 66; x <= 77; x += 3) m.obj(x, y, 'apple_tree'); // the orchard
  // The sheep field: hedged all round, a gap for a gate on its west side (sheep come in S11c).
  m.fence(70, 54, 16, 8, [{ x: 70, y: 57 }, { x: 70, y: 58 }], 'hedge');
  for (const [x, y] of [[74, 56], [79, 58], [82, 56]] as const) m.obj(x, y, 'hay_bale');
  m.obj(77, 56, 'scarecrow');
  for (const [x, y] of [[75, 58], [77, 59], [79, 57], [81, 59], [80, 55], [76, 55]] as const) m.critter(x, y, 'sheep'); // the flock, kept off the gate
  for (const [x, y] of [[61, 58], [65, 58], [63, 59]] as const) m.critter(x, y, 'hen');
  for (const y of [47, 49, 51]) m.critter(52, y, 'bee');
  // Hedgerows along the road's north side, with gaps.
  let run: [number, number][] = [];
  for (let x = 47; x <= 69; x++) {
    const gap = x === 69 || (x >= track - 3 && x <= track + 4) || x % 9 === 0; // the crossroads, field gates
    if (!gap) { run.push([x, rt(x) - 2]); continue; }
    if (run.length > 1) m.boundary('hedge', run.filter((_, i) => i % 3 === 0 || i === run.length - 1), { smooth: true }); // it follows the road
    run = [];
  }
  // The crossroads: a Lantern Order lamp on a post, the milestone and a seat.
  m.obj(track - 2, tr - 1, 'wayside_lamp');
  m.obj(track + 2, tr - 1, 'milestone');
  m.prop(track + 3, tr - 2, 'bench_long', false, 3);

  // ── the Old Weir ──
  const wx = 72, [wt, wb] = lowerRiver(wx);
  for (let y = wt; y <= wb; y++) m.set(wx, y, 's'); // the weir: a stone sill you can walk along
  m.line(wx, rt(wx) + 2, wx, wt - 1, '=', 1, soft);
  m.obj(wx - 1, wt, 'eel_trap');
  m.obj(wx + 2, lowerRiver(wx + 2)[0], 'river_spot');
  m.obj(wx - 3, lowerRiver(wx - 3)[1], 'river_spot');
  m.unobj(wx - 5, lowerRiver(wx - 5)[0] - 2); m.obj(wx - 5, lowerRiver(wx - 5)[0] - 2, 'willow');
  m.obj(wx + 3, lowerRiver(wx + 3)[0] - 2, 'bench_long');
  // Old Wenlock walks down from the farm to fish the weir; the carter works the River Road.
  m.walker('angler', [[wx + 2, lowerRiver(wx + 2)[0] - 1, 500], [62, 57, 200]]);
  m.walker('carter', [[eastWest(62) + 2, 62, 80, 'sack'], [E + 35, 62, 80, 'crate']]);

  // ── Harrow Edge, the escarpment the old lamp road runs along, and the Knoll south of the river ──
  cliffLine(m, HARROW, soft);
  m.obj(KNOLL.x, KNOLL.y, 'cairn');
  for (const [dx, dy] of [[-2, 1], [2, 2], [1, -2]] as const) if (soft.includes(m.get(KNOLL.x + dx, KNOLL.y + dy))) m.obj(KNOLL.x + dx, KNOLL.y + dy, 'boulder');

  m.landmark(44, 86, 'forage', 'The Saltings');
  m.landmark(60, 49, 'farm', 'Thistledown Farm · eggs, milk, buys grain');
  m.landmark(wx, wt, 'fishing', 'Old Weir (trout)');
  return [
    { x: 46, y: 42, w: 42, h: 22 }, // the farm
    { x: wx - 7, y: wt - 6, w: 15, h: wb - wt + 9 }, // the weir
    { x: 38, y: 86, w: 16, h: 12 }, // the Saltings' mud
    { x: KNOLL.x - 3, y: KNOLL.y - 3, w: 7, h: 7 }, // the Knoll's top
  ];
}

/** Gullwind Port, in the towns' coordinates. */
function buildGullwind(m: MapBuilder, soft: TileCode[]) {
  m.blob(10, 52, 3, 2, ',', 0.3, 41, ['.']); // flowers by the harbour office
  m.blob(24, 82, 3, 2, ',', 0.3, 42, ['.']);
  m.blob(20, 46, 4, 2, ',', 0.3, 43, ['.']);

  // The quay: a straight boardwalk (x 5–8) along the harbour, the ferry pier and the fishing pier.
  const qx = 9; // first tile of land behind the quay
  for (let y = 54; y <= 73; y++) {
    for (let x = 5; x < qx; x++) m.set(x, y, '_');
    for (let x = qx; x <= gullCoast(y) + 1; x++) if (m.get(x, y) === '~' || m.get(x, y) === ':') m.set(x, y, '.');
  }
  for (let x = 2; x < 5; x++) { m.set(x, 62, '_'); m.set(x, 63, '_'); } // ferry pier
  for (let x = 2; x < 5; x++) { m.set(x, 68, '_'); m.set(x, 69, '_'); } // fishing pier
  m.spawn(2, 62, 'tamsin');
  m.obj(2, 63, 'barrel');
  for (const [x, y] of [[1, 68], [1, 69], [3, 67], [4, 70]] as const) m.obj(x, y, 'sea_spot');
  m.spawn(7, 66, 'brannick');
  m.obj(5, 64, 'crates'); m.obj(5, 72, 'net_pile'); m.obj(5, 56, 'barrels');

  // The harbour road east to the bridge, and Quay Lane behind the shops.
  m.line(qx, 62, gullEast(62), 62, '=', 2, soft);
  m.line(qx, 72, 30, 72, '=', 2, soft);
  m.line(30, 64, 30, 73, '=', 2, soft);
  m.line(qx, 64, qx, 72, '=', 1, soft);

  // North of the road: harbourmaster's office (bank), the Salt & Lantern, Tobiah's tower.
  m.house(10, 54, 7, 6, 13, 'slate', false, { kind: 'bank' }); // harbourmaster's office
  m.obj(11, 55, 'bank_booth');
  m.obj(15, 55, 'bookshelf'); m.obj(13, 55, 'table_long'); m.obj(11, 57, 'crate'); m.obj(12, 57, 'rug_blue');
  m.obj(12, 55, 'candles');
  m.spawn(13, 56, 'nell');
  m.line(13, 60, 13, 61, '=', 1, soft);
  m.house(18, 53, 9, 7, 22, 'thatch', true, { kind: 'inn', sign: 'mug' }); // the Salt & Lantern
  m.obj(25, 54, 'range');
  m.obj(19, 54, 'barrels'); m.obj(23, 54, 'cupboard');
  m.obj(19, 57, 'table_long'); m.obj(25, 57, 'table_long'); m.obj(20, 56, 'rug_red');
  m.wide(21, 54, 'back_bar_long'); m.obj(24, 54, 'fireplace'); m.obj(21, 57, 'stool'); m.obj(24, 57, 'stool');
  m.spawn(21, 55, 'dunn');
  m.spawn(19, 58, 'patron3'); m.spawn(25, 58, 'patron4');
  m.line(22, 60, 22, 61, '=', 1, soft);
  m.house(27, 46, 5, 6, 29, 'moss', false, { kind: 'tower' }); // Tobiah's crooked tower
  m.obj(28, 47, 'bookshelf'); m.obj(30, 47, 'potted_plant'); m.obj(28, 49, 'rug_green');
  m.obj(30, 49, 'cauldron');
  m.spawn(29, 48, 'tobiah');
  m.line(29, 52, 29, 61, '=', 1, soft);

  // Between the road and Quay Lane: Marisol's fish stall, Corra's chandlery, a cottage.
  m.house(10, 65, 6, 6, 12, 'terracotta', false, { kind: 'shop', sign: 'fish' }); // Marisol's fish stall
  m.obj(11, 66, 'barrel'); m.obj(14, 66, 'barrel'); m.obj(14, 68, 'net_pile');
  m.obj(13, 66, 'shelf_goods');
  m.spawn(12, 67, 'marisol');
  m.house(18, 65, 7, 6, 21, 'moss', false, { kind: 'shop', sign: 'candle' }); // Corra's chandlery
  m.obj(19, 66, 'cupboard'); m.obj(22, 66, 'crates'); m.obj(20, 68, 'rug_blue');
  m.obj(20, 66, 'shelf_candles');
  m.spawn(21, 67, 'corra');
  m.house(25, 65, 4, 5, 26, 'thatch');
  m.obj(27, 66, 'bed'); m.obj(26, 66, 'fireplace');
  for (const x of [12, 21]) m.set(x, 71, '=');
  m.line(26, 70, 26, 71, '=', 1, soft);

  // South of the lane: the dock yard (rats), the breakwater and two cottages.
  for (const [x, y, id] of [[12, 75, 'goods'], [17, 76, 'goods']] as const) m.obj(x, y, id);
  m.spawn(15, 77, 'dock_rat', 3, 2, 4);
  const bw = 79; // the south breakwater
  for (let x = 2; x <= gullCoast(bw); x++) m.set(x, bw, 's');
  m.line(gullCoast(bw), bw, qx, 74, '=', 1, soft);
  m.line(qx, 73, qx, 74, '=', 1, soft);
  m.obj(2, bw, 'snagged_pot');
  for (const [x, y] of [[4, bw - 1], [6, bw + 1], [3, bw + 1]] as const) m.obj(x, y, 'rock_spot');
  m.house(14, 81, 6, 5, 16, 'thatch');
  m.obj(15, 82, 'bed_blue'); m.obj(17, 82, 'fireplace'); m.obj(18, 82, 'table_long');
  m.house(22, 77, 5, 5, 24, 'terracotta', true);
  m.obj(23, 78, 'bed'); m.obj(24, 78, 'fireplace'); m.obj(25, 78, 'potted_plant');
  m.line(16, 86, 16, 88, '=', 1, soft);
  m.line(24, 82, 24, 84, '=', 1, soft);
  m.line(16, 88, 24, 84, '=', 1, soft);
  m.line(20, 74, 20, 86, '=', 1, soft);

  // The brook mouth: trout, a footbridge, and the cove beyond.
  const brook = (x: number) => 91 + Math.round(wobble(x, 19, 6));
  for (const x of [11, 14, 17]) m.obj(x, brook(x) + (x === 14 ? 1 : 0), 'river_spot');
  m.set(20, brook(20), '_'); m.set(20, brook(20) + 1, '_');
  m.line(20, 86, 20, brook(20) - 1, '=', 1, soft);
  m.spawn(14, 99, 'gull', 2, 2, 6);

  // The dark lighthouse on the north point, and driftwood trees along the cliffs.
  m.house(3, 40, 5, 5, 5, 'lighthouse');
  m.obj(5, 41, 'lamp_cold');
  m.obj(4, 41, 'crate');
  m.line(5, 45, 9, 50, '=', 1, soft);
  m.line(9, 50, qx, 55, '=', 1, soft);
  m.scatter(12, 38, 18, 9, ['tree', 'pine'], 14, 61);
  m.spawn(12, 49, 'gull', 3, 2, 5);

  // Townsfolk.
  // two carry crates up and down the quay; two work the warehouses
  m.walker('dockhand', [[qx, 58, 30], [qx, 70, 20, 'crate']]);
  m.walker('dockhand2', [[qx, 69, 25], [qx, 59, 20, 'crate']]);
  m.spawn(14, 74, 'dockhand'); m.spawn(24, 74, 'dockhand2');
  m.spawn(9, 52, 'poppy');

  // S10 town quests: Corra's candle bench and the harbour's signal posts (Wick and Wax), Ness in
  // the dark lighthouse (Lamp Roads), Wil's scorched slate behind the tower (Spellbound).
  m.obj(19, 68, 'candle_bench');
  m.obj(6, 78, 'signal_rocks'); m.obj(5, 60, 'signal_quay'); m.obj(5, 67, 'signal_pier');
  m.spawn(6, 42, 'ness');
  m.obj(30, 50, 'scorched_slate');
  m.spawn(17, 62, 'gullwinder'); m.spawn(22, 88, 'gullwinder');

  // The bridge over Gull Water, mended by Brindlewick's crews (S6). The River Road goes on from it.
  const be = gullEast(62);
  for (const y of [62, 63]) for (let x = be; x < eastWest(y) + 1; x++) if (m.get(x, y) !== '=') m.set(x, y, '_');
  m.obj(be - 1, 60, 'signpost');

  // ── landmarks ──
  cliffLine(m, GULL_EDGE, soft); // the headland steps up behind the harbour

  m.landmark(3, 62, 'dock', 'Ferry to Saltmarrow');
  m.landmark(2, 69, 'fishing', 'Fishing pier');
  m.landmark(14, 92, 'fishing', 'Brook mouth (trout)');
  m.landmark(4, bw, 'fishing', 'Breakwater (lobster)');
  m.landmark(11, 56, 'bank', "Harbourmaster's office");
  m.landmark(22, 56, 'tavern', 'The Salt & Lantern (range)');
  m.landmark(12, 67, 'fishmonger', "Marisol's fish stall · buys fish");
  m.landmark(21, 67, 'chandler', "Corra's chandlery · buys hides, thread, silk, gems");
  m.landmark(29, 48, 'glyphs', "Tobiah's tower (glyphs)");
  m.landmark(5, 42, 'lighthouse', 'Gullwind light (dark)');
  m.landmark(15, 77, 'combat', 'Dock yard');
  m.landmark(20, 42, 'woodcutting', 'Cliff trees');
}

/** Small things that grow or lie in the grass, by the letter their group sprite is named with. */
const SMALL: Record<string, string> = { tall_grass: 'g', pebbles: 'p', mushrooms: 'm' };
/** Bigger scenery that takes neighbouring small things in at its foot. */
const BIG = new Set(['boulder', 'shrub', 'reeds', 'fallen_log']);

/**
 * Things that stand together are one image (docs/11 §1.3), so the scatter never shows one-tile
 * sprites side by side with gaps between them. A boulder, shrub, reed bed or log takes in the long
 * grass, pebbles and toadstools around it (`boulder+gp`); what's left in the open gathers into
 * clumps (`clump_g`, `clump_gpm`), each at least a tile apart from the next.
 */
export function gatherClutter(m: MapBuilder) {
  const kinds = new Map<number, Set<string>>();
  const grown = new Set<number>();
  const at = (x: number, y: number) => y * W + x;
  const take = (x: number, y: number, into: number) => {
    const id = m.objAt(x, y)!;
    m.unobj(x, y);
    if (!kinds.has(into)) kinds.set(into, new Set());
    kinds.get(into)!.add(SMALL[id]);
    grown.add(into);
  };
  for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) {
    if (!BIG.has(m.objAt(x, y) ?? '')) continue;
    for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) if (SMALL[m.objAt(x + i, y + j) ?? '']) take(x + i, y + j, at(x, y));
  }
  for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) {
    const id = m.objAt(x, y) ?? '';
    if (!SMALL[id]) continue;
    const keep = ([[-1, -1], [0, -1], [1, -1], [-1, 0]] as const).find(([i, j]) => SMALL[m.objAt(x + i, y + j) ?? ''] && kinds.has(at(x + i, y + j)));
    if (keep) { take(x, y, at(x + keep[0], y + keep[1])); continue; }
    kinds.set(at(x, y), new Set([SMALL[id]]));
  }
  for (const [k, set] of kinds) {
    if (!grown.has(k)) continue;
    const x = k % W, y = Math.floor(k / W), id = m.objAt(x, y)!;
    const letters = ['g', 'p', 'm'].filter((c) => set.has(c)).join('');
    if (BIG.has(id)) m.obj(x, y, `${id}+${letters}`);
    else m.obj(x, y, `clump_${letters}`);
  }
}

/** Where plants grow (docs/10 §3): worked out per tile from what's around it. */
type Habitat = 'shore' | 'bank' | 'edge' | 'meadow' | 'wayside';
/** The small plants of each habitat, with weights. They're walkable patches (drawn centred). */
const PLANTS: Record<Habitat, [string, number][]> = {
  shore: [['marram', 4], ['thrift', 3], ['sea_lavender', 2], ['shells', 2], ['driftwood', 1]],
  bank: [['irises', 1]],
  edge: [['ferns', 5], ['bluebells', 3], ['willowherb', 2], ['nettles', 1]],
  meadow: [['poppies', 3], ['daisies', 3], ['buttercups', 3], ['cornflowers', 2], ['clover', 2], ['thistles', 1]],
  wayside: [['daisies', 2], ['clover', 2], ['thistles', 2], ['nettles', 1], ['poppies', 1]],
};
/** Every small plant patch, so the small scatter keeps clear of them (one image per growth). */
export const PLANT_PATCHES = new Set([...Object.values(PLANTS).flatMap((l) => l.map(([id]) => id)), 'lilies']);
/** The bushes and small trees at a wood's edge, with weights. */
const EDGE_BUSHES: [string, number][] = [['hazel', 3], ['hawthorn', 2], ['elder', 2], ['shrub', 2], ['old_stump', 1], ['fallen_log', 1]];

/** What grows in each region: tree species (with weights), how thick the woods are, the small things, and how thickly each habitat flowers. */
const FLORA: Record<Exclude<Region, 'town'>, { trees: [string, number][]; woods: number; clump: number; boulder: number; shrub: number; grass: number; shrooms: number; pebbles: number; reeds: number; bushes: number; plants: Record<Habitat, number>; meadow?: [string, number][] }> = {
  outskirts: { trees: [['tree', 4], ['oak', 2], ['birch', 2]], woods: 0.6, clump: 0.32, boulder: 0.012, shrub: 0.03, grass: 0.05, shrooms: 0.004, pebbles: 0.01, reeds: 0.18, bushes: 0.006,
    plants: { shore: 0.3, bank: 0.3, edge: 0.3, meadow: 0.5, wayside: 0.18 } },
  wilds: { trees: [['tree', 3], ['oak', 2], ['birch', 2], ['pine', 1]], woods: 0.55, clump: 0.35, boulder: 0.015, shrub: 0.03, grass: 0.06, shrooms: 0.004, pebbles: 0.01, reeds: 0.15, bushes: 0.004,
    plants: { shore: 0.35, bank: 0.3, edge: 0.3, meadow: 0.45, wayside: 0.15 } },
  mossgrove: { trees: [['oak', 3], ['tree', 3], ['pine', 2], ['birch', 2]], woods: 0.32, clump: 0.62, boulder: 0.012, shrub: 0.04, grass: 0.04, shrooms: 0.03, pebbles: 0.004, reeds: 0.2, bushes: 0.01,
    plants: { shore: 0.2, bank: 0.35, edge: 0.5, meadow: 0.3, wayside: 0.12 }, meadow: [['bluebells', 3], ['willowherb', 2], ['daisies', 2], ['clover', 1]] },
  copperhill: { trees: [['pine', 5], ['birch', 1]], woods: 0.62, clump: 0.25, boulder: 0.05, shrub: 0.015, grass: 0.05, shrooms: 0, pebbles: 0.06, reeds: 0.1, bushes: 0,
    plants: { shore: 0.2, bank: 0.15, edge: 0.15, meadow: 0.18, wayside: 0.1 }, meadow: [['thistles', 3], ['clover', 2], ['buttercups', 1]] },
  fenwick: { trees: [['birch', 3], ['tree', 1]], woods: 0.6, clump: 0.2, boulder: 0.006, shrub: 0.05, grass: 0.14, shrooms: 0.02, pebbles: 0, reeds: 0.45, bushes: 0.004,
    plants: { shore: 0.2, bank: 0.55, edge: 0.25, meadow: 0.2, wayside: 0.1 }, meadow: [['irises', 2], ['clover', 1], ['nettles', 1]] },
};

/**
 * Scatters the land's scenery by region and habitat, driven by smooth noise so woods come in groves
 * and clearings rather than an even sprinkle: groves of one kind of tree; hazel, hawthorn, elder,
 * ferns and bluebells at their edges; reeds, yellow flags and alders along fresh water, lilies on
 * still water; marram, thrift and driftwood by the sea; wildflowers in drifts across the meadows
 * (one kind to a patch: a poppy corner, a daisy bank); clover, thistles and nettles by the roads.
 * Blocking things keep a free tile all round, so there's always a way through; plant patches keep
 * a tile from anything else, so a drift never shows two sprites side by side.
 */
function decorate(m: MapBuilder, quiet: Quiet[]) {
  const near = (x: number, y: number, r: number, test: (t: TileCode) => boolean) => {
    for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) if (test(m.get(x + i, y + j))) return true;
    return false;
  };
  const crowded = (x: number, y: number) => {
    for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) if (m.hasObj(x + i, y + j)) return true;
    return false;
  };
  const besidePatch = (x: number, y: number) => {
    for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) if (PLANT_PATCHES.has(m.objAt(x + i, y + j) ?? '')) return true;
    return false;
  };
  const pick = (list: [string, number][], r: number) => {
    const total = list.reduce((n, [, w]) => n + w, 0);
    let t = r * total;
    for (const [id, w] of list) { t -= w; if (t < 0) return id; }
    return list[0][0];
  };
  /** One kind per patch: the nearest of a scatter of seed points (about `cell` tiles apart) chooses. */
  const drift = (x: number, y: number, cell: number, seed: number) => {
    const cx = Math.floor(x / cell), cy = Math.floor(y / cell);
    let best = Infinity, r = 0;
    for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
      const px = (cx + i + hash2(cx + i, cy + j, seed)) * cell, py = (cy + j + hash2(cx + i, cy + j, seed + 1)) * cell;
      const d = (px - x) ** 2 + (py - y) ** 2;
      if (d < best) { best = d; r = hash2(cx + i, cy + j, seed + 2); }
    }
    return r;
  };
  const water = waterBodies(m);
  // Open sea, the inlet and the estuary: salt water, broad enough to be more than a stream (20 of
  // the 49 tiles round it are water, counted with a summed-area table).
  const sum = new Int32Array((W + 1) * (H + 1));
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    sum[(y + 1) * (W + 1) + x + 1] = (m.tiles[y * W + x] === '~' ? 1 : 0) + sum[y * (W + 1) + x + 1] + sum[(y + 1) * (W + 1) + x] - sum[y * (W + 1) + x];
  }
  const wetAround = (x: number, y: number, r: number) => {
    const x0 = Math.max(0, x - r), y0 = Math.max(0, y - r), x1 = Math.min(W, x + r + 1), y1 = Math.min(H, y + r + 1);
    return sum[y1 * (W + 1) + x1] - sum[y0 * (W + 1) + x1] - sum[y1 * (W + 1) + x0] + sum[y0 * (W + 1) + x0];
  };
  const salt = new Uint8Array(W * H);
  for (let x = 0; x < W; x++) {
    const [top, bot] = x >= E + 20 ? riverRows(x) : [-1, -2]; // the river above the estuary is fresh
    for (let y = 0; y < H; y++) if (water[y * W + x] === SEA && (y < top || y > bot) && wetAround(x, y, 3) >= 20) salt[y * W + x] = 1;
  }
  const nearSalt = reach(m, salt, 2);
  const byWater = reach(m, (t) => t === '~', 2), byRoad = reach(m, (t) => t === '=', 3);
  const standing = new Set(m.spawns.map((s) => s.y * W + s.x)); // where NPCs start: kept clear
  const hab = new Uint8Array(W * H); // each tile's habitat, for the critters (HAB)
  const built = (t: TileCode) => t === '=' || t === 'x' || t === '#' || t === '_' || t === 'D' || t === 'c' || t === 'w' || t === 'h';
  const still = (x: number, y: number) => quiet.some((r) => x >= r.x && y >= r.y && x < r.x + r.w && y < r.y + r.h);
  for (let y = 2; y < H - 2; y++) for (let x = 2; x < W - 2; x++) {
    const t = m.get(x, y);
    if (t !== '.' && t !== ',' && t !== 's' && t !== ':') continue;
    const region = regionAt(x, y);
    if (region === 'town' || m.hasObj(x, y) || standing.has(y * W + x) || near(x, y, 1, built) || still(x, y)) continue;
    const f = FLORA[region];
    const h = hash2(x, y, 90), h2 = hash2(x, y, 91), h3 = hash2(x, y, 98);
    const patch = (habitat: Habitat, list = PLANTS[habitat], rate = f.plants[habitat]) => {
      if (h3 >= rate || crowded(x, y)) return false;
      m.obj(x, y, pick(list, drift(x, y, habitat === 'meadow' ? 12 : 6, 97)));
      return true;
    };
    // by the sea: marram, thrift, sea lavender, shells and driftwood on the sand and the salt marsh
    if (nearSalt[y * W + x]) {
      hab[y * W + x] = HAB.shore;
      patch('shore');
      continue;
    }
    // fresh water: reeds and bulrushes at the edge, yellow flags among them, alders a step back
    if (near(x, y, 1, (c) => c === '~')) {
      hab[y * W + x] = HAB.bank;
      if (h < f.reeds && !crowded(x, y)) m.obj(x, y, 'reeds');
      else patch('bank');
      continue;
    }
    if (t === ':') continue;
    const blocking = (id: string) => { if (!crowded(x, y)) m.obj(x, y, id); };
    if (byWater[y * W + x] && h < f.plants.bank * 0.12) { blocking(h2 < 0.75 ? 'alder' : 'willow'); continue; }
    // woods: where the grove noise is high, trees grow thickly; a second noise picks the grove's kind
    const grove = fbm(x, y, 92, 11);
    const thick = grove > f.woods ? Math.min(1, (grove - f.woods) * 4) : 0;
    if (thick > 0) hab[y * W + x] = HAB.edge; // in the woods: the same critters as at their edge
    if (thick > 0 && h < f.clump * thick + 0.02) {
      blocking(pick(f.trees, (noise(x, y, 93, 9) + h2 * 0.35) % 1));
      continue;
    }
    // the edges of woods: toadstools, hazel, hawthorn and elder, ferns and bluebells in the shade
    if (grove > f.woods - 0.1) {
      hab[y * W + x] = HAB.edge;
      if (h < f.shrooms * 3) { if (!besidePatch(x, y)) m.obj(x, y, 'mushrooms'); continue; }
      if (h < f.shrub * 2.5 + 0.02) { blocking(pick(EDGE_BUSHES, h2)); continue; }
      if (patch('edge')) continue;
    }
    // open ground: wildflowers in drifts across the meadows, the tougher ones by the roads
    const wayside = byRoad[y * W + x] === 1;
    hab[y * W + x] = wayside ? HAB.wayside : HAB.meadow;
    if (wayside ? patch('wayside') : h3 < f.plants.meadow && patch('meadow', f.meadow ?? PLANTS.meadow, f.plants.meadow * (fbm(x, y, 96, 8) > 0.52 ? 1 : 0.2))) continue;
    const b0 = f.boulder, b1 = b0 + f.shrub * 0.4, b2 = b1 + f.bushes, b3 = b2 + f.grass * (noise(x, y, 94, 6) > 0.5 ? 1.6 : 0.4);
    if (h < b0) blocking('boulder');
    else if (h < b1) blocking('shrub');
    else if (h < b2) blocking(h2 < 0.6 ? 'herb_bush' : 'berry_bush');
    else if (besidePatch(x, y)) continue;
    else if (h < b3) m.obj(x, y, 'tall_grass');
    else if (t === 's' ? h2 < f.pebbles * 3 : h2 < f.pebbles) m.obj(x, y, 'pebbles');
    else if (h2 > 1 - f.shrooms * 0.3) m.obj(x, y, 'mushrooms');
  }
  // Water lilies on still water (ponds, pools, tarns and the lake), in a few patches near the edge.
  for (let y = 2; y < H - 2; y++) for (let x = 2; x < W - 2; x++) {
    if (water[y * W + x] !== STILL || regionAt(x, y) === 'town' || crowded(x, y) || still(x, y)) continue;
    if (!near(x, y, 2, (c) => c !== '~') || noise(x, y, 99, 5) < 0.55 || hash2(x, y, 99) > 0.45) continue;
    m.obj(x, y, 'lilies');
  }
  // The new walls and buildings can break up a grove; its edge shrubs still need nearby trees.
  const edgeShrubs = new Set(['hazel', 'hawthorn', 'elder']);
  const trees = new Set(['tree', 'oak', 'pine', 'birch']);
  for (const [key, id] of m.objects) {
    const x = key % W, y = Math.floor(key / W);
    if (!edgeShrubs.has(id)) continue;
    let sheltered = false;
    for (let dy = -6; dy <= 6 && !sheltered; dy++) for (let dx = -6; dx <= 6; dx++) {
      if (trees.has(m.objAt(x + dx, y + dy) ?? '')) { sheltered = true; break; }
    }
    if (!sheltered) m.unobj(x, y);
  }
  placeCritters(m, hab, water);
  // Copperhill's ore: a few clusters of copper and tin among the boulders.
  for (const [cx, cy, seed] of [[E + 214, 46, 1], [E + 248, 84, 2], [E + 238, 30, 3]] as const) {
    for (let i = 0; i < 6; i++) {
      const x = cx + Math.round((hash2(i, 0, 95 + seed) - 0.5) * 8), y = cy + Math.round((hash2(i, 1, 95 + seed) - 0.5) * 6);
      if ((m.get(x, y) !== '.' && m.get(x, y) !== 's') || crowded(x, y)) continue;
      m.obj(x, y, hash2(i, 2, 95 + seed) < 0.5 ? 'copper_rock' : 'tin_rock');
    }
  }
}

/**
 * Marks every tile within `r` tiles (a square) of one that passes `test` (or is marked in a mask):
 * a dilation, row then column.
 */
function reach(m: MapBuilder, test: ((t: TileCode) => boolean) | Uint8Array, r: number): Uint8Array {
  const rows = new Uint8Array(W * H), out = new Uint8Array(W * H);
  let hit: Uint8Array;
  if (test instanceof Uint8Array) hit = test;
  else { hit = new Uint8Array(W * H); for (let k = 0; k < W * H; k++) if (test(m.tiles[k])) hit[k] = 1; }
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    if (!hit[y * W + x]) continue;
    for (let i = Math.max(0, x - r); i <= Math.min(W - 1, x + r); i++) rows[y * W + i] = 1;
  }
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    if (!rows[y * W + x]) continue;
    for (let j = Math.max(0, y - r); j <= Math.min(H - 1, y + r); j++) out[j * W + x] = 1;
  }
  return out;
}

/** The river's channel in column x (mainland rows, top and bottom): the lower river, or the river through and past Brindlewick. */
function riverRows(x: number): [number, number] {
  if (x >= 35 && x <= E + 34) {
    const [top, bot] = lowerRiver(x);
    return [top + TOWN_OY, bot + TOWN_OY];
  }
  const ox = x - E, top = riverY(ox) + TOWN_OY;
  return ox >= 34 && ox <= 246 ? [top, top + (ox > 150 ? 3 : 2)] : [-1, -2];
}

/** Habitats as `decorate` records them per tile, for the critters. */
const HAB = { shore: 1, bank: 2, edge: 3, meadow: 4, wayside: 5 } as const;
/** Small flowers butterflies and bees visit. */
const BLOOMS = new Set(['poppies', 'daisies', 'buttercups', 'cornflowers', 'clover', 'thistles', 'willowherb', 'bluebells', 'thrift', 'sea_lavender', 'irises']);

/**
 * Critters by habitat (docs/10 §4.1), on tiles they can stand on: crabs and oystercatchers on the
 * shore; herons and frogs on the banks; deer, squirrels and robins at wood edges; rabbits in the
 * meadows; butterflies and bees over the flowers; ducks (with ducklings) and dragonflies on still
 * water. The farm's animals, pigeons, seals and the duck pond's ducks are placed with the towns.
 */
function placeCritters(m: MapBuilder, hab: Uint8Array, water: Uint8Array) {
  const free = (x: number, y: number) => {
    const id = m.objAt(x, y);
    return !id || !OBJECTS[id]?.blocks;
  };
  // a tile of room round each critter, so no two start on top of each other
  const taken = new Uint8Array(W * H);
  const put = (x: number, y: number, id: string) => {
    m.critter(x, y, id);
    for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) taken[(y + j) * W + x + i] = 1;
  };
  for (let y = 2; y < H - 2; y++) for (let x = 2; x < W - 2; x++) {
    const k = y * W + x, r = hash2(x, y, 120), id = m.objAt(x, y);
    if (taken[k]) continue;
    if (water[k] === STILL) {
      if (regionAt(x, y) === 'town' || id) continue;
      if (r < 0.006) {
        put(x, y, 'duck');
        const n = Math.floor(hash2(x, y, 121) * 4); // up to three ducklings
        const trail = [[1, 0], [1, 1], [0, 1], [-1, 1]].filter(([dx, dy]) => water[(y + dy) * W + x + dx] === STILL && !m.objAt(x + dx, y + dy));
        for (let i = 0; i < Math.min(n, trail.length); i++) put(x + trail[i][0], y + trail[i][1], 'duckling');
      } else if (r < 0.014) put(x, y, 'dragonfly');
      continue;
    }
    const h = hab[k];
    if (!h || !free(x, y)) continue;
    if (id && BLOOMS.has(id) && hash2(x, y, 122) < 0.035) { put(x, y, hash2(x, y, 123) < 0.75 ? 'butterfly' : 'bee'); continue; }
    if (h === HAB.shore) { if (r < 0.02) put(x, y, 'crab'); else if (r < 0.03) put(x, y, 'oystercatcher'); }
    else if (h === HAB.bank) { if (r < 0.004) put(x, y, 'heron'); else if (r < 0.01) put(x, y, 'frog'); }
    else if (h === HAB.edge) { if (r < 0.0025) put(x, y, 'deer'); else if (r < 0.009) put(x, y, 'robin'); else if (r < 0.016) put(x, y, 'squirrel'); }
    else if (h === HAB.meadow) { if (r < 0.002) put(x, y, 'rabbit'); }
  }
}

const SEA = 1, STILL = 2;
/**
 * Each tile's water body: `SEA` for water joined to the map's edge (the sea, the inlet, and the
 * river and streams that run into it), `STILL` for water that isn't (ponds, pools, tarns, the
 * lake), 0 for land.
 */
function waterBodies(m: MapBuilder): Uint8Array {
  const kind = new Uint8Array(W * H), t = m.tiles;
  const q = new Int32Array(W * H);
  let n = 0;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const k = y * W + x;
    if ((x === 0 || y === 0 || x === W - 1 || y === H - 1) && t[k] === '~') { kind[k] = SEA; q[n++] = k; }
  }
  while (n) {
    const k = q[--n], x = k % W;
    if (x < W - 1 && !kind[k + 1] && t[k + 1] === '~') { kind[k + 1] = SEA; q[n++] = k + 1; }
    if (x > 0 && !kind[k - 1] && t[k - 1] === '~') { kind[k - 1] = SEA; q[n++] = k - 1; }
    if (k + W < W * H && !kind[k + W] && t[k + W] === '~') { kind[k + W] = SEA; q[n++] = k + W; }
    if (k - W >= 0 && !kind[k - W] && t[k - W] === '~') { kind[k - W] = SEA; q[n++] = k - W; }
  }
  for (let k = 0; k < W * H; k++) if (!kind[k] && t[k] === '~') kind[k] = STILL;
  return kind;
}
