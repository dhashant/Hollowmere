# Monsters, Dungeons, Bosses & Raids

## 0. Content matrix: a dungeon per style, a boss per milestone (decided 2026-12-13)

This section **overrides sections 2 and 3** where they disagree. Combat content is split by style, so
melee, ranged and magic each have their own climb:

- **27 style dungeons**: one per drop-only tier (9) per style (3). Each comes with an overworld zone
  and its monster families. A dungeon drops its style's pieces of its tier.
  - **Melee dungeons** have tight corridors and armoured foes.
  - **Ranged dungeons** have long sightlines, safe spots and foes that rush you.
  - **Magic dungeons** have warded or elemental foes that only spells hurt well.
  - Each dungeon ends with a dungeon boss that drops the rarer pieces of its tier.
- **15 milestone bosses**: one per style for each milestone gear level (60, 70, 80, 90 and 99). Each
  drops that style's **milestone gear**: a weapon and signature pieces that are the best for their
  level. A milestone boss lives in a lair past the dungeon of the tier below.
- **Difficulty rule** ([03 · 3](03-combat-and-gear.md#3-gear-tiers)): everything can be beaten with
  the tier directly below what it drops:
  - a tier-*n* dungeon with the smithable (or bow, staff or armour) tier 5 levels under it
  - a milestone boss with the drop-only tier 5 levels under it (55 → 60, 65 → 70, 75 → 80, 85 → 90,
    95 → 99)

### 0.1 Style dungeons (27)

Names in *italics* are new and still to be designed in their phase. The others are from section 2
(their old level ranges are replaced by the tier).

| Tier | Level | Melee dungeon · zone | Ranged dungeon · zone | Magic dungeon · zone | Phase |
|---|---|---|---|---|---|
| 1 Warbone | 15 | Goblin Warren (Skarg) · Mossgrove goblin camps | Brindlewick Sewers (Rat-King Grisk, now a full dungeon boss) · Brindlewick farm fields (crows, rats) | *Lighthouse Undercroft* · Gullwind cliffs (gulls, sea sprites) | 1 |
| 2 Rootwoven | 25 | Old Quarry Depths (*Foreman Brask*, kobold) · Copperhill east road (bandits) | Gnarlroot Hollow (Old Gnarl) · Mossgrove wolf ridge | *Wisp Hollows* · Fenwick edge (wisps, will-o'-lights) | 1 |
| 3 Mirewrought | 35 | *Kobold Warrens* · Copperhill kobold mine | *Smugglers' Tunnel* · Gullwind coves (smugglers) | Bogmother's Mire (the Bogmother) · Fenwick Bog (marsh hags, the drowned dead) | 1 |
| 4 Gravewrought | 45 | Highmoor Catacombs (Bone Abbot) · Highmoor barrows | *Thornwild Canopy* · Thornwild outskirts | *Drowned Library* · Greywater shores | 2 |
| 5 Tidecarved | 55 | Deepforge Under-halls · Deepforge deep roads | Sunken Temple · Greywater islets | Tomb of Ashur · Sunscar dunes | 2 |
| 6 Frostbound | 65 | Rimeholt Ice Caves (Ysolde) · Frostspine passes | Overgrown Ziggurat (Iksha) · Thornwild heart | *Mirage Halls* · Deep Sunscar | 2 |
| 7 Thornscale | 75 | Heart of Cinderpeak · Cinderpeak slopes | Grey Cathedral · Greying fringe | Abyssal Reef · Drowned Archipelago | 3 |
| 8 Greyward | 85 | *Greying Trenches* · Greying core | *Stormbreak Spire* · Highmoor peaks | *Lumenwood Hollows* · Lumenwood | 3 |
| 9 Starfallen | 95 | *The Ashen Vault* · Cinderpeak caldera | *The Wreck Maze* · outer Archipelago | Verdant Labyrinth · Lumenwood heart | 3 |

The Contract Spire (Slaying) stays outside the matrix.

### 0.2 Milestone bosses (15)

| Milestone | Melee | Ranged | Magic | Lair past | Phase |
|---|---|---|---|---|---|
| 60 | Kragmaw the Rock Wyrm | Mother of Eels | Sand-Tyrant Ashur | the tier-5 dungeons (55) | 2 |
| 70 | Sir Ardent, the Last Oathkeeper | *The Crypt Huntmaster* | *The Sunken Archivist* | Raid I wings, one per style (65) | 2 |
| 80 | Vorthax the Ember Drake | The Pale Cantor | The Drowned King | the tier-7 dungeons (75) | 3 |
| 90 | Cinder Colossus (the Crucible) | *Skyrender, the Storm Roc* | *The Thousand-Eyed Bloom* | the tier-8 dungeons (85) | 3 |
| 99 | The Lady of the Mere, blade form | The Lady of the Mere, bow form | The Lady of the Mere, star form | Raid II (95) | 3 |

- **Raid I** splits its last rooms into three style wings. Each wing ends in its 70 boss and drops a
  Choirglass set for that style.
- **Raid II** ends with the Lady of the Mere, whose form follows the style you bring. Each form drops that
  style's Awakened Heartwell gear (the Heartwell blade, the Gale-strung bow and the Lament staff, awakened, and the Auren armour).
- **Shard bosses.** Old Gnarl, Ashur, Ysolde, Kragmaw, the Pale Cantor, the Drowned King and
  Vorthax each guard a Shard. Besides their unique and tier drops, each drops its very rare
  **Shard set** ([03 · 3](03-combat-and-gear.md#shard-sets-7-very-rare-from-the-shard-bosses)), in the
  Path variant you chose at that Shard.
- **Former bosses now run dungeons:** the Bone Abbot, Ysolde and Iksha (Ysolde's and Iksha's lairs
  are folded into their dungeons). Their uniques become the rare pieces of those dungeons' tiers.
- **Every boss drops what it wields** (decided 2026-12-15): its own weapon, as drawn, is a rare
  unique in its style (twin blades drop as twin blades), with a quirk fitting the boss. Major bosses
  and raids (not minor bosses like Grisk, who keep a weapon and a trinket) also drop a themed armour **set** (what they wear, in their style), each piece a rare drop, with a
  set effect for wearing it together, not just weapons and trinkets. Grisk's
  drain-fork is a two-tile fork with *Vermin bane* (`equip.bane`: hits on rats always find the weak spot).
- **No purely cosmetic drops** (decided 2026-12-15): a single-player game has no one to show off to, so
  every unique needs an effect or a use, or it isn't dropped. Grisk's crown: rats take its wearer
  for their king and never start a fight (`equip.kinship`).
- **Meta balance pass** (once all content is in): check every drop, unique and set against the
  others so none is dead (never worth using), and tune rates and stats.

---

## 1. Monster roster (by band)

The level is the monster's combat level. Weakness is the style that hits it best.

### Early (lvl 1–45)

| Monster | Lvl | Where | Weakness | Notable drops |
|---|---|---|---|---|
| Chicken | 1 | Brindlewick farm | Edge | Feathers, raw chicken |
| Giant rat | 3 | Sewers, docks | Any | Bones, rat tail (quest) |
| Cow | 2 | Pasture | Point | Cowhide, beef |
| Cliff goat | 2 | Saltmarrow cliffs | Point | Goat hide |
| Seagull | 3 | Gullwind cliffs | Ranged | Feathers |
| Glittering rat | 12 | Brindlewick farm (a quest) | Blunt (resists an edge) | — |
| Rat-King Grisk | 18 | Brindlewick Sewers | Blunt | Iron (stand-in for Warbone); uniques: Grisk's drain-fork (1/40), crown (1/64: a quest shortcut; rats never start a fight with its wearer) |
| Goblin | 5 | Mossgrove | Blunt | Coins, bronze gear |
| Goblin archer | 9 | Goblin Warren | Melee | Arrows |
| Forest spider | 8 | Mossgrove | Edge | Spider silk (Crafting) |
| Wolf | 12 | Mossgrove north | Point | Wolf pelt, bones |
| Thornling | 14 | Mossgrove | **Ember** magic | Seeds, nature glyph shards |
| Kobold | 11 | Copperhill | Point | Ore, picks |
| Rock beetle | 16 | Old Quarry | Blunt | Gems (rare) |
| Bandit | 18 | Copperhill road | Any | Coins, steel gear |
| Smuggler | 20 | Gullwind cove | Ranged | Coins, keys |
| Goblin shaman | 22 | Goblin Warren | Melee | Glyphs |
| Skeleton | 24 | Graveyard, catacombs | Blunt | Bones, iron gear |
| Bog toad | 26 | Fenwick | Ranged | Toad legs (food), poison sacs |
| Marsh hag | 32 | Fenwick | Ranged | Herbs, hag's eye (quest) |
| Drowned dead | 35 | Fenwick | Blunt | Bones, cobalt gear |
| Will-o'-wisp | 38 | Fenwick | **Magic only** | Wisp essence (Inscription) |
| Gnarled treant | 40 | Gnarlroot Hollow | Ember / Edge | Oak and willow logs, seeds |

### Mid (lvl 45–100)

| Monster | Lvl | Where | Weakness | Notable drops |
|---|---|---|---|---|
| City guard | 28 | Highmoor | — | (thieving/hostile only in quests) |
| Ghoul | 48 | Highmoor Catacombs | Blunt | Bones, Devotion relics |
| Wraith *(Slaying 55)* | 62 | Catacombs depths | Magic | Wraith essence, rare ring |
| Eel-man | 52 | Sunken Temple | Edge | Fish, eel-skin |
| Water spirit | 58 | Sunken Temple | Stone magic | Tide glyphs |
| Cave troll | 60 | Deepforge Under-halls | Point | Big bones, verdite |
| Rock wyrmling | 70 | Under-halls | Blunt | Wyrm scale |
| Scarab swarm | 50 | Sunscar | Ember magic | — |
| Dune stalker | 64 | Sunscar | Ranged | Snakeskin, coins |
| Mummified guard | 72 | Tomb of Ashur | Ember magic | Linen, cursed relics |
| Snow lynx | 55 | Frostspine | Point | Pelt (warm clothing) |
| Frost troll | 74 | Frostspine | Ember magic | Big bones, ironwood logs |
| Ice wraith *(Slaying 65)* | 82 | Ice Caves | Ember magic | Frost core |
| Marsh drake | 66 | Fenwick depths (mid unlock) | Point | **Marsh drake hide** |
| Ash drake | 84 | Cinderpeak foothills | Point | **Ash drake hide** |
| Jungle troll | 78 | Thornwild | Ranged | Big bones, seeds |
| Venom serpent | 68 | Thornwild | Edge | Snakeskin, venom gland |
| Giant mantis | 90 | Overgrown Ziggurat | Blunt | Mantis blade (rare) |
| Highmoor knight (rogue) | 80 | Castle quests | Magic | Orichalcum gear |

### Late (lvl 100–200)

| Monster | Lvl | Where | Weakness | Notable drops |
|---|---|---|---|---|
| Ashen hound | 105 | the Greying | Ranged | Duskiron ore, grey cores |
| Greyed soldier | 118 | the Greying / the mere's shore | Blunt | Duskiron gear |
| Pale acolyte | 125 | Grey Cathedral | Ranged | Glyphs, relics |
| Plague abomination *(Slaying 80)* | 150 | Grey Cathedral | Magic | **Rare: Rotfang dagger** |
| Tidebound cultist | 110 | Archipelago | Melee | Coins, Tide glyphs |
| Abyssal crab | 120 | Abyssal Reef | Blunt | Crab shell (Crafting) |
| Storm drake | 140 | Archipelago peaks | Point | **Storm drake hide** |
| Deep horror *(Slaying 85)* | 160 | Abyssal Reef | Magic | **Rare: Abyssal tendril whip** |
| Fire elemental | 130 | Cinderpeak | Tide magic | Ember glyphs, emberite |
| Magma golem | 145 | Heart of Cinderpeak | Blunt | Emberite ore |
| Lumen sentinel | 155 | Verdant Labyrinth | Varies (shifts) | Spiritwood, starbloom seeds |
| Raw echo *(Slaying 92)* | 190 | Greying rifts | Song magic | **Rare: Song shard** |

The bottom row in each band is a **Slaying-exclusive monster**. It drops a top-tier item that's
competitive with boss uniques, so Slaying is a real alternative progression path.

---

## 2. Dungeons (17)

**Earlier location outline:** this list predates the 27-style-dungeon matrix in section 0, which
overrides its count and level ranges. Keep the list for location and mechanic ideas; it is not a
separate set of 17 additional dungeons or a description of what has been built.

Every dungeon has: a themed tileset and music track, at least 1 Agility or Thieving shortcut, a
"deep" area with tougher monsters, and either a boss or a quest objective.

| # | Dungeon | Region | Lvl range | Boss / objective | Mechanic gimmick |
|---|---|---|---|---|---|
| 1 | Brindlewick Sewers | Brindlewick | 3–15 | Rat-King Grisk (mini; built in Phase 1 S8) | Valves open new paths; a pipe squeeze (Agility 5); the town grate after *Rats in the Cellar* |
| 2 | Goblin Warren | Mossgrove | 5–25 | **Skarg the Warchief** | Alarm gongs summon packs if seen |
| 3 | Old Quarry Depths | Copperhill | 10–30 | Mine collapse puzzle → Deepforge gate | Unstable floors (fall to lower level) |
| 4 | Gnarlroot Hollow | Mossgrove | 20–40 | **Old Gnarl** (Shard I) | Roots grab you; cut them with an axe |
| 5 | Bogmother's Mire | Fenwick Bog | 28–45 | **The Bogmother** | Poison fog; lanterns push it back |
| 6 | Highmoor Catacombs | Highmoor | 35–65 | **The Bone Abbot** | Light/dark sections, undead respawn unless their altars are broken |
| 7 | Sunken Temple | Greywater | 45–65 | **Mother of Eels** | Water level rises and falls with levers |
| 8 | Deepforge Under-halls | Deepforge | 50–75 | **Kragmaw the Rock Wyrm** (Shard IV) | Mine-cart rides, cave-ins |
| 9 | Tomb of Ashur | Sunscar | 50–75 | **Sand-Tyrant Ashur** (Shard II) | Curse stacks; traps (Thieving disarms) |
| 10 | Rimeholt Ice Caves | Frostspine | 55–80 | **Frost Matriarch Ysolde** (Shard III) | Sliding-ice puzzles, cold meter |
| 11 | Overgrown Ziggurat | Thornwild | 65–90 | **Iksha the Serpent Priest** | Venom; vine growth blocks paths over time |
| 12 | The Contract Spire | Highmoor | 40–150 | Slaying-only tower (10 floors) | One floor per Slaying tier |
| 13 | Grey Cathedral | the Greying | 100–130 | **The Pale Cantor** (Shard V) | Greying meter; consecrated zones |
| 14 | Abyssal Reef | Archipelago | 110–140 | **The Drowned King** (Shard VI) | Oxygen; air bubbles |
| 15 | Heart of Cinderpeak | Cinderpeak | 120–160 | **Vorthax the Ember Drake** (Shard VII) | Lava flows shift; fire-resistance gear |
| 16 | Verdant Labyrinth | Lumenwood | 130–170 | Shifting rooms; Lumen trial | Layout is procedurally assembled from hand-made rooms each run |
| 17 | The Crucible | Cinderpeak | Wave arena | 30 waves → **Cinder Colossus** | No food on the floor; prep matters |

---

## 3. Bosses (13)

Design rules:
- Each boss teaches or tests **one new mechanic**, layered on what came before.
- **Every dungeon and boss can be beaten with the gear tier directly below the tier it drops**, and
  most of its damage can be avoided with good technique (see
  [03 · 1.1 and 3](03-combat-and-gear.md#11-combat-favours-technique-over-gear-decided-2026-12-13)).
- Each dungeon band drops one **drop-only tier**: its monsters and minions drop the common pieces,
  and the boss drops the rest plus its unique.
- **Every boss has a type** (§3.0), and the bosses of each band cover the types between them, so no
  two fights in a row ask for the same thing.
- **Honest about what it takes** (decided 2026-12-14, after a playtest died to Grisk at Combat 5
  with a "Combat level 10" hint):
  - The quest or the dungeon's entrance names the levels and setup the boss really needs, per
    stat. For example: "Attack, Strength and Defence about 10, Vitality 13, food that heals 5+".
  - Those numbers come from the fight simulator: the lowest setup with which a skilled bot wins
    95% of runs.
  - A boss's level is coloured by how it compares with yours, in menus and on hover.
  - The door to a boss room warns you once when you're well below that setup.

### 3.0 Boss types (decided 2026-12-14)

Each boss has one **main type** and may have a second. A band's bosses use different main types.

| Type | What it tests | How it's built | Simulator check |
|---|---|---|---|
| **Damage check** | Killing fast enough | An enrage, a heal or a stream of adds that wins a long fight; the mechanics are simple | A skilled bot at the recommended setup wins ≥ 95%; with damage 20% lower it loses most runs |
| **Technical** | Playing well | Telegraphs, interrupts, positioning, patterns that change by phase; light on stats, hard on mistakes | A skilled bot one tier below wins ≥ 95%; a careless bot with *better* gear loses most runs |
| **Gear check** | Bringing the right thing | Needs a property, not a higher tier: a damage type (blunt for bone), an element, a light, a resist charm, a shield against a breath | A skilled bot without the item loses most runs; with it (and the tier below) it wins ≥ 95% |
| **Skill check** | A non-combat skill in the fight | Agility to cross a breaking floor, Firemaking to burn what heals it, Thieving to disarm, Mining to crack its armour, Fishing or Cooking mid-fight | A skilled bot below the skill level loses most runs, or takes far longer; at the level, ≥ 95% |
| **Endurance** | Managing supplies | A long fight with steady drain (Devotion, food, ammo) and few breaks | A skilled bot with the recommended supplies wins ≥ 95%; with half of them it loses most runs |

- **Gear checks never ask for a higher tier.** The tier rule above still holds. They ask for the
  right kind of thing, which the band's quests or shops make available, and the journal hints at
  it beforehand.
- **Skill checks name their skill and level up front.** The skill comes from the band's own
  trees, so a player following the story has it.
- Each type gets its own simulator bot or rule (`game/bossSim.ts`), on top of the skilled and
  careless bots.

**Phase 1 bosses:**

| Boss | Where | Main type | Second |
|---|---|---|---|
| Rat-King Grisk (built) | Brindlewick Sewers | Damage check | Technical (interrupt the gnash) |
| Foreman Brask | Old Quarry Depths | Skill check (Mining: crack his ore plating) | Damage check |
| Skarg the Warchief | Goblin Warren | Damage check (kill before the adds pile up) | Endurance |
| Old Gnarl | Gnarlroot Hollow | Technical (root bursts) | Skill check (burn the saplings with a tinderbox) |
| Lighthouse Undercroft boss | Gullwind | Gear check (a lit lantern against the dark) | Technical |
| Smugglers' Tunnel boss | Gullwind coves | Technical (ambushes and line of sight) | Skill check (Thieving: disarm the traps) |
| Wisp Hollows boss | Fenwick edge | Gear check (a warding charm against the drain) | Endurance |
| Kobold Warrens boss | Copperhill | Endurance (a long dig, waves) | Skill check (Agility: the collapsing floor) |
| The Bogmother | Bogmother's Mire | Technical (switching styles and wards) | Endurance (poison) |

### Phase 1 mechanic plan (decided 2026-12-21)

No two Phase 1 bosses share a signature mechanic: a boss that merely adds adds to the last one is
a reskin. Each needs one engine feature, scoped here before the slice that builds it.

| Boss | Signature mechanic | Engine work |
|---|---|---|
| Grisk (built) | Melee adds beside him; interrupt the gnash | none |
| Skarg (built) | Ranged adds across the hall; the cleave to interrupt | `summon.from: 'edge'` (built) |
| Foreman Brask | Ore plating: it soaks damage until cracked with a pickaxe (Mining), then he is exposed for a few ticks; falling rock tiles | a boss "armour" counter plus an `act` on the boss that removes it |
| Old Gnarl (built) | Root bursts on marked tiles; heals while saplings live, so put them out (a tinderbox burns one at a touch; there is no Firemaking skill) | `shape: 'roots'` (a scatter of tiles round you, always your own) and `BossDef.regrow` (heal per living add) |
| Bogmother | Switches style ward (melee, ranged, magic) on a cue; poison fog that lanterns push back | a per-phase "ward" that blocks one damage type, readable from her pose |
| Lighthouse boss | Dark: it can't be hit or seen unless you carry a lit lantern | a light check on the player's hit |
| Smugglers' boss | Ambush from hiding; line of sight; traps to disarm | hidden NPCs revealed by proximity, trap objects |
| Wisp Hollows boss | A drain that needs a ward charm | a worn-item check on the boss's drain tick |
| Kobold Warrens boss | Waves from burrows; the floor collapses to Agility | timed tile collapse (the quarry's collapse code) |

Build order follows the dungeons (S17–S20): each slice adds its one feature, with a simulator check
and a test that the feature does what the table says.

### Early

**Skarg the Warchief** (lvl 32): Goblin Warren
- Phases: (1) melee slams and a long cleave you interrupt; (2) at 50% HP he blows a horn and **two goblin archers take the far side of the hall** (built, `summon.from: 'edge'`); (3) enrage, faster attacks.
- **Teaches:** adds management (the archers shoot across the hall, so you go to them or break line of sight), eating under pressure. Grisk's adds are melee rats beside him, so the two fights ask for different things.
- Drops: Skarg's Cleaver (1/32), steel gear, quest item.

**Old Gnarl** (lvl 40, built in S17): Gnarlroot Hollow, **Shard I**
- Telegraphed root-burst tiles (move off the marked ground). From 75% he wakes saplings (2, then 3, then 3) that heal him 1 HP every
  3 ticks each while they live: cut them down, or use a tinderbox on one (it burns at a touch). Weak to an edge.
- **Teaches:** dodge telegraphs, prioritize targets, use the style weakness.
- Drops: the Gnarlwood Shortbow (1/40; the variant of the Path chosen at Shard I, none before), Rootwoven pieces, oak and willow logs; **Thornheart** set pieces on repeat kills only (1/64, from those you lack, certain after 160 misses); Shard I (quest).

**The Bogmother** (lvl 60): Bogmother's Mire
- Poison pools, spits ranged attacks, then submerges and pops out at a random lily pad. Two styles
  (Magic and Ranged).
- **Teaches:** style switching and protection blessings (Ward from Ranged is introduced right before this).
- Drops: Bogmother's Hex-charm (1/50), herbs, marsh drake egg (pet, 1/1000).

### Mid

**The Bone Abbot** (lvl 110): Highmoor Catacombs
- Resurrects skeletons from bone piles; you destroy the piles with blunt weapons. Prayer drain.
- **Teaches:** resource pressure (Devotion points).

**Mother of Eels** (lvl 125): Sunken Temple
- Rising water: stand on the raised platforms when the water floods. Eel tentacles attack from the edges.
- **Teaches:** positioning by phase.

**Sand-Tyrant Ashur** (lvl 150): Tomb of Ashur, **Shard II**
- Curse stacks reduce your stats; cleanse at the four braziers (lighting them takes 2 ticks).
  Summons sand golems.
- **Teaches:** debuff management.

**Frost Matriarch Ysolde** (lvl 170): Ice Caves, **Shard III**
- Freezes tiles; frozen players take bonus damage. Ice-spike lines telegraphed across the arena.
  Alternates Magic and Melee by phase.
- **Teaches:** protection-blessing switching on phase change.

**Kragmaw the Rock Wyrm** (lvl 190): Under-halls, **Shard IV**
- Burrows, then emerges under the player (you see a tremor tile). Falling rocks. Armour plates must be
  broken with blunt hits before other damage counts.
- **Teaches:** damage-type switching mid-fight.

**Iksha the Serpent Priest** (lvl 200): Overgrown Ziggurat (optional boss)
- Venom (stronger than poison), snake totems that need killing, and a vine-wall maze arena.

### Late

**The Pale Cantor** (lvl 290): Grey Cathedral, **Shard V**
- Darkness: light radius shrinks, and you carry a lantern. The Greying stacks (colour drains from the screen). Splits into three
  reflections; only the real one casts a shadow.
- **Teaches:** observation under pressure.

**The Drowned King** (lvl 320): Abyssal Reef, **Shard VI**
- Oxygen timer. Tidal waves push you across the arena. Summons Tidebound. Trident throws:
  prayer-flick-style switching between Ranged and Magic.

**Vorthax the Ember Drake** (lvl 350): Heart of Cinderpeak, **Shard VII**
- Fire breath cone (stand behind him or wear the shield), flight phase that rains lava (moving
  telegraphs), and a final phase where the arena floor collapses tile by tile.
- **Teaches:** everything together. This is the hardest non-raid boss.

---

## 4. Raids

Raids are multi-room instanced runs (~30–60 min). Each raid's rooms cover several boss types
(§3.0). This is single-player, so raids support:
- **Solo** (scaled HP and damage), *or*
- **Up to 2 hired mercenary companions** (AI roles: Tank, Healer or Striker; hired in Highmoor and
  levelled by bringing them on raids). Companions make raids feel like a group without online play.

**Points system:** damage, kills, puzzle completions and taking no damage on mechanics all earn points.
More points means a higher unique chance at the end chest.

### Self-contained raids (decided 2026-12-14)

Some raids are **self-contained**: everything the run needs is found and made inside.

- **Before you go in:**
  - You go in with only your worn gear and your tools.
  - The entrance asks you to bank the rest, with one tap.
- **Inside:**
  - The raid has its own fishing spots, herb patches, trees and ore.
  - It has its own range, mixing bench and fletching table.
  - Raid-only recipes make food, potions, arrows and glyph stones.
- **Raid-bound supplies.** Everything made inside is bound to the raid and crumbles when you
  leave, so the raid can't be farmed for supplies.
- **Skills matter, but don't lock you out.** Higher gathering and making levels gather faster and
  make better supplies. Even level 1 can gather enough to finish.
- **Gathering is part of the run.** About 15% of the run's time goes to gathering and making,
  spread between fights rather than in one long chore.
- **Points.** Supplies made well (no burnt food, no wasted herbs) count toward the end chest.
- **Who:** Raid I is self-contained. Raid II is bring-your-own: it's the finale, and you bring
  your best. Hard modes keep each raid's choice.

### Raid I: Crypt of the Sunken Crown (rec. combat 75+, after Shard IV), self-contained

Beneath Highmoor, the old royal crypt where the crown's founding knights were entombed.

| Room | Type | Content |
|---|---|---|
| 1. The Antechamber | Provisioning | The raid's first supplies: fish, herbs, wood and ore for raid-only food, potions and arrows (gathering skills speed it up). Later rooms each have a small supply nook |
| 2. Hall of Oaths | Combat | Waves of oathbound knights; kill them in order of their oath sigil |
| 3. Mirror Vault | Puzzle | Rotate mirrors to light the seal (shifts per run) |
| 4. The Ossuary | Combat | Bone Colossus (mini-boss), blunt plates |
| 5. Crown Chapel | Boss | **Sir Ardent, the Last Oathkeeper**: melee/magic hybrid, sigil mechanics; at 30% he calls ghost knights |

**Uniques:** Choirglass set (helm, body, legs), Oathkeeper's Blade, Sigil Shield, Devotion scroll
(*Lantern's Grace* blessing), pet *Little Ardent*.

**Story:** you learn what the crown's founders hid, which sets up the late game.

### Raid II: Auren Below (rec. combat 110+, all 7 Shards)

The finale: the drowned city under Hollowmere, down to the Heartwell. Its wings get harder with
each Shard set into the remade Choirglass.

| Wing | Content |
|---|---|
| 1. The Drowned Streets | Fight through the city's drowned echoes; plant Choirglass beacons to hold air and light |
| 2. The Wellwrights' Court | **The Gilded Three**: three bosses fought together, each mirroring an earlier boss mechanic |
| 3. The Library of Light | Puzzle: rebuild the city's last records from fragments (lore payoff) |
| 4. The Heartwell Stair | Gauntlet down a collapsing shaft while raw Song lashes the walls |
| 5. The Heartwell | **The Lady of the Mere**: 4 phases, one per combat style, then a final phase that follows your Path ([lore/04 §2](lore/04-quests.md#2-the-main-story-the-listeners-song)) |

**Uniques:** the Heartwell blade, the Gale-strung bow and the Lament staff, awakened, Auren armour sets (3 styles × 3 pieces),
the *Heartsong* blessing scroll, *Shardling* pet, cosmetic *Mere-light circlet* (the Hard Mode finale).

### Hard modes (endgame phase)
- **Crypt — Penitent Mode** and **Auren — Deep Mode**: more mechanics, timers and better drop
  weighting. Cosmetic recolours of uniques.
