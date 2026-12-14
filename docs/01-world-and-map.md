# World & Map

## 1. Lore in brief

> Spoiler-free. The full history, secrets included, is in [lore/](lore/README.md).

Long ago, magic in Hollowmere was everywhere: lamps that never needed oil, ploughs that walked,
ships that sailed against the wind. Then, within one lifetime, it went quiet. That time is called
**the Hush**, and the years are still counted from it. It is now **412 AH**.

What followed was a long, hard dark. People rebuilt everything by hand: forges, mills, ferries,
markets. They took pride in crafts their ancestors had forgotten. Today's world is modest and warm.
Magic survives only as fiddly hedge-craft (glyphs) and as the quiet prayers of the Lantern Order.

Lately, small strange things have been happening. You wake on Saltmarrow Isle after a shipwreck,
on the night the old Gullwind light went dark, and you can't remember the voyage.

**Peoples.** Humans live alongside five other peoples, each touched by a different part of the
world:

| People | At a glance | Homeland |
|---|---|---|
| Humans | The most numerous; you are one | Everywhere |
| Burrowen | Small, round, badger-like miners and smiths | Deepforge Halls, Copperhill |
| Hollin | Tall, slow, bark-skinned forest folk | Lumenwood |
| Selkin | Sleek, seal-like sailors and fishers | The coasts, the Drowned Archipelago |
| Kindlings | Small, quick, fire-touched cooks and glassblowers | Cinderpeak, the Halls |
| Skerrow | Tall, bird-like archers and messengers | The Frostspine peaks |

**Factions** (as they present themselves):

| Faction | Where | Public face |
|---|---|---|
| The Crown of Aldmere | Highmoor | A steady kingdom that rebuilt the roads |
| The Lantern Order | Brindlewick, Highmoor | Schools for the crafts, healers, keepers of books; Devotion |
| The Delving Company | Copperhill | Miners and engineers: progress |
| The Hands | Every market town | The craft guilds |
| The Stillwater Watch | Hollowmere's shores | Wardens who keep people off the mere |
| The Listening | Hidden | Cranks who sit by old stones and hum |
| The Glassrunners | Ports | Smugglers |

---

## 2. World map

The world is about **512 × 512 tiles**, split into **64 × 64 chunks**. Underground and dungeon
layers are separate maps, linked by entrances.

```
  W  ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~   N ↑
     ~                    ▲▲▲ FROSTSPINE MTNS ▲▲▲            ▲ CINDERPEAK ▲    ~
     ~   ° ° °               Rimeholt  · Ice Caves             (volcano)       ~
     ~  DROWNED            ▲▲▲▲▲▲▲▲▲▲▲▲▲▲▲▲▲▲▲▲               ░░░░░░░░░░       ~
     ~  ARCHIPELAGO      .......................          ░ THE GREYING ░      ~
     ~   ° Abyssal      GREYWATER    ┌─────────┐        ░  Grey         ░       ~
     ~     Reef °       LAKES        │HIGHMOOR │  ════  ░  Cathedral    ░       ~
     ~   °    °         Sunken       │(capital)│        ░░░ HOLLOWMERE░░░        ~
     ~                  Temple       └─────────┘          ░  the mere░          ~
     ~ ════════ GULLWIND ......  ↓ Deepforge Halls ↓    ░░░░░░░░░░             ~
     ~          PORT    MOSSGROVE   (under Copperhill)   FENWICK                ~
     ~   ⛵              WOODS        COPPERHILL           BOG                   ~
     ~  SALTMARROW    BRINDLEWICK ── Old Quarry                                  ~
     ~   ISLE           (hub)                                                    ~
     ~             ┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄    ♣♣♣♣♣♣♣♣♣♣♣♣♣♣              ~
     ~                SUNSCAR DESERT                ♣ THORNWILD JUNGLE ♣           ~
     ~             Qal'Sera (oasis) · Tomb of Ashur   ♣  (LUMENWOOD hidden    ~
     ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~  deep within) ~
```

Danger generally rises the further you get from Brindlewick, in a ring outwards and to the east.
The player begins in the south-west.

---

## 3. Regions

### EARLY GAME (combat 3–40)

#### 1. Saltmarrow Isle (tutorial)
A small, rocky island with a wrecked ship, a fishing hamlet of 6 NPCs and a lighthouse.
- **Teaches:** movement, chopping, fishing, cooking, mining, smithing a dagger, melee, ranged and
  magic basics, banking.
- **Exit:** the ferryman Old Tamsin takes you to Gullwind once the tutorial quest is done.
- **Secret:** a sealed cave under the lighthouse that you can only open in the late game (hook).

