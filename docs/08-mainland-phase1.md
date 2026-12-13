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
| Hedge wizard "Pip" (*Spellbound*) | Pip in Gullwind | Rename him **Tobiah**; Pip is now Saltmarrow's banker | Avoids two Pips |
| *The Unfinished Map* | Unlocks the world map | The world map already exists. The quest now **reveals the fog** over each region and adds its landmark badges | Keeps the quest worth doing |
| Skills in Phase 1 | 14 | All 22 already exist. Foraging, Agility and Thieving get light mainland content; Alchemy, Inscription, Hunting, Slaying and Farming wait for Phase 2 (their guides already say so) | Matches the game |
| Glyphs | From Inscription (Phase 2) | Sold in Gullwind once *Spellbound* is done; Sister Maren stays the free fallback | Magic needs a supply before Inscription exists |

---

## 2. Layout

The mainland slice is **one 176 × 128 tile map** (Saltmarrow is 64 × 48). Dungeons and building
interiors that need their own space are separate small maps.

```
 x→ 0        30        60        90        120       150      175
 y  ~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~
 0  ~  rocky   ♣♣♣♣♣♣♣ MOSSGROVE WOODS ♣♣♣♣♣♣♣   ▲▲▲ hills ▲▲▲     ~
    ~  coast   ♣ Ranger's lodge   Elder Stump ♣  ▲  COPPERHILL ▲    ~
 20 ~          ♣ woodcutters' camp ♣ spiders  ♣  ▲ mining village   ~
    ~          ♣ Goblin Warren ⌂  wolves (N)  ♣  ▲ Old Quarry ⌂     ~
 40 ~   cliffs  ♣♣♣♣♣♣♣♣♣ stream ≈ ♣♣♣♣♣♣♣♣♣♣   ▲▲ kobold mine   ~
    ~ GULLWIND ════ west road ════ BRINDLEWICK ═══ east road ═══╗    ~
 60 ~ PORT ⛵   (bandit-free)      market · chapel ·             ║    ~
    ~ docks · tavern               bank · smithy        bandits ║    ~
 80 ~ smugglers'   farms · windmill ≈≈ river ≈≈≈≈≈≈≈≈≈≈≈≈≈≈≈≈≈  ║    ~
    ~ cove ⌂       graveyard · Sewers ⌂               FENWICK BOG ░    ~
100 ~ ~ beach      chicken farm · cow pasture        ░ hag hut ░ mist  ~
    ~ ~ ~ ~ ~ ~    (south: Sunscar border, closed)  ░ Mire ⌂ ░        ~
127 ~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~
    ⌂ = dungeon entrance (own map)       ═ = road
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
| Gullwind Port | (16, 62) | 30 × 40 | 1–20 | Gulls, ropes, wet planks, the sea always in view |
| Brindlewick | (64, 62) | 40 × 36 | 1–15 | Warm market village: thatch, gardens, river mill |
| Mossgrove Woods | (60, 22) | 70 × 36 | 5–40 | Deep green, dappled light, mossy giants |
| Copperhill | (140, 26) | 40 × 40 | 10–30 | Dusty terraces, cart tracks, ore glinting in rock |
| Fenwick Bog | (142, 96) | 44 × 36 | 25–45 | Mist, reeds, still water, lantern-lit paths |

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
| 1 | *The Unfinished Map* | Brindlewick (Fen) | — | Visit the 8 hubs; reveals each region's fog and badges | — |
| 2 | **The Lantern's Call** (ch.2) | Brindlewick (Aldous) | Washed Ashore | Main story; chapel services | — |
| 3 | *Flour Power* | Brindlewick | — | Windmill; pies (multi-bite food) | — |
| 4 | *Rats in the Cellar* | Brindlewick | — | Brindlewick Sewers; Rat-King Grisk | — |
| 5 | *A Hen's Tale* | Brindlewick | — | Running joke; chicken mask | — |
| 6 | *Tall Tales* | Gullwind | — | Lobster pots; rod fishing | — |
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
3. **Shops.** Buy and sell screens, stock that restocks over time, prices from item value, and a
   "sells for" line when you examine an item.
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

## 7. Build order (milestones)

Each milestone is playable from a fresh save.

| Milestone | Contents | Playable result |
|---|---|---|
| **M1: Ferry & Gullwind** | Systems 1–3; Gullwind map, its NPCs and shops; *Tall Tales* | Sail over, fish, sell, buy a rod |
| **M2: Brindlewick hub** | Brindlewick, farms, chapel, smithy; *The Lantern's Call*, *Flour Power*, *A Hen's Tale*, *The Unfinished Map*; respawn point | A home base with 4 quests |
| **M3: Sewers** | First dungeon map; Rat-King Grisk; *Rats in the Cellar*; system 6 basics | First dungeon and mini-boss |
| **M4: Mossgrove** | Woods, monsters, lodge; *Lost in the Woods*, *Wolf at the Door*; oak and willow, oak bows | The woodcutting/fletching loop and real combat |
| **M5: Copperhill** | Village, mines, iron/coal/steel, Old Quarry Depths; *The Copper Crisis*, *Hammer Time* | The smithing climb to steel; first branching choice |
| **M6: Goblin Warren** | Warren dungeon, Skarg, alarm gongs; *Warchief's Toll* (both branches) | First real boss and gear branch |
| **M7: Gnarlroot & Shard I** | *Roots of Rot*, Old Gnarl, path choice, Shard I | The story's first big payoff |
| **M8: Fenwick Bog** | Bog, poison, mist, wisps, Mire, the Bogmother; *Toil and Trouble*, *The Bogmother* | The end of Phase 1 |
| **M9: Polish** | *Spellbound*, *Clay & Kiln*, *Ghosts*, *Cargo of Secrets*, *The Lighthouse Keeper*; balance pass, music | Phase 1 complete: 8–12 hours |

---

## 8. Open questions for playtesting

- Is Saltmarrow's pace right? If it feels long, the mainland can start with a lighter teaching
  touch. If it feels thin, Gullwind could get a second "welcome" quest.
- Should the mainland be **one big map** (seamless, but needs chunked rendering) or **one map per
  region**, joined at the road edges (simpler, but with loading points)? This plan assumes one big
  map with dungeons separate. Per-region maps are the fallback if phone performance suffers.
- How hard should the jump be? This plan has bandits (18) on the Copperhill road as the first
  "you're not ready" wall.
