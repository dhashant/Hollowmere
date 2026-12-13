# Audit · Phase 1, session S5 (the ferry and Gullwind Port)

| | |
|---|---|
| **Date** | 2026-12-13 |
| **Scope** | Only what `npm run audit:scope` listed: 18 changed files and 2 new ones (section 3). This includes the interiors and burn-rate changes committed in `4c38275`, which were left for this audit |
| **Baseline** | Commit `4c38275`; S5 is uncommitted in the working tree |
| **Result** | 4 bugs fixed (1 medium, 3 low; the medium one is older than S5), 1 flaky test made robust; 111 → 125 tests; `npm run check` passes |
| **Ledger** | The 20 files are stamped in [audit-ledger.json](../audit-ledger.json) |
| **Next audit** | After S6: run `npm run audit:scope` and audit only what it lists |

[Back to the index](../README.md) · [Phase 1 devlog](devlog.md)

---

## 1. Method

1. Ran `npm run audit:scope`: 18 changed and 2 new files, nothing deleted.
2. Read `maps/mainland.ts` and `tests/gullwind.test.ts` line by line, and the full diff since the
   S4 audit (`37f2601`) of every changed file.
3. **Walked the new rules through:**
   - gathering with several methods and bait
   - the ferry fare and its free crossings
   - specialist buying by trade
   - the *Tall Tales* stages, including losing the rod, the pot, or Brannick's pot partway
   - quest markers on a map other than their own
4. **Checked the map with tests:**
   - every spawn is walkable
   - every Gullwind NPC can be reached from the ferry pier
   - Brindlewick can't be reached over the broken bridge
   - every fishing spot has a tile beside it to stand on
5. **Checked outside input:**
   - Nothing new is typed by the player or read from a URL.
   - The new save state is one boolean flag (`ferried`), which goes through the existing flag
     copy.
   - Dialogue text with computed values only uses numbers and fixed strings.
6. **Took screenshots** at 844×390, 2×, and 1280×720:
   - the quay and piers, the town road, the tavern inside, the bridge, the breakwater, the brook
     mouth and the lighthouse
   - the gulls and the tracker
   - Marisol's and the tavern's shop screens, and Tamsin's dialogue
   - the world map

---

## 2. Findings and fixes

| # | Severity | Area | Finding | Fix | Test |
|---|---|---|---|---|---|
| 1 | Medium | `renderer.ts` (quest markers) | **Older than S5.** Markers held only a tile, with no map. In the cellar, unfinished Saltmarrow quests drew markers at Saltmarrow coordinates, on whatever was there. On the mainland every Saltmarrow marker would have pointed at the wrong place | Markers name their map (`map`, Saltmarrow when left out) and show only there | Screenshot (mainland and cellar); markers are drawn by the renderer, which the tests don't load |
| 2 | Low | `game.ts` (range) | The range cooked the first raw food in recipe order that was in the bag. With trout (Cooking 20) and herring in the bag at level 12, it could pick the trout and stop with "You need Cooking level 20" | It cooks the first raw food you have the level for | Code reading; covered by the cooking tests |
| 3 | Low | `ui.ts` (shop screen) | The Sell tab counted every item in the bag, even ones the shop won't take. The tavern, which buys nothing, showed a Sell tab full of greyed-out items and a Sell junk button | The count is what this shop takes; a shop with `buys: []` has no Sell tab and no Sell junk button | Screenshot |
| 4 | Low | `ground.test.ts` | **Older than S5.** The step-time check failed once inside `npm run check` (one step over 60 ms under load), then passed 4 runs in a row. A single garbage-collection pause or JIT warm-up could fail it | It judges the second-slowest step | 4 clean runs |
| 5 | Low | `dialogues.ts` (ferry) | Respawn stays on Saltmarrow until S6. Dying in Gullwind would leave the gravestone across the water, and the fare could be the coins inside it | The crossing is free when your gravestone is on the far side | `crosses free to go back for a gravestone…` |

**Checked and fine:**
- **Bait.**
  - It's used up only on a catch, never on a miss.
  - A gathering run stops with a message when the bait is gone.
  - The activity keeps the method it started with, so a spot with two methods can't switch partway.
