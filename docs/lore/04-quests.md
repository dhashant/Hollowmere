# Quests of Hollowmere (spoilers)

> These choices were agreed with the designer on 2026-12-14:
>
> - **7+ tiers** per skill tree
> - trees **paired and crossing**
> - main-story **chapters gated by tree tiers**
> - tier rewards of every kind: new methods, tools and gear, lore pieces, XP lamps, and quality of
>   life (automation, quick travel)
> - some **best-in-slot gear gated behind quests**
>
> Built on [01-history.md](01-history.md), [02-lore.md](02-lore.md) and [03-races.md](03-races.md).

**Contents**

1. [How the trees work](#1-how-the-trees-work)
   - [Difficulty: harder as it goes](#difficulty-harder-as-it-goes)
2. [The main story: *The Listener's Song*](#2-the-main-story-the-listeners-song)
3. [The skill trees](#3-the-skill-trees)
4. [Where the trees cross](#4-where-the-trees-cross)
5. [Best-in-slot gear from quests](#5-best-in-slot-gear-from-quests)
6. [Quality-of-life rewards](#6-quality-of-life-rewards)
7. [Quests already built](#7-quests-already-built)
8. [What Phase 1 builds](#8-what-phase-1-builds)
9. [Rules for writing a quest](#9-rules-for-writing-a-quest)
10. [Side quests outside the trees](#10-side-quests-outside-the-trees)

---

## 1. How the trees work

- **14 trees cover all 22 skills.** The gather › make pairs share a tree, as they do in the Skills
  tab. The combat melee skills share one tree too.
- **Each tree has 7 tiers and a Mastery quest.** Finishing a tier unlocks the next, harder one.
  - Tier levels: T1 at 1, T2 at 10, T3 at 25, T4 at 40, T5 at 55, T6 at 70, T7 at 85, and
    Mastery at 99.
  - In a shared tree, the second skill needs a few levels less.
  - That makes 112 quests in total, about one every 14 levels in each skill.
- **Crossing.** From T4 up, most tier quests also need a tier of *another* tree, a main-story
  chapter, or either of two (two routes). [Section 4](#4-where-the-trees-cross) maps the web.
- **Every tier gives:**
  - the next tier unlocked
  - at least two of the reward kinds below
  - one step of a story with a beginning, a middle and an end. Each tier is a whole quest, not an
    errand
- **Reward kinds** (the letters used in the tables):

  | Tag | Kind |
  |---|---|
  | **M** | A new method: a spot, recipe, area or action |
  | **T** | A tool or piece of gear |
  | **L** | A lore piece: a text-set fragment or a reveal |
  | **X** | An XP lamp: XP you spend on a skill of your choice |
  | **Q** | Quality of life: automation, quick travel, storage |
  | **B** | Best-in-slot gear ([section 5](#5-best-in-slot-gear-from-quests)) |
  | **F** | Faction standing |

- **Choices.** Some tiers end in a choice that shifts faction standing or a Path. A choice never
  locks a tree. It changes how the next tier begins.

### Difficulty: harder as it goes

Asked for 2026-12-14: quests must get harder as they go on, not just ask for higher levels. A tier
is harder in five ways at once: it is longer, its fights are tougher, its puzzles are deeper, it
asks more of the player's other skills, and failing it costs more.

| Tier | Label | Length | Fights | Puzzles and skill tests | If you fail |
|---|---|---|---|---|---|
| T1 | Novice | 3–5 steps, 5–10 min | None, or creatures up to level 5 | Teaches one action | Nothing is lost |
| T2 | Novice | 5–7 steps, 10–20 min | Up to combat 15 | One simple puzzle or skill check | Nothing is lost |
| T3 | Adept | 6–9 steps, 20–30 min | A mini-boss near combat 25–30, with one telegraphed attack | Two verbs combined (say, gather while defending); the first real choice | Death is possible; quest items are kept |
| T4 | Veteran | 8–12 steps, 30–45 min | A boss-style fight near combat 40, with telegraphs and a phase | A multi-stage puzzle; a timed or stealth section | A failed section restarts from its beginning |
| T5 | Veteran | 10–14 steps, 45–60 min, across two regions | A phased fight near combat 55 that punishes standing still | A logic puzzle; making something under pressure | Consumables are needed; a failure costs materials |
| T6 | Master | 12–16 steps, 1–1.5 h | A full boss near combat 70; a careless bot must lose | Puzzles that need what another tree taught | Failing can lose a crafted quest item that must be made again |
| T7 | Legend | 15–20 steps, 1.5–2 h, across several regions | A boss near combat 85 that tests the tree's own skill mid-fight (mine a weak point, cook a cure, glide between platforms) | The hardest puzzle of the tree; a test of the skill at its limit | As T6, and a timed final test can be retried only after a cooldown |
| ★ | Grandmaster | A capstone challenge, 30–60 min | Optional | A flawless performance of the skill: a long sequence with no mistakes allowed (a perfect smith, a full feast without a burn) | Retry freely; the cape waits |

**Rules that keep the ladder honest:**
- **Levels are a floor, not the difficulty.** A T5 at level 55 should be hard *for a level-55
  player*, not easy because they have the level.
- **Every quest fight passes the fight simulator** (`game/bossSim.ts`). The skilled bot, in the
  gear tier normal for that tier's level, must win at least 95% of runs. From T4 up, the careless
  bot must lose most runs.
- **New mechanics come at T1–T3.** From T4 up, quests combine mechanics already taught, rather
  than adding new ones.
- **Each tier is harder than the one before it in the same tree, and the same or harder than any
  tier it needs from another tree.** A data test checks the second rule from the tier labels.
- **Main chapters follow the same labels.** Chapters 1–2 are Novice, 3–4 Adept, 5–6 Veteran, 7–9
  Master and 10–11 Legend. Chapter 12 is the raid.

---

## 2. The main story: *The Listener's Song*

There are 12 chapters. Later chapters need tree tiers, so the story and the skills move forward
together. Where a chapter lists two routes, either one opens it.

| Ch | Chapter | Where | Needs | What happens | Waking stage |
|---|---|---|---|---|---|
| 1 | *Washed Ashore* (built) | Saltmarrow | — | The wreck; Wren; why the Gullwind light went dark is the first question | Faint |
| 2 | *The Lantern's Call* (built) | Brindlewick | Ch1 | The Order takes you in; Aldous notices you hum while you work | Faint |
| 3 | *The Elder Stump* | Mossgrove | Ch2; Bough & Bow T2 **or** Root & Remedy T2 | The oldest tree speaks for the first time in a century, and only you hear it | Faint |
| 4 | *Tap Twice* | Copperhill | Ch3; The Deep T2 | The Old Quarry taps back; the Delving Company is digging where it shouldn't; first word of the Shards | Faint |
| 5 | *Thornheart* | Gnarlroot Hollow | Ch4; combat 30; any one T3 | Shard I: Old Gnarl, a tree drowned in raw Song. **First Path choice.** Grisk's chip makes sense now | Faint → Stirring |
| 6 | *The Lady's Light* | Fenwick and the Hollowmere shore | Ch5; any three T3 | The Stillwater Watch, the bog hag (the Listening), the first *Lament* reading, and the light under the mere | **Stirring** |
| 7 | *The Sealed Archive* | Highmoor | Ch6; Light Fingers T4 **or** The Vigil T4 | Into the capital; the crown's version of the Hush; steal or earn the Wellwright's Ledgers | Stirring |
| 8 | *The Halls Below* | Deepforge Halls | Ch7; The Deep T4 | The Burrowen and the Kindlings; the foremen's logs; the Choirglass can be remade | Stirring |
| 9 | *Wind and Wave* | Frostspine and Greywater | Ch8; any two T5 | The Skerrow gliders and the Selkin depth-songs; Shards II–IV | Stirring |
| 10 | *The Greying* | The Greying | Ch9; any three T5 | Where the last Wells died; colour returns if tended; Shards V–VI | Stirring → **Singing** |
| 11 | *Remaking* | Deepforge, then the mere's shore | Ch10; The Deep T6, Hide & Glass T6, Tide & Hearth T6, and Courier's Road T6 **or** Straight Shot T6 | Four peoples remake the Choirglass; Shard VII; **final Path commitment** | Singing |
| 12 | *Auren Below* | Under Hollowmere (raid) | Ch11; combat 85 | The sunken city, the Heartwell, and the Warden. The ending follows the Path | Singing |

**Endings** (one per Path; docs/07 is reworked from this):

| Path | Ending |
|---|---|
| **Draw** | The Heartwell is reopened through the remade Choirglass, carefully this time. The Warden finally rests, uneasy. A golden age, with a question mark |
| **Seal** | The player takes the Warden's place for a while, or helps her finish the seal. Magic stays faint forever, and the world stays safe and ordinary |
| **Mend** | The Choir is woken with the Give, one voice at a time. The Warden sees the Song return without pain and lets go. Slow and shared |

---

## 3. The skill trees

The *Needs* column lists skill levels (for paired trees, both skills), then any other tree tiers
or chapters.

### 3.1 The Deep: Mining › Smithing

Hosts: Brann (Saltmarrow); Granna Tump of Clan Copperline (Burrowen, Copperhill); Tik
(Kindling smith, Deepforge).

| Tier | Quest | Needs | Story | Rewards |
|---|---|---|---|---|
| T1 | *Ore and Anvil* (built) | 1 / 1 | Brann's first bar | T bronze pickaxe |
| T2 | *The Copper Seam* | 10 / 8 | Granna Tump teaches the Burrowen way to read a seam, and the custom of tapping twice | M Copperhill deep face; T miner's hand-lamp; X |
| T3 | *The Company Way* (replaces *The Copper Crisis*) | 25 / 22 | The Delving Company wants the kobolds out of a sealed shaft so it can dig deeper; the Burrowen object. Side with the Company (clear the kobolds) or with the Burrowen (bargain with the kobolds) | M Old Quarry Depths; Q ore box in the quarry (bank ore on the spot); L Delving Charter 1; F. Company: Hobb's steel discount and the Kobold Warrens open. Burrowen: kobold trade and Burrowen standing |
| T4 | *Granna's Seal* | 40 / 38; Courier's Road T3 | Find a seal-stone in the Depths; the Deep hums for you | T Burrowen pickaxe (faster); L foremen's log 1; X |
| T5 | *Fire for the Halls* | 55 / 52; Tide & Hearth T4 | The Kindlings' forge burns low; relight it by hand | M Deepforge forge (two bars an action); Q minecart line between Copperhill and Deepforge |
| T6 | *The Foremen's Logs* | 70 / 68; Ch8 | Recover the logs. Give them to the crown or the Burrowen, or burn them (Path) | L the logs; T smith's apron (sometimes saves a bar); F |
| T7 | *The First Forge* | 85 / 82; Hide & Glass T6 | The forge the Deep itself lit | M top-tier smithing; Q apprentice smelter; **B** Heartstone pickaxe, Deepfire hammer |
| ★ | *Song of the Deep* | 99 / 99 | The Deep wakes in the Halls and sings | **B** Cape of the Deep; X (large); L |

### 3.2 Tide & Hearth: Fishing › Cooking

Hosts: Orla and Fisher Gale (Saltmarrow); Brannick, Marisol and Dunn (Gullwind); Skelly
(Selkin); Ember-Lisle (Kindling cook).

| Tier | Quest | Needs | Story | Rewards |
|---|---|---|---|---|
| T1 | *Mending Ways* (built) | 1 | Orla's nets | T small net |
| T2 | *Tall Tales* (built) | 10 | Brannick's yarns; bait fishing | M bait fishing |
| T3 | *First One Back* | 25 / 20 | The First Throw festival: throw back the first fish, and the shoal answers in a pattern | M patterned shoals (bonus catches); L a rhyme; X |
| T4 | *Harbour Dues* | 40 / 35; Light Fingers T2 **or** The Vigil T3 | The Selkin were pushed off Gullwind's quay; win back their berths | M Selkin deep-water spots; Q Selkin coast ferries; F Selkin |
| T5 | *Bread That Keeps* | 55 / 55; Field T4 | Ember-Lisle and Miller Bess bake a loaf that never stales: the Hearth | M Hearth oven (no burning); T cook's mitts; L Hesper letter |
| T6 | *The Singing Fish* | 70 / 68; Ch9 | Greywater's fish sing; follow the song | M song-fishing; Q fish barrel (catches bank themselves) |
| T7 | *Salt and Ember* | 85 / 85; Courier's Road T5 | Cook a feast for four peoples at one table | **B** Tidecaller harpoon (rod and harpoon in one); X |
| ★ | *The Tide's Table* | 99 / 99 | The Tide and the Hearth meet | **B** Cape of Tide and Hearth |

### 3.3 Hide & Glass: Hunting › Crafting

Hosts: Corra the Chandler (Gullwind); Ranger Ilsa (Mossgrove); Fenna Brightwick (Kindling
glassblower); Kiri (Skerrow hunter).

| Tier | Quest | Needs | Story | Rewards |
|---|---|---|---|---|
| T1 | *Wick and Wax* | Crafting 1 | Corra's candles burn a different colour for each wax and wick; work out the mix that spells the old Gullwind signal code (Hesper's craft) | M candles; L Hesper letter 1 |
| T2 | *Tracks in the Moss* | 10 / 8 | Ilsa's lesson in reading sign: work out which animal passed from tracks, droppings and bent grass, then set the snare that suits it | M snares; T hunter's pouch |
| T3 | *Clear as Glass* (replaces *Clay & Kiln*) | 25 / 25 | Fenna Brightwick comes to help Potter Yara rebuild her kiln, and teaches glassblowing, the old craft | M pottery and glassblowing; L |
| T4 | *The Glass Hunt* | 40 / 40; Light Fingers T3 | The Glassrunners hold a Kindling captive; free them | T reading lens (shows hidden tracks); F Kindlings; X |
| T5 | *Feathers on the Wind* | 55 / 52; Straight Shot T4 | Hunt with Kiri on the peaks | M peak hunting; Q hunter's camps (traps keep catching while you're away) |
| T6 | *What the Glass Held* | 70 / 70; Ch9 | The Kindling elder teaches how stillsong glass was made | M song-glass; L |
| T7 | *The Lens* | 85 / 85; The Deep T6 | Grind a piece of the new Choirglass | **B** Glasswright's tools; **B** Hunter's mantle (skilling cape slot before Mastery); X |
| ★ | *Many Hands* | 99 / 99 | Every people's craft in one piece | **B** Cape of Hide and Glass |

### 3.4 Root & Remedy: Foraging › Alchemy

Hosts: Wynne (Brindlewick); Thessaly (Hollin healer); Old Mother Reed, the "bog hag" (the
Listening).

| Tier | Quest | Needs | Story | Rewards |
|---|---|---|---|---|
| T1 | *Weeds and Wonders* | Foraging 1 | Wynne's herb walk is a riddle hunt: her notes describe each herb by smell, season and neighbour, never by name | M herb bushes |
| T2 | *Take What's Given* | 10 / 5 | Thessaly's way: leave a seed for what you take | M giving forage (more yield when you plant one back); L *Lament* 1 |
| T3 | *Toil and Trouble* (reworked) | 25 / 22 | Fenwick's river runs foul, and everyone blames the bog hag. Find the real cause, and decide whether to trust Mother Reed | M antipoison; F Listening. Trust her: the Reed charm (the Bogmother fight is one phase shorter). Accuse her: the accuracy charm, and she stays cold until T4 |
| T4 | *The Hag's Kettle* | 40 / 40; Glyph T3 | Catch a wisp (a loose echo) for Mother Reed's brew, and hear her riddle | L *Lament* 2–3; M wisp essence, stronger antidotes; T wisp lantern (light in the bog) |
| T5 | *Fairy Rings* | 55 / 52; Bough & Bow T4 | Step through a mushroom ring, humming, into Mossgrove as it was | L; Q fairy-ring travel |
| T6 | *The Stillsong Recipe* | 70 / 70; Ch10 | The alchemists' old recipe. Brew it or destroy it (Path) | M stillsong drop; L |
| T7 | *The Ring of the Give* | 85 / 85; Field T6 | The ring the Hum's last elder wore | **B** Ring of the Give; X |
| ★ | *The Green Remembers* | 99 / 99 | The Green speaks to you directly | **B** Cape of Root and Remedy |

### 3.5 Bough & Bow: Woodcutting › Fletching

Hosts: Ash the Bowyer (Saltmarrow); the Mossgrove woodcutters' camp; Orrin-under-ash (a rooted
Hollin); Talleth (Skerrow fletcher).

| Tier | Quest | Needs | Story | Rewards |
|---|---|---|---|---|
| T1 | *Feathers and Flight* (built) | 1 | Ash's first bow | T shortbow |
| T2 | *The Woodcutters' Camp* | 10 / 8 | The camp in Mossgrove; a tree whose sap runs like tears | M oak and willow; T iron axe |
| T3 | *The Sleeping Grove* | 25 / 22; Ch3 | The camp wants a grove cleared, and the Hollin beg you to stop. Choose | M Hollin deadfall gathering (if spared); F Hollin |
| T4 | *Straight Branches* | 40 / 38 | An ash tree that drops a straight branch when sung to | M song-wood bow staves; X |
| T5 | *Orrin Wakes* | 55 / 55; Root & Remedy T4; Ch6 | Wake a rooted Hollin | L; T Hollin-blessed axe |
| T6 | *Arrows for the Wardens* | 70 / 70; Straight Shot T5 | The Wardens need arrows that fly true in a gale: test your fletchings on a wind range, changing feather and weight until they hit | M Skerrow fletching; Q fletching bench (cuts shafts while you're away) |
| T7 | *Song-tipped* | 85 / 85; Glyph T6 | An arrowhead with a glyph in it | **B** Song-tipped arrows (crafted ammo); **B** Heartwood axe |
| ★ | *Heartwood* | 99 / 99 | A whole grove wakes | **B** Cape of Bough and Bow |

### 3.6 The Glyph Tree: Magic + Inscription

Hosts: Tobiah (Gullwind); the Listening; an archivist in Highmoor.

| Tier | Quest | Needs | Story | Rewards |
|---|---|---|---|---|
| T1 | *Spellbound* | Magic 1 | Tobiah's apprentice Wil turned himself into a frog: corner him and hold him with a stone glyph, then read his scorched slate and Tobiah's primer to undo it in the right order of strokes (built S10) | M glyph shop |
| T2 | *Scratch and Catch* | 10 / 5 | Why glyphs work better near old stones | M echo bonus near stones; L |
| T3 | *The Unreadable Stones* | 25 / 25 | Read a singing stone's carvings | M inscribing glyphs; L rhymes |
| T4 | *Tobiah's Suspicion* | 40 / 40; Ch6 | Glyphs are getting stronger: measure it across the realm | M Stirring glyphs; Q waystone glyphs (teleports to the hubs) |
| T5 | *The Lament* | 55 / 55; Root & Remedy T4 | Put the *Lament*'s fragments in order | L; F Listening; X |
| T6 | *The Archive Glyph* | 70 / 70; Ch7 | A glyph to open the sealed archive's inner vault | L Wellwright's Ledgers; T scribe's case (glyphs are sometimes kept) |
| T7 | *The Glyphscribe* | 85 / 85; The Vigil T6 | Write a glyph no one has written before | **B** Glyphscribe's mitts; M Singing glyphs |
| ★ | *The Whole Choir* | 99 / 99 | Cast to all five voices at once | **B** Cape of Glyphs |

### 3.7 The Field: Farming

Hosts: Miller Bess and Farmer Odo (Brindlewick); Thessaly; the Old Give's country folk.

| Tier | Quest | Needs | Story | Rewards |
|---|---|---|---|---|
| T1 | *Flour Power* (built) | 1 | Bess's mill | M flour |
| T2 | *Harvest Give* | 10 | Leave a sheaf standing, and next year's crop answers | M seed patches; L |
| T3 | *Seeds Through the Dark* | 25 | A sealed seed vault from the Lantern Years with a seasonal lock: plant its four door-beds in the order its carvings tell | M rare seeds; X |
| T4 | *The Windmill on Windless Nights* | 40; Courier's Road T3 | The Gale turns Bess's mill | M Gale mill (faster flour); L |
| T5 | *Odo's Orchard* | 55; Root & Remedy T4 | Graft a tree older than the Hush | M fruit trees; Q farmhand (waters and harvests patches while you're away) |
| T6 | *The Greying Field* | 70; Ch10 | Colour comes back to a Greying field if you tend it | M Greying soil; F |
| T7 | *Green in the Furrow* | 85; Bough & Bow T6 | The Green wakes in a ploughed field | **B** Field-keeper's outfit (more yield); X |
| ★ | *Mother Field* | 99 | Grow, in one season, a field that a Hollin elder says hasn't sung since the Hush | **B** Cape of the Field |

### 3.8 The Courier's Road: Agility

Hosts: Cartographer Fen; Skerrow couriers; Selkin swimmers.

| Tier | Quest | Needs | Story | Rewards |
|---|---|---|---|---|
| T1 | *The Unfinished Map* (built) | — | Fen's map | Q the charted world map |
| T2 | *Lamp Roads* | 10 | A parcel must arrive before its sealing candle burns down (a fuse counted in ticks). Race an old lamp road at dusk, finding shortcuts past broken bridges | M shortcuts; Q faster run recovery |
| T3 | *Dark-Winter Runners* | 25 | A relay race of humans, Skerrow and Selkin | M Brindlewick rooftop course; X |
| T4 | *Over the Mere* | 40; Tide & Hearth T3 | A stepping-stone route along the mere's shore; the Watch objects | M stepping stones; L |
| T5 | *Highmoor Rooftops* | 55; Ch7 | A thief has stolen a guild's seal: a rooftop chase across the capital, where reading the roofs opens new routes | Q courier satchel (deliveries go straight to the bank); F Hands |
| T6 | *The First Glide* | 70; Straight Shot T5; Ch9 | A young Skerrow tries to glide. Help them, or tell their elders | Q glider lines between the peaks; F Skerrow |
| T7 | *Song-Winds* | 85; Glyph T6 | Glide on a Song-wind yourself | **B** Courier's boots |
| ★ | *Every Road* | 99 | A relay across the realm against the Skerrow's fastest runner, by any route you can find | **B** Cape of the Road |

### 3.9 Light Fingers: Thieving

Hosts: Cord of the militia (Brindlewick); the Glassrunners; the Qal'Sera caravaneers.

| Tier | Quest | Needs | Story | Rewards |
|---|---|---|---|---|
| T1 | *Cord's Warning* | 1 | Cord catches you at a stall and makes you an informant instead | M stalls; X |
| T2 | *Cargo of Secrets* (reworked) | 10 | Harbourmaster Nell wants the smugglers' cove found; it pays in glass tokens. Turn the Glassrunners in, or join them | M black market (if joined); L; F Crown or Glassrunners |
| T3 | *The Cache* | 25 | Find the cache where Grisk's chip came from | M Company clerks to pickpocket; L Delving Charter 2 |
| T4 | *Desert Rules* | 40; Courier's Road T3 | The Qal'Sera code: what may and may not be taken | M Sunscar caravans; F Qal'Sera; X |
| T5 | *The Charter* | 55; The Deep T3 | Steal the Delving Charter | L the Charter; F |
| T6 | *Into the Archive* | 70 | Break into the Highmoor archive (Ch7's other route) | L Ledgers; Q lockpick ring (common locks open themselves) |
| T7 | *The Glass Throne* | 85 | Take, or borrow, a drop of stillsong from the throne itself | **B** Glassrunner's gloves; X |
| ★ | *Nothing Taken* | 99 | Return everything you ever stole, unseen | **B** Cape of Light Fingers |

### 3.10 The Vigil: Devotion

Hosts: Sister Maren; Brother Aldous; the Mother House in Highmoor; the Snuff; the other faiths.

| Tier | Quest | Needs | Story | Rewards |
|---|---|---|---|---|
| T1 | *The Lantern's Light* (built) | 1 | Maren's shrine | M first blessings |
| T2 | *Hesper's Candle* | 10; Hide & Glass T1 | Make a candle to Hesper's own recipe | L Hesper letter; X |
| T3 | *Five Faiths* | 25 | Each faith's shrine asks for its own rite (a silence, a sheaf, a handmade flame, a gilded gift, a sea rite), and the rite must be read from the shrine's carvings to be done rightly | M other faiths' blessings (by standing); F |
| T4 | *The Snuff* | 40; Ch6 | The Order is splitting; Aldous is caught between. Choose | L; F |
| T5 | *Prayer Is a Give* | 55; Root & Remedy T5 | Learn why prayer works | M new blessings; L |
| T6 | *The Mother House* | 70; Ch7 | Highmoor's Order and its hidden library | L Hesper's last letters; Q altars anywhere restore Devotion fully |
| T7 | *Hesper's Lantern* | 85; Glyph T6 | Relight Hesper's own lantern | **B** Hesper's Locket |
| ★ | *The Long Vigil* | 99 | Keep a flame alive for a night while every faith's doubts are put to you in turn | **B** Cape of the Vigil |

### 3.11 The Glass War Schools: Attack, Strength, Defence

Hosts: Cord (Brindlewick); a Highmoor fencing master; Burrowen shield-sisters.

| Tier | Quest | Needs | Story | Rewards |
|---|---|---|---|---|
| T1 | *Militia Drill* | any melee skill 5 | Cord's drills as a sparring puzzle: read a straw-dummy rig's tells and block or strike on the right tick | T militia kit; X |
| T2 | *The Old Forms* | Attack 15 | A dead fighting school's forms, found in the Dispatches | M a special attack; L Dispatch 1 |
| T3 | *The Hill Fort* | Strength 25 | Retake a Glass War hill fort with its own old defences: a winch gate, a ballista and a ditch you can flood | L Dispatches; X |
| T4 | *Shield Wall* | Defence 40; The Deep T3 | Stand in a Burrowen shield-wall | T Burrowen kite shield; F Burrowen |
| T5 | *The Duel* | Attack 55, Strength 50 | A duel of three bouts, each with a rule: no blocking; strike only when the bell rings; blindfolded, with telegraphs only by sound | M a second special attack; X |
| T6 | *The Last Flask* | Att / Str / Def 70; Ch8 | The Dispatches lead to a hidden flask of stillsong. Choose (Path) | L; F |
| T7 | *Gauntlets of the Wars* | Att / Str / Def 85 | The last Glass War veteran's echo fights you in each of the three schools' forms in turn; each form can only be beaten with the counter its own school taught | **B** Glass War gauntlets |
| ★ | *Masters of Three* | 99 in any one of the three | A flawless bout against your own echo, which copies your last ten moves | **B** a Cape of Attack, of Strength or of Defence (one per skill at 99) |

### 3.12 The Winter Healers: Vitality

Hosts: Wynne; Thessaly; the Order's infirmary.

| Tier | Quest | Needs | Story | Rewards |
|---|---|---|---|---|
| T1 | *Bandages* | 1 | A triage puzzle: three hurt woodcutters, too few bandages, and symptoms to read before you choose who to treat first | M bandages; X |
| T2 | *Dark-Winter Remedies* | 10 | Rebuild a lost remedy from a Dark-Winter cook's diary, written in kitchen code | M stronger food; L |
| T3 | *Fever in Fenwick* | 25; Root & Remedy T2 | A fever in the stilt-houses: find where it started by piecing together who visited whom (a logic grid) | M fever cure; F |
| T4 | *The Cold Ward* | 40 | A blizzard camp: keep five fires alive with too little wood while you treat the frostbitten | T warm cloak (resists cold) |
| T5 | *Hollin Sap* | 55; Bough & Bow T3 | A healing sap the Hollin give only to friends | M sap salve; X |
| T6 | *The Healer's Road* | 70; Ch9 | Ride with an infirmary cart through three regions, treating patients on the move while the cart is ambushed | Q regenerate twice as fast out of combat |
| T7 | *Warmth Within* | 85 | A Kindling's gift of inner warmth | **B** Kindlewarm amulet (Vitality and combat neck alternative to Hesper's Locket) |
| ★ | *Unbroken* | 99 | Survive a long fight with no food, healing only by what Vitality has taught | **B** Cape of Vitality |

### 3.13 Straight Shot: Ranged

Hosts: Ash; Ranger Ilsa; the Rimeholt Wardens.

| Tier | Quest | Needs | Story | Rewards |
|---|---|---|---|---|
| T1 | *Feathers and Flight* (built, shared with Bough & Bow) | 1 | Ash's first bow | T shortbow |
| T2 | *Lost in the Woods* (planned S10) | 10 | Find Ilsa's lost apprentice | M Ilsa's shop |
| T3 | *Wolf at the Door* | 25 | An alpha wolf stalks the lodge; Ilsa teaches the first bowyers' Straight-Shot Rule to bring it down | M a special shot; T ranger boots; L |
| T4 | *Rimeholt Trial* | 40 | Three trials on the peaks: shoot a falling target, track a quarry by birdsong, and spot an intruder at night by their shadow | T Warden's quiver (sometimes saves an arrow); F |
| T5 | *The Warden's Oath* | 55; Courier's Road T4 | Swear the oath, or refuse it | M Warden hunting grounds; X |
| T6 | *Gale Archery* | 70; Ch9 | Shoot on the Song-winds | M wind shots (longer range in the open) |
| T7 | *The Draw* | 85 | A Skerrow master's last shot: hit a target on the far peak by reading wind, drop and a Song-wind that comes and goes | **B** Skerrow draw-gloves |
| ★ | *True Flight* | 99 | One arrow, fired from the highest peak, must land at the foot of the Warden's memorial on the far side of the valley | **B** Cape of Ranged |

### 3.14 The Shard Hunt: Slaying

Hosts: Innkeeper Pell; Tobiah; a Shard-hunter of the Rimeholt Wardens.

| Tier | Quest | Needs | Story | Rewards |
|---|---|---|---|---|
| T1 | *Rats in the Cellar* (built) | — | Grisk and his strange chip | T Grisk's drops |
| T2 | *What Grisk Ate* | Combat 15 (Slaying can't be trained before this tier starts its tasks) | Tobiah's study shows the chip hums back when you hum. Tune it like a dowsing rod to find two more slivers | L; M Slaying tasks begin |
| T3 | *The Bold Beasts* | 25 | Measure three oversized beasts without killing them (snares, bait, a weighing net); their sizes point to where the glass lies | M a new task list |
| T4 | *Free or Fell* | 40; Root & Remedy T3 | Can a beast be freed? Calm a Shard-touched animal | M a "calm" option on some tasks; F |
| T5 | *The Hunter's Mark* | 55 | A beast that changes its habits each day: predict its route across three regions from what it ate and where it slept | Q task teleports (to the current task's area) |
| T6 | *Shard-Sick* | 70; Ch10 | A whole herd drowned in Song. Lead the calm ones out, and face the one that won't calm | L; T |
| T7 | *The Slayer's Helm* | 85 | Hunt a beast that can only be found by Listening, and that you can free or fell | **B** Slayer's helm (bonus against task creatures) |
| ★ | *The Last Beast* | 99 | The oldest Shard-touched creature in the realm asks you to choose its end | **B** Cape of Slaying |

---

## 4. Where the trees cross

These are the cross-requirements from T4 up, by the tree that needs them. "Ch" means a main-story
chapter.

| Tree | Needs from others |
|---|---|
| The Deep | Courier's Road T3 · Tide & Hearth T4 · Hide & Glass T6 · Ch8 |
| Tide & Hearth | Light Fingers T2 or Vigil T3 · Field T4 · Courier's Road T5 · Ch9 |
| Hide & Glass | Light Fingers T3 · Straight Shot T4 · The Deep T6 · Ch9 |
| Root & Remedy | Glyph T3 · Bough & Bow T4 · Field T6 · Ch10 |
| Bough & Bow | Root & Remedy T4 · Straight Shot T5 · Glyph T6 · Ch3, Ch6 |
| Glyph | Root & Remedy T4 · Vigil T6 · Ch6, Ch7 |
| Field | Courier's Road T3 · Root & Remedy T4 · Bough & Bow T6 · Ch10 |
| Courier's Road | Tide & Hearth T3 · Straight Shot T5 · Glyph T6 · Ch7, Ch9 |
| Light Fingers | Courier's Road T3 · The Deep T3 |
| Vigil | Hide & Glass T1 · Root & Remedy T5 · Glyph T6 · Ch6, Ch7 |
| Glass War Schools | The Deep T3 · Ch8 |
| Winter Healers | Root & Remedy T2 · Bough & Bow T3 · Ch9 |
| Straight Shot | Courier's Road T4 · Ch9 |
| Shard Hunt | Root & Remedy T3 · Ch10 |

**Hubs.** The Glyph tree T6, Root & Remedy T4 and Courier's Road T3 are the busiest crossings, so
they should be some of the best-written quests.

**Check.** A data test (when the trees are built) proves the web has no cycles, and that every
tier can be reached.

---

## 5. Best-in-slot gear from quests

Asked for 2026-12-14: some best-in-slot gear should be gated behind quests.

**Rules**
- Quest gear is best-in-slot in **the slots that drops don't own**: hands, feet, neck, ring,
  cape and ammo. It is also best-in-slot for **skilling tools**.
- Boss uniques and Shard sets stay best-in-slot for head, body, legs, shield and weapon, so both
  kinds of play matter.
- The **only quest weapons that are best-in-slot** come from the final chapters, and each comes in
  a **Path variant**, like the Shard sets ([03 · 3](../03-combat-and-gear.md#3-gear-tiers)).
- **Never required.** Every boss must still pass the fight simulator in the tier below its drops
  *without* any quest gear. Quest best-in-slot gear is a reward for doing the content, not a key to
  other content.
- Stats are set in a balance pass when each item is built: top-tier numbers at level 85–99.
- Quest gear can't be sold or dropped. A lost piece is bought back from its quest-giver, like a
  skill cape.

**Combat**

| Slot | Item | Best for | From |
|---|---|---|---|
| Hands | **Glass War gauntlets** | Melee | Glass War Schools T7 |
| Hands | **Skerrow draw-gloves** | Ranged | Straight Shot T7 |
| Hands | **Glyphscribe's mitts** | Magic | Glyph T7 |
| Feet | **Courier's boots** | All styles (speed, run energy, a little defence) | Courier's Road T7 |
| Neck | **Hesper's Locket** | Magic and Devotion | Vigil T7 |
| Neck | **Kindlewarm amulet** | Melee and ranged | Winter Healers T7 |
| Ring | **Ring of the Give** | Skilling, plus a small bonus to all styles | Root & Remedy T7 |
| Ring | **The Warden's ring** | All styles | Ch12 (one per Path) |
| Ammo | **Song-tipped arrows** | Ranged (crafted, not dropped) | Bough & Bow T7 |
| Cape | **Cloak of the Five Voices** | All styles | Ch12 |
| Head | **Slayer's helm** | On Slaying tasks only (ordinary off task) | Shard Hunt T7 |
| Weapon | **The Heartwell blade** / **the Gale-strung bow** / **the Lament staff** | Melee / ranged / magic | Ch11. Each needs that style's tree T7, and comes in Draw, Seal or Mend form |

**Skilling** (the best tool in each skill):

| Item | Skill | From |
|---|---|---|
| Heartstone pickaxe | Mining | The Deep T7 |
| Deepfire hammer | Smithing | The Deep T7 |
| Tidecaller harpoon | Fishing | Tide & Hearth T7 |
| Glasswright's tools | Crafting | Hide & Glass T7 |
| Heartwood axe | Woodcutting | Bough & Bow T7 |
| Field-keeper's outfit | Farming | Field T7 |
| Glassrunner's gloves | Thieving | Light Fingers T7 |
| Hunter's mantle | Hunting (cape slot, until Mastery) | Hide & Glass T7 |
| Mastery capes | Each tree's skills; also unlock the cape's perk | Each tree's ★ quest |

**Cape perks** (one each, quality of life): for example, the Cape of the Deep teleports to the
Deepforge forge once a day, and the Cape of the Road gives unlimited run energy on roads. These are
listed when the capes are built.

---

## 6. Quality-of-life rewards

The designer asked for automation and quick travel as quest rewards. All automation is **capped
and ticked**: it builds up from the save's tick count while you're away, up to a cap. Nothing
runs from the wall clock (see the architecture notes in CLAUDE.md).

| Kind | Rewards |
|---|---|
| **Quick travel** | Selkin coast ferries (Tide & Hearth T4) · minecart line (The Deep T5) · fairy rings (Root & Remedy T5) · waystone glyphs (Glyph T4) · glider lines (Courier's Road T6) · task teleports (Shard Hunt T5) · singing stones at the Singing stage (main story) |
| **Automation** | Apprentice smelter (The Deep T7) · fish barrel (Tide & Hearth T6) · hunter's camps (Hide & Glass T5) · fletching bench (Bough & Bow T6) · farmhand (Field T5) |
| **Storage and banking** | Ore box in the quarry (The Deep T3) · courier satchel (Courier's Road T5) |
| **Convenience** | Faster run recovery (Courier's Road T2) · lockpick ring (Light Fingers T6) · altars restore fully (Vigil T6) · double regeneration (Winter Healers T6) · the charted map (built) |

---

## 7. Quests already built

| Built quest | Becomes | Changes (done 2026-12-14 unless marked *later*) |
|---|---|---|
| *Washed Ashore* | Main ch1 | Wren notices the player humming (the mark on the hand is gone); Saltmarrow folk say the light out east went dark the night of the storm |
| *The Lantern's Call* | Main ch2 | The altar flame leans towards the player; Gullwind's light went out the night of the storm and oil won't light it. Aldous tells you the Vigil's view that the Song died (S9) |
| *Ore and Anvil* | The Deep T1 | — |
| *Feathers and Flight* | Bough & Bow T1 and Straight Shot T1 | — |
| *The Lantern's Light* | Vigil T1 | Maren speaks of Hesper |
| *Mending Ways* | Tide & Hearth T1 | — |
| *Safe Keeping* | Tutorial (no tree) | — |
| *Tall Tales* | Tide & Hearth T2 | One tale is the bell under the sea |
| *Flour Power* | Field T1 | — |
| *A Hen's Tale* | A side quest (with the golden-egg legend as a later follow-up) | — |
| *The Unfinished Map* | Courier's Road T1 | Fen's old maps show a valley where the mere is |
| *Rats in the Cellar* | Shard Hunt T1 | Grisk's crown has a chip of strange glass in it (its examine text) |

### S10 town tier quests, as built (2026-12-14)

| Quest | Puzzle | Signature moment |
|---|---|---|
| *Wick and Wax* | Wax × wick decides the flame: tallow/plain red, beeswax/plain white, beeswax/salted green (tallow/salted sputters). Hesper's letter 1: red where the rocks are, white where the quay is clear, green where a boat is still out. Nell: only Kip's boat is out, and he ties up at the fishing pier | Fog; Kip's boat follows the green light home; the dark lighthouse glows for one heartbeat. Kip stays on the quay |
| *Weeds and Wonders* | Three riddles (cicely by the well, feverfew leaning on a gravestone, comfrey by the river), each with a look-alike (hemlock, chamomile, foxglove). Wynne reacts to each decoy and takes it away | Wynne's "you've a nose on you" |
| *Spellbound* | The frog flees within 4 tiles; a stone glyph close up holds him. Slate: curl, wave, crack, "curl first?". Primer: wave before crack, crack before curl, never curl first. Answer wave, crack, curl. A wrong order makes Wil a newt, and Tobiah resets him | Wil pops back, scarf and all |
| *Cord's Warning* | Starts when caught at a stall (or by asking). Clues: noon, a child's hand, towards the well, off-key humming. Mabb sings in the choir at noon; Jory has hands like shovels; Tam fits. Pickpocket Tam for the pouch | A green glass token stamped with a hand (the Glass Hand, later). Stocks or errands, if you were caught |
| *Militia Drill* | Beat puzzle: creak = swing now, sag = open now, clack = swing next beat (with no second warning). Three strikes in a row; a hit or striking closed straw resets | The rig sags and stays sagged. Militia jerkin |
| *Bandages* | Hale (spurting, cold) first, Rook (slow ooze) second, Bryn (no blood, can't breathe lying flat) sat up, never bandaged. A wrong choice resets the scene | Wynne's verdict, and the bandage recipe |
| *Harvest Give* | Bess's rhyme (rhymes 1): find the sheaf that bows west, tie it with red ribbon, talk Odo round ("Your father would have left it"), say the words at the sheaf | The whole field bows west. Golden grain; wheat sometimes gives extra after |
| *Lamp Roads* | A parcel sealed with a burning stub (26 ticks). The old road's lamps each add 3 ticks as they light; the crossing stones over Gull Water need Agility 10. The main road (and lighting only the east lamps, then doubling back) can't make it | The old road lights up behind you. Ness's lamplighter breathing: run energy back 1.5× as fast |
| *Hesper's Candle* | Hesper's letter 2: three of white, one of red, green at the heart, lit from a given flame. In the mould: 3 beeswax, 1 tallow, a salted wick (the other fillings come out lumpy). A tinderbox won't hold it; the altar flame does | It burns gold. Aldous knows that colour only from the old paintings of the Gullwind lamp |
| *What Grisk Ate* | Tobiah prises the chip from the crown, or it's found in Grisk's throne. Hum (bag action) to dowse: faint, louder, warm, almost singing; "under your feet" on the mainland while a sewer sliver is left. Sewer sliver at the sewers' west end; the farm sliver wakes a glittering rat | The slivers hum Poppy's skipping rhyme (rhymes 2). The contract board opens |

---

## 8. What Phase 1 builds

Phase 1 is the early mainland (combat up to about 40). It builds:
- **Main chapters 3–5**: *The Elder Stump*, *Tap Twice*, *Thornheart*.
- **Every tree's T1–T3** where its region exists (32 new tier quests). The exception is the
  Vigil's T3, which needs shrines of every faith and waits for Phase 2.
- **The side quests** in [section 10](#10-side-quests-outside-the-trees).
- **Systems:**
  - quest trees as data, with a tree view in the journal
  - the cross-requirement and difficulty tests
  - XP lamps
  - the lore journal
  - the waking-stage flag (Faint only, for now)
  - the first quality-of-life reward (the ore box)

The session plan is in [docs/08 §10](../08-mainland-phase1.md#10-development-sessions).

## 9. Rules for writing a quest

Asked for 2026-12-14: quests must never feel like chores. Every quest should be **diverse,
inventive, fun, challenging and puzzling**.

### The fun checklist

A quest is built only when it passes every line.

| Check | What it means |
|---|---|
| **A signature moment** | One scene the player will remember and tell someone about: a chase, a reveal, a strange place, a set-piece fight |
| **A puzzle or a twist** | Something to work out (from the palette below), or something that isn't what it seemed |
| **A new main verb** | Its main activity differs from the tier before and the tier after it in the same tree |
| **The skill is the tool** | The skill is used to solve the problem, not just to meet a level |
| **No padding** | Any gathering has a reason in the story and a twist (gather *under pressure*, *the right one*, *in the right order*). It never means "bring 20 logs" |
| **A choice or a mark on the world** | Something changes: an NPC, a place, a shop, a line of dialogue |
| **It can be failed for a reason** | The challenge is real, and failing teaches the player something |
| **Characters with life** | The giver wants something, and has a joke or a secret |

**Banned patterns** (fine as one small step inside a quest, never as the quest):
- kill N of a creature
- bring N of an item
- walk to A, talk, walk to B, talk
- an escort who walks slowly into danger
- a hidden item with no clue to find it

**The palette.** Every tree should use at least five different kinds across its eight quests:

| Kind | Examples |
|---|---|
| **Deduction** | Read sign, symptoms or clues; a logic grid; find who did it |
| **Riddles and codes** | Rhymes that are maps; recipes in kitchen code; *Lament* fragments; signal colours |
| **Spatial puzzles** | Mirrors and light, flooding a ditch, pushing blocks, a seasonal lock |
| **Timing** | Tick-counted fuses, tides, bells, telegraph reading |
| **Crafting as a puzzle** | Find the mix, the order or the settings, by testing (fletching for a gale, candle colours) |
| **Chases and races** | Rooftops, lamp roads, a beast's route |
| **Stealth and social** | Sneak, bluff, bargain, read a liar |
| **Set-piece fights with a rule** | No blocking; only on the bell; blindfolded; use the fort's own defences |
| **Sense and Listening** | Hum to find, tune a chip, follow a song (from the Stirring stage on) |
| **Management under pressure** | Triage, keeping fires alive, holding a line while making something |
| **Choices with weight** | Spare or clear, trust or accuse, burn or deliver |

**Other rules**
- **Each tier is a whole small story**, with a twist or a choice where it fits.
- **Show the history, don't tell it.** A rhyme, a ruin or a doubter noticing something says more
  than a speech.
- **Spoilers stay in this folder.** In-game text gives the player only what their character has
  found out.
- **Every tier teaches or uses its skill**, at the level where that content feels right.
- **Choices are remembered** in flags, and later tiers and NPC lines refer to them.
- **The built tutorials** (*Washed Ashore* and the Saltmarrow quests) are deliberately simple,
  because they teach the controls. When their trees are retold in S9, each gets one small
  surprise (a line, a twist) without becoming longer.

---

## 10. Side quests outside the trees

These belong to a place rather than a skill. They keep their difficulty labels and follow the same
ladder.

| Quest | Where | Label | How it fits the lore |
|---|---|---|---|
| *A Hen's Tale* (built) | Brindlewick | Novice | A comic thread. Duchess's "golden egg" (a tale, [02 §5](02-lore.md#5-local-legends)) is its Phase 2 sequel |
| *Hammer Time* | Brindlewick (Hobb) | Novice | Hobb the doubter; anvil "make X" amounts. He grumbles that his forge burns too hot lately |
| *Ghosts of Brindlewick* | Brindlewick (Moss) | Adept | The "ghosts" are echoes of the people buried there. It sets up Listening |
| *Warchief's Toll* | Goblin Warren | Adept | Goblins on the north road, Skarg. Kill or depose, as planned |
| *The Lighthouse Keeper* | Saltmarrow → the Lighthouse Undercroft | Adept | Why the Gullwind light went dark: the first look at a stillsong lamp |
| *The Bogmother* | Fenwick → the Mire | Veteran | The Mire swallows the stilt village. Mother Reed's charm helps |
