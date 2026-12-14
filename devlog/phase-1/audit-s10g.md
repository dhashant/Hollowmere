# Audit · Phase 1, after S10g (one list per skill guide)

| | |
|---|---|
| **Date** | 2026-12-14 |
| **Scope** | Only what `npm run audit:scope` listed (section 3) |
| **Baseline** | The S10f audit; these changes are uncommitted in the working tree |
| **Result** | 1 content error found and fixed (low); 219 tests; `npm run check` passes |
| **Ledger** | The files are stamped in [audit-ledger.json](../audit-ledger.json) |
| **Next audit** | After S11: run `npm run audit:scope` and audit only what it lists |

[Back to the index](../README.md) · [Phase 1 devlog](devlog.md)

---

## 1. Method

1. Ran `npm run audit:scope` and read the full diff of each file it listed.
2. Checked how data rows are matched to the hand-written unlocks:
   - same level
   - a whole-name match first, then a name the unlock's text contains
   - "raw", "cooked", "N ×" and a final "s" ignored
3. Read every merged list in screenshots at 1280×900 (Crafting, Cooking).

---

## 2. Findings and fixes

| # | Severity | Finding | Fix |
|---|---|---|---|
| 1 | Low | Cooking's hand-written unlock said "Trout and simple pies" at level 20; the meat pie is level 5 in the data | The line is now "Trout"; the pie shows at 5 from the data |

---

## 3. Coverage: what was checked, and how deeply

| File | Read | Notes |
|---|---|---|
| src/game/guide.ts | Diff in full | `guideEntries` (merging), `GuideEntry` |
| src/ui/ui.ts | Diff in full | The one list; tags only on unlocks still to come |
| src/ui/style.css | Diff in full | Detail lines under unlocks |
| src/data/unlocks.ts | Diff in full | The cooking line |
| tests/guide.test.ts | Diff in full | Merged entries, no duplicates, unnamed rows get their own line |

---

## 4. Accepted and deferred: don't re-raise unless something changes

| Item | Decision | Revisit when |
|---|---|---|
| Rows join unlocks by name, not by id | Accept: no hand-kept links to drift. A row that doesn't match still shows, as its own line | If a match goes wrong |
| Unlocks that aren't places ("Stop burning shrimp and chicken") still get a *Mainland* tag when the data has nothing for them | Accept: the tag predates this change | A guide text pass |

---

## 5. Verification

- `npm run check`: type-check clean, lint clean, **219 / 219 tests**, build succeeds.
- Screenshots checked:
  - Crafting: tanning with both hides under one line, candles and bandages tagged with their quests
  - Cooking: shrimp, sardine and chicken under one line, the pie at level 5
