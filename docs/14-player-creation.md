# Player creation · Product vision and roadmap

**Status: planned, not implemented.** Player creation is an overarching direction for Hollowmere,
not a requirement to use AI or an excuse to stop building the original game. The core game remains
offline and playable without accounts, network access, mods or AI. This plan records the
2026-12-16 player feedback and guides later architecture work; it does not claim that a mod
loader, creator or AI integration already exists.

## 1. The promise

Players can eventually make their own version of Hollowmere without needing to program. They can
write packages manually, use accessible in-game tools or ask an optional AI assistant to propose
them. **AI proposes content; Hollowmere validates it and decides how it behaves.** The same
package must work without the AI after it has been created and installed.

Separate three layers:

1. **Protected canonical foundation:** original terrain and map geometry, simulation and
   fundamental combat rules, saves, core progression and the original quests and characters.
   The installed original remains unchanged and is always available as an unmodified game.
2. **Bounded overrides:** a player may change allowed fields of existing content in their own
   modified game, such as enemy statistics and supported attacks/phases, gear, loot, resources,
   dialogue, quest requirements/rewards, spawns, prices and shops. The original definitions are
   retained; overrides do not rewrite them.
3. **Additions:** supported items and equipment, recipes, plants, creatures, NPCs, dialogue,
   quests and storylines, merchants, spawns, buildings, interiors, locations and dungeons.
   New actions and behaviours are assembled from supported engine capabilities, not executable
   scripts. Skill activities must use supported skill types; a new skill engine is not implied.

The intent is broad creative freedom within validated bounds, not arbitrary source-code editing,
new engine rules, unrestricted terrain replacement or guaranteed support for every idea on day one.

## 2. World and creative tools

- Keep the base map and terrain geometry intact. Offer validated **map attachments** at approved
  connections, separate **interior/dungeon maps**, and **environmental additions** in approved
  areas. Do not let a generator insert arbitrary blockers or rewrite canonical tiles.
- Validate connection targets, occupancy, reachability, quest-critical routes, exits and spawn
  areas against the composed world before installation; reject or explain an invalid proposal.
  Preserve old coordinates, travel links and saved positions. Plan extension areas during future
  world-building rather than reserving terrain by silently changing existing maps.
- Envision focused modes for balance, creatures, equipment, world building, quests, ecosystems
  and complete expansions. Each proposes a reviewable package; players preview the changes,
  validation results, conflicts and resource impact before explicitly applying it.
- Art currently comes from the game's procedural generators, with only app icons as image assets.
  First expose supported, bounded generator choices. Any future imported artwork needs its own
  format, licensing, safety, performance and platform decision; it is not approved by this plan.

## 3. Package and safety contract

- Packages need a versioned manifest, stable namespace, engine compatibility and dependency
  declarations, plus declarative, typed content. Namespaced IDs prevent collisions; migration
  must preserve existing unqualified core IDs and old saves. Exact schema and file format are
  future design work, not the illustrative format in the feedback.
- Validate schema, references, numeric limits, dependencies, cycles, permitted actions and
  resource budgets before activation. Reject unknown capabilities and malformed packages with
  actionable errors. No arbitrary JavaScript, native plugins, shell commands or unrestricted
  filesystem/network access. AI-generated content is treated exactly like any untrusted package.
- Detect conflicting overrides; show the player the contenders and require an explicit choice,
  or merge only changes with well-defined compatible semantics. Never silently pick a winner.
  Limit counts, spawns, simulation work and render/memory cost on each supported platform.
- Keep original and modified saves distinguishable, recording the enabled package identities,
  versions and choices. Missing or incompatible packages must never silently erase inventory,
  quests or world state: protect the original save, explain the problem and support recovery or
  a non-destructive safe mode. Define migration, rollback, backups and uninstall behaviour before
  allowing package updates. Test round trips with removed and restored packages.
- Packages should eventually be exportable, importable and shareable. Community distribution and
  possible Steam Workshop support are later integration decisions, not a current promise.
- AI is optional and provider-independent. Local and remote options, device limits, cost,
  licensing and availability remain to be decided. Never send a player's saves, prompts or other
  data to a service without explaining what leaves the device and obtaining explicit consent.
  Offline gameplay and manual package use must not depend on AI availability.

## 4. Where the current code stands

- Items, NPCs, objects, recipes and shops have typed definitions in `src/data`, but their registries
  are static TypeScript objects, not a loadable package system. IDs are currently unqualified and
  referenced throughout the simulation and data integrity tests.
- Quests and dialogues combine declarative fields with trusted TypeScript functions and hooks
  (`src/data/quests*.ts`, `src/data/dialogues*.ts`, `src/game/dialogue.ts`). A safe creator needs
  a restricted condition/action vocabulary and migration of supported cases; package data cannot
  run those functions.
- `MapBuilder` and `MAP_BUILDERS` construct canonical maps in code. Attachments need explicit
  connection/placement contracts and validation on the composed map, not source edits.
- `game/save.ts` currently filters unknown item and other IDs on load. This is appropriate to the
  present core-only game but **does not preserve missing mod content**. A mod-aware save and
  recovery design must precede any feature that can put mod content into a save.
- Rendering uses code-generated sprites, tiles and icons with fixed supported kinds. Critters and
  routines already have bounded behaviours, while gameplay stays in `src/game`; extension
  definitions must respect those boundaries and ambient RNG separation.

## 5. Staged implementation and proof

After the Windows playtest build and first-time playtest, schedule a technical specification
against the then-current code before major content expansion. It must resolve schema/versioning,
save recovery, map attachment contracts, validation budgets and platform constraints. Then
deliver small playable increments, with tests and migration plans:

1. **Registry foundation:** introduce stable core identifiers and lookups without changing
   existing gameplay or saves; prove old IDs and cross-references round-trip.
2. **Package ingestion:** manifests, dependencies, validation and explicit conflict handling;
   import/export without executing package code.
3. **One bounded override:** change one existing boss's supported statistics and attacks in a
   modified save, leaving the canonical game and an unmodified save unchanged.
4. **Safe save lifecycle:** implement and test package references, missing-content recovery,
   updates, backups and rollback before introducing persistent modded content.
5. **Additive vertical slice:** a plant, creature, item, NPC and a quest using supported actions;
   check references, gameplay, art, limits and a save/load cycle.
6. **World extensions:** approved attachment points, interiors and environmental placements;
   prove routes, exits, original geometry and existing saves remain safe.
7. **Creator and optional AI:** review, preview and apply validated packages with a manual path
   first; add provider-independent AI assistance only with explicit privacy and cost decisions.
8. **Sharing ecosystem:** package distribution, compatibility and update experience, and only
   then evaluate a community platform integration.

Each milestone must preserve browser, Windows, iPhone and Android play or explicitly explain any
platform-specific creation limit. Independently validate the unmodified experience throughout.
