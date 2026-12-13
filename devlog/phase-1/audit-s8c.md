# Audit · Phase 1, after S8 (playtest notes: building kinds, minimap, world-map zoom, bigger mainland, bridge lag)

| | |
|---|---|
| **Date** | 2026-12-14 |
| **Scope** | Only what `npm run audit:scope` listed: 22 changed files and 1 new one (section 3) |
| **Baseline** | The S8b audit; these changes are uncommitted in the working tree |
| **Result** | 4 issues found and fixed during the build (1 medium, 3 low); 169 → 171 tests; `npm run check` passes |
| **Ledger** | The 23 files are stamped in [audit-ledger.json](../audit-ledger.json) |
| **Next audit** | After S9: run `npm run audit:scope` and audit only what it lists |

[Back to the index](../README.md) · [Phase 1 devlog](devlog.md)

---

## 1. Method

1. Ran `npm run audit:scope`: 22 changed files and 1 new one (`layout.ts`), nothing deleted.
2. Read the full diff of every changed file, and `mainland.ts` and `layout.ts` in full.
3. **Traced every mainland coordinate** through the move to `TOWN_OY`:
   - the ferry landing
   - the Goose trapdoor and the town grate, both ways
   - the respawn point and the home area
   - the quest places and markers
   - the gate guards' dialogue branches
   - the fog cells
4. **Walked the save migration through:**
   - an old save on the mainland
   - an old save on Saltmarrow with a mainland gravestone
   - a save from before S3 (no `map`)
   - a new save, which must not move
5. **Walked the world-map gestures through:**
   - a tap
   - a drag
   - a pinch, then lifting one finger and dragging with the other
   - the wheel
   - the buttons
   - opening the map again (it resets to the player)
6. **Profiled the ground painter** in node and ran the in-browser benchmark from the Gullwind quay
   across the bridge and through the town.
7. **Took screenshots:**
   - the world map, charted, at ×1 and ×2.5
   - Mossgrove, the outskirts and Copperhill at 1280×720
   - the north gate at 844×390, 2×, with the bigger minimap
   - the chapel, bank, guard post, inn and shops

---

## 2. Findings and fixes

| # | Severity | Area | Finding | Fix | Test |
|---|---|---|---|---|---|
| 1 | Medium | `ground.ts` | **Cause of the bridge lag.** Mainland chunks take about 90 ms to paint and most are 2 MB (two water frames). The 10 MB cache dropped chunks just behind the view, and 3 ms of painting a frame couldn't keep ahead of a run, so new chunks were painted at once | 40 MB cache; painting reaches 20 tiles ahead in the direction of travel; a missing chunk near the view gets 3× the time; the terrain warp is sampled on a 4 px grid (half its cost) | Benchmark: 0 stalls; `ground.test.ts` (chunks still match a whole-map paint) |
| 2 | Low | `mainland.ts` | Gulls spawned at fixed points landed in the sea or on a tree once the coast became noise-shaped | Gulls are placed on the nearest free sand tile, and `decorate` keeps every NPC spawn tile clear | `gullwind.test.ts` (every spawn walkable) |
| 3 | Low | `mainland.ts` | The first draw of the coast was a rounded square with straight west and east edges, which looked laid out by hand | A cubic superellipse whose edge is pushed in and out by 2-D noise; a ragged sea coast north and south of Gull Water | Screenshot |
| 4 | Low | `builder.ts` | A no-op term (`s === 0 ? 1 : 1`) in `curve`'s wander fade | Removed | — |

**Checked and fine:**
- **`shifted` applies once.** Methods that call other methods (`house` → `rect` → `set`,
  `line` → `set`) pass their own unshifted coordinates on. Only the outermost call adds the offset.
  `edge` unshifts itself, so it always covers the whole map. A link's target (on another map) is not
  shifted.
- **The Sewers.** `GOOSE_TRAPDOOR` and `TOWN_GRATE` are in mainland coordinates. Brindlewick places
  them through `local()` inside the shift, so the link and its return point agree (`sewers.test.ts`).
- **Gates.** A flood fill from the ferry reaches the outskirts on all sides and the north gate, but
  no tile of Mossgrove, Copperhill, Fenwick or the Sunscar road. At least 6 closed gates exist.
