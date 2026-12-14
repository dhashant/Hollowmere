# Audit · Phase 1, after S10k (boss types, self-contained raids, an honest Grisk hint)

| | |
|---|---|
| **Date** | 2026-12-14 |
| **Scope** | Only what `npm run audit:scope` listed (section 3) |
| **Baseline** | The S10j audit; these changes are uncommitted in the working tree |
| **Result** | No issues found; 219 tests; `npm run check` passes |
| **Ledger** | The files are stamped in [audit-ledger.json](../audit-ledger.json) |
| **Next audit** | After S11: run `npm run audit:scope` and audit only what it lists |

[Back to the index](../README.md) · [Phase 1 devlog](devlog.md)

---

## 1. Method

1. Ran `npm run audit:scope` and read the diff of the file it listed.
2. Ran the fight simulator on the playtester's save to set the hint:
   - **The playtester's setup:** Attack 3, Strength 2, Defence 2, Vitality 10, bronze helm,
     sword and shield, 16 shrimp. It won 0 of 100 runs, with or without plate.
   - **Attack, Strength and Defence 8, Vitality 12:** 82 of 100 in their gear, 93 with plate.
   - **10, 10, 10 and Vitality 13 (Combat 13):** 95 of 100 in their gear, 100 with plate.
   - The temporary test file was deleted afterwards.
3. Took a screenshot of the quest journal on a phone (844×390).

---

## 2. Findings and fixes

None in the code. The old hint ("Combat level 10 recommended") was the problem the playtest found.
Combat level 10 can be reached almost entirely through Vitality and Devotion, with too little
Attack, Strength and Defence for the quest's last fight. It now gives each stat.

---

## 3. Coverage: what was checked, and how deeply

| File | Read | Notes |
|---|---|---|
| src/data/quests.ts | Diff in full | *Rats in the Cellar* `requirements`: per-stat levels and food. The quest's boss isn't named (the rewards already name the sewer shortcut) |

---

## 4. Accepted and deferred: don't re-raise unless something changes

| Item | Decision | Revisit when |
|---|---|---|
| Creature levels aren't coloured against yours, and boss doors don't warn | Planned for S12 (docs/04 §3, docs/08) | S12 |
| Requirement hints are written by hand from the simulator | Accept for now. S12 could print them from the simulator | S12 |

---

## 5. Verification

- `npm run check`: type-check clean, lint clean, **219 / 219 tests**, build succeeds.
