# Audit · Phase 1, elevation (hills, valleys, cliffs, the Knoll)

| | |
|---|---|
| **Date** | 2026-12-14 |
| **Scope** | Only what `npm run audit:scope` listed (section 3) |
| **Baseline** | The S11 polish audit; these changes are uncommitted in the working tree |
| **Result** | 3 issues found and fixed before release; 237 tests; `npm run check` passes |
| **Ledger** | The files are stamped in [audit-ledger.json](../audit-ledger.json) |
| **Next audit** | After S11b: run `npm run audit:scope` and audit only what it lists |

[Back to the index](../README.md) · [Phase 1 devlog](devlog.md)

---

## 1. Method

1. Read the full diff of each listed file.
2. Ran `tests/ground.test.ts`: chunks still match a whole-map paint with the height shading on.
3. Ran the reachability tests: Lamp Roads, every gate, the quest objects. Added a test that the
   cliff blocks and that the way up goes round by a gap.
4. Took screenshots at 1280×720:
   - Harrow Edge and its gap
   - the Gullwind cliff
   - the Knoll
   - Copperhill
   - the world map

---

## 2. Findings and fixes

| # | Severity | File | Finding | Fix |
|---|---|---|---|---|
| 1 | Medium | tiles.ts | Hill shading at first changed brightness by only about ±0.1, which the grass mottling hid | Slope term ×0.95 (was ×0.3), clamped to −0.3…+0.22 |
| 2 | Medium | mainland.ts | Plateau steps behind the cliffs shaded as light and dark streaks along the cliff foot, because smoothing the height between tiles spreads the step over a tile | The cliffs are left out of the height field; the rock faces show the step |
| 3 | Low | mainland.ts | Harrow Edge's line wobbled every 6 tiles, which stacked the face into notches | The wobble's scale is 13 tiles |

Checked and fine:
- **Chunk seams.** `hillShade` samples heights ±7 px around a point on a 4 px world grid, well
  inside the painter's 3-tile margin.
- **Cost.** The shading adds about 17 000 samples per chunk. `shapeLand`'s blur is about 4 M
  additions, once per mainland build.
- **Saves.** Heights are derived, not saved. A save standing where a cliff now is loads onto the
  nearest free tile (`save.ts`, `nearestFree`).
- **Cliffs.** They're laid only on open ground (`soft`), so roads, the farm and the lamp posts keep
  their tiles. Scenery keeps a free tile around them (`built` in `decorate`).
- **Colours.** Every colour is hex, and `mapBase` gives `c` a stone colour.

Noted, not changed:
- Movement ignores height: slopes cost nothing to walk. That's intended for now.
- Regions past the gates have hills but no cliffs yet. Their sessions can add cliff lines with
  `cliffLine`.

---

## 3. Coverage: what was checked, and how deeply

| File | Read | Notes |
|---|---|---|
| src/data/maps/builder.ts | Full diff | `c` tile, `heights` field |
| src/data/maps/mainland.ts | Full diff | `cliffLine`, `shapeLand`, Harrow Edge, Gullwind cliff, the Knoll |
| src/data/objects.ts | Full diff | cairn |
| src/render/renderer.ts | Full diff | `mapBase` colour for `c` |
| src/render/sprites.ts | Full diff | cairn sprite |
| src/render/tiles.ts | Full diff | `heightAt`, `hillShade`, `drawCliff`, shading in the base loop |
| tests/riverroad.test.ts | Full diff | elevation test |

---

## 4. Open items carried forward

- Height doesn't affect movement or line of sight.
- No cliffs beyond the River Road country yet.
