# Audit · Phase 1, S12a follow-up: Our own arms, not a borrowed list

| | |
|---|---|
| **Date** | 2026-12-15 |
| **Scope** | Only what `npm run audit:scope` listed (section 3) |
| **Baseline** | The S12a audit; S12a and this rework are uncommitted in the working tree |
| **Result** | 3 issues found and fixed before release; 277 tests; `npm run check` passes |
| **Ledger** | The files are stamped in [audit-ledger.json](../audit-ledger.json) |
| **Next audit** | After the next session: run `npm run audit:scope` and audit only what it lists |

[Back to the index](../README.md) · [Phase 1 devlog](devlog.md)

---

## 1. Method

1. Ran `npm run audit:scope`. Read the diff of each file it listed against the S12a state.
2. Searched the code and tests for every old name: the old item ids, the old constants, and the
   old type strings. None are left. "Spear" stays only as flavour text: the weapon rack's examine
   line and a militia line.
3. Ran the full suite. This includes a new check that no style takes a borrowed name, and the
   Grisk simulator: skilled 100/100 with iron and with bronze, careless 0/100, unchanged.
4. Took screenshots:
   - the bag with every new item (844×390 at 2×)
   - the Combat tab with a sword and with a quarterstaff, and with a sword on the smallest phone
     (667×375)
   - close-ups of each new weapon held (`zoom=7`)

---

## 2. Findings and fixes

| # | Severity | File | Finding | Fix |
|---|---|---|---|---|
| 1 | Medium | sprites.ts | Splicing in the new overlays left an empty `kind === 'sling'` branch ahead of the real one in both views, so the sling wasn't drawn in hand | Removed the empty branch (the linter's duplicate-condition rule caught it) |
| 2 | Low | sprites.ts | Held, the flail's swingle lay in line with its handle, so it read as a club | The swingle now hangs down from the chain over a raised handstaff |
| 3 | Low | ui.ts, style.css | "Downright" and "Guardant" touched the pill edges; "Blunt · quarterstaff" was cut short beside Retaliate | Tighter pill padding in the style row; a family name longer than 8 letters is left out of the heading (the weapon shows in the grid) |

Checked and fine:
- **Saves.** S12a was never released, so renaming its item ids needs no save step.
  `player.style` keeps the same three values.
- **Random numbers.** The quarterstaff's turn-aside roll uses the game's `rng`, and only while one
  is wielded, so other fights roll as before.
- **Recipes.** The flail (a bar and a log), the rowan rod (a log and redberries) and the
  quarterstaff (two logs) are each worth at least their inputs (`data.test.ts`).
- **Guides.** The unlock lines name each new recipe at its level, so the guide joins them.

---

## 3. Coverage: what was checked, and how deeply

| File | Read | Notes |
|---|---|---|
| src/data/weapons.ts | Full (rewritten) | Families, styles, `FAMILY_NAMES`, notes, constants, type names |
| src/data/items.ts | Diff in full | The new weapons; armour profiles keyed by point, edge and blunt |
| src/data/npcs.ts | Diff in full | Types, weaknesses and `defT` renamed |
| src/data/recipes.ts | Diff in full | Flail, falchion, bill, rowan rod, quarterstaff; the sling's label |
| src/data/shops.ts | Diff in full | Hobb's and Gus's stock |
| src/data/unlocks.ts | Diff in full | Guide lines |
| src/game/combat.ts | Diff in full | Type names and defaults |
| src/game/game.ts | Diff in full | Constants, bill reach, flail pierce, the quarterstaff's turn-aside, rod casts |
| src/game/gear.ts | Diff in full | Bill reach |
| src/game/bossSim.ts | Diff in full | Comment only |
| src/render/icons.ts | Diff in full | Falchion, flail, bill, quarterstaff, rowan rod |
| src/render/sprites.ts | Diff in full | Held overlays in both views |
| src/ui/ui.ts | Diff in full | Family names, the heading, chip labels |
| src/ui/style.css | Diff in full | Style-row pills |
| tests/combat-types.test.ts | Full | 20 tests, four of them new |
| tests/game.test.ts | Diff in full | The knife-on-logs choice |

---

## 4. Accepted and deferred

- The quarterstaff's turn-aside shows only as a smaller hit splat, with no message or animation.
  Revisit with combat sounds (docs/09).
- The longbow, crossbow, warhammer and poleaxe are planned (docs/03 §1.3) but not built.
