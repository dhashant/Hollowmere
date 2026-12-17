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

### Phase 1: The core game (re-planned 2026-12-17)

Phase 1 builds **the game's systems, not its content**. By its end the core game is 80–90% built,
balanced and tested, and every later phase only plugs content into it. It climbs to the first main
boss (the Bogmother) and the first Shard, so the whole loop can be played from a fresh save.
- **Systems:** combat styles, attack types, weapon families and weapon arts (special attacks), magic
  and Devotion, ranged, shields, packs and smarter monsters, the boss framework and fight
  simulator, dungeons, Slaying contracts, shops and economy, banking, gravestones, post-horse
  travel, quests, quest trees and branching choices, the Path choice and Shard sets, the Journal
  hub and Collection log, music and ambience, saves, desktop and phone play.
- **All 22 skills** have a real training loop with levelled content up to about level 40, so the
  higher tiers only need more of the same (Foraging, Alchemy, Inscription, Agility, Thieving,
  Hunting, Slaying and Farming move here from the old Phase 2).
- **Regions:** Saltmarrow Isle, Brindlewick, Gullwind Port, Mossgrove Woods, Copperhill and Fenwick
  Bog: enough ground to teach every system.
- **Gear and dungeons:** the whole tier ladder defined (smithable and drop tiers, every tier checked
  against the one below by the simulator); the dungeons and bosses that teach each style: Goblin
  Warren (Skarg), Old Quarry Depths, Gnarlroot Hollow (Old Gnarl, Shard I) and the Mire (the
  Bogmother).
- **Story and quests:** main chapters 1–5, one tree per skill taught through its early tiers, and the
  side quests the systems need.
- **Balance and testing:** the XP curve to 99, the economy, the combat tier gaps and every boss
  checked by the simulator, plus a full fresh-save playthrough.

**Done when:** a fresh character can play from Saltmarrow to the Bogmother using every skill and
system, the headless tests and simulator cover them, and a later phase can add a region by data
alone, with no engine work.

### Later phases: one area and its content each

From Phase 2 on, each phase is **one area and everything that belongs to it**: its map, monsters,
quests, shops, dungeons, bosses, gear tier, music and lore, added as data to the Phase 1 systems.
Each phase ends with a light balance pass of its own band and, from Phase 2, a **meta balance**
check across the whole ladder.

| Phase | Area and its content |
|---|---|
| 2 | Highmoor (capital of Aldmere), plus the early-game backfill: the remaining tier 1–3 quests, *Ghosts of Brindlewick*, *The Lighthouse Keeper*, the four extra early style dungeons (Lighthouse Undercroft, Smugglers' Tunnel, Wisp Hollows, Kobold Warrens), and the Trading Post |
| 3 | Greywater Lakes |
| 4 | Deepforge Halls |
| 5 | Sunscar Desert |
| 6 | Frostspine Mountains |
| 7 | Thornwild Jungle, and **Raid I: Crypt of the Sunken Crown** (ends the mid game: main chapters 6–9) |
| 8 | The Greying |
| 9 | The Drowned Archipelago, with **The Crucible** |
| 10 | Cinderpeak |
| 11 | Lumenwood and **Raid II: Auren Below** (main chapters 10–12, the ending) |
| 12 | Endgame and polish: hard-mode raids and bosses, achievement diaries, Construction / Homestead, pets, capes, Hardcore mode, accessibility, wider desktop packaging |

Mid-game gear (Verdite, Orichalcum, Duskiron; Gravewrought, Tidecarved, Frostbound), Shard sets
II–IV, tree tiers 4–5 and the 60/70 milestone bosses arrive across phases 2–7 with the areas that
hold them; the late tiers and Shards V–VII across phases 8–11. The area order above is a first
draft, to be fixed when each phase is planned. "Phase 4" in older docs (Construction, hard modes,
diaries) means the final endgame phase (12).

---

## 6. Content targets (full game)

### Where the hours come from (decided 2026-12-17)

The game should run to hundreds of hours, split three ways:
- **Quests: at least 100 hours.** Hand-written, never filler ([quests are fun](05-quests.md)). At
  about 40–50 minutes a quest, the ~130 planned quests give roughly 90–100 hours, so the quest
  count may need to grow (more side quests per area) to clear 100 comfortably. Each later area
  phase carries its share.
- **Gear grind: hundreds of hours.** Boss and monster uniques, Shard set pieces and pets drop at
  rates around **1/100 and rarer** (the current 1/40–1/256 and 1/64–1/96 rates are first guesses to
  be raised in the balance passes), with bad-luck protection so no run is endless. Gear power
  stays technique-first ([03](03-combat-and-gear.md)), so the grind is for upgrades and
  collection, not to get past a wall.
- **Skilling: about 30 hours to 99** in one skill, as already set in [02](02-skills.md). It stays
  short on purpose; skilling does not stretch the game.

| Content | Target |
|---|---|
| Regions | 17 |
| Skills | 22 (+1 in the endgame phase) |
| Quests | ~130: 12 main chapters, 112 skill-tree quests (14 trees × 8), and side quests |
| Dungeons | 27 planned style dungeons (9 per phase, early through late); the older 17-location outline is historical, not an additional count |
| Bosses | 15 milestone bosses plus dungeon and raid bosses ([04 §0](04-mobs-dungeons-bosses-raids.md#0-content-matrix-a-dungeon-per-style-a-boss-per-milestone-decided-2026-12-13)) |
| Raids | 2 (+ hard modes) |
| Monsters | ~120 types |
| Items | ~900 |
| Music tracks | ~40 (one per region/dungeon) |
