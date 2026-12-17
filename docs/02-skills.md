# Skills

22 skills at release (+ Construction in the endgame phase). Max level **99**.

## 1. XP curve

```
xp_for_level(L) = floor( Σ_{l=1}^{L-1} floor(l + 300 · 2^(l / 8.5)) / 4 )
```

Implemented in `src/game/skills.ts`. Early levels come quickly; the cost doubles about every 8.5 levels.

| Level | Total XP | % of 99 |
|---|---|---|
| 2 | 81 | |
| 10 | 1,047 | |
| 20 | 3,597 | |
| 30 | 9,340 | |
| 40 | 22,271 | 0.8% |
| 50 | 51,413 | 1.8% |
| 60 | 117,169 | 4.1% |
| 70 | 265,648 | 9.4% |
| 80 | 601,066 | 21% |
| 90 | 1,358,983 | 48% (level 90 is "halfway") |
| 99 | 2,831,250 | 100% |

This is roughly 1/4–1/5 of a classic MMO grind. Target **~30 hours to reach 99** in one skill at
efficient rates, which suits a single-player game. The divisor (8.5) is the tuning knob: lower means
a steeper late game.

**Combat level** = `floor( (Def + Vit + floor(Dev/2)) / 4 + max(Melee, Ranged*1.5, Magic*1.5) * 0.325 )`
where `Melee = Attack + Strength`. Range 3–126.

---

## 2. Skill list

### Combat (7)

| Skill | Trained by | Unlocks |
|---|---|---|
| **Attack** | Melee accuracy style | Melee weapon tiers |
| **Strength** | Melee power style | Max hit; some heavy weapons (mauls) |
| **Defence** | Defensive styles | Armour tiers |
| **Vitality** | All combat (passive 1/3 XP) | Max HP (starts at 10) |
| **Ranged** | Bows, crossbows, thrown | Ranged weapons and leather armour |
| **Magic** | Casting spells | Spellbooks, staves, robes, teleports, utility spells |
| **Devotion** | Offering relics or bones at shrines | **Blessings**: protection from Melee/Ranged/Magic, stat boosts. They drain Devotion points |

### Gathering (5)

| Skill | Resources (early → late) |
|---|---|
| **Mining** | Copper/Tin 1, Clay 5, Iron 10, Silver 15, Coal 20, Gems 25, Cobalt 30, Verdite 42, Orichalcum 52, Duskiron 64, Rime ore 75, Emberite 86 |
| **Woodcutting** | Normal 1, Oak 15, Willow 30, Maple 45, Yew 60, Ironwood 70, Elderwood 80, Spiritwood 90 |
| **Fishing** | Shrimp 1, Sardine 5, Herring 10, Trout 20, Salmon 30, Pike 35, Lobster 40, Lake bass 50, Swordfish 55, Frost trout 62, Eel-ray 70, Magma eel 80, Glimmerfin 90 |
| **Foraging** | Herbs (8 tiers), mushrooms, berries, seaweed, secondary potion ingredients |
| **Hunting** | Snares → box traps → nets → falconry. Hides, feathers, meat, pets |

### Artisan (6)

