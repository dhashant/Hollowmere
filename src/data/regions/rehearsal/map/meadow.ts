import { type MapData, MapBuilder } from '../../../maps/builder';

/**
 * The Testing Meadow (S14f rehearsal): a hedged meadow with a low stone wall, a gate on the south
 * edge, Warden Pim's hut beside it, and a hidden bracken patch in the north-east corner where
 * Old Bracken lairs (no signpost: found by exploring).
 *
 * Gaps: `meadow_stone` and `warden_hut` have no object def in the shared data/objects.ts yet, so the
 * waymarker is a `boulder` for now and the hut is a Building (see requests/engine/rehearsal-world-1.md).
 */
export function buildRehearsalMeadow(): MapData {
  const m = new MapBuilder(36, 24, '.');
  // Flowers across the open meadow, then a worn path from the gate to the hut door.
  m.blob(10, 12, 8, 5, ',', 0.3, 11);
  m.blob(26, 9, 6, 4, ',', 0.3, 23);
  m.curve([[18, 22], [18, 19], [20, 17], [23, 16]], '=', 2, { wander: 0.4, seed: 5 });

  // Borders: a low stone wall on the south side (gate at 18,22), hedges on the other three sides.
  m.boundary('stone', [[1, 22], [18, 22], [34, 22]], { gates: [{ x: 18, y: 22 }] });
  m.boundary('hedge', [[1, 22], [1, 1], [34, 1], [34, 22]]);
  // A second low wall cutting the west meadow, with a gap, so the ground is not one open field.
  m.boundary('stone', [[2, 14], [9, 14], [9, 18]], { gates: [{ x: 9, y: 16 }] });

  // Warden's hut by the gate: door on the south wall, Pim stands on the step.
  m.house(21, 16, 5, 4, 23, 'thatch', true);
  m.set(23, 20, 'D');
  m.wearArea(15, 15, 12, 8, 0.8);
  m.spawn(22, 21, 'warden_pim');
  m.landmark(23, 18, 'general', "Warden Pim's hut");

  // The mossy waymarker beside the path (boulder until the meadow_stone object exists).
  m.obj(16, 19, 'meadow_stone');
  m.scatter(3, 3, 22, 17, ['shrub', 'tall_grass', 'pebbles'], 14, 7);

  // Hares on the meadow floor, solo.
  for (const [x, y] of [[8, 9], [13, 6], [20, 11], [27, 13], [5, 18], [16, 4]] as const) {
    m.spawn(x, y, 'meadow_hare', 1, 0, 0, { solo: true });
  }

  // The bracken patch, north-east: dense shrubs shut it in, with one narrow way in from the south-west.
  m.rect(27, 2, 7, 6, '.');
  for (let x = 26; x <= 33; x++) for (const y of [2, 7]) if (!(x === 27 && y === 7)) m.obj(x, y, 'shrub');
  for (let y = 3; y <= 6; y++) m.obj(26, y, 'shrub');
  m.scatter(28, 3, 5, 4, ['tall_grass', 'mushrooms'], 6, 31);
  m.spawn(30, 4, 'old_bracken', 1, 0, 0, { solo: true });

  return m.build('rehearsal_meadow', 'Testing Meadow', { x: 18, y: 21 }, { x: 18, y: 21 }, { backdrop: '#6b8f4e' });
}
