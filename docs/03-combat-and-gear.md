# Combat & Gear

## 1. Combat system

- **Tick-based** (0.6 s). Every weapon has an **attack speed** in ticks (daggers 4, swords 4,
  falchions 4, flails 4, bills 5, warhammers and poleaxes 6, shortbows 4, longbows 6, crossbows 5,
  staves 5, rowan rods 4).
- **Three styles in a triangle:** Melee beats Ranged, Ranged beats Magic, Magic beats Melee.
  Monsters have weaknesses and defensive stats per style (point, edge, blunt, ranged, magic).
  Built in S12a ([§1.2](#12-attack-types-and-weaknesses-built-in-s12a)); monsters that shoot or
  cast come in S12b.
- **Accuracy roll:** `attackRoll = effLvl * (equipBonus + 64)` against
  `defRoll = effDef * (defBonus + 64)`. Hit chance comes from comparing the two rolls; damage is
  `uniform(0, maxHit)`. This is simple, transparent and easy to test.
- **Max hit** comes from the effective Strength (or Ranged/Magic) level × strength bonus.
- **Weapon Arts (special attacks):** a 100% energy bar that regenerates 10% every 30 s. Weapons have
  arts like *Cleave* (hit 2 targets), *Pin* (bind), *Sunder* (lower Defence) or *Drain*.
- **Blessings (Devotion):** protection blessings block 100% of monster damage of that style (bosses:
  60–100%). Blessings drain points over time.
- **Food and potions:** eating takes 3 ticks of attack delay. Combo foods (e.g. fast-snack) let you
  eat twice in one tick for advanced play.
- **Boss telegraphs:** every boss attack has a visual or sound cue 1–2 ticks before it lands
  (ground markers, a colour flash, an animation wind-up). Fair and readable.
- **Aggression:** monsters 2× your level or lower stop being aggressive after 10 minutes in an area.

### 1.1 Combat favours technique over gear (decided 2026-12-13)

Good play should matter more than the gear you wear. Gear sets the ceiling; technique decides
whether you win.

- **Small gaps between tiers.** Each step up the ladder adds only about 8–10% to damage per second
  or to damage taken, so one tier of gear can't make up for poor play.
- **Most boss damage can be avoided.** At least 70% of a boss's damage comes from attacks you can
  react to: move off telegraphed tiles, switch protection blessing, interrupt a wind-up, or break
  line of sight. Damage you can't avoid stays low and steady.
- **Tick-precise play pays off:**
  - switching blessings on the telegraph
  - stepping under or around a melee wind-up
  - combo-eating between attacks
  - safe spots and line of sight
  - switching weapons to a monster's weakness
  - timing weapon arts into vulnerable windows
  - stunning a boss by hitting it during an interruptible wind-up
- **Over-gearing doesn't trivialise a fight.** Key mechanics deal a share of your maximum HP or
  scale with the boss, not with your Defence. Ignoring them is lethal at any tier.
- **Drop-only tiers reward technique.** Their effects pay out for good play rather than adding raw
  stats. Examples: bonus damage on the first hit after dodging a telegraph; blessing drain refunded
  on a correct switch; a faster attack after a perfectly timed eat.
- **Balance is tested headlessly.** The boss framework (Phase 1, S8) adds a fight simulator to the
  tests, with two scripted bots:
  - a **skilled bot** that wears the tier below and carries standard supplies. It must win at least
    95% of seeded runs.
  - a **careless bot** that wears the tier the fight drops and ignores the mechanics. It must lose
    most runs.

### 1.2 Attack types and weaknesses (built in S12a)

Asked for 2026-12-14, built in S12a (`game/combat.ts`, `data/weapons.ts`). Before it every hit was
plain: one Attack, Strength and Defence bonus, and the melee style only picked which skill trained.

- **Melee damage types.**
  - Each melee weapon hits with one or two of **the point, the edge and blunt force**: a dagger
    pricks with the point, a sword uses point and edge, a flail is blunt. (Named in our own words,
    not another game's stab / slash / crush, decided 2026-12-15.)
  - The fighting style picks the type and the skill it trains, e.g. a sword's *Thrust* (point,
    Accurate), *Downright* (edge, Aggressive) and *Guardant* (edge, Defensive).
  - The Combat tab shows the worn weapon's own styles.
- **Defence per type.**
  - Armour and monsters have a defence bonus for each of point, edge, blunt, ranged and magic
    (`Bonuses.defT`, added to `def` for that type).
  - **As built (overrides the old line "leather is good against ranged"):** armour follows the
    triangle below. Each piece's per-type defence is worked out from what it is made of
    (`ARMOUR_PROFILES` in `data/items.ts`), as shares of its Defence:

    | Armour | Point | Edge | Blunt | Ranged | Magic |
    |---|---|---|---|---|---|
    | Plate | 1.0 | 1.15 | 0.75 | 1.2 | 0.5 |
    | Leather, hide | 0.9 | 0.85 | 0.9 | 0.8 | 1.2 |
    | Robes | 1.1 | 1.1 | 1.1 | 0.6 | 1.0 |
    | Shields | 1.0 | 1.0 | 1.0 | 1.1 | 1.0 |

  - The Combat tab shows Defence with a star when it varies by type (the breakdown is in its
    tooltip); the gear comparison shows "vs Blunt" and the like where a piece moves differently.
- **Weaknesses.**
  - Every monster has a `weakness` (a melee type, ranged, or a spell element: gale, tide, stone
    or ember), as listed in [04](04-mobs-dungeons-bosses-raids.md).
  - Hitting a weakness uses the monster's lowest defence and hits about 25% harder (always at
    least 1 more max hit), for melee, ranged and spells alike. An elemental spell finds a weakness
    named by its element.
  - Some foes resist a type or an element instead (`resist`): those hits do half. No ember on
    fire creatures.
  - A sling stone is a ranged hit that also counts as blunt for weaknesses (`Shot.also`).
  - Four bolt spells carry the elements: Gale (1), Tide (5), Stone (9) and Ember (13).
- **The triangle.**
  - A monster attacks in one style.
  - Armour of the style that beats it defends better: ranged armour (leather, hide) against magic
    attackers, magic robes against melee, metal armour against ranged.
  - Protection blessings already block by style.
- **Finding out, in the game.**
  - Examining a monster gives a hint ("Its shell looks brittle"): `combat.hint`, said after the
    examine line. Every creature that fights has one.
  - Meeting a combatant opens its **Commonplace Book** bestiary page; weakness and resistance are
    learned from its examine hint or from hits in combat. No creature entry appears before you've
    met it.
  - **Tells in the fight** (S12b), so a player can deduce by trying: a hit to a weakness shows a
    bright hit splat with a small burst and a type-specific "A telling ... blow!" the first time; a
    resisted hit shows a dull splat and a type-specific "It barely flinches..." message. Trying each
    type fills in the bestiary sooner.
  - **People know things** (S12b and later): guards, hunters and the Slaying master drop hints in
    chatter and dialogue ("goblins hate a blunt knock"), and lore books name old weaknesses.
  - The bestiary shows each creature's clue, attack type, discovered weakness and resistance, drops
    seen so far and kill count.
- **Balance.** The simulator ([game/bossSim.ts](../src/game/bossSim.ts)) gains damage types, and every boss still
  passes the ≥ 95% skilled-bot test with the right type, and still loses most runs with the wrong
  one and careless play.

### 1.3 Weapon families (asked for 2026-12-14; first pieces built in S12a)

**Our own arms, not a borrowed list** (decided 2026-12-15). The families come from the weapons of
the British Isles' countryside and its wars, as the Biomes rule takes Britain as the base theme:
the falchion, the bill grown out of the hedger's billhook, the threshing flail, the quarterstaff,
the shepherd's sling, the longbow, and a rowan rod for magic (rowan is the old charm against ill
luck). Further regions add their own arms later, in the same spirit. Style names come from old
English fencing terms (George Silver's *downright* blow and *guardant* ward), not from other games.

A weapon's family is the kind in its icon (`bill:bronze`). Each melee family names its three
styles and the hit each deals (`FAMILY_STYLES`, `data/weapons.ts`). The style still decides the
skill trained: Accurate (Attack), Aggressive (Strength), Defensive (Defence).

| Family | Styles (Accurate · Aggressive · Defensive) | Hits | Speed | Hands | Quirk | Built |
|---|---|---|---|---|---|---|
| Fists | Jab · Haymaker · Guard | Blunt | 4 | – | Weak | ✓ |
| Dagger | Prick · Rake · Close | Point, edge | 4 | 1 | Quick and close | ✓ |
| Sword | Thrust · Downright · Guardant | Point, edge | 4 | 1 | The all-rounder | ✓ |
| Falchion | Draw-cut · Hew · Ward | Edge | 4 | 1 | A heavy cleaver of a sword: higher max hit, lower accuracy, no point | S12a |
| Flail | Thresh · Overhand · Wheel | Blunt | 4 | 1 | The swinging head goes round a guard: ignores 25% of positive defence | S12a |
| Bill | Push · Hook · Brace | Point, edge | 5 | 2 | Reaches two tiles in a straight line, over a clear tile | S12a |
| Quarterstaff | Rap · Quarter · Bar | Blunt | 4 | 2 | Some Defence of its own; one melee hit in five against you lands at half | S12a |
| Axe (tool) | Bite · Cleave · Haft | Edge, blunt | 5 | 1 | A tool first | ✓ |
| Pickaxe (tool) | Pick · Drive · Haft | Point, blunt | 5 | 1 | A tool first | ✓ |
| Shortbow | – | Ranged | 4 | 2 | Quick, range 7, arrows only | ✓ |
| Shepherd's sling | – | Ranged, lands blunt | 4 | 1 | Cheap stones, range 5; finds a blunt weakness | S12a |
| Staff | Knock · Thump · Ward | Blunt | 5 | 1 | Aims spells | ✓ |
| Rowan rod | Tap · Swat · Ward | Blunt | 4 | 1 | Spells a tick quicker, at 80% of the max hit | S12a |
| Longbow | – | Ranged | 6 | 2 | Slow, range 10, hits harder; uses arrows and Straight Shot | S14 |
| Crossbow | – | Ranged | 5 | 1 | Bolts, high accuracy; works with every shield | S14 |
| Warhammer | Pierce · Hammer · Cover | Point, blunt | 6 | 2 | Damaging hits have a 25% chance to stagger for two ticks | S14 |
| Poleaxe | Point · Cleaver · Poll | Point, edge, blunt | 6 | 2 | Hammer, axe and spike, one per style | S14 |

Warhammer stagger delays ordinary attacks and movement; boss wind-ups retain their own interrupt
rules. Longbows and crossbows are fletched, while hammers, poleaxes and bolts are smithed.

- **As built in S12a:**
  - Daggers and flails stay at speed 4 (a speed 5 blunt weapon lost to the sword even on
    goblins at low levels).
  - Slings fire only `sling_stones` and bows only arrows (`AMMO_FOR`). Gus sells the sling, the
    stones and the ash quarterstaff.
  - Recipes: bronze flail (Smithing 2, with a log), falchion (5), bill (6, with a log); rowan rod
    (Fletching 3, a log bound with redberries), ash quarterstaff (Fletching 5, two logs);
    shepherd's sling (Crafting 3). The iron pieces and the iron-shod quarterstaff are sold by Hobb
    until iron bars arrive.
- **Every tier adds every family.** The smithing ladder gets falchions, flails, bills, warhammers
  and poleaxes; Fletching gets longbows, crossbows and quarterstaves; Crafting gets slings.
- **Later:** the longbow, crossbow, warhammer and poleaxe come with the S14 smithing climb and the
  ranged tiers. Boss uniques can bend a family's rules (a bill that reaches three tiles).
- **Open questions:**
  - Are crossbows a separate skill line, or Ranged only?
  - Do off-hand charms or books exist, for the hand a rod leaves free?

## 2. Equipment slots (11)

Head · Cape · Neck · Ammo · Weapon · Body · Shield/Off-hand · Legs · Hands · Feet · Ring

## 3. Gear tiers

### The two ladders (decided 2026-12-13)

Gear comes in **18 tiers on two interleaved ladders**: 9 that you smith, and 9 that only drop. Each
drop-only tier sits 5 levels above a smithable one, so the full ladder goes
1 · 10 · **15** · 20 · **25** · … · 80 · **85** · **95** (drop-only tiers in bold).

#### Smithable tiers (melee weapons and armour)

Each tier covers a band of about 11 Smithing levels. The dagger opens the band, and the platebody
needs the first level of the next band. The last band ends at 99, so Smithing is useful all the
way up.

| # | Tier | Wear level | Smithing band | Material | Where |
|---|---|---|---|---|---|
| 1 | Bronze | 1 | 1–12 | Copper + tin | Saltmarrow (built) |
| 2 | Iron | 10 | 12–23 | Iron | Copperhill |
| 3 | Steel | 20 | 23–34 | Iron + coal | Copperhill |
| 4 | Cobalt | 30 | 34–45 | Cobalt + coal | Copperhill / Deepforge |
| 5 | Verdite | 40 | 45–56 | Verdite + 2 coal | Deepforge |
| 6 | Orichalcum | 50 | 56–67 | Orichalcum + 3 coal | Deepforge |
| 7 | Duskiron | 60 | 67–78 | Duskiron + 4 coal | Greying ore |
| 8 | Rimesteel | 70 | 78–89 | Rime ore + 4 coal | Frostspine ore |
| 9 | Emberforged | 80 | 89–99 | Emberite + drake scale | Cinderpeak; Great Forge only |

#### Drop-only tiers (one dungeon per style)

These tiers can't be smithed, fletched or crafted. Each tier has **three style dungeons**: melee,
ranged and magic. Each dungeon has its own overworld zone and monsters, and a dungeon boss. A
dungeon drops its own style's pieces of the tier. The full list is in
[04 · 0](04-mobs-dungeons-bosses-raids.md#0-content-matrix-a-dungeon-per-style-a-boss-per-milestone-decided-2026-12-13).

A tier's stats sit between the smithable tiers around it. Its edge comes from an **effect that
rewards good technique** (section 1.1), not from bigger numbers.

| # | Tier | Wear level | Beatable with (the tier below) | Phase |
|---|---|---|---|---|
| 1 | Warbone | 15 | Iron (10) | 1 |
| 2 | Rootwoven | 25 | Steel (20) | 1 |
| 3 | Mirewrought | 35 | Cobalt (30) | 1 |
| 4 | Gravewrought | 45 | Verdite (40) | 2 |
| 5 | Tidecarved | 55 | Orichalcum (50) | 2 |
| 6 | Frostbound | 65 | Duskiron (60) | 2 |
| 7 | Thornscale | 75 | Rimesteel (70) | 3 |
| 8 | Greyward | 85 | Emberforged (80) | 3 |
| 9 | Starfallen | 95 | Greyward (85), or Emberforged with excellent play | 3 |

#### Milestone gear (boss-only)

Five milestones, at levels **60, 70, 80, 90 and 99**, each with **one boss per style**: 15 bosses
([04 · 0.2](04-mobs-dungeons-bosses-raids.md#02-milestone-bosses-15)). A milestone boss drops its
style's weapon and signature pieces, which are the best for that level. It can be beaten with the
drop-only tier 5 levels below it. At 99 this is the Awakened Heartwell gear from Raid II.

#### Shard sets (7, very rare, from the Shard bosses)

The Choirglass broke into **seven Shards**, and each Shard boss grew strong on one of them. Each of
those bosses also drops a **Shard set**: four armour pieces carrying a trace of its Shard's power.
There are seven sets, one per Shard, and they are the rarest drops outside the raids.

| Shard | Boss | Set | Power | Wear level | Phase |
|---|---|---|---|---|---|
| I | Old Gnarl | **Thornheart** | Growth: roots and regrowth | 25 | 1 |
| II | Sand-Tyrant Ashur | **Sandcrown** | Dominion: curses and command | 60 | 2 |
| III | Frost Matriarch Ysolde | **Rimeveil** | Stillness: freezing and slowing time | 65 | 2 |
| IV | Kragmaw the Rock Wyrm | **Stoneborn** | Endurance: weight and stone | 60 | 2 |
| V | The Pale Cantor | **Palelight** | Light and death: the border between them | 80 | 3 |
| VI | The Drowned King | **Tidecaller** | Tides: ebb and flow | 80 | 3 |
| VII | Vorthax the Ember Drake | **Emberheart** | Flame: fury and renewal | 80 | 3 |

- **Pieces.** A helm, a body, legs, and one **relic piece** that suits the Shard (Thornheart gloves,
  Sandcrown ring, Rimeveil cape, Stoneborn boots, Palelight amulet, Tidecaller ring, Emberheart cape).
  - The armour works with every combat style. Its stats sit at its wear level's tier, with Defence
    and a small bonus to all three styles.
- **Set bonuses** reward technique (section 1.1), like the drop-only tiers:
  - **2 pieces:** a small bonus in the Shard's theme. Example: Rimeveil makes your blessing switches
    last one tick longer.
  - **4 pieces:** the Shard's **power**, which follows a mechanic of its boss. Example: Thornheart
    roots an attacker for one tick when you step off a telegraphed tile.
- **Path variants.** As with the boss uniques
  ([07 · 1](07-story-branching.md#how-the-choice-links-to-gear)), the set drops in the variant of the
  Path you chose at **that Shard**:
  - ✦ **Draw** leans to burst damage and lifesteal, with a drawback.
  - ◆ **Seal** leans to steady damage and damage reduction.
  - ❀ **Mend** leans to healing, sustain and Devotion efficiency.
  - Each piece also counts toward the Path set bonus by Affinity (07 · 1, point 3).
- **Rarity.**
  - The story kill never drops a piece; only repeat kills of the boss do.
  - Each kill has **1/64** for a Shard piece (1/96 for Shards V–VII). The piece is picked from those
    you don't have yet, so a full set takes about 256 kills early, and about 384 late.
  - Bad-luck protection applies as for other uniques. Duplicates (after re-attuning) turn into
    Shard Dust.
  - The rates are first guesses, to be tuned in the Phase 1 balance pass (S23) and rechecked in each later phase's meta balance.
- **Difficulty rule.** Unchanged: each Shard boss is beaten with the tier below its own drops. A
  Shard set is a reward for mastering a boss, never a requirement.

**Difficulty rule.** Every dungeon and boss can be beaten with the tier directly below the one it
drops. For dungeons that tier is smithable (or fletched or crafted), so drops are never required to
progress; they only make the next step easier. Ranged and magic use their own bow, armour and staff
tiers in the same way.

### Ranged

| Tier | Level | Bow (Fletching) | Armour (Crafting) |
|---|---|---|---|
| 1 | 1 | Normal shortbow | Leather |
| 2 | 10 | Oak bow | Hard leather |
| 3 | 20 | Willow bow | Studded leather |
| 4 | 30 | Maple bow | Snakeskin (Thornwild) |
| 5 | 40 | — | Marsh drake hide |
| 6 | 50 | Yew bow | Ash drake hide |
| 7 | 60 | Ironwood bow | Frost drake hide |
| 8 | 70 | Elderwood bow | Storm drake hide |
| Uniques | 75–90 | Boss bows/crossbows | Raid armour |

Arrows: bronze → emberite arrowheads. Crossbow bolts are tipped with gems for special effects.

### Magic

| Tier | Level | Weapon | Armour |
|---|---|---|---|
| 1 | 1 | Apprentice staff | Novice robes |
| 2 | 20 | Elemental staves (gale/tide/stone/ember; infinite glyphs of that element) | Wizard robes |
| 3 | 40 | Battlestaves (Crafting) | Mystic Lantern robes (Order quest) |
| 4 | 60 | Ironwood channelling staff | Lumen-woven robes (Lumenwood) |
| 5 | 70 | Elderwood staff | Spiritsilk (Crafting 85) |
| Uniques | 75–90 | Boss staves / rods | Raid robes |

Spells use **glyphs**, made with Inscription: Gale, Tide, Stone, Ember (elemental); Mind, Chaos,
Void, Soul (tier glyphs); Ley (teleport).

### Jewelry (Crafting + Magic enchant)

Silver/gold base + gem (opal, jade, topaz, sapphire, emerald, ruby, diamond, starstone).
Example enchanted items: *Ring of Returning* (teleport), *Amulet of the Wayfarer* (run energy),
*Amulet of the Vanguard* (all-round melee), *Slayer's Signet* (contract tracking, teleport to master).

---

## 4. Boss & raid uniques (the chase items)

| Item | Slot | Source | Effect |
|---|---|---|---|
| Grisk's drain-fork | Weapon (12 Atk) | Rat-King Grisk | Reaches two tiles; favoured against rats |
| Grisk's crown | Head | Rat-King Grisk | Rats never start a fight with the wearer |
| Skarg's Cleaver | Weapon (30 Atk) | Skarg the Warchief | Best early edge; art *Cleave* |
| Gnarlwood Shortbow | Weapon (35 Rng) | Old Gnarl | Fast bow, small poison chance |
| Bogmother's Hex-charm | Neck | The Bogmother | +magic accuracy, poison immunity |
| Abbot's Censer | Off-hand | The Bone Abbot | +Devotion, slower drain |
| Eel-skin Boots | Feet | Mother of Eels | +ranged, water walking (shortcuts) |
| Ashur's Crook | Staff (60 Mag) | Sand-Tyrant Ashur | Curse: −10% enemy defence |
| Matriarch's Fang | Weapon (65 Atk) | Frost Matriarch Ysolde | A point weapon, freezes on art |
| Kragmaw Plate | Body (65 Def) | Kragmaw | Best tank body pre-raid |
| Serpent Priest's Mask | Head | Iksha | Venom on all attacks |
| **Choirglass set** (mid raid) | 3-piece | Raid I | Set bonus: +Shard power (story-linked) |
| Pale Cantor's Lantern | Off-hand | Pale Cantor | Light radius + undead damage +20% |
| Trident of Tides | Staff (80 Mag) | Drowned King | Built-in spell, charged with glyphs |
| Vorthax Scale Shield | Shield (80 Def) | Vorthax | Fire immunity, defence |
| Crucible Cape | Cape | The Crucible wave 30 | Best melee cape until the quest Cloak of the Five Voices ([lore/04 §5](lore/04-quests.md#5-best-in-slot-gear-from-quests)) |
| **Awakened quest weapons** | 99 | Raid II | Heartwell cores that awaken the chapter 11 quest weapons (Heartwell blade, Gale-strung bow, Lament staff) to their 99 form |
| **Auren armour** | 99 | Raid II | Best armour sets per style (the Auren tier) |

Drop rates: boss uniques 1/64–1/256; Shard set pieces 1/64 (Shards I–IV) or 1/96 (V–VII), from
pieces you don't have yet; raid uniques ~1/25 per completion, weighted by points.
**Bad-luck protection:** after 2× the listed rate, the chance ramps up. This is single-player, so it
should feel fair.

---

## 5. Food tiers

| Food | Heals | Cooking lvl |
|---|---|---|
| Shrimp | 3 | 1 |
| Trout | 7 | 15 |
| Salmon | 9 | 25 |
| Lobster | 12 | 40 |
| Swordfish | 14 | 45 |
| Frost trout | 16 | 60 |
| Eel-ray | 18 | 70 |
| Magma eel | 21 | 80 |
| Glimmerfin | 23 (+overheal) | 90 |
