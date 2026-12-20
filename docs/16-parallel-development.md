# Parallel development: the agent team (planned 2026-12-18)

The game is going to 18 big regions ([00 §6](00-overview.md#6-content-targets-full-game)). One
session building everything in turn is too slow, so the work is split between **specialist agents
that run at the same time** and are put together by an integrator. The aim: when you say *"build
the next region"*, every agent knows its part, works in its own folder, and the pieces merge with
no collisions. Pairs with [15](15-scaling-infrastructure.md) (region packs and lazy loading).

How an agent runs: either a **subagent** I start from your main session (each in its own git
worktree, given its brief), or a **separate session** you open for that role. Either way each one
starts with no memory, so everything it needs is in its **brief** (`docs/agents/<role>.md`) and the
region's brief (section 4). Which is used is a tooling detail; the structure below does not change.

## 1. The team

| Agent | Owns | Rulebooks it follows |
|---|---|---|
| **Director** (you and the main session) | The phase plan, region briefs, scope decisions, docs 00 and 08, final review | all |
| **World** | A region's maps, towns, roads, travel links, landmarks and spawn markers (`map/`) | [11](11-world-building.md), [10](10-living-mainland.md), [15](15-scaling-infrastructure.md) |
| **Story** | Main and side quests, dialogues, lore, skill-tree quests (`quests/`, `dialogues/`, `lore.ts`) | [05](05-quests.md) rules 1–9, [07](07-story-branching.md), `lore/` (spoilers) |
| **Bosses** | Mini bosses, main bosses, Moons-style dungeons, raids, the fight simulator, boss uniques (`bosses.ts`, `dungeons/`) | [04](04-mobs-dungeons-bosses-raids.md), [03](03-combat-and-gear.md), [12](12-art-and-animation.md) |
| **Creatures** | Monsters, critters, ambient life, the bestiary data, packs and aggro (`creatures.ts`, `critters.ts`) | [04](04-mobs-dungeons-bosses-raids.md), [10 §4](10-living-mainland.md) |
| **Items** | Items, recipes, shops, drop tables, gear tier, uniques, add-ons (`items.ts`, `recipes.ts`, `shops.ts`) | [03](03-combat-and-gear.md), [06](06-systems-and-economy.md), 05 rule 9 |
| **Art** | Sprites, icons, tiles, buildings, portraits, animation (`art/`) | [12](12-art-and-animation.md), CLAUDE.md art rules |
| **Audio** | Sound effects, music and ambience, all generated in code (`audio.ts`) | [09](09-sound.md) |
| **Engine** | `src/game` core and systems, `src/ui`, `src/render` core, saves, tooling, scripts | CLAUDE.md, [13](13-architecture.md) |
| **Balance** | XP, economy and combat numbers, tier gaps, the meta-balance pass, simulator runs | [02](02-skills.md), [03](03-combat-and-gear.md), [06](06-systems-and-economy.md) |
| **Integrator** | Merges the agents' branches in order, fixes glue, runs the checks, builds, screenshots, the installer, release notes | this doc |
| **Auditor** | Read-only review against the rulebooks and a report; never edits content | all rulebooks, `npm run audit:scope` |

Not every region needs every agent at full size (a small region may have no new raid, for
example), but the roles stay the same.

## 2. Ownership rules

1. **Each agent edits only its own folders** inside the region pack
   (`src/data/regions/<id>/<owned folder>`), plus its own tests and its own devlog file.
2. **Content agents never edit the engine.** If they need a feature (a new mechanic, a new
   quest hook), they file a request in `requests/engine/<region>-<role>-<n>.md` (what it needs, the
   smallest change that would do, an example) and carry on with a stub. The Engine agent works the queue.
3. **Shared files are lead-only** (Engine or Director): the tick loop and game core, `save.ts`, the
   UI shell, constants, `package.json`, CLAUDE.md, and docs 00 and 08. Registries are
   auto-discovered from the packs, so adding content edits no shared file.
4. **Docs inbox:** an agent that thinks a doc needs changing writes it to
   `devlog/inbox/<role>.md`; the Director merges it. No agent edits the phase plan or balance docs.
5. **File size:** a soft limit of 600 lines and a hard limit of 800, tested in `npm run check` (an
   allowlist of today's big files can only shrink). A new feature gets a new file.
6. **IDs are reserved up front** (section 4), so one agent can refer to another's items, NPCs or
   bosses before they exist. A missing reference is reported by the check, not guessed.

## 3. Building a region: the pipeline

Say "build region X" and this runs. Stages in order; agents inside a stage run in parallel.

| Stage | Who | Output | Gate to leave |
|---|---|---|---|
| **0 Brief** | Director with Story | The region brief (section 4): theme, level band, quest and boss lists, reserved IDs | You approve it |
| **1 Skeleton** | Engine scaffolds the pack (`npm run region:new -- <id>`); World lays out the map and landmarks | A pack that loads, a walkable map with named landmarks, spawn markers, travel hub | `npm run check` passes with the empty pack |
| **2 Build** | **In parallel:** Story, Bosses, Creatures, Items, Art, Audio (and Engine for requests) | Each in its own worktree and branch `region/<id>/<role>`; data only | Each branch passes its own checks |
| **3 Integrate** | Integrator | Merges in this order: World, Items, Creatures, Bosses, Story, Art, Audio; runs `npm run check` after each merge; fixes glue only and sends content problems back | One branch, all checks green |
| **4 Balance** | Balance | XP, coin per hour, tier gaps, boss simulator runs; numbers changed only in agreed data files | Balance report; sim passes |
| **5 Audit** | Auditor | A report against the rules: spoilers, dead content, reward rules, chibi and animation rules, missing art or sound, unreachable quests | No blocker; non-blockers listed |
| **6 Release** | Integrator, then Director | Screenshots (phone and desktop), installer, playtest notes; Director reviews and approves the merge to `main` | You say go |

Art and Audio start at stage 2 from the **shopping list** in the brief, and **fallbacks** (a
placeholder sprite and silent sounds) let the data merge before art is finished. The Auditor
reports anything still on a placeholder.

## 4. The region brief (what makes agents work together)

`src/data/regions/<id>/BRIEF.md`, written in stage 0, is the contract. It holds:
- **Theme and tone,** the level band, the gear tier and drop tier, travel hub and links, and how
  big the region is (2–5× the mainland).
- **The main arc:** 8–10 main quests, one line each, with the Shard or story thread they carry.
- **Side quests:** each with its reward type (05 rule 9) and what main quest it helps.
- **Bosses:** mini bosses (and where each is hidden), main bosses, the Moons-style dungeon, the
  raid (if any), and the uniques each drops.
- **Creatures and critters** by area.
- **Items, recipes, shops and gear** the region adds.
- **A shopping list for Art and Audio:** every sprite, icon, portrait, tile set, sound and music mood.
- **Reserved IDs,** one table per owner, so references work across agents.
- **Done when:** the region's end condition, and the list of tests expected.

## 5. Tooling to build before the first parallel region

| Tool | What it does |
|---|---|
| `npm run region:new -- <id>` | Scaffolds `src/data/regions/<id>/` with the folders, a manifest, a BRIEF template and empty owned files |
| `npm run agent:worktree -- <role> <region>` | Creates the worktree and branch for an agent, with its brief |
| `npm run check:region -- <id>` | Validates one pack alone: references, reward rules, missing art and sound, size limits |
| `npm run content:count` | Counts content against the full-game targets |
| Line-count test | Fails on files over the limits |
| Auto-discovered registries | `import.meta.glob` over `regions/*`, so no shared list is edited |
| `docs/agents/<role>.md` | One short brief per role: scope, folders, rules, checklist, commands, what to hand back |

## 6. Making it possible: the pre-S15 sessions

The split must be done before parallel work, and it can't itself run in parallel (it touches the
same big files). The current files are 600–2,700 lines: `game.ts` 2,682, `sprites.ts` 2,407,
`ui.ts` 1,857, `renderer.ts` 1,502, `icons.ts` 1,229, `dialogues.ts` 1,188, `mainland.ts` 1,134.
Each session changes **no behaviour** and ends with the full check and the same tests passing.

| Session | Work |
|---|---|
| **S14b · Guard rails** | The line-count test with the allowlist; auto-discovered registries; the content counter; the pack folder format (docs/15) and `region:new` |
| **S14c · Split the game** | Move `game.ts`'s sections (maps, quests, equipment, inventory, bank, shops, dialogue, crafting, skilling, combat, NPC AI, bosses, death) into `src/game/systems/`, with `Game` as a thin facade, so the UI and tests don't change |
| **S14d · Split the UI and renderer** | One file per panel under `src/ui/panels/`; shared codex grid and detail component; the renderer into layers (ground view, entities, minimap, world map, effects, markers); keep panel state across refreshes |
| **S14e · Packs and art** | Move the mainland's data into region packs; split `sprites.ts` and `icons.ts` by category with self-registration; write `docs/agents/<role>.md`, `agent:worktree` and `check:region` |
| **S14f · Rehearsal** | Run the whole pipeline on a **tiny test region** (one screen, one quest, one mini boss, one creature, one item, one sprite, one sound) with every agent, to find the gaps in the briefs and tools before the real region |

Then S15 begins, and from then on each content session is a region pipeline.

## 7. Risks

- **Briefs go stale or too long:** keep each role brief to about a page, and fix them after the rehearsal.
- **Agents drift from the rules:** the Auditor and the checks catch it; add a check each time a rule is broken twice.
- **Engine bottleneck:** requests queue behind one Engine agent; keep content data-only and grow the
  engine hooks early (the S15–S17 frameworks) so requests stay rare.
- **Merge order surprises:** integrate in a fixed order and re-run the check after every merge.
- **Token cost (tracked):** the team probably uses more tokens in total than one session, because every
  agent starts cold and re-reads its brief and the rulebooks; the gain is your waiting time, and the
  smaller files (S14c–S14e) make each task cheaper. Keep briefs to a page, point to rulebook
  sections instead of pasting them, use one or two agents for small changes and the full team only for
  a new region, have agents return short summaries, and **record tokens per role in the S14f
  rehearsal** to adjust the roster.

## 8. Rehearsal findings (S14f, 2026-12-20)

Seven content agents (World, Story, Bosses, Creatures, Items, Art, Audio) built the tiny **Testing
Meadow** pack (`src/data/regions/rehearsal/`) in parallel worktrees; I merged them in the planned
order as Engine and Integrator. Each agent used 4 to 24 tool calls (about 45 to 70 thousand tokens
each, 390 thousand in all). Balance and Auditor were not run as agents (the simulator and the shared
tests covered the tiny region); run them on the first real region.

**It worked:** no merge conflicts; the pack passes `check:region` and all 364 tests; the real-map boss
simulator run passes; the map, item icons and stone render in the game.

**Gaps found, and fixed in S14f:** items, creatures, bosses, shops, recipes, objects and side-quest
placement had no pack hooks (added `*_ITEMS`, `*_NPCS`, `*_SHOPS`, `*_RECIPES`, `*_OBJECTS`,
`*_SIDE_QUESTS`); a new sound cue needed two shared edits, and an unknown cue threw (added a silent
fallback; **a new cue still needs an engine request**); worktrees had no `node_modules` (now linked);
the first side-quest hook made an import cycle that only broke the production build (rule added to
`docs/agents/README.md`).

**Gaps still open (for S15 or later):**
- No travel link into a region from a shared map: needs an engine hook for pack links.
- `person()` and the `DRESS`/`CHATTER` tables in `npcs.ts` are not pack-friendly; item category is
  guessed from the id by regex (`itemCategory`), so a new material lands in "Other".
- Tests run without a DOM, and no test builds the production bundle: add a headless smoke test.
- No viewer for icons and scenery (`?sprites=` covers only the player and creatures).
- The brief should give boss spawn and simulator start tiles and the tier-1 stat budget; quest
  counters for "bring N" tasks are not shown; `boss.test.ts` is not parameterised.
- Mini and main bosses, and main and side quests, are not yet told apart in data (the counter).

### Cost comparison: agents against one session (S14f, 2026-12-20)

I rebuilt an equivalent tiny region (the *Testing Orchard*: map, quest and dialogue, a hare, a boss with a
simulator test, three items and a shop, a sprite, two icons, a sound cue) alone in this session, then
deleted it. Token counts for my own turns are not shown to me, so this is a proxy, not a measurement.

| | Seven agents | One session (me) |
|---|---|---|
| Tool calls | 4 to 24 each, 74 in all | about 9 in all |
| Code written | about 28 KB (with six test files) | about 16.5 KB (one test file) |
| Reported tokens | 45 to 70 thousand each, about 390 thousand | not shown; about 10 to 20 thousand of new text read and written |
| Wall time | about 2 minutes for the build, plus merging and fixing | one long turn, no merging |

Why the agents cost more here: each starts cold and re-reads the rules, its brief and examples; I
already held every API in context, and had the agents' finished files as templates (a bias in my favour).
The agents also wrote more tests and request documents, and needed me for the shared-file fixes.

What this does not show: a real region has hundreds of items, quests and sprites. One session then
fills its context window (this one needed autocompact) and does every piece in turn, while agents start
fresh, run at the same time, and can use a cheaper model. Expect agents to win on wall time and context
at scale, and to lose on tokens for small jobs. Rule of thumb: use one session for a slice that fits
in one sitting; use agents when parts are independent and each is a sitting of its own.
Measure again on the first real region, per role.
