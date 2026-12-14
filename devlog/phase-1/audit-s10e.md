# Audit · Phase 1, after S10e (minimap rim pointers)

| | |
|---|---|
| **Date** | 2026-12-14 |
| **Scope** | Only what `npm run audit:scope` listed: 1 changed file (section 3) |
| **Baseline** | The S10d audit; these changes are uncommitted in the working tree |
| **Result** | 1 issue found and fixed (low); 214 tests; `npm run check` passes |
| **Ledger** | The file is stamped in [audit-ledger.json](../audit-ledger.json) |
| **Next audit** | After S11: run `npm run audit:scope` and audit only what it lists |

[Back to the index](../README.md) · [Phase 1 devlog](devlog.md)

---

## 1. Method

1. Ran `npm run audit:scope`: 1 changed file.
2. Read the full diff.
3. Took screenshots with *Wick and Wax* at stage 20 and *Rats in the Cellar* at stage 10,
   standing in the Brindlewick market:
   - 1280×720 at 2× scale, the desktop minimap
   - 844×390, the phone minimap

---

## 2. Findings and fixes

| # | Severity | Finding | Fix |
|---|---|---|---|
| 1 | Low | The three signal posts lie in almost the same direction from the market, so their rim pointers stacked into one smudge | Markers are sorted by distance, and a pointer closer than one badge's width to one already drawn is skipped |

---

## 3. Coverage: what was checked, and how deeply

| File | Read | Notes |
|---|---|---|
| src/render/renderer.ts | Diff in full | The rim radius is half the canvas, so the CSS border is outside the drawing area. Sizes scale with the canvas, as for the badges |

---

## 4. Accepted and deferred: don't re-raise unless something changes

| Item | Decision | Revisit when |
|---|---|---|
| An objective on another map (the sewers, Saltmarrow) gets no pointer | Accept: markers are per map. A pointer to the way there (a link or the ferry) needs a route between maps | When travel between maps grows (S13's post-horses) |

---

## 5. Verification

- `npm run check`: type-check clean, lint clean, **214 / 214 tests**, build succeeds.
- Screenshots checked: pointers on the rim aim west to the harbour posts and north-west to the
  Gilded Goose, on both desktop and phone.
