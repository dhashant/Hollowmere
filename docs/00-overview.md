# Hollowmere — Game Design Overview

> Working title. A single-player, offline, tile-based 2D pixel-art RPG inspired by the *feel* of
> classic tick-based MMOs: skill grinding, quest-driven unlocks, dangerous dungeons, bosses and raids.
> All world, lore, names and content are original.

## Document index

| Doc | Contents |
|---|---|
| [00-overview.md](00-overview.md) | Vision, pillars, tech, development phases |
| [01-world-and-map.md](01-world-and-map.md) | Lore, regions, world map, travel |
| [02-skills.md](02-skills.md) | All skills, XP curve, unlock milestones |
| [03-combat-and-gear.md](03-combat-and-gear.md) | Combat system, gear tiers, boss uniques |
| [04-mobs-dungeons-bosses-raids.md](04-mobs-dungeons-bosses-raids.md) | Monsters, dungeons, bosses, raids |
| [05-quests.md](05-quests.md) | Main story + ~50 side quests |
| [06-systems-and-economy.md](06-systems-and-economy.md) | Death, banking, shops, saves, UI |
| [07-story-branching.md](07-story-branching.md) | Paths, factions, branching quests, endings, choice-linked gear |
| [08-mainland-phase1.md](08-mainland-phase1.md) | The Phase 1 build plan: mainland regions, systems, sessions |
| [09-sound.md](09-sound.md) | Sound effects and music, all generated in code, and when they're built |
| [10-living-mainland.md](10-living-mainland.md) | The S11 world update: Gullwind moved, the River Road, plants, animals, town life |
| [11-world-building.md](11-world-building.md) | Rules every area follows: relief, borders and town walls, no dead content, lived-in towns, scale |
| [12-art-and-animation.md](12-art-and-animation.md) | Rules every sprite and fight follows: chibi proportions for people and animals, big detailed bosses, animated attacks |
| [13-architecture.md](13-architecture.md) | How the code works: layout, every system's notes, the art pipeline, UI conventions, console and URL parameters (moved out of CLAUDE.md) |
| [14-player-creation.md](14-player-creation.md) | Overarching vision and staged plan for safe, AI-assisted player-created content |
| [lore/](lore/README.md) | **Spoilers.** The full history, lore, peoples and quest trees |

---

## 1. Vision

You wash up on a small island with nothing. Hundreds of hours later you stand in a drowned city
beneath the mere, wearing gear you earned piece by piece: from bosses, from long skilling sessions,
and from quests that opened up the world.

**Pillars**

1. **Everything is a ladder.** Every skill, gear slot and region has a clear next step you can see.
2. **Quests open the world.** Quests unlock areas, shortcuts, spells, gear and boss fights. They are
   how you progress, not side content.
3. **Dense, hand-placed world.** No empty filler. Every screen has something: a node, an NPC, a
   shortcut, a secret, a monster.
4. **Readable, tactical combat.** Tick-based, telegraphed boss mechanics. Prayer-style protection,
   switching combat styles, managing food.
5. **Offline-respectful.** No dailies, no timers that punish you for not playing. The grind is
   tuned for one player (shorter than an MMO), and you can pause anywhere.
6. **A world players can make their own.** A future, optional creation system will let players
   safely extend and customise their experience, manually or with AI assistance, while the
   original world and an unmodified game remain intact. The game validates and runs content;
   AI never edits its source code. See [the creation plan](14-player-creation.md).

## 2. Core game feel

- **Top-down 2D, tile grid.** Click to move, with A* pathfinding. Keyboard movement is optional.
- **Game tick = 0.6 s.** All actions (attacks, skilling, movement steps, regen) resolve on ticks.
  This is the source of the classic "rhythm" and makes combat deterministic and testable.
- **Inventory of 28 slots**, plus 11 equipment slots, plus a bank.
- **Right-click context menus** on everything (Talk-to, Attack, Pickpocket, Examine…).
- **Every object has examine text.** This is a cheap way to add a lot of charm and lore.

## 3. Tech (decided)

