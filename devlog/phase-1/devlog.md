# Phase 1 · Economy, new tabs and the mainland — developer log

In progress (S1 `e17a33f` … S7 `76afcd1`, S8 `8973e86`). Times are local (AEDT, UTC+11). The plan and the session list are in
[docs/08-mainland-phase1.md](../../docs/08-mainland-phase1.md#10-development-sessions).
[Back to the index](../README.md).

Each session gets one entry here when it's built, and an audit report beside this file named
`audit-s<N>.md` (for example `audit-s1.md`). The audit covers only what `npm run audit:scope` lists.

| Session | Milestone | Theme | Built | Audit |
|---|---|---|---|---|
| S1 | M0 | Economy core and Juno the Pedlar | 2026-12-13 | [audit-s1.md](audit-s1.md) |
| S2 | M0 | Magic and Devotion tabs | 2026-12-13 | [audit-s2.md](audit-s2.md) |
| S3 | M1 | Several maps and moving between them | 2026-12-13 | [audit-s3.md](audit-s3.md) |
| S4 | M1 | Chunked ground rendering | 2026-12-13 | [audit-s4.md](audit-s4.md) |
| S5 | M1 | Ferry and Gullwind Port | 2026-12-13 | [audit-s5.md](audit-s5.md) |
| S6 | M2 | Brindlewick map and services | 2026-12-13 | [audit-s6.md](audit-s6.md) |
| S7 | M2 | Brindlewick quests and quest helpers | 2026-12-13 | [audit-s7.md](audit-s7.md) |
| S8 | M3 | Sewers and the boss framework | 2026-12-13 | [audit-s8.md](audit-s8.md) |
| S9 | M4 | Smarter monsters and the Mossgrove map | — | — |
| S10 | M4 | Mossgrove quests and tool tiers | — | — |
| S11 | M5 | Copperhill and the smithing climb | — | — |
| S12 | M5 | Old Quarry Depths and the first branch | — | — |
| S13 | M6 | Goblin Warren and Skarg | — | — |
| S14 | M7 | Gnarlroot Hollow and Shard I | — | — |
| S15 | M8 | Fenwick Bog mechanics | — | — |
| S16 | M8 | The Mire and the Bogmother | — | — |
| S17 | M9 | Remaining quests and branch shops | — | — |
| S18 | M9 | Lighthouse Undercroft and Smugglers' Tunnel (style dungeons) | — | — |
| S19 | M9 | Wisp Hollows and Kobold Warrens (style dungeons) | — | — |
| S20 | M9 | Balance, ambience and a full playthrough | — | — |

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

## S2 · 2026-12-13

### 18:10 · Magic and Devotion tabs
**Request:** "commence S2": spells and blessings get their own tabs, Settings moves off the tab bar
(docs/08 sections 8 and 10).

**Done:**
- **Tabs:** Combat, Skills, Quests, Inventory, Equipment, **Magic** and **Devotion**, on F1–F7.
  - Settings opens from a cog on the minimap: bottom right on desktop, top left on phones.
  - Phone tab size now divides by 8, so the column has room for a Journal tab later.
  - `TABS` is exported, and `?tab=` ignores unknown names.
- **Combat** shows styles and auto-retaliate only. While a spell is chosen, it names the spell and
  points to the Magic tab.
- **Magic:** spell tiles show the icon, name, glyph cost and casts left (red at 0). Locked spells are
  faded with their level. Tap to autocast; long-press for Cast/Stop and Examine. A Teleports
  section says none are learned yet.
- **Devotion:**
  - A points bar shows how often a point drains.
  - Blessing tiles show the icon, name and effect. Locked blessings are faded with their level.
  - Long-press a blessing to add it to favourites (★). A Favourites toggle switches them together.
  - Tapping the Devotion orb opens the tab; long-pressing (or right-clicking) it switches the
    favourites.
- **Game:** `castsLeft`, `blessingDrain`, `toggleFavourite` and `quickBless` (it skips locked
  favourites).
- **Save:** optional `player.favBlessings`. Duplicates and unknown ids are dropped, and older saves
  start with none.
- **Art:** new icons for Gale Bolt (a gust spiral), Tide Bolt (a curling wave) and Clear Eye. The
  other blessings reuse the skill icons they boost.
- **Text:** the quest hints, journal, Maren's lines and skill guides now say Magic tab or Devotion
  tab instead of Combat tab. README controls updated.
- **Checked on screen:**
  - iPhone SE (667×375), standard (844×390) and Pro Max (932×430), with and without the joystick:
    nothing overlaps.
  - Desktop shows 7 tabs on the bottom bar.
- Tests: 84 (+4: casts left, drain, favourites, favourites in the save).
- Files: src/ui/ui.ts, src/ui/style.css, src/main.ts, src/game/game.ts, src/game/entities.ts,
  src/game/save.ts, src/render/icons.ts, src/data/dialogues.ts, src/data/quests.ts,
  src/data/magic.ts, src/game/skills.ts, tests/game.test.ts, docs/08-mainland-phase1.md, README.md

### 18:20 · Chat moved out of the way in joystick mode
**Request:** "when using joystick, we need to move the text box it gets in the way of the main
screen, maybe shorter and between the joystick and action button" (sent during S2).

**Done:**
- With the joystick on, the chat is a strip along the bottom between the stick and the action
  button.
  - It shows the last 2 messages, with the top edge faded where a wrapped line is cut off.
  - It resizes when a panel opens.
  - Tap it to expand, as before.
- Because the chat no longer sits above the joystick, the quest tracker can grow taller in joystick
  mode.
- The chat redraws when joystick mode is switched.
- Checked on screen at all three phone sizes, with and without a panel open.
- Files: src/ui/style.css, src/ui/ui.ts

### 18:35 · S2 audit
**Request:** audit after the session build, covering only what `npm run audit:scope` lists.

**Done:**
- Audited the 12 changed files. The report is [audit-s2.md](audit-s2.md).
- Fixed: quick blessings now warn once (not once per favourite) when out of points, and say so when
  every favourite is still locked.
- Added a data test so every spell has a glyph cost, which keeps "casts left" a real number.
- Accepted: a panel redraw can cancel a long-press, which matches how Inventory behaves.
- Tests: 86. Ledger stamped.
- Files: src/game/game.ts, tests/game.test.ts, tests/data.test.ts, devlog/phase-1/audit-s2.md (new),
  devlog/audit-ledger.json

## S3 · 2026-12-13

### 19:20 · Several maps, leaner panels, gear comparison
**Request:** "commence S3, theres too much text in our tab menus, remove it all and replace with
hints on hover or long press if we neeed (i dont think we do) and I want a comparison when seeing a
new item against the one that equipped."

**Done:**
- **Several maps (S3 / system 1):**
  - `data/maps/index.ts` lists every map by id (`MAP_BUILDERS`).
  - `MapData` gains `links`, `backdrop` and `dark`. `MapBuilder.link()` adds a link.
  - `Game` keeps one `Area` per visited map (world, NPCs, ground items). `world`, `npcs`, `map` and
    `groundItems` are now getters for the current one.
  - Only the current map ticks. Others catch up from their timestamps; gravestones expire on every
    map.
  - `startTravel` waits one tick and ignores input meanwhile. `enterMap` moves at once.
  - `object` links fire when used; `step` links fire when walked onto.
- **Test map:** a trapdoor in the Saltmarrow kitchen leads to the *Kitchen cellar*.
  - It's a stone room with a ladder back up, crates, barrels and two giant rats.
  - It has a dark backdrop and a flickering lantern-light pool around the player instead of
    cloud shadows.
  - New sprites: trapdoor and ladder.
  - The minimap and world map use the map's backdrop and title.
- **Fade:** a black overlay fades out while a trip is pending and back in on arrival.
- **Death:** a gravestone stays on the map where you died, and you respawn on the home map.
- **Save:**
  - The save stores `map`, and `gravestone.map`.
  - Older saves, unknown maps and positions off the map load on Saltmarrow.
  - The gravestone timer from a save is clamped.
- **Dev:**
  - Console `goto map [x y]`.
  - `?inspect=<itemId>` opens an item's long-press menu, for screenshots.
- **Leaner panels:** the explanations now live in hover tooltips.
  - **Combat:** a weapon line (with an arrow count, or the spell name) and style buttons without
    sub-labels.
  - **Skills:** no tip line. Each tile's tooltip shows xp and xp to the next level.
  - **Quests:** stars only, no tip line. Status and difficulty are in the tooltip.
  - **Magic:** the spell grid only.
  - **Devotion:** the points bar and tiles (names only), plus "★ Favourites".
  - **Settings:** buttons only.
- **Gear comparison:** `game/gear.ts` compares an item with what's worn.
  - It works out what the item replaces (a bow also counts the shield) and the change in each stat,
    attack delay and range.
  - It lists any level the item needs.
  - The long-press menus in the bag, the shop's Buy tab and the bank show "vs Bronze sword" with
    green and red chips ("Atk +4", "Needs Attack 10").
  - Hover tooltips on those slots show the same in text.
- Tests: 101 (+10 in `tests/maps.test.ts`, +5 in `tests/gear.test.ts`).
- Files: src/game/game.ts, src/game/save.ts, src/game/debug.ts, src/game/gear.ts (new),
  src/data/maps/builder.ts, src/data/maps/saltmarrow.ts, src/data/maps/cellar.ts (new),
  src/data/maps/index.ts (new), src/data/objects.ts, src/render/renderer.ts, src/render/sprites.ts,
  src/ui/ui.ts, src/ui/style.css, src/main.ts, tests/maps.test.ts (new), tests/gear.test.ts (new),
  CLAUDE.md, docs/08-mainland-phase1.md

### 19:45 · S3 audit
**Request:** audit after the session build, covering only what `npm run audit:scope` lists.

**Done:**
- Audited the 16 files listed (11 changed, 5 new). The report is [audit-s3.md](audit-s3.md).
- Fixed a bug older than S3: walking away mid-conversation (or changing maps) left that NPC frozen
  for about 100 minutes. `cancelActions` now releases the NPC.
- On screen: the cellar's plank corner drew as a wall block, so the floor is all stone; the minimap
  and world map now use the map's backdrop; the Devotion bar has spacing.
- Added the trapdoor to the reachability test.
- Tests: 101. Ledger stamped.
- Files: src/game/game.ts, src/data/maps/cellar.ts, src/render/renderer.ts, src/ui/style.css,
  tests/maps.test.ts, tests/game.test.ts, devlog/phase-1/audit-s3.md (new), devlog/audit-ledger.json

## S4 · 2026-12-13

### 20:10 · Gear tier plan
**Request:** 9 smithable tiers, one every 10 levels up to 99, and 9 tiers that only drop from
bosses, minions and dungeons. Every boss and dungeon should be beatable with the tier below, and
combat should favour technique. Plan only; don't build yet.

**Done:**
- **Smithable tiers.** 9 tiers, worn at levels 1, 10, 20 … 80 (Rimesteel at 70 is new; Emberforged
  moves to 80).
  - Each tier takes a band of about 11 Smithing levels. The top band ends at 99, which matches the
    existing bronze recipes (platebody at 12).
  - The Mining ore levels now line up with the bands.
- **Drop-only tiers.** 9 tiers at levels 15, 25 … 95, each sitting between two smithable tiers.
- **Difficulty rule.** Everything can be beaten with the tier directly below what it drops.
- **New section on technique** (03 · 1.1):
  - small gaps between tiers
  - at least 70% of a boss's damage can be avoided
  - tick-precise play pays off
  - drop-tier effects reward technique
  - a headless fight simulator with a skilled bot and a careless bot, added to S8
- Files: docs/00-overview.md, docs/02-skills.md, docs/03-combat-and-gear.md,
  docs/04-mobs-dungeons-bosses-raids.md, docs/08-mainland-phase1.md

### 20:20 · A dungeon per style, a boss per milestone
**Request:** separate bosses and dungeons for each combat style: at least 5 × 3 bosses for the
milestone gear (60, 70, 80, 90, 99), and 9 × 3 dungeons, monsters and zones for the other tiers.

**Done:**
- New section **04 · 0**, the content matrix:
  - **27 style dungeons**, each with an overworld zone: one per drop tier per style. A dungeon drops
    only its own style's pieces.
  - **15 milestone bosses**: Raid I holds the 70s and Raid II the 99s (the Hollow King has one form
    per style).
  - Existing dungeons and bosses were placed in the grid; *italic* names are new.
- **Tier and gear changes:**
  - drop tiers renamed where they clashed: Frostbound (65), Thornscale (75), Starfallen (95)
  - Hollow-forged moves to the 99 milestone
- **Phase 1 now has 9 dungeons.** New: *Lighthouse Undercroft*, *Wisp Hollows*, *Kobold Warrens* and
  *Smugglers' Tunnel*.
  - That adds sessions S18 and S19.
  - The balance pass moves to S20, so Phase 1 now has 20 sessions.
- Files: docs/00, 03, 04, 08; devlog/phase-1/devlog.md (session table)

### 20:40 · Chunked ground rendering, and hiding finished quests
**Request:** build S4, and add a way to hide finished quests.

**Done:**
- **`render/tiles.ts`:** the ground painter now paints one chunk at a time.
  - Each chunk's terrain field covers the chunk plus a 3-tile margin, and every coordinate is a world
    pixel, so chunks match a whole-map paint pixel for pixel.
  - It's a generator that yields every 16 rows, so a chunk can be spread over several frames.
  - Draws into plain RGBA memory (`PixBuf`), so tests can run it without a DOM.
- **Speed-ups (270 → about 90 ms per chunk):**
  - Skip the warp noise and the smoothing filter inside uniform 3×3 tile blocks (the result is
    provably the same).
  - Read tile kinds from a small grid instead of calling `world.tile` for every pixel.
  - Sample the broad meadow tint every 8 px and blend between samples.
  - Reuse the scratch arrays from chunk to chunk.
- **Bug fixed while measuring:** yields placed after a `continue` were skipped, so single steps took
  up to 21 ms. Loops now yield once per band of rows; the longest step is about 3.5 ms.
- **`render/ground.ts` (new):**
  - an LRU chunk cache with a 10 MB budget, where chunks within 10 tiles of the view are never dropped
  - chunks in view, plus 4 tiles more on arrival, are painted at once
  - background painting, nearest chunk first, about 3 ms per frame (a third of that for map-image
    chunks)
  - when the player leaves a map, its chunks are dropped but its small map image stays
- **Map image:** painted chunk by chunk, at 2–8 px per tile. Scenery and houses are a separate
  overlay. The world map's edge fade now uses the map's backdrop.
- **Test map and benchmark:**
  - `testfield`, a 176 × 128 dev map, is reachable only with `goto`.
  - `?bench=1` runs the player across the map at 60 simulated frames per second. It reads back a
    pixel each frame; without that, headless Edge piles up frames and draws them in multi-second
    bursts.
  - Results at 844×390, 2×, in software rendering: no stalls; average 8.9 ms, p95 11.8 ms; 11.4 MB of
    images. At 3× the frame cost is the same as Saltmarrow's (about 19 ms in software).
- **Quests:** a **Hide done** toggle, remembered in `hollowmere.quests.hidedone`. The quest open in
  the journal stays listed.
- Tests: 105 at build time (+4 in `tests/ground.test.ts`: chunks match a whole-map paint on both maps; edge
  clipping and the water frame; small steps; the test map's size and start).
- Files: src/render/tiles.ts, src/render/ground.ts (new), src/render/bench.ts (new),
  src/render/renderer.ts, src/data/maps/testfield.ts (new), src/data/maps/index.ts, src/main.ts,
  src/ui/ui.ts, src/ui/style.css, tests/ground.test.ts (new), CLAUDE.md,
  docs/08-mainland-phase1.md

### 21:05 · S4 audit
**Request:** audit after the session build, covering only what `npm run audit:scope` lists.

**Done:**
- Audited the 10 files listed (6 changed, 4 new). The report is [audit-s4.md](audit-s4.md).
- **A map-image job no longer holds up a needed chunk.** It now gives way as soon as a chunk near the
  view is missing. A new test fails without this fix.
- **Map images are capped.** Only the last 3 maps visited keep theirs.
- **Canvases sit behind an interface.** `GroundLayer` now takes a `GroundSurface` (canvases in the
  browser), so the cache can be tested with a fake one. 5 new tests cover:
  - painting the view at once
  - walking without stalls
  - the budget, without dropping chunks near the view
  - filling the map image
  - background jobs giving way to nearby chunks
- Tests: 110. Ledger stamped.
- Files: src/render/ground.ts, src/render/renderer.ts, tests/ground.test.ts,
  devlog/phase-1/audit-s4.md (new), devlog/audit-ledger.json

### 21:20 · Seven Shard sets
**Request:** 7 Shard sets to match the lore, as very rare drops from the Shard bosses.

**Done:**
- New **Shard sets** section in 03 · 3. There are seven 4-piece sets, one per Shard boss:

  | Shard | Set | Boss | Wear level |
  |---|---|---|---|
  | I | Thornheart | Old Gnarl | 25 |
  | II | Sandcrown | Ashur | 60 |
  | III | Rimeveil | Ysolde | 65 |
  | IV | Stoneborn | Kragmaw | 60 |
  | V | Palelight | the Pale Warden | 80 |
  | VI | Tidecaller | the Drowned King | 80 |
  | VII | Emberheart | Vorthax | 80 |

- **Set bonuses.** 2 pieces give a small bonus. 4 pieces give the Shard's power, tied to a mechanic
  of its boss, so it rewards technique.
- **Path variants.** Each set drops in the variant of the Path chosen at that Shard (as in 07 · 1),
  and its pieces count toward the Path set bonus.
- **Rarity.** Repeat kills only, never the story kill: 1/64 per kill (1/96 for V–VII), picked from
  pieces you don't have yet, with bad-luck protection. The rates get tuned in S20.
- **Phase 1** gains Thornheart, built in S14.
- Files: docs/00-overview.md, docs/03-combat-and-gear.md, docs/04-mobs-dungeons-bosses-raids.md,
  docs/07-story-branching.md, docs/08-mainland-phase1.md

### 21:40 · Furnished house interiors
**Request:** make building interiors less barren.

**Done:**
- **11 new furniture sprites:** three rugs (red 3×2, blue and green 2×1), two beds, a bookshelf, a
  table with a mug and candle, a chair, a painted cupboard with plates, a potted plant and a heap of
  fishing nets.
- **Rugs are `flat` objects.** They're drawn under everything, before ground items, and you can walk
  over them. A tap on a rug walks there.
- **Placement in all five Saltmarrow houses:** the lighthouse, the bank, the kitchen, the islander's
  home and Orla's cottage. Furniture keeps to the walls, clear of doors, NPC spawn points and the
  tiles you stand on to use things.
- The reachability test still passes. Tests: 110.
- **Audit:** not done yet. These files will show in the next `audit:scope`, to be covered with S5.
- Files: src/render/sprites.ts, src/render/renderer.ts, src/data/objects.ts,
  src/data/maps/saltmarrow.ts

### 21:55 · Kitchen layout and a gentler burn rate
**Request:** the kitchen looked odd, and burning felt too harsh (7 of 9 shrimp burnt).

**Done:**
- **Kitchen:** removed the cupboard, which was jammed against the low range, and the chair that only
  showed its back. The range now stands between its two barrels, with the table and the rug opposite.
- **Burning:**
  - The chance at a food's first level drops from 55% to 1 in 3 (`BURN_START`), still falling to 0.
  - Shrimp and chicken stop burning at level 25 (was 34), sardines at 30 (was 38). The Cooking guide
    is updated to match.
  - The formula now lives in `burnChance()`, shared by the game and a new test.
- Tests: 111.
- Files: src/data/maps/saltmarrow.ts, src/data/objects.ts, src/data/unlocks.ts, src/game/game.ts,
  tests/game.test.ts

### 22:30 · S5: the ferry and Gullwind Port
**Request:** commence S5.

**Done:**
- **The mainland map** (`mainland`, 176 × 128).
  - Gullwind Port is built in full on the western headland.
  - **Gull Water**, a tidal inlet, separates it from the rest. The bridge east is washed out
    (barricade and signpost) until Brindlewick arrives in S6.
  - Beyond the inlet, rough terrain for now: Mossgrove's trees, the river, the roads and Copperhill's
    rock. The coast is a ragged rounded square.
- **Gullwind:**
  - a straight quay with the ferry pier and the fishing pier
  - the harbourmaster's office (bank chest), the *Salt & Lantern* (range), Tobiah's tower,
    Marisol's fish stall, Corra's chandlery and four cottages, all furnished
  - the south breakwater, the brook mouth with a footbridge, the dark lighthouse on the north point,
    and cliff trees
- **People and creatures:** Nell, Brannick, Tobiah, Marisol, Dunn, Corra, four dockhands
  (pickpocket at Thieving 5), Poppy and two locals, plus dock rats and seagulls (a new creature
  sprite).
- **The ferry:**
  - Old Tamsin sails once *Washed Ashore* is done. The first crossing is free; after that it's
    10 coins each way.
  - The crossing is free when your gravestone is on the far side, since respawn stays on Saltmarrow
    until S6.
- **Fishing methods:**
  - Objects can offer several gathering methods (`methods`).
  - Harbour spots: Net (shrimp, sardines) or Bait (herring, 10).
  - The brook mouth: trout (20). The breakwater rocks: lobster with a pot (40).
  - A rod is a tool, and every catch uses one bait. Fishing stops with a message when the bait runs
    out.
- **Items:** raw and cooked herring, trout and lobster (with cooking recipes: herring 10, trout 20,
  lobster 40), a fishing rod, bait, a lobster pot, Brannick's pot (quest item), thread and ale, each
  with an icon.
- **Shops:**
  - Marisol buys fish at 60% (`trade: 'fish'`), Corra buys hides and leather (`trade: 'craft'`),
    and the tavern sells ale and cooked fish.
  - A shop that buys nothing has no Sell tab and no Sell junk button.
  - The Sell tab now counts only what this shop will take.
- ***Tall Tales*** (Fishing 10):
  - Brannick bets you can't land 3 herring, and lends a rod and bait.
  - Then the tale of Old Snapjaw: Dunn says the tide took the pot.
  - You pull it up at the end of the breakwater, and Brannick gives you his spare lobster pot.
- **Quest markers** carry their map, so a marker shows only on its own map. This also fixes
  Saltmarrow markers that appeared at the wrong spots in the cellar.
- **Dialogue options** can have text worked out from game state (used for the fare).
- **Range:** cooks the first raw food you have the level for, not just the first raw food in the bag.
- **Tests:** a new `tests/gullwind.test.ts` covers:
  - the map: spawns walkable, every NPC reachable from the pier, the bridge impassable, every
    fishing spot reachable
  - the ferry: free first trip, then the fare, refused without coins, the free crossing to a
    gravestone
  - bait fishing: bait used, running out, needing a rod
  - Marisol's prices against Juno's, what Corra and the tavern buy, selling and buying at Marisol
  - *Tall Tales* from start to finish, and its Fishing 10 gate

  The data test now checks fishing methods too. The ground step-time test judges the second-slowest
  step, so one garbage-collection pause can't fail it. Tests: 125.
- **Not yet:** the gull-feeding easter egg (M9), seagulls stealing food, and the smugglers' cove
  (S18).
- **Docs:** docs/08 (decisions on access, services and fares; 3.1 built; quest table; shops; S5
  built), docs/05 (*Tall Tales*), CLAUDE.md.
- Files: src/data/maps/mainland.ts (new), src/data/maps/index.ts, src/data/items.ts,
  src/data/objects.ts, src/data/npcs.ts, src/data/dialogues.ts, src/data/quests.ts,
  src/data/shops.ts, src/data/unlocks.ts, src/game/game.ts, src/game/entities.ts,
  src/game/dialogue.ts, src/game/shop.ts, src/render/renderer.ts, src/render/sprites.ts,
  src/render/icons.ts, src/ui/ui.ts, tests/gullwind.test.ts (new), tests/data.test.ts,
  tests/ground.test.ts

### 23:00 · S6: Brindlewick, the hub
**Request:** commence S6 (the user playtests after).
- **Map:** Brindlewick is built into the mainland map (`src/data/maps/brindlewick.ts`), east of Gull
  Water. The Gullwind bridge is rebuilt; the barricade and the "Bridge out" landmark are gone.
  - Market square with 4 stalls and a well; bank, *Gilded Goose* (range), general store, Fen's,
    chapel (altar), Hobb's, forge yard (furnace, anvil), militia post, cottages.
  - South of the square: graveyard and Moss, sewer grate, windmill and wheat field; over the river,
    Odo's farm (tanning rack), chicken coop, cow pasture, farm rats.
  - A fence rings the town. Roads north and east end at closed gates with a guard each, until
    Mossgrove, Copperhill and Fenwick are built. Where a road runs along the fence, only the first 3
    gates are kept.
- **Respawn:** walking into the map's `homeArea` sets `home_mainland`; from then on you respawn at
  the chapel (`respawnMap`). Before that, still Saltmarrow.
- **Gravestone fee:** Moss fetches your gravestone from any map for max(10, 5% of its value), paid
  from the bag, then the bank. The items go to the bank.
- **Stalls:** *Steal-from* (Thieving 5/10/15/20, chance 60% +1%/level, max 95%) or *Trade*. Caught:
  a 3-tick stun and a 200-tick trade ban for that stall (not saved).
- **Shops:** Gus's general store (buys anything at 40%), Hobb's (buys metal at 60%), the baker,
  silk, spice and gem stalls. Corra now also buys silk and gems; Marisol sells the fly rod.
- **Fishing:** river spots offer Bait (trout) or **Lure** (fly rod and feathers: salmon 30).
- **Other:** the chapel altar works like the shrine; wheat is Foraging (grain); cowhide tans to
  leather at the rack (the rack only offers recipes you can make). Dialogue `start` and option
  actions now get the NPC (used by stall-holders and gate guards). Townsfolk gossip at random, with
  lines that appear once quests are done.
- **Items:** salmon, beef, bread, cake, grain, fly rod, tinderbox, bucket, jug, cowhide, silk, spice,
  sapphire, emerald, each with an icon. New trades: metal, bakery, silk, gems, spice.
- **Art:** cow, stalls (4 awnings), altar, windmill, wheat (and cut), tombstone, sewer grate, gate,
  well. Checked in screenshots (world map, market, chapel, mill, farm, gates).
- **Tests:** new `tests/brindlewick.test.ts` (10): reachability, gates, respawn before and after
  reaching town, Moss's fee from bag and bank, stall bans and theft, shop buying, fly fishing,
  altar, tanning. The Gullwind reach test now expects Brindlewick reachable and the unbuilt regions
  not. Tests: 135.
- **Docs:** docs/08 (decisions: access, respawn; 3.2 built; shops; S6 built), CLAUDE.md.
- Files: src/data/maps/brindlewick.ts (new), src/data/maps/mainland.ts, src/data/maps/builder.ts,
  src/data/items.ts, src/data/objects.ts, src/data/npcs.ts, src/data/dialogues.ts,
  src/data/recipes.ts, src/data/shops.ts, src/game/game.ts, src/game/dialogue.ts,
  src/render/sprites.ts, src/render/icons.ts, tests/brindlewick.test.ts (new),
  tests/gullwind.test.ts

### 23:45 · S7: Brindlewick's quests and the quest helpers → M2
**Request:** commence S7 (the user asked whether it holds the first boss: no, Rat-King Grisk is S8;
they will playtest up to the boss).
- **Quest helpers (system 8):** `tasks` per stage in `QuestDef`:
  - *visit*: places with a radius (default 3); `checkVisits` ticks them off each tick
  - *talk*: NPCs to talk to; noted when a conversation starts, the stage moves on when it ends
    (`finishTalks`, also on cancel)
  - *bring*: items in the bag; dialogue calls `g.canHandIn` / `g.handIn`
  - `taskProgress`, `placesLeft`; the tracker shows a progress line, the journal a checklist under
    the current step, and the world map and minimap mark every place still to visit and every
    person still to talk to (identical markers from two quests are shown once)
  - a final hand-in points at the last stage, and the dialogue's `completeQuest` gives the rewards
- **World-map fog:** maps with `fog` (the mainland) are hazed where you haven't been, in 8-tile
  cells revealed within 10 tiles of you, kept in `player.explored` and saved as hex. Landmarks in
  the fog are hidden. Fen's reward sets `charted_mainland`. New landmarks for Mossgrove Woods,
  Copperhill and Fenwick Bog appear once charted.
- **Quests:** *The Lantern's Call* (main chapter 2), *Flour Power* (Cooking 5), *A Hen's Tale*,
  *The Unfinished Map*; stages and rewards are in docs/08 S7. Aldous, Bess, Odo, Wynne and Fen got
  quest dialogue; Duchess (a hen) is new in the graveyard; 3 grey wheat plants at the top of the
  field.
- **Systems:** food can leave something behind (`food.becomes`: meat pie → half a meat pie);
  cooking emits a `make` event; offerings say where (`offer.at`); praying at the chapel altar heals
  after *The Lantern's Call*; the windmill is a station (grain → flour) once *Flour Power* opens it.
- **Items and art:** flour, uncooked pie, meat pie, half a meat pie, grey stalk, hen-speak charm,
  chicken mask (a `chicken` helm style: comb, beak and wattle on the map sprite and portrait), each
  with an icon; grey wheat sprite. Checked in screenshots.
- **Tests:** new `tests/quests-s7.test.ts` (13): each quest start to finish, requirements, lost
  items replaced, the pie's two bites, the 8 places reachable and visited in any order, fog revealed
  and saved, fog packing. The data test now checks every task's NPCs, items, maps and next stage.
  Tests: 149.
- **Docs:** docs/08 (§1 the map decision, quest table, S7 built), docs/05, CLAUDE.md.
- Files: src/data/quests.ts, src/data/dialogues.ts, src/data/items.ts, src/data/npcs.ts,
  src/data/objects.ts, src/data/recipes.ts, src/data/maps/brindlewick.ts, src/data/maps/mainland.ts,
  src/data/maps/builder.ts, src/game/game.ts, src/game/dialogue.ts, src/game/entities.ts,
  src/game/save.ts, src/render/renderer.ts, src/render/characters.ts, src/render/icons.ts,
  src/render/sprites.ts, src/ui/ui.ts, src/ui/style.css, tests/quests-s7.test.ts (new),
  tests/data.test.ts

### 00:30 · S8: the Sewers, the boss framework and Rat-King Grisk → M3
**Request:** build S8, then the user playtests.
- **The Brindlewick Sewers** (`data/maps/sewers.ts`, 50 × 35, dark): Pell's cellar under the Gilded
  Goose (a new trapdoor in the inn's corner), a tunnel beside a channel of sewer water, a junction
  whose **valve** lifts the **sluice gate** south (a second valve on the far side, so a reload never
  shuts anyone in), the rat runs (sewer rats), Grisk's antechamber and his lair. A **narrow pipe**
  (Agility 5) drops from the first tunnel into the rat runs. The antechamber's rusty rungs climb to
  the **town grate** by the graveyard: both ends stay bolted until *Rats in the Cellar* is done.
- **Boss framework (system 6):** `NpcDef.boss` lists specials and phases.
  - Every special is telegraphed: the boss winds up for `windup` ticks while the tiles it will hit
    glow red and fill in, then strikes them.
  - *area* specials mark a square around where you stood; *reach* specials mark every tile next to
    the boss.
  - Damage is a share of max HP, so armour doesn't soften it. *Interruptible* wind-ups are cancelled
    by any damaging hit, which stuns the boss.
  - Phases start at an HP share, with a shouted line and summoned adds that don't respawn.
  - Leaving, dying or the leash resets the fight (full heal, adds gone). Bosses are always
    aggressive.
  - In the renderer: a boss health bar at the top, HIT! / MOVE! / dazed cues, and speech bubbles.
- **Rat-King Grisk** (level 18, 50 HP):
  - *slam*, an area special, 3×3 around you; *gnash*, a reach special, interruptible.
  - Below half HP he calls two sewer rats and slams more often.
  - Drops: iron helm and platelegs as stand-ins for Warbone until S13; an iron sword at 1/12; his
    crown (a `crowned` head item) at 1/64.
- ***Rats in the Cellar*** (Pell, Novice, 2 Renown):
  1. Kill 4 giant rats in the cellar.
  2. Find the lair (a visit task).
  3. Beat Grisk.
  4. Tell Pell.
  Reward: coins, Strength and Vitality XP, and the sewer shortcut (flag `sewer_shortcut`).
- **Lantern's Return (system 7):** a Magic-tab teleport to your respawn point (Brindlewick's chapel
  once you've been there). It's free, can't be cast within 10 ticks of combat, and has a 20-minute
  cooldown (`homeTpAt`, saved). The tile shows the minutes left.
- **Fight simulator** (`game/bossSim.ts`): runs a boss fight headless with a bot.
  - The *skilled* bot dodges telegraphs, swings at interruptible wind-ups (stepping out on the last
    tick if it missed), kills adds first and eats at half HP.
  - The *careless* bot just attacks and eats.
  - Results over 100 seeds: skilled wins 100/100 in iron and in bronze, taking about 4.4 minutes;
    careless in iron wins 0/100.
- **Debug:** `boss slam|gnash|say|daze [hp%]` puts the nearest boss mid-fight, for screenshots.
- **Art:** the Rat-King, sewer water, valve, sluice gate (shut and raised), pipe, rungs, junk throne,
  bones, crown icon and Lantern's Return icon. Checked in screenshots on phone and desktop.
- **Tests:** new `tests/sewers.test.ts` (12): reachability before and after the valve, the valve,
  the pipe, the quest from start to finish with the shortcut locked then open, telegraphs, the
  interrupt stun, a share-of-HP strike, phase 2 adds and the reset, adds leaving when he falls, the
  teleport and its saved cooldown. New `tests/boss.test.ts` (4): the simulator checks and their
  determinism. Tests: 164.
- **Docs:** docs/08 (§1 the first boss's tier, S8 built), docs/04, CLAUDE.md.
- Files: src/data/maps/sewers.ts (new), src/data/maps/index.ts, src/data/maps/brindlewick.ts,
  src/data/npcs.ts, src/data/items.ts, src/data/objects.ts, src/data/quests.ts,
  src/data/dialogues.ts, src/core/constants.ts, src/game/game.ts, src/game/entities.ts,
  src/game/save.ts, src/game/debug.ts, src/game/bossSim.ts (new), src/render/renderer.ts,
  src/render/sprites.ts, src/render/icons.ts, src/ui/ui.ts, src/ui/style.css,
  tests/sewers.test.ts (new), tests/boss.test.ts (new)

### 06:15 · Playtest notes: what you're working on, the joystick, the Skills tab, panel size, the phone tracker

Asked: highlight what the player is interacting with; the phone joystick is imprecise (pushing down
sometimes walks another way); put paired skills next to each other; make every tab the same size;
with a tab open on the phone, make the quest box narrower and taller so the game view stays wide.

- **Focus highlight.** Whatever the player is busy with gets a pulsing outline around its sprite and
  a soft ring on the ground: gold for objects, NPCs and ground items, red for the creature being
  fought. Targets: the combat target, the NPC or object being walked to or used, the item being
  picked up, or the object of the current gather / cook / make. In `renderer.ts`: `focusTarget`,
  `drawFocus` (the ring) and `blitGlow` (a cached one-colour silhouette stamped one pixel out in 8
  directions, drawn just before the sprite).
- **Joystick.**
  - Straight zones are now 60° wide and diagonal zones 30° (they were all 45°), so a crooked thumb
    still walks straight.
  - Hysteresis: the direction only changes once the thumb is 8° into another zone, so it no
    longer flickers at a zone edge. The dead zone shrinks a little while a direction is held.
  - A blocked diagonal used to always slide along x. That's why "down" could walk sideways past a
    post. It now slides along the axis the thumb leans on (`slideY` on the held direction).
  - The stick's zone shading matches the new zones.
- **Skills tab.** Rows of *combat | gather › make*: Attack | Mining › Smithing, Strength | Fishing ›
  Cooking, Defence | Hunting › Crafting, Vitality | Foraging › Alchemy, Ranged | Woodcutting ›
  Fletching, Magic | Inscription · Farming, Devotion | Agility · Thieving, Slaying. A small arrow
  joins each gather › make pair. The total level moved from the header into a cell at the bottom;
  the header shows the combat level. The grid is `SKILL_LAYOUT` in `skills.ts`; the save order
  (`SKILLS`) is unchanged.
- **One panel size.** Every tab panel has the same width and a fixed height: 250 × up to 470 px on
  desktop, and 220 px wide at full height on phones. The `wide` class for the inventory and
  equipment tabs is gone.
- **Phone tracker.** 150 px wide (was 220), and step text wraps onto up to 4 lines (was 1).
- **Tests:** stick zones, hysteresis and the lean axis (`core.test.ts`); the slide along the lean
  axis (`game.test.ts`); every skill appears once in the layout. Tests: 169.
- Checked in screenshots on phone and desktop: the Skills grid, the inventory at full height, the
  tracker, the outline on a tree being chopped.
- Files: src/render/renderer.ts, src/ui/controls.ts, src/ui/ui.ts, src/ui/style.css,
  src/game/skills.ts, src/game/entities.ts, src/game/game.ts, tests/core.test.ts,
  tests/game.test.ts, devlog/README.md, CLAUDE.md
- Audit: [audit-s8b.md](audit-s8b.md).

### 09:40 · Playtest notes on the mainland: distinct buildings, a bigger minimap, world-map zoom, a bigger and more natural mainland, bridge lag

Asked: buildings all look alike (the chapel looks like any house); make the phone minimap bigger;
let the world map zoom; the world is too bland and laid out; crossing the bridge into the second
half of town lags; the towns take up too much of the map, so make the land around them bigger.

- **Buildings by kind.** `house()` takes a `kind` and, for shops and inns, a `sign`. Each kind has
  its own look in `buildings.ts`:
  - **chapel**: ashlar stone walls, lancet stained-glass windows, a bell tower with a belfry and
    bell, a rose window, a slate spire with a lantern finial
  - **bank**: pale stone, pilasters, barred windows, a pediment with a coin
  - **guard**: stone, arrow slits, banners, a battlemented parapet
  - **inn**: lit windows, dormers, a hanging sign
  - **shop**: awnings and a hanging trade sign (mug, fish, sword, candle, pot, sack, map, herb)
  - **tower**: Tobiah's crooked stone tower with a violet, star-tipped cone

  Every Gullwind and Brindlewick building with a purpose now has a kind; Hobb's has a terracotta roof
  and a chimney so it stands apart from the bank.
- **Phone minimap.** `min(112px, 29vh)` (it was 86 px). The tracker sits below it via `--below-mm`.
  The map image is now up to 1280 px a side (was 768), so the bigger map keeps 4 px per tile.
- **World-map zoom.** It opens zoomed in (×2.5) on the player. Zoom with + / − buttons, a pinch or the
  mouse wheel (×1 to ×8); drag to pan; a tap that didn't move still walks there and closes the map.
  The view is clamped so it never shows empty space it doesn't need.
- **A bigger mainland (288 × 240, was 176 × 128).**
  - Gullwind and Brindlewick keep their layout, 64 rows further south (`TOWN_OY` and `town(x, y)` in
    the new `data/maps/layout.ts`). The builder gained `shifted()` for that, plus `curve()`
    (winding spline roads and streams, with bridges), `objAt` and `unobj`.
  - Brindlewick's **outskirts** fill a fenced ring around it: meadows, birch and oak copses, the
    Mossgrove stream, ponds, and south meadows down to the Sunscar border. The fence has barred gates
    north (Mossgrove), east (Copperhill and Fenwick) and south (the Sunscar road, a new guard line).
  - Beyond the fence: Mossgrove Woods with a lake, Copperhill's stony hills with a tarn and ore,
    Fenwick Bog's pools, all joined by winding roads. The coast is noise-shaped, with bays and
    headlands, and an isthmus carries the Sunscar road off the south edge.
  - Quest places, the ferry landing, the Sewers' entrances, the respawn point and the home area all
    moved with the towns.
  - **Save migration.** Saves now carry `layout`. Older ones have the player and any mainland
    gravestone moved 64 rows south, and their mainland fog cells moved to the new grid
    (`moveMainland` in `save.ts`).
- **A more natural world.**
  - New trees: pine and birch, both chopped for logs at level 1.
  - New decor: boulders, pebbles, reeds, shrubs, fallen logs, toadstools and long grass.
  - Some sprites have variants picked per tile (`sceneryAt`).
  - Scenery outside the towns comes from noise, region by region: groves of one kind, shrubs,
    logs and toadstools at their edges, reeds by water, long grass in the meadows. Every blocking
    object keeps a free tile around it, and so does every NPC spawn.
- **Bridge lag.**
  - The cause: each mainland chunk takes about 90 ms to paint, and most hold water, so they are
    stored as two frames (2 MB). The 10 MB cache dropped the chunks behind you, and 3 ms of
    background painting per frame couldn't keep up. Crossing into new chunks painted them at once:
    a freeze.
  - The fix:
    - The cache is now 40 MB.
    - Painting reaches 12 tiles around the view, plus 20 more in the direction of travel.
    - A missing chunk near the view gets three times the painting time.
    - The terrain warp is sampled on a 4 px grid and blended, which halves its cost.
  - Benchmark across the bridge and the town: **0 stalls** (was several), frames average 9 ms.
- **Console and URL:** `flag name [0|1]`; `?mapzoom=n` with `?map=1`.
- **Tests:** the regions behind every gate (a flood fill from the ferry), the outskirts reachable,
  the stream bridged on the east road, the save migration; existing tests moved to the new
  coordinates. Tests: 171.
- Checked in screenshots: the whole world map charted and zoomed; Mossgrove, the outskirts,
  Copperhill, the north gate on the phone with the bigger minimap; the chapel, bank, guard post,
  inn and shops.
- Files: src/data/maps/layout.ts (new), src/data/maps/mainland.ts, src/data/maps/brindlewick.ts,
  src/data/maps/builder.ts, src/data/maps/sewers.ts, src/data/maps/testfield.ts, src/data/dialogues.ts,
  src/data/quests.ts, src/data/objects.ts, src/game/save.ts, src/game/debug.ts, src/main.ts,
  src/render/buildings.ts, src/render/sprites.ts, src/render/renderer.ts, src/render/ground.ts,
  src/render/tiles.ts, src/ui/ui.ts, src/ui/style.css, tests/brindlewick.test.ts,
  tests/gullwind.test.ts, tests/quests-s7.test.ts, tests/ground.test.ts, CLAUDE.md,
  docs/08-mainland-phase1.md, devlog/README.md
- Audit: [audit-s8c.md](audit-s8c.md).

### 10:30 · Lore rework, step 1: history

Asked: rebuild the lore and quests, in the order history → lore → races → quests, with deeper
quest trees (finishing one unlocks the next, harder one) and a quest tree for every skill, which can
intertwine. The designer wants to play the story unspoiled, so they steer each step from
spoiler-free outlines. Chosen: start the lore fresh; core idea "magic went quiet"; warm tone with
sorrow underneath; myth to now in five eras.

- New folder `docs/lore/` (marked as spoilers), with an index of the four steps.
- `docs/lore/01-history.md`: five eras, a timeline, belief versus truth, the three Paths, a history
  seed for each of the 22 skills, and how the built content fits.
- The old backstory in docs/01, 05 and 07 is replaced by this folder. Those docs are rewritten
  once steps 2–4 are agreed.
- No code changes.
- Files: docs/lore/README.md (new), docs/lore/01-history.md (new)

### 10:55 · Lore rework, step 2: lore

Asked: the next lore step. Chosen from spoiler-free options: factions in quiet tension, magic rare
but growing through the story, several faiths, and all four kinds of side lore (legends, old texts,
ruins, everyday culture).

- `docs/lore/02-lore.md` covers:
  - how the world changes as the story goes on, in three stages
  - the rules of magic and prayer
  - seven factions
  - five faiths and the doubters
  - local legends for every region
  - seven sets of collectible texts
  - kinds of ruins
  - festivals, sayings, food and the calendar
  - proposed renames for two regions
  - gameplay hooks for later sessions (proposals only)
- `docs/lore/README.md` marks step 2 written.
- No code changes.
- Files: docs/lore/02-lore.md (new), docs/lore/README.md

### 11:15 · Lore rework, step 3: races

Asked: the races step. Chosen from spoiler-free options: a storybook mix of humans and original
folk, six peoples, the player human, and old grudges kept mostly polite.

- `docs/lore/03-races.md` gives each of the six peoples:
  - looks, character and society
  - its part in the history
  - its grudge
  - a secret
  - naming style

  It also has a table of how each people sees the others, how the old docs' factions map onto the
  new peoples, art notes for the character renderer, and quest seeds for step 4.
- `docs/lore/README.md` marks step 3 written.
- No code changes.
- Files: docs/lore/03-races.md (new), docs/lore/README.md

### 11:45 · Lore rework, step 4: quests, with best-in-slot gear from quests

Asked: the quest step, and partway through, "make some best in slot gear gated behind quests
too". Chosen from spoiler-free options: 7+ tiers per tree, trees paired and crossing, main
chapters gated by tree tiers, and rewards of every kind. The designer added quality-of-life rewards
such as automation and quick travel.

- `docs/lore/04-quests.md` covers:
  - **Main story.** 12 chapters, each with its gates and waking stage, and three endings.
  - **Skill trees.** 14 trees cover the 22 skills, each with 7 tiers and a Mastery quest
    (levels 1, 10, 25, 40, 55, 70, 85, 99): 112 quests. Each tier lists its needs, story and
    rewards.
  - **Crossing.** A map of which tiers need which other tiers and chapters (checked by hand for
    cycles; a data test will check it when built).
  - **Quest gear.** Best-in-slot gear from quests, with rules:
    - It covers the hands, feet, neck, ring, cape, ammo and skilling-tool slots.
    - Quest weapons come only from the final chapters, each in a Path variant.
    - None of it is ever needed to beat a boss.
  - **Quality-of-life rewards.** Automation is capped and runs on game ticks, never the wall
    clock.
  - **Built quests.** Where each built quest fits, with the dialogue changes needed.
  - **Phase 1's share.** Main chapters 3–5, the T1–T3 tiers for each region, and the tree view.
- `docs/lore/README.md` marks step 4 written.
- No code changes.
- Files: docs/lore/04-quests.md (new), docs/lore/README.md

### 12:30 · Quest difficulty ladder; audit and update of the existing quests and lore

Asked: make sure quest difficulty scales (harder as it goes), then audit the existing quests and
lore and update them to the new lore.

- **Difficulty ladder.** Every tier has a label: Novice, Novice, Adept, Veteran, Veteran, Master,
  Legend, and Grandmaster for Mastery. Each label sets:
  - the quest's length
  - its fights
  - its puzzles
  - the cost of failing

  It comes with rules: levels are a floor, not the difficulty; quest fights pass the fight
  simulator; new mechanics come at T1–T3; labels never drop along a chain. Main chapters use the
  same labels. The full ladder is in `docs/lore/04-quests.md`, and a spoiler-free version in docs/05.
- **Quest doc fixes** (`docs/lore/04-quests.md`):
  - Two quests shared a name. One is renamed (*The Copper Seam*).
  - Old Phase 1 side quests are folded into tiers:
    - *The Copper Crisis* → *The Company Way*
    - *Clay & Kiln* → *Clear as Glass*
    - *Toil and Trouble* → Root & Remedy T3, reworked so the "hag" is not a villain
    - *Wolf at the Door* → Straight Shot T3
    - *Cargo of Secrets* → Light Fingers T2
  - New section: side quests outside the trees.
  - The Phase 1 share is made concrete: 32 tier quests, 3 chapters, 6 side quests.
- **In-game text updated to the new lore:**
  - The "mark on your hand" (Wren, Aldous, the *Lantern's Call* journal) is now a hum and a leaning
    altar flame.
  - Gullwind's lighthouse went dark the night of the storm, not years ago (Saltmarrow and Gullwind
    folk, Brannick, Aldous).
  - Maren mentions Hesper.
  - Grisk's crown has its glass chip.
  - New lines: Brannick's bell under the sea; Fen's pre-Hush maps.
  - Unlock text: "Duskiron (the Greying)", alchemy "Rot ward".
  - A test title.
- **Design docs updated to the new lore,** spoiler-free outside `docs/lore/`:
  - **00:** index row for lore/, vision, quest counts by band and phase.
  - **01:**
    - new spoiler-free premise, peoples and factions
    - the map and regions: the Greying, Hollowmere, Auren Below, the Burrowen halls, the Hollin's
      Lumenwood, bog lurkers
    - the travel network now comes from tree rewards
  - **02, 03, 04, 06:** terms renamed:
    - the Pale Cantor and the Grey Cathedral
    - Greyward
    - the Lady of the Mere
    - the Raid II wings
    - awakened quest weapons and Auren armour
    - Draw, Seal and Mend Path leanings
    - the Crucible cape now best until the quest cloak
  - **05:** rewritten: three kinds of quests, the rules, the ladder, 12 chapters by gate and label,
    14 trees, rewards and quest best-in-slot, side quests, implementation notes.
  - **07:** rewritten:
    - the Draw, Seal and Mend Paths, with renamed unique variants
    - seven factions plus five peoples' standing
    - the quests with choices, three endings, implementation notes
  - **08:**
    - a §1 decision row
    - region NPCs and quests
    - §4 rewritten as the Phase 1 quest table
    - system 10 (quest trees)
    - milestones with M3b
    - sessions renumbered: S9 quest trees, S10 town tier quests, then Mossgrove … S22, with shop
      and cross-reference session numbers fixed
- Tests: 171, all passing.
- Files: src/data/dialogues.ts, src/data/items.ts, src/data/quests.ts, src/data/unlocks.ts,
  tests/quests-s7.test.ts, docs/00-overview.md, docs/01-world-and-map.md, docs/02-skills.md,
  docs/03-combat-and-gear.md, docs/04-mobs-dungeons-bosses-raids.md, docs/05-quests.md,
  docs/06-systems-and-economy.md, docs/07-story-branching.md, docs/08-mainland-phase1.md,
  docs/lore/04-quests.md
- Audit: [audit-s8d.md](audit-s8d.md).

### 12:50 · Quests must never feel like chores

Asked: keep in mind that quests should not feel like chores; they should be diverse, inventive,
fun, challenging and puzzling.

- `docs/lore/04-quests.md` §9 adds:
  - **The fun checklist.** Every quest needs a signature moment, a puzzle or twist, a different
    main verb from its neighbours, the skill used as the tool, no padding, a mark on the world, a
    real way to fail, and characters with life.
  - **Banned patterns:** kill N, bring N, talk chains, slow escorts, hidden items with no clue.
  - **The palette:** 11 kinds of challenge. Each tree must use at least five.
  - **The tutorials:** they stay simple, with one small surprise each when retold in S9.
- **Errand-like tiers rewritten** as puzzles or set-pieces (21 of them), for example:
  - deliveries became a fuse race
  - shrine visits became rites read from carvings
  - first aid became a triage puzzle
  - fletching became wind-range testing
- **Empty stories written** for the nine tier and Mastery quests that had none.
- `docs/05-quests.md` gains rule 7, spoiler-free.
- Saved as a standing rule for future sessions.
- No code changes.
- Files: docs/lore/04-quests.md, docs/05-quests.md

### 13:30 · S9: quest trees, XP lamps, lore journal, waking stage

Asked: have the current areas been updated for the new quest approach? If not, update them for a
playtest ("commence S9").

- **Tree data** (`src/data/trees.ts`):
  - 14 trees × 7 tiers and a Mastery quest, and the 12 story chapters.
  - **Needs:** skill levels, any one of several skills, combat level, other tiers, chapters,
    "tier N of any K trees", and either-or routes.
  - The built quests are linked as their tiers and chapters. *Feathers and Flight* counts in
    Bough & Bow and in Straight Shot.
  - *Safe Keeping* is the tutorial and *A Hen's Tale* a side quest.
- **Tree rules** (`src/game/trees.ts`):
  - each tier's state: done, in progress, ready, locked, or not in the world yet
  - `canStartQuest`, needs in words, a place line ("The Deep · Tier 1"), the waking stage
- **Quests tab:** three views, Quests, Trees and Lore.
  - **Quests:** each quest shows its tree and tier.
  - **Trees:** a row of pips per tree, plus one for the story. A row opens its tiers. Locked tiers
    show their needs as a checklist. Built tiers open their quest.
  - Unbuilt tiers show "???" with their number and label only.
  - A quest's journal shows its needs, ticked as they're met.
- **XP lamps:** the *Lesson lamp* and the *Bright lesson lamp*. Rub one from the bag to open a
  grid of skills, each showing its level and the XP the lamp would give.
- **Lore journal:** seven text sets, the first of Hesper's letters written (for S10), saved as
  `lore` (older saves start empty).
- **Waking stage:** Faint, read from the chapters, with flags to force it for tests.
- **Dialogue:**
  - Brannick won't take the *Tall Tales* bet until you've done *Mending Ways*.
  - Aldous explains that the Vigil believes the Song died.
- **Gate change:** *What Grisk Ate* needs combat 15, because Slaying can't be trained yet.
- **Dev helpers:**
  - console `lore id|all`
  - `?qview=list|trees|lore`
  - `?lamp=1`
  - `?journal=tree:<id>`, `tree:story` and `lore:<set>`
- **Docs updated:**
  - CLAUDE.md
  - docs/05 §4
  - docs/08 S9 (built)
  - lore/04: the T2 gate, and the Vigil line marked done
- Tests: 186, all passing (new: `tests/trees.test.ts`).
- Files: src/data/trees.ts (new), src/data/lore.ts (new), src/game/trees.ts (new),
  tests/trees.test.ts (new), src/data/dialogues.ts, src/data/items.ts, src/game/debug.ts,
  src/game/dialogue.ts, src/game/entities.ts, src/game/game.ts, src/game/save.ts, src/main.ts,
  src/render/icons.ts, src/ui/style.css, src/ui/ui.ts, tests/gullwind.test.ts, CLAUDE.md,
  docs/05-quests.md, docs/08-mainland-phase1.md, docs/lore/04-quests.md, devlog/README.md
- Audit: [audit-s9.md](audit-s9.md).

### 14:30 · S10: the ten town tier quests, quest hooks, Slaying contracts

- **Asked:** "commence S10": build the town tier quests in the existing areas.
- **Quests** (`src/data/quests-town.ts`, dialogue in `src/data/dialogues-town.ts`), all Novice,
  each linked as its tier:
  - Tier 1: *Wick and Wax* (Corra), *Weeds and Wonders* (Wynne), *Spellbound* (Tobiah),
    *Cord's Warning* (Cord, or by getting caught at a stall), *Militia Drill* (Cord),
    *Bandages* (Wynne).
  - Tier 2: *Harvest Give* (Bess), *Lamp Roads* (Fen), *Hesper's Candle* (Aldous),
    *What Grisk Ate* (Pell, then Tobiah).
  - Every tree now has a startable tier 1. Designs and answers are in lore/04 (spoilers).
- **Quest hooks** on `QuestDef`: `onObject`, `onUseItem`, `onItem` (an item's own bag action:
  `ItemDef.use`, *Hum*), `onTick`, `npcs` (spawned and removed with the quest by
  `syncQuestWorld`) and `onArea` (world marks). New events: `caught`, `steal`, `gather`.
  `extendDialogues` adds quest lines to NPCs who already talk.
- **Content:**
  - candles, wax and wicks, and Corra's candle bench; three signal posts
  - Hesper's mould and candle
  - six herb patches and their herbs
  - stone and ember glyphs, and Tobiah's glyph shop (after *Spellbound*)
  - linen, bandages and comfrey bandages (recipes taught by *Bandages*, `Recipe.quest`)
  - the militia jerkin, red ribbon (silk stall), golden grain
  - the sealed parcel, the humming chip, glass slivers
  - NPCs: Ness, Kip, Wil, the frog, Tam, Mabb, Jory, the Straw Sergeant, three woodcutters,
    a glittering rat
  - the old lamp road north of the outskirts, its seven lamps and the crossing stones over Gull
    Water (Agility 10)
  - lore: Hesper's letter 2 and two rhymes
  - new icons and sprites for all of it (frog and dummy creatures, the bench, posts, lamps, the
    bowed and tied sheaf, the slate, the board)
- **Slaying contracts** (`src/data/slaying.ts`, `src/game/slaying.ts`): the board in the Gilded
  Goose after *What Grisk Ate*; kills on contract give Slaying XP, the board pays; saved as
  `slayTask`. Stall bans last half as long after *Cord's Warning*; run energy comes back 1.5×
  as fast after *Lamp Roads*.
- **Fixes and tuning along the way:**
  - Wheat trains Farming (it trained Foraging), so *Harvest Give*'s Farming 10 can be reached;
    *Flour Power* gives Farming XP.
  - The cold lamp's examine text now matches the lore (it went out the night of the storm).
  - *Lamp Roads*: walking diagonally made the bridge detour almost free, so a plain fuse couldn't
    tell the roads apart. Each old road lamp now adds 3 ticks as it lights. The pathfinder test
    proves the old road makes it and the main road (or only the east lamps) doesn't. A banked
    parcel keeps burning.
  - Agility hops land straight across when approached from a diagonal.
  - Items with `food.verb` say *Apply* (bandages).
  - Skill guides: Farming, Slaying and Magic say where to train now.
- **Docs:** CLAUDE.md (hooks, slaying, files), docs/05 §4, docs/08 S10 (built), lore/04 (S10 as
  built, *Spellbound*'s row).
- **Not done:** the tutorial quests' small surprises (deferred again).
- Tests: 208, all passing (new: `tests/quests-s10.test.ts`).
- Files: src/data/quests-town.ts (new), src/data/dialogues-town.ts (new), src/data/slaying.ts
  (new), src/game/slaying.ts (new), tests/quests-s10.test.ts (new), src/data/dialogues.ts,
  src/data/items.ts, src/data/lore.ts, src/data/maps/brindlewick.ts, src/data/maps/mainland.ts,
  src/data/npcs.ts, src/data/objects.ts, src/data/quests.ts, src/data/recipes.ts,
  src/data/shops.ts, src/data/trees.ts, src/data/unlocks.ts, src/game/dialogue.ts,
  src/game/entities.ts, src/game/game.ts, src/game/save.ts, src/game/skills.ts,
  src/render/icons.ts, src/render/sprites.ts, src/ui/ui.ts, tests/data.test.ts, CLAUDE.md,
  docs/05-quests.md, docs/08-mainland-phase1.md, docs/lore/04-quests.md, devlog/README.md
- Audit: [audit-s10.md](audit-s10.md).

### 15:00 · Plan: hired post-horses, and the travel rule

- **Asked:** add coin-hired horses to the travel plan, keeping an older-age look with magic woven
  through it.
- **Changed (docs only):**
  - **docs/01 §4:**
    - a Post-horses row in the travel table
    - the travel rule: mundane travel costs coin and goes town to town; magic travel is earned
      and goes to fixed old places
    - a new §4.1 with the design: coaching-inn stables, only stables you've reached on foot,
      about 15 coins plus 1 per 4 tiles of road, a fade like the ferry, no mount on the map, no
      riding past gates or into dungeons, and never with *Lamp Roads*' parcel
  - **docs/08:**
    - travel system 7 mentions post-horses
    - S13 builds the first three stables (Gullwind, Brindlewick, Copperhill)
    - S17 adds Fenwick's stable
- Files: docs/01-world-and-map.md, docs/08-mainland-phase1.md, devlog/phase-1/devlog.md

### 16:00 · Map fill on phones, quest markers, doors facing roads, a steadier joystick

- **Asked:** the world map on a phone showed bare blue squares with trees on them; quest "!"
  showed for untracked quests and stayed after their part was done; roads reached the backs of
  houses whose doors face the other way; the joystick sometimes moved against the thumb.
- **Changed:**
  - **World map:**
    - a flat colour per tile is drawn under the map image, so parts the painter hasn't reached
      show their land and water instead of the backdrop
    - while the map is open, map chunks get 12 ms a frame and fill out from the map's centre
    - the painter always makes one pass per call (it also fixes a timing-flaky ground test)
  - **Quest markers** (now `g.questMarkers()`):
    - tracked quests only on both maps
    - quests you could start now get a smaller cream badge on the world map, labelled only where
      there's room
    - a stage can list several markers with `done(g)`: *Wick and Wax*'s three posts and
      *Spellbound*'s slate hide as each is done
  - **Doors:** Wynne's and Yara's paths ran up to their back walls, and the militia post and both
    cottages had none to their doors. A lane now runs along their fronts (one up between Wynne's
    and Yara's to the road, one from the south road along the militia post and cottages). The
    foxglove patch moved off the new lane.
  - **Joystick:**
    - the stick reads from where the thumb landed, so an off-centre touch no longer sets off a
      step; past the rim the origin follows the thumb, so turning back is a short move
    - a flick let go before the next tick still takes its step (not when the stick was dropped,
      such as the app going to the background)
    - the stick lets go when it loses the pointer (it hides during dialogue, which used to leave
      the player walking) and when the app goes to the background
    - a slightly wider catch area round the ring
- Tests: 213, all passing (new: markers, doors, flick step, map fill from the map's centre).
- Files: src/render/ground.ts, src/render/renderer.ts, src/render/icons.ts, src/game/game.ts,
  src/game/dialogue.ts, src/game/entities.ts, src/data/quests-town.ts,
  src/data/maps/brindlewick.ts, src/ui/controls.ts, src/ui/style.css, tests/data.test.ts,
  tests/ground.test.ts, tests/quests-s10.test.ts, CLAUDE.md, docs/05-quests.md,
  devlog/README.md
- Audit: [audit-s10b.md](audit-s10b.md).

### 16:40 · Map panning, quest letters in the bag, joystick redesign queued

- **Asked:** the world map couldn't bring its left side to the middle; *Wick and Wax* said to
  read Hesper's letter but there was no letter in the bag; check that every quest hands over what
  it needs or says where to find it; the joystick still feels poor, so rethink it in a later
  update.
- **Changed:**
  - **World map:** zoomed in, any point can be dragged to the middle of the screen (the edges
    used to stop at the screen's edge, under the buttons and the notch).
  - **Readable letters:** items can carry a lore piece (`lore`). *Read* in the bag opens it in
    the lore journal.
    - Corra gives *Hesper's letter*, Aldous *Hesper's second letter* and Bess the *Give rhyme*.
    - Each gives it again if you've lost it.
    - The journals now say to read them from the bag.
  - "Added to your lore journal" now says where it is (Quests tab, Lore).
  - **Every quest checked** (all 22) for materials, tools and clues. Apart from the three letters,
    each one hands over what it needs, sells it nearby, or says where to get it.
    *Hesper's Candle*'s journal now also says Corra sells wax and wicks.
  - **Rule added** (docs/05 checklist): the giver hands over anything the quest refers to, gives
    it again if lost, and the journal says where to get the rest.
- **Not done:** the joystick redesign is queued for a later update, at the user's request.
- Tests: 214, all passing (new: readable items name real lore pieces; the letters are handed over
  and handed over again).
- Files: src/render/renderer.ts, src/data/items.ts, src/render/icons.ts,
  src/data/dialogues-town.ts, src/data/quests-town.ts, src/ui/ui.ts, src/game/game.ts,
  tests/data.test.ts, tests/quests-s10.test.ts, CLAUDE.md, docs/05-quests.md,
  devlog/README.md
- Audit: [audit-s10c.md](audit-s10c.md).

### 17:10 · Save import fixed, desktop minimap four times the size

- **Asked:** an exported save, imported on the PC, came back as a fresh Saltmarrow game with the
  quests undone; and the minimap is far too small on PC.
- **Changed:**
  - **Save import:** the exported file was fine. The bug was in importing it: the reload after
    writing the file to the save slot fired the save-on-hide handler, which wrote the running
    game straight back over it. Saving is now switched off before the import writes, and the
    next load says "Save imported".
  - **Desktop minimap:** 240 px across instead of 120 (four times the area).
    - The canvas is now 480 px.
    - Badges and the player's square scale with it.
    - The tab panel is now at most 100vh − 330 px high, so it clears the minimap (390 px on a
      720 px window).
    - Phones are unchanged.
- Tests: 214, all passing.
- Files: src/main.ts, src/ui/style.css, src/ui/ui.ts, src/render/renderer.ts, devlog/README.md
- Audit: [audit-s10d.md](audit-s10d.md).

### 17:30 · Minimap rim pointers for tracked quests

- **Asked:** on the round minimap, show which way each tracked quest's objective lies.
- **Changed:**
  - A tracked objective beyond the minimap's round edge is drawn on the rim, as its quest badge
    with a gold pointer aimed at it.
  - Objectives inside the circle show as before.
  - Pointers that would overlap on the rim (a quest's three signal posts, say) show only the
    nearest.
  - Objectives on another map get no pointer.
- Tests: 214, all passing.
- Files: src/render/renderer.ts, CLAUDE.md, devlog/README.md
- Audit: [audit-s10e.md](audit-s10e.md).

### 18:00 · Skill guides list ingredients, tools and quests; items say what they're used in

- **Asked:** a rat tail dropped with no hint of its use. If it goes in a potion, list the
  ingredients in the skill guide; do the same for every skill (quests, ingredients and so on).
- **Found:** the rat tail has no use yet (Alchemy is Phase 2). Its examine text now says so, and
  that a shop gives a coin for it.
- **Changed:**
  - **Every skill guide** has a *What you can do now* list, worked out from the content data
    (`game/guide.ts`), so it can't drift:
    - recipes: their ingredients, kept tools, workstation, and the quest that opens them
    - cooking
    - each gathering yield, with its tool, bait and where it's found
    - Agility shortcuts
    - stalls and people to steal from
  - Rows below your level, or behind a quest you haven't finished, are dimmed and tagged
    *After <quest>*.
  - A recipe behind an unfinished quest keeps its ingredients hidden, because working them out
    can be that quest's puzzle (*Wick and Wax*'s candle colours).
  - Wynne's herb patches are marked `secret` and stay out of the list.
  - Hesper's mould recipes show only while you have the mould.
  - **Long-press on an item** shows *Used in: …* (up to four, then "and N more"), with the same
    rules.
- Tests: 218, all passing (new: `tests/guide.test.ts`).
- Files: src/game/guide.ts (new), tests/guide.test.ts (new), src/ui/ui.ts, src/ui/style.css,
  src/data/objects.ts, src/data/items.ts, CLAUDE.md, devlog/README.md
- Audit: [audit-s10f.md](audit-s10f.md).

### 18:20 · Skill guides: one list, details under each unlock

- **Asked:** the new list repeated the unlocks. Why not show the details where each thing unlocks?
- **Changed:**
  - The guide has one *Unlocks* list again. Each unlock carries its details from the data,
    written under it: ingredients, tools, place, and the quest tag.
  - A data row joins the unlock at its level that names it (*Tan hides into leather* gets both
    tanning recipes).
  - Anything no unlock names (bandages, candles, flour) gets its own line at its level.
  - The *Mainland* or *Saltmarrow* tag now shows only on unlocks with no content in the game
    yet.
  - Fixed a wrong hand-written line: Cooking said "Trout and simple pies" at 20, but meat pies are
    level 5. It now reads "Trout", and the pie shows at 5 from the data.
- Tests: 219, all passing (new: the merged list).
- Files: src/game/guide.ts, src/ui/ui.ts, src/ui/style.css, src/data/unlocks.ts,
  tests/guide.test.ts, CLAUDE.md, devlog/README.md
- Audit: [audit-s10g.md](audit-s10g.md).

### 18:40 · Combat tab folded into Equipment; attack types and weaknesses planned for S11

- **Asked:** the Combat tab is bare, so combine it with Equipment. Are different attack styles
  and weaknesses planned? If not, add them to the plan.
- **Changed:**
  - **One tab.** Equipment is now the *Combat* tab, under the sword icon. The worn-gear grid is
    followed by the weapon's style buttons and auto-retaliate, then the bonuses.
  - The old Combat tab is gone: six tabs plus the cog, and keys F1–F6 (Skills, Quests,
    Inventory, Combat, Magic, Devotion).
  - Wren's line and the *Washed Ashore* journal point at "the Combat tab (the sword)".
  - **Plan:** the style triangle and the stab/slash/crush weaknesses were in docs/03 and docs/04,
    but never built or scheduled.
    - New docs/03 §1.2 sets out the system:
      - damage types per weapon and per fighting style
      - defence per type
      - monster weaknesses, including spell elements
      - the triangle
      - examine hints and a bestiary that fills in as you fight
      - the boss simulator kept passing
    - docs/08 adds it to system 5 and to S11, which brings Mossgrove's goblins (crush), spiders
      (slash) and wolves (stab).
- Tests: 219, all passing.
- Files: src/ui/ui.ts, src/data/dialogues.ts, src/data/quests.ts, docs/03-combat-and-gear.md,
  docs/08-mainland-phase1.md, devlog/README.md
- Audit: [audit-s10h.md](audit-s10h.md).

### 18:50 · Plan: sound

- **Asked:** add sound to the plan.
- **Found:** the plan only had music (one generated track per region, in S22) and boss cues. No
  sound effects, and no audio engine.
- **Changed (docs only):**
  - New **docs/09-sound.md**:
    - rules: all sound made in code, soft and warm, never the only cue, triggered by game events
      on the tick, iOS unlock and pausing
    - every group of sound effects
    - music
    - volume settings
    - build order
  - **docs/08:**
    - system 9 becomes *Ambience and sound*
    - S12 builds the engine and the first effects
    - every later session adds its own sounds
    - S22 keeps the music and adds ambience
  - The docs index (00) lists 08 and 09. CLAUDE.md's layout says 00–09.
- Files: docs/09-sound.md (new), docs/08-mainland-phase1.md, docs/00-overview.md, CLAUDE.md

### 19:30 · Storybook UI pass, and no empty space in the tabs

- **Asked:**
  - The tabs on desktop (inventory, equipment and the rest) had empty space: the boxes were bigger
    than what they held.
  - Make the whole UI cozier and less artificial, matching the game's look, and consistent across
    dialogue, menus, tabs and the map.
- **Changed:**
  - **Panel size from the content.**
    - `--slot` is worked out from the room under the minimap (desktop) or the full-height panel (phone).
    - The panel's width and height follow from it, so the 4 × 7 bag fills the panel edge to edge.
    - Short desktop windows get a smaller minimap rather than an overlap.
  - **Combat tab.**
    - The gear grid is 4 × 3, like the bag.
    - *Auto retaliate* is a small *Retaliate ✓* switch on the weapon's heading line.
    - All the bonuses now show without scrolling.
  - **Skills.** The grid stretches to the panel's height.
  - **Quest cards.** The Track pill became a round + / ✓, so names wrap less.
  - **Textures painted in code** (`ui/theme.ts`): a tileable paper grain and a wood grain, handed to
    CSS as `--grain` and `--wood-grain`.
  - **One look everywhere:**
    - **Frames:** every `.box` is grainy paper in a carved wood frame, with a dashed seam just inside
      and a soft aged edge.
    - **Controls:**
      - buttons are cream tiles with a wooden lip that press down, sage when on
      - slots are sunken pockets
      - section and quest cards are lighter cards on the page
    - **Text:** serif titles (panel heads, journal titles, bank title, menu titles, map title, section
      headings in small caps), and the speaker's name on a ribbon.
    - **The rest of the screen:**
      - the tab bar is a wooden shelf, with the open tab lifted and edged in gold
      - the orbs are wooden gauges with their icons, filled left to right
      - the minimap has a round wood frame
      - chat is a warm brown glass
      - the tracker matches the panels
      - dialogue options start with a gold ❧
  - Also fixed a lint warning in `guide.ts` (comma operator).
- **Checks:** `npm run check` passes (219 tests). Screenshots: desktop (all tabs, journal, bank,
  world map, dialogue), a short desktop window, phone (bag, Combat, dialogue).
- **Files:**
  - src/ui/theme.ts (new), src/ui/style.css, src/ui/ui.ts, src/main.ts, src/game/guide.ts
  - CLAUDE.md, devlog/README.md, devlog/phase-1/audit-s10i.md
- **Audit:** [audit-s10i.md](audit-s10i.md)

### 20:10 · Plan: a lived-in mainland (new S11), sessions renumbered

- **Asked:**
  - Gullwind and Brindlewick stand side by side, with two banks about ten seconds apart. Plan a
    world update for the mainland as it is now (not Saltmarrow): move Gullwind away, and give the
    land more plants and animals so it feels lived in.
  - Make it the next session, and move every later session up a number.
  - Also plan a fix for a bug: making things fails with a full bag, though the ingredients would
    free room.
- **Found:**
  - The towns were laid out on the first 176 × 128 map. When the map grew, both moved south
    together but never apart, so the planned 40-second walk had shrunk to a few seconds.
  - **The bag bug:** the make step checks for room before taking the ingredients out
    (`game/game.ts`, the `make` activity).
- **Changed (docs only):**
  - **New docs/10-living-mainland.md, the plan:**
    - The map grows 56 columns west (344 × 240), with Gullwind on the new coast.
    - The River Road runs between the towns, past the Saltings, the Old Weir, Thistledown Farm
      and a wayside lamp, with hedgerows and a carter.
    - Plants are placed by habitat.
    - A light critter system brings in animals by habitat.
    - Townsfolk get routines and speech bubbles.
    - The full-bag fix, tests, and done-when.
  - **docs/08:**
    - a decision row
    - a note on the layout
    - milestone M3c
    - the new **S11** with its done-when
    - every later session renumbered (S11–S22 → S12–S23), 23 sessions in all
  - **Same renumbering elsewhere:** docs/03 (attack types now S12), docs/09 (sound engine S13,
    music S23), a comment in `data/maps/mainland.ts`, a comment in `tests/boss.test.ts`.
  - **Indexes:** the docs index (00) lists 10, the devlog README says 23 sessions, and CLAUDE.md
    says docs 00–10.
  - The devlogs and audits keep their old session numbers (history).
- **Files:**
  - docs/10-living-mainland.md (new), docs/08-mainland-phase1.md, docs/03-combat-and-gear.md,
    docs/09-sound.md, docs/00-overview.md
  - src/data/maps/mainland.ts (comment), tests/boss.test.ts (comment)
  - CLAUDE.md, devlog/README.md
- **Audit:** [audit-s10j.md](audit-s10j.md)

### 20:40 · Playtest: boss types, self-contained raids, an honest hint for the first boss

- **Asked (playtest):**
  - The quests are good (simple, fine for the start), and Grisk is good and feels like a damage
    check.
  - Plan a variety of boss types: damage check, technical, gear check, skill check.
  - Make some raids self-contained, with every resource found inside the raid.
  - The tester couldn't beat Grisk with their setup and levels, and ran out of food (save
    supplied).
- **Found:**
  - **The save:** Attack 3, Strength 2, Defence 2, Vitality 10 (Combat 5), bronze helm, sword and
    shield, 16 shrimp.
  - **The simulator:** that setup wins 0 of 100 runs, even played perfectly. Attack, Strength and
    Defence 10 with Vitality 13 (Combat 13) wins 95 of 100 in the same gear.
  - So the fight works as designed. The hint ("Combat level 10 recommended") misled: combat level
    can come mostly from Vitality and Devotion.
- **Changed:**
  - **The hint.** *Rats in the Cellar*'s requirement now gives per-stat levels and food: "Attack,
    Strength and Defence about 10, Vitality 13 (Combat 13), food that heals well (herring, not
    shrimp)".
  - **docs/04 §3:**
    - **Boss types:** damage check, technical, gear check, skill check and endurance, each with
      its own simulator check.
    - Gear checks ask for a property, never a higher tier.
    - Every Phase 1 boss gets a main type and a second.
    - Rule: honest per-stat setups from the simulator, coloured creature levels, a warning at boss
      doors.
  - **docs/04 §4:** self-contained raid rules (worn gear and tools only, supplies gathered and made
    inside, raid-bound, levels speed things up but never lock you out). Raid I is self-contained;
    Raid II is bring-your-own.
  - **docs/08 S12:** boss types, honest setups, level colours and the boss-door warning, plus a
    done-when.
- **Files:**
  - src/data/quests.ts
  - docs/04-mobs-dungeons-bosses-raids.md, docs/08-mainland-phase1.md
  - devlog/phase-1/audit-s10k.md
- **Audit:** [audit-s10k.md](audit-s10k.md)

### 21:00 · Playtest save checked; quality-of-life items added to S11

- **Asked:**
  - A second save (the first was the wrong file).
  - Add these to the next session:
    - drop or discard all junk in the bag
    - choose which fish to cook when carrying several kinds
    - withdraw from the bank as a stack
- **Found:**
  - **The save:** Attack 8, Strength 5, Defence 5, Vitality 13, bronze helm, sword, shield and
    platelegs, militia jerkin.
  - **The simulator against Grisk:**
    - 10 shrimp or 10 sardines: 0 of 100
    - 20 shrimp: 32
    - 10 herring: 16
    - 20 herring: 87
  - Winning fights take 6–10 minutes, because Strength 5 barely dents him. That fits the new hint
    (Strength and Defence about 10, good food) and the damage-check feel.
  - **Cooking:** *Cook* on a range picks the first raw food it finds (`objectOption`, `range`).
  - **Junk:** there's a *Sell junk* in shops, but no way to drop it all.
  - **Bank:** it only gives out single items.
- **Changed (docs only):**
  - **docs/10 §5** is now *Fixes and conveniences*:
    - the full-bag making fix
    - the cooking choice, remembered
    - *Drop all junk (N)* in a junk item's menu
    - bank **bundles**: a switch beside *Take*; a bundle takes one slot, sells at the item's price,
      goes back into the bank, and can't be eaten or worn
    - tests and done-when for each
  - **docs/08 S11:** the same, in its bullets and done-when.
- **Files:** docs/10-living-mainland.md, docs/08-mainland-phase1.md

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


### 22:30 · S11a: Gullwind moved, the River Road country; biome direction

- **Asked:** "commence 11a". Partway through: take inspiration for the biomes from the UK,
  Scotland, Ireland and Wales (the base theme), Switzerland, Austria, the Australian Outback, US
  mountains and plains, and the Amazon.
- **Layout 3** (`data/maps/layout.ts`):
  - The mainland is 344 × 240.
  - `EAST_OX = 56`. `town(x, y)` now places Brindlewick (56 columns east), and a new
    `port(x, y)` places Gullwind, which didn't move.
  - The land beyond the gates is built in the old coordinates, inside `m.shifted(EAST_OX, 0, …)`.
    `NORTH_GATE` moved with it.
- **The River Road country** (`buildRiverland` in `mainland.ts`), between Gull Water and Brindlewick:
  - the lower river (`lowerRiver`), widening into the estuary
  - **the Saltings:** mudflats, tidal pools, samphire, and a boardwalk over the estuary
  - **the River Road:** about 60 tiles winding along the north bank
  - **Thistledown Farm:** farmhouse, orchard, beehives, a washing line, and a hedged sheep field
    with hay bales and a scarecrow
  - **Farmer Maud**, who sells eggs, milk and grain. Eggs fry at Cooking 3.
  - **the crossroads:** wayside lamp, milestone and bench
  - hedgerows along the road
  - **the Old Weir:** a stone sill you can cross, an eel trap, two fishing spots, a willow and a bench
- **Scenery:** 11 new sprites, all in code:
  - hedge (3 looks), apple tree (2 looks)
  - samphire, beehive, washing line, hay bale, scarecrow
  - milestone, bench, eel trap, weeping willow
- **New items:** egg, fried egg and jug of milk, with icons.
- **Lamp Roads.** The old road got two more lamps (9 in all). `OLD_LAMPS` and `OLD_CROSSING` are
  now in `port` coordinates.
  - Both routes are now about the same length (64 and 66 running ticks), so the lamps decide the
    race. `FUSE_TICKS` went from 26 to 46.
  - The test still proves the old road makes it in time, and that the main road and the
    east-lamps detour don't.
- **Saves.** `moveMainland` now runs one step per layout:
  - **2 → 3:** a player or gravestone at x ≥ 36 moves 56 columns east. Fog east of the inlet moves
    7 cells (the inlet's column is kept on both sides).
  - Lamp Roads' lamp bits are remapped to the new lamp order.
- **Quest places moved to `port`:**
  - the ferry landing
  - the signal posts, Corra's bench, Kip, Wil's slate and Wil, the frog
  - the marker labels that name Brindlewick places (now `town`)
- **Fixed:**
  - Gate signposts have their own text (`signpost_gate`) and find a verge tile. The south one
    stood on the road.
  - The Gullwind bridge signpost now names the River Road.
- **Moved to S11c:** the carter (routes), and the farm's sheep, pigs and sheepdog.
- **Docs:**
  - docs/10: §1a biome direction, and §2 marked built with what changed
  - docs/08: §1 row, §2 layout diagram and *Places at a glance*, S11a marked built, S11c gains
    the carter and the farm animals
  - CLAUDE.md: mainland layout and biome notes, the new test file
- **Memory:** biome direction.
- **Tests:**
  - tests/riverroad.test.ts (new, 6 tests): the walk, every gate reachable, the places along the
    road, no blocking scenery on roads, doors or spawns, Farmer Maud's shop
  - quests-s7: the layout 2 → 3 save test
  - brindlewick, quests-s7, quests-s10: coordinates moved to `town` / `port`, and a bigger path
    search limit
- **Checks:** `npm run check` passes (236 tests). Screenshots: the farm, the farmyard, the weir and
  the Saltings.
- **Files:**
  - src/data/maps/layout.ts, mainland.ts, brindlewick.ts
  - src/data/dialogues.ts, items.ts, npcs.ts, objects.ts, quests.ts, quests-town.ts, shops.ts
  - src/game/game.ts, save.ts
  - src/render/icons.ts, sprites.ts
  - tests/riverroad.test.ts (new), brindlewick.test.ts, quests-s7.test.ts, quests-s10.test.ts
  - docs/08-mainland-phase1.md, docs/10-living-mainland.md, CLAUDE.md, devlog/README.md
- **Audit:** [audit-s11a.md](audit-s11a.md)

### 22:50 · Plan: weapon families (rough draft)

- **Asked:** is there only one weapon per style? Add some variety to the plan, as a rough draft.
- **Changed:**
  - **docs/03 §1.3 weapon families:** dagger, sword, scimitar, mace, spear, warhammer, twin
    blades, shortbow, longbow, crossbow, sling, staff and wand, each with attack type, speed,
    hands and a quirk. Every tier adds every family. Open questions listed.
  - **docs/08:**
    - **S12:** first pieces (bronze and iron mace, scimitar and spear, a sling and a wand), and
      the spear's reach.
    - **Melee gear row:** spears and warhammers added.
- **Files:** docs/03-combat-and-gear.md, docs/08-mainland-phase1.md

### 23:30 · Polish before S11b: NPC outfits, furnished interiors, shop map icons

- **Asked:**
  1. NPCs look bland: the smith has no apron, the priest no robes. Add more colour and diversity.
  2. Interiors look bare. Make them lifelike: customers in the bar, people praying in the chapel.
  3. Every shop has the same money-bag icon on the minimap. Use icons for what each one sells.
- **Outfits:**
  - `Look.outfit` adds an apron, robe, vest, stole, belt, collar and a hat (cap, wide-brimmed,
    hood, headscarf, baker's hat, skullcap, wizard's hat). They're drawn on the map sprite and in
    the portrait, and hidden under armour.
  - `DRESS` in `data/npcs.ts` dresses 57 NPCs for their work:
    - smiths in leather aprons
    - the Lantern Order in blue robes with gold stoles
    - Tobiah and Wil in pointed hats
    - farmers in straw hats, sailors in caps and scarves, the baker in a baker's hat
    - market traders in their own colours
  - Three more skin tones (rose, olive, brown) are spread across the townsfolk.
- **Interiors:**
  - **12 new furniture sprites:** back bar (2 looks), stool, pew, candle stand, fireplace with a
    kettle, four kinds of shelves (goods, cloth, pots, candles), weapon rack, armour stand, map
    table, herb drying rack, cauldron.
  - **Every mainland building is furnished:**
    - the inns get back bars, stools and a fire
    - the chapel gets two rows of pews and candles
    - Hobb and the militia post get weapon racks and armour stands
    - the shops get shelves, Fen a map table, Wynne an herb rack, Tobiah a cauldron
    - the cottages and farmhouses get fireplaces
  - **New people:**
    - regulars in the Gilded Goose (two) and the Salt & Lantern (a sailor and a fisher), with
      short random lines
    - two worshippers in the chapel, facing the altar (new `NpcDef.face`)
  - Stone floors were left out: an `s` floor inside a building breaks how the walls are drawn.
- **Map icons:** 14 new landmark kinds, by trade:
  - general, arms, fishmonger, gems, silk, spice, bakery, chandler, farm, tavern, glyphs, herbs,
    pottery, maps
  - Each badge shows that item's icon in a gold ring; services (bank, inn, altar) stay blue.
  - The market is now four badges, one per stall.
  - Labels say what each shop buys (e.g. "Hobb's Arms & Armour · buys metal").
- **Tests:** a Lamp Roads save test's gravestone moved off Corra's new shelf. `npm run check`
  passes (236 tests).
- **Screenshots:**
  - the Gilded Goose, the chapel, Hobb's and the market
  - the world map
  - Hobb's and Aldous's portraits
- **Files:**
  - src/data/npcs.ts, dialogues.ts, objects.ts, maps/brindlewick.ts, maps/mainland.ts,
    maps/saltmarrow.ts, maps/builder.ts
  - src/game/entities.ts
  - src/render/characters.ts, sprites.ts, icons.ts
  - tests/quests-s7.test.ts, CLAUDE.md
- **Audit:** [audit-s11-polish.md](audit-s11-polish.md)

### 23:59 · Elevation: hills, valleys, cliffs and the Knoll

- **Asked:** the map is too flat. Add elevation: hills, valleys and so on. This region doesn't need
  everything.
- **Height field:**
  - `MapData.heights` holds one float per tile, built by `shapeLand` (`mainland.ts`) after the
    scenery.
  - Hills come from noise, scaled by region and blurred across borders: the towns 0.35, the
    outskirts 1.2, the wilds 1.5, Mossgrove 1.6, Copperhill 3, the bog 0.25.
  - They fade to nothing within 8 tiles of water, so rivers and coasts sit in valleys.
- **Shading:**
  - `hillShade` (`tiles.ts`) lights slopes from the north-west and darkens the far sides by up to
    30%. High ground is a touch warmer.
  - It's sampled on a 4 px world grid, so chunks still match a whole-map paint.
  - Water isn't shaded.
- **Cliffs:**
  - A new tile, `c`, blocks movement and is drawn as a rock face: a grass lip, strata, cracks,
    moss, and lit and shaded ends.
  - **Harrow Edge** runs under the old lamp road above Thistledown Farm, with ways up at
    columns 44–46 and 70–72. A road crossing it leaves a ramp.
  - The Gullwind headland steps up behind the harbour.
  - The cliffs aren't in the height field. Their step, smoothed, shaded as streaks along the foot.
- **The Knoll:** a round hill south of the lower river, with a new cairn object and a few boulders
  on top.
- **Tests:** a riverroad test checks the height field, that the cliff blocks, that the way up goes
  round by a gap, and the cairn. `npm run check` passes (237 tests).
- **Screenshots:** Harrow Edge and its gap, the Gullwind cliff, the Knoll, Copperhill and the
  world map.
- **Files:**
  - src/data/maps/builder.ts, maps/mainland.ts, objects.ts
  - src/render/tiles.ts, renderer.ts, sprites.ts
  - tests/riverroad.test.ts
  - docs/10-living-mainland.md, docs/08-mainland-phase1.md, CLAUDE.md
- **Audit:** [audit-s11-elevation.md](audit-s11-elevation.md)

### 23:59 · Plan: no dead content on the map

- **Asked:** add to the plan that nothing on the map should be dead content. Everything should be
  used in quests and lore; the cairn, for example, should tie into a quest later.
- **Changed:**
  - docs/08 §1 has a new decision row: every named place, landmark or one-off object is meant for
    a quest, lore or both. Ground cover is exempt.
  - docs/10 has a new §1b with the rule and a table of set pieces waiting for a use: the Knoll's
    cairn, Harrow Edge, the Gullwind cliff, the Old Weir's eel trap, the milestone, the scarecrow
    and sheep field, and the Saltings' boardwalk.
  - CLAUDE.md's working rules include the rule.
- **Files:** docs/08-mainland-phase1.md, docs/10-living-mainland.md, CLAUDE.md

### 23:59 · Brindlewick's wall, hedgerows for the outskirts, world-building rules

- **Asked:**
  1. The fencing round the town looks odd and is far too far out. Make it realistic: close round
     the town, with guards. If the rest of the map comes in later sessions, add that to the notes.
  2. Apply all this feedback to future areas too. The map will grow very large, and the same
     feedback shouldn't have to be given again.
- **Town wall:**
  - A new tile, `w`: dry stone with capstones and coursed faces, a shadow at the foot, and a lit
    top on north–south runs. It blocks movement.
  - `townWall` lays it close round Brindlewick: north along its row 41, and west and east down to
    the river, which guards the south.
  - The roads pass through open gateways between `gate_pier`s, stone pillars with lanterns.
  - A new NPC, the `watchman` (blue vest and cap), stands at each gateway and at the bridge, with
    a welcome line and four everyday lines.
- **The outer ring is hedgerows now:**
  - `fenceLine` takes `hedge`. The militia's barred gates and guards stay on the roads.
  - Where a road runs along the hedge, the extra gates become hedge and the tile becomes grass.
- **Lamp Roads:** the old road's route now leaves through the north gate, 2 ticks longer, so the
  fuse is 48 (was 46). The main road still loses.
- **Rules for every area:**
  - New [docs/11-world-building.md](../../docs/11-world-building.md) collects every piece of world
    feedback as a rule:
    - the land: biomes, never flat, nothing on a grid
    - borders and settlements: close town walls, natural region borders, believable temporary
      barriers
    - content: no dead content, fun quests, lived-in towns, findable shops
    - scale: one region at a time, and split the map before it outgrows one `MapData`
  - It has a checklist for every new area.
  - docs/10 §1c records the hedge as temporary: when each region is built, its stretch of hedge
    goes and the border becomes natural.
  - Also updated: docs/08 §1 (a new row, and the access row), docs/00, CLAUDE.md, and a memory
    entry for future sessions.
- **Tests:** a riverroad test for the wall, the four watchmen, the six piers, the gateways and the
  hedges. `npm run check` passes (238 tests).
- **Screenshots:** the north gateway, the west gateway, the hedge at the north gate.
- **Files:**
  - src/data/maps/builder.ts, maps/brindlewick.ts, maps/mainland.ts, npcs.ts, dialogues.ts,
    objects.ts, quests-town.ts
  - src/render/tiles.ts, renderer.ts, sprites.ts
  - tests/riverroad.test.ts
  - docs/00-overview.md, docs/08-mainland-phase1.md, docs/10-living-mainland.md,
    docs/11-world-building.md (new), CLAUDE.md
- **Audit:** [audit-s11-wall.md](audit-s11-wall.md)

### 23:59 · Walls, fences and hedges follow curves

- **Asked:** the rules say nothing is laid on a grid. Apply that to the walls, hedges and so on;
  they're all squares and sharp angles.
- **Smooth boundaries:**
  - `MapBuilder.boundary(kind, points)` lays a dry-stone wall, a post-and-rail fence or a
    hedgerow along a Catmull-Rom curve.
  - The tiles it crosses block (`w`, `x`, and the new `h` for hedges), kept 4-connected by filling
    the corner nearer the line.
  - It leaves roads open and returns them in order; `roadRun` gates only the first tiles where a
    road runs along it.
  - Its samples (under a pixel apart) go into `MapData.boundaries`.
- **`m.fence`** now makes enclosures with rounded corners and sides a little off straight: the
  graveyard, the wheat field, the chicken coop, the cow pasture, Saltmarrow's pen, and the sheep
  field (as a hedge).
- **Painting:**
  - `drawBoundaries` (`tiles.ts`) stamps each sample:
    - a wall: capstones lit from the north-west over a coursed face and a shadow
    - a fence: two rails with a post every 11 px
    - a hedge: a bumpy crown of leaf clumps with hawthorn blossom and haws, a darker side, a soft
      outline and a shadow
  - Each pixel keeps the strongest layer and is painted once. Stamps reach 16 px, and the work
    window has a 1 px border, so chunks still match a whole-map paint.
  - The per-tile fence and wall painters are gone.
- **Placement:**
  - The town wall is an uneven loop, with rounded corners and the north-east bowing out.
  - The outskirts' hedge ring is one smooth line. The old north-gate control point was in the wrong
    coordinates (56 columns east), so the line had doubled back on itself.
  - The roadside hedgerows on the River Road are curves between their gaps.
  - `fenceLine` and the `hedge` object's map uses are retired.
- **Tests:** the riverroad wall test checks the `h` tiles, that all three kinds are drawn, and the
  sample spacing. `npm run check` passes (238 tests).
- **Screenshots:**
  - the town wall's north-west and north-east curves and its north gate
  - the sheep field
  - the hedge ring at the north gate
  - the graveyard
  - Saltmarrow's pen
- **Docs:** docs/11 (the rule and the checklist), CLAUDE.md.
- **Files:**
  - src/data/maps/builder.ts, maps/mainland.ts, maps/brindlewick.ts
  - src/render/tiles.ts, renderer.ts
  - tests/riverroad.test.ts
  - docs/11-world-building.md, CLAUDE.md
- **Audit:** [audit-s11-curves.md](audit-s11-curves.md)

### 23:59 · Boundaries look hand-built, not round

- **Asked:** the point isn't to be round; it's to look naturally built and realistic.
- **Changed:**
  - `m.boundary` now runs straight from corner to corner by default. Each run wavers slightly
    sideways (hedge 0.3 tiles, fence 0.16, wall 0.1), and the waver is nil at the corners, so
    corners stay crisp. `smooth: true` keeps the old curve, for a hedge that follows a road.
  - `m.fence` makes an uneven quadrilateral: each corner off square by up to half a tile, and a
    kink outward on one side 7 tiles or longer.
  - Brindlewick's wall is a polygon of straight runs with corners at odd angles.
  - The outskirts' hedge ring runs straight between its corners, like field boundaries.
- **Rules:** docs/11 §1.1 and its checklist now say "built the way people build": no grid, no
  perfect rectangles or circles. CLAUDE.md and the memory entry match.
- **Tests:** `npm run check` passes (238 tests).
- **Screenshots** (fresh profile):
  - the town wall's north-west corner
  - Saltmarrow's pen
  - the graveyard and the wheat field
  - the sheep field
- **Files:**
  - src/data/maps/builder.ts, maps/mainland.ts
  - docs/11-world-building.md, CLAUDE.md
- **Audit:** [audit-s11-curves.md](audit-s11-curves.md), addendum

### 23:59 · Lived-in towns

- **Asked:**
  1. Make the towns feel lived in: horses, carts, tracks, mud, dirt, litter, goods, dogs and cats.
     The town ground was the same grass as the open country.
  2. During the work: more varied plants, flowers and trees, fencing, gates, lamp posts, benches.
- **Ground:**
  - `m.wearArea` builds `MapData.wear`, worn most within a few tiles of roads, cobbles and doors,
    and lightly everywhere inside the area, fading at its edges.
  - Areas: Brindlewick inside its wall, Odo's farmyard, Gullwind, Thistledown's yard.
  - The painter (`worn`) turns it into trodden yellowed grass, patches of bare earth, mud, and now
    and then a puddle with a muddy rim and a gleam of sky in the road.
  - `ruts` cuts two cartwheel grooves along every road, measured across its narrower axis inside
    the field margin.
- **Animals** (creature sprites, with short lines, no combat):
  - dogs, a ginger cat and a black cat
  - a bay horse and a dapple grey, tethered
  - Fly, Maud's sheepdog
- **New objects:**
  - street lamps and town benches
  - goods carts and hay carts, hitching rails, water troughs
  - sacks, firewood, litter, straw
  - hollyhocks (three colours), lavender, rose bushes (three colours), planters, cherry trees in
    blossom
  - field gates and garden gates
- **Fencing:**
  - A new boundary kind, `picket`, a white picket fence.
  - `m.fence` now puts an open field gate (or a garden gate for pickets) on each of its gates.
  - Odo has a cottage garden behind pickets.
- **Placement:**
  - `brindlewickLife` and `gullwindLife` dress the towns, and the farm got its share.
  - Dressing runs after the roads and the wall, with `m.prop` (never on roads, doorsteps or spawns)
    and `m.spawnNear`.
  - A street lamp on Fen's route to the north gate was dropped, to keep *Lamp Roads*' margins.
- **Tests:** a riverroad test checks the wear, every animal and prop kind, the picket fence, and
  that the animals can be reached. `npm run check` passes (239 tests).
- **Screenshots** (fresh profile):
  - the market square and the Gilded Goose (horses, rail, trough)
  - the cottages
  - Odo's garden
  - Thistledown's yard
  - Gullwind's harbour street (twice)
- **Docs:** docs/11 §1.3 and its checklist (the lived-in rule), CLAUDE.md.
- **Files:**
  - src/data/maps/builder.ts, maps/mainland.ts, npcs.ts, objects.ts, dialogues.ts
  - src/render/sprites.ts, tiles.ts
  - tests/riverroad.test.ts
  - docs/11-world-building.md, CLAUDE.md
- **Audit:** [audit-s11-town-life.md](audit-s11-town-life.md)

### 23:59 · Crisp worn ground; props composed, not scattered

- **Asked:**
  1. The mud doesn't look crisp next to the grass. The quality should be consistent.
  2. New things shouldn't look randomly placed: the beehives and what stood next to them looked
     dropped there, not part of a garden.
- **Ground** (`worn`, `tiles.ts`):
  - No more soft blends. Bare earth and mud are fixed tones, textured in 2 × 2 clumps like the
    grass, with pebbles and wet glints.
  - A one-pixel dark rim runs where they meet the grass, with tufts of grass left at the edge.
  - Trodden grass yellows in dithered steps.
  - Puddles have a crisp mud rim and a sky gleam on their upper-left edge.
- **Composition:**
  - Thistledown has a picket-fenced bee garden west of the house: three hives in a row among
    lavender, roses and hollyhocks, its gate facing the house. The yard has the hay cart with its
    sacks and straw, and firewood against the house wall.
  - In Brindlewick's market, the carrier's cart has its load (crates, sacks, a keg) stacked by the
    wheel, sacks stand by the baker's stall, and litter lies round the stalls. The loose crates in
    the middle of the square are gone.
  - On Gullwind's quay, the cart's sacks and kegs wait by its wheel.
- **Rules:**
  - docs/11 §1.1: one quality everywhere.
  - docs/11 §1.3: composed, never scattered.
  - Both are on the checklist, in CLAUDE.md and in memory.
- **Tests:** `npm run check` passes (239 tests).
- **Screenshots** (fresh profile):
  - the Goose at zoom 3, next to the grass
  - the market square
  - the farm and its bee garden
- **Files:**
  - src/render/tiles.ts
  - src/data/maps/mainland.ts
  - docs/11-world-building.md, CLAUDE.md
- **Audit:** [audit-s11-town-life.md](audit-s11-town-life.md), addendum

### Group sprites for props that stand together

- **Asked:** props close together should be one combined image. Three barrels or crates on
  neighbouring tiles look oddly spaced.
- **Changed:**
  - Three group sprites: `barrels` (three huddled together), `crates` (two with one stacked on
    top) and `goods` (crates, a keg and a sack). Each is an object that blocks one tile.
  - Every pair of barrels or crates on neighbouring tiles is now one group sprite:
    - Brindlewick: the Goose's kitchen, two shop back rooms and the market cart's load
    - Gullwind: interiors, the dock yard (two goods piles) and the quay
    - the Saltmarrow storehouse
    - the kitchen cellar
    - the Sewers
  - The farm keeps one firewood stack.
- **Rule:** docs/11 §1.3 ("groups are one image"), with a checklist item, plus CLAUDE.md and
  memory.
- **Tests:** `npm run check` passes (239 tests).
- **Screenshots:** the market square, Gullwind's dock yard and the Sewers.
- **Files:**
  - src/render/sprites.ts
  - src/data/objects.ts
  - src/data/maps/brindlewick.ts, cellar.ts, sewers.ts, mainland.ts, saltmarrow.ts
  - docs/11-world-building.md, CLAUDE.md
- **Audit:** [audit-s11-town-life.md](audit-s11-town-life.md), second addendum

### Everything that stands together is one image

- **Asked:** merge all neighbouring map objects that can't be interacted with into combined
  assets.
- **Found:** a test build listed every pair of neighbouring objects. Nearly all were the wild
  scatter on the mainland:
  - long grass beside long grass (609 pairs)
  - pebbles beside pebbles (363)
  - mixes of the two with toadstools, and with boulders, shrubs, reeds and logs
  - indoors, pews, back bars and shelves in twos
- **Scatter** (`gatherClutter`, mainland.ts, after `decorate`):
  - A boulder, shrub, reed bed or log takes the long grass, pebbles and toadstools around it in
    at its foot (`boulder+gp` and so on, drawn by `withFoot`).
  - The rest gather into clumps a little bigger than a tile, at least a tile apart: `clump_g`,
    `clump_p`, `clump_m` and the mixes, with mixed ones named "Undergrowth".
  - Clumps are flat and drawn centred on their tile (`ObjectDef.centre`).
  - 753 groups replace the pairs.
- **Furniture:**
  - Long pews (the chapel's four pairs), long back bars (the Goose and the Salt & Lantern) and
    a two-bay shelf unit (the general store).
  - They are laid with `m.wide`: the piece, plus a `_part` with no sprite on the next tile. The
    renderer centres a `wide` sprite on its run.
- **Left alone on purpose** (docs/11):
  - interactable things (trees, wheat, bushes, fishing spots)
  - different furniture against a wall (a bed by the fire, a stool by a table)
  - flower beds
  - double gates
  - sewer water
  - Gullwind's shelf beside a barrel
- **Test:** `tests/maps.test.ts` checks every map for single pieces of a kind side by side.
- **Docs:** docs/11 §1.3 and its checklist, and CLAUDE.md.
- **Tests:** `npm run check` passes (243 tests).
- **Screenshots:**
  - the chapel's long pews
  - a Copperhill slope of grass-and-pebble clumps
  - the woods
- **Files:**
  - src/data/maps/mainland.ts, builder.ts, brindlewick.ts
  - src/data/objects.ts
  - src/render/sprites.ts, renderer.ts
  - tests/maps.test.ts
  - docs/11-world-building.md, CLAUDE.md
- **Audit:** [audit-s11-town-life.md](audit-s11-town-life.md), third addendum

### Chibi animals: two legs standing, proportioned like the people

- **Asked:** the animals looked odd. When standing, show two legs instead of four, and give them
  the same proportions as the people.
- **Changed** (`sprites.ts`):
  - The dog, goat, cow and horses are redrawn chibi style: a bigger head (about as tall as the
    body), a rounder, shorter body and short, thick legs.
  - Their eyes are bigger, with a highlight (`eye`), like the people's.
  - `legs4` draws the legs:
    - Standing, the near front and back legs hide the far ones, so two show.
    - Walking, the near legs swing and the far pair steps out behind them, a shade darker.
  - The horse shrinks from 26 × 22 to 22 × 21, with a shorter, thicker neck. Its forelock sits
    between the ears, and its tether rope is a lighter tan.
  - The cats get the same big heads and eyes.
  - The chicken, gull, rat, frog and Grisk already stood on two feet and are unchanged.
- **Dev:** `?sprites=creatures` (`&kinds=` to pick some) lays out every creature standing and
  stepping, beside the player for scale.
- **Docs:** CLAUDE.md (art pipeline and the URL table), and memory.
- **Tests:** `npm run check` passes.
- **Screenshots:** the creature sheet, and the horses by the Goose.
- **Files:** src/render/sprites.ts, src/main.ts, CLAUDE.md
- **Audit:** [audit-s11-town-life.md](audit-s11-town-life.md), fourth addendum

### Chibi chicken and gull

- **Asked:** the chicken still looked odd.
- **Changed** (`sprites.ts`):
  - The chicken is redrawn chibi style: a big round head straight on a plump body, a big eye
    (`eye`), a neat three-bump comb, a small beak and wattle, a rounded tail tuft, and short legs
    with little feet.
  - The gull had the same small head and long legs, so it gets the same treatment: a bigger
    head and eye, a rounder body and shorter legs. It still flaps its wing up when walking.
- **Tests:** `npm run check` passes.
- **Screenshots:** `?sprites=creatures&kinds=chicken,gull`
- **Files:** src/render/sprites.ts
- **Audit:** [audit-s11-town-life.md](audit-s11-town-life.md), fifth addendum

### A bigger, more detailed boss

- **Asked** (mid-turn): do the boss as well. It should be more impressive, and boss sprites
  should be more detailed and bigger.
- **Changed:**
  - Rat-King Grisk is redrawn at 36 × 32 (from 24 × 20), about two tiles wide. The sprite now
    has:
    - a huge hunched body with shaggy, uneven fur and a pale belly
    - a tattered crimson cape with folds, a gold-trimmed collar and a badly sewn patch
    - a long scaly tail
    - a scarred brow and a gleaming yellow eye
    - a bitten ear and long yellow teeth
    - a bent drain-cover crown with gold-painted points and a bottle-glass gem
    - a bent iron fork carried as a sceptre in a clawed paw
  - Walking, its tail sways, its cape hem stirs and its feet step.
  - Overhead, the health bar, the wind-up and dazed cues and the speech bubble rise with a tall
    sprite (`headroom`, from `creatureSize`).
  - A creature's shadow is as wide as its sprite.
- **Dev:** `?sprites=creatures` sizes its columns to the biggest creature shown.
- **Rule:** boss sprites are big and detailed, in CLAUDE.md (Bosses) and memory.
- **Tests:** `npm run check` passes. The fight simulator is unchanged, since this is art only.
- **Screenshots:**
  - the creature sheet
  - Grisk dazed mid-fight in the Sewers, with the health bar above the crown
- **Files:** src/render/sprites.ts, renderer.ts, src/main.ts, CLAUDE.md
- **Audit:** [audit-s11-town-life.md](audit-s11-town-life.md), sixth addendum

### Grisk's attacks animated; art and animation rules for the whole game

- **Asked:**
  1. Give the boss's attacks animations as well.
  2. Make these guideline rules for the full game.
- **Boss data:**
  - Every `BossAttack` now has `anim` (required): its wind-up pose, its strike pose, and an
    impact on the struck tiles.
  - Grisk's *slam* is `raise` → `slam`, impact `quake`.
  - His *gnash* is `rear` → `bite`, impact `chomp`.
  - `bossTick` records the special that lands (`BossState.struck`) and when adds are called
    (`calledAt`). Both are for the renderer only and are not saved.
- **Grisk is drawn as a rig** (`drawRatKing(p, f, pose)`, 36 × 36 with 4 rows to rear into,
  `CREATURE_TOP`). The head, shoulders, paws, sceptre and tail move per pose, with mouth and eye
  states:
  - `raise`: tail curled high, quivering
  - `slam`: tail brought over his head onto the ground in front, dust flying
  - `rear`: reared up, claws out, sceptre raised over the shoulder, jaws chattering
  - `bite` / `melee`: jaws wide, lunging
  - `call`: sceptre held high, squealing
  - `dazed`: slumped, eyes swirling, crown knocked askew
- **Renderer:**
  - `bossPose` picks the pose:
    - the wind-up pose (quivering) for the whole wind-up
    - the strike pose for about 1.5 ticks
    - `dazed` while stunned
    - `call` after a summon
    - `melee` on an ordinary blow
  - `drawImpact` draws the landing:
    - `quake`: a shock ring, cracks and thrown dust, plus a short screen shake (`quake`)
    - `chomp`: two rows of teeth snapping shut over each struck tile, with snap lines
- **Dev:**
  - `?sprites=creatures&kinds=rat_king&poses=…` shows a boss's poses in both frames.
  - The console gains `boss land <attack>` (a landing frozen for screenshots) and `boss call`.
- **Rules:**
  - New docs/12-art-and-animation.md covers:
    - chibi proportions for everything, with two legs standing and four walking
    - big, detailed bosses
    - every attack animated (a wind-up pose, a strike pose and an impact), plus `melee`,
      `call` and `dazed`
    - readable motion
    - a checklist for each new creature or boss
  - It is linked from docs/00 and CLAUDE.md (the working rules and the Bosses notes), and saved
    in memory.
- **Tests:** `npm run check` passes. The fight simulator is unchanged, since the poses only
  change the drawing.
- **Screenshots:**
  - the pose sheet
  - in the Sewers: the slam wind-up and landing, and the gnash landing
- **Files:**
  - src/data/npcs.ts
  - src/game/entities.ts, game.ts, debug.ts
  - src/render/sprites.ts, renderer.ts
  - src/main.ts
  - docs/12-art-and-animation.md (new), docs/00-overview.md
  - CLAUDE.md
- **Audit:** [audit-s11-town-life.md](audit-s11-town-life.md), seventh addendum

### Grisk stands upright

- **Asked:**
  - Does Grisk have two sets of paws and another arm? Maybe he should be standing.
  - Are the paws at the bottom his feet?
- **Found:** yes. He was on all fours (four feet on the ground) with a fifth limb holding the
  sceptre, and a sixth when he reared.
- **Changed** (`drawRatKing`): he now stands upright like a king.
  - **Body:**
    - two big hind feet, the far one darker behind, under a haunch
    - an upright pear-shaped body with a pale belly
    - the cape hanging from gold-trimmed shoulders down his back
    - the tail trailing on the ground behind him
  - **Arms:**
    - The near arm holds the sceptre.
    - The far arm stays hidden behind him, and only reaches out, claws first, when he rears.
  - **Poses:** all of them work on the new body.
    - `raise`: the tail curls up high behind him.
    - `slam`: it comes over his head onto the ground in front.
    - `rear`: he rises onto his toes with the sceptre planted and his far paw clawing.
    - `bite`: he lunges with the sceptre forward.
    - `call`: he thrusts the sceptre skyward behind his head.
    - `dazed`: he slumps with the crown askew.
  - `CREATURE_TOP` is now 1, so the health bar sits just above the crown.
- **Rule:** docs/12 §1.2 "the anatomy adds up": count the limbs in every pose, and a creature
  that holds something stands upright. Also on the checklist, in CLAUDE.md and in memory.
- **Tests:** `npm run check` passes.
- **Screenshots:**
  - the pose sheet
  - in the Sewers: dazed, and the slam landing
- **Files:** src/render/sprites.ts, docs/12-art-and-animation.md, CLAUDE.md
- **Audit:** [audit-s11-town-life.md](audit-s11-town-life.md), eighth addendum

### Fair boss strikes; the XP bar clears the boss bar and is smaller on phones

- **Asked:**
  1. The XP bar covers Grisk's health bar, and is too big on mobile in general.
  2. The specials' hit detection feels odd: sometimes you stand on the tile when it fills and
     aren't hit, and sometimes you're hit when you shouldn't be.
- **Cause of the odd hits:**
  - On the landing tick, the player's move was processed first, and the strike then tested the
    tile the player was moving *to*.
  - On screen, at the moment the fill completes, the walk animation is only starting from the
    old tile.
  - So what was tested was one step ahead of what was seen:
    - A step queued just before the landing escaped a hit you could see land.
    - A step onto a marked tile was hit before it showed.
- **Fix** (`bossTick`):
  - The strike tests `p.px`, `p.py`: the tile held at the end of the tick before, which is what
    the screen shows as the fill completes.
  - A step taken the tick before is in time; a step still being walked is too late.
  - The simulator's skilled bot now steps out one tick earlier. It still wins over 95%.
  - A new test in `sewers.test.ts` checks both timings.
- **Top of the screen in a fight:**
  - The UI sets `#ui.bossfight` while a boss fight is on. The XP bar then sits under the boss
    bar, and XP drops move down with it.
  - The boss has no small health bar overhead; the top bar shows it.
  - Its overhead cues (MOVE!, HIT!, dazed, its speech) stay below both bars when it stands near
    the top of the view.
- **Phone XP bar:** a slim strip, 190 px wide instead of 220, with a 15 px icon, smaller text
  and a 4 px bar.
- **Rules:** docs/12 §1.4 (a hit is judged on what the screen showed; the top of the screen
  stays clear in a fight) and CLAUDE.md (Bosses).
- **Tests:** `npm run check` passes (244 tests).
- **Screenshots:**
  - phone and desktop in the slam wind-up, with the XP bar showing
  - phone XP bar outside a fight
- **Files:**
  - src/game/game.ts, bossSim.ts
  - src/render/renderer.ts
  - src/ui/ui.ts, style.css
  - tests/sewers.test.ts
  - docs/12-art-and-animation.md, CLAUDE.md
- **Audit:** [audit-s11-town-life.md](audit-s11-town-life.md), ninth addendum

### Tick dodging back, made readable; true and next tiles in boss fights

- **Asked:** bring tick dodging back, since it's part of this kind of game. Add a highlight on
  the current tile and the tile being moved to, but only in boss fights; elsewhere it's
  overkill.
- **Rule** (back to the original):
  - The strike tests the player's tile after their move on the landing tick (`p.x`, `p.y`;
    the player moves before the boss acts).
  - A step off on the landing tick dodges. A step onto a marked tile on that tick is hit.
  - The simulator's skilled bot again tick-dodges the gnash, swinging until the tick it lands.
- **Making it readable:**
  - **Telegraph** (`drawTelegraphs`): it fills over the wind-up minus one tick, so it completes
    a tick before the landing. That last tick, the dodge window, shows solid red with
    cream-white edges pulsing twice as fast.
  - **Impact:** it appears on the landing tick as before, which is when a tick dodge begins to
    walk away.
  - **True and next tiles** (`drawTrueTiles`), only while a boss fight is on:
    - a cream outline on the tile the game has the player on now
    - gold corner brackets on the tile the next tick will move them to
  - `Game.nextTile()` predicts that tile without moving the player, matching `processPlayer`:
    - a held or tapped direction, with diagonal sliding
    - or the path
    - two steps at a run
    - none while stunned
- **Console:** `boss <attack> last` starts a wind-up already in its last tick (for screenshots of
  the dodge window).
- **Tests:** `sewers.test.ts` covers four cases:
  - standing on a marked tile is hit
  - stepping off early dodges
  - stepping off on the landing tick dodges
  - stepping onto a marked tile on the landing tick is hit, with `nextTile` showing that step
- **Docs:** docs/12 §1.4 and CLAUDE.md (Bosses, console).
- **Checks:** `npm run check` passes.
- **Screenshots:**
  - desktop during the wind-up, with both markers
  - phone in the dodge window
- **Files:**
  - src/game/game.ts, bossSim.ts, debug.ts
  - src/render/renderer.ts
  - tests/sewers.test.ts
  - docs/12-art-and-animation.md, CLAUDE.md
- **Audit:** [audit-s11-town-life.md](audit-s11-town-life.md), tenth addendum


### S11b: plants by habitat

- **Asked:** start the next stage, S11b (docs/10 §3).
- **Habitats:** `decorate` sorts each tile into one habitat:
  - **shore:** within two tiles of salt water: the sea, the inlet and the estuary. That's water
    joined to the map's edge (`waterBodies`), broad, and not the river above the estuary.
  - **bank:** beside fresh water, with alders and the odd willow a step back
  - **edge:** just outside a grove
  - **wayside:** within three tiles of a road
  - **meadow:** the rest of the open ground
- **How they're placed:**
  - Still water (ponds, pools, tarns, the lake) grows lilies.
  - `PLANTS` holds each habitat's plants, with weights. Each region's `FLORA.plants` gives how
    thickly each habitat flowers.
  - Mossgrove, Copperhill and Fenwick have their own meadow lists.
- **New scenery:** about 20 kinds, two or three variants each, drawn in code.
  - **Small, walkable patches** (24 × 24, drawn centred like the clumps):
    - poppies, daisies, buttercups, cornflowers, clover, thistles, nettles
    - rosebay willowherb, ferns and bracken, bluebells
    - yellow flags, water lilies
    - marram grass, sea thrift, sea lavender, shells, driftwood
  - **Blocking:** alder, hazel, hawthorn in blossom (white or pink), elder, old stump.
  - **Bulrushes:** a third look for the reeds.
- **Drifts:** each kind is chosen by the nearest of a scatter of seed points, about 12 tiles apart
  in meadows. The patches are irregular, one kind to each: a poppy corner, a buttercup bank.
- **Spacing:**
  - A patch keeps a tile from every other object.
  - The small scatter (long grass, pebbles, toadstools) keeps clear of patches.
  - So two images never sit side by side.
- **Gardens:**
  - vegetable beds (two tiles long, three crops) in rows in Thistledown Farm's kitchen garden, in
    a plot across the lane from Wynne's and Yara's, and behind a Gullwind cottage
  - herb pots by doors in both towns
  - climbing roses on trellises between cottages
- **Changed from the plan:**
  - **No wild foxgloves.** A quest hides a foxglove among its herbs, and wild ones everywhere would
    spoil the search. Willowherb takes their place.
  - **Moss on stones** and **flower boxes** were already drawn.
  - **The duck pond** waits for the ducks in S11c.
- **Screenshot fixes:**
  - The meadow flowers were the size of the grass's own flower specks, so the flower heads were
    made bigger.
  - The ferns were faint scribbles, then blobs, and are now leaflets in pairs with gaps between.
  - The willowherb was blocky; it's now a tapering spire.
  - One climbing rose stood on the guardhouse; it moved to a cottage.
- **Drawing:** the renderer looks up only the tiles in view for objects, rather than walking all of
  them twice a frame. The mainland went from about 3,000 objects to 6,500.
- **Benchmark** (`?bench=1`, 844 × 390 at 2×, starting in the south meadows and on the River Road):
  - after: average 10.9–11.0 ms, p95 13.9–14.4 ms
  - before: average 10.7–10.8 ms, p95 14.1–14.2 ms
  - no stalls either time
- **Map build:**
  - What `decorate` costs, measured in the test runner:

    | | Time |
    |---|---|
    | Before | 38 ms |
    | First version | 173 ms |
    | Now | about 110 ms |

  - The speed-ups: a summed-area table for salt water, precomputed masks for "near water" and
    "near a road", a flat flood fill, and the drift noise only worked out when needed.
  - The map is built once, behind the fade.
- **Tests:**
  - New `tests/plants.test.ts`:
    - every plant grows, in its habitat
    - meadow flowers come in drifts: over 75% of near neighbours are the same kind
    - patches don't block
    - the new bushes keep a free tile
  - `maps.test.ts`: no two centred patches side by side, on every map.
- **Checks:** `npm run check` passes (248 tests).
- **Screenshots:** each habitat at 1280 × 720, and the shore on the phone. The pictures checked:
  - shore: poppies, sea lavender, marram and driftwood by the inlet
  - bank: lilies, irises and bulrushes at a Fenwick pool
  - edge: ferns and willowherb at a wood's edge
  - meadow: a buttercup drift
  - gardens: the farm's beds and Brindlewick's plot and herb pots
- **Files:**
  - src/data/maps/mainland.ts, src/data/objects.ts
  - src/render/sprites.ts, src/render/renderer.ts
  - tests/plants.test.ts (new), tests/maps.test.ts
  - docs/10-living-mainland.md, docs/11-world-building.md, CLAUDE.md
- **Audit:** [audit-s11b.md](audit-s11b.md)

### S11c: critters and town life, and a clean minimap

- **Asked:** start S11c (docs/10 §4). Also: the minimap doesn't need the foliage detail. Show
  buildings and other places sharply instead.
- **The minimap** is now a clean chart (`minimapChart` in `renderer.ts`, docs/10 §4.4):
  - flat tile colours: water with a lighter rim by the shore, grass, sand, roads with darker
    edges, stone, fences, hedges and walls
  - trees as round canopy dots
  - buildings drawn each frame as crisp outlined rectangles in their roof colour, with a ridge and
    a door notch
  - no small scenery
  The full-screen world map keeps the painted image.
- **Critters** (docs/10 §4.1):
  - 18 kinds in `data/critters.ts`, each drawn in `sprites.ts` (`?sprites=creatures`):
    - rabbit, butterfly, bee, sheep, pig, deer, squirrel, robin
    - duck, duckling, heron, dragonfly, crab, oystercatcher, seal, pigeon
    - the hen and frog reuse their sprites
  - **Placement:** `placeCritters` puts them by habitat with a tile of room round each (about 380
    on the mainland). Ducklings trail their mother on the water.
  - **Placed by hand:** the farm's flock, hens and hive bees; the pigs in their pen; pigeons in the
    market and on the quay; seals on Gullwind's rocks. There's a new **duck pond** with a bench,
    west of Brindlewick's wheat field.
  - **Behaviour:** `tickCritters` (`game/critters.ts`) ticks at most 40 within 22 tiles, on
    `Game.ambientRng`:
    - they wander and graze
    - rabbits and deer flee
    - birds and pigeons fly off and land elsewhere
    - squirrels dash up a tree
    - ducklings follow their mother
    - seals bark
    - one on your tile steps aside
  - **Drawing:** a smooth step, fliers lifting off their shadow, hoverers bobbing, swimmers with no
    shadow. Rabbits hop and fleeing deer bound.
  - **Examine:** from the long-press menu.
- **Things that move** (docs/10 §4.2):
  - the windmill's sails turn
  - washing flaps in uneven gusts
  - cherry trees drop petals and willows drop leaves
  - fish jump from open water in view, with rings of ripples
- **Townsfolk** (docs/10 §4.3):
  - `m.walker(npc, stops)` gives an NPC a routine of stops, waits and loads. `followRoute` walks
    it: it finds the way once a leg, steps round whoever is in the way, and mills about at each
    stop.
  - Who walks:
    - Brindlewick's six villagers go between the street, the well and market, the Goose and home
    - two dockhands carry crates along Gullwind's quay
    - new: Bess's miller's lad carries flour sacks to the baker's stall
    - new: Carter Hamm works the River Road
    - new: Old Wenlock walks down from the farm to fish the weir
  - Loads are drawn in their arms (`carried`).
  - `CHATTER` gives people a few lines, said in a bubble near the player, one at a time.
- **Fixes while building:**
  - Routines first cost 6 ms a tick: a walker that couldn't reach its stop searched again every
    tick. Now a way that runs out short of the stop counts as arriving, and a blocked walker tries
    a 300-node detour. Routines now cost about 0.1 ms a tick.
  - The miller's lad and the bridge watchman started on the same tile. The lad's mill stop moved
    to the flour sacks.
  - Three route stops were on a plant patch, a fence and a table. The new test found them; they
    moved to free tiles.
  - Ducklings started stacked on their mother and never moved apart. Now they start on the tiles
    behind her, and step aside if they share a tile.
  - Critters started on top of one another (a crab under an oystercatcher). Each now keeps a tile
    of room.
  - Every flock faced the same way. They now face mixed directions.
- **Benchmark** (`?bench=1`, 844 × 390 at 2×):

  | Start | Average | p95 | Stalls |
  |---|---|---|---|
  | River Road | 10.8–10.9 ms | 13.9–14.1 ms | 0 |
  | Brindlewick | 10.7–10.8 ms | 14.1–14.2 ms | 0 |
  | Test field | 8.8–8.9 ms | 11.6–11.8 ms | 0 |

  Before S11c, the River Road averaged 10.9–11.0 ms (p95 13.9–14.4 ms).
- **Tests:** new `tests/townlife.test.ts` (8 tests):
  - critters spawn in their habitat, and every kind turns up
  - they don't block the way
  - the budget and range are kept
  - ducklings keep up
  - the game's random numbers are untouched
  - every route leg can be walked
  - the miller's lad goes round with his sack
  - chatter comes one bubble at a time, from each speaker's own lines
- **Checks:** `npm run check` passes (256 tests).
- **Screenshots:** the duck pond, the farm's flock, a lake with ducks, a wood edge with a
  squirrel, the shore with a crab and an oystercatcher, the windmill, the washing line, a jumping
  fish, a chatter bubble, and loads carried on the quay and at the mill. The minimap was checked in
  Brindlewick and at the farm.
- **Docs:** docs/10 §4 (built, with what changed), §4.4 (new), §6; docs/11 (the clean chart, a
  town that's alive, the table, the checklist); docs/12 (the table, a critter checklist);
  CLAUDE.md.
- **Files:**
  - src/data/critters.ts (new), src/game/critters.ts (new)
  - src/data/npcs.ts, src/data/dialogues.ts
  - src/data/maps/builder.ts, src/data/maps/mainland.ts, src/data/maps/brindlewick.ts
  - src/game/game.ts, src/game/entities.ts, src/ui/input.ts
  - src/render/renderer.ts, src/render/sprites.ts
  - tests/townlife.test.ts (new)
  - docs/10-living-mainland.md, docs/11-world-building.md, docs/12-art-and-animation.md, CLAUDE.md
- **Audit:** [audit-s11c.md](audit-s11c.md)

### A street lamp out of the wheat field

- **Asked:** check a plant overlapping a gate near the mill.
- **Checked** with close-ups: the wheat field's gate, the churchyard gate and the plants beside
  the militia post. Nothing grows over any of them.
- **Found instead:** a street lamp stood inside the wheat field (town 82, 72), among the crops.
  It moved to the lane at the field's north-west corner (town 72, 71).
- **Files:** src/data/maps/mainland.ts
- **Audit:** [audit-s11c.md](audit-s11c.md), finding 8

### A hollyhock clear of the picket fence

- **Asked:** a plant overlapped a white fence.
- **Found:** in the cottage garden south of Brindlewick's river, a hollyhock stood on the row just
  inside the north picket fence (town 50, 89). The tall flowers grew up through the rails.
- **Fixed:** the hollyhock and the rose bush below it swapped places, so the hollyhock stands in
  the middle of the garden.
- **Test:** `maps.test.ts` now checks every map: no hollyhock or climbing rose stands just south of
  a wall, fence or hedge tile. It fails on the old placement.
- **Files:** src/data/maps/mainland.ts, tests/maps.test.ts
- **Audit:** [audit-s11c.md](audit-s11c.md), finding 9

### Garden plants kept off the fences

- **Asked:** the plant meant was the round one at the bottom of the bee garden's fence.
- **Found:** the bee garden's bottom row (a hollyhock, lavender and the round rose bush) stood on the
  row just inside the south picket fence, so their pictures covered its rails. Odo's cottage
  garden had the same problem along its south fence.
- **Fixed:**
  - The bee garden's bottom row moved up one, leaving a clear strip inside the fence.
  - The cottage garden was spread out: roses at the back, the hollyhock by the west fence and
    lavender in front, so nothing hides behind anything else.
- **Test:** the `maps.test.ts` check from the last entry now covers both sides, on every map.
  - A hollyhock or climbing rose never stands just south of a wall, fence or hedge.
  - No garden plant, hive or planter stands just north of one.
- **Files:** src/data/maps/mainland.ts, tests/maps.test.ts
- **Audit:** [audit-s11c.md](audit-s11c.md), finding 10

### S12a: attack types, weaknesses and weapon families

- **Asked:** start S12. Split into three sittings; this is the first, the combat core the rest
  builds on (docs/03 §1.2–1.3, docs/08 S12).
- **Attack types** (`game/combat.ts`):
  - Every hit has a type: stab, slash, crush, ranged or magic. Defences per type are
    `Bonuses.defT`, summed by `addBonuses`.
  - Weaknesses and resistances name a type or a spell element (gale, tide, stone, ember). A
    weakness meets the target's lowest defence and hits about 25% harder (at least +1); a
    resisted hit does half.
  - Maces pierce 25% of a target's positive defence. Sling stones count as crush for weaknesses.
  - `meleeDps` for balance checks.
- **Armour and the triangle:** each piece's per-type defence is worked out from what it is made of
  (`ARMOUR_PROFILES`, `data/items.ts`). Plate is good against slash and arrows, poor against
  crush and spells; leather is good against spells; robes against melee. This replaces the old
  draft's "leather is good against ranged" (noted in docs/03).
- **Weapon families** (`data/weapons.ts`, new): the kind in a weapon's icon is its family. Each
  melee family names its three styles and their hits (a sword's Lunge stabs, its Slash slashes).
  `player.style` still holds the trained skill, so saves didn't change.
- **New items:** bronze and iron mace, scimitar and spear; a sling and sling stones; a wooden wand.
  - Spears take both hands and reach two tiles in a straight line, over a clear tile.
  - Slings fire only stones and bows only arrows, with a clear message for the wrong ammo.
  - Wands cast a tick quicker for 80% of the max hit.
  - Recipes: mace (Smithing 2), scimitar (5), spear (6), wand (Fletching 3), sling (Crafting 3).
    Hobb sells the metal pieces, Gus the sling and stones.
- **Spells:** Stone Bolt (9) and Ember Bolt (13), already listed in the Magic guide, are built with
  icons; every spell has an element.
- **Creatures:** all 11 that fight got a type of hit, a weakness where it fits (goblins crush,
  gulls ranged, the glittering rat crush and resisting slash, Grisk crush) and an examine hint.
- **Interface:**
  - The Combat tab heads its style row with the hit type and family ("Crush · mace") and names the
    worn weapon's own styles (Pound, Smash, Block).
  - Defence shows a star when it varies by type, with the breakdown in its tooltip.
  - The gear comparison shows "vs Crush" chips where a piece defends differently, and a spear's
    reach.
  - Fixed while there: speed changes in the comparison showed "+0s" (rounded to whole seconds).
- **Art:** icons for the mace, scimitar, spear, sling, stones, wand and the two new bolts;
  held-weapon overlays for each new family in both views; a grey stone projectile. Checked in
  close-up screenshots.
- **Simulator:** loadouts can name a style. Grisk with a bronze mace is won as surely and sooner
  than with a sword; the existing checks are unchanged (100% skilled with iron and bronze, 0%
  careless).
- **Tests:** `tests/combat-types.test.ts` (new, 16): per-type defences, armour profiles, the
  comparison, weaknesses, elements, hints, a mace clearly beating a sword on goblins and a sword
  beating a mace on the planned forest spider, families close on a foe with no weakness, styles
  per family, spear reach, sling ammo and stones, wand speed, the Grisk mace run.
- **Files:**
  - src/game/combat.ts, src/game/game.ts, src/game/gear.ts, src/game/bossSim.ts, src/game/entities.ts
  - src/data/weapons.ts (new), src/data/items.ts, src/data/npcs.ts, src/data/magic.ts,
    src/data/recipes.ts, src/data/shops.ts, src/data/unlocks.ts
  - src/render/icons.ts, src/render/sprites.ts, src/render/renderer.ts, src/ui/ui.ts
  - tests/combat-types.test.ts (new), tests/game.test.ts
  - docs/03-combat-and-gear.md, docs/04-mobs-dungeons-bosses-raids.md, docs/08-mainland-phase1.md, CLAUDE.md
- **Audit:** [audit-s12a.md](audit-s12a.md)

### S12a: our own arms, not a borrowed list

- **Asked:** don't just copy RuneScape; add unique, period-appropriate weaponry.
- **Types of hit** are now **point, edge and blunt** (with ranged and magic), in place of stab,
  slash and crush, everywhere: combat, armour profiles, creatures, the Combat tab, the comparison
  chips, docs.
- **Weapons** drawn from the British Isles' own arms, each with a mechanic of its own:
  - **Falchion** (bronze, iron), replacing the scimitar: a heavy cleaver of a sword. All edge,
    higher max hit, lower accuracy.
  - **Flail** (bronze, iron), replacing the mace: the threshing flail, its swinging head going
    round a guard. Ignores 25% of positive defence. Made with a bar and a log.
  - **Bill** (bronze, iron), replacing the spear: the hedger's billhook on a long haft. Both hands,
    reaches two tiles in a straight line.
  - **Quarterstaff** (new; ash from Fletching 5, iron-shod from Hobb): both hands, some Defence of
    its own, and one melee hit in five against you lands at half.
  - **Shepherd's sling** (the sling, renamed); stones land blunt.
  - **Rowan rod**, replacing the wooden wand: a log bound with redberries (rowan, the old charm
    against ill luck). Quicker, weaker spells.
- **Style names** come from old English fencing terms, e.g. the sword's Thrust, Downright and
  Guardant; the flail's Thresh, Overhand and Wheel; the bill's Push, Hook and Brace; fists Jab,
  Haymaker and Guard. A test fails if any style takes the old borrowed names.
- **The plan for later families** (docs/03 §1.3) swaps twin blades for the poleaxe and keeps the
  longbow, crossbow and warhammer, all period arms.
- **Art:** new icons for the falchion, flail, bill, quarterstaff and rowan rod; held versions of
  each (the flail's swingle hangs from its chain). The Combat tab pills were tightened so
  "Downright" and "Guardant" fit, on the smallest phone too.
- **Fixed while there:** splicing the overlays had left an empty duplicate branch, so the sling
  wasn't drawn in hand (caught by the linter).
- **Saved** as a standing rule: CLAUDE.md, docs/03 and the project memory.
- **Files:**
  - src/data/weapons.ts, src/data/items.ts, src/data/npcs.ts, src/data/recipes.ts,
    src/data/shops.ts, src/data/unlocks.ts
  - src/game/combat.ts, src/game/game.ts, src/game/gear.ts, src/game/bossSim.ts
  - src/render/icons.ts, src/render/sprites.ts, src/ui/ui.ts, src/ui/style.css
  - tests/combat-types.test.ts, tests/game.test.ts
  - docs/03, 04, 07, 08 and 09, CLAUDE.md
- **Audit:** [audit-s12a-arms.md](audit-s12a-arms.md)
