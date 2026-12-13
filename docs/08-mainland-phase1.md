# The Mainland: Phase 1 build plan

This is the build plan for the first mainland area: the five early regions you reach on Old Tamsin's
ferry. It turns the outlines in [01-world-and-map.md](01-world-and-map.md),
[04-mobs-dungeons-bosses-raids.md](04-mobs-dungeons-bosses-raids.md) and [05-quests.md](05-quests.md)
into something we can build in order. Where this plan changes those documents, section 1 says so.

**Goal:** 8–12 hours of play after Saltmarrow. It should take a fresh character from combat level ~5
to ~40 and its skills from ~5 to ~35, and end with the first Shard (Old Gnarl) and the Bogmother.

---

## 1. Decisions that change the older docs

The tutorial island has grown beyond what the docs describe. These changes keep the plan consistent
with what is already built:

| Topic | Old plan | New plan | Why |
|---|---|---|---|
| Devotion | Unlocks in main chapter 3 | Available from Saltmarrow (already built). Chapter 3 instead unlocks the **chapel altar** (+50% bone XP) and the level 25 blessing **Protect Item** early | Sister Maren already teaches it |
| Saltmarrow exit | "Repair a boat" | Old Tamsin's ferry, available once *Washed Ashore* is done | Already built that way |
| Economy | Shops in the outline, no rules | Full selling rules, saturation pricing and junk selling ([section 7](#7-economy)); a pedlar on Saltmarrow so selling starts before the mainland | Nowhere to sell items yet |
| Tabs | Spells and blessings in Combat | Separate Magic and Devotion tabs, Settings moved to a cog ([section 8](#8-interface-growth-more-tabs)) | Room for Phase 1 spells and blessings |
| Hedge wizard "Pip" (*Spellbound*) | Pip in Gullwind | Rename him **Tobiah**; Pip is now Saltmarrow's banker | Avoids two Pips |
| *The Unfinished Map* | Unlocks the world map | The world map already exists. The mainland's world map is **fogged** where you haven't been (8-tile cells, saved). The quest sends you to **8 places you can reach now** (Gullwind and Brindlewick), and Fen then charts the whole mainland: no fog, and the badges of the regions beyond the gates | Keeps the quest worth doing; the other hubs don't exist yet |
| Skills in Phase 1 | 14 | All 22 already exist. Foraging, Agility and Thieving get light mainland content; Alchemy, Inscription, Hunting, Slaying and Farming wait for Phase 2 (their guides already say so) | Matches the game |
| Gear tiers | 8 smithable tiers up to Emberforged at 70, plus boss uniques | **9 smithable tiers** worn at 1, 10, 20 … 80 (Smithing bands end at 99) and **9 drop-only tiers** at 15, 25 … 95. Every dungeon and boss can be beaten with the tier below the one it drops. Combat favours technique over gear ([03 · 1.1 and 3](03-combat-and-gear.md#3-gear-tiers)). Phase 1 adds Warbone, Rootwoven and Mirewrought | Asked for 2026-12-13 |
| Dungeons and bosses | 5 dungeons and 3 bosses in Phase 1; one list of dungeons and bosses for the whole game | **A dungeon per style per drop tier** (27 in all) and **a boss per style per milestone** (60, 70, 80, 90, 99: 15 in all) ([04 · 0](04-mobs-dungeons-bosses-raids.md#0-content-matrix-a-dungeon-per-style-a-boss-per-milestone-decided-2026-12-13)). Phase 1 has 9 dungeons: Goblin Warren, Sewers and *Lighthouse Undercroft* (tier 1); Old Quarry Depths, Gnarlroot Hollow and *Wisp Hollows* (tier 2); *Kobold Warrens*, *Smugglers' Tunnel* and the Mire (tier 3). This adds S18 and S19 | Asked for 2026-12-13 |
| Shard sets | Not planned | **7 Shard sets**, one per Shard boss, very rare (1/64–1/96 per kill, from pieces you don't have yet), 4 pieces each, dropping in the Path variant chosen at that Shard ([03 · 3](03-combat-and-gear.md#shard-sets-7-very-rare-from-the-shard-bosses)). Phase 1 adds **Thornheart** (Shard I, Old Gnarl) | Asked for 2026-12-13 |
| Gullwind's access | One big map, all reachable | Gullwind sits on a headland cut off by **Gull Water**, a tidal inlet. The bridge east to Brindlewick was washed out until S6 (now open); the other regions sit behind Brindlewick's **fence**, with closed gates on the roads north, east and south, until their sessions | Lets the mainland map grow one region per session |
| Gullwind services | Shops only | Gullwind also has a **bank chest** (in the harbourmaster's office) and a **range** (in the Salt & Lantern), so fishing there works before Brindlewick exists | Playable on its own (M1) |
| Ferry fare | 10 coins for the return trip | First crossing free (Wren pays); every later crossing 10 coins each way, but free to go back for a gravestone on the far side | Respawn stayed on Saltmarrow until S6 |
| Respawn | Brindlewick | You respawn on Saltmarrow until you first walk into Brindlewick; from then on at Brindlewick's chapel. **Gravedigger Moss** fetches a gravestone from anywhere for max(10, 5% of its value) coins, paid from the bag, then the bank; the items go to the bank | A new player who dies on the ferry's far side isn't sent somewhere they've never been |
| First boss's tier | Grisk drops Warbone (the Sewers are the tier 1 ranged dungeon) | Until Warbone exists (S13), Grisk drops **iron** helm and platelegs as stand-ins. The simulator checks him against iron (the tier below Warbone) and, stricter, bronze. The careless check reruns with Warbone in S13 | Warbone pieces aren't designed yet |
| Map size | One 176 × 128 map | **288 × 240**: the towns are a small part of it. Gullwind and Brindlewick keep their layout, 64 rows further south (`TOWN_OY`, `data/maps/layout.ts`; old saves are moved on load). Brindlewick is ringed by **outskirts** (meadows, copses, a stream, south meadows to the Sunscar border) inside its fence, with gates north, east and south. Beyond them the regions are wild ground, with trees, rocks and water from noise, until their sessions | Playtest 2026-12-14: the towns were most of the map and the land looked laid out by hand |
| Glyphs | From Inscription (Phase 2) | Sold in Gullwind once *Spellbound* is done; Sister Maren stays the free fallback | Magic needs a supply before Inscription exists |

---

## 2. Layout

The mainland slice is **one 288 × 240 tile map** (Saltmarrow is 64 × 48). Dungeons and building
interiors that need their own space are separate small maps. The towns are built in their own
coordinates and shifted `TOWN_OY` = 64 rows south (`town(x, y)` in `data/maps/layout.ts`).

```
 x→ 0      40      80      120     160     200     240    287
 y  ~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~
 0  ~~~~~~~~~~  ♣♣ lake ♣♣♣♣ ≈ spring ═══════════╗  ▲▲▲▲▲  ~~~
 40 ~~~~~~~~  ♣♣ MOSSGROVE WOODS ♣ ≈ ♣♣♣♣♣♣    ▲ COPPERHILL ▲ ~
    ~~~~~~~  ♣♣♣♣♣♣♣♣♣ ║ ♣♣♣♣♣♣♣ ≈ ♣♣♣♣♣      ▲  ore ▲ tarn  ~
 86 ~~~~~~~ ─ fence ─ gate ─ fence ─ ≈ ─ fence ┐     ▲▲▲▲▲    ~
100 ~ light   outskirts  ║ outskirts ≈ copses │  wilds  ║     ~
    ~ GULLWIND ═ bridge ═ BRINDLEWICK ═══ ≈ ═ gate ═════╝     ~
126 ~ PORT ⛵  Gull     market · chapel     ≈  │    ║          ~
    ~ docks   Water  ≈≈≈≈ river ≈≈≈≈≈≈≈≈≈≈≈≈≈≈≈│≈≈  ║ ≈≈≈≈     ~
150 ~ cove           farms · Sewers ⌂          │    ║  ░ ░  ░  ~
    ~ ~ ~            south meadows · pond      │  FENWICK BOG ░~
200 ~ ~ ~ ~              ║                     │ ░ pools ░ ░  ~
    ~ ~ ~ ~ ~ ~ ~ ~ ~ ─ gate ─ (Sunscar road)  ┘  ░  ░       ~
239 ~~~~~~~~~~~~~~~~~~~ isthmus ~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~
    ⌂ = dungeon entrance (own map)  ═ ║ = road  ≈ = water
```

- **Roads** link every hub. Walking from Gullwind to Brindlewick takes about 40 seconds; from
  Brindlewick to Copperhill or Fenwick about 60 seconds.
- **The river** runs west to east through Brindlewick into the bog. Its two bridges are choke points.
  A stepping-stone crossing (Agility 10) cuts across it.
- **Danger rises to the east and north**, as in the world doc. Gullwind and Brindlewick are safe;
  the edges of Mossgrove are combat 5–15; Copperhill is 10–20 with bandits on the road at 18;
  Fenwick is 25–40.
- **The Sunscar border** in the south is a closed gate with a guard ("the caravan isn't running").
  It hooks Phase 2.

### Places at a glance

| Region | Centre (x,y) | Size | Band | Feeling |
|---|---|---|---|---|
| Gullwind Port | (16, 126) | 30 × 70 | 1–20 | Gulls, ropes, wet planks, the sea always in view |
| Brindlewick | (64, 126) | 50 × 70 | 1–15 | Warm market village: thatch, gardens, river mill |
| Brindlewick outskirts | (100, 160) | 110 × 140, inside the fence | 1–10 | Meadows, birch copses, a stream, ponds |
| Mossgrove Woods | (92, 52) | 120 × 80 | 5–40 | Deep green, dappled light, mossy giants |
| Copperhill | (226, 70) | 110 × 90 | 10–30 | Dusty terraces, cart tracks, ore glinting in rock |
| Fenwick Bog | (224, 192) | 110 × 90 | 25–45 | Mist, reeds, still water, lantern-lit paths |

---

## 3. Regions

Each region meets the density checklist in the world doc: at least one resource cluster, a named
NPC with real dialogue, and a monster group or safe point of interest every chunk, plus at least one
secret.

### 3.1 Gullwind Port (arrival)

**Purpose:** first impressions, and the fishing and crafting town. Teaches **shops** and **selling**.

- **Arrival:** the ferry pier, with Old Tamsin docking.
- **Places:** harbourmaster's office, fishmonger, the *Salt & Lantern* tavern, crafting shop (thread,
  needles, moulds), docks with fishing spots, Tobiah's crooked tower, a lighthouse that is still
  dark (story hook).
- **Resources:**
  - fishing spots: shrimp and sardine (net); herring 10 and trout 20 (rod and bait); lobster pots
    after *Tall Tales*
  - driftwood trees on the cliffs (normal logs)
- **Monsters:** dock rats (2), seagulls (3, steal food off the ground), smugglers (20, ranged) in
  the cove.
- **NPCs (about 12):**

  | NPC | Role |
  |---|---|
  | Harbourmaster Nell | Gives *Cargo of Secrets* |
  | Sailor Brannick | Gives *Tall Tales* |
  | Hedge wizard Tobiah | Gives *Spellbound*; runs the glyph shop |
  | Fishmonger Marisol | Shop: buys fish, sells bait and rods |
  | Tavern keeper Dunn | Rumours (hints for every early quest) |
  | Dockhands ×4 | Pickpocket targets (Thieving 5) |
  | Gull-feeding child | Easter egg: feed the gulls 10 times for a feather hat |

- **Secret:** the smugglers' tunnel from the cove to Mossgrove, an Agility shortcut opened by
  *Cargo of Secrets*.
- **Built in S5:**
  - the quay, ferry pier and fishing pier
  - the harbourmaster's office (bank chest), the *Salt & Lantern* (range) and Tobiah's tower
  - Marisol's fish stall and Corra's chandlery
  - the south breakwater (lobsters), the brook mouth (trout) and the dark lighthouse
  - NPCs: Nell, Brannick, Tobiah, Marisol, Dunn, Corra, 4 dockhands (Thieving 5), Poppy and two
    locals; Tobiah and Nell have only dialogue until their quests (S17, S18)
  - monsters: 3 dock rats and 5 seagulls
  - **Not yet:** the gull-feeding easter egg (M9), seagulls stealing food, and the smugglers' cove

### 3.2 Brindlewick (main hub)

**Purpose:** home base and respawn point. Everything a player needs at least once.

- **Places:**
  - market square with 4 stalls
  - bank, general store, Hobb's Arms & Armour
  - Lantern Order chapel (altar for Devotion)
  - inn (*The Gilded Goose*)
  - smithy (furnace and anvil), kitchen range
  - windmill, graveyard, farms, sewer grate
- **Resources:** river fishing (trout and salmon 30 with a fly rod), oak trees around the farms,
  cows (hides for Crafting), chickens, wheat (flour for Cooking pies).
- **Monsters:** none in town. On the farm edges: cows (2), chickens (1), farm rats (2). The Sewers
  are under town.
- **NPCs (about 25):**

  | NPC | Role |
  |---|---|
  | Brother Aldous | Main story chapters 2–3 |
  | Miller Bess | Gives *Flour Power* |
  | Innkeeper Pell | Gives *Rats in the Cellar* |
  | Farmer Odo | Gives *A Hen's Tale* |
  | Smith Hobb | Gives *Hammer Time*; runs the armour shop |
  | Herbalist Wynne | Gives *Toil and Trouble* |
  | Gravedigger Moss | Gives *Ghosts of Brindlewick* |
  | Potter Yara | Gives *Clay & Kiln* |
  | Cartographer Fen | Gives *The Unfinished Map* |
  | Militia sergeant Cord | Gives *Warchief's Toll* |
  | Banker | |
  | General-store keeper | |
  | Stall-holders ×4 | Thieving stalls (Thieving 5–20) |
  | Townsfolk ×8 | Rotating gossip that changes as quests finish |

- **Secret:** a loose stone in the chapel crypt holds a Lantern Order journal page (lore, plus a
  later quest key).
- **Built in S6:**
  - on the mainland map, east of Gull Water across the rebuilt bridge
  - the market square (4 stalls and a well), the bank (banker Tilda), the *Gilded Goose* (range),
    the general store, Fen's map shop, the chapel (altar), Hobb's, the forge yard (furnace and
    anvil), the militia post, cottages
  - the graveyard and Moss, the sewer grate (closed until S8), the windmill and wheat field (wheat
    is Foraging), Odo's farm with a tanning rack, the chicken coop and the cow pasture
  - river fishing: Bait for trout, or **Lure** with a fly rod and feathers for salmon (30)
  - NPCs: Aldous, Bess, Pell, Odo, Hobb, Wynne, Moss, Yara, Fen, Cord, Tilda, Gus, 4 stall-holders,
    6 townsfolk (gossip that changes with finished quests) and 2 gate guards. The quest givers have
    only dialogue until S7.
  - monsters: cows, chickens and farm rats on the farm edges
  - a fence round the town; the roads north (Mossgrove) and east (Copperhill, Fenwick) end at
    closed, guarded gates until those regions are built

### 3.3 Mossgrove Woods

**Purpose:** the woodcutting and fletching heartland, and the first real combat zone. Ends with
the first Shard.

- **Places:**
  - woodcutters' camp (axe shop, log-to-plank service)
  - Ranger Ilsa's lodge (bow shop after *Lost in the Woods*)
  - the Elder Stump (a big landmark)
  - Goblin Warren entrance
  - spider glade
  - wolf ridge (north)
  - a stream with a waterfall
- **Resources:** normal, oak and willow (30) trees; trout and salmon in the stream; mushroom and
  herb patches (Foraging 10–20).
- **Monsters:**

  | Monster | Level | Notes |
  |---|---|---|
  | Goblin | 5 | |
  | Forest spider | 8 | Drops spider silk for Crafting |
  | Wolf | 12 | |
  | Thornling | 14 | Weak to fire (hint for Ember Bolt) |
  | Goblin archer | 10 | Ranged, inside the Warren |

- **NPCs:** Ranger Ilsa, Woodcutter Garth (missing at first), a goblin deserter called Nikk (part
  of a *Warchief's Toll* choice), and the camp cook.
- **Dungeons:** Goblin Warren (boss Skarg) and Gnarlroot Hollow (boss Old Gnarl, Shard I).

### 3.4 Copperhill & the Old Quarry

**Purpose:** the mining and smithing climb from iron to steel to cobalt. The first story choice
with real consequences (*The Copper Crisis*).

- **Places:**
  - terraced mining village
  - the best early forge cluster: 2 furnaces, 3 anvils, and a "Deepforge gate" that stays sealed
  - kobold mine
  - Old Quarry rim
  - bandit camp on the east road
- **Resources:**

  | Ore | Mining level | Smelts into |
  |---|---|---|
  | Copper and tin | 1 | Bronze |
  | Clay | 5 | |
  | Iron | 15 | Iron (1 ore per bar, 50% fail below Smithing 30) |
  | Silver | 20 | |
  | Coal | 30 | Steel: 1 iron + 2 coal |
  | Gem rocks | 35 | |
  | Cobalt (in the Quarry Depths) | 40 | Cobalt: 1 cobalt + 4 coal |

- **Monsters:** kobolds (11), rock beetles (15, high defence, "use crush"), bandits (18) on the road.
- **NPCs:** Foreman Duggan (*The Copper Crisis*), Thane Brumli (Phase 2 hook), a kobold envoy called
  Snik, an ore merchant (buys ore and bars), and miners ×5.
- **Dungeon:** Old Quarry Depths (10–30). Its collapse puzzle reveals the Deepforge gate (sealed until
  Phase 2).

### 3.5 Fenwick Bog

**Purpose:** the first dangerous place, with poison, dim light, magic-only enemies and the
Bogmother.

- **Places:**
  - a sinking village of stilt houses (Fenwick)
  - the hag's hut
  - lantern posts that push back the mist
  - the Mire entrance
- **Resources:** marsh herbs (Foraging 25); eels (Fishing 30, needs an eel trap); bog iron
  (Mining 15, a cheaper source of iron).
- **Monsters:**

  | Monster | Level | Notes |
  |---|---|---|
  | Bog toad | 26 | Ranged, poison |
  | Marsh hag | 32 | Ranged |
  | Drowned dead | 35 | |
  | Will-o'-wisp | 38 | Magic only: melee and arrows pass through |

- **New mechanics:**
  - **Poison:** damage over time, cured by antipoison from *Toil and Trouble*.
  - **Mist:** reduces how far you can see, unless you light lantern posts with a tinderbox.
- **Dungeon:** Bogmother's Mire (28–45, boss the Bogmother).

---

## 4. Quests

The 17 early side quests and main chapters 2–3 from [05-quests.md](05-quests.md), in a suggested
order. Every quest gives a permanent unlock, and requirements form a ladder.

| # | Quest | Where | Requirements | Teaches / unlocks | Branch → gear |
|---|---|---|---|---|---|
| 1 | *The Unfinished Map* | Brindlewick (Fen) | — | Visit 8 places in Gullwind and Brindlewick; Fen charts the mainland (no fog, every region's badge) | — |
| 2 | **The Lantern's Call** (ch.2) | Brindlewick (Aldous) | Washed Ashore | Main story; chapel services (praying at the chapel altar heals fully) | — |
| 3 | *Flour Power* | Brindlewick | Cooking 5 | Windmill; pies (multi-bite food) | — |
| 4 | *Rats in the Cellar* | Brindlewick | — | Brindlewick Sewers; Rat-King Grisk | — |
| 5 | *A Hen's Tale* | Brindlewick | — | Running joke; chicken mask | — |
| 6 | *Tall Tales* | Gullwind | Fishing 10 | Lobster pots; rod fishing | — |
| 7 | *Spellbound* | Gullwind (Tobiah) | Magic 10 | Bind spell; **glyph shop** | — |
| 8 | *Lost in the Woods* | Mossgrove (Ilsa) | — | Ranger's lodge shop; oak bows | — |
| 9 | *Clay & Kiln* | Brindlewick (Yara) | Crafting 10 | Pottery; jugs for Cooking | — |
| 10 | *The Copper Crisis* | Copperhill | Mining 10 | Mine access | Miners → Hobb's steel discount · Kobolds → Kobold Warrens, mine-bombs |
| 11 | *Hammer Time* | Brindlewick (Hobb) | Smithing 15 | Anvil "make X" amounts | — |
| 12 | *Ghosts of Brindlewick* | Brindlewick | — | Ghost-speak amulet | — |
| 13 | *Cargo of Secrets* | Gullwind (Nell) | Thieving 10 | Smugglers' tunnel | Turn in → Crown rep · Join → black-market contact |
| 14 | *Warchief's Toll* | Brindlewick militia | Combat 20 | Goblin Warren; **Skarg** | Kill → Skarg's Cleaver · Depose → Nikk's Shiv, Warren trading post |
| 15 | *Wolf at the Door* | Mossgrove (Ilsa) | Ranged 20, #8 | Ranger boots (+run energy) | — |
| 16 | **Roots of Rot** (ch.3) | Brindlewick → Mossgrove | Ch.2, Woodcutting 20 | Gnarlroot Hollow; **Old Gnarl**; Shard I; chapel altar | Path choice → Shard variant and Gnarl's bow variant |
| 17 | *Toil and Trouble* | Brindlewick (Wynne) | Cooking 20 | Antipoison; Fenwick map | Kill → accuracy charm · Bargain → *Hagbound Charm*, Bogmother one phase shorter |
| 18 | *The Lighthouse Keeper* | Saltmarrow (Wren) | Ch.2 | Lighthouse teleport; late-game hook | — |
| 19 | *The Bogmother* | Lantern Order | Combat 35, Ch.3 | Bogmother's Mire; **Ward from Ranged** scroll | — |

**Pacing target:** quests 1–9 in the first 2–3 hours (combat 5–15). Quests 10–15 in hours 3–7
(combat 15–28). Quests 16–19 in hours 7–12 (combat 28–40).

---

## 5. Gear, items and resources to add

| Area | New content |
|---|---|
| Melee gear | Iron (10), steel (20) and cobalt (30) daggers, swords, scimitars and maces. The armour sets already exist; they need smithing recipes and drops |
| Ranged | Oak shortbow (Fletching 20 / Ranged 20), willow shortbow (35/30); iron and steel arrows; studded leather (Crafting 30) |
| Magic | Stone Bolt (9), Ember Bolt (13), Bind (20); stone and ember glyphs; apprentice robes (Magic 10) |
| Boss uniques | Skarg's Cleaver or Nikk's Shiv; Old Gnarl's bow (path variants); Hagbound Charm; Bogmother's veil (magic defence) |
| Drop-only tiers | **Warbone** (15), **Rootwoven** (25) and **Mirewrought** (35). Each has 3 style dungeons; each dungeon drops its own style's pieces, with a technique effect. None can be made |
| Food | Herring (5 HP), trout (7), salmon (9), lobster (12), pies (2 bites × 6), stews |
| Resources | Iron, coal, silver, clay, gems; willow logs; cowhide, spider silk; mushrooms and marsh herbs |
| Tools | Fishing rod, fly rod, bait, feathers (shop), eel trap, tinderbox, iron/steel axes and pickaxes (faster gathering) |

---

## 6. Systems to build first

The mainland needs these before content work starts. They are listed in build order.

1. **Several maps and moving between them.**
   - Each map has an id. The save stores the current map, and each map keeps its own depleted
     rocks and dead NPCs.
   - Transitions: ferry dialogue, dungeon stairs, building doors.
   - A short fade between maps.
2. **Chunked ground rendering.**
   - Today the whole map is pre-rendered into two big images. A 176 × 128 map at that size would
     take about 60 MB of image memory, which is too much for an iPhone.
   - Instead, render 32 × 32-tile chunks only when they come into view, and keep a small cache.
   - The world map and minimap use a separate small image, built once.
3. **Shops and the economy.** See [section 7](#7-economy). Buy and sell screens, saturation
   pricing, junk marking, the value pass.
4. **Gathering tools by tier.** Better axes and pickaxes speed up gathering (the `power` field
   already exists). Add rods and bait as fishing methods per spot.
5. **Smarter monsters.**
   - Ranged and magic attackers, poison, magic-only immunity.
   - A "wander area" instead of only a spawn radius.
   - Packs that come together (goblin alarm gongs).
6. **Bosses.** A small framework for phases, telegraphed attacks (a tile flashes, then is hit) and
   mid-fight dialogue lines.
7. **Respawn and travel.** Respawn point in Brindlewick, a home teleport spell (20-minute cooldown)
   and charter routes as later stubs.
8. **Quest helpers.** Item-and-count steps ("bring 5 X"), "talk to N people", and visit-a-place
   triggers (needed for *The Unfinished Map*).
9. **Ambience.** Region names shown when you enter a region, and a music system with one
   procedurally generated calm track per region. All sound is generated in code, like the art.

---

## 7. Economy

**Why:** there is nowhere to sell anything yet. Burnt food, rat tails, spare bronze gear and surplus
logs pile up in the bank with no use. Phase 1 adds shops in every hub, so everything you gather or
make has a price, and coins become how you speed up progress (better tools, bait, glyphs, services).

Every item already has a `value` (its base price, in `src/data/items.ts`). The economy builds on that.

### 7.1 Selling rules

| Rule | Detail |
|---|---|
| **General stores** | Buy anything tradeable for **40%** of its value. Sell their own stock for 100–130% |
| **Specialist shops** | Buy only their own category (fish, ore and bars, metal gear, bows, glyphs and so on), for **60%** of value. That rewards walking to the right shop |
| **Saturation** | Each copy a shop holds above its normal stock lowers its buy price by 4%, down to a floor of 10% of value. Stock drifts back toward normal by 1 unit every 50 ticks (30 s). Dumping 500 logs in one go pays less than spreading them out, but small sales are never punished. The sell screen shows the price falling as you sell |
| **Can't be sold** | New flag `tradeable: false` for quest items and story keys. Boss uniques sell for 10% (as in [06](06-systems-and-economy.md)), so the chase stays personal |
| **Teacher tools** | Saltmarrow teachers only replace a tool you don't own anywhere (bag, bank or worn), so free tools can't be sold for profit |
| **Rounding** | Prices are whole coins, minimum 1, except items worth 0 (burnt food), which shops take for nothing to clear your bag |
| **Reputation** | Story choices change prices: *The Copper Crisis* (miners) gives 15% off at Hobb's; *Cargo of Secrets* (join) opens a black market; *Warchief's Toll* (depose) opens the Warren trading post |

### 7.2 Making selling quick

- **Shop screen:** a modal like the bank, with **Buy** and **Sell** tabs in the shared panel style.
  - Sell lists your bag with each item's price at this shop. Items the shop won't take are greyed out.
  - Amounts are 1 / 5 / 10 / All, as in the bank, and long-press lets you pick a number.
- **Junk:** long-press any item and choose **Mark as junk**. Every shop then shows a
  **Sell junk (N items · X coins)** button. Junk marks are saved per item type.
- **Shortcut:** using an item on a shopkeeper sells it.
- **Price info:** examine text and the bank's value view show "General store X · Specialist Y".
- **Safety:** a confirm prompt appears before selling anything worth 500+ coins, or anything you're
  wearing a tier of.
- **Built in S1:** the shop screen, junk marks (a ✗ on the slot), Sell junk, item-on-shopkeeper
  selling (sales of 500+ coins open the shop to confirm instead), the 500-coin confirm and examine
  prices ("shops pay G–S", or "can't be sold"). Shops charge 3% more per copy below normal stock.
  **Still to do:** a typed amount on long-press (S1 offers 1 / 5 / 10 / All), the "wearing a tier
  of" confirm, and prices in the bank's value view.

### 7.3 Shops in Phase 1

| Shop | Where | Buys (rate) | Sells | Arrives in |
|---|---|---|---|---|
| **Juno the Pedlar** | Saltmarrow village green | Anything (general, 40%) | Bronze tools, feathers, shrimp, a fishing net | **Session 1**, before the mainland |
| Fishmonger Marisol | Gullwind | Fish, raw or cooked (60%) | Rods, fly rod, bait, nets; eel trap later | **S5** (nets, rods, bait, raw shrimp and sardines) |
| Corra's chandlery (crafting) | Gullwind | Hides, leather, silk, gems (60%) | Thread, needles, moulds, cape dyes | **S5** (thread, needles, knives, hammers, leather, feathers) |
| Salt & Lantern tavern | Gullwind | — (no Sell tab) | Food, ale | **S5** (ale, shrimp, herring, trout) |
| General store | Brindlewick | Anything (40%) | Tools, tinderbox, buckets, jugs | **S6** |
| Hobb's Arms & Armour | Brindlewick | Metal weapons and armour (60%) | Bronze to steel gear | **S6** |
| Market stalls ×4 (baker, silk, gem, spice) | Brindlewick | Their own goods (60%) | Their own goods. Getting caught stealing from a stall means that stall won't trade with you for 2 minutes | **S6** |
| Woodcutters' camp | Mossgrove | Logs and planks (60%) | Iron and steel axes; turns logs into planks for a fee | S9 |
| Ranger Ilsa's lodge | Mossgrove | Bows, arrows, feathers, pelts (60%) | Oak and willow bows, arrows (after *Lost in the Woods*) | S10 |
| Ore merchant | Copperhill | Ore and bars (60%) | Pickaxes; coal at a premium | S11 |
| Tobiah's glyphs | Gullwind | Glyphs (60%) | Gale, tide, stone and ember glyphs (after *Spellbound*) | S17 |
| Black market (branch) | Smugglers' cove | Stolen goods (80%) | Lockpicks, smuggled oddities | S17 |
| Warren trading post (branch) | Goblin Warren | Bones at 3× (goblins love them) | Goblin trinkets | S13 |
| Stilt-house trader | Fenwick | Marsh herbs, eels (60%) | Antipoison, lantern oil | S15 |

### 7.4 Coin sources and sinks

- **Coins come from:**
  - selling goods: processing always adds value (bars are worth more than their ore, cooked food
    more than raw, arrows more than shafts plus tips), so artisan skills are a real money path
  - monster coin drops, scaled by level (rats 1–5, goblins 5–15, bandits 20–60, Fenwick 40–120)
  - quest rewards and Thieving
- **Coins go to:**
  - **Tools and gear:** iron and steel axes and pickaxes, rods, bows, armour. This is the main early
    sink.
  - **Consumables:** bait, feathers, glyphs, lantern oil, pie ingredients.
  - **Services:** turning logs into planks, the return ferry to Saltmarrow (10 coins after the first
    trip), and a gravestone retrieval fee at the respawn point that scales with item value.
  - **Cosmetics:** cape dyes, and the feather hat made cheaper.
- **Pacing target:**
  - about 1–2k coins an hour in hours 0–3
  - about 4–6k an hour in hours 3–7
  - about 8–12k an hour in hours 7–12
  - Each next tool upgrade should cost about 30–60 minutes of earnings at the level it needs.

### 7.5 Value pass

Before any shops open, go over every item's `value` against one ladder:
- raw resource < processed < finished item
- metal tiers: bronze ×1, iron ×3, steel ×8, cobalt ×20
- food: value roughly follows HP healed
- the tests check the ladder (for example, a bar is worth at least as much as its ores)

The **Trading Post** in Highmoor, with drifting market prices, comes in Phase 2.

---

## 8. Interface growth: more tabs

The tab bar holds 6 tabs today. Combat carries styles, spells and blessings together, and Phase 1
adds 3 new spells and more blessings, so Combat would overflow.

**New tab layout:**

| Order | Tab | Contents |
|---|---|---|
| F1 | Combat | Styles, auto-retaliate, the Weapon Art (special) bar (Phase 2) |
| F2 | Skills | (unchanged) |
| F3 | Quests | (unchanged) |
| F4 | Inventory | (unchanged) |
| F5 | Equipment | (unchanged) |
| F6 | **Magic** (new) | A spell grid: icon, level, glyph cost and how many casts your glyphs allow. Locked spells are faded and show their level. Tap to autocast. Teleports go here too (home teleport in S8) |
| F7 | **Devotion** (new) | A blessing grid: drain rate and level. A points bar along the top. Quick-toggle favourites. The Devotion orb opens this tab |
| F8 | **Journal** (new, later) | A hub with sub-tabs for content that's used less often: Collection log, Music, region diaries (Phase 4), Slaying task (Phase 2) |

- **Settings** moves off the bar to a small cog button by the minimap, which frees a slot.
- **A cap of 8 tabs on the bar.** Anything new after that goes into the Journal hub.
- **Phone:** the right-hand column gets 7–8 slots. Tab size already scales with screen height
  (`--tab`), but the formula divides by 6; it becomes 8. At 390 px tall that keeps tabs about 38 px,
  so nothing moves.
- **Desktop:** the bottom bar has room for 8 tabs.
- **Built in S2:** Combat holds styles and auto-retaliate only.
  - **Magic** shows spell tiles with glyph cost and casts left.
  - **Devotion** shows a points bar with the drain rate, and blessing tiles with a long-press
    "favourite" option.
  - A Favourites toggle switches favourite blessings together. Long-pressing the Devotion orb does
    the same, and tapping the orb opens the tab.
  - The Settings cog sits on the minimap: bottom right on desktop, top left on phones. Keys are
    F1–F7, and phone tabs size for 8 slots.

---

## 9. Build order (milestones)

Each milestone is playable from a fresh save.

| Milestone | Contents | Playable result |
|---|---|---|
| **M0: Saltmarrow economy** | Shops, junk selling, value pass, Juno the Pedlar; Magic and Devotion tabs | Sell your junk, buy tools, cleaner tabs |
| **M1: Ferry & Gullwind** | Systems 1–2; Gullwind map, its NPCs and shops; *Tall Tales* | Sail over, fish, sell, buy a rod |
| **M2: Brindlewick hub** | Brindlewick, farms, chapel, smithy; *The Lantern's Call*, *Flour Power*, *A Hen's Tale*, *The Unfinished Map*; respawn point | A home base with 4 quests |
| **M3: Sewers** | First dungeon map; Rat-King Grisk; *Rats in the Cellar*; system 6 basics | First dungeon and mini-boss |
| **M4: Mossgrove** | Woods, monsters, lodge; *Lost in the Woods*, *Wolf at the Door*; oak and willow, oak bows | The woodcutting/fletching loop and real combat |
| **M5: Copperhill** | Village, mines, iron/coal/steel, Old Quarry Depths; *The Copper Crisis*, *Hammer Time* | The smithing climb to steel; first branching choice |
| **M6: Goblin Warren** | Warren dungeon, Skarg, alarm gongs; *Warchief's Toll* (both branches) | First real boss and gear branch |
| **M7: Gnarlroot & Shard I** | *Roots of Rot*, Old Gnarl, path choice, Shard I | The story's first big payoff |
| **M8: Fenwick Bog** | Bog, poison, mist, wisps, Mire, the Bogmother; *Toil and Trouble*, *The Bogmother* | The end of Phase 1 |
| **M9: Polish** | *Spellbound*, *Clay & Kiln*, *Ghosts*, *Cargo of Secrets*, *The Lighthouse Keeper*; balance pass, music | Phase 1 complete: 8–12 hours |

---

## 10. Development sessions

The milestones split into **20 sessions**. Each one is about one sitting and ends with something you
can play.

**Every session ends with:**
- type-check, tests and build all passing
- screenshots on phone and desktop
- an entry in the [Phase 1 devlog](../devlog/phase-1/devlog.md)
- an audit of only what changed (`npm run audit:scope`), written up as `devlog/phase-1/audit-s<N>.md`
- a suggested commit point

The economy and the new tabs come first, so they can be played on Saltmarrow before any mainland
work starts.

| Session | Milestone | Theme |
|---|---|---|
| S1–S2 | M0 (Saltmarrow) | Economy core, new tabs |
| S3–S5 | M1 | Several maps, chunked rendering, Gullwind |
| S6–S7 | M2 | Brindlewick |
| S8 | M3 | Sewers and the boss framework |
| S9–S10 | M4 | Mossgrove |
| S11–S12 | M5 | Copperhill |
| S13 | M6 | Goblin Warren |
| S14 | M7 | Gnarlroot and Shard I |
| S15–S16 | M8 | Fenwick Bog |
| S17–S20 | M9 | Remaining quests, the four new style dungeons, balance, music |

### S1 · Economy core + Saltmarrow pedlar
- **Data and logic:**
  - New `src/data/shops.ts` (shop definitions: kind, which categories it buys, buy and sell rates,
    base stock).
  - Reuse the item categories in `src/data/items.ts` (`itemCategory`), which the bank already uses,
    for what each shop buys.
  - In `game.ts`: `buy()` and `sell()`, per-shop stock with saturation pricing, and a restock drift
    on the tick.
  - Add shop stock and junk marks to the save, with defaults for older saves.
  - Add the `tradeable` flag; teachers only replace tools you don't own.
- **Value pass** over all 47 items, plus a ladder test.
- **Shop screen** (Buy / Sell tabs, 1 / 5 / 10 / All), "Mark as junk", "Sell junk", item-on-shopkeeper
  selling, and price lines on examine.
- **Juno the Pedlar** on the village green, with dialogue and a map badge.
- **Done when:** on Saltmarrow you can sell burnt food, rat tails and spare logs, and buy feathers and
  tools. Tests cover the price maths, saturation, restock, untradeable items and the save round-trip.

### S2 · Magic and Devotion tabs
- Move spells out of the Combat tab into a **Magic** tab with a spell grid, showing casts left from
  your glyphs.
- Move blessings into a **Devotion** tab with a blessing grid and a points bar. The orb opens it.
- Settings moves to a cog by the minimap. Tab sizes are recalculated for 8 slots on phone.
  Keyboard shortcuts F1–F7.
- **Done when:** with 7 tabs, nothing overlaps on iPhone SE, standard or Pro Max in landscape, and
  the Combat tab is styles only.

### S3 · Several maps and moving between them (system 1)
- Map ids in the world state, with the current map saved and each map keeping its own state.
- Transitions for doors, stairs and the ferry, with a fade.
- Save format change: older saves load into Saltmarrow.
- A small test map to prove it works.
- **Done when:** you can walk into a test cellar and back, and save and load on either side.
- **Built:**
  - The kitchen trapdoor on Saltmarrow leads to a dark *Kitchen cellar*, lit like a lantern, with a
    ladder back up and two rats.
  - Links are `object` (use it) or `step` (walk onto it), with a short fade.
  - Each map keeps its own state.
  - The save stores the map; older saves, unknown maps and bad positions load on Saltmarrow.
  - A gravestone stays on the map where you died, and you respawn at home.
  - The ferry and building interiors reuse the same links when their maps arrive (S5).

### S4 · Chunked ground rendering (system 2)
- Draw the ground in 32 × 32-tile chunks only when they come into view, with an LRU cache. The world
  map and minimap get their own small image.
- Measure memory and frame time on a 176 × 128 test map.
- **Done when:** a mainland-sized empty map scrolls smoothly in the iPhone screenshot setup, with
  image memory under about 15 MB.
- **Built 2026-12-13.**
  - `render/ground.ts` keeps the chunk cache: 10 MB, with chunks near the view always kept. Chunks
    are painted in background slices of about 3 ms.
  - The map image fills in as chunks are painted.
  - The test map is `testfield`, and `?bench=1` runs the benchmark.
  - Measured on the test field at 844×390, 2×, in software rendering:
    - no paint stalls while running across the map
    - frames average 8.9 ms, p95 11.8 ms
    - 11.4 MB of images (10 MB of chunks, 1.4 MB for the map)
    - about 80–95 ms of painting per chunk, spread over frames

### S5 · Ferry and Gullwind Port → **M1**
- Old Tamsin's ferry. The Gullwind map, with about 12 NPCs, the tavern and docks.
- Fishmonger and crafting shop (the first specialist rates).
- Rods and bait as fishing methods; herring and trout.
- *Tall Tales*, and lobster pots as its reward.
- **Done when:** you can sail over, fish, sell fish to Marisol for more than the pedlar pays, buy a
  rod, and finish *Tall Tales*.
- **Built 2026-12-13.**
  - The `mainland` map (176 × 128). Gullwind is built in full on its headland ([3.1](#31-gullwind-port-arrival)).
  - Old Tamsin sails both ways from Saltmarrow's dock and Gullwind's ferry pier.
  - Fishing spots can offer several methods (`methods` on an object): the harbour spots take a
    **Net** (shrimp, sardines) or **Bait** (herring, 10). The brook mouth gives trout (20), and the
    breakwater rocks give lobster with a pot (40). Rods are tools; each catch uses one bait.
  - New items: herring, trout and lobster (raw and cooked), fishing rod, bait, lobster pot, thread and
    ale. Shops can buy by specialist trade (`trade: 'fish' | 'craft'` on items).
  - *Tall Tales* runs: Brannick's bet (3 herring), Dunn, the pot on the breakwater, then a lobster pot.
  - Quest markers carry the map they belong to.

### S6 · Brindlewick map and services
- The hub map: bank, chapel altar, smithy, kitchen range, mill, farms.
- General store, Hobb's, and the 4 market stalls. Stalls are also Thieving targets and refuse to
  trade with you for a while if you're caught.
- Respawn point moves here, with the gravestone retrieval fee (the first coin sink).
- Townsfolk gossip.
- **Done when:** Brindlewick works as a home base, and dying on the mainland respawns you there.
- **Built 2026-12-13.**
  - Brindlewick on the mainland map ([3.2](#32-brindlewick-main-hub)); the Gullwind bridge is open.
  - Walking into town (`homeArea` on the map) moves your respawn point to the chapel for good.
  - Moss fetches a gravestone for a fee (the first coin sink); see [section 1](#1-decisions-that-change-the-older-docs).
  - Stalls: *Steal-from* (Thieving 5/10/15/20) or *Trade*. Success is 60% at the level, +1% per
    level above, up to 95%. Caught: a 3-tick stun, and that stall won't trade for 200 ticks
    (2 minutes). Bans aren't saved.
  - The chapel altar works like Saltmarrow's shrine (bones on the altar).
  - New items: salmon, beef, bread, cake, grain, fly rod, tinderbox, bucket, jug, cowhide, silk,
    spice, sapphire, emerald. Cowhide tans to leather at the rack.
  - Shops can also buy by trade `metal`, `bakery`, `silk`, `gems` and `spice`.

### S7 · Brindlewick quests and quest helpers (system 8) → **M2**
- Quest steps for "bring N of X", "talk to N people" and "visit a place".
- *The Lantern's Call* (ch. 2), *Flour Power* (pies), *A Hen's Tale*, *The Unfinished Map* (fog
  reveal on the world map).
- **Done when:** all 4 quests can be completed from a fresh save, with tracker and journal support.
- **Built 2026-12-13.**
  - **Quest helpers:** a quest stage can declare a task (`tasks` in `quests.ts`): *visit* places
    (ticked off when you come within a few tiles), *talk* to people (counted when the talk ends),
    or *bring* items (handed in through dialogue with `g.handIn`). The tracker shows a progress line
    ("Grain 3/6", "Places 5/8"), the journal a checklist, and the map marks every place still to
    visit.
  - ***The Lantern's Call*:** Aldous reads your mark; ask Bess, Odo and Wynne about the wilting
    crops; take a grey stalk from the top of the wheat field; bring it to Aldous; offer bones at the
    chapel altar; the flame leans north to Mossgrove. Reward: 2 Renown, Devotion XP, coins, and the
    altar heals you when you pray.
  - ***Flour Power*** (Cooking 5): hammer the windmill's brake free, bring Bess 6 grain, bake a
    meat pie (flour on raw beef, then a range) and bring it to her. The windmill grinds grain into
    flour afterwards. A meat pie takes two bites (`food.becomes`).
  - ***A Hen's Tale*:** find Duchess in the graveyard, bring Wynne 5 feathers and a bone for a
    hen-speak charm, hear out Lord Bertram Quill, tell Odo. Reward: a chicken mask (a head item with
    its own look) and the charm, with which Duchess always has something to say.
  - ***The Unfinished Map*:** the fog and the 8 places in [section 1](#1-decisions-that-change-the-older-docs).

### S8 · Sewers and the boss framework (system 6) → **M3**
- The first dungeon map. A boss framework with phases, telegraphed tiles and lines spoken mid-fight.
- Rat-King Grisk. *Rats in the Cellar*.
- Home teleport added to the Magic tab (system 7).
- The **fight simulator** for headless tests: a skilled bot wearing the tier below must win at least
  95% of seeded runs, and a careless bot that ignores the mechanics must lose most runs
  ([03 · 1.1](03-combat-and-gear.md#11-combat-favours-technique-over-gear-decided-2026-12-13)).
  Interruptible wind-ups and attacks that deal a share of max HP become framework features.
- **Done when:** Grisk can be beaten with readable telegraphs, both simulator checks pass for him,
  and the quest unlocks the sewer shortcut.
- **Built 2026-12-13.**
  - **The Sewers:** reached by a trapdoor in the Gilded Goose. Pell's cellar (giant rats), a tunnel
    beside the channel, a valve that lifts the sluice gate (a second wheel beyond it), the rat runs
    (sewer rats; a pipe squeeze at Agility 5 drops into them), the antechamber and Grisk's lair. The
    rungs from the antechamber to the town grate open with the quest.
  - **Boss framework:** `boss` on an NPC lists specials and phases. Specials wind up for a few ticks
    over marked tiles (*area*: around you, *reach*: around the boss) and deal a share of max HP.
    Interruptible ones are broken by any damaging hit, which stuns the boss. Phases start at an HP
    share, with a shout and adds that don't respawn. Leaving or dying resets the fight. On screen: a
    boss bar, HIT! / MOVE! cues and speech bubbles.
  - **Rat-King Grisk:** slam (3×3 around you, 30% of max HP) and gnash (all around him, 40%,
    interruptible). At half HP he calls two sewer rats.
  - ***Rats in the Cellar*** (Pell): 4 cellar rats, find the lair, beat Grisk, tell Pell. Reward:
    2 Renown, 300 coins, Strength and Vitality XP, the grate shortcut.
  - **Lantern's Return** in the Magic tab: home to your respawn point, 20-minute cooldown, not
    mid-fight.
  - **Fight simulator** (`game/bossSim.ts`, `tests/boss.test.ts`): skilled bot 100/100 in iron and
    in bronze (about 4.4 minutes); careless bot 0/100 in iron.

### S9 · Smarter monsters (system 5) + Mossgrove map
- Ranged and magic attackers, wander areas, packs.
- The woods map: camp, lodge, Elder Stump, spider glade, wolf ridge.
- Goblins, spiders, wolves and thornlings.
- Woodcutters' camp shop and the log-to-plank service.
- **Done when:** fighting through Mossgrove at combat 5–15 feels fair, and monsters keep to their
  areas.

### S10 · Mossgrove quests and tool tiers (system 4) → **M4**
- Iron and steel axes and pickaxes speed up gathering. Oak and willow trees.
- Oak and willow shortbows, iron and steel arrows.
- *Lost in the Woods* (opens Ilsa's shop), *Wolf at the Door*.
- **Done when:** the woodcutting → fletching → selling loop pays for the next axe in about 30–60
  minutes.

### S11 · Copperhill and the smithing climb
- The village map, the forge cluster, the kobold mine.
- Iron, coal, silver, clay and gems. Recipes for iron, steel and cobalt weapons and armour, on the
  Smithing bands from [03 · 3](03-combat-and-gear.md#3-gear-tiers) (iron 12–23, steel 23–34, cobalt 34–45).
- Ore merchant. Kobolds and rock beetles. Bandits on the east road.
- **Done when:** you can smith steel gear, and selling bars beats selling ore.

### S12 · Old Quarry Depths and the first branch → **M5**
- The quarry dungeon with its collapse puzzle and the sealed Deepforge gate.
- *The Copper Crisis*, with both branches. The miners branch gives the discount at Hobb's.
- *Hammer Time* ("make X" amounts at the anvil).
- **Done when:** both branches can be finished, and their consequences show (a price change, or
  access to the Kobold Warrens).

### S13 · Goblin Warren and Skarg → **M6**
- The Warren map, goblin archers and alarm gongs.
- Skarg, *Warchief's Toll*, with both branches: Skarg's Cleaver, or Nikk's Shiv plus the Warren
  trading post.
- The **Warbone** tier drops from the war-band and Skarg.
- **Done when:** the first real boss can be beaten in iron gear (simulator), and each branch gives
  a different weapon.

### S14 · Gnarlroot Hollow and Shard I → **M7**
- Gnarlroot dungeon, Old Gnarl, *Roots of Rot* (ch. 3).
- The Path choice UI, Shard I, the variants of Gnarl's bow, the chapel altar reward.
- The **Rootwoven** tier drops in the Hollow.
- The **Thornheart** Shard set (helm, body, legs, gloves) in its three Path variants. It drops only on
  repeat kills: 1/64, from pieces you don't have yet, with bad-luck protection.
- **Done when:** each Path choice is saved and decides which bow and Thornheart variants drop, and
  Old Gnarl passes the simulator in steel gear.

### S15 · Fenwick Bog mechanics
- The bog map and stilt village. Poison and antipoison.
- Mist that lantern posts push back. Wisps that only magic can hurt.
- Bog toads, marsh hags, the drowned dead. Eel traps and bog iron.
- The stilt-house trader. *Toil and Trouble*, with both branches.
- **Done when:** the bog is dangerous but readable, and antipoison can be bought or made.

### S16 · The Mire and the Bogmother → **M8**
- The Mire dungeon. The Bogmother fight (one phase shorter with the *Hagbound Charm*).
- *The Bogmother* quest, with the Ward from Ranged scroll.
- The **Mirewrought** tier drops in the Mire.
- **Done when:** the Phase 1 story arc can be completed from start to finish, and the Bogmother
  passes the simulator in cobalt gear.

### S17 · Remaining quests and branch shops
- *Spellbound* (Bind, Tobiah's glyph shop), *Clay & Kiln*, *Ghosts of Brindlewick*.
- *Cargo of Secrets* and *The Lighthouse Keeper* move to S18, with their dungeons.
- The Journal hub tab, with the Collection log.
- **Done when:** all 19 quests are in, and every shop in section 7.3 exists.

### S18 · Lighthouse Undercroft and Smugglers' Tunnel (style dungeons)
- *Lighthouse Undercroft*: the tier 1 **magic** dungeon, under Gullwind's lighthouse, with the
  Gullwind cliffs zone. Comes with *The Lighthouse Keeper*.
- *Smugglers' Tunnel*: the tier 3 **ranged** dungeon, with the Gullwind coves zone. Comes with
  *Cargo of Secrets* (black market).
- Each gets a dungeon boss, and its style's Warbone or Mirewrought pieces.
- **Done when:** both dungeons pass the fight simulator with the tier below, and drop only their
  own style's pieces.

### S19 · Wisp Hollows and Kobold Warrens (style dungeons)
- *Wisp Hollows*: the tier 2 **magic** dungeon, on the edge of Fenwick.
- *Kobold Warrens*: the tier 3 **melee** dungeon, behind the Copperhill mine (the miners' branch of
  *The Copper Crisis* opens it).
- Old Quarry Depths gets its dungeon boss, *Foreman Brask*, as the tier 2 melee dungeon.
- **Done when:** all 9 Phase 1 style dungeons exist, and each passes the simulator.

### S20 · Balance, ambience, full playthrough → **M9**
- Region name banners. Procedurally generated music, one calm track per region.
- An economy and XP balance pass against the coin-per-hour targets, and a combat pass: tier gaps of
  about 8–10%, and every Phase 1 boss rechecked with the simulator.
- A full fresh-save playthrough using the console speed-ups, then fixes.
- **Done when:** Phase 1 is complete (8–12 hours), and the docs and devlog are updated.

---

## 11. Open questions for playtesting

- Is Saltmarrow's pace right? If it feels long, the mainland can start with a lighter teaching
  touch. If it feels thin, Gullwind could get a second "welcome" quest.
- Should the mainland be **one big map** (seamless, but needs chunked rendering) or **one map per
  region**, joined at the road edges (simpler, but with loading points)? This plan assumes one big
  map with dungeons separate. Per-region maps are the fallback if phone performance suffers.
- How hard should the jump be? This plan has bandits (18) on the Copperhill road as the first
  "you're not ready" wall.