#### 2. Brindlewick (main hub)
A market village on a river with surrounding farms.
- **Services:** bank, general store, Hobb's Arms & Armour, the Lantern Order chapel (later Devotion
  altar), range, furnace, anvil, fishing spots on the river.
- **Nearby:** wheat fields, chicken farm, cow pasture, windmill (flour quest), graveyard.
- **Dungeon:** Brindlewick Sewers.
- **Density:** about 25 NPCs, each with dialogue; 6 quest givers.

#### 3. Mossgrove Woods
Thick forest north of Brindlewick, with a woodcutters' camp and a ranger's lodge.
- **Resources:** normal, oak and willow trees; trout and salmon stream; mushrooms (Foraging, later).
- **Monsters:** forest spiders, wolves, goblins, thornlings (living brambles).
- **Dungeon:** Goblin Warren (boss: Skarg the Warchief); Gnarlroot Hollow (boss: Old Gnarl, Shard I).
- **Landmark:** the Elder Stump, the oldest tree in the woods. People say it speaks once a century.

#### 4. Copperhill & the Old Quarry
Hills to the east with mining villages.
- **Resources:** copper, tin, iron and coal rocks; clay; the Old Quarry has silver and gems.
- **Monsters:** kobolds, rock beetles, bandits on the road.
- **Dungeon:** Old Quarry Depths. It connects down into **Deepforge Halls** (sealed until a mid-game quest).
- **Services:** the best early furnace and anvil cluster.

#### 5. Gullwind Port
A coastal trade town where the ferry arrives.
- **Services:** fishmonger, fishing docks (shrimp, sardine, herring → lobster later), crafting shop,
  sailor's tavern (rumours and quests), and a charter ship to later regions (unlocked by quests).
