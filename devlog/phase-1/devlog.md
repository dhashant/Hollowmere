# Phase 1 · Economy, new tabs and the mainland — developer log

In progress (S1 built 2026-12-13, uncommitted). Times are local (AEDT, UTC+11). The plan and the session list are in
[docs/08-mainland-phase1.md](../../docs/08-mainland-phase1.md#10-development-sessions).
[Back to the index](../README.md).

Each session gets one entry here when it's built, and an audit report beside this file named
`audit-s<N>.md` (for example `audit-s1.md`). The audit covers only what `npm run audit:scope` lists.

| Session | Milestone | Theme | Built | Audit |
|---|---|---|---|---|
| S1 | M0 | Economy core and Juno the Pedlar | 2026-12-13 | [audit-s1.md](audit-s1.md) |
| S2 | M0 | Magic and Devotion tabs | — | — |
| S3 | M1 | Several maps and moving between them | — | — |
| S4 | M1 | Chunked ground rendering | — | — |
| S5 | M1 | Ferry and Gullwind Port | — | — |
| S6 | M2 | Brindlewick map and services | — | — |
| S7 | M2 | Brindlewick quests and quest helpers | — | — |
| S8 | M3 | Sewers and the boss framework | — | — |
| S9 | M4 | Smarter monsters and the Mossgrove map | — | — |
| S10 | M4 | Mossgrove quests and tool tiers | — | — |
| S11 | M5 | Copperhill and the smithing climb | — | — |
| S12 | M5 | Old Quarry Depths and the first branch | — | — |
| S13 | M6 | Goblin Warren and Skarg | — | — |
| S14 | M7 | Gnarlroot Hollow and Shard I | — | — |
| S15 | M8 | Fenwick Bog mechanics | — | — |
| S16 | M8 | The Mire and the Bogmother | — | — |
| S17 | M9 | Remaining quests and branch shops | — | — |
| S18 | M9 | Balance, ambience and a full playthrough | — | — |

---

## Before S1
- Commit the Phase 0.5 audit and the devlog split.
- Open questions from docs/08 section 11: one seamless mainland map or one map per region; whether
  Saltmarrow's pace feels right.
- Optional follow-ups offered earlier:
  - Longer legs or a fourth walk frame.
  - Two-handed staffs.
  - Auto-collect arrows or a quiver.
  - Upgrade tiles and buildings to k = 2.

## S1 · 2026-12-13

### 17:25 · Economy core and Juno the Pedlar
**Request:** "commence S1": the economy core and a pedlar on Saltmarrow, so there's somewhere to
sell items you no longer need (docs/08 section 7 and section 10, S1).

**Done:**
- **Pricing** (`game/shop.ts`, pure): shops pay their buy rate (40% general, 60% specialist) less 4%
  per copy held over normal stock, with a floor of 10%. Uniques pay 10%, and untradeable items pay
  nothing. Shops charge their sell rate plus 3% per copy below normal stock. Restock moves every line
  1 toward normal every 50 ticks.
- **Shops as data** (`data/shops.ts`): Juno's Pedlar Cart (general, sells at 130%, stocks bronze
  tools, a hammer, a knife, needles, feathers and shrimp).
- **Game:**
  - Shop stock per shop, created on first visit.
  - `buy` stops when coins, stock or bag space run out.
  - `sell` undoes itself if there's no slot for the coins.
  - Junk marks, `sellJunk` and `junkQuote`, plus `owned()` (bag + bank + worn).
  - A Trade NPC option, a `use-on-npc` action (sells the whole bag count; 500+ coins opens the shop
    to confirm instead), and price lines on examine.
  - Dialogue options can now run an action.
- **Value pass** (`data/items.ts`): `tradeable` and `unique` flags. Ore is now 4, a bar 12 and arrows
  5, so processing always adds value. Iron, steel and cobalt armour are 3×, 8× and 20× bronze. Coins
  and the Crucible cape are untradeable.
- **Teacher tools:** Wren, Brann, Ash and Orla only replace tools you don't own anywhere. Maren's
  glyph refill counts glyphs in the bank too.
- **Juno:** an NPC on the village green at (29, 20) with dialogue (a first meeting, then
  "Let's trade" and "How does selling work?"), a Trade option and a blue shop badge on the map.
- **Save:** optional `shops` and `player.junk`. Unknown shops, items and bad numbers are dropped.
  Older saves get normal stock and no junk.
- **UI:**
  - A shop modal built on the bank's styles, with Buy/Sell tabs, stock and price on each slot, items
    the shop won't buy greyed out, 1/5/10/All and Sell junk.
  - While it's open, tapping an inventory item sells it. Long-press gives Sell-1/5/10/All with
    quotes, Mark/Unmark junk and Examine.
  - Junk shows as a ✗ on the slot, and sales of 500+ coins ask to confirm.
- **Dev:** console `shop id`.
- **Not done yet** (noted in docs/08 section 7.2): a typed amount on long-press, the "wearing a tier
  of" confirm, prices in the bank's value view, and a cart prop beside Juno.
- Tests: 80 (new `tests/shop.test.ts` with 24, plus 3 data tests: shop integrity, processing adds
  value, metal tiers climb).
- Files: src/game/shop.ts (new), src/data/shops.ts (new), src/game/game.ts, src/game/entities.ts,
  src/game/dialogue.ts, src/game/save.ts, src/game/debug.ts, src/data/items.ts, src/data/npcs.ts,
  src/data/dialogues.ts, src/data/maps/builder.ts, src/data/maps/saltmarrow.ts,
  src/render/icons.ts, src/ui/ui.ts, src/ui/input.ts, src/ui/style.css, tests/shop.test.ts (new),
  tests/data.test.ts, docs/08-mainland-phase1.md, CLAUDE.md

### 17:45 · S1 audit
**Request:** audit after the session build, covering only what `npm run audit:scope` lists.

**Done:**
- Audited the 18 files listed (15 changed, 3 new). The report is [audit-s1.md](audit-s1.md).
- Fixed 5 issues in the new code:
  - Opening a shop mid-dialogue froze the NPC.
  - `sellQuote(Infinity)` could hang.
  - Duplicate junk ids in a save were counted twice.
  - Stock lines added to a shop after a save was written loaded as sold out.
  - The menu showed both Sell-1 and Sell-All for a single item, and offered Sell for the
    untradeable cape.
- Accepted: re-asking teachers for tools after selling them earns a few coins (logged in section 4).
- Tests: 80. Ledger stamped.
- Files: src/game/game.ts, src/game/save.ts, src/ui/ui.ts, tests/shop.test.ts,
  devlog/phase-1/audit-s1.md (new), devlog/audit-ledger.json
