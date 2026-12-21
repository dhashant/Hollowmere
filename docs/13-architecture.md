# 13 · Architecture and conventions (reference)

The detailed notes for working in the code, moved out of CLAUDE.md (2026-12-15) so they are read
only when needed. CLAUDE.md keeps the rules that apply to every change and points here. **Before
touching an area, read its section here** (search for its heading).

Sections: [Code layout](#code-layout) · [Architecture notes](#architecture-notes) (tick loop,
content, quest trees and hooks, attack types and weapons, slaying, lore and lamps, game → UI
queues, HTML safety, save, maps and the mainland layout, biomes and plants, elevation,
boundaries, town life, critters, routines and chatter, minimap, outfits, bosses, home teleport,
gathering, shops, bundles, cooking, stalls, ground rendering, joystick, skill guides, panels,
equipment) · [Art pipeline](#art-pipeline-srcrenderpxts) · [UI conventions](#ui-conventions) ·
[Testing and debugging](#testing-and-debugging)

## Code layout

**S14e moves:** the mainland is a pack in `src/data/regions/mainland/`. Older mentions of `data/maps/{mainland,brindlewick,layout,sewers}.ts`, `data/stables.ts`, `data/quests-*.ts` and `data/dialogues-*.ts` mean the files in that pack's `map/`, `quests/` and `dialogues/`. Scenery sprites self-register from `render/sprites/*.ts` and icon kinds from `render/icons/*.ts`. Tools: `region:new`, `agent:worktree`, `check:region`, `content:count`; role briefs in `docs/agents/`.

```
src/
  core/      constants (TILE = 16, tick = 0.6 s, SAVE_KEY), seeded RNG
  audio/     sound settings and procedural Web Audio playback (music and ambience are future work)
  data/      registry.ts (auto-discovers `quests-*.ts` and `dialogues-*.ts`; `PACK_ORDER` sets the order),
             regions/ (region pack format and manifests, docs/16), content as data: items, npcs, objects, quests, dialogues, recipes, magic,
             quests-town / dialogues-town (the S10 town tier quests), slaying (contracts),
             quests-mossgrove / dialogues-mossgrove (S13 quests), quests-copperhill (S14 quest),
             trees (quest trees and story chapters), lore (lore-journal texts),
             unlocks (skill guides), shops, critters (the small animals),
             weapons (weapon families, their styles and quirks), maps/ (builder, index = every map by id,
             saltmarrow, cellar, mainland = the 344×240 mainland (Gullwind Port, the River Road,
             the outskirts, Mossgrove and the regions to come), brindlewick = the hub, built into the mainland map,
             layout = mainland size and the towns' offset, sewers = the first dungeon,
             testfield = a 176×128 dev map for the ground benchmark)
  game/      simulation with no DOM, so tests can run it headless:
             game.ts (state, tick loop and thin facade methods), systems/ (the actions by area: maps,
             quests, equipment, inventory, bank, shops, talk, movement, objects, crafting, fighting, npcai,
             bosses, death, discovery; each function takes the Game first; shared.ts = constants and types), entities, combat, skills (XP curve),
             inventory, pathfinding, dialogue, world, save, shop (pricing), gear (comparing
             items with what's worn), debug (console commands), bossSim (fight simulator),
             slaying (contract kills and the board), guide (the skill guides' list of
             recipes and sources, and each item's "Used in"),
             trees (tier states and needs, canStartQuest, waking stage),
             critters (critters' behaviours and ticking), sound (transient sound cue types)
  render/    procedural art and the canvas renderer:
             px.ts (pixel canvas helper), palette, tiles (ground painter, chunk by chunk),
             ground (chunk cache), buildings, characters, sprites (scenery and
             weapon overlays), creatures (animals, critters, bosses), icons, renderer.ts (camera, frame loop,
             facade), layers/ (scenery, entities, effects, markers, minimap, worldmap), bench (`?bench=1`)
  ui/        HTML/CSS overlay: ui.ts (shell, tabs, menus, facade), panels/ (one file per panel: inventory, skills, abilities,
             quests, journal, book, settings, dialogue, bank, shop, tracker, hud), theme.ts
             (the paper and wood grain textures, painted in code and handed to CSS),
             dom.ts (element helpers, escaping, tap / long-press / drag), controls (joystick,
             keys), input (canvas taps → game actions), style.css
tests/       core.test.ts (math, pathfinding, UI text helpers), data.test.ts (cross-references
             between content files), game.test.ts (headless gameplay and regressions),
             shop.test.ts, gear.test.ts, maps.test.ts (moving between maps), gullwind.test.ts
             (ferry, bait fishing, Gullwind shops, Tall Tales), conveniences.test.ts (full-bag making,
             the cooking choice, drop all junk, bank bundles), brindlewick.test.ts (respawn,
             gravestone fee, stalls and theft, fly fishing, altar), riverroad.test.ts (the S11a River Road
             country, layout 3), plants.test.ts (S11b plants by habitat), quests-s7.test.ts (the four
             Brindlewick quests, world-map fog), sewers.test.ts (the Sewers, Rats in the Cellar,
             boss framework, home teleport), boss.test.ts (fight simulator checks), ground.test.ts
             (chunks match a whole-map paint pixel for pixel), trees.test.ts (tree web, labels,
             lamps, lore journal), quests-s10.test.ts (the town tier quests, placements, the
             Lamp Roads fuse), guide.test.ts (skill guide lists, "Used in"), townlife.test.ts
             (S11c critters, routines and chatter), combat-types.test.ts (S12a attack types,
             weaknesses, weapon families), s12b.test.ts (enemy modes, packs, bounded wandering,
             book discoveries, saves, boss warnings)
docs/        design docs 00–12 (09 is sound, 10 the S11 world update, 11 the world-building rules,
             12 the art and animation rules)
devlog/      developer log per phase, audit reports, audit-ledger.json
public/      manifest, service worker (sw.js), app icons
scripts/     make-icons.mjs (app icons), audit-scope.mjs (what changed since the last audit),
             content-count.mjs (`npm run content:count`), region-new.mjs (`npm run region:new -- <id> "<Name>"`)
```

## Architecture notes

- **Tick loop.** `Game.tick()` advances the world every 0.6 s. Rendering runs every frame and
  interpolates between ticks. Gameplay rules belong in `src/game`, never in the renderer or UI.
- **Sound.** The simulation queues bounded, transient cues; `main.ts` drains them into the
  procedural Web Audio player, with bounded oscillator and filtered-noise voices. Audio preferences
  are stored separately under `hollowmere.audio`; music and ambience controls are reserved for later
  systems. Browser playback and mute are exercised; iPhone lifecycle still needs device testing.
- **Content is data.** Add items, NPCs, objects, quests, dialogue and recipes in `src/data`. Quests
  have stages; `setQuestStage` also pins newly started quests to the on-screen tracker.
  A stage can declare a task (`tasks`): *visit* places, *talk* to NPCs, or *bring* items (handed in
  with `g.handIn` from dialogue). The game ticks visits and talks off; the tracker, journal and map
  show progress.
  `tests/data.test.ts` checks that every id one file uses exists in another, so run the tests after
  adding content.
- **Quest trees.** `data/trees.ts` lists 14 trees of 8 tiers (tier 8 is Mastery) and 12 story
  chapters, each with `needs`. A tier's `quest` links it once built.
  - The quest's `difficulty` must match its tier's label (`LADDER`).
  - A tier quest's giver checks `canStartQuest` (`game/trees.ts`), which also needs the tier before.
  - Unbuilt tiers and chapters are shown in-game by number only: keep story names out of the UI.
  - `tests/trees.test.ts` proves the web has no cycles, every tier can be reached, and labels never
    drop.
  - The full stories are spoilers (`docs/lore/`). Don't repeat them in chat.
- **Quest hooks** (`QuestDef`, for quests that own objects and items; see `data/quests-town.ts`):
  - `onObject`, `onUseItem` (on an object, NPC or item) and `onItem` (an item's own bag action,
    `ItemDef.use`, such as *Hum*) are asked for every quest; return true when handled.
  - `onTick` runs each tick while the quest is in progress (the Lamp Roads fuse).
  - `npcs` are spawned and removed with the quest (`syncQuestWorld`, on entering a map and on
    every stage change). A quest NPC that dies is removed, not respawned.
  - `onArea` marks the world to match the quest (lit posts, a tied sheaf): swap an object with
    `o.def = OBJECTS[id]`. Never store those marks; work them out from stages and quest vars.
  - Events also cover `caught` (at a stall), `steal` (pickpocket) and `gather`.
  - New dialogue for an NPC that already talks goes in `dialogues-town.ts` (`extendDialogues`):
    a `start` that gets the base node, extra nodes, and options added to existing nodes.
  - A recipe with `quest` is known once that quest is done; one needing a non-tradeable tool
    (Hesper's mould) shows only while you have the tool.
  - Mossgrove's giving forage consumes one redberry on a successful herb harvest and yields two
    herbs; the hunter's pouch boosts Hunting XP while in the pack. The stone echo boosts positive
    spell damage by 15% rounded up within five tiles of the singing stone after its quest.
- **Attack types and weapon families** (docs/03 §1.2–1.3, `game/combat.ts`, `data/weapons.ts`).
  - **Our own arms and words.** Weapons are drawn from the British Isles' own arms (falchion, bill,
    threshing flail, quarterstaff, shepherd's sling, rowan rod; the longbow, warhammer and poleaxe
    later). Style names come from old English fencing terms. Never reuse another game's weapon
    lists or style names (Lunge, Slash, Pound, Chop, Block…); `combat-types.test.ts` checks.
  - Every hit has a type: point, edge or blunt (melee), ranged or magic. Defences per type are
    `Bonuses.defT`, added to `def`.
  - Armour gets its `defT` from what it's made of (`ARMOUR_PROFILES`, `data/items.ts`): plate is
    poor against blunt blows and magic, leather good against magic, robes good against melee. An
    item that lists its own `defT` keeps it.
  - A creature's `combat` has `type` (its hit), `weakness`, `resist` (a type or an element) and an
    examine `hint`. A weakness meets the lowest defence and hits about 25% harder; a resisted hit
    does half. Every creature that fights needs a type and a hint (tested).
  - A weapon's family is the kind in its icon (`bill:bronze`). `FAMILY_STYLES` names each melee
    family's three styles and their hits; `player.style` still holds accurate / aggressive /
    defensive (the skill trained). `g.hitType` is the hit dealt now; `FAMILY_NAMES` is what the
    Combat tab calls the family (the `wand` family is the rowan rod).
  - Quirks: flails ignore 25% of positive defence; bills reach two tiles in a straight line
    (`inAttackRange`) with both hands; quarterstaves take both hands and halve one melee hit in
    five against you; warhammers can stagger ordinary NPC movement and attacks for two ticks
    without bypassing boss wind-up rules. Slings fire `sling_stones` (blunt for weaknesses),
    bows and longbows fire arrows, and crossbows fire bolts and allow all shields. Longbows also
    support Straight Shot. Rods cast at speed 4 for 80% of the max hit. Spells carry an `element`.
  - A new weapon kind needs an icon (`icons.ts`) and an overlay (`weaponOverlay`, `sprites.ts`).
- **NPC combat and movement.** `combat.mode` selects melee, ranged or magic. Ranged and magic
  attacks check range and line of sight, then land as projectiles on the next tick. Map spawns may
  set a shared `packId` and a tile-bounded `wanderArea`; packs alert nearby allies when engaged.
- **Compendium.** The Commonplace Book is a top-level tab, separate from Quests, Trees and Lore.
  `player.bestiary` records met creatures, tried affinities, kills and observed drops. The catalogue
  uses a compact category selector; gear separates into melee, ranged and magic weapons or armour.
  Items appear in an icon grid, with discovered icons in colour and unknown items as silhouettes.
  Selecting a known item opens its detail page. Source notes, uses and worn equipment details are
  learned incrementally. Unique items declare a `uniqueSource` and are grouped by boss or encounter;
  drop counts come from `player.collectionLog`. These fields are optional and sanitized when
  loading older or imported saves.
  - **Codex grids (S15d).** `ui/panels/codex.ts` draws any codex from a `CodexSpec` (entries, facets,
    a detail page); `codexModel.ts` is the pure part (filter, sort, group, remembered state, tested in
    `tests/codex.test.ts`). Each entry declares a `region` (an area id from a manifest's `areas`,
    `data/codex.ts`) and its facets; a data test fails if a combat creature lacks one. The choices
    and the open entry live on the UI (`codexStates`, `codexOpen`; the filters start folded), never in the DOM, and
    `renderPanel` keeps the scroll position while the page is the same, so a refresh in a fight
    changes nothing. A codex page is one area at a time: the Region chooser starts on "Here" (the
    area the player stands in, `areaAt` from the manifests' `areas` `maps` and `rects`), with
    every other area and "Everywhere" (which groups by area under headings). The Bestiary, Items and Bosses are on it (S15d, S15e), and so are the Lore and Trees views of the
    Quests tab (S15f; `codexQuests.ts`: a lore set is an entry filed under `LoreSet.region` and `theme`;
    trees are a `regionless` codex filtered by skill, each page the tier list). Items are filed under `ItemDef.region`, else the area of the creature that drops
    them (`itemArea`), else the mainland hub's area; facets are category, tier (from the highest skill
    level worn) and skill. The Bosses tab (once "Uniques") shows each boss with its uniques and drop
    counts; `BossDef.kind` is mini, main, dungeon or raid; uniques of a planned later boss are listed in
    `PLANNED_SOURCES`, and quest uniques use `uniqueSource: 'Quests'` (an entry appears with the first).
- **Slaying contracts.** The board in the Gilded Goose (after *What Grisk Ate*) gives a contract
  (`player.slayTask`, saved); `slayKill` counts kills on it; `readBoard` pays out.
- **Lore journal and XP lamps.** `g.addLore(id)` adds a `data/lore.ts` piece (saved as
  `player.lore`). A letter or note a quest refers to is also an item with `lore` (*Read* opens it),
  handed over by the giver and given again if lost. Items with `lamp` are rubbed from the bag; the player picks a skill.
- **Game → UI queues.** The game appends messages (`messageSeq` counts them) and XP drops
  (`xpDrops`); the UI drains `xpDrops` as it shows them. The simulation never reads the wall clock.
- **HTML safety.** Chat lines, menus and panels are built with `innerHTML`. Anything the player
  typed, a URL carried, or a save file contained must go through `escapeHtml` (`ui/dom.ts`) first.
  Save loading also cleans the player name (`cleanName`) and clamps numbers.
- **Save.** JSON in `localStorage` under `hollowmere.save.<slot>`. Read and write it only through
  `game/save.ts` (`writeSave`, `readSaveSlot`, `loadFromStorage`, `isSaveData`). When a field is added, make it
  optional in the save type and give older saves a sensible default on load (see `trackedQuests`).
  - The opening menu offers three slots; the original single save remains in slot 1 (storage slot 0).
    Starting or importing into an occupied or damaged slot requires confirmation. Inaccessible
    storage and damaged saves are not treated as empty. A save is applied before an imported slot
    is written; a failed load or write leaves the existing data alone.
  - Nothing in the menu ticks or saves the player's game. Its rotating backdrop uses a separate,
    unsaved game instance and the normal renderer. Once selected, all automatic and manual saves,
    exports and imports use that slot; Settings returns to the menu only after saving successfully.
  - The menu and in-game settings share the joystick preference. The displayed version comes from
    `package.json`. Developer URL parameters bypass the menu for screenshots and testing.
  - The service worker registers at the menu, caches the built HTML's script, stylesheet and app
    icons at install, and loads navigation from the network with an offline cache fallback.
  UI preferences use their own keys (`hollowmere.joystick`, `hollowmere.bankview`,
  `hollowmere.tracker.folded`, `hollowmere.quests.hidedone`, `hollowmere.quests.view`,
  `hollowmere.book.view`, `hollowmere.book.category`).
- **Windows packaging.** `npm run desktop:build` builds the web app and packages it in Electron
  with an x64, per-user NSIS installer in `release/`. `desktop/main.cjs` opens the local build in a
  sandboxed, context-isolated window with Node integration disabled and blocks external navigation
  and new windows. Electron keeps its profile and localStorage under `%APPDATA%\Hollowmere`;
  browser and desktop saves are separate and transferable by export/import. The installer leaves
  application data on uninstall. The playtest installer is unsigned and has not been tested on a
  clean Windows machine.
- **Maps.** Every map is listed in `data/maps/index.ts` (`MAP_BUILDERS`) and is built on first visit.
  - Saltmarrow keeps its original routes and quest locations, with worn settlement ground, coastal
    relief, habitat plants and ambient critters using the same systems as the mainland.
  - `Game` keeps one `Area` per visited map (world, NPCs, ground items). Only the current map ticks.
    The others catch up from their tick timestamps on return.
  - `MapSpawn.packId` and `wanderArea` bound creature groups and movement; `bossRooms` provides
    rectangles for one-time, setup-based warnings before a boss.
  - Ways between maps are `MapLink`s: `object` links (a trapdoor or ladder you use) or `step` links
    (a tile you walk onto).
  - `startTravel` moves the player on the next tick so the UI can fade (`travel` and `mapSeq`).
    `enterMap` moves at once.
  - The save stores `map`. The player respawns on `respawnMap`: `homeMap` until they first walk
    into a map's `homeArea` (Brindlewick), which sets the flag `home_<mapId>`.
  - The ferry is dialogue, not a link: Old Tamsin's options call `startTravel` (`sail` in
    `dialogues.ts`, with `FERRY_LANDING` and `FERRY_FARE`).
  - **Post-horses:** `data/stables.ts` names the built inn stables; their dialogue records visits
    in the existing saved player flags. `game/post.ts` checks discovery, fare, combat and the
    courier parcel before paying and using `startTravel`. Gullwind, Brindlewick and Copperhill are
    connected with fares based on estimated road distances.
  - Quest markers name their map (`markers[stage].map`, Saltmarrow when left out); a marker shows
    only on its own map. `g.questMarkers()` gives them: tracked quests only, plus a quieter badge
    (world map and minimap) where a quest you could start now begins. A stage with several parts lists
    one marker each, with `done(g)` to hide a part once it's finished. On the round minimap, a tracked
    objective past the edge sits on the rim with a gold pointer toward it (nearest wins on overlap).
  - Maps with `fog` (the mainland) fog the world map where the player hasn't been
    (`player.explored`, 8-tile cells, saved as hex) until `flags.charted_<map>` is set.
  - **Mainland layout** (`data/maps/layout.ts`, 344 × 240). Each part is written in its own coordinates:
    - Gullwind and the River Road country: `port(x, y)`, built in `m.shifted(0, TOWN_OY, …)`.
    - Brindlewick: `town(x, y)`, built in `m.shifted(EAST_OX, TOWN_OY, …)`.
    - The land beyond the gates: the old 288-wide coordinates, in `m.shifted(EAST_OX, 0, …)`.
    - Saves carry `layout` (now 3); older ones are moved on load (`moveMainland`, one step per
      layout). Bump `MAINLAND_LAYOUT` and add a step if anything moves again.
  - **Biomes** take the British Isles as the base theme. Other parts of the world inspire the
    further regions (docs/10 §1a).
  - Roads and streams beyond the towns are `m.curve` splines (`bridge: true` bridges water).
    Scenery there comes from noise (`decorate` in `mainland.ts`): groves by region, with a free
    tile kept around every blocking object and every NPC spawn.
  - **Plants by habitat** (docs/10 §3). `decorate` sorts each tile into one habitat: shore (by salt
    water, found with `waterBodies`), bank, wood edge, wayside or meadow.
    - `PLANTS` holds each habitat's small plants, with weights; `FLORA.plants` holds each region's
      density for each habitat.
    - Small plants are walkable patches drawn centred (`flat` + `centre`). They grow in drifts,
      one kind per patch (`drift`).
    - A patch keeps a tile from everything else, and the small scatter keeps clear of patches
      (`PLANT_PATCHES`).
    - Lilies grow on still water.
    - There are no wild foxgloves: a quest hides one among its herbs.
  - **Elevation.** `m.heights` (`MapData.heights`, one float per tile, set by `shapeLand`) only
    shades the ground: `hillShade` in `tiles.ts` lights slopes from the north-west. Keep cliff steps
    out of it (a step in the smooth field shades as streaks); cliffs are the blocking tile `c`, laid
    with `cliffLine` and drawn as rock faces by `drawCliff`.
  - **Walls, fences and hedgerows look hand-built:**
    - Lay them with `m.boundary(kind, corners)`: straight runs between corners, with a slight waver
      (`smooth: true` for one that follows a road's curve).
    - `m.fence(…, kind)` makes an enclosure that is a little off square, with a kink on a longer
      side.
    - No perfect rectangles or circles.
    - The tiles they cross block (`w` stone, `x` fence, `h` hedge), kept 4-connected.
    - Roads crossing them are left open and returned, so the caller can add gateways or gates.
    - The ground painter draws them along the curve from `MapData.boundaries` (`drawBoundaries`).
      Never draw them per tile.
  - **Town life.**
    - `m.wearArea` marks lived-on ground (`MapData.wear`). The painter turns it into trodden
      grass, bare earth, mud and road puddles, and every road gets cart ruts.
    - `m.prop` dresses streets, keeping props off roads, doorsteps and NPC spawns (litter and
      straw may lie on roads).
    - `m.spawnNear` puts animals on a free tile.
    - Dogs, cats and horses are creature NPCs with short lines, never combat.
    - Props go in purposeful groups (a cart with its load, hives in a bee garden), never scattered.
      Things that stand together are one image, never single pieces on neighbouring tiles:
      - group sprites: `barrels`, `crates`, `goods`
      - wild scatter: `gatherClutter` makes clumps (`clump_gpm`) and boulders with a foot
        (`boulder+gp`)
      - long furniture: any `*_long` id (`table_long`, `bench_long`, `town_bench_long`, `hitching_rail_long`, `cart_goods_long`, `cart_hay_long`, `pew_long`) via `m.obj`: the piece plus a `_part` to its right, which must be free (`ObjectDef.wide`; `m.prop` finds two free tiles); tests check every map
      `tests/maps.test.ts` checks every map.
    - Ground effects use fixed palette tones, 2 × 2 clumps and one-pixel rims, never soft blends,
      so they match the grass.
  - **Brindlewick's wall** (`townWall`) has `gate_pier`s and a `watchman` at each gateway. The
    remaining eastern and southern hedgerows bar the unbuilt regions. Mossgrove and Copperhill are
    open; a guarded barrier separates the road to the unbuilt Fenwick region.
  - **Mossgrove** is built by `buildMossgrove` in the old mainland coordinate frame. Creature
    groups have bounded wander areas; the warren and hollow entrances are explicitly sealed until
    their dungeon sessions. The camp sawyer's dialogue calls `Game.sawPlank`: one log and five
    coins make a plank, whose freed inventory slot allows a full-bag transaction. A hammer makes
    the plank into a wooden shield. Willow logs make arrow shafts; spider silk makes thread.
  - **Old Quarry Depths** (S15g): cracked-floor objects in the galleries link down to the depths, where a
    rope ladder climbs back. Knocking out all three `timber_prop`s runs `collapseQuarry` (`systems/objects.ts`):
    the `rubble_wall` tiles become `rubble_clear` and the flag `quarry_collapsed` keeps it so (re-applied by
    `enterMap`). Cobalt rock (Mining 40) is in the west run, deep gem veins (Mining 60) and the sealed
    `deepforge_gate` are behind the rubble. Foreman Brask is Phase 2, so there is no boss.
  - **The Company Way** (S15h, `quests-copperhill.ts`, `dialogues-copperhill.ts`): read the clan stone in the
    depths' west run, then tell Foreman Duggan (Company: flags `company_discount` = 15% off at Hobb's via
    `shopMult`, and `warrens_open` for S16) or Granna (Burrowen: flag `kobold_trade` brings the quest NPC Snik
    and his shop to the quarry mouth). Quest var `side` is 1 or 2. Standing (`Player.standing`, −1000..1000,
    saved) is set but has no screen yet. `systems/delving.ts` also holds the **ore box**: with one in the pack,
    mined ore goes into `Player.oreBox` (28 of each kind) and the item's Empty action tips it into the pack.
  - **The Goblin Warren** (S16a, `map/warren.ts`, `systems/warren.ts`): entered from the Mossgrove cave mouth. Alarm gongs ring when a
    goblin fighting you is within 6 tiles and call goblins within 14 (war-band `chaseRange` is 14); `Muffle` stops one. Skarg's
    hall holds Skarg (S16b: the horn calls two archers to the far side, `summon.from: 'edge'`).
  - **Warchief's Toll** (S16c, side quest, `quests-warren.ts`, `dialogues-warren.ts`): Cord → 5 goblins → Nikk at the cave mouth →
    beat Skarg, take his war-horn (re-given if lost) → give it to Cord (Skarg's Cleaver, militia standing) or Nikk (Nikk's Shiv, flag
    `warren_trade`, the `warren_trade` shop buying bones at 3×, Warren standing). Nikk is a quest NPC while the quest runs, then his post.
  - **The Old Forms / The Hill Fort** (S16d, Glass War Schools T2 and T3, `quests-glasswar.ts`, `dialogues-glasswar.ts`, Cord): the Old Forms
    teaches the **Downright Blow**, the first weapon art (`Player.special`, regen 0.2 a tick, cost 50, `Game.toggleSpecial`, shown in the
    combat-style panel). The Hill Fort is `map/hillfort.ts` (map `hill_fort`) with the defences in `systems/fort.ts`: winch (Strength 25)
    raises the portcullis and calls the garrison, the sluice swaps `ditch_dry` for `ditch_water`, the ballista (`WorldObject.charges`,
    six bolts) shoots through the bars. Flags `fort_gate_up`, `fort_flooded`, `fort_banner` are re-applied in `enterMap`.
  - **Gnarlroot Hollow, Shard I and chapter 5** (S17): map `hollow` (`map/hollow.ts`), entered from the Mossgrove mouth, whose roots
    are cut (axe; flag `hollow_open`, `systems/hollow.ts`, re-applied in `enterMap`) once *Thornheart* (`quests-gnarlroot.ts`, Granna) is begun.
    A root tangle (a Woodcutting resource that grows back) shuts the first passage. **Old Gnarl** (`bosses/bosses-gnarlroot.ts`) adds two
    boss features: `BossAttack.shape: 'roots'` (`count` tiles scattered within 3 of you, always your own; impact `roots`) and
    `BossDef.regrow` (heals per living add of a kind: his saplings; a tinderbox burns one, `NpcDef.combat.flammable`, `inventory.ts`). Art in
    `render/gnarl.ts`. **Paths and Shards**: `data/shards.ts` (Path ids, `SHARDS`, `FAMILIES`, `shardPassive`, `affinity`) and
    `systems/shards.ts`. `Player.paths` (shard number → Path) and `shardMisses` are saved (optional). The Path chosen at Shard I (Granna's
    dialogue after the kill, `choosePath`) gives a passive (Draw +3% damage −2% max HP, Seal +2 Defence levels, Mend +5% food) and decides
    the variant of every family in a drop table (`rollDrops` resolves `gnarlwood_bow` etc. to Rotwood, Ironbark or Greenheart; nothing
    before a Path is chosen). `NpcDef.shard` makes a kill roll a Thornheart piece (`shardSetDrop`: 1/64 from the pieces you lack, certain
    after 160 misses, never the story kill). Items in `regions/mainland/items/items-gnarlroot.ts` (Rootwoven tier, the Thornheart set ×3
    Paths, the bows) use `equip.poison`, `selfDrain`, `healOnHit` and `foodBoost`. The Skills tab shows Affinity once a Shard is dealt with.
    *The Sleeping Grove* (Bough & Bow T3, Merrit): spare the Hollin oaks (flag `hollin_deadfall`, deadfall gathered by hand, Hollin
    standing) or fell them (coin, standing lost).
  - **Tap Twice** (S15j, main chapter 4, `quests-copperhill.ts`; `CHAPTERS[3].quest`): Granna sends you to the
    Deepforge gate (Listen, then Tap twice), then the Company survey post beyond the rubble (lore piece
    `charter_1`), then back to Granna. It needs chapter 3 and The Deep T2 and works on either Company Way branch.
  - **Hammer Time** (S15i, side quest, `quests-smithing.ts`): Hobb wants 5 bronze daggers. Once done,
    `Game.canChooseAmount` is true and picking a recipe at an anvil asks Make 1 / 5 / 10 / all
    (`hud.ts` `askAmount`); `startMake(id, obj, amount)` stores `activity.left`. Other stations still make until
    the materials run out.
  - **Copperhill** is built by `buildCopperhill` in that same frame. Its surface mine supplies
    iron, coal, silver, clay and gems; its quarry mouth opens into Old Quarry Depths (`map/quarry.ts`: the galleries `quarry` and the depths
    `quarry_depths`, below). Iron smelting
    can fail below Smithing 30; the miner's hand-lamp boosts Mining XP while carried. A mainland
    save on a new blocking object, wall or hedge is moved to nearby walkable ground. The ore shop
    uses its own ore landmark; the inn and working mine have people and grouped work props.
  - Scenery sprites have variants: `sceneryAt(id, x, y)` (`sprites.ts`) picks one per tile.
  - Buildings take a `kind` (cottage, chapel, bank, inn, shop, guard, tower) and a shop `sign`;
    `buildings.ts` gives each kind its own walls, windows, roof and details.
  - Landmarks for shops use the kind of trade (`arms`, `fishmonger`, `gems`, `bakery`, …) with a
    gold ring, and the label says what the shop buys, so players can find the right merchant.
  - Interiors are furnished for their use (back bar, pews, candles, fireplace, shelves, racks), and
    inns and the chapel have people in them (`patron*`, `worshipper*`; `face` sets which way they look).
- **Critters and town life** (docs/10 §4).
  - **Critters** (`data/critters.ts`) are small animals by habitat, placed by `placeCritters`
    (`mainland.ts`) or `m.critter`.
    - They are not NPCs: no combat, never saved, and they never block the way.
    - `tickCritters` (`game/critters.ts`) ticks at most 40, within 22 tiles of the player, with
      `Game.ambientRng`. Keep the game's own `rng` out of anything ambient.
    - Their examine line is in the long-press menu, so a tap still walks.
  - **Routines.** `m.walker(npc, stops)` gives an NPC a routine: stops with waits and a load to
    carry (`crate`, `sack`). `followRoute` (`game.ts`) walks it.
    - Keep quest and shop NPCs on plain spawns.
    - `tests/townlife.test.ts` checks every leg can be walked.
  - **Chatter.** `CHATTER` (`data/npcs.ts`) gives NPCs lines said in a bubble now and then, one at
    a time, near the player.
  - **Moving scenery.** `ANIMATED` (`sprites.ts`) covers the windmill and washing. `DRIFTERS`
    (`renderer.ts`) drop petals and leaves. Fish jumps are drawn by the renderer only.
- **The minimap is a clean chart** (`minimapChart`, `renderer.ts`): flat tile colours, tree dots
  and crisp building shapes, with no small scenery. The world map keeps the painted image.
- **NPC outfits.** `Look.outfit` adds an apron, robe, vest, stole, belt, collar and hat. They are
  drawn on the map sprite and in the portrait, and hidden under armour. Townsfolk are dressed for
  their work in one table, `DRESS` in `data/npcs.ts`.
- **Bosses.** An NPC with `boss` (`data/npcs.ts`) runs `bossTick` in `game.ts`.
  - Specials are telegraphed: `cast.tiles` are marked for `windup` ticks, then struck for a share of
    max HP.
    - The player moves before the boss acts, so the strike tests where they stand after moving
      that tick. A step off on the landing tick dodges (tick dodging).
    - The fill completes a tick early, so the last tick shows as the "now" window.
    - In boss fights, the true tile and the next tile (`Game.nextTile`) are marked
      (`drawTrueTiles`). `interrupt` wind-ups are cancelled (and the boss stunned) by any damaging hit
    (`hitBoss`, called from melee and from landed projectiles).
  - Phases start at an HP share, with a line (`say`, drawn as a bubble) and adds (`summoned`, never
    respawn). Losing the target resets the fight (`resetBoss`).
  - **Boss sprites are big and detailed:** at least two tiles wide (`CREATURE_SIZE`; Grisk is
    36 × 36, standing upright on his hind legs; `CREATURE_TOP` is the empty rows above his crown), with costume, props and a face that reads
    at a glance. The health bar, cues and speech bubble rise with the sprite (`headroom` in
    `renderer.ts`).
  - **Attacks are animated** (docs/12 §1.3). `BossAttack.anim` names the wind-up pose, the
    strike pose and the impact (`quake` or `chomp`). `bossTick` records `struck` and `calledAt`;
    `bossPose` picks the pose, and `drawImpact` / `quake` draw the landing.
  - Every boss must pass the fight simulator (`game/bossSim.ts`, `tests/boss.test.ts`): a skilled
    bot in the tier below its drops wins ≥ 95% of seeded runs; a careless bot loses most.
    Loadouts name the weapon and can name a `style`, so the type of hit is part of the setup.
  - `BossDef.type` and `secondaryType` classify the challenge. `setup.levels` and `setup.foodHeals`
    are tested recommendations; the latter is total carried healing. `Game.examineNpc` gives the
    type and setup, and entering a declared `bossRoom` warns once when stats or food are well below it.
- **Home teleport.** *Lantern's Return* (Magic tab, `g.homeTeleport`) goes to `respawnMap`'s
  respawn point. `player.homeTpAt` (saved) holds the 20-minute cooldown.
- **Gathering methods.** An object's `resource` is its first action. Extra actions with their own
  yields go in `methods` (a fishing spot you can Net or Bait). A `bait` item is used up per catch.
- **Specialist shops** buy bank categories and/or item trades (`trade` on items: fish, craft, metal, bakery, …).
  A shop with `buys: []` (the tavern) has no Sell tab.
- **Bank bundles.** Each item that doesn't stack, can be sold and isn't a letter has a bundle twin,
  `bundle:<id>` (`bundleId`, registered with `bundleOf` in `data/items.ts`).
  - It's a separate id, so nothing that counts the real item counts a bundle.
  - It stacks, sells as the item into the same shop stock, and is untied when deposited.
  - It has no food, gear or use. Its icon is `bundle:<icon>`.
  - The bank's *Bundle* switch (`hollowmere.bank.bundle`) sends `withdraw(i, qty, true)`.
- **Cooking.** With several kinds of raw food, *Cook* on a range sets `choice.cook` (the UI asks).
  `g.cook(range, raw)` cooks one kind and sets `lastCook`, which the next *Cook* reuses. The range's
  long-press menu sends the option `Cook:<raw>`.
- **Market stalls** are objects with `stall` (shop, Thieving level, XP, loot): *Steal-from* or
  *Trade*. Getting caught bans that shop for `STALL_BAN_TICKS` (`stallBans`, not saved).
- **Ground rendering.** `render/ground.ts` paints the ground in 32 × 32-tile chunks as they're needed.
  - Chunks in view are painted at once (on arrival, while the screen is faded). Chunks within 12 tiles
    of the view (20 ahead in the direction of travel), are painted in
    the background: `paintGroundChunk` (`tiles.ts`) is a generator, and each frame spends about 3 ms
    on it, three times that while a chunk near the view is missing.
  - Chunks are kept in an LRU cache capped at 40 MB, but chunks near the view are never dropped.
  - The world map draws the minimap's flat chart (`minimapChart`) and the outlined buildings
    (`drawChartBuildings`), not the painted ground, so no map image is kept. It zooms (buttons,
    pinch, wheel) and pans by dragging.
  - Zoomed in, any point of the world map can be dragged to the middle of the screen.
  - A chunk's terrain field reaches 3 tiles past its edges, so chunks match a whole-map paint exactly
    (`tests/ground.test.ts`). Keep every ground effect a function of world pixel coordinates, and
    keep any distance or neighbour lookup within that margin.
  - Loops in the painter must `yield` once per band of rows, outside any `continue`.
- **Joystick** (`ui/controls.ts`; a redesign is planned). The stick reads from where the thumb landed, and that origin
  is dragged along past the rim. A direction pressed and let go between ticks still takes one
  step (`player.tapDir`). Losing the pointer capture (the stick hides in dialogue) lets go.
- **Skill guides are one list** (`game/guide.ts`, `guideEntries`).
  - The hand-written unlocks (`data/unlocks.ts`) carry details worked out from the data, written
    under them:
    - recipes: ingredients, tools, workstation and the quest that opens them
    - cooking
    - gathering spots and their tools
    - Agility shortcuts and things to steal
  - A data row joins the unlock at its level that names it. A row no unlock names gets its own
    line, so new content shows up by itself.
  - Keep unlock levels true to the data.
  - A recipe behind an unfinished quest hides its ingredients (they can be the puzzle).
  - Objects with `secret` (Wynne's herb patches) stay out.
  - The bag's long-press menu shows "Used in" from the same data.
  - Give a new workstation's opening quest in `STATION`.
- **Panels stay lean.** Tab panels show controls, icons and numbers, not explanations. Hints go in
  `title` tooltips.
- **Equipment.** `equip.twoHanded` items (bows) cannot be worn with a shield. `equip()` swaps the
  clashing item into the bag, or refuses if the bag is full.

## Art pipeline (`src/render/px.ts`)

- `new Px(w, h, k)` is a canvas with a logical size of w×h and a resolution factor `k`.
  - Icons, characters and everything in `sprites.ts` and `creatures.ts` use **k = 2**.
  - Tiles and buildings use k = 1.
- **Size helpers.** Use `lw(img)` / `lh(img)` (logical size) when placing images. Never use
  `img.width`, which is the physical size.
- **Drawing calls.**
  - `rect`, `set` and `grid` paint whole logical pixels.
  - `ellipse`, `tri` and `line` sample every fine pixel. `dot` paints one fine pixel.
- **Finishing.** `light(rim, shadow)` adds a rim light and lower-right shading.
  `softOutline(strength)` adds the warm outline.
- **Colours.** Use hex colours only. `mix`, `shade` and `mirror` work on them.
- **Animals are chibi like the people:** a big head, a round body and short stubby legs.
  - Side on, a standing four-legged animal shows two legs: the near front and back legs hide the
    far ones.
  - Walking, the far pair steps out behind them, a shade darker.
  - Use `legs4` and `eye` (`creatures.ts`), and check new creatures with `?sprites=creatures`.
- **No `light()` on map-size character sprites.** It brightens bare skin into a stripe. Portraits and
  icons can use it.
- **Weapon and shield overlays.** These are drawn in `renderer.ts` with per-facing offsets and
  front/behind ordering.
  - Facing right: the sword is in front and the shield is behind.
  - Facing left: the shield is in front and the sword is behind.

## UI conventions

- **Storybook look.** Every surface shares one style:
  - grainy paper (`var(--grain)`) in a carved wood frame (`--frame`), with a dashed seam just inside
    (the `.box` outline)
  - cream buttons with a wooden lip, sage when on
  - sunken pockets for slots, lighter cards (`.jsec`, `.qcard`) laid on the page
  - serif titles (`--title-font`): panel heads, journal titles, the speaker's ribbon, section headings,
    the map title
  - body text in `--body-font`
  - New UI reuses these, not new colours or flat boxes.

- **Panels.** Every tab panel starts with `panelHead(root, title, icon, meta)`. Inside, group content
  in `.jsec` sections.
  - Buttons: `.pills` / `.pills.c3` for groups, `button.toggle` for on/off options, `button.danger`
    for destructive actions.
  - Every tab panel has one size (`--panel-w` × `--panel-h`), so switching tabs never resizes it.
    Fit content to that size; don't add per-tab widths.
  - That size is worked out from `--slot`, so the bag (4 × 7) fills the panel exactly. `--slot` is as
    big as the room under the minimap allows, and phones size it to the full-height panel. If the
    frame, padding or header height changes, change the sums beside `--panel-w` / `--panel-h` too.
  - The gear grid is 4 × 3 like the bag. The skill grid stretches to the panel's height.
- **Focus highlight.** The renderer outlines whatever the player is busy with (`focusTarget`):
  gold for objects, NPCs and items, red for the creature being fought.
- **Phone layout.** Phone styles live in the `@media` block of `style.css`. The right side holds the
  tab column and the panel (`--right`).
  - Respect the safe areas (`--safe-l`, `--safe-t`, …).
  - Check that nothing overlaps the minimap, orbs, chat or joystick.
- **iOS Safari.** Text auto-resizing is turned off on purpose, because it caused the dialogue font
  to jump. Keep it off.

## Testing and debugging

**Developer console.**
- Open it with `` ` `` or from Settings.
- Commands: `help`, `tele x y`, `give id [n]`, `setlvl skill n`, `xp skill n`, `heal`, `spawn id`,
  `talk npc`, `bank`, `shop id`, `goto map [x y]`, `wear id`, `face dir`, `use`, `walk x y`, `act x y`, `pos`, `items`, `quest`,
  `flag name [0|1]`, `lore id|all`, `meet id|all` (fill the Bestiary), `boss slam|gnash [last]|land <attack>|call|say|daze [hp%]` (put the nearest boss mid-fight, or show an attack landing, for screenshots).

**URL parameters** (combine freely):

| Param | Effect |
|---|---|
| `?codex=bestiary[/id]` | Open a Compendium codex (and one entry) |
| `?cmd=a;b;c` | Run console commands at startup, e.g. `?cmd=tele 31 22;xp woodcutting 40` |
| `?touch=1` / `0` | Force the joystick on or off |
| `?tab=` | Open a panel tab |
| `?journal=<questId>` | Open a quest journal (`tree:<treeId>`, `tree:story` or `lore:<setId>` for a tree, the story or a lore set) |
| `?qview=` | Quests tab view: `list`, `trees`, `lore` or `book` |
| `?lamp=1` | Open the skill picker of the first XP lamp in the bag |
| `?guide=<skill>` | Open a skill guide |
| `?map=1` | Open the full-screen map (`&mapzoom=1` shows all of it) |
| `?zoom=n` | Set the camera zoom |
| `?bankfill=1` | Fill the bank with test items |
| `?inspect=<itemId>` | Open the long-press menu (with the gear comparison) of that item in the bag |
| `?sprites=1` | Show the player's walk frames (rows down/up/left/right, columns frame 0–2) |
| `?sprites=creatures` | Show every creature standing and stepping, beside the player for scale (`&kinds=dog,horse` picks some; `&kinds=rat_king&poses=raise,slam` shows a boss's poses) |
| `?bench=1` | Run the ground benchmark at startup and print frame times, stalls and image memory in chat (use with `?cmd=goto testfield`) |

**Screenshots.**
- Build first, then run `npx vite preview --port 4173 --strictPort` in the background.
- Capture with headless Edge:
  `msedge --headless=new --disable-gpu --hide-scrollbars --window-size=844,390 --force-device-scale-factor=2 --virtual-time-budget=3000 --screenshot=<file> "<url>"`
- 844×390 is the phone landscape size. Use 1280×720 for desktop.
- **Limit: headless Edge runs only a few ticks** in its virtual-time budget. Walkers and critters
  may have moved a little, but don't count on walking. Use `act`, `xp`, `face`, `wear` or
  `?sprites=1` to set up the state you want to see.
- Stop the preview server when you're done.

