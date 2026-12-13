# Audit · Phase 1, after S8 (lore rework: in-game text brought in line with the new history)

| | |
|---|---|
| **Date** | 2026-12-14 |
| **Scope** | Only what `npm run audit:scope` listed: 5 changed files, none new (section 3) |
| **Baseline** | The S8c audit; these changes are uncommitted in the working tree |
| **Result** | 2 issues found and fixed (low); 171 tests; `npm run check` passes |
| **Ledger** | The 5 files are stamped in [audit-ledger.json](../audit-ledger.json) |
| **Next audit** | After S9: run `npm run audit:scope` and audit only what it lists |

[Back to the index](../README.md) · [Phase 1 devlog](devlog.md)

---

## 1. Method

1. Ran `npm run audit:scope`: 5 changed files. The design and lore docs changed too, but docs are
   not in the audit ledger; they were checked against each other by hand (step 4).
2. Read the full diff of every changed file.
3. **Searched all of `src/` and `tests/`** for the old backstory's terms: the mark on the hand,
   the Astral Crown, the Sundering, the Hollow King, Malrec, Blight and Blightlands, the Lumen Kin,
   and the lighthouse's history. Every hit was either changed or confirmed to fit the new lore.
4. **Cross-checked the docs:**
   - the session numbers in docs/08 against its quest table, shop table and decision rows
   - every quest named in docs/05, 07 and 08 against `docs/lore/04-quests.md`
   - the tree web's cross-requirements for cycles, by hand
5. Ran the full check.

---

## 2. Findings and fixes

| # | Severity | Area | Finding | Fix | Test |
|---|---|---|---|---|---|
| 1 | Low | `dialogues.ts` | Four lines said the Gullwind lighthouse had been dark "for years", and one said the Order "let it go dark". The new history needs it to go dark the night of the storm that wrecked the player | Rewritten in the Saltmarrow islander, Brannick, two Gullwind folk and Aldous | Read through |
| 2 | Low | `docs/lore/04-quests.md` | Two quests had the same name (*Tap Twice*: main chapter 4 and The Deep T2) | The Deep T2 renamed to *The Copper Seam* | — |

**Checked and fine:**
- **No mechanics changed.** Every edit is text: dialogue strings, a quest journal line, an item's
  examine text, two unlock labels and a test title. Quest stages, item ids and flags are untouched,
  so saves and the quest tests are unaffected.
- **Function text.** Fen's `after` line became a function (`g.rngPick`), as other nodes already
  use. Type-checked.
- **The grey rot in *The Lantern's Call*** still fits: it leads into Mossgrove (chapters 3 and 5).
  Its item and object ids (`blight_sample`, `blighted_wheat`) are internal and not shown to the
  player, so they stay.
- **HTML safety.** No new outside text; all strings are literals.

---

## 3. Coverage: what was checked, and how deeply

**Full** (the full diff since the S8c audit):

| Files | Notes |
|---|---|
| `src/data/dialogues.ts` | Wren, Saltmarrow islanders, Maren, Brannick, Gullwind folk, Aldous, Fen |
| `src/data/quests.ts` | *The Lantern's Call* journal, stage 0 |
| `src/data/items.ts` | Grisk's crown examine text |
| `src/data/unlocks.ts` | Mining 75 and Alchemy 40 labels |
| `tests/quests-s7.test.ts` | A test title |

---

## 4. Accepted and deferred: don't re-raise unless something changes

| Item | Decision | Revisit when |
|---|---|---|
| Internal ids still say `blight` (`blight_sample`, `blighted_wheat`, `wheat_blight`) | Accept: players never see them; renaming would need a save migration for nothing | — |
| The Vigil's belief that the Song died isn't in dialogue yet | Deferred to S9, with the other changes listed in lore/04 §7 | S9 |
| The tree web and difficulty rules are checked by hand only | Deferred: the data tests come with the tree data in S9 | S9 |

---

## 5. Verification

- `npm run check`: type-check clean, lint clean, **171 / 171 tests**, build succeeds.