- **Gate guards.** The guards' lines pick north, east or south from their position (y > 200 is
  south, x > 120 is east), which matches where the three guards stand.
- **Migration.**
  - It runs only without `layout`, or with a lower one. New saves write `MAINLAND_LAYOUT`, so a
    loaded save is never moved twice.
  - An old save off the mainland moves only a mainland gravestone.
  - The fog is copied cell by cell into the 36-wide grid, 8 rows down. `explore()` then keeps it,
    because its length already matches the map.
- **World-map gestures.**
  - The canvas has `touch-action: none`, so iOS doesn't scroll or zoom the page.
  - A second finger marks the press as moved, so ending a pinch never walks.
  - When one finger of a pinch lifts, the other carries on as a drag from where it is.
- **Memory.** Chunks take at most 40 MB, plus those in view. The map image is 1152 × 960 (4.4 MB).
  The total is within what iOS Safari allows a page's canvases.
- **Scenery variants.** `sceneryAt` hashes the tile position, so the minimap, world map and main
  view always pick the same variant.
- **HTML safety.** No new `innerHTML` with outside text. The `flag` console command accepts only
  `[a-z0-9_]` names.

---

## 3. Coverage: what was checked, and how deeply

**Full** (the full diff since the S8b audit, or the whole file):

| Files | Notes |
|---|---|
| `src/data/maps/layout.ts` (new), `src/data/maps/mainland.ts` | Read in full: land, water, roads, fence and gates, `decorate`, regions, landmarks |
| `src/data/maps/builder.ts` | `shifted`, the offset in every method, `curve`, `objAt` / `unobj`, building kinds |
| `src/data/maps/brindlewick.ts`, `src/data/maps/sewers.ts`, `src/data/maps/testfield.ts` | Mainland coordinates; `local()`; exported `fenceLine`; building kinds; a comment |
| `src/data/dialogues.ts`, `src/data/quests.ts` | The ferry landing; the south gate's branch; quest places and markers moved by `TOWN_OY` |
| `src/data/objects.ts`, `src/render/sprites.ts` | New trees and decor; their sprites (hex colours only, no `light()` on map sprites); `VARIANTS` |
| `src/render/buildings.ts` | Each kind's walls, windows, roof and details; signs |
| `src/render/ground.ts`, `src/render/tiles.ts` | Budget, lookahead, urgent painting; `gridSampler` (fixed to the world, so chunks agree) |
| `src/render/renderer.ts`, `src/ui/ui.ts`, `src/ui/style.css`, `src/main.ts` | World-map zoom, pan and clamping; gestures; zoom buttons; the minimap size; `?mapzoom` |
| `src/game/save.ts`, `src/game/debug.ts` | `layout`, `moveMainland`; the `flag` command |
| `tests/brindlewick.test.ts`, `tests/gullwind.test.ts`, `tests/quests-s7.test.ts`, `tests/ground.test.ts` | Read line by line |

---

## 4. Accepted and deferred: don't re-raise unless something changes

| Item | Decision | Revisit when |
|---|---|---|
| The regions beyond the gates are scenery only (no NPCs, monsters or quests) | Accept: each region is built in its own session (S9–S16) | Each region's session |
| A long run still repaints chunks it passed earlier (55 paints for 22 kept on the benchmark) | Accept: none of them stall, and the cache cap protects phone memory | If frame times rise on the phone |
| World-map labels overlap at ×1 zoom | Accept: the map opens at ×2.5, where they're clear | After the next playtest |
| The Mossgrove stream splits the outskirts; its only crossing inside the fence is the east road's bridge | Accept: it gives the outskirts a shape; the bridge is on the way east | If players get lost |
| The fence runs in steps where its line is diagonal | Accept: it stays 4-connected, so nothing slips through | — |

---

## 5. Verification

- `npm run check`: type-check clean, lint clean, **171 / 171 tests**, build succeeds.
- Ground benchmark from the Gullwind quay (1256×628 @3x): average 9.2 ms, p95 12.3 ms, **0 stalls**,
  44 MB of images.
- Screenshots: the charted world map at ×1 and ×2.5; Mossgrove, the outskirts and Copperhill; the
  north gate on the phone with the bigger minimap; the chapel, bank, guard post, inn and shops.
