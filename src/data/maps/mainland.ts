import { hash2 } from '../../core/rng';
import { BRINDLEWICK_AREA, BRINDLEWICK_RESPAWN, buildBrindlewick } from './brindlewick';
import { MapBuilder, type MapData } from './builder';

/** Map width and height in tiles (docs/08 §2). */
const W = 176, H = 128;

/** Smooth 1-D noise in [-1, 1] along `t`, for wobbling coastlines. */
function wobble(t: number, seed: number, scale = 6): number {
  const i = Math.floor(t / scale), f = t / scale - i;
  const a = hash2(i, 0, seed), b = hash2(i + 1, 0, seed);
  const s = f * f * (3 - 2 * f);
  return (a + (b - a) * s) * 2 - 1;
}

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

/**
 * The land east of the inlet: a rounded square (a superellipse) whose coast wanders in and out in
 * bays and headlands. Its west side is cut straight by the inlet.
 */
function inEastLand(x: number, y: number): boolean {
  const dx = (x - 100) / 70, dy = (y - 63) / 58;
  const a = Math.atan2(dy, dx) * 30; // walk around the coast
  const edge = 1 + wobble(a, 13, 4) * 0.16 + wobble(a, 14, 1.5) * 0.05;
  return x < W - 5 && y > 4 && y < H - 5 && dx ** 4 + dy ** 4 < edge ** 4;
}

/**
 * The mainland (176 × 128, docs/08 §2). Gullwind Port fills the western headland; Gull Water, a
 * tidal inlet, separates it from Brindlewick, joined by the west road's bridge. Brindlewick's fence
 * and barred gates close off the rest, which is rough terrain for now (woods, river, hills) so the
 * maps read right; each region is built in its own session (S9–S16).
 */
