# Audit · Phase 1, session S4 (chunked ground rendering, hiding finished quests)

| | |
|---|---|
| **Date** | 2026-12-13 |
| **Scope** | Only what `npm run audit:scope` listed: 6 changed files and 4 new ones (section 3) |
| **Baseline** | Commit `4f5563a` (S3); S4 is uncommitted in the working tree |
| **Result** | 4 bugs fixed (2 medium, 2 low), 1 older display bug fixed, chunk painting made about 3× faster; 105 → 110 tests; `npm run check` passes |
| **Ledger** | The 10 files are stamped in [audit-ledger.json](../audit-ledger.json) |
| **Next audit** | After S5: run `npm run audit:scope` and audit only what it lists |

[Back to the index](../README.md) · [Phase 1 devlog](devlog.md)

---

## 1. Method

1. Ran `npm run audit:scope`: 6 changed and 4 new files, nothing deleted.
2. Read `ground.ts`, `bench.ts`, `testfield.ts` and `ground.test.ts` line by line, and the full
   diff of `tiles.ts`, `renderer.ts`, `ui.ts`, `main.ts`, `style.css` and `maps/index.ts`.
3. **Checked the painter's correctness** with a test: every chunk of Saltmarrow and the cellar must
   match a single whole-map paint pixel for pixel.
   - Then checked by hand that each speed-up keeps that true: the uniform-tile shortcut, the
     smoothing skip, the meadow grid and the reused scratch arrays.
4. **Measured it** with `?bench=1` in headless Edge, at 844×390 (2× and 3×): frame times, stalls,
   the longest background slice, and image memory. Profiled single generator steps in Node.
5. **Walked through the cache rules:** the budget, never dropping chunks near the view, painting on
   arrival, background priority, leaving a map, and the map image.
6. **Checked outside input:**
   - `?bench=1` only prints numbers, and they're escaped like every chat line.
   - The quests toggle stores `'1'` or `'0'` and reads nothing else back.
7. **Took screenshots:**
   - the test field and its world map
   - Saltmarrow and its world map
   - the cellar, and a cellar → kitchen round trip
   - the Quests panel with finished quests

---

## 2. Findings and fixes

| # | Severity | Area | Finding | Fix | Test |
|---|---|---|---|---|---|
| 1 | Medium | `tiles.ts` (painter loops) | The smoothing and distance loops checked their `yield` after a `continue`. Rows whose last pixel was skipped (uniform ground, or a pixel already at distance 0) never yielded, so one background step could run for 21 ms on desktop. That's a visible hitch on a phone | Loops yield once per band of rows, outside the inner loop. The longest step is now about 3.5 ms (6.5 ms on the very first chunk) | `paints in small steps…`; benchmark `maxWorkMs` 21.6 → 6.5 |
| 2 | Medium | `ground.ts` (background order) | A map-image chunk being painted kept its slow slice (a third of the budget) until it finished, up to about 1.5 s, even after the player turned toward an unpainted chunk. That chunk could then stall | A map-image job gives way as soon as a chunk near the view is missing | `drops a map-image job as soon as…` (fails with the fix removed) |
| 3 | Low | `renderer.ts` | The map image of every map visited stayed in memory, up to 1.4 MB each. With Phase 1's 15 or so maps that alone would exceed the memory target | Only the last 3 maps are remembered | Code reading |
| 4 | Low | `ground.ts` (arrival) | On arrival only the chunks in view were painted. At Saltmarrow the first steps east crossed into an unpainted chunk before the painter got to it (2 stalls in the benchmark) | On arrival, chunks up to 4 tiles past the view are painted too, while the screen is faded | Benchmark: 0 stalls on both maps |
| 5 | Low | `renderer.ts` (world map) | **Older than S4.** The world map's edge fade was hard-coded to the sea colour, so the cellar showed a blue fringe | It uses the map's backdrop | Screenshot |