- **Monsters:** dock rats, smugglers (in the smugglers' cove), seagulls.
- **Secret:** smugglers' tunnel to Mossgrove (agility shortcut).

#### 6. Fenwick Bog
A misty marsh to the east, the early-game "danger" zone.
- **Monsters:** bog toads, bog lurkers, drowned dead, will-o'-wisps (magic-only).
- **Dungeon/boss:** the Bogmother's Mire.
- **Feeling:** first area with poison, dim lighting and real risk.

### MID GAME (combat 40–75)

#### 7. Highmoor (capital of Aldmere)
A walled city on a plateau, with districts: Market, Noble Quarter, Castle, Slums, Cathedral, Docks.
- **Services:** grand bank, trading post (dynamic NPC market), guilds (Warriors', Archers',
  Arcanists', Crafters'), Slaying master Captain Vey, the Lantern Order's grand library.
- **Dungeon:** Highmoor Catacombs (boss: the Bone Abbot).
- **Density:** the largest city, with about 80 NPCs, 10 quest givers, thieving stalls and rooftops
  (agility course).

#### 8. Greywater Lakes
A lake country of fishing villages, standing stones and a flooded temple.
- **Resources:** pike, eel and lake bass; yew and maple trees; herb patches.
- **Dungeon:** the Sunken Temple (water spirits, eel-men; boss: Mother of Eels).

#### 9. Deepforge Halls
The Burrowen's underground halls under Copperhill, shared with the Kindlings. Opens in main
chapter 8; the minecart comes from The Deep tree (T5).
- **Resources:** cobalt, verdite and orichalcum rock; the Great Forge (smithing bonus).
- **Dungeon:** the Under-halls (boss: Kragmaw the Rock Wyrm, Shard IV).

#### 10. Sunscar Desert
Hot sands south of the river. Heat drains your Vitality unless you carry a waterskin.
- **Town:** Qal'Sera, an oasis bazaar (thieving hub and alchemy shop).
- **Dungeon:** Tomb of Ashur (curse mechanics; boss: the Sand-Tyrant Ashur, Shard II).
- **Monsters:** scarab swarms, dune stalkers, mummified guards.

#### 11. Frostspine Mountains
A northern range where cold drains your run energy unless you wear warm clothing.
- **Town:** Rimeholt, the hunters' village.
- **Resources:** frost trout, ironwood trees, hunting game (snow hares, ice lynx).
- **Dungeon:** Rimeholt Ice Caves (boss: the Frost Matriarch Ysolde, Shard III).

#### 12. Thornwild Jungle
A dense south-east jungle with vine-choked paths. Needs a machete and Agility shortcuts.
- **Monsters:** jungle trolls, venomous serpents, giant mantises.
- **Dungeon:** the Overgrown Ziggurat (boss: Iksha the Serpent Priest).
- **Hides:** the way to Lumenwood.

### LATE GAME (combat 75–99)

#### 13. The Greying
Eastern lands where the last old magic died hardest, drained of colour. It is a **hazard zone**:
the Greying builds up over time, and you need wards or potions to stay. Better loot, higher risk.
Tended ground slowly gets its colour back.
- **Dungeon:** the Grey Cathedral (boss: the Pale Cantor, Shard V).
- **Borders:** the shores of Hollowmere, a vast, still lake with white tower tops standing out of
  it (the Raid II entrance).

#### 14. The Drowned Archipelago
Islands half-sunk in the western sea. You reach it by charter ship from Gullwind.
- **Monsters:** Tidebound cultists, abyssal crabs, sea drakes.
- **Dungeon:** Abyssal Reef, an underwater dungeon with an oxygen mechanic (boss: the Drowned King, Shard VI).

#### 15. Cinderpeak
A volcano in the north-east, with lava rivers and fire elementals.
- **Resources:** emberite ore (for top-tier smithing), magma eels.
- **Dungeon:** Heart of Cinderpeak (boss: Vorthax the Ember Drake, Shard VII).
- **Arena:** **The Crucible**, a 30-wave survival arena.

#### 16. Lumenwood
A hidden, glowing forest of the Hollin, deep in Thornwild, where no tree may be cut. Opened by the
Hollin's homeland quests.
- **Resources:** spiritwood trees, starbloom herbs, and the best fishing (glimmerfin).
- **Dungeon:** the Verdant Labyrinth, a puzzle and combat dungeon that shifts each run.
- **Services:** the best Magic, Inscription and Alchemy trainers.

#### 17. Auren Below (raid)
The drowned city under Hollowmere. The final raid.

---

## 4. Travel network

| Method | Unlock | Notes |
|---|---|---|
| Walking/running | Start | Run energy drains and recovers with the Agility level |
| Ferry: Saltmarrow ↔ Gullwind | Tutorial | Free |
| Post-horses (coaching inns) | Reach the inn's stable once | Coins per ride, town to town; see [4.1](#41-post-horses) |
| Charter ships (Gullwind hub) | Quests | To the Archipelago and the Highmoor docks |
| Waystone glyphs | Glyph tree T4 | Teleports to the hubs |
| Singing stones | Late main story | Fast travel between stones once they sing |
| Selkin coast ferries | Tide & Hearth T4 | Along the coasts |
| Fairy rings | Root & Remedy T5 | Between mushroom rings |
| Teleport spells | Magic + Inscription | Home spell to Brindlewick at level 1, 20-minute cooldown |
| Teleport tablets | Inscription | Consumable |
| Agility shortcuts | Agility level | About 40 in the world; they reward the skill |
| Minecart (Copperhill ↔ Deepforge) | The Deep T5 | |
| Caravan (Brindlewick ↔ Qal'Sera) | Light Fingers T4 | |
| Glider lines (between the peaks) | Courier's Road T6 | |
| Task teleports | Shard Hunt T5 | To the current Slaying task's area |

**The travel rule.** Travel keeps to an older age, with magic woven through it. *Mundane* travel
(post-horses, ferries, ships, caravans, the minecart) costs coin and goes from town to town.
*Magic* travel (the home spell, waystones, singing stones) is earned through quests and skills,
and goes to fixed old places. Nothing teleports you anywhere you like for free.

### 4.1 Post-horses

- **Stables at the coaching inns,** each kept by a stablemaster: the Salt & Lantern (Gullwind),
  the Gilded Goose (Brindlewick), then one in each hub as it is built (Copperhill, Fenwick and on).
- **Hire a horse** from the stablemaster. The list shows every stable you've reached on foot
  (talking to its stablemaster marks it). You can't ride to a stable you've never walked to.
- **Coin, not quests:** a ride costs about 15 coins plus 1 coin for every 4 tiles of road
  between the stables (Gullwind to Brindlewick is about 25). Prices show before you pay.
- **The ride is a fade,** like the ferry: a line of text ("You ride the post road east...") and
  you arrive at the far stable, where the horse is left. There is no mount on the map, so no
  riding sprites are needed.
- **Limits:**
  - not while in combat
  - never past a barred gate, or into a dungeon or the wilds; stables are in towns only
  - a courier's charge doesn't go by horse: *Lamp Roads*' sealed parcel must be run ("Ness can
    tell a horse-carried seal")
- **Why hired, not owned:** it keeps walking, run energy and Agility worth something. A personal
  horse that only speeds you up on roads can come later as a reward.

## 5. Density checklist (apply to every 64×64 chunk)

- At least 1 resource cluster (trees, rocks, fishing or herbs)
- At least 1 NPC with unique dialogue
- At least 1 monster group *or* 1 safe point of interest
- At least 1 "secret" (hidden item, examine lore, shortcut or minor easter egg)
- Visual landmark so the chunk is recognizable on the minimap
- No more than ~15 seconds of walking without something interactable
