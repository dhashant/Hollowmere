# Audit · Phase 1, S11 fixes and conveniences (built ahead of S11a)

| | |
|---|---|
| **Date** | 2026-12-14 |
| **Scope** | Only what `npm run audit:scope` listed (section 3) |
| **Baseline** | The S10k audit; these changes are uncommitted in the working tree |
| **Result** | 1 issue found and fixed before release; 229 tests; `npm run check` passes |
| **Ledger** | The files are stamped in [audit-ledger.json](../audit-ledger.json) |
| **Next audit** | After S11a: run `npm run audit:scope` and audit only what it lists |

[Back to the index](../README.md) · [Phase 1 devlog](devlog.md)

---

## 1. Method

1. Ran `npm run audit:scope` and read the full diff of each file it listed, and the new test file
   in full.
2. Followed a bundle through every path that takes an item id:
   - bag counting, recipes and eating
   - deposit and withdraw
   - selling, the sell quote and junk
   - the bank tab (`itemCategory`)
   - the save filter (`validStack`, `junk`)
   - dropping and the gravestone
3. Took screenshots at 1280×720:
   - the bank's *Bundle* switch, with bundles in the bag
   - the range's *What would you like to cook?* choice

---

## 2. Findings and fixes

| # | Severity | File | Finding | Fix |
|---|---|---|---|---|
| 1 | Medium | game.ts | `sellQuote` priced a bundle against the shop's stock of `bundle:<id>` (always none), while `sell` uses the stock of the real item. Once the shop held some, the quote shown in the menu was higher than what the sale paid | `sellQuote` uses `bundleOf ?? id` like `sell`. A test sells loose shrimp first, then checks that the bundle's quote equals its sale |

Checked and fine:
- **Making with a full bag.** The room check runs on a copy of the bag with the ingredients taken
  out. It keeps the old leniency: it refuses only when nothing at all can be placed.
- **`dropJunk`.** It drops slot by slot while walking the bag. `drop` empties the slot it's at, so
  every slot is still visited once.
- **Bundles.** There are none for coins, arrows, glyphs, letters (`lore`) or untradeable items.
  They never carry `food`, `equip`, `use` or `tool`, so the bag menu offers none of those.

---

## 3. Coverage: what was checked, and how deeply

| File | Read | Notes |
|---|---|---|
| src/data/items.ts | Diff in full | `bundleOf`, `bundleId`, bundle twins registered after `ITEMS`, `itemCategory` follows the item |
| src/game/game.ts | Diff in full | The make room check, `cook` / `lastCook` / `choice.cook` / `Cook:<raw>`, `dropJunk`, `withdraw(…, bundle)`, deposit unties, the `sell` / `sellQuote` stock key |
| src/render/icons.ts | Diff in full | `bundleIcon`: the item's icon twice with twine and a bow, hex colours, same `k` |
| src/ui/input.ts | Diff in full | The range's long-press lists *Cook <food>* per kind carried |
| src/ui/ui.ts | Diff in full | The cook choice menu, the *Bundle* switch (its own preference key), *(bundle)* on the withdraw options, *Drop all junk (N)* |
| tests/conveniences.test.ts | Full (new) | Nine tests across the four features |

---

## 4. Accepted and deferred: don't re-raise unless something changes

| Item | Decision | Revisit when |
|---|---|---|
| `lastCook` isn't saved, and resets on reload | Accept: it's a convenience, and the choice is one tap | If players ask |
| A bundle's long-press shows no "Used in" | Accept: bundles can't be used; the item itself shows it | — |

---

## 5. Verification

- `npm run check`: type-check clean, lint clean, **229 / 229 tests**, build succeeds.
- Screenshots: the bank with the *Bundle* switch and two bundles in the bag, and the cook choice
  with shrimp ×3 and sardines ×2.