**Speed (not a bug):** a chunk took about 270 ms to paint in Node; it now takes 80–95 ms. The
painter skips work inside uniform tile blocks (the result is provably the same), reads tile kinds
from a small grid, samples the broad meadow tint every 8 px, and reuses its scratch arrays.

**Checked and fine:**
- **Seams.** Every effect is a function of world pixel coordinates. Each distance and neighbour
  lookup stays within the 3-tile margin, and the test confirms an exact match on both real maps.
- **Shared scratch arrays.** Only one chunk is painted at a time. Painting a chunk at once drops the
  background job first, and leaving a map drops it too.
- **Memory.** A chunk with no water keeps one image, not two. Chunks painted only for the map image
  are dropped first when over budget.
- **Benchmark.** It moves the player and puts them back afterwards. Its reported times include
  finishing each frame's drawing (a 1-pixel read). Without that, headless Edge saves up unseen frames
  and draws them in multi-second bursts.
- **Hide done.** The quest open in the journal stays listed while hidden. The setting survives a
  reload.

---

## 3. Coverage: what was checked, and how deeply

**Full:**

| Files | Notes |
|---|---|
| `src/render/ground.ts`, `src/render/bench.ts`, `src/data/maps/testfield.ts`, `tests/ground.test.ts` (all new) | Read line by line |
| `src/render/tiles.ts` | Chunk window and margin, generator yields, `PixBuf`, uniform tiles, smoothing skip, meadow grid, scratch arrays |
| `src/render/renderer.ts` | Ground drawing through the layer, background painting, remembered maps, map overlay, minimap and world map, edge fade |
| `src/ui/ui.ts`, `src/ui/style.css` | Hide-done toggle and list spacing |
| `src/main.ts`, `src/data/maps/index.ts` | `?bench=1`; `testfield` registered |

---

## 4. Accepted and deferred: don't re-raise unless something changes

| Item | Decision | Revisit when |
|---|---|---|
| Fully zoomed out on a large desktop window, the chunks near the view can need about 40 MB, over the 10 MB budget | Accept: chunks near the view are never dropped, and phones never zoom that far out | If desktop memory becomes a problem |
| A teleport within the same map (console `tele`, or respawning on the current map) paints the new view at once, without a fade | Accept: rare, and the console is a developer tool. Map changes are faded | S6 (the respawn point moves to Brindlewick, a different map) |
| Headless frame times can't stand in for an iPhone: with the GPU off the raster cost dominates, and with the GPU on the pixel read stalls it | Accept: stalls, slice length and memory are the reliable measures; check on a real phone | When testing on the device |
| On a large map the world map shows the backdrop where chunks aren't painted yet, for the first few seconds | Accept: it fills nearest-first; S7's fog of war will cover unvisited parts anyway | S7 |
| `testfield` is listed in `MAP_BUILDERS`, so `goto` can reach it and a save can hold it | Accept: a developer map, reachable only with `goto`, that loads fine | Before release |
| The meadow tint is now blended from an 8 px grid, so the ground differs very slightly from S3 | Intended | — |
| The Hide done toggle has no automated click test (the tests run without a DOM) | Accept: the logic is two lines; the toggle was checked on screen | If a DOM test setup is added |

---

## 5. Verification

- `npm run check`: type-check clean, lint clean (56 files), **110 / 110 tests**, build succeeds.
- Regression test 2 fails with its fix removed and passes with it restored.
- Benchmark, test field at 844×390, 2×, software rendering:
  - 0 stalls over 2,664 frames
  - frames average 8.9–9.8 ms, p95 11.8–12.9 ms
  - longest background slice 6.5–6.8 ms
  - 11.4 MB of images
- At 3×, frame cost matches Saltmarrow's (about 19 ms in software on both).
- Screenshots:
  - the test field with the benchmark result, and its fully painted world map
  - Saltmarrow, its world map, the cellar, and a cellar → kitchen round trip
  - the Quests panel with two finished quests and the Hide done toggle
