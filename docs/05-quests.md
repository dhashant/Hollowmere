# Quests

> Spoiler-free. Every quest's story, choices and twists are in
> [lore/04-quests.md](lore/04-quests.md) (spoilers). This page gives the structure and the rules.
> Reworked 2026-12-14; it replaces the old *Starfall Chronicle* plan.

There are about 130 quests, in three kinds:

| Kind | How many | What it is |
|---|---|---|
| **Main story** | 12 chapters | The story of the realm. Later chapters need skill-tree quests done |
| **Skill trees** | 14 trees × 8 quests = 112 | A chain of quests for every skill. Each one unlocks the next, harder one |
| **Side quests** | About 6 per band | Quests tied to a place, not a skill |

Completing quests gives **Renown**. Some content needs a Renown total; for example, the Champions'
Hall needs 100.

> **Branching:** many quests have choices that change factions, gear variants and later quests.
> The mechanics are in [07-story-branching.md](07-story-branching.md).

## Quest design rules

1. **Every quest unlocks something** permanent: an area, shortcut, method, spell, blessing, item,
   shop, travel route or boss. An XP lamp alone is not enough.
2. **Mix the verbs.** Each quest has at least two of these: combat, puzzle, skill check,
   exploration, dialogue choice, stealth.
3. **Each quest is a whole small story**, never a list of errands.
4. **Reuse the world.** Quests send you back through earlier areas with new eyes: new dialogue,
   changed NPCs, revealed secrets.
5. **Memorable characters.** Every quest giver gets a personality, and a running joke or a payoff
   in a later quest.
6. **Harder as it goes on.** Every quest has a difficulty label from the ladder below, and each
   quest in a chain is harder than the one before it.