- **Interiors (`4c38275`).**
  - Rugs are walkable and drawn under ground items.
  - Furniture blocks and has no actions.
  - No spawn, link or station tile is covered; the reachability tests still pass.
- **Burn rate.** `burnChance` is 1/3 at a food's level, falling to 0 at `stopBurn`, and every
  recipe's `stopBurn` is above its level.
- **Free tools.** Brannick only replaces a rod or lobster pot that you own nowhere, so they can't be
  farmed for coins. The quest bait is topped up once, when the bet is taken.
- **Prices.** Marisol pays more than Juno for every fish worth 5 coins or more. A raw shrimp (worth 3)
  rounds down to 1 coin at both.
- **Older saves.** New shops create their stock on first visit. `ferried` defaults to unset, so an
  older save gets the free first crossing.

---

## 3. Coverage: what was checked, and how deeply

**Full** (new files line by line; changed files through the full diff since the S4 audit):

| Files | Notes |
|---|---|
| `src/data/maps/mainland.ts`, `tests/gullwind.test.ts` (new) | Read line by line |
| `src/data/dialogues.ts`, `src/data/quests.ts` | Ferry, Gullwind dialogue, *Tall Tales* stages and markers |
| `src/data/items.ts`, `src/data/objects.ts`, `src/data/npcs.ts`, `src/data/shops.ts`, `src/data/unlocks.ts`, `src/data/maps/index.ts`, `src/data/maps/saltmarrow.ts` | New content; methods, bait and trades; furniture placement |
| `src/game/game.ts`, `src/game/entities.ts`, `src/game/dialogue.ts`, `src/game/shop.ts` | Gathering methods, bait, range choice, pot pull, computed option text, `burnChance`, trade buying |
| `src/render/renderer.ts`, `src/render/sprites.ts`, `src/render/icons.ts` | Flat objects, creature sprites, map-aware markers, new sprites and icons |
| `src/ui/ui.ts` | Shop tabs and Sell junk |
| `tests/game.test.ts`, `tests/data.test.ts`, `tests/ground.test.ts` | The burn test, fishing methods in the data test, the step-time check |

---

## 4. Accepted and deferred: don't re-raise unless something changes

| Item | Decision | Revisit when |
|---|---|---|
| Respawn is still on Saltmarrow, so a death in Gullwind means a ferry trip back | Accept: the crossing to the gravestone is free | S6 (respawn moves to Brindlewick) |
| Beyond Gull Water the mainland is rough terrain with about 420 trees nobody can reach yet. The renderer loops over every object each frame | Accept: about 500 objects is cheap. If it isn't once the regions fill up, add a spatial index | S9 (Mossgrove) |
| The breakwater rocks' first action is Cage (lobster, Fishing 40), so a plain tap below 40 shows a level message; Bait is on the long-press menu | Accept: herring are on the harbour spots, where Net comes first | If playtesters miss it |
| Seagulls don't steal food, and Poppy's gull-feeding easter egg isn't built | Deferred, as planned | M9 |
| Tobiah and Nell only talk for now | Deferred: their quests arrive in S17 and S18 | S17, S18 |
| Cooked herring and cooked trout icons differ only by trout's golden stripe | Accept: the names differ, and they're close in value | Icon pass |
| No test that markers stay on their own map (they're computed in the renderer, which needs a DOM) | Accept: one line, checked on screen | If a DOM test setup is added |

---

## 5. Verification

- `npm run check`: type-check clean, lint clean (58 files), **125 / 125 tests**, build succeeds.
- Screenshots at 844×390, 2×:
  - the quay with Tamsin, Brannick and the fishing pier
  - Marisol's stall, Corra's chandlery and the road
  - the tavern inside, with Dunn, the range and furniture
  - the broken bridge with the barricade and signpost
  - the breakwater with Brannick's pot, the dock yard rats, the brook mouth and the footbridge
  - the dark lighthouse, the gulls, and the *Tall Tales* tracker
  - Marisol's shop and the tavern's shop (no Sell tab), and Tamsin's ferry dialogue on Saltmarrow
- World map at 1280×720: the Gullwind headland, Gull Water, and the rough mainland beyond.
