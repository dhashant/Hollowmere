# Combat & Gear

## 1. Combat system

- **Tick-based** (0.6 s). Every weapon has an **attack speed** in ticks (daggers 4, swords 4,
  scimitars 4, longswords 5, mauls 6–7, shortbows 3–4, longbows 6, crossbows 5, staves 5).
- **Three styles in a triangle:** Melee beats Ranged, Ranged beats Magic, Magic beats Melee.
  Monsters have weaknesses and defensive stats per style (stab/slash/crush, ranged, magic).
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

## 2. Equipment slots (11)

Head · Cape · Neck · Ammo · Weapon · Body · Shield/Off-hand · Legs · Hands · Feet · Ring

## 3. Gear tiers

### Melee (smithable up to 70)

| Tier | Level | Material | Source |
|---|---|---|---|
| Bronze | 1 | Copper + tin | Smithing 1 |
| Iron | 10 | Iron | Smithing 15 |
| Steel | 20 | Iron + coal | Smithing 30 |
| Cobalt | 30 | Cobalt + coal | Smithing 40 |
| Verdite | 40 | Verdite + 2 coal | Smithing 55 |
| Orichalcum | 50 | Orichalcum + 3 coal | Smithing 65 |
| Duskiron | 60 | Duskiron + 4 coal | Smithing 75, Blightlands ore |
| Emberforged | 70 | Emberite + drake scale | Smithing 85, Cinderpeak; Great Forge only |
| *Boss / raid uniques* | 75–90 | — | See below |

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
| Uniques | 75–90 | Boss staves / wands | Raid robes |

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
| Skarg's Cleaver | Weapon (30 Atk) | Skarg the Warchief | Best early slash; art *Cleave* |
| Gnarlwood Shortbow | Weapon (35 Rng) | Old Gnarl | Fast bow, small poison chance |
| Bogmother's Hex-charm | Neck | The Bogmother | +magic accuracy, poison immunity |
| Abbot's Censer | Off-hand | The Bone Abbot | +Devotion, slower drain |
| Eel-skin Boots | Feet | Mother of Eels | +ranged, water walking (shortcuts) |
| Ashur's Crook | Staff (60 Mag) | Sand-Tyrant Ashur | Curse: −10% enemy defence |
| Matriarch's Fang | Weapon (65 Atk) | Frost Matriarch Ysolde | Stab weapon, freezes on art |
| Kragmaw Plate | Body (65 Def) | Kragmaw | Best tank body pre-raid |
| Serpent Priest's Mask | Head | Iksha | Venom on all attacks |
| **Crown-bearer set** (mid raid) | 3-piece | Raid I | Set bonus: +Shard power (story-linked) |
| Pale Warden's Lantern | Off-hand | Pale Warden | Light radius + undead damage +20% |
| Trident of Tides | Staff (80 Mag) | Drowned King | Built-in spell, charged with glyphs |
| Vorthax Scale Shield | Shield (80 Def) | Vorthax | Fire immunity, defence |
| Crucible Cape | Cape | The Crucible wave 30 | Best melee cape |
| **Hollow-forged weapons** | 85–90 | Raid II | Hollow Blade (melee), Riftbow (ranged), Starfall Staff (magic) |
| **Sundered armour** | 85 | Raid II | Best armour sets per style |

Drop rates: boss uniques 1/64–1/256; raid uniques ~1/25 per completion, weighted by points.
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
