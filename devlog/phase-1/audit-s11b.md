# Audit · Phase 1, S11b: Plants by habitat

| | |
|---|---|
| **Date** | 2026-12-14 |
| **Scope** | Only what `npm run audit:scope` listed (section 3) |
| **Baseline** | The S11 town life audit (tenth addendum); these changes are uncommitted in the working tree |
| **Result** | 4 issues found and fixed before release; 248 tests; `npm run check` passes |
| **Ledger** | The files are stamped in [audit-ledger.json](../audit-ledger.json) |
| **Next audit** | After S11c: run `npm run audit:scope` and audit only what it lists |

[Back to the index](../README.md) · [Phase 1 devlog](devlog.md)

---

## 1. Method

1. Ran `npm run audit:scope`. Read the full diff of each file it listed, and the new test file in
   full.
2. Dumped the built mainland as text (a throwaway test, deleted afterwards):
   - counts of every object
   - the densest spot of each habitat, for screenshots
   - the town gardens, to place the beds, pots and roses on free ground
3. Took screenshots:
   - at 1280×720: the shore, a Fenwick pool bank, a wood edge, a south meadow, the farm's kitchen
     garden, Brindlewick's plot, and both towns' climbing roses
   - at 844×390: the shore
4. Benchmarked on the phone canvas (`?bench=1`, 844×390 at 2×) before and after, from two starts:
   the south meadows and the River Road.
5. Timed `decorate` in the test runner against the committed version.
6. Checked every new plant id against the existing herb puzzle and the quest objects.

---

## 2. Findings and fixes

| # | Severity | File | Finding | Fix |
|---|---|---|---|---|
| 1 | Medium | mainland.ts, objects.ts | Wild foxgloves in the wood-edge and Mossgrove lists clashed with the herb puzzle, which hides one foxglove (`foxglove_patch`). More than 300 look-alikes on the map would spoil the search | Wild foxgloves became rosebay willowherb: a different plant and name, with no actions. The herb patches stand in Brindlewick, where nothing wild grows |
| 2 | Low | renderer.ts | Both object passes walked every object on the map each frame. With about 6,500 objects that cost about 0.4 ms a frame on the phone canvas | The renderer looks up only the tiles in view (plus the old margin). The average is back within 0.2–0.3 ms of before, and p95 is the same or better |
| 3 | Low | mainland.ts | `decorate` grew from 38 ms to 173 ms in the test runner. Each land tile counted water 7 × 7 for each of its 25 neighbours, and checked for roads within three tiles | A summed-area table finds salt water; precomputed masks (`reach`) say "near water" and "near a road"; a flat flood fill (`waterBodies`); the river's rows are worked out once per column (`riverRows`); and the drift noise is only computed when a meadow plant may grow. Now about 110 ms, once, behind the fade |
| 4 | Low | mainland.ts | A climbing rose was placed against the guardhouse, not a cottage | Moved to Wynne's cottage wall |

Checked and fine:
- **Habitats.**
  - Shore plants are always within two tiles of water.
  - Lilies are only on water. The still-water flood fill keeps them off the sea, the inlet and the
    river.
  - Over 80% of the wood-edge plants are within six tiles of a tree.
  - Irises are by water or in Fenwick's wet meadows.
- **Spacing.**
  - `maps.test.ts` checks every map: no two centred patches side by side, and no single small
    pieces side by side.
  - `gatherClutter` still merges the long grass, pebbles and toadstools. It never meets a plant
    patch, because the small scatter keeps clear of them.
- **Blocking.**
  - The new bushes are placed only with a free 3 × 3 around them, and never on roads.
    `riverroad.test.ts` and `plants.test.ts` check both.
  - The vegetable beds are laid on tiles checked free in the dump. They aren't on roads, by doors
    or on spawns (`riverroad.test.ts`).
- **Chunk rule.** No ground effect changed: plants are objects, not ground painting.
- **Sprites.**
  - Hex colours only (`mix` on hex).
  - No `light()` on anything with skin.
  - Every variant id is registered in `VARIANTS`.
  - `veg_bed` is two tiles wide, with a `_part`, drawn by the existing `wide` offset in the scene
    and map-image passes.

Noted, not changed:
- Most of the remaining `decorate` time in the test runner is the runner's own overhead: imported
  constants (`W`, `H`) become property reads inside hot loops. The browser bundle inlines them.

---

## 3. Coverage: what was checked, and how deeply

| File | Read | Notes |
|---|---|---|
| src/data/maps/mainland.ts | Diff in full | `Habitat`, `PLANTS`, `PLANT_PATCHES`, `EDGE_BUSHES`, `FLORA.plants` and meadow lists, `decorate` (`drift`, salt, `reach`, lilies), `reach`, `riverRows`, `waterBodies`, garden placements, `place` for `veg_bed` |
| src/data/objects.ts | Diff in full | 25 new objects (17 patches, 5 bushes, `veg_bed` and its part, herb pots, climbing rose) |
| src/render/sprites.ts | Diff in full | `patchSpots`, `patchGrass`, 20 plant sprites, `bulrushSprite`, garden sprites, `LEAF_ALDER`, the `mix` import, `VARIANTS` |
| src/render/renderer.ts | Diff in full | `inSight`: the objects in view, looked up by tile |
| tests/maps.test.ts | Diff in full | No two centred patches side by side |
| tests/plants.test.ts | Full (new) | Four tests |

---

## 4. Accepted and deferred

- The duck pond in Brindlewick comes with the ducks in S11c (docs/10 §4.1).
- The climbing roses stand in the gaps between cottages, so the roof hides part of them from the
  front. That's accepted: they read as roses growing up the side wall.
