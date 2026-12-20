import { MapBuilder, type MapData } from './builder';

/** Saltmarrow Isle: the tutorial island. */
export function buildSaltmarrow(): MapData {
  const m = new MapBuilder(64, 48, '~');

  // Landmass: main island + northern lighthouse point + south-west beach lobe.
  m.blob(32, 25, 25, 17, '.', 0.18, 11);
  m.blob(31, 7, 6, 5, '.', 0.1, 12);
  m.blob(13, 34, 8, 6, '.', 0.15, 13);
  m.edge('.', '~', ':', 1); // beaches
  m.blob(12, 35, 5, 3, ':', 0.2, 14, ['.']); // wide wreck beach

  // Flower meadows (decorative, walkable)
  m.blob(18, 22, 4, 2, ',', 0.3, 21, ['.']);
  m.blob(34, 26, 3, 2, ',', 0.3, 22, ['.']);
  m.blob(46, 30, 3, 2, ',', 0.3, 23, ['.']);

  // Lighthouse
  m.house(28, 4, 7, 5, 31, 'lighthouse');
  m.spawn(31, 6, 'wren');
  m.spawn(29, 20, 'juno');
  m.obj(29, 5, 'barrel');
  m.obj(33, 5, 'crate');
  m.obj(30, 5, 'bookshelf');
  m.obj(31, 5, 'table_long');
  m.obj(33, 7, 'potted_plant');
  m.obj(30, 7, 'rug_blue');

  // Main north–south road and a loose cobbled green rather than a straight plaza strip
  const soft = ['.', ',', ':'] as const;
  m.line(31, 9, 31, 33, '=', 2, [...soft]);
  m.blob(31.5, 21, 6.5, 2.4, '=', 0.3, 51, [...soft]);
  m.line(23, 21, 27, 20, '=', 1, [...soft]); // west lane toward the chicken pen
  m.line(36, 21, 41, 20, '=', 2, [...soft]); // east lane toward the dock road

  // Village: cottages of different sizes and roofs, set at odd angles to the green, each facing
  // south with its own little footpath.
  m.house(21, 13, 7, 6, 24, 'slate'); // bank house
  m.obj(24, 14, 'bank_booth');
  m.obj(22, 14, 'crate');
  m.obj(26, 14, 'bookshelf');
  m.obj(25, 14, 'cupboard');
  m.obj(22, 17, 'potted_plant');
  m.obj(23, 16, 'rug_red');
  m.line(24, 19, 27, 21, '=', 1, [...soft]);
  m.house(35, 12, 7, 6, 37, 'terracotta', true); // kitchen
  m.obj(38, 13, 'range');
  m.obj(40, 15, 'trapdoor'); // down to the kitchen cellar
  m.link(40, 15, 'saltmarrow_cellar', 2, 2, 'object', 'You climb down into the cellar.');
  m.obj(36, 13, 'barrel');
  m.obj(40, 13, 'barrel');
  m.obj(36, 15, 'table_long');
  m.obj(37, 16, 'rug_green');
  m.line(37, 18, 35, 20, '=', 1, [...soft]);
  m.house(23, 23, 6, 4, 25, 'thatch'); // islander's home
  m.obj(24, 24, 'barrel');
  m.obj(27, 24, 'bed');
  m.obj(25, 24, 'table_long');
  m.obj(24, 25, 'potted_plant');
  m.obj(26, 25, 'rug_green');
  m.line(25, 27, 30, 27, '=', 1, [...soft]);
  m.house(40, 24, 6, 5, 42, 'moss', true); // the net-mender's cottage
  m.obj(44, 25, 'tanning_rack');
  m.obj(41, 25, 'bed_blue');
  m.obj(43, 25, 'net_pile');
  m.obj(44, 27, 'chair');
  m.obj(41, 27, 'potted_plant');
  m.obj(42, 27, 'rug_blue');
  m.spawn(42, 26, 'orla');
  m.spawn(25, 16, 'pip'); // in the bank
  m.spawn(33, 26, 'maren'); // by the shrine
  m.line(42, 29, 39, 29, '=', 1, [...soft]);
  m.line(39, 29, 39, 25, '=', 1, [...soft]);
  m.line(39, 25, 35, 22, '=', 1, [...soft]);
  m.obj(34, 25, 'shrine');
  m.spawn(28, 21, 'villager');
  m.spawn(36, 23, 'villager2');
  // cottage gardens
  m.blob(20, 19, 1.6, 1.1, ',', 0.3, 24, ['.']);
  m.blob(43, 31, 2, 1, ',', 0.3, 25, ['.']);
  m.blob(29, 13, 1.4, 1.2, ',', 0.3, 26, ['.']);

  // Forage bushes around the village edges
  for (const [bx, by, id] of [
    [20, 24, 'berry_bush'], [21, 27, 'herb_bush'], [37, 27, 'herb_bush'], [47, 25, 'berry_bush'], [46, 29, 'herb_bush'], [11, 26, 'berry_bush'],
  ] as const) m.obj(bx, by, id);

  // Chicken pen (west of the village), gate on the east side
  m.fence(12, 17, 8, 7, [{ x: 19, y: 20 }]);
  m.line(20, 20, 23, 21, '=', 1, ['.', ',']);
  m.spawn(15, 20, 'chicken', 4, 2, 5, { solo: true });
  // Ash the bowyer whittles by the pen, with a straw target to show off at
  m.spawn(21, 21, 'ash');
  m.obj(21, 23, 'archery_target');

  // Woods north of the village
  m.scatter(9, 8, 18, 8, 'tree', 16, 101);
  m.scatter(36, 7, 14, 6, 'tree', 12, 102);
  m.obj(19, 12, 'oak');
  m.obj(44, 9, 'oak');
  m.obj(14, 27, 'oak');

  // Goblin camp in the eastern woods
  // Kept north of the dock road (aggro range 3) so new players can reach the fishing spots safely.
  m.scatter(44, 9, 10, 8, 'tree', 9, 103);
  m.obj(46, 12, 'crates');
  m.obj(50, 13, 'barrel');
  m.spawn(48, 14, 'goblin', 4, 2, 9, { solo: true }); // no pack calls on the tutorial island

  // Road east to the dock. Walk until the coast, then lay planks over the water.
  let x = 41;
  while (m.get(x, 21) !== '~' && x < 63) { m.set(x, 21, '='); m.set(x, 20, m.get(x, 20) === '~' ? '~' : '='); x++; }
  const dockStart = x;
  for (let i = 0; i < 6; i++) { m.set(dockStart + i, 20, '_'); m.set(dockStart + i, 21, '_'); }
  m.obj(dockStart + 6, 20, 'fishing_spot');
  m.obj(dockStart + 6, 21, 'fishing_spot');
  m.obj(dockStart + 3, 22, 'fishing_spot');
  m.obj(dockStart + 1, 19, 'fishing_spot');
  m.obj(dockStart, 20, 'barrel');
  m.spawn(dockStart + 5, 20, 'tamsin');
  m.spawn(dockStart + 2, 21, 'fisher');

  // Quarry south of the village
  m.blob(35, 36, 6, 3, 's', 0.2, 31, ['.', ',', ':', '=']);
  for (const [rx, ry, id] of [
    [31, 35, 'copper_rock'], [33, 34, 'copper_rock'], [36, 34, 'tin_rock'], [38, 35, 'tin_rock'],
    [34, 38, 'copper_rock'], [37, 38, 'tin_rock'], [39, 37, 'copper_rock'], [30, 37, 'tin_rock'],
  ] as const) m.obj(rx, ry, id);
  // Brann's open-air forge on the quarry's east lip
  m.blob(43.5, 36, 2.6, 2, 's', 0.15, 32, ['.', ',', ':', '=']);
  m.obj(42, 35, 'furnace');
  m.obj(42, 37, 'anvil');
  m.obj(45, 35, 'barrel');
  m.spawn(44, 36, 'brann');

  // Cliff goats graze the south-east meadow
  m.blob(51, 31, 3.5, 2.5, ',', 0.3, 33, ['.']);
  m.spawn(51, 31, 'goat', 4, 2, 7, { solo: true });

  // South-west: shipwreck beach and rat burrows
  m.obj(9, 35, 'wreck');
  m.obj(11, 37, 'crate');
  m.obj(8, 33, 'barrel');
  m.line(13, 33, 23, 22, '=', 1, ['.', ',', ':']);

  // A creek from the west coast into a pond, crossing the beach path. The stepping stones are an
  // Agility shortcut; the long way round goes east past the quarry.
  m.line(4, 30, 26, 30, '~', 1, ['.', ',', ':', '=']);
  m.blob(27, 30, 2.2, 1.6, '~', 0.1, 41, ['.', ',', ':', '=']);
  let sx = 4;
  while (sx < 30 && m.get(sx, 31) !== '=' && m.get(sx, 29) !== '=') sx++;
  m.obj(sx, 30, 'stepping_stones');
  m.set(sx, 29, '='); m.set(sx, 31, '=');
  m.spawn(19, 39, 'giant_rat', 5, 3, 3, { solo: true });

  // Lived-in ground and coastal habitats, without moving the tutorial's existing paths or objects.
  m.wearArea(19, 12, 29, 22, 0.8);
  m.wearArea(28, 32, 19, 9, 0.9);
  for (const [px, py, id] of [
    [19, 19, 'daisies'], [20, 25, 'lavender'], [29, 13, 'lavender'], [44, 30, 'daisies'],
    [17, 15, 'bluebells'], [22, 10, 'ferns'], [39, 9, 'bluebells'], [45, 17, 'ferns'],
    [12, 32, 'marram'], [9, 37, 'shells'], [15, 36, 'driftwood'], [48, 32, 'thrift'],
    [24, 29, 'irises'], [28, 31, 'irises'], [15, 22, 'straw'], [44, 36, 'straw'],
  ] as const) m.prop(px, py, id, true, 1);
  for (const [cx, cy, id] of [
    [10, 34, 'crab'], [15, 38, 'oystercatcher'], [17, 22, 'butterfly'],
    [44, 30, 'bee'], [20, 12, 'robin'], [40, 10, 'squirrel'], [27, 29, 'dragonfly'], [34, 22, 'pigeon'],
  ] as const) {
    for (let r = 0; r <= 3; r++) {
      let found = false;
      for (let dy = -r; dy <= r && !found; dy++) for (let dx = -r; dx <= r && !found; dx++) {
        const x = cx + dx, y = cy + dy, tile = m.get(x, y);
        if (!['.', ',', ':', '='].includes(tile) || m.hasObj(x, y) || m.critters.some((c) => c.x === x && c.y === y)) continue;
        m.critter(x, y, id);
        found = true;
      }
      if (found) break;
    }
  }
  // Low coastal hills, with the lighthouse standing on the island's highest shoulder.
  m.heights = new Float32Array(m.width * m.height);
  for (let y = 0; y < m.height; y++) for (let x = 0; x < m.width; x++) {
    if (m.get(x, y) === '~') continue;
    const hill = (cx: number, cy: number, rx: number, ry: number) => Math.exp(-(((x - cx) / rx) ** 2) - (((y - cy) / ry) ** 2));
    m.heights[y * m.width + x] = 1.4 * hill(31, 7, 7, 6) + 0.7 * hill(17, 12, 10, 6) + 0.9 * hill(49, 30, 8, 8);
  }

  // Landmarks for the minimap and world map
  m.landmark(31, 6, 'lighthouse', 'Lighthouse');
  m.landmark(24, 15, 'bank', 'Bank');
  m.landmark(38, 14, 'cooking', 'Kitchen range');
  m.landmark(34, 25, 'shrine', 'Shrine');
  m.landmark(dockStart + 4, 21, 'fishing', 'Fishing dock');
  m.landmark(35, 36, 'mining', 'Quarry');
  m.landmark(16, 11, 'woodcutting', 'Northern woods');
  m.landmark(15, 20, 'chickens', 'Chicken pen');
  m.landmark(48, 13, 'combat', 'Goblin camp');
  m.landmark(19, 39, 'combat', 'Rat burrows');
  m.landmark(sx, 30, 'agility', 'Stepping stones');
  m.landmark(9, 35, 'wreck', 'Shipwreck');
  m.landmark(20, 26, 'forage', 'Herb & berry bushes');
  m.landmark(43, 36, 'smithing', 'Forge');
  m.landmark(44, 26, 'crafting', 'Tanning rack');
  m.landmark(51, 31, 'goats', 'Goat meadow');
  m.landmark(21, 22, 'archery', 'Bowyer');
  m.landmark(29, 20, 'general', "Juno's cart · buys anything");

  return m.build('saltmarrow', 'Saltmarrow Isle', { x: 12, y: 34 }, { x: 31, y: 21 });
}