**Targets:** desktop browsers, Windows, **iPhone and Android** (and iPad as a bonus).

| Concern | Choice | Why |
|---|---|---|
| Language | **TypeScript** | Typed data models for hundreds of items, NPCs and quests |
| Rendering | **Custom Canvas 2D** world renderer | Small, fast on mobile Safari, pixel-perfect scaling, no engine lock-in |
| UI | **HTML/CSS overlay** | Crisp text at any resolution, easy responsive layouts for phone vs desktop |
| Build | **Vite** | Fast dev loop, `--host` for testing on a phone over Wi-Fi |
| Maps | ASCII/TS map data in Phase 0 → Tiled JSON later | Start simple; switch when maps grow |
| Content | TS data files | Items, NPCs, drops and quests are data, not code |
| Saves | localStorage/IndexedDB, versioned schema + export/import | Fully offline |
| iPhone and Android | **PWA**: web manifest + service worker, install from a hosted HTTPS link | Runs full-screen and offline after setup; no app store needed |
| App Store (optional, later) | Capacitor wrapper | Needs a Mac + Apple developer account |
| Windows playtest | Electron + per-user NSIS installer | Bundled offline runtime; browser and iPhone remain supported |
| Tests | Vitest | Combat math, XP, pathfinding and quest state are pure functions |

### Mobile design rules
- Tap to move and tap to do the default action (attack, chop, talk). **Long-press** opens the
  context menu (the right-click equivalent).
- Landscape is the main orientation on phones. The side panel becomes a bottom-right button bar
  plus slide-out drawers.
- Tap targets ≥ 44 pt. No hover-only info (hover tooltips are mirrored on long-press).
- Honour the safe areas (notch / home indicator). Pause and save on `visibilitychange`, because iOS
  kills background tabs.
- Performance budget: 60 fps on an iPhone 12. Draw only visible tiles, cache static tile layers in
  chunk canvases.

### Art: generated pixel art
There are no external art sources. All sprites are **generic pixel art generated in code**:
- Tiles (16×16) are drawn procedurally from a fixed ~48-colour palette with seeded noise for texture
  variation (grass, sand, water, stone, paths, walls, floors).
- Characters and monsters are hand-authored **pixel grids in code** (palette-letter strings),
  with recolouring for tiers (bronze/iron/steel gear tinting, goblin vs. hobgoblin, etc.).
- Item icons use the same pixel-grid format, with palette swaps per material tier.
- Everything renders to a sprite atlas at startup. Swapping in real art later never touches game code.

---

## 4. Progression bands

| Band | Combat level | Skill levels | Regions | Content |
|---|---|---|---|---|
| **Early** | 3–40 | 1–40 | Saltmarrow Isle, Brindlewick, Mossgrove, Copperhill, Gullwind, Fenwick Bog | 9 style dungeons (Skarg, Old Gnarl and the Bogmother among their bosses), main chapters 1–5, skill-tree tiers 1–3, 6 side quests, Shard I |
| **Mid** | 40–75 | 40–70 | Highmoor, Greywater, Deepforge, Sunscar, Frostspine, Thornwild | 9 style dungeons, 6 milestone bosses (60, 70; Raid I holds the 70s), main chapters 6–9, tree tiers 4–5, Shards II–IV |
| **Late** | 75–99 | 70–99 | the Greying, Drowned Archipelago, Cinderpeak, Lumenwood | 9 style dungeons, 9 milestone bosses (80, 90, 99; Raid II holds the 99s), main chapters 10–12, tree tiers 6–7 and Mastery, Shards V–VII |
| **Endgame** | 99s | 99s | All | Hard-mode raids, boss rematches, collection log, homestead |

The main story ties all three bands together. The **seven Shards of the Choirglass** are held by seven major
bosses. Collecting them unlocks the final raid.

---

## 5. Development phases

Each phase ends with something playable from a fresh save.

