# Phase 1 · S11 · Fixes and conveniences

2026-12-14 · [Phase 1 log](devlog.md)

### 21:30 · S11 fixes and conveniences built; S11 split into three sittings

- **Asked:**
  - Build the four fixes now (limited time left).
  - Split S11.
- **Changed:**
  - **Making with a full bag.** The room check runs on a copy of the bag with the ingredients
    taken out, so copper and tin make a bar with every slot full. It still refuses only when nothing
    at all can be placed.
  - **Cooking choice.**
    - *Cook* on a range asks *What would you like to cook?* when you carry more than one kind of
      raw food. The menu shows each food's icon, count, and level if it's too high.
    - `g.cook` cooks the chosen kind and remembers it (`lastCook`) for the next *Cook*.
    - The range's long-press lists *Cook <food>* per kind (option `Cook:<raw>`).
    - Using a raw food on the range also remembers it.
  - **Drop all junk.** *Drop all junk (N)* in a junk item's bag menu (`g.dropJunk`).
  - **Bank bundles:**
    - Each item that doesn't stack, can be sold and isn't a letter gets a twin, `bundle:<id>`. It
      stacks, sells as the item into the same stock, and is untied when banked. It can't be eaten,
      worn or used.
    - Its icon is the item's, doubled and tied with twine.
    - The bank has a *Bundle* switch beside *Take* (`hollowmere.bank.bundle`).
  - **The S11 split** (docs/08, docs/10 §6):
    - **S11a:** Gullwind moved and the River Road
    - **S11b:** plants by habitat
    - **S11c:** critters and town life
    - The fixes are marked as built.
  - **CLAUDE.md:** notes on bundles and cooking, and the new test file.
- **Audit fix:** `sellQuote` priced a bundle against the wrong shop stock. It now matches `sell`.
- **Checks:** `npm run check` passes (229 tests). Screenshots: the bank switch with bundles, and
  the cook choice.
- **Files:**
  - src/data/items.ts, src/game/game.ts, src/render/icons.ts, src/ui/input.ts, src/ui/ui.ts
  - tests/conveniences.test.ts (new)
  - docs/08-mainland-phase1.md, docs/10-living-mainland.md, CLAUDE.md, devlog/README.md
- **Audit:** [audit-s11-fixes.md](audit-s11-fixes.md)