export function buildMainland(): MapData {
  const m = new MapBuilder(W, H, '~');

  // ── land ──
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const gull = y >= 36 + Math.round(wobble(x, 9, 5)) && y <= 107 + Math.round(wobble(x, 11, 5)) && x >= gullCoast(y) && x <= gullEast(y);
    const east = x >= eastWest(y) && inEastLand(x, y);
    if (gull || east) m.set(x, y, '.');
  }

  // The brook that runs into the sea south of town (trout at its mouth).
  for (let x = 8; x <= 27; x++) {
    const y = 91 + Math.round(wobble(x, 19, 6));
    m.set(x, y, '~'); m.set(x, y + 1, '~');
  }
  m.blob(28, 91.5, 2.2, 1.8, '~', 0.1, 20); // the spring pool it rises from

  // The river: from Gull Water east through Brindlewick into Fenwick's pools.
  const riverY = (x: number) => 80 + Math.round(wobble(x, 23, 9) * 2) + (x > 120 ? Math.round((x - 120) / 3) : 0);
  for (let x = 34; x <= 150; x++) for (let w = 0; w < 3; w++) m.set(x, riverY(x) + w, '~');
  for (let i = 0; i < 9; i++) m.blob(128 + hash2(i, 0, 25) * 34, 90 + hash2(i, 1, 25) * 22, 1.5 + hash2(i, 2, 25) * 2.5, 1 + hash2(i, 3, 25) * 2, '~', 0.3, 30 + i, ['.']);

  m.edge('.', '~', ':', 1); // beaches and sandy banks
  m.blob(10, 52, 3, 2, ',', 0.3, 41, ['.']); // flowers by the harbour office
  m.blob(24, 82, 3, 2, ',', 0.3, 42, ['.']);
  m.blob(20, 46, 4, 2, ',', 0.3, 43, ['.']);
  for (let i = 0; i < 8; i++) m.blob(128 + hash2(i, 0, 45) * 30, 12 + hash2(i, 1, 45) * 28, 2 + hash2(i, 2, 45) * 4, 2 + hash2(i, 3, 45) * 3, 's', 0.3, 50 + i, ['.']); // Copperhill
  const soft = ['.', ',', ':', 's'] as const;

  // ── Gullwind Port ──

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
  m.obj(5, 65, 'crate'); m.obj(5, 64, 'crate'); m.obj(5, 72, 'net_pile'); m.obj(5, 56, 'barrel'); m.obj(5, 57, 'barrel');

  // The harbour road east to the broken bridge, and Quay Lane behind the shops.
  m.line(qx, 62, gullEast(62), 62, '=', 2, [...soft]);
  m.line(qx, 72, 30, 72, '=', 2, [...soft]);
  m.line(30, 64, 30, 73, '=', 2, [...soft]);
  m.line(qx, 64, qx, 72, '=', 1, [...soft]);

  // North of the road: harbourmaster's office (bank), the Salt & Lantern, Tobiah's tower.
  m.house(10, 54, 7, 6, 13, 'slate');
  m.obj(11, 55, 'bank_booth');
  m.obj(15, 55, 'bookshelf'); m.obj(14, 55, 'table'); m.obj(11, 57, 'crate'); m.obj(12, 57, 'rug_blue');
  m.spawn(13, 56, 'nell');
  m.line(13, 60, 13, 61, '=', 1, [...soft]);
  m.house(18, 53, 9, 7, 22, 'thatch', true); // the Salt & Lantern
  m.obj(25, 54, 'range');
  m.obj(19, 54, 'barrel'); m.obj(20, 54, 'barrel'); m.obj(23, 54, 'cupboard');
  m.obj(19, 57, 'table'); m.obj(24, 57, 'table'); m.obj(20, 56, 'rug_red');
  m.spawn(21, 55, 'dunn');
  m.line(22, 60, 22, 61, '=', 1, [...soft]);
  m.house(27, 46, 5, 6, 29, 'moss', true); // Tobiah's crooked tower
  m.obj(28, 47, 'bookshelf'); m.obj(30, 47, 'potted_plant'); m.obj(28, 49, 'rug_green');
  m.spawn(29, 48, 'tobiah');
  m.line(29, 52, 29, 61, '=', 1, [...soft]);

  // Between the road and Quay Lane: Marisol's fish stall, Corra's chandlery, a cottage.
  m.house(10, 65, 6, 6, 12, 'terracotta');
  m.obj(11, 66, 'barrel'); m.obj(14, 66, 'barrel'); m.obj(14, 68, 'net_pile');
  m.spawn(12, 67, 'marisol');
  m.house(18, 65, 7, 6, 21, 'moss');
  m.obj(19, 66, 'cupboard'); m.obj(23, 66, 'crate'); m.obj(22, 66, 'crate'); m.obj(20, 68, 'rug_blue');
  m.spawn(21, 67, 'corra');
  m.house(25, 65, 4, 5, 26, 'thatch');
  m.obj(27, 66, 'bed');
  for (const x of [12, 21]) m.set(x, 71, '=');
  m.line(26, 70, 26, 71, '=', 1, [...soft]);

  // South of the lane: the dock yard (rats), the breakwater and two cottages.
  for (const [x, y, id] of [[12, 75, 'crate'], [13, 75, 'crate'], [12, 76, 'barrel'], [17, 76, 'crate'], [18, 75, 'barrel']] as const) m.obj(x, y, id);
  m.spawn(15, 77, 'dock_rat', 3, 2, 4);
  const bw = 79; // the south breakwater
  for (let x = 2; x <= gullCoast(bw); x++) m.set(x, bw, 's');
  m.line(gullCoast(bw), bw, qx, 74, '=', 1, [...soft]);
  m.line(qx, 73, qx, 74, '=', 1, [...soft]);
  m.obj(2, bw, 'snagged_pot');
  for (const [x, y] of [[4, bw - 1], [6, bw + 1], [3, bw + 1]] as const) m.obj(x, y, 'rock_spot');
  m.house(14, 81, 6, 5, 16, 'thatch');
  m.obj(15, 82, 'bed_blue'); m.obj(18, 82, 'table');
  m.house(22, 77, 5, 5, 24, 'terracotta', true);
  m.obj(23, 78, 'bed'); m.obj(25, 78, 'potted_plant');
  m.line(16, 86, 16, 88, '=', 1, [...soft]);
  m.line(24, 82, 24, 84, '=', 1, [...soft]);
  m.line(16, 88, 24, 84, '=', 1, [...soft]);
  m.line(20, 74, 20, 86, '=', 1, [...soft]);

  // The brook mouth: trout, a footbridge, and the cove beyond.
  const brook = (x: number) => 91 + Math.round(wobble(x, 19, 6));
  for (const x of [11, 14, 17]) m.obj(x, brook(x) + (x === 14 ? 1 : 0), 'river_spot');
  m.set(20, brook(20), '_'); m.set(20, brook(20) + 1, '_');
  m.line(20, 86, 20, brook(20) - 1, '=', 1, [...soft]);
  m.spawn(14, 99, 'gull', 2, 2, 6);

  // The dark lighthouse on the north point, and driftwood trees along the cliffs.
  m.house(3, 40, 5, 5, 5, 'lighthouse');
  m.obj(5, 41, 'lamp_cold');
  m.obj(4, 41, 'crate');
  m.line(5, 45, 9, 50, '=', 1, [...soft]);
  m.line(9, 50, qx, 55, '=', 1, [...soft]);
  m.scatter(12, 38, 18, 9, 'tree', 14, 61);
  m.spawn(12, 49, 'gull', 3, 2, 5);

  // Townsfolk.
  m.spawn(qx, 58, 'dockhand'); m.spawn(qx, 70, 'dockhand2'); m.spawn(14, 74, 'dockhand'); m.spawn(24, 74, 'dockhand2');
  m.spawn(9, 52, 'poppy');
  m.spawn(17, 62, 'gullwinder'); m.spawn(22, 88, 'gullwinder');

  // The bridge over Gull Water, mended by Brindlewick's crews (S6).
  const be = gullEast(62);
  for (const y of [62, 63]) for (let x = be; x < eastWest(y) + 1; x++) if (m.get(x, y) !== '=') m.set(x, y, '_');
  m.obj(be - 1, 60, 'signpost');

  // ── beyond the inlet: rough terrain until each region is built ──
  m.line(eastWest(62), 62, 64, 62, '=', 2, [...soft]); // west road to Brindlewick
  m.line(64, 62, 156, 64, '=', 2, [...soft]); // east road
  m.line(156, 64, 152, 90, '=', 2, [...soft]); // down to Fenwick
  m.line(64, 62, 64, 40, '=', 2, [...soft]); // north into Mossgrove
  m.line(64, 40, 136, 30, '=', 2, [...soft]); // to Copperhill
  for (let i = 0; i < 420; i++) {
    const x = 38 + Math.floor(hash2(i, 0, 71) * 72), y = 6 + Math.floor(hash2(i, 1, 71) * 34);
    if (m.get(x, y) === '.' && !m.hasObj(x, y)) m.obj(x, y, hash2(i, 2, 71) > 0.85 ? 'oak' : 'tree');
  }

  buildBrindlewick(m, riverY);

  // ── landmarks ──
  m.landmark(3, 62, 'dock', 'Ferry to Saltmarrow');
  m.landmark(2, 69, 'fishing', 'Fishing pier');
  m.landmark(14, 92, 'fishing', 'Brook mouth (trout)');
  m.landmark(4, bw, 'fishing', 'Breakwater (lobster)');
  m.landmark(11, 56, 'bank', "Harbourmaster's office");
  m.landmark(22, 56, 'cooking', 'The Salt & Lantern');
  m.landmark(12, 67, 'shop', "Marisol's fish stall");
  m.landmark(21, 67, 'crafting', "Corra's chandlery");
  m.landmark(5, 42, 'lighthouse', 'Gullwind light (dark)');
  m.landmark(15, 77, 'combat', 'Dock yard');
  m.landmark(20, 42, 'woodcutting', 'Cliff trees');
  // The regions beyond Brindlewick's gates (built in later sessions; charted by The Unfinished Map).
  m.landmark(64, 22, 'woodcutting', 'Mossgrove Woods');
  m.landmark(140, 26, 'mining', 'Copperhill');
  m.landmark(140, 100, 'forage', 'Fenwick Bog');

  return m.build('mainland', 'The Mainland', { x: 5, y: 62 }, BRINDLEWICK_RESPAWN, { homeArea: BRINDLEWICK_AREA, fog: true });
}