| Skill | Makes |
|---|---|
| **Smithing** | Smelting bars; metal weapons and armour in 9 tiers, Bronze → Emberforged, one band of about 11 levels each, ending at 99 ([03 · 3](03-combat-and-gear.md#3-gear-tiers)); arrowheads, nails |
| **Cooking** | Food (heal values scale with tier), pies and stews (multi-bite), burn chance falls with level |
| **Fletching** | Bows, arrows, bolts, crossbow stocks, staves (unstrung) |
| **Crafting** | Leather and drake-hide armour, jewelry (rings and amulets, enchanted later), pottery, glass, battlestaves |
| **Alchemy** | Potions: stat boosts, antipoison, restore, Rot ward, raid potions |
| **Inscription** | **Glyphs** (magic ammo) from echo stones gathered at singing stones, teleport tablets, scrolls |

### Support (4)

| Skill | What |
|---|---|
| **Agility** | Courses (village → rooftops → mountain → Lumenwood), shortcuts, run energy recovery |
| **Thieving** | Pickpocketing, stalls, chests, locked doors; desert heists in Qal'Sera |
| **Slaying** | Kill contracts from Slaying masters. Some monsters can only be harmed by Slayers (e.g. wraiths need level 55) |
| **Farming** | Allotments, herbs, trees and fruit trees in patches. **Grows by play time, not real time**, so it's offline-friendly |

### Endgame phase

| **Construction** | Build your Homestead: bank chest, altar, teleport portals, trophy room, workshop |

### Planned rework: our own skills (asked for 2026-12-15, not scheduled)

The list above still follows RuneScape's too closely. Planned, pending the user's pick of each item:

**Reworks** (same role, our own take; mostly renames plus content):

| Now | Becomes | What changes |
|---|---|---|
| Agility | **Wayfaring** | Cross-country: stiles, fell paths, fords, dry-stone walls, cliff paths; shortcuts, faster travel, hidden ways. No rooftop laps |
| Thieving | **Smuggling** | Contraband runs past the excisemen, fair-day pickpocketing, hidden coves; stealth routes, not stall clicking |
| Alchemy | **Physick** | Herbals and remedies, 17th-century apothecary: poultices, tinctures, cordials |
| Inscription | **Illumination** | Scribing and illuminating: charms, travel scrolls, spell tablets; inks from oak galls and minerals |
| Devotion | Devotion, folk | Offerings at holy wells, wayside crosses and standing stones; each kind of site grants different blessings |
| Construction | **Housewrighting** | Timber framing, wattle and daub, thatch, stone |
| Fletching | **Bowyery** | Bows, arrows, staves and sling cords in one craft |

**New skills:**
- **Fettling** ("in fine fettle"). Fit Slaying trophies into gear: each piece has one to three
  fittings (lining, rivet, charm) by tier; e.g. a black dog's fang lining (+blunt defence),
  will-o'-wisp glass (light in dark places), wyrm-scale rivets (resist ember), a troll's knuckle
  (harder hits on stone creatures). Fittings come out at a cost. Gives Slaying its own reward loop.
- **Antiquary** (history). Knowledge and deduction, not dig-to-gather: survey barrows and hill
  forts, take stone rubbings, date finds by context, rebuild broken inscriptions (small puzzles).
  Rewards are knowledge: Commonplace Book entries and weaknesses, lost recipes and fittings, old
  fighting forms, hidden places.
- **Minstrelsy** (most speculative). Learn ballads and tunes from lore; play at inns for coin, to
  calm beasts or talk past guards, as short self-buffs in a fight, and to solve some quest puzzles.

**Kept:** Mining, Fishing, Woodcutting, Foraging, Hunting, Smithing, Cooking, Crafting, Farming,
with British flavour in content (coracles and eel traps, woad and madder dyeing, drove roads).

**Combat trio** (open question): recommended to keep Attack, Strength and Defence and add
**weapon-family drill** (using a family earns small perks for it) rather than a rewrite that would
touch the simulator, saves and every requirement.

**Thieving / Smuggling: no click per attempt** (asked for 2026-12-15). One click starts a
pickpocket, stall or chest and it **repeats on its own until a fail** (caught, stunned, the mark
turns, the stall is watched), a full bag, or the player moving: the same auto-repeat as gathering.
Can be built before the rest of the rework.

**Before building:** saves rename skill keys with a migration; quests, unlocks and docs follow.

---

## 3. Milestones (examples per skill)

Every 5–10 levels should unlock *something*. This is a sample; the full tables live in data files.

**Mining:** 1 copper/tin · 10 iron · 20 coal · 30 cobalt · 40 Deepforge access · 42 verdite · 52 orichalcum ·
60 deep gem veins in the Old Quarry Depths · 64 duskiron (the Greying) · 75 rime ore (Frostspine) · 86 emberite (Cinderpeak) · 99 cape: +10% ore yield

**Agility:** 1 Brindlewick course · 10 river stepping-stones shortcut · 25 Highmoor rooftops ·
40 Thornwild vines · 52 Frostspine climb · 60 Archipelago reef course · 75 Lumenwood canopy ·
85 Citadel walls shortcut · 99 cape: run energy doesn't drain

**Devotion (blessings):**

| Lvl | Blessing |
|---|---|
| 1 | Thick Skin (+5% Def) |
| 4 | Burst of Strength (+5% Str) |
| 10 | Rapid Recovery (Vitality regen ×2) |
| 25 | Protect Item (keep 1 extra item on death) |
| 37 | **Ward from Magic** |
| 40 | **Ward from Ranged** |
| 43 | **Ward from Melee** |
| 52 | Retribution (damage on death) |
| 60 | Lantern's Grace (+15% Atk/Str/Def) — quest-locked |
| 74 | Hawk's Eye II / Arcane Focus II |
| 85 | **Soulbind** (heal 1/4 of damage dealt) — raid unlock |

**Magic (spellbook highlights):**

| Lvl | Spell |
|---|---|
| 1 | Gale Bolt |
| 5 | Tide Bolt |
| 9 | Stone Bolt |
| 13 | Ember Bolt |
| 20 | Bind (root) |
| 25 | Brindlewick teleport |
| 33 | Lower Enchant (jewelry) |
| 41 | Gale Blast series |
| 45 | Highmoor teleport |
| 55 | Transmute (item → coins) |
| 62 | Wave series |
| 75 | Storm series |
| 80+ | **Lumen spellbook** (quest): Void / Soul spells with special effects (freeze, drain, AoE) |

---

## 4. Skill ↔ content links (why each skill matters)

| Skill | Feeds into |
|---|---|
| Fishing + Cooking | Food for bossing |
| Foraging + Alchemy | Potions for bossing and raids |
| Mining + Smithing | The 9 smithable melee tiers (wear level 1–80); arrowheads and bolt tips for Ranged |
| Woodcutting + Fletching | Bows and arrows; staves for Magic |
| Hunting + Crafting | Ranged armour; jewelry |
| Inscription | Magic ammo (glyphs) and teleports |
| Agility | Shortcuts into boss lairs, run energy |
| Thieving | Coins early, rare keys and seeds |
| Farming | Herbs (potions) and the best food |
| Slaying | Exclusive monsters that drop top-tier uniques |
| Devotion | Protection blessings needed for mid/late bosses |

Rule: **every skill must matter for combat progress or for unlocking the world.** No skill is only for show.