7. **Never a chore.** Quests are diverse, inventive, fun, challenging and puzzling. Asked for
   2026-12-14.
   - **The checklist.** Every quest needs:
     - a signature moment the player will remember
     - a puzzle or a twist
     - a different main activity from its neighbours in the chain
     - the skill used as the tool that solves the problem
     - something that changes in the world
     - everything the puzzle needs in reach: the giver hands over any material, letter or note the
       quest refers to (a letter is a readable item, not only a lore piece), gives it again if
       it's lost, and the journal says where to get anything else. Asked for 2026-12-14
   - **Banned as a whole quest** (fine as one small step):
     - kill N
     - bring N
     - walk to A and talk, then walk to B and talk
     - a slow escort
     - a hidden item with no clue
   - **Variety.** Each tree uses at least five kinds of challenge from this palette:
     - deduction
     - riddles and codes
     - spatial puzzles
     - timing
     - crafting as a puzzle
     - chases and races
     - stealth and social
     - set-piece fights with a rule
     - sensing and Listening
     - management under pressure
     - choices with weight
   - The full checklist is in [lore/04 §9](lore/04-quests.md#9-rules-for-writing-a-quest).

8. **No filler, in quests or any content** (asked for 2026-12-17). Side quests follow every rule
   above, and so does every dungeon, boss, shop, NPC and item. Each must pay the player in at
   least one of these ways, and the quest or its design notes name which:
   - **Lore:** it reveals something about the world or its history.
   - **Gear:** it leads to a weapon, armour piece or tool, or a way to earn one.
   - **XP:** meaningful XP, not a token lamp.
   - **Automation:** it saves effort for good (an ore box, a shortcut, a bank or travel route,
     "make X" amounts, a helper).
   - **Perks:** a permanent bonus, unlock or ability.
   **Coins count only as a vast amount** (a payout that really moves your wealth, sized once the
   economy is balanced, see [06 §3](06-systems-and-economy.md)). A small coin reward alone, or one
   thin reward, is cut or merged into another quest.

9. **Side quests pay in things worth the detour** (asked for 2026-12-17). Most give just **one** of
   these; no quest needs to give them all, and none is required. Use the list as inspiration, not
   a checklist:
   - **Faster XP for slow skills:** a tool, method or teacher that speeds up a skill that is slow to
     train.
   - **Unique gear** that beats the best creatable item of its tier (still not a step past the tier
     above; see [03](03-combat-and-gear.md)).
   - **Unique gear add-ons** that interlock with a skill: a rune, binding, whetstone, lining or
     enchantment that only that skill can fit to a piece of gear.
   - **Automation and fast tracks:** ore boxes, "make X" amounts, helpers that work while you are
     away, shortcuts, teleports, travel routes and useful locations that stay open.
   - **Help with the main story:** a tool, key, ally, piece of lore or fight advantage that a main
     quest or boss can use (the Reed charm shortens the Bogmother fight by a phase). The main story
     stays finishable without any side quest, so this help is a convenience, a shortcut or a
     better branch, never a lock.
   The journal or the giver hints at what the quest will give. Rule 8 still applies: coins alone
   only count when the sum is vast.

### The difficulty ladder

A quest is harder in five ways at once: it is longer, its fights are tougher, its puzzles are
deeper, it asks more of other skills, and failing it costs more.

| Tier | Level | Label | Length | Fights | If you fail |
|---|---|---|---|---|---|
| T1 | 1 | Novice | 3–5 steps, 5–10 min | None, or weak creatures | Nothing is lost |
| T2 | 10 | Novice | 5–7 steps, 10–20 min | Up to combat 15 | Nothing is lost |
| T3 | 25 | Adept | 6–9 steps, 20–30 min | A mini-boss near combat 25–30 | Death is possible; quest items are kept |
| T4 | 40 | Veteran | 8–12 steps, 30–45 min | A boss-style fight near combat 40 | A failed section restarts |
| T5 | 55 | Veteran | 10–14 steps, 45–60 min | A phased fight near combat 55 | Consumables needed; failure costs materials |
| T6 | 70 | Master | 12–16 steps, 1–1.5 h | A full boss near combat 70 | A crafted quest item can be lost |
| T7 | 85 | Legend | 15–20 steps, 1.5–2 h | A boss that tests the tree's own skill mid-fight | As T6; the final test has a retry cooldown |
| ★ | 99 | Grandmaster | A capstone challenge | Optional | Retry freely |

- **Levels are a floor, not the difficulty.** A level-55 quest is hard *for a level-55 player*.
- **Quest fights pass the fight simulator.** A skilled bot in the usual gear for that level wins at
  least 95% of runs. From T4 up, a careless bot loses most runs.
- **New mechanics come early.** T1–T3 teach mechanics; from T4 up, quests combine what has already
  been taught.
- **Main chapters use the same labels:**

  | Chapters | Label |
  |---|---|
  | 1–2 | Novice |
  | 3–4 | Adept |
  | 5–6 | Veteran |
  | 7–9 | Master |
  | 10–11 | Legend |
  | 12 | The final raid |

---

## 1. Main story (12 chapters)

| Ch | Band | Where | Needs (besides the previous chapter) | Label |
|---|---|---|---|---|
| 1 | Early | Saltmarrow | — (built: *Washed Ashore*) | Novice |
| 2 | Early | Brindlewick | — (built: *The Lantern's Call*) | Novice |
| 3 | Early | Mossgrove | One tree at T2 | Adept |
| 4 | Early | Copperhill | The Deep T2 | Adept |
| 5 | Early | Gnarlroot Hollow | Combat 30, any one T3. Shard I and the first Path choice | Veteran |
| 6 | Mid | Fenwick and Hollowmere's shore | Any three T3 | Veteran |
| 7 | Mid | Highmoor | Light Fingers T4 **or** Vigil T4 | Master |
| 8 | Mid | Deepforge Halls | The Deep T4 | Master |
| 9 | Mid | Frostspine and Greywater | Any two T5. Shards II–IV | Master |
| 10 | Late | The Greying | Any three T5. Shards V–VI | Legend |
| 11 | Late | Deepforge, then the mere | Four specific T6s. Shard VII and the final Path commitment | Legend |
| 12 | Late | Auren Below (Raid II) | Combat 85 | Raid |

---

## 2. Skill trees (14)

Paired skills share a tree, as in the Skills tab. Each tree has seven tiers (levels 1, 10, 25, 40,
55, 70 and 85) and a Mastery quest at 99. In a shared tree the second skill needs a few levels less.

| Tree | Skills | Hosted by |
|---|---|---|
| The Deep | Mining › Smithing | Burrowen and Kindling smiths; Brann |
| Tide & Hearth | Fishing › Cooking | Gullwind's fishers and cooks; the Selkin |
| Hide & Glass | Hunting › Crafting | Corra, Ranger Ilsa, a Kindling glassblower, a Skerrow hunter |
| Root & Remedy | Foraging › Alchemy | Wynne, a Hollin healer, a woman of Fenwick |
| Bough & Bow | Woodcutting › Fletching | Ash, the woodcutters' camp, the Hollin, a Skerrow fletcher |
| The Glyph Tree | Magic + Inscription | Tobiah, and others |
| The Field | Farming | Miller Bess, Farmer Odo |
| The Courier's Road | Agility | Cartographer Fen, couriers |
| Light Fingers | Thieving | Sergeant Cord, smugglers, desert caravaneers |
| The Vigil | Devotion | Sister Maren, Brother Aldous, the Lantern Order |
| The Glass War Schools | Attack, Strength, Defence | Sergeant Cord, a Highmoor master, Burrowen shield-sisters |
| The Winter Healers | Vitality | Wynne, the Order's infirmary |
| Straight Shot | Ranged | Ash, Ranger Ilsa, the Rimeholt Wardens |
| The Shard Hunt | Slaying | Innkeeper Pell, Tobiah, a Shard-hunter |

- **Crossing.** From T4 up, most tiers also need a tier of another tree or a main chapter, so the
  trees form a web. A data test checks that the web has no cycles and that every tier can be
  reached.
- **Built quests** are the early tiers: *Ore and Anvil*, *Mending Ways*, *Tall Tales*,
  *Feathers and Flight*, *The Lantern's Light*, *Flour Power*, *The Unfinished Map* and *Rats in the
  Cellar*.

### Rewards

Each tier gives at least two of:
- a new method: a spot, recipe, area or action
- a tool or gear
- a lore piece: fragments of collectible old texts
- an XP lamp
- quality of life: automation, quick travel or storage
- faction standing

Quality-of-life automation builds up from the game's tick count while you're away, up to a cap.
It never runs from the wall clock.

**Best-in-slot gear from quests.** It covers these slots:
- hands, feet, neck, ring, cape and ammo
- the best tool in each gathering and making skill

Boss drops stay best for head, body, legs, shield and weapon. The only best-in-slot quest weapons
come from the last chapters, in a Path variant, and Raid II awakens them to their 99 form. No quest
gear is ever needed to beat a boss.

---

## 3. Side quests

| Band | Quests |
|---|---|
| Early (Phase 1) | *A Hen's Tale* (built), *Hammer Time*, *Ghosts of Brindlewick*, *Warchief's Toll*, *The Lighthouse Keeper*, *The Bogmother* |
| Mid and late | Designed with each region. Each side quest passes rule 8: it pays in lore, gear, XP, automation or a perk, never filler |

Some older side quests became skill-tree tiers:

| Old side quest | Now |
|---|---|
| *The Copper Crisis* | The Deep T3 |
| *Clay & Kiln* | Hide & Glass T3 |
| *Toil and Trouble* | Root & Remedy T3 |
| *Lost in the Woods* | Straight Shot T2 |
| *Wolf at the Door* | Straight Shot T3 |
| *Cargo of Secrets* | Light Fingers T2 |
| *Spellbound* | Glyph T1 |

---

## 4. Quest system (implementation notes)

- **Quests are data**, with stages and tasks (visit, talk, bring), as built in S7.
- **Tree data.** Each tier quest names its tree, tier, difficulty label and needs (skill levels,
  other tiers, chapters).
- **Dialogue** checks quest stages, skills, items and flags. Actions set stages, give items or XP,
  spawn NPCs or teleport.
- **Quest journal.** In-character text that updates by stage. A tree view shows each tree's tiers
  and what each tier needs.
- **Tracker and markers** show the next step on the map (built). Only tracked quests are marked; quests you could start now get a quieter badge on the world map and the minimap; each part of a stage hides once done.
- **Flags are global**, so NPCs can comment on what you did in other quests.
- **Tests:** the tree web has no cycles; every tier can be reached; each tier's label is at least
  that of the tier before it and of every tier it needs.
- **Built in S9:**
  - `src/data/trees.ts` holds the 14 trees, the 12 chapters and their needs. A tier's quest is
    linked once built.
  - `src/game/trees.ts` decides each tier's state: done, in progress, ready, locked, or not in the
    world yet. Quest-givers call `canStartQuest` before starting a tier quest.
  - The Quests tab has three views:
    - **Quests:** each quest shows its tree and tier, or its chapter.
    - **Trees:** a pip per tier.
    - **Lore:** the old texts found.
  - An unbuilt tier or chapter shows only its number, label and needs, never its name.
  - **XP lamps** are rubbed from the bag, and the player picks a skill. A lamp gives its XP per
    level of that skill, with a minimum.
  - The **waking stage** follows the chapters that wake it.
  - Level-1 needs are left out of the journal.
- **Built in S10** (the ten town tier quests, `src/data/quests-town.ts` and `dialogues-town.ts`):
  - **Quest hooks** (`QuestDef`): `onObject`, `onUseItem` (on an object, NPC or item) and
    `onItem` (an item's own bag action, such as *Hum*) let a quest own its objects and items;
    `onTick` runs while it's in progress (a fuse); `npcs` come and go with the quest; `onArea`
    marks the world (a lit post, a tied sheaf) on entering a map and on every stage change.
  - **New events:** caught at a stall, a pickpocket attempt, something gathered.
  - **Quest-taught recipes** (`Recipe.quest`), and recipes that need a quest tool show only while
    you have it.
  - **Slaying contracts** (`data/slaying.ts`, `game/slaying.ts`): the board in the Gilded Goose,
    once *What Grisk Ate* is done. Kills on contract give Slaying XP; a finished contract pays at
    the board. Never the same creatures twice running. Saved as `slayTask`.
  - Every tree now has a startable first tier.
