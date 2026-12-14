# Audit · Phase 1, Brindlewick's wall and the outskirts' hedgerows

| | |
|---|---|
| **Date** | 2026-12-14 |
| **Scope** | Only what `npm run audit:scope` listed (section 3) |
| **Baseline** | The S11 elevation audit; these changes are uncommitted in the working tree |
| **Result** | 2 issues found and fixed before release; 238 tests; `npm run check` passes |
| **Ledger** | The files are stamped in [audit-ledger.json](../audit-ledger.json) |
| **Next audit** | After S11b: run `npm run audit:scope` and audit only what it lists |

[Back to the index](../README.md) · [Phase 1 devlog](devlog.md)

---

## 1. Method

1. Read the full diff of each listed file.
2. Dumped the tiles around Brindlewick before and after, to place the wall between the old lamp
   road (rows 101–104) and the first buildings (row 107), and to check that it meets the river on
   both sides.
3. Ran every reachability test: the gates, the bank, the quest objects, Lamp Roads, and that the
   regions not yet built stay shut.
4. Took screenshots at 1280×720: the north and west gateways, and the hedge at the north gate.

---

## 2. Findings and fixes

| # | Severity | File | Finding | Fix |
|---|---|---|---|---|
| 1 | Medium | mainland.ts | Where a road runs along the outer ring, the extra gates became hedges standing on road tiles (the scenery test caught it) | The tile under them becomes grass |
| 2 | Medium | quests-town.ts | *Lamp Roads*: the old road's route now goes out through the north gate, 2 ticks longer, which broke its margin | Fuse 46 → 48; the main road still runs out (checked by the same test) |

Checked and fine:
- **Painting.** `drawTownWall` writes only inside its own tile (the shadows are in-tile tints), so
  chunks still match a whole-map paint (`ground.test.ts`). `mapBase` has a colour for `w`.
- **Scenery.** `decorate` treats `w` as built, so trees keep clear of the wall.
- **Saves.** A save standing where the wall or a hedge now is loads onto the nearest free tile.
- **Watchmen.**
  - The bridge watchman's spawn may land on the bank's sand or water; NPC spawns already move to
    the nearest free tile.
  - Their dialogue is written for this wall, so the three `gate_guard`s keep their own lines about
    the closed roads.
- **Hedge sealing.** `fenceLine` keeps the hedge 4-connected, as it did the fence. The test that
  Mossgrove, Copperhill, Fenwick and the Sunscar road can't be reached still passes.

Noted, not changed:
- Gullwind has no wall. It's a harbour on a headland, with the inlet and the cliffs round it.
  A wall can come with a later pass if the town grows.
- Watchmen don't patrol yet; routes come in S11c.

---

## 3. Coverage: what was checked, and how deeply

| File | Read | Notes |
|---|---|---|
| src/data/dialogues.ts | Full diff | watchman |
| src/data/maps/brindlewick.ts | Full diff | `fenceLine` hedge option |
| src/data/maps/builder.ts | Full diff | `w` tile |
| src/data/maps/mainland.ts | Full diff | `townWall`, the hedge ring, `decorate` built check |
| src/data/npcs.ts | Full diff | watchman, dress |
| src/data/objects.ts | Full diff | gate_pier |
| src/data/quests-town.ts | Full diff | fuse 48 |
| src/render/renderer.ts | Full diff | `mapBase` colour for `w` |
| src/render/sprites.ts | Full diff | gate pier sprite |
| src/render/tiles.ts | Full diff | `drawTownWall` |
| tests/riverroad.test.ts | Full diff | wall test |

---

## 4. Open items carried forward

- The hedge ring and barred gates come down region by region (docs/10 §1c).
- No town wall for Gullwind yet.
