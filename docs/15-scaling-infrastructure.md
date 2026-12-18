# Scaling the infrastructure (planned 2026-12-17)

The game is going from one mainland to **18 regions, each 2–5 times the mainland's size**, with 400
quests, about 100 bosses and 10+ dungeons and raids ([00 §6](00-overview.md#6-content-targets-full-game)).
Phase 1 must leave the engine ready, so that later phases only add data
([00 §5](00-overview.md#5-development-phases)). This is what the code does today, what breaks at that
size, and what to change. Nothing here is built yet.

## 1. What the code does today (measured, 2026-12-17)

| Area | Today | Why it matters |
|---|---|---|
| Map size | The mainland is 344 × 240 tiles (about 83,000). A region of 2–5× is about 165,000–410,000 tiles | Everything below scales with that |
| Maps | `MAP_BUILDERS` imports every builder statically; a map is built in code the first time it is visited, whole | Build time and memory per region; the app ships all regions at once |
| World | One `tiles` array of tile codes plus a map of objects, all held at once | Fine in memory, but whole-map work does not scale |
| NPC simulation | `processNpc` runs for **every** NPC on the map every tick | Thousands of NPCs in a big region would slow the tick |
| Pathfinding | A* with a 4,000-node cap, keyed `x * 65536 + y` | The cap suits short walks; long cross-region clicks need waypoints or a travel route |
| Ground art | Painted in chunks as needed; the whole-map image is capped at 1,280 px (2 px per tile at least) | Chunking scales; the map image gets coarse |
| Minimap and world map | The minimap chart is one canvas at 4 px per tile; the world map draws the painted image | At 5× the chart is about 11 million pixels: near the iPhone canvas limit |
| Fog | 8-tile cells, saved as hex per map | Scales well |
| Saves | JSON in `localStorage`, three slots | Roughly 5 MB shared by everything; 400 quests, 18 fog maps and a Collection log add up |
| Layout versions | One `MAINLAND_LAYOUT` number with `moveMainland` steps | One map can be migrated; 18 cannot share one number |
| Data | `quests`, `dialogues`, `npcs`, `items` are large single files (`dialogues.ts` 1,188 lines) | 400 quests and 100 bosses will not fit in these files |
| Code | `game.ts` 2,682 lines, `ui.ts` 1,857, `renderer.ts` 1,502 | Raids and companions will not fit without splitting |
| Build | One bundle of about 735 kB (Vite already warns); service worker caches the shell | 18 regions in one file is too much |
| Tests | Data tests build and check maps; boss tests run the fight simulator | Test time grows with every region and boss |

## 2. What to change

### 2.1 Content packs and lazy loading (before the second region)
- **A region is a pack:** `src/data/regions/<id>/` with a manifest (id, name, level band, maps,
  quests, NPCs, items, dialogues, bosses, music, travel links). A registry loads packs.
- **Load one region at a time** with dynamic `import()`. Quest names, items and bestiary
  entries stay in a small eager index, because saves and journals refer to them anywhere; the
  heavy parts (map builders, art, dialogue bodies, quest hooks) load with the region.
- **Split the big data files by region**, keeping one place for cross-region references.
  `data.test.ts` checks every pack against the global registry, so a broken reference still fails.
- Phase 1 work: introduce the pack format and move the mainland into it, as the proof.

### 2.2 Map build and storage
- **Measure first:** time `buildMainland` and the memory of a built map, then extrapolate to 5×.
- **Bake maps if building is slow:** build once and ship compact tile data (run-length or chunked)
  with a loader, instead of procedural code on every visit. Procedural helpers (`blob`, `curve`,
  `scatter`) stay as authoring tools.
- **Chunked world data:** keep tiles and objects in chunks the size of the ground painter's, so
  only the chunks near the player need to be live.
- **Regions as separate maps, joined by links:** a region is one map (or a few), and the world
  atlas joins them, so no single map has to hold 18 regions.

### 2.3 Simulation
- **Active-area simulation:** tick only NPCs within a radius of the player (about 2 screens plus
  the leash). Others sleep; on waking they are placed by their schedule or respawn timer, since
  ticks come from the game clock, never the wall clock.
- **Spatial index** (a grid of buckets) for "who is near me" queries (aggro, packs, chatter).
- **Long routes:** a region route graph (roads, gates, hubs) for cross-region clicks, with A*
  only for the last leg and a larger node cap when needed.
- **Respawn and world bosses:** mini bosses use the same respawn timers, saved by id, so
  scattered bosses that you find are tracked without a live NPC.

### 2.4 Rendering and the maps
- **Minimap and world map in tiles of chart:** draw the chart in chunks (on demand, cached),
  not one canvas, to stay under the iPhone limit. A 16-million-pixel ceiling is the budget.
- **World map layers:** region map, then a world atlas of the 18 regions; both fog-aware.
- **Painted map image:** decided separately (S15: use the clean chart on the world map too).
- **Memory budget for the ground painter** per region, with eviction already in place (the
  last three maps are remembered).

### 2.5 Saves
- **Move saves to IndexedDB** (keeping `localStorage` as a fallback and the import/export file
  as the backup), so the 5 MB limit does not bite. Slots, versions and the `save.ts`-only rule stay.
- **Per-region layout versions:** replace the single `MAINLAND_LAYOUT` with a map of
  `region id -> layout version` and a migration registry per region.
- **Compact fog and state:** keep the hex fog; store quest variables, bestiary and the
  Collection log as small keyed maps with defaults for old saves.

### 2.6 Travel
- **A data-driven travel network** (post-horses, teleports, waystones, boats and shortcuts) read
  from each region's manifest, with a hub in each region and quest-earned fast tracks
  ([08 §S14](08-mainland-phase1.md)). Large regions need these to feel good.
- **A world atlas screen** to pick a region once its travel hub is found.

### 2.7 Quests, bosses, raids and companions
- **Quest authoring checks in tests:** every quest declares what it pays (lore, gear, XP,
  automation, perk, or a vast coin sum, [05 rules 8 and 9](05-quests.md)), and a test fails if
  it declares none. A second test checks every side quest's help for the main story when it
  claims one.
- **A boss spec** (type, phases, wind-ups, drops, respawn, where it is found) driving both the
  fight and the simulator, with the simulator run per tier table so 100 bosses stay quick.
- **Moons-style dungeon and raid frameworks:** a multi-boss run with state that persists across
  rooms, learn-by-repeating mechanics, a solo-scaled difficulty and checkpoints.
- **Companions:** a follower entity (follow, assist, simple orders), recruited by quests, saved
  with their level, never required.

### 2.8 Code structure
- **Split `game.ts`, `ui.ts` and `renderer.ts` by system** (combat, quests, crafting, travel,
  bosses, raids; panels; layers) before raids and companions land, without changing behaviour.
- **Keep the rules** in CLAUDE.md: gameplay in `src/game`, no wall clock, ambient random numbers
  separate, content as data.

### 2.9 Build, test and tooling
- **Code-split the build** by region pack; the service worker caches packs as they are first
  visited and the desktop installer ships them all (it runs offline anyway).
- **A content counter** (`npm run content:count`) that prints the counts against the targets in
  [00 §6](00-overview.md#6-content-targets-full-game), so progress is visible.
- **Region template and checklist:** a generator for a region pack's folders and a checklist
  from docs 11 and 12, plus a planning step before each region phase: theme, level band, the
  8–10 main quests, the side-quest list, bosses, dungeons and the map's shape.
- **Fast tests:** build maps once per test run, cache the results, and run the boss simulator in
  parallel; keep `npm run check` under about a minute as content grows.

## 3. Order of work

*(2026-12-18: the code split and pack format now come first, as the pre-S15 sessions in [16](16-parallel-development.md). The list below is otherwise unchanged.)*

1. **In Phase 1, as session S23a** (before the balance pass): measure map build time and memory;
   the pack format with the mainland moved into it; lazy loading; per-region layout versions;
   IndexedDB saves; active-area NPC simulation and the spatial index; chunked chart drawing; the
   content counter; and the code split of `game.ts`. These are the parts that are hard to change
   once many regions exist.
2. **Before the first new region (Phase 2):** the travel network data format and the world atlas;
   the quest-reward tests; the region template.
3. **Alongside the first Moons-style dungeon, raid and companion:** their frameworks (S15–S17
   and later), built once and reused.
4. **Every region phase:** a region-planning step, the pack, tests, and a meta-balance pass.

## 4. Risks
- **Build time of huge procedural maps:** the reason to measure first and bake if needed.
- **Phones:** canvas limits and memory, so the memory budget and chunked drawing are tested at
  844 × 390 and on a real iPhone.
- **Authoring effort:** the biggest risk is the time to build 17 regions. The pack, the template,
  the counters and the planning step exist to keep each one predictable.
