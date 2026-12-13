# Audit · Phase 1, after S8 (playtest notes: focus highlight, joystick, Skills tab, panel size, phone tracker)

| | |
|---|---|
| **Date** | 2026-12-14 |
| **Scope** | Only what `npm run audit:scope` listed: 9 changed files, none new (section 3) |
| **Baseline** | Commit `8973e86` (S8); these changes are uncommitted in the working tree |
| **Result** | 1 issue found and fixed during the build (low); 164 → 169 tests; `npm run check` passes |
| **Ledger** | The 9 files are stamped in [audit-ledger.json](../audit-ledger.json) |
| **Next audit** | After S9: run `npm run audit:scope` and audit only what it lists |

[Back to the index](../README.md) · [Phase 1 devlog](devlog.md)

---

## 1. Method

1. Ran `npm run audit:scope`: 9 changed files, nothing new or deleted.
2. Read the full diff since the S8 audit of every changed file.
3. **Walked the joystick through:**
   - the angle at each zone edge (30°, 60° and so on), with and without a held direction
   - a thumb drifting across an edge and back
   - releasing inside the shrunken dead zone
   - keyboard input, which has no lean axis and keeps the old x-first slide
4. **Walked the wall slide through:** a blocked diagonal target with both straight steps open (the
   reported case), and one straight step blocked, for each lean axis.
5. **Walked the focus target through:** a fight, walking to an NPC, Talk-to, use-item-on-NPC,
   walking to an object, gathering, cooking, making at a station, making with no station, picking
   up an item, a target that dies, and a target in a fishing spot (no sprite, so only the ring).
6. **Checked the layout:** every tab at the shared size on phone and desktop; the inventory and
   equipment grids centred in the wider panel; the chat, action button and tracker against the new
   width.
7. **Took screenshots:**
   - at 844×390, 2×: the Skills tab, the inventory at full height with the narrow tracker, an oak
     being chopped with its outline, the new stick zones
   - at 1280×720: the Skills tab and the tracker

---

## 2. Findings and fixes

| # | Severity | Area | Finding | Fix | Test |
|---|---|---|---|---|---|
| 1 | Low | `renderer.ts` | The first version drew only a ground ring. Under a tree it was hidden by the trunk and the player, so it did not show what was being chopped | The target's sprite also gets a pulsing outline (a cached silhouette stamped one pixel out in 8 directions) | Screenshot |

**Checked and fine:**
- **Joystick cause.** All 8 zones were 45°, so a thumb 23° off straight down walked diagonally.
  A blocked diagonal also always slid along x. So, near a post, a press that was mostly downward
  walked sideways. Both are fixed. The tests pin the zone edges, the hysteresis and the lean axis.
- **Hysteresis.** It only widens the current direction's own zone, so the stick never sticks on a
  direction more than 8° outside that zone.
- **`slideY` changes.** A change of lean axis calls `setHeldDirection` again with a held
  direction already set, so it doesn't cancel actions (that only happens when a hold starts).
- **Save.** `heldDir` isn't saved, and the order of `SKILLS` is unchanged, so saves are unaffected.
- **Silhouette cache.** Keyed by sprite canvas in a `WeakMap`, so outlines of sprites that leave
  their own caches are dropped with them. One canvas per sprite and colour.
- **Panel size.** The inventory (4 × slot) and equipment (3 × slot) grids are already centred, so
  the wider panel only adds margin. Phone panels use the full height they could already reach.

---

## 3. Coverage: what was checked, and how deeply

**Full** (the full diff since the S8 audit):

| Files | Notes |
|---|---|
| `src/render/renderer.ts` | `focusTarget`, `drawFocus`, `silhouette`, `blitGlow`, the outline hooks in objects and NPCs |
| `src/ui/controls.ts` | `toDir` zones, hysteresis and lean axis; `HeldDir` |
| `src/game/game.ts`, `src/game/entities.ts` | The slide order in `moveHeld`; the `heldDir` type |
| `src/game/skills.ts`, `src/ui/ui.ts` | `SKILL_LAYOUT`, the Skills grid, the total cell; removal of the `wide` class |
| `src/ui/style.css` | One panel size, stick zone shading, skill arrows, phone tracker |
| `tests/core.test.ts`, `tests/game.test.ts` | Read line by line |

---

## 4. Accepted and deferred: don't re-raise unless something changes

| Item | Decision | Revisit when |
|---|---|---|
| A fishing spot, a door or a building gets only the ground ring, not an outline | Accept: they have no single sprite; the ring sits on the tile | If players miss it |
| The outline stays on an NPC during dialogue if the Talk-to action is still set | Accept: it marks who is speaking | — |
| The phone tracker is 150 px wide even with no panel open | Accept: one width is simpler, and the steps wrap onto 4 lines instead | After the next playtest |
| The skill arrows (›) are small at phone size | Accept: they hint at the pairing; the guide explains it | After the next playtest |

---

## 5. Verification

- `npm run check`: type-check clean, lint clean, **169 / 169 tests**, build succeeds.
- Screenshots at 844×390, 2×: the Skills grid, the inventory panel at full height with the narrow
  tracker, the outlined oak while chopping, the stick's new zone shading.
- Screenshots at 1280×720: the Skills tab and the tracker.
