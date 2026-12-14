# Audit · Phase 1, after S10h (Combat tab folded into Equipment)

| | |
|---|---|
| **Date** | 2026-12-14 |
| **Scope** | Only what `npm run audit:scope` listed (section 3) |
| **Baseline** | The S10g audit; these changes are uncommitted in the working tree |
| **Result** | No issues found; 219 tests; `npm run check` passes |
| **Ledger** | The files are stamped in [audit-ledger.json](../audit-ledger.json) |
| **Next audit** | After S11: run `npm run audit:scope` and audit only what it lists |

[Back to the index](../README.md) · [Phase 1 devlog](devlog.md)

---

## 1. Method

1. Ran `npm run audit:scope` and read the full diff of each file it listed.
2. Searched for every use of the `'combat'` tab id. The remaining hits are map landmarks and the
   trees' `combat` need, not the tab. `?tab=combat` is now ignored, as for any unknown tab.
3. Took screenshots of the merged tab at 1280×720 and 844×390.

---

## 2. Findings and fixes

None.

---

## 3. Coverage: what was checked, and how deeply

| File | Read | Notes |
|---|---|---|
| src/ui/ui.ts | Diff in full | `TABS`, the tab bar, F-keys, `renderCombatStyle` under the gear grid |
| src/data/dialogues.ts, src/data/quests.ts | Diff in full | Text only |

---

## 4. Accepted and deferred: don't re-raise unless something changes

| Item | Decision | Revisit when |
|---|---|---|
| On a phone the bonuses section scrolls just below the fold in the Combat tab | Accept: the gear and styles, used most, are on top | If the tab gains more |
| Attack types and weaknesses | Planned for S11 (docs/03 §1.2, docs/08) | S11 |

---

## 5. Verification

- `npm run check`: type-check clean, lint clean, **219 / 219 tests**, build succeeds.
- Screenshots checked: the Combat tab with a sword and shield worn, on desktop and phone.
