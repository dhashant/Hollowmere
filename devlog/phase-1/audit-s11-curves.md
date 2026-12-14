# Audit · Phase 1, walls, fences and hedges along curves

| | |
|---|---|
| **Date** | 2026-12-14 |
| **Scope** | Only what `npm run audit:scope` listed (section 3) |
| **Baseline** | The S11 wall audit; these changes are uncommitted in the working tree |
| **Result** | 4 issues found and fixed before release; 238 tests; `npm run check` passes |
| **Ledger** | The files are stamped in [audit-ledger.json](../audit-ledger.json) |
| **Next audit** | After S11b: run `npm run audit:scope` and audit only what it lists |

[Back to the index](../README.md) · [Phase 1 devlog](devlog.md)

---

## 1. Method

1. Read the full diff of each listed file.
2. Ran `ground.test.ts`: chunks still match a whole-map paint with boundaries drawn.
3. Ran every reachability test: the regions not yet built stay shut, and the gates, the bank, the
   quest objects and the gateways in the wall can all be reached.
4. Took screenshots at 1280×720 with a fresh browser profile:
   - the wall's north-west and north-east curves and its north gate
   - the sheep field (also at zoom 4)
   - the hedge ring at the north gate
   - the graveyard
   - Saltmarrow's pen

---

## 2. Findings and fixes

| # | Severity | File | Finding | Fix |
|---|---|---|---|---|
| 1 | Medium | mainland.ts | The old hedge ring's north-gate control point was in mainland coordinates inside an old-frame block (56 columns east), so the line doubled back on itself: part of the "looks weird" | `NORTH_GATE.x - E` |
| 2 | Low | builder.ts | Samples were up to 1.54 px apart where the spline speeds up, enough to leave pinholes in fence rails | 24 samples per tile; the test checks spacing under 1.5 px |
| 3 | Low | tiles.ts | Hedges first painted as a flat green band | Leaf clumps lit on their upper left, haws and blossom, a soft dark outline (with a 1 px border on the work window so chunk edges agree) |
| 4 | Low | tiles.ts | Every chunk allocated about 3 MB of working arrays, even with no boundary near it | Returns early when no boundary's box is within reach |

Checked and fine:
- **Chunk seams.**
  - A stamp reaches at most 16 px, and only samples within that distance are stamped.
  - The strongest layer wins; ties go to the later sample, and samples are always visited in the
    same order, so any chunk gives the same pixel.
- **Blocking.**
  - Diagonal steps fill the corner nearer the line, so the drawn line and the blocking tiles agree
    to within half a tile.
  - Gates the line only passes beside open the nearest stretch (≤ 1.5 tiles).
- **Saves.** A save standing on a new `h` tile loads onto the nearest free tile.
- **Minimap.** `mapBase` gives `h` a dark grass colour, so hedge lines show on the map image.

Noted, not changed:
- The `hedge` object and sprite still exist but are no longer placed. They can serve single bushes
  later.
- Building walls are still rectangular. Houses are square by design; the rule is about lines across
  the land.

---

## 3. Coverage: what was checked, and how deeply

| File | Read | Notes |
|---|---|---|
| src/data/maps/brindlewick.ts | Full diff | `fenceLine` removed |
| src/data/maps/builder.ts | Full diff | `Boundary`, `boundary`, `fence`, tile `h` |
| src/data/maps/mainland.ts | Full diff | town wall loop, hedge ring, sheep field, roadside hedges |
| src/render/renderer.ts | Full diff | `mapBase` colour for `h` |
| src/render/tiles.ts | Full diff | `drawBoundaries` |
| tests/riverroad.test.ts | Full diff | boundary checks |

---

## Addendum · straight runs, hand-built (same day)

Playtest feedback: round isn't the point; boundaries should look naturally built.
- Read the diff of `builder.ts` (`boundary` straight mode, `fence`) and `mainland.ts` (the wall's
  corners, `smooth` for roadside hedges).
- **Checked.**
  - The waver is a smooth value noise over distance along the line, times `sin(πu)`, so it's nil
    at every corner. A whole run sits in the same place whichever chunk paints it.
  - An enclosure's corners move by ±0.45 tiles and its kink by up to 1 tile outward. The gate
    fallback (≤ 1.5 tiles) still opens every gate; the reachability tests pass.
- **Screenshots:** the wall's corner, Saltmarrow's pen, the graveyard, the wheat field, the sheep
  field.
- No new issues.

## 4. Open items carried forward

- Single hedge bushes (the old object) aren't used on the map.