### Phase 0: Foundation (engine, no real content)
- Tile map rendering from Tiled, camera, chunk loading
- Click-to-move with A*, 0.6 s tick loop, entity system
- UI shell: inventory, equipment, skills tab, chat/log, right-click menus, minimap
- Data loaders for items, NPCs, objects and drop tables; typed schemas with validation
- Dialogue system (branching, with conditions and actions) and a quest state machine
- Save/load (versioned), settings, debug console (`/tele`, `/give`, `/setlvl`)
- Placeholder art generator

**Done when:** you can walk a test map, chop a tree, get XP, fight a rat, die, respawn, save and reload.

### Phase 1: Early game (vertical slice)
- Regions: Saltmarrow Isle (tutorial), Brindlewick, Mossgrove Woods, Copperhill, Gullwind Port, Fenwick Bog
- 14 skills: Attack, Strength, Defence, Vitality, Ranged, Magic, Devotion, Mining, Smithing,
  Fishing, Cooking, Woodcutting, Fletching, Crafting (Devotion unlocks in main ch.3, ahead of the
  Bogmother, who teaches protection blessings)
- Gear tiers: smithable Bronze → Iron → Steel → Cobalt (1–30), and drop-only Warbone (15), Rootwoven (25)
  and Mirewrought (35), each from three style dungeons (melee, ranged, magic); the first Shard set,
  Thornheart, from Old Gnarl
- 9 style dungeons (3 tiers × melee, ranged, magic) with their dungeon bosses, including Skarg, Old
  Gnarl and the Bogmother
- Quests: main story chapters 1–5, tiers 1–3 of every skill tree (where its region exists), 6 side
  quests ([lore/04 §8](lore/04-quests.md#8-what-phase-1-builds))
- Banking, shops, death and gravestones, music system

**Done when:** a new player has 8–12 hours of content and a first boss kill that feels earned.

### Phase 2: Mid game
- Regions: Highmoor, Greywater Lakes, Deepforge Halls, Sunscar Desert, Frostspine, Thornwild
- New skills: Foraging, Alchemy, Inscription, Agility, Thieving, Hunting, Slaying, Farming
- Smithable gear to 60 (Verdite, Orichalcum, Duskiron), drop tiers Gravewrought (45), Tidecarved (55)
  and Frostbound (65) from 9 style dungeons, milestone bosses at 60 and 70 (6), Shard sets II–IV,
  weapon arts (special attacks)
- 9 style dungeons, 6 milestone bosses, **Raid I: Crypt of the Sunken Crown**
- Main chapters 6–9, skill-tree tiers 4–5, Slaying contracts, fast travel network

### Phase 3: Late game
- Regions: the Greying, Drowned Archipelago, Cinderpeak, Lumenwood
- Smithable Rimesteel (70) and Emberforged (80); drop tiers Thornscale (75), Greyward (85) and
  Starfallen (95) from 9 style dungeons; milestone bosses at 80, 90 and 99 (9), ending with the
  Awakened Heartwell gear; Shard sets V–VII
- **The Crucible** (wave arena), **Raid II: Auren Below** (finale)
- Main chapters 10–12 (the ending), skill-tree tiers 6–7 and the Mastery quests

### Phase 4: Endgame and polish
- Hard-mode raids and bosses, collection log, achievement diaries per region
- Construction / Homestead skill, pets, cosmetic capes for 99s
- Hardcore mode, audio pass, balancing, accessibility; expand desktop packaging beyond the early
  Windows playtest build as needed

---

## 6. Content targets (full game)

| Content | Target |
|---|---|
| Regions | 17 |
| Skills | 22 (+1 in Phase 4) |
| Quests | ~130: 12 main chapters, 112 skill-tree quests (14 trees × 8), and side quests |
| Dungeons | 27 planned style dungeons (9 per phase, early through late); the older 17-location outline is historical, not an additional count |
| Bosses | 15 milestone bosses plus dungeon and raid bosses ([04 §0](04-mobs-dungeons-bosses-raids.md#0-content-matrix-a-dungeon-per-style-a-boss-per-milestone-decided-2026-12-13)) |
| Raids | 2 (+ hard modes) |
| Monsters | ~120 types |
| Items | ~900 |
| Music tracks | ~40 (one per region/dungeon) |
