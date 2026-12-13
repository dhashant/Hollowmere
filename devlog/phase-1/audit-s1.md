# Audit · Phase 1, session S1 (economy core and Juno the Pedlar)

| | |
|---|---|
| **Date** | 2026-12-13 |
| **Scope** | Only what `npm run audit:scope` listed: 15 changed files and 3 new ones (section 3) |
| **Baseline** | The committed Phase 0.5 audit; S1 is uncommitted in the working tree |
| **Result** | 5 issues found in the S1 work and fixed before commit; 1 accepted; 53 → 80 tests; `npm run check` passes |
| **Ledger** | The 18 files are stamped in [audit-ledger.json](../audit-ledger.json) |
| **Next audit** | After S2: run `npm run audit:scope` and audit only what it lists |

[Back to the index](../README.md) · [Phase 1 devlog](devlog.md)

---

## 1. Method

1. Ran `npm run audit:scope`. The listed files are the S1 work only, and no files were deleted.
2. Read the new files line by line: `game/shop.ts`, `data/shops.ts` and `tests/shop.test.ts`.
3. Read the full diff of every changed file. The unchanged parts were audited in full in Phase 0.5
   and still match their ledger hashes.
4. Followed each new path through the game:
   - buying and selling, junk, item-on-shopkeeper and the 500-coin confirm
   - Trade from a menu and from dialogue
   - restock on the tick, and save → load
5. Looked for:
   - **Money exploits:** buy-low and sell-high loops between shops, crafting and teachers.
   - **Loops that never end:** `All` and `Infinity` amounts.
   - **Save input that isn't trusted:** shop stock and junk marks loaded from a file.
   - **HTML injection:** the new screens use `innerHTML`, but only with game data and numbers.
6. Wrote a test for each fix. Confirmed the shopkeeper test fails with its fix reverted.
7. Took phone (844×390) and desktop (1280×720) screenshots of the build: the shop screen, and Juno
   on the green.

---

## 2. Findings and fixes

Severity is as in the Phase 0.5 audit: **High** means exploitable or data-losing; **Medium** means
wrong behaviour players can hit; **Low** means robustness or tidiness. All five were found in new S1
code before it was committed.

| # | Severity | Area | Finding | Fix | Test |
|---|---|---|---|---|---|
| 1 | Medium | `game.ts` | `openShop` cleared the dialogue directly. Choosing "Let's trade." from dialogue that wasn't ending, or opening a shop with the `shop` command mid-dialogue, left the NPC's `talkingUntil` 9999 ticks ahead, so they never wandered again | Calls `endDialogue()`, which frees the NPC | `opening the shop from dialogue frees the shopkeeper` (fails with the fix reverted) |
| 2 | Medium | `game.ts` | `sellQuote(id, Infinity)` priced copies one at a time with no limit, so it would hang the tab. The UI clamped every call, but the method is public | Clamps to the bag count inside `sellQuote` | `quotes never exceed what the bag holds…` |
| 3 | Low | `save.ts` | Duplicate ids in a save's junk list counted twice in the Sell junk quote | De-duplicated on load | save round-trip test (`['bones','bones']`) |
| 4 | Low | `save.ts` | A save written before a shop gained a new stock line loaded that line as 0. It then showed as sold out at the scarcity price until restock caught up | Missing lines start at normal stock. Lines bought down to 0 stay at 0 | save round-trip test (knife) |
| 5 | Low | `ui.ts` | The long-press menu for one item showed both Sell-1 and Sell-All. The untradeable Crucible cape (value 0) offered a Sell option that only printed a warning | Sell-All only appears for more than one. The 0-value exception requires `tradeable` | — |

**Checked and fine:**
- **No money loop.**
  - Every item a shop sells costs at least 130% of value.
  - Shops pay 60% at most, and every recipe output is worth at least its inputs (a data test).
  - Example: feathers bought at 3 make headless arrows that Juno buys back for 1.
