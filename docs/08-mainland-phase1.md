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
| Product vision | A fixed original RPG | An original offline RPG with optional, safely validated player creation and AI assistance as an overarching future feature ([14](14-player-creation.md)) | Player feedback 2026-12-16; preserve the canonical world and unmodified play |
| Devotion | Unlocks in main chapter 3 | Available from Saltmarrow (already built). Chapter 3 instead unlocks the **chapel altar** (+50% bone XP) and the level 25 blessing **Protect Item** early | Sister Maren already teaches it |
| Saltmarrow exit | "Repair a boat" | Old Tamsin's ferry, available once *Washed Ashore* is done | Already built that way |
| Economy | Shops in the outline, no rules | Full selling rules, saturation pricing and junk selling ([section 7](#7-economy)); a pedlar on Saltmarrow so selling starts before the mainland | Nowhere to sell items yet |
| Tabs | Spells and blessings in Combat | Separate Magic and Devotion tabs, Settings moved to a cog ([section 8](#8-interface-growth-more-tabs)) | Room for Phase 1 spells and blessings |
| Hedge wizard "Pip" (*Spellbound*) | Pip in Gullwind | Rename him **Tobiah**; Pip is now Saltmarrow's banker | Avoids two Pips |
| *The Unfinished Map* | Unlocks the world map | The world map already exists. The mainland's world map is **fogged** where you haven't been (8-tile cells, saved). The quest sends you to **8 places you can reach now** (Gullwind and Brindlewick), and Fen then charts the whole mainland: no fog, and the badges of the regions beyond the gates | Keeps the quest worth doing; the other hubs don't exist yet |
| Skills in Phase 1 | 14 | All 22 already exist, and **all 22 get a real training loop in Phase 1** (levelled content to about 40; S20–S21). Foraging, Agility, Thieving, Hunting, Farming, Alchemy, Inscription and Slaying move in from the old Phase 2 | Asked for 2026-12-17: Phase 1 builds systems, skills and gameplay |
| Phase 1's purpose | An 8–12 hour early game, content included | **The core game, 80–90% built, balanced and tested** ([00 §5](00-overview.md#5-development-phases)): systems, all 22 skills and gameplay, up to the Bogmother and Shard I. Content volume (the remaining tier quests, the four extra style dungeons, the Trading Post) moves to Phase 2's backfill, and each later phase is one area plus its content | Asked for 2026-12-17 |
| Scale of the game | 17 regions, 130 quests, 2 raids | **18 regions** (the mainland is region 1; each later region is 2–5 times bigger), **400 quests** (150 main, 250 side), **75 bosses** (50 mini, 25 main) plus at least 10 Moons-style dungeons and 10 raids, solo with optional companions ([00 §6](00-overview.md#6-content-targets-full-game)) | Asked for 2026-12-17 |
| Gear tiers | 8 smithable tiers up to Emberforged at 70, plus boss uniques | **9 smithable tiers** worn at 1, 10, 20 … 80 (Smithing bands end at 99) and **9 drop-only tiers** at 15, 25 … 95. Every dungeon and boss can be beaten with the tier below the one it drops. Combat favours technique over gear ([03 · 1.1 and 3](03-combat-and-gear.md#3-gear-tiers)). Phase 1 adds Warbone, Rootwoven and Mirewrought | Asked for 2026-12-13 |
| Dungeons and bosses | 5 dungeons and 3 bosses in Phase 1; one list of dungeons and bosses for the whole game | **A dungeon per style per drop tier** (27 in all) and **a boss per style per milestone** (60, 70, 80, 90, 99: 15 in all) ([04 · 0](04-mobs-dungeons-bosses-raids.md#0-content-matrix-a-dungeon-per-style-a-boss-per-milestone-decided-2026-12-13)). Phase 1 has 9 dungeons: Goblin Warren, Sewers and *Lighthouse Undercroft* (tier 1); Old Quarry Depths, Gnarlroot Hollow and *Wisp Hollows* (tier 2); *Kobold Warrens*, *Smugglers' Tunnel* and the Mire (tier 3). This adds S21 and S22 | Asked for 2026-12-13 |
| Shard sets | Not planned | **7 Shard sets**, one per Shard boss, very rare (1/64–1/96 per kill, from pieces you don't have yet), 4 pieces each, dropping in the Path variant chosen at that Shard ([03 · 3](03-combat-and-gear.md#shard-sets-7-very-rare-from-the-shard-bosses)). Phase 1 adds **Thornheart** (Shard I, Old Gnarl) | Asked for 2026-12-13 |
| Gullwind's access | One big map, all reachable | Gullwind sits on a headland cut off by **Gull Water**, a tidal inlet. The bridge east to Brindlewick was washed out until S6 (now open); the other regions sit behind the outskirts' **hedgerows**, with the militia's barred gates on the roads north, east and south, until their sessions. Brindlewick itself has a close dry-stone wall with open, watched gateways (10 §1c) | Lets the mainland map grow one region per session |
| Gullwind services | Shops only | Gullwind also has a **bank chest** (in the harbourmaster's office) and a **range** (in the Salt & Lantern), so fishing there works before Brindlewick exists | Playable on its own (M1) |
| Ferry fare | 10 coins for the return trip | First crossing free (Wren pays); every later crossing 10 coins each way, but free to go back for a gravestone on the far side | Respawn stayed on Saltmarrow until S6 |
| Respawn | Brindlewick | You respawn on Saltmarrow until you first walk into Brindlewick; from then on at Brindlewick's chapel. **Gravedigger Moss** fetches a gravestone from anywhere for max(10, 5% of its value) coins, paid from the bag, then the bank; the items go to the bank | A new player who dies on the ferry's far side isn't sent somewhere they've never been |
| First boss's tier | Grisk drops Warbone (the Sewers are the tier 1 ranged dungeon) | Until Warbone exists (S16), Grisk drops **iron** helm and platelegs as stand-ins. The simulator checks him against iron (the tier below Warbone) and, stricter, bronze. The careless check reruns with Warbone in S14 | Warbone pieces aren't designed yet |
| Lore and quests | The *Starfall Chronicle* backstory; ~19 Phase 1 quests | **New lore** ([lore/](lore/README.md), spoilers): magic went quiet in the Hush, 412 years ago. **14 skill trees** of 8 quests each, chained by difficulty ([05](05-quests.md)), main chapters gated by tree tiers, and best-in-slot gear in some slots from quests. Phase 1 builds main chapters 3–5, tiers 1–3 and 6 side quests ([section 4](#4-quests)) | Asked for 2026-12-14: deeper quest trees, every skill with a tree, harder as they go |
| Map size | One 176 × 128 map | **288 × 240**: the towns are a small part of it. Gullwind and Brindlewick keep their layout, 64 rows further south (`TOWN_OY`, `data/maps/layout.ts`; old saves are moved on load). Brindlewick is ringed by **outskirts** (meadows, copses, a stream, south meadows to the Sunscar border) inside its fence, with gates north, east and south. Beyond them the regions are wild ground, with trees, rocks and water from noise, until their sessions. **S11a:** 344 × 240, with Gullwind on the west coast and everything east of Gull Water 56 columns further east (`EAST_OX`), so the River Road country lies between the towns (layout 3) | Playtest 2026-12-14: the towns were most of the map and the land looked laid out by hand; then, the two towns stood ten seconds apart |
| Towns' distance | Gullwind and Brindlewick about 40 seconds apart | **S11 (planned):** the map grows 56 columns west to **344 × 240** and Gullwind moves with the new coast; the **River Road** (about 75 tiles, past the Saltings, the Old Weir and Thistledown Farm) joins the towns. Plants and animals by habitat, townsfolk routines ([10](10-living-mainland.md)) | Playtest 2026-12-14: the towns stood side by side with two banks ten seconds apart, and the land felt empty |
| Glyphs | From Inscription (now S21) | Sold in Gullwind once *Spellbound* is done; Sister Maren stays the free fallback | Magic needs a supply before Inscription exists |
| World-building | Per-area notes | **One rulebook for every area**, [11-world-building.md](11-world-building.md): relief, natural borders, close town walls, believable temporary barriers, no dead content, lived-in towns, shop icons by trade | Asked 2026-12-14: feedback should never have to be repeated for new areas |
| Landmarks and set pieces | Scenery can be just scenery | **No dead content.** Every named place, landmark or one-off object on the map (a cairn, a cliff, a weir, a milestone) is meant for a quest, a lore piece or both. If its use isn't built yet, it goes on the list in [10 §1b](10-living-mainland.md#1b-no-dead-content) until a session gives it one. Plain ground cover (trees, flowers, rocks, hedges) doesn't count | Asked 2026-12-14: the world should feel meant, so what stands out on the map should pay off |

---

## 2. Layout

The mainland slice is **one 344 × 240 tile map** (Saltmarrow is 64 × 48). Dungeons and building
interiors that need their own space are separate small maps. The towns are built in their own
coordinates (`data/maps/layout.ts`): Gullwind with `port(x, y)`, which shifts it `TOWN_OY` = 64
rows south, and Brindlewick with `town(x, y)`, which also shifts it `EAST_OX` = 56 columns east.
The land beyond the gates is laid out in the old 288-wide coordinates, shifted 56 columns east.
S11a made the gap between the towns ([10-living-mainland.md](10-living-mainland.md)).

```
 x→ 0      40      80      120     160     200     240     280   343
 y  ~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~
 0  ~~~~~~~~~~~~~~~~~~~~  ♣♣ lake ♣♣♣ ≈ spring ═══════════╗  ▲▲▲▲  ~
 40 ~~~~~~~~~~~~~~~~~~  ♣♣ MOSSGROVE WOODS ♣ ≈ ♣♣♣♣♣      ▲ COPPERHILL~
 86 ~~~~~~~~~~~~~~~~~~~ ─ fence ─ gate ─ fence ─ ≈ ─ fence ┐  ▲ tarn ▲ ~
100 ~ light ≈ ─ old lamp road ─────── outskirts ≈ copses  │  wilds    ~
    ~ GULLWIND ═ bridge ═ River Road ═ BRINDLEWICK ═ ≈ ═ gate ═══╝    ~
126 ~ PORT ⛵ Gull  Thistledown    market · chapel  ≈  │    ║          ~
    ~ docks  Water Farm  ┬ weir                     ≈  │    ║          ~
146 ~ cove   ≈Saltings≈≈≈≈≈≈≈ lower river ≈≈≈≈≈≈≈≈≈≈≈≈≈≈│≈≈  ║ ≈≈≈≈     ~
150 ~          south bank      farms · Sewers ⌂        │    ║  ░ ░  ░  ~
    ~ ~ ~ ~ ~ ~ ~ ~ ~          south meadows · pond    │  FENWICK BOG ░~
200 ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~      ║                   │ ░ pools ░ ░  ~
    ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ─ gate ─ (Sunscar road)  ┘  ░  ░       ~
239 ~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~ isthmus ~~~~~~~~~~~~~~~~~~~~~~~~~~~~
    ⌂ = dungeon entrance (own map)  ═ ║ = road  ≈ = water  ┬ = weir
```

- **Roads** link every hub. Walking from Gullwind's bridge to Brindlewick along the River Road
  takes about 40 seconds (ferry to bank about a minute, half that running); from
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
| River Road country | (65, 130) | 56 × 85, inside the fence | 1 | Hedgerows, a farm, a weir, salt marsh: lowland England |
| Brindlewick | (120, 126) | 50 × 70 | 1–15 | Warm market village: thatch, gardens, river mill |
| Brindlewick outskirts | (156, 160) | 110 × 140, inside the fence | 1–10 | Meadows, birch copses, a stream, ponds |
| Mossgrove Woods | (148, 52) | 120 × 80 | 5–40 | Deep green, dappled light, mossy giants |
| Copperhill | (282, 70) | 110 × 90 | 10–30 | Dusty terraces, cart tracks, ore glinting in rock |
| Fenwick Bog | (280, 192) | 110 × 90 | 25–45 | Mist, reeds, still water, lantern-lit paths |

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
  | Harbourmaster Nell | Gives *Cargo of Secrets* (Light Fingers T2) |
  | Sailor Brannick | Gives *Tall Tales* |
  | Hedge wizard Tobiah | Gives *Spellbound* (Glyph T1); runs the glyph shop |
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
    locals; Tobiah and Nell have only dialogue until their quests (S10, S20)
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
  | Herbalist Wynne | Gives *Weeds and Wonders* (Root & Remedy T1) and *Bandages* (Winter Healers T1) |
  | Gravedigger Moss | Gives *Ghosts of Brindlewick* |
  | Potter Yara | Hosts *Clear as Glass* (Hide & Glass T3) |
  | Cartographer Fen | Gives *The Unfinished Map* |
  | Militia sergeant Cord | Gives *Warchief's Toll*, *Militia Drill* and *Cord's Warning* |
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

**Purpose:** the woodcutting and fletching heartland, and the first real combat zone. Main
chapters 3 and 5 happen here, and chapter 5 ends with the first Shard.

- **Places:**
  - woodcutters' camp (axe shop, log-to-plank service)
  - Ranger Ilsa's lodge (bow shop after *Lost in the Woods*)
  - the Elder Stump (a big landmark; main chapter 3)
  - a singing stone (Glyph T3)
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

- **NPCs:** Ranger Ilsa, Woodcutter Garth (missing at first), Thessaly (a Hollin healer), a goblin
  deserter called Nikk (part of a *Warchief's Toll* choice), and the camp cook.
- **Dungeons:** Goblin Warren (boss Skarg) and Gnarlroot Hollow (boss Old Gnarl, Shard I).

### 3.4 Copperhill & the Old Quarry

**Purpose:** the mining and smithing climb from iron to steel to cobalt. Main chapter 4, and the
first story choice with real consequences (*The Company Way*).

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

- **Monsters:** kobolds (11), rock beetles (15, high defence, "use something blunt"), bandits (18) on the road.
- **NPCs:** Foreman Duggan of the Delving Company and Granna Tump of the Burrowen (*The Company
  Way*), Thane Brumli (Phase 2 hook), a kobold envoy called
  Snik, an ore merchant (buys ore and bars), and miners ×5.
- **Dungeon:** Old Quarry Depths (10–30). Its collapse puzzle reveals the Deepforge gate (sealed until
  Phase 2).

### 3.5 Fenwick Bog

**Purpose:** the first dangerous place, with poison, dim light, magic-only enemies and the
Bogmother.

- **Places:**
  - a sinking village of stilt houses (Fenwick)
  - the hut of Mother Reed, the "bog hag"
  - lantern posts that push back the mist
  - the Mire entrance
- **Resources:** marsh herbs (Foraging 25); eels (Fishing 30, needs an eel trap); bog iron
  (Mining 15, a cheaper source of iron).
- **Monsters:**

  | Monster | Level | Notes |
  |---|---|---|
  | Bog toad | 26 | Ranged, poison |
  | Bog lurker | 32 | Ranged |
  | Drowned dead | 35 | |
  | Will-o'-wisp | 38 | Magic only: melee and arrows pass through |

- **New mechanics:**
  - **Poison:** damage over time, cured by antipoison from *Toil and Trouble* (Root & Remedy T3).
  - **Mist:** reduces how far you can see, unless you light lantern posts with a tinderbox.
- **Dungeon:** Bogmother's Mire (28–45, boss the Bogmother).

---

## 4. Quests

The full stories are in [lore/04-quests.md](lore/04-quests.md) (spoilers). Phase 1 builds:
- main chapters 3–5
- tiers 1–3 of every skill tree whose region exists (32 new quests)
- 6 side quests

Each quest's difficulty follows the ladder in [05](05-quests.md#the-difficulty-ladder).

**Main story**

| Ch | Where | Needs | Label | Session |
|---|---|---|---|---|
| 1–2 | Saltmarrow, Brindlewick | Built | Novice | — |
| 3 | Mossgrove | Bough & Bow T2 or Root & Remedy T2 | Adept | S13 |
| 4 | Copperhill | The Deep T2 | Adept | S15 |
| 5 | Gnarlroot Hollow | Combat 30, any one T3. Old Gnarl, Shard I, the first Path choice | Veteran | S17 (built) |

**Skill-tree tiers.** Built tiers are marked ✓.

| Tree | T1 (Novice) | T2 (Novice) | T3 (Adept) |
|---|---|---|---|
| The Deep | ✓ *Ore and Anvil* | *The Copper Seam* (S14) | *The Company Way* (S15) |
| Tide & Hearth | ✓ *Mending Ways* | ✓ *Tall Tales* | *First One Back* (S20) |
| Hide & Glass | *Wick and Wax* (S10) | *Tracks in the Moss* (S13) | *Clear as Glass* (S20) |
| Root & Remedy | *Weeds and Wonders* (S10) | *Take What's Given* (S13) | *Toil and Trouble* (S18) |
| Bough & Bow | ✓ *Feathers and Flight* | *The Woodcutters' Camp* (S13) | *The Sleeping Grove* (S17, built) |
| Glyph | *Spellbound* (S10) | *Scratch and Catch* (S13) | *The Unreadable Stones* (S20) |
| The Field | ✓ *Flour Power* | *Harvest Give* (S10) | *Seeds Through the Dark* (S20) |
| Courier's Road | ✓ *The Unfinished Map* | *Lamp Roads* (S10) | *Dark-Winter Runners* (S20) |
| Light Fingers | *Cord's Warning* (S10) | *Cargo of Secrets* (S20) | *The Cache* (S20) |
| The Vigil | ✓ *The Lantern's Light* | *Hesper's Candle* (S10) | Phase 2 (needs every faith's shrine) |
| Glass War Schools | *Militia Drill* (S10) | *The Old Forms* (S16) | *The Hill Fort* (S16) |
| Winter Healers | *Bandages* (S10) | *Dark-Winter Remedies* (S20) | *Fever in Fenwick* (S18) |
| Straight Shot | ✓ *Feathers and Flight* | *Lost in the Woods* (S13) | *Wolf at the Door* (S13) |
| Shard Hunt | ✓ *Rats in the Cellar* | *What Grisk Ate* (S10) | *The Bold Beasts* (S20) |

**Side quests:** *A Hen's Tale* (built), *Hammer Time* (S15), *Ghosts of Brindlewick* (S20),
*Warchief's Toll* (S16), *The Lighthouse Keeper* (S21), *The Bogmother* (S19).

**Pacing target:**
- Tiers 1–2 and chapter 3 in the first 3 hours (combat 5–15).
- Chapter 4, the T3s of the towns and Mossgrove, and *Warchief's Toll* in hours 3–8 (combat 15–30).
- Chapter 5, Fenwick and the Bogmother in hours 8–12 (combat 28–40).

## 5. Gear, items and resources to add

| Area | New content |
|---|---|
| Melee gear | Iron (10), steel (20) and cobalt (30) daggers, swords, falchions, flails, bills, warhammers and poleaxes (the weapon families, 03 §1.3). The armour sets already exist; they need smithing recipes and drops |
| Ranged | Oak shortbow (Fletching 20 / Ranged 20), willow shortbow (35/30); iron and steel arrows; studded leather (Crafting 30) |
| Magic | Stone Bolt (9), Ember Bolt (13), Bind (20); stone and ember glyphs; apprentice robes (Magic 10) |
| Boss uniques | Skarg's Cleaver or Nikk's Shiv; Old Gnarl's bow (path variants); the Reed charm; Bogmother's veil (magic defence) |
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
   - **Attack types and weaknesses** ([03 §1.2](03-combat-and-gear.md#12-attack-types-and-weaknesses-built-in-s12a)):
     point, edge and blunt per weapon and style, defence per type, monster weaknesses (with spell
     elements), the style triangle, and a bestiary that fills in as you fight.
   - A "wander area" instead of only a spawn radius.
   - Packs that come together (goblin alarm gongs).
6. **Bosses.** A small framework for phases, telegraphed attacks (a tile flashes, then is hit) and
   mid-fight dialogue lines.
7. **Respawn and travel.** Respawn point in Brindlewick, a home teleport spell (20-minute cooldown)
   and charter routes as later stubs. **Post-horses** for coin between coaching-inn stables
   ([01 §4.1](01-world-and-map.md#41-post-horses)), from S14.
8. **Quest helpers.** Item-and-count steps ("bring 5 X"), "talk to N people", and visit-a-place
   triggers (needed for *The Unfinished Map*).
9. **Ambience and sound** ([09-sound.md](09-sound.md)).
   - Region names show when you enter a region.
   - **Sound effects** for the interface, gathering, making, combat and rewards: the engine and
     first effects come in S13, and each later session adds its own.
   - A music system with one procedurally generated calm track per region (S23).
   - All sound is generated in code, like the art.
10. **Quest trees.** Tier quests as data (tree, tier, label, needs), a tree view in the journal,
    XP lamps, a lore journal, and tests for the web ([05 §4](05-quests.md#4-quest-system-implementation-notes)).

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
| **Reputation** | Story choices change prices: *The Company Way* (Company side) gives 15% off at Hobb's; *Cargo of Secrets* (join) opens a black market; *Warchief's Toll* (depose) opens the Warren trading post |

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
| Woodcutters' camp | Mossgrove | Logs and planks (60%) | Iron and steel axes; turns logs into planks for a fee | S12 |
| Ranger Ilsa's lodge | Mossgrove | Bows, arrows, feathers, pelts (60%) | Oak and willow bows, arrows (after *Lost in the Woods*) | S13 |
| Ore merchant | Copperhill | Ore and bars (60%) | Pickaxes; coal at a premium | S14 |
| Tobiah's glyphs | Gullwind | Glyphs (60%) | Gale, tide, stone and ember glyphs (after *Spellbound*) | S10 |
| Black market (branch) | Smugglers' cove | Stolen goods (80%) | Lockpicks, smuggled oddities | S20 |
| Warren trading post (branch) | Goblin Warren | Bones at 3× (goblins love them) | Goblin trinkets | S16 |
| Stilt-house trader | Fenwick | Marsh herbs, eels (60%) | Antipoison, lantern oil | S18 |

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

**S13 axe exception:** the iron and steel woodcutting axes are priced separately from combat
equipment so the woodcutting-to-fletching loop can fund an upgrade at the target pace. Their
values are 900 and 1,200 coins; the camp's initial prices are 1,080 and 1,440. The headless
economy test uses ordinary logs and shortbows, a full bag, ranger-shop saturation and a 40-tick
travel allowance per selling trip. It checks three seeds at each tier, not every route or reward;
the simulated times were 35.8–37.6 minutes for iron and 47.0–50.6 for steel. The camp quest also
grants an iron axe. Other tool and equipment prices need their own balance pass.

The **Trading Post** in Highmoor, with drifting market prices, comes in Phase 2.

---

## 8. Interface growth: more tabs

The tab bar holds 6 tabs today. Combat carries styles, spells and blessings together, and Phase 1
adds 3 new spells and more blessings, so Combat would overflow.

**New tab layout:**

| Order | Tab | Contents |
|---|---|---|
| F1 | Combat | Styles, auto-retaliate, the Weapon Art (special) bar (S22) |
| F2 | Skills | (unchanged) |
| F3 | Quests | (unchanged) |
| F4 | Inventory | (unchanged) |
| F5 | Equipment | (unchanged) |
| F6 | **Magic** (new) | A spell grid: icon, level, glyph cost and how many casts your glyphs allow. Locked spells are faded and show their level. Tap to autocast. Teleports go here too (home teleport in S8) |
| F7 | **Devotion** (new) | A blessing grid: drain rate and level. A points bar along the top. Quick-toggle favourites. The Devotion orb opens this tab |
| F8 | **Journal** (new, later) | A hub with sub-tabs for content that's used less often: Collection log, Music, region diaries (endgame phase), Slaying task (S21–S22) |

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
- **Changed 2026-12-14:** the Combat tab was folded into Equipment.
  - The style buttons and auto-retaliate sit under the worn gear, in a tab named *Combat* (the
    sword icon).
  - Six tabs plus the cog; keys are F1–F6.

---

## 9. Build order (milestones)

Each milestone is playable from a fresh save.

| Milestone | Contents | Playable result |
|---|---|---|
| **M0: Saltmarrow economy** | Shops, junk selling, value pass, Juno the Pedlar; Magic and Devotion tabs | Sell your junk, buy tools, cleaner tabs |
| **M1: Ferry & Gullwind** | Systems 1–2; Gullwind map, its NPCs and shops; *Tall Tales* | Sail over, fish, sell, buy a rod |
| **M2: Brindlewick hub** | Brindlewick, farms, chapel, smithy; *The Lantern's Call*, *Flour Power*, *A Hen's Tale*, *The Unfinished Map*; respawn point | A home base with 4 quests |
| **M3: Sewers** | First dungeon map; Rat-King Grisk; *Rats in the Cellar*; system 6 basics | First dungeon and mini-boss |
| **M3b: Quest trees** | The quest-tree system, the built quests retold, the town tier-1 and tier-2 quests | Every skill has somewhere to start |
| **M3c: A lived-in mainland** | Gullwind moved, the River Road, plants and animals by habitat, townsfolk routines, the full-bag making fix | The walk between the towns is a place, and the towns feel lived in |
| **M4: Mossgrove** | Woods, monsters, lodge, singing stone; Mossgrove's tier quests; main chapter 3; oak and willow, oak bows | The woodcutting/fletching loop, real combat, the story moves on |
| **M5: Copperhill** | Village, mines, iron/coal/steel, Old Quarry Depths; *The Copper Seam*, *The Company Way*, *Hammer Time*; main chapter 4 | The smithing climb to steel; first branching choice |
| **M6: Goblin Warren** | Warren dungeon, Skarg, alarm gongs; *Warchief's Toll* (both branches); *The Old Forms*, *The Hill Fort* | First real boss and gear branch |
| **M7: Gnarlroot & Shard I** | Main chapter 5, Old Gnarl, the Path choice, Shard I; *The Sleeping Grove* | The story's first big payoff |
| **M8: Fenwick Bog** | Bog, poison, mist, wisps, Mire, the Bogmother; *Toil and Trouble*, *Fever in Fenwick*, *The Bogmother* | The Phase 1 story arc complete |
| **M9: Systems complete** | The other skills' loops, Slaying, weapon arts, Journal and Collection log, music; balance and test pass | Phase 1 complete: the core game balanced and tested |
---

## 10. Development sessions

The original milestones split into **23 sessions**, with follow-up sittings added as needed. Each
one is about one sitting and ends with something you can play. S12c, the tutorial/menu uplift and
the Windows installer are built; a clean-machine test and playtest review come next, before S12d.

**Every session ends with:**
- `npm run check` passing (type-check, lint, tests and build)
- screenshots on phone and desktop when the change is visual
- an entry in the [Phase 1 devlog](../devlog/phase-1/devlog.md)
- an audit at the end of the phase, or when requested, not after every build

The economy and the new tabs come first, so they can be played on Saltmarrow before any mainland
work starts.

| Session | Milestone | Theme |
|---|---|---|
| **Built: S12c** | M4 | Mossgrove, its creatures and the woodcutters' camp |
| **Built: S12 pre-build uplift** | Playtest preparation | Updated Saltmarrow tutorial and opening menu with three save slots |
| **Built: S12c playtest build** | Playtest preparation | Offline Windows installer; clean-machine verification pending ([below](#s12c-playtest-build-after-s12c)) |
| **Then: external playtest review** | Early-game validation | Observe first-time players, review the first two hours and prioritise fixes before expansion |
| **After playtest review: creation specification** | Cross-phase foundation | Scope the staged safe-mod architecture against the current code; see [14](14-player-creation.md) |
| S1–S2 | M0 (Saltmarrow) | Economy core, new tabs |
| S3–S5 | M1 | Several maps, chunked rendering, Gullwind |
| S6–S7 | M2 | Brindlewick |
| S8 | M3 | Sewers and the boss framework |
| S9–S10 | M3b | Quest trees, town tier quests |
| S11a–S11c | M3c | World update: Gullwind moved and the River Road; plants; critters and town life |
| S12–S13 | M4 | Mossgrove |
| S14–S15 | M5 | Copperhill |
| S16 | M6 | Goblin Warren |
| S17 | M7 | Gnarlroot and Shard I |
| S18–S19 | M8 | Fenwick Bog |
| S20–S23 | M9 | The other skills, Slaying, weapon arts, Journal, music, balance and a full playthrough (content backfill moves to Phase 2) |

### S12c playtest build (after S12c)

The unsigned x64 per-user Electron/NSIS installer has been built. Its unpacked desktop app was
checked locally for game start, save/restart, overwrite confirmation and backup export/import.
Testing the installer and offline play on a separate clean Windows machine remains outstanding.

- Package the existing game as a shareable Windows `.exe` for other players, without requiring them
  to install development tools. Choose and document the packaging approach during the session;
  include any required companion files if the executable is not standalone.
- Preserve offline single-player play and persistent saves across restarts. Explain where desktop
  saves live, how to back them up, and whether browser saves can be transferred; do not silently
  overwrite existing saves. Keep the existing browser and iPhone versions working.
- Provide concise installation, launch, save-backup and feedback instructions, including any
  unsigned-build warnings or platform prerequisites. Do not promise signing or a single-file
  build unless it is actually delivered.
- **Done when:** `npm run check` passes; a fresh Windows environment without the project's
  development dependencies can launch the shared package offline, start a game, save, close and
  reopen it with progress intact. Record the environment and any packaging or distribution
  limitations. If a separate clean machine is unavailable, report that verification as pending.

### Following work: first-time playtest and feedback

The 2026-12-16 external project review recommends validating the current early game before another
large content expansion. It is a source review, not evidence that the game has already been
independently played or that its balance has been verified.

1. Recruit independent players and observe a fresh Saltmarrow start without coaching. Record where
   they are confused, bored, frustrated or delighted, and ask questions afterwards without leading
   them. Review the first two hours through the initial mainland experience; compare observations
   before deciding what to change.
2. Check whether players discover interaction, right-click/long-press, skills and XP, navigation
   without constant tracker use, equipment value and the next objective. Assess whether complexity
   is introduced gradually and whether gathering, crafting and gear feel worthwhile without
   requiring hours of grinding to continue the story.
3. Test on a real landscape iPhone: inventory selection, context menus, combat, dialogue, quest
   tracker, banking and equipment. Measure touch targets against the documented 44-point target,
   and check readability and panel navigation; record and prioritise actual failures.
4. Review the reported shallow save-import validation and define a save-version migration policy
   before major format changes. Add corruption, import and old-save tests when hardening it;
   preserve existing saves and surface invalid imports rather than losing progress.
5. Prioritise fixes supported by playtest evidence, keep journeys dense and interesting rather than
   merely larger, and resume S12d and later expansion after reviewing the findings. Refactor
   large files incrementally when a feature provides a clear boundary, not as a risky wholesale
   rewrite. Preserve offline play without daily rewards or penalties for time away.

The [overview](00-overview.md#6-content-targets-full-game) now distinguishes the 27 planned style
dungeons from the older 17-location outline. Both are design material, not implemented counts;
the authoritative style matrix is [04 §0](04-mobs-dungeons-bosses-raids.md#0-content-matrix-a-dungeon-per-style-a-boss-per-milestone-decided-2026-12-13).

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

### S9 · Quest trees (system 10) and the built quests retold
- **Tree data.** Each tier quest names its tree, tier, difficulty label and needs. A tree view in
  the journal shows each tree's tiers, what each needs, and what's done.
- **Tests:** the web has no cycles; every tier can be reached; labels never drop along a chain or
  below a needed tier.
- **XP lamps** (choose a skill when used), the **lore journal** (text-set fragments), and the
  waking-stage flag (Faint).
- **The built quests take their tree places**, with the small dialogue changes listed in
  [lore/04 §7](lore/04-quests.md#7-quests-already-built). Grisk's crown carries its glass chip.
- **Done when:** the journal shows all 14 trees, the built quests count as their tiers, and the
  data tests pass.
- **Built 2026-12-14.**
  - **Tree data** (`data/trees.ts`): 14 trees × 8 tiers and 12 chapters, with needs: skill levels,
    any one of several skills, combat level, other tiers, chapters, "tier N of any K trees", and
    either-or routes. The built quests are linked to their tiers and chapters. *Feathers and
    Flight* counts in both Bough & Bow and Straight Shot.
  - **Tree rules** (`game/trees.ts`): each tier is done, in progress, ready, locked, or not in the
    world yet. *Tall Tales* now also needs *Mending Ways*, and Brannick says so.
  - **Quests tab:** Quests, Trees and Lore views.
    - The Trees view has a row of pips per tree and one for the story.
    - A row opens that tree's tiers with their needs. A built tier opens its quest.
    - A quest's journal shows its tree and tier, and its needs as a checklist.
  - **XP lamps:** a *Lesson lamp* (25 XP per level, at least 250) and a *Bright lesson lamp* (60 XP
    per level, at least 1,000). Rub one and pick a skill.
  - **Lore journal:** seven sets. A set appears once its first piece is found. Saves carry `lore`.
  - **Waking stage:** Faint, read from the chapters, and can be forced with a flag for testing.
  - **Aldous** explains the Vigil's belief that the Song died.
  - *What Grisk Ate* needs combat 15 instead of Slaying 10, because Slaying can't be trained yet.
  - The tutorial quests' small surprises are left for S10.

### S10 · Town tier quests (Brindlewick, Gullwind, Saltmarrow) → **M3b**
- Tier 1: *Wick and Wax*, *Weeds and Wonders*, *Spellbound* (Bind, Tobiah's glyph shop), *Cord's
  Warning*, *Militia Drill*, *Bandages*.
- Tier 2: *Harvest Give*, *Lamp Roads*, *Hesper's Candle*, *What Grisk Ate* (Slaying tasks begin).
- **Done when:** every skill tree has a startable quest, and each new quest's fights pass the
  simulator at its label.
- **Built 2026-12-14.**
  - All ten quests, in Gullwind and Brindlewick, each with its own puzzle and signature moment
    (designs in [lore/04](lore/04-quests.md), spoilers). None has a boss fight, so none needs
    the simulator.
  - **Quest hooks** for objects, items, ticks, quest NPCs and world marks (docs/05 §4).
  - **New content:** candles and Corra's candle bench, three harbour signal posts, six herb
    patches, the old lamp road north of the outskirts with its crossing stones (Agility 10),
    Tobiah's glyph shop (stone and ember glyphs), bandages, a militia jerkin, red ribbon, linen.
  - **Slaying contracts** start at the board in the Gilded Goose after *What Grisk Ate*.
  - **Farming:** picking wheat now trains Farming (it trained Foraging), so *Harvest Give* can be
    reached; *Flour Power* gives Farming XP instead of Foraging.
  - **Agility hops** land straight across when you come at the stones from a diagonal.
  - The tutorial quests' small surprises are still to do.

### S11 · A lived-in mainland → **M3c** (three sittings: S11a, S11b, S11c)
Plan: [10-living-mainland.md](10-living-mainland.md). Only the mainland that exists now (the
towns and the outskirts); Saltmarrow and the regions beyond the gates are left alone. It's split in
three, each one playable and committed before the next.

**Fixes and conveniences** (10 §5). **Built 2026-12-14**, ahead of S11a:
- Making with a full bag counts the room the ingredients free.
- *Cook* asks which raw food when you carry several, and remembers it. The range's menu lists each.
- *Drop all junk (N)* is in a junk item's menu.
- Bank **bundles**: a *Bundle* switch beside *Take*.

#### S11a · Gullwind moved and the River Road (**Built 2026-12-14**)
- The map grows 56 columns west (344 × 240), with Gullwind on the new coast.
- The lower river and the **River Road** run between the towns: the Saltings, the Old Weir,
  Thistledown Farm (Farmer Maud sells eggs and milk), the wayside lamp, and hedgerows along the road.
- The carter moved to S11c, where NPCs learn to follow routes.
- Saves are moved (layout 3).
- Elevation, added after a playtest: hills and valleys shaded from a height field, the Harrow Edge
  and Gullwind cliffs (a new blocking `c` tile), and the Knoll with its cairn (10 §2).
- *Lamp Roads*: the old road is longer, gets two more lamps, and the fuse is tuned again (26 → 46).
- **Done when:**
  - the walk from the ferry to Brindlewick takes about 45 seconds
  - old saves land in the right place with their fog
  - every Gullwind quest still works

#### S11b · Plants by habitat
- Willows, alders, hazel, hawthorn, elder and orchards.
- Drifts of wildflowers, ferns, bluebells, bulrushes and lilies.
- Marram grass, thrift and samphire on the shore.
- Gardens, flower boxes and hedgerows.
- **Done when:**
  - every habitat inside the fence looks different
  - the ground benchmark is no slower

#### S11c · Critters and town life
- **Critters:**
  - rabbits, butterflies, bees
  - sheep, pigs, dogs, cats, pigeons
  - deer, squirrels, songbirds
  - ducks, herons, frogs, dragonflies, jumping fish
  - crabs and seals
  They need no combat, are never saved, and only tick near the view.
- **Town life:**
  - chimney and forge smoke, washing lines, drifting petals
  - townsfolk on slow routines with the odd speech bubble
  - NPCs that follow routes: the carter on the River Road first (moved from S11a)
  - the farm's animals: sheep in the hedged field, pigs in a sty, Maud's sheepdog
- **Done when:**
  - both towns and the River Road feel lived in
  - phone frame times are no worse

### S12 · Smarter monsters (system 5) + Mossgrove map

Split into sittings:
- **S12a (built):** attack types, defence per type, weaknesses and elements, the triangle in
  armour, the weapon families, drawn from the British Isles' own arms (bronze and iron falchion, flail
  and bill, an ash and an iron-shod quarterstaff, a shepherd's sling and stones, a rowan rod), Stone and Ember Bolt, examine hints, styles per weapon in the Combat tab, and the
  simulator's loadouts naming a style. See [03 §1.2–1.3](03-combat-and-gear.md#12-attack-types-and-weaknesses-built-in-s12a).
- **S12b (built):** ranged and magic attackers, wander areas, packs, the Commonplace Book (bestiary with
  tells in the fight and hints from people, 03 §1.2; item catalogue, 06 §4), boss types, honest boss setups.
- **S12c (built):** opened Mossgrove with the camp, lodge, landmarks, woodland resources and
  bounded goblin, spider, wolf and thornling groups. The camp sells axes and saws logs into planks,
  which can be made into wooden shields. The planned dungeon entrances stay sealed, and the
  region's quests and Ilsa's bow shop remain for later sessions.
- **S12d:** a wider mainland ([10 §6](10-living-mainland.md#6-a-wider-mainland-asked-for-2026-12-15-planned-for-s12d)):
  the towns a realistic journey apart, a bigger Brindlewick, a world map with town names and a
  symbol key, and the new land kept for the quests that will fill it.
- Ranged and magic attackers, wander areas, packs.
- **Attack types and weaknesses** (03 §1.2):
  - point, edge and blunt on every weapon, and the Combat tab's styles per weapon
  - defence per type on armour and monsters
  - weaknesses and elements for every monster built so far
  - the style triangle
  - examine hints and the bestiary
  - the boss simulator updated
- **Weapon families** (built in S12a, [03 §1.3](03-combat-and-gear.md#13-weapon-families-asked-for-2026-12-14-first-pieces-built-in-s12a)):
  bronze and iron falchion, flail and bill, quarterstaves, a sling and a rowan rod; bill reach; the Combat tab's
  styles per family
- **Boss types** ([04 §3.0](04-mobs-dungeons-bosses-raids.md#30-boss-types-decided-2026-12-14)):
  - damage check, technical, gear check, skill check and endurance, each with its own simulator
    check
  - every Phase 1 boss gets its main type
- **Honest boss setups:**
  - quest and dungeon hints give the per-stat levels and food the simulator says are needed
  - creature levels are coloured by how they compare with yours (menus, hover)
  - the door to a boss room warns you once when you're well below the setup
- The woods map: camp, lodge, Elder Stump, spider glade, wolf ridge, a singing stone.
- Goblins, spiders, wolves and thornlings.
- Woodcutters' camp shop and the log-to-plank service.
- **Done when:**
  - fighting through Mossgrove at combat 5–15 feels fair, and monsters keep to their areas
  - a flail clearly beats a sword on goblins, and a sword beats a flail on spiders
  - a player under the recommended setup is told so before the boss room, not after dying
  - every boss still passes the simulator

### S13 · Mossgrove quests, tool tiers (system 4) and main chapter 3 → **M4**
- Iron and steel axes, oak and willow trees arrived in S12c; iron and steel pickaxes are still to come.
- Oak and willow shortbows, iron and steel arrows.
- *The Woodcutters' Camp*, *Lost in the Woods* (opens Ilsa's shop), *Tracks in the Moss*, *Take
  What's Given*, *Scratch and Catch*, *Wolf at the Door* (T3).
- Main chapter 3 at the Elder Stump.
- **Sound engine and first effects** ([09 §5](09-sound.md#5-build-order)):
  - a code-made synth
  - game events queued for the UI
  - volume settings
  - the iOS unlock
  - effects for the interface, gathering, making, combat and rewards
- **Done when:**
  - the woodcutting → fletching → selling loop pays for the next axe in about 30–60 minutes
  - chapter 3 can be finished
  - every common action is heard, and the game still plays fully muted

  Implemented: the three skill-tree lessons add reusable hare snares, giving forage and a local
  stone echo; both chapter-3 routes are playable. S13's effects are generated procedurally;
  music and ambience remain S23 work. Browser audio and muted play are checked, but iPhone
  unlock and background/resume still require a physical-device check.

### S14 · Copperhill and the smithing climb
- The village map, the forge cluster, the kobold mine.
- Iron, coal, silver, clay and gems. Recipes for iron, steel and cobalt weapons and armour, on the
  Smithing bands from [03 · 3](03-combat-and-gear.md#3-gear-tiers) (iron 12–23, steel 23–34, cobalt 34–45).
- Ore merchant. Kobolds and rock beetles. Bandits on the east road.
- *The Copper Seam* (The Deep T2).
- **Post-horses** ([01 §4.1](01-world-and-map.md#41-post-horses)): stablemasters at the Salt &
  Lantern, the Gilded Goose and Copperhill's inn; a ride list of stables you've reached, priced by
  road distance; the ride is a `startTravel` fade. Copperhill is the first trip long enough to be
  worth paying for.
- **Done when:** you can smith steel gear, selling bars beats selling ore, and you can ride between
  the three stables (but never with *Lamp Roads*' parcel).

  In progress: Copperhill's surface village and mine, forge, merchant, ore, quest and third stable
  are playable.
  Rides connect all three discovered stables; combat or the parcel in the pack or bank prevents a
  ride. Fares are 40 coins Gullwind–Brindlewick, 64 Brindlewick–Copperhill, and 89
  Gullwind–Copperhill, each way. Longbows, crossbows, warhammers and poleaxes are craftable
  ([03 §1.3](03-combat-and-gear.md#13-weapon-families-asked-for-2026-12-14-first-pieces-built-in-s12a)).
  Crossbows work with all shields. The mine and village still need the planned terraced setting,
  distinctive kobold mine, quarry rim and bandit camp presentation before S14 is complete. The
  quarry depths remain sealed until S15.

### Pre-S15: making parallel work possible (S14b–S14f)
**S14b built 2026-12-20** (size guard, auto-discovered registries, region pack format and `region:new`, content counter). **S14c built 2026-12-20** (game.ts split into src/game/systems/). **S14d built 2026-12-20** (ui.ts into panels/, renderer.ts into layers/; the shared codex grid and panel-state fix move to S15). **S14e built 2026-12-20** (mainland pack, sprites and icons split, agent briefs and tools). **S14f built 2026-12-20** (Testing Meadow rehearsal; findings in docs/16 §8).
*(Added 2026-12-18; full plan in [16](16-parallel-development.md).)* Five behaviour-preserving
sessions before S15: **S14b** guard rails (line-count test, auto-discovered registries, content
counter, region pack format); **S14c** split `game.ts` into `src/game/systems/`; **S14d** split `ui.ts`
into panels and `renderer.ts` into layers, keeping panel state across refreshes; **S14e** move the
mainland data into region packs, split `sprites.ts` and `icons.ts`, write the agent briefs and
tools; **S14f** rehearse the agent pipeline on a tiny test region.
- **Done when:** no file is over the hard limit except the shrinking allowlist, `npm run check`
  passes with the same tests, and the rehearsal region merges with every agent's work.

### S15 · Old Quarry Depths, the first branch and main chapter 4 → **M5**
- **Review first (asked for 2026-12-17): multi-tile objects.** Several objects are drawn on a
  single tile and look wrong for their size. Tables are the clearest case: they should span two or
  more tiles. Audit `data/objects.ts` and the object sprites for furniture and props that are
  bigger than a tile (tables, beds, counters, benches, carts, long crates, wagons), give them
  footprints (blocking, interaction and drawing across every tile), then update the maps that place
  them. Check the world-building rulebook ([11](11-world-building.md)) for furnishing rules.
- **World map style (asked for 2026-12-17).** The full-screen world map should use the same clean
  chart as the minimap (`minimapChart` and the outlined buildings in `renderer.ts`), not the
  painted ground image, which looks blurry when scaled. Share the building drawing between both,
  drop the painted map overlay, and stop the ground painter filling `mapImage` for it (check
  `ground.ts` and the benchmark stats). Update docs/10 §4.4, which says the world map keeps the
  painted image.
- **Review: the north guard and the old wall (noted 2026-12-17; done in S15c).** North of the Gilded Goose, the
  old north gate (`NORTH_GATE`, `data/maps/layout.ts`, y 86) is left over from before Brindlewick
  got its town wall. Two things still use it: a lone `gate_guard` spawned two tiles south of it
  (`data/maps/mainland.ts`), which now stands in the open, and the "North gate" place in *The
  Unfinished Map* (`data/quests.ts`), which sends the player to where the old wall used to be.
  Move the quest place to the real north gate in today's town wall, and move the guard there
  with a post and a role (or remove him). Check that the north road's own comment ("a barred gate
  until S9") is still true (docs/11: walled towns with guarded gates).
- **Bestiary as a picture grid (asked for 2026-12-17).** Today the Bestiary tab of the Commonplace
  Book is a list. Make it a grid of creature pictures (seen creatures in colour, unmet ones as
  silhouettes or hidden), and tapping a seen creature loads its page: affinities tried, kills,
  drops, where it lives. The Items catalogue already works this way (icon grid, discovered items in
  colour, a detail page), so **mirror that to the other codexes** too: the Uniques log, the Lore
  journal and the quest-tree lists, each as a picture grid that opens a detail page.
  **Rename the Uniques tab to Bosses:** a grid of boss portraits (mini bosses, main bosses, dungeon
  and raid bosses), each page listing that boss's uniques and your drop counts. Uniques that come
  from quests (side-quest gear, [05 rule 9](05-quests.md)) get a "Quests" entry in the same grid,
  so nothing is homeless. Share one grid and detail-page component between them (`renderCompendium` in `ui.ts`), keep the one fixed panel
  size and the storybook styles (docs/13 UI conventions), and give each entry a tooltip.
  **Sorting and filtering (asked for 2026-12-17):** every codex grid must stay tidy as content
  grows to 18 regions and hundreds of entries. Each one gets the same controls, in the shared
  component: group and filter by **region**, and by the kind that fits it (Bosses: mini boss, main
  boss, dungeon boss, raid boss, quest; Bestiary: creature family, combat style and level band;
  Items: category, tier and skill; Lore: region and theme; Trees: skill). Add a sort (region
  order, level, name, or recently found), a "found / not yet found" filter, a count such as
  "12 / 40", and a search box once a grid passes about 50 entries. The choice is remembered per
  codex. Collapsible region headings keep long grids short, and the controls follow the panel
  rules (one fixed size, `.jsec` groups, storybook styles). Each entry declares its region and
  kind in its data, and a data test fails if one is missing.
- **Fix: the open Bestiary entry folds shut while you are attacked (noted 2026-12-17).** Every hit
  bumps `uiVersion`, which makes `renderPanel` (`ui.ts`) rebuild the whole panel, so an opened
  Bestiary `<details>` entry closes and the scroll position jumps back. Keep the panel's state
  across refreshes: remember which entry is open (it becomes the selected creature in the picture
  grid), and keep the scroll position when the page (tab, codex view, item page) is unchanged.
  The same applies to every codex and panel, so build it into the shared grid and detail
  component, and add a test that a refresh keeps the selection.
- The quarry dungeon with its collapse puzzle and the sealed Deepforge gate.
- *The Company Way* (The Deep T3), with both branches. The Company side gives the discount at
  Hobb's and opens the Kobold Warrens; the Burrowen side gives kobold trade. The ore box (first
  quality-of-life reward).
- *Hammer Time* ("make X" amounts at the anvil).
- Main chapter 4.
- **Done when:** both branches can be finished and their consequences show, and chapter 4 can be
  finished.

### S16 · Goblin Warren and Skarg → **M6**
- The Warren map, goblin archers and alarm gongs.
- Skarg, *Warchief's Toll*, with both branches: Skarg's Cleaver, or Nikk's Shiv plus the Warren
  trading post.
- *The Old Forms* and *The Hill Fort* (Glass War Schools T2–T3).
- The **Warbone** tier drops from the war-band and Skarg.
- **Done when:** the first real boss can be beaten in iron gear (simulator), and each branch gives
  a different weapon.

### S17 · Gnarlroot Hollow, Shard I and main chapter 5 → **M7** (built 2026-12-21)
- Gnarlroot dungeon, Old Gnarl, main chapter 5.
- The Path choice UI (Draw, Seal, Mend), Shard I, the variants of Gnarl's bow.
- *The Sleeping Grove* (Bough & Bow T3).
- The **Rootwoven** tier drops in the Hollow.
- The **Thornheart** Shard set (helm, body, legs, gloves) in its three Path variants. It drops only on
  repeat kills: 1/64, from pieces you don't have yet, with bad-luck protection.
- **Done when:** each Path choice is saved and decides which bow and Thornheart variants drop, and
  Old Gnarl passes the simulator in steel gear.

### S18 · Fenwick Bog mechanics
- The bog map and stilt village. Poison and antipoison.
- Mist that lantern posts push back. Wisps that only magic can hurt.
- Bog toads, bog lurkers, the drowned dead. Eel traps and bog iron.
- The stilt-house trader. *Toil and Trouble* (Root & Remedy T3), with both branches; *Fever in
  Fenwick* (Winter Healers T3).
- A stable at the stilt village joins the post-horse list.
- **Done when:** the bog is dangerous but readable, and antipoison can be bought or made.

### S19 · The Mire and the Bogmother → **M8**
- The Mire dungeon. The Bogmother fight (one phase shorter with the Reed charm).
- *The Bogmother* quest, with the Ward from Ranged scroll.
- The **Mirewrought** tier drops in the Mire.
- **Done when:** the Phase 1 story arc can be completed from start to finish, and the Bogmother
  passes the simulator in cobalt gear.

### S20 · Skills I: Foraging, Hunting, Farming, Agility, Thieving
*(Re-planned 2026-12-17: the old S20–S22 content moves to Phase 2.)*
- A real training loop for each, levelled to about 40 in the existing regions: foraging patches and
  herb lore, tracking and snares to traps and pelts, farm patches with growth timers, shortcuts
  and obstacle courses, pickpocketing and locks. Each feeds the shops and quests that need it.
- Their guides in [02](02-skills.md) are brought in line, and each skill gets its tests.
- **Done when:** all five train from level 1 to about 40 with sensible XP rates, and no skill is
  idle.

### S21 · Skills II: Alchemy, Inscription and Slaying contracts
- Alchemy (potions from Foraging and Farming herbs) and Inscription (glyphs, replacing the
  Gullwind glyph shop as the main supply), with their recipes, shops and tests.
- Slaying: a contract master, task rules, rewards, and the Slaying tab in the Journal hub.
- **Done when:** all 22 skills train, the glyph and potion supply loops close, and a Slaying task
  can be taken and finished.

### S22 · Weapon arts, the Journal hub and the Collection log
- Weapon arts: the special-attack bar in the Combat tab, one art per weapon family, with
  wind-ups and simulator coverage.
- The Journal hub tab with its sub-tabs: Collection log, Music, Slaying task.
- **Done when:** every weapon family has a working art that passes the simulator, and the
  Collection log records drops and kills.

### S23a · Scaling foundation
*(Added 2026-12-17; the full list and reasons are in [15](15-scaling-infrastructure.md).)*
- Measure the mainland's build time and memory. Add the region content-pack format and move the
  mainland into it, with lazy loading per region.
- Per-region layout versions and IndexedDB saves (with the file backup kept).
- Active-area NPC simulation with a spatial index; chunked minimap and world-map chart drawing.
- Split `game.ts` by system; add the `content:count` script against the full-game targets.
- **Done when:** a second region could be added as a data pack alone, `npm run check` passes with
  no behaviour change, and the mainland loads and plays as before on a phone.

### S23 · Music, balance and the full playthrough → **M9**
- Region name banners and procedurally generated music, one calm track per region, with dungeon
  and boss tracks and world ambience ([09 §3](09-sound.md#3-music)).
- A balance pass over the core: the XP curve to 99, the economy against the coin-per-hour targets,
  gear tier gaps of about 8–10% across the **whole** ladder (checked with synthetic fights where
  the content doesn't exist yet), and every Phase 1 boss and quest fight on the simulator.
- A full fresh-save playthrough using the console speed-ups, then fixes.
- **Done when:** Phase 1 is complete: the core game is balanced and tested, a region can be added by
  data alone, and the docs and devlog are updated.

### Moved to Phase 2 (content backfill)
The remaining tier quests (*First One Back*, *Clear as Glass*, *Seeds Through the Dark*,
*Dark-Winter Runners*, *The Unreadable Stones*, *The Bold Beasts*, *The Cache*, *Cargo of Secrets*,
*Dark-Winter Remedies*), *Ghosts of Brindlewick*, the remaining shops of section 7.3, and the four
extra style dungeons (*Lighthouse Undercroft*, *Smugglers' Tunnel*, *Wisp Hollows*, *Kobold
Warrens*, with *The Lighthouse Keeper* and Old Quarry Depths' boss *Foreman Brask*) are content, not
systems. They join Phase 2 with Highmoor, and the dungeon framework built in S8, S15 and S16
already supports them. Their "(S20)", "(S21)" and "(S22)" tags elsewhere in this file now mean
"Phase 2".

---

## 11. Open questions for playtesting

- Is Saltmarrow's pace right? If it feels long, the mainland can start with a lighter teaching
  touch. If it feels thin, Gullwind could get a second "welcome" quest.
- Should the mainland be **one big map** (seamless, but needs chunked rendering) or **one map per
  region**, joined at the road edges (simpler, but with loading points)? This plan assumes one big
  map with dungeons separate. Per-region maps are the fallback if phone performance suffers.
- How hard should the jump be? This plan has bandits (18) on the Copperhill road as the first
  "you're not ready" wall.
