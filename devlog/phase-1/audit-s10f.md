# Audit · Phase 1, after S10f (skill guide lists, "Used in")

| | |
|---|---|
| **Date** | 2026-12-14 |
| **Scope** | Only what `npm run audit:scope` listed: 4 changed files and 2 new ones (section 3) |
| **Baseline** | The S10e audit; these changes are uncommitted in the working tree |
| **Result** | 1 issue found and fixed (medium, a spoiler); 218 tests; `npm run check` passes |
| **Ledger** | The 6 files are stamped in [audit-ledger.json](../audit-ledger.json) |
| **Next audit** | After S11: run `npm run audit:scope` and audit only what it lists |

[Back to the index](../README.md) · [Phase 1 devlog](devlog.md)

---

## 1. Method

1. Ran `npm run audit:scope`: 4 changed and 2 new files.
2. Read the new files in full and the full diff of the changed ones.
3. Checked every item that can drop or be bought for a use. The rat tail has none yet; Alchemy is
   Phase 2.
4. **Looked for puzzles the guide could give away:**
   - Wynne's herb riddles
   - the *Wick and Wax* candle colours
   - Hesper's mould
5. Took screenshots: the Crafting guide at 1280×720, the Fishing guide at 844×390, and leather's
   long-press menu.

---

## 2. Findings and fixes

| # | Severity | Finding | Fix |
|---|---|---|---|
| 1 | Medium | The first version listed each candle's wax and wick, and tallow's "Used in" named the red candle. That's the answer to *Wick and Wax*'s puzzle, shown before the quest | A recipe behind an unfinished quest (its own or its workstation's) shows only its place and the quest tag; "Used in" skips it. Tested both ways |

---

## 3. Coverage: what was checked, and how deeply

| File | Read | Notes |
|---|---|---|
| src/game/guide.ts | In full | Built from RECIPES, COOKING, OBJECTS and NPCS; nothing in it is typed by a player, so it's safe to put in `innerHTML` |
| tests/guide.test.ts | In full | Rows, quest tags, hidden ingredients, secret patches, the mould, tools, "Used in" |
| src/ui/ui.ts | Diff in full | The guide section, `usedInHtml` |
| src/ui/style.css | Diff in full | `ul.methods` |
| src/data/objects.ts | Diff in full | `secret` on the herb helper (Wynne's six patches only) |
| src/data/items.ts | Diff in full | Rat tail examine text |

---

## 4. Accepted and deferred: don't re-raise unless something changes

| Item | Decision | Revisit when |
|---|---|---|
| The rat tail has no use | Accept until Alchemy (Phase 2). The examine text says so | Alchemy's first recipes |
| Skills with no content yet (Alchemy, Inscription, Hunting) show no list | Accept: the list appears by itself when their content is added | Phase 2 |
| Gathering rows name the object ("Oak tree"), not the place on the map | Accept: the world map's landmarks show where | If players ask where |

---

## 5. Verification

- `npm run check`: type-check clean, lint clean, **218 / 218 tests**, build succeeds.
- Screenshots checked:
  - the Crafting guide's list, with candles tagged *After Wick and Wax* and their ingredients hidden
  - the Fishing guide on a phone
  - leather's *Used in* line
