# Audit · Phase 1, S11a: Gullwind moved and the River Road

| | |
|---|---|
| **Date** | 2026-12-14 |
| **Scope** | Only what `npm run audit:scope` listed (section 3) |
| **Baseline** | The S11 fixes audit; these changes are uncommitted in the working tree |
| **Result** | 3 issues found and fixed before release; 236 tests; `npm run check` passes |
| **Ledger** | The files are stamped in [audit-ledger.json](../audit-ledger.json) |
| **Next audit** | After S11b: run `npm run audit:scope` and audit only what it lists |

[Back to the index](../README.md) · [Phase 1 devlog](devlog.md)

---

## 1. Method

1. Ran `npm run audit:scope` and read the full diff of each file it listed, and the new test file
   in full.
2. Searched `src/` for every mainland coordinate:
   - `town(`, `TOWN_OY`, `'mainland'`
   - literal `x: …, y: …` pairs
   Each one was sorted into Gullwind (`port`), Brindlewick (`town`) or the land beyond (the old
   frame, shifted).
3. Dumped the built map as text (a throwaway test, deleted afterwards) to check:
   - the River Road, the farm, the weir, the boardwalk and the old lamp road
   - that the new land joins Brindlewick's outskirts with no channel left over
4. Ran the pathfinder over the Lamp Roads routes, and tuned the fuse from the measured route lengths.
5. Took screenshots at 1280×720: the crossroads and hedges, the farmyard and orchard, the Old Weir,
   and the Saltings.

---

## 2. Findings and fixes

| # | Severity | File | Finding | Fix |
|---|---|---|---|---|
| 1 | High | mainland.ts | The new land stopped at column 96, but at some rows the old land beyond Gull Water only starts a few columns further east. That left a channel of water cutting the River Road country off from Brindlewick's outskirts | The new land reaches column 106 (`E + 50`), overlapping the old coast, so the two meet everywhere |
| 2 | Medium | quests-town.ts | With the towns apart, the old lamp road and the River Road were about the same length (64 and 66 running ticks). With the old fuse of 26, nobody could finish *Lamp Roads* | `FUSE_TICKS` 46: the old road (+27 from 9 lamps) makes it with 9 ticks spare; the main road falls 20 short; the east-lamps detour falls 8 short |
| 3 | Low | mainland.ts | Two blocking objects stood on road tiles: the new lamp at (50, 35) was on the old road's corner step, and the south gate's signpost stood on the road (there before this session) | The lamp moved to (50, 34). Gate signposts look for the nearest free verge tile. A new test checks that no blocking scenery stands on a road, a door or a spawn |

Checked and fine:
- **Save migration.**
  - Layouts 1 → 2 → 3 run in order.
  - Positions in Gullwind (x < 36) stay put, and the Gull Water bridge planks are at 33–35.
  - The fog's inlet column (cells 32–39) is copied to both sides.
  - The lamp bits keep the four east lamps and move the old west three past the two new ones.
  - A layout 2 save on Saltmarrow only has its fog moved.
- **Brindlewick's `local()`** (trapdoor and grate) subtracts both offsets. The Sewers' links back up
  land on the moved town (the S8 tests pass).
- **Region scenery.** `regionAt` takes mainland columns and converts them for the old frame. The
  River Road country counts as outskirts, and the farm, the weir and the Saltings' mud are left
  alone (`Quiet` rectangles).
- **The weir** is walkable stone across the river, and the boardwalk is planks over mud and water
  only.

Noted, not changed:
- `findPath`'s default limit (4000 nodes) is too small for a path the length of the River Road.
  Tests now pass their own limit. In the game, tap-to-walk stays within view, so the limit isn't
  reached.
- The ground benchmark wasn't run. The map is 19% bigger, but chunks are painted only when needed.
  The S11b benchmark check covers it.

---

## 3. Coverage: what was checked, and how deeply

| File | Read | Notes |
|---|---|---|
| src/data/maps/layout.ts | Full | `EAST_OX`, `MAINLAND_W` 344, layout 3, `OLD_EAST_FROM`, `town` / `port`, `NORTH_GATE` |
| src/data/maps/mainland.ts | Diff in full | `lowerRiver`, `inRiverland`, `regionAt` frames, the three shifted blocks, `buildRiverland`, the old road's new segments and lamps, gate signposts, `Quiet` |
| src/data/maps/brindlewick.ts | Diff in full | `local()` |
| src/data/dialogues.ts | Diff in full | `FERRY_LANDING` uses `port`; Farmer Maud's dialogue |
| src/data/items.ts | Diff in full | Egg, fried egg and milk: values, food, trade |
| src/data/npcs.ts | Diff in full | Farmer Maud |
| src/data/objects.ts | Diff in full | 12 new objects, signpost texts, egg cooking |
| src/data/quests.ts | Diff in full | Brindlewick markers use `town` |
| src/data/quests-town.ts | Diff in full | Gullwind places use `port`, `lampAt`, the fuse |
| src/data/shops.ts | Diff in full | Thistledown Farm |
| src/game/game.ts | Diff in full | The *Read* action for the milestone and gate signpost |
| src/game/save.ts | Diff in full | `moveMainland` steps, `fogCells` / `setFog`, the lamp bits |
| src/render/icons.ts | Diff in full | Egg, fried egg and milk icons (hex only) |
| src/render/sprites.ts | Diff in full | 11 new sprites, apples on `treeSprite`, variants; no `light()` on anything with skin |
| tests/riverroad.test.ts | Full (new) | Six tests |
| tests/brindlewick.test.ts, quests-s7.test.ts, quests-s10.test.ts | Diff in full | Coordinates moved to `town` / `port`, the layout 2 → 3 test, path limits |

---

## 4. Accepted and deferred

- The carter, the sheep, the pigs and Maud's sheepdog are in S11c (routes and critters).
- *The Unfinished Map* still lists 8 places. Thistledown Farm isn't one of them, to keep the quest
  as it was.
