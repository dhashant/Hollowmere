# Audit · Phase 1, after S10i (storybook UI pass, panels sized to their content)

| | |
|---|---|
| **Date** | 2026-12-14 |
| **Scope** | Only what `npm run audit:scope` listed (section 3) |
| **Baseline** | The S10h audit; these changes are uncommitted in the working tree |
| **Result** | 2 issues found and fixed before release; 219 tests; `npm run check` passes |
| **Ledger** | The files are stamped in [audit-ledger.json](../audit-ledger.json) |
| **Next audit** | After S11: run `npm run audit:scope` and audit only what it lists |

[Back to the index](../README.md) · [Phase 1 devlog](devlog.md)

---

## 1. Method

1. Ran `npm run audit:scope` and read the full diff of each file it listed, and `src/ui/theme.ts`
   in full.
2. Worked through the panel size sums: frame, padding, header, slots and gaps, on desktop and phone.
   Then checked them with screenshots.
3. Took screenshots:
   - **Desktop (1280×720):** every tab, a quest journal, the bank, the world map, dialogue.
   - **Short desktop window (1100×620).**
   - **Phone (844×390):** the bag, the Combat tab, dialogue.
4. Checked the cascade:
   - `button.on` against `button:hover`: `.on` comes later at the same specificity, so it wins.
   - The `#tabbar` rules against `.box`.
   - `var(--grain)` as `none` before the theme runs. `background: none, linear-gradient(…)` is valid.

---

## 2. Findings and fixes

| # | Severity | File | Finding | Fix |
|---|---|---|---|---|
| 1 | Low | style.css | On short desktop windows (below about 680 px tall), the 36 px slot floor made the panel taller than the room under the 240 px minimap, so they overlapped | The desktop minimap shrinks on short windows (`--mm: clamp(150px, 100vh - 480px, 240px)`), and the slot size is worked out from `--mm` |
| 2 | Low | style.css | `--slot` was declared twice in `:root` (lint error) | Removed the old 40 px value |

Also tidied: a comma operator in `guide.ts` (a lint warning) became plain statements.

---

## 3. Coverage: what was checked, and how deeply

| File | Read | Notes |
|---|---|---|
| src/ui/style.css | Diff in full | Theme variables, `.box` frame and seam, buttons, orbs, tab shelf, slots, cards, sizing on desktop and phone |
| src/ui/theme.ts | Full (new) | Tileable value noise (wrapped lattice, separate x and y cells), paper and wood tiles, CSS variables |
| src/ui/ui.ts | Diff in full | Orb icons and width fill; the 4 × 3 gear layout; Retaliate switch on the style heading; round Track buttons on quest cards |
| src/main.ts | Diff in full | `applyTheme()` before the UI is built |
| src/game/guide.ts | Diff in full | The filter rewrite only; same behaviour (guide tests pass) |

---

## 4. Accepted and deferred: don't re-raise unless something changes

| Item | Decision | Revisit when |
|---|---|---|
| The dialogue box keeps room for its options while text types, so it looks tall on a one-line greeting | Accept: it stops the box jumping when the options appear | If the dialogue layout is redone |
| Titles use a system serif (Palatino or Georgia), not a bundled font | Accept: no font assets, and the game is offline | If a font made in code is ever wanted |
| The panel is narrower than before at 720 px (220 instead of 250), so quest cards wrap more | Accept: the Track pill on cards became a round + / ✓ to give the text room | If the quest list gets more per card |

---

## 5. Verification

- `npm run check`: type-check clean, lint clean, **219 / 219 tests**, build succeeds.
- Screenshots checked:
  - **Desktop:** the bag and skills fill the panel with no empty space; the Combat tab shows
    everything without scrolling; the frames, seams, orbs and tab shelf; journal, bank and map title.
  - **Phone:** the panel is as wide as four slots, and the bag fills it from top to bottom.