- **Every buy and sell loop ends.**
  - Buying with All stops when stock, coins or bag space run out.
  - Selling is clamped to the bag count.
- **Selling with a full bag:**
  - If the coins have nowhere to go, `sell` puts the items back, so nothing is lost.
  - Selling a whole slot frees room for the coins.
- **HTML:** the shop screen writes only shop and item names from `src/data` and numbers. Nothing
  typed by the player or loaded from a save reaches it.
- **Save loading:**
  - Shop stock keeps only known shops and items, as whole numbers clamped to 0–1,000,000.
  - Junk marks keep only real, sellable items.
  - Older saves get normal stock and no junk.

---

## 3. Coverage: what was checked, and how deeply

**Full** (new files read line by line; for changed files, the whole diff read on top of the Phase 0.5
full read):

| Files | Notes |
|---|---|
| `src/game/shop.ts` (new), `src/data/shops.ts` (new), `tests/shop.test.ts` (new) | Pricing, Juno's stock, 24 tests |
| `src/game/game.ts` | `owned`, `hasAnyTool`, examine prices, the shop block, Trade, `use-on-npc`, restock in `processTimers`, dialogue option actions |
| `src/game/save.ts`, `src/game/entities.ts`, `src/game/dialogue.ts`, `src/game/debug.ts` | New save fields and checks; new action types; `shop` command |
| `src/data/items.ts`, `src/data/npcs.ts`, `src/data/dialogues.ts` | Value pass and flags; Juno; teacher tool rule; Maren's refill counts the bank |
| `src/data/maps/builder.ts`, `src/data/maps/saltmarrow.ts`, `src/render/icons.ts` | `shop` landmark, Juno's spawn, blue badge |
| `src/ui/ui.ts`, `src/ui/input.ts`, `src/ui/style.css` | Shop modal, inventory selling and junk, confirm, Trade and use-on-shopkeeper options; bank styles shared with `#shop` |
| `tests/data.test.ts` | Shop integrity, processing adds value, metal tiers climb |

The 15 files that `audit:scope` lists as optional (unchanged, below full depth) were not deepened in
this audit.

---

## 4. Accepted and deferred: don't re-raise unless something changes

| Item | Decision | Revisit when |
|---|---|---|
| Teacher tools can still be sold, then asked for again. The rule stops keeping a free tool *and* selling it, but not selling it and returning | Accept. A round trip earns 1–8 coins and a walk, far slower than any skill. Some of the teacher options also only appear at certain quest stages | If tool values rise, or a teacher is added on the mainland |
| `buy` refuses when the bag is full, even if paying would empty the coin slot | Accept. It only happens when the coins exactly match the price and the bag is otherwise full | Never, unless reported |
| The shop logic lives in `Game` (about 140 lines); only the pricing is a separate module | Keep for now. Moving it out would mean passing `Game` state around, for little gain at one shop | S2, when the tabs become panel modules, or when a second shop type arrives |
| Spec gaps, noted in docs/08 section 7.2: a typed amount on long-press, the "wearing a tier of" confirm, prices in the bank's value view, a cart prop beside Juno | Deferred | Before S5 (the first specialist shops) |
| The Sell tab, junk ✗ marks and the confirm prompt were not screenshotted (no URL parameter switches to the Sell tab) | Their logic is covered by tests. The markup reuses the bank styles, which were checked | Next time a screenshot helper is added |

---

## 5. Verification

- `npm run check`: type-check clean, lint clean (46 files), **80 / 80 tests**, build succeeds.
- Regression test 1 was confirmed to fail with its fix reverted. Test 2 wasn't run against its
  revert, because without the fix the test hangs instead of failing.
- Screenshots of the production build:
  - phone (844×390): Juno's Pedlar Cart, Buy tab, with stock and prices; the inventory beside it
  - phone, zoom 3: Juno on the village green next to the player
  - desktop (1280×720): the shop modal and inventory panel
