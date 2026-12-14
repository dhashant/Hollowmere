# Audit · Phase 1, S11c: Critters and town life, and the minimap chart

| | |
|---|---|
| **Date** | 2026-12-14 |
| **Scope** | Only what `npm run audit:scope` listed (section 3) |
| **Baseline** | The S11b audit; these changes are uncommitted in the working tree |
| **Result** | 10 issues found and fixed before release; 256 tests; `npm run check` passes |
| **Ledger** | The files are stamped in [audit-ledger.json](../audit-ledger.json) |
| **Next audit** | After the next session: run `npm run audit:scope` and audit only what it lists |

[Back to the index](../README.md) · [Phase 1 devlog](devlog.md)

---

## 1. Method

1. Ran `npm run audit:scope`. Read the full diff of each file it listed, and the new files in
   full.
2. Dumped the built mainland as text (throwaway tests, deleted afterwards):
   - every critter's place by kind
   - every route stop: is it walkable, what's on it, and can the next stop be reached
3. Timed `Game.tick()` in the test runner three ways: as built, with no critters, and with no
   routines.
4. Took screenshots at 1280×720, and close-ups at 480×270 at 3×:
   - the duck pond, the farm's flock, ducks on the lake, a squirrel at a wood edge, a crab and an
     oystercatcher on the shore
   - the windmill, the washing line, a jumping fish, a chatter bubble
   - the loads, with the walkers held still in a throwaway build
   - the minimap in Brindlewick and at the farm
5. Benchmarked on the phone canvas (`?bench=1`, 844×390 at 2×) from the River Road, Brindlewick and
   the test field, twice each.

---

## 2. Findings and fixes

| # | Severity | File | Finding | Fix |
|---|---|---|---|---|
| 1 | Medium | game.ts | Routines cost about 6 ms a tick. A walker whose stop was taken or out of reach got a fallback way that ran out short of the stop, so it searched again (12,000 nodes) every tick | A way that runs out short of its stop counts as arriving (`onWay`). Reaching a taken stop counts as arriving too. Now about 0.1 ms a tick |
| 2 | Medium | game.ts | A walker blocked by the player standing still waited forever: searching again gave the same way through the player | A blocked walker now and then searches 300 nodes for a way round to a point a few steps on, avoiding occupied tiles |
| 3 | Low | brindlewick.ts | The miller's lad's first stop was the tile the bridge watchman is placed on, so one was drawn over the other | The mill stop moved to the flour sacks (town 70, 77) |
| 4 | Low | brindlewick.ts | Three villagers' stops were on a sweet cicely patch, a fence and a table | Moved to free tiles beside them. `townlife.test.ts` checks every stop and leg |
| 5 | Low | mainland.ts, critters.ts | Ducklings were placed on their mother's tile. They only move when more than a tile away, so they stayed stacked | They're placed on the free water behind her, and one sharing a tile steps aside |
| 6 | Low | mainland.ts | Two critters could start on neighbouring tiles and overlap (a crab under an oystercatcher) | `placeCritters` keeps a tile of room round each |
| 7 | Low | critters.ts | Every critter faced right at the start, so a flock looked drilled | Starting facings are mixed by position |
| 8 | Low | mainland.ts | A street lamp stood inside the wheat field (town 82, 72), among the crops | Moved to the lane at the field's north-west corner (town 72, 71) |
| 9 | Low | mainland.ts | A hollyhock in the cottage garden south of the river stood just inside the north picket fence, so its flowers grew through the rails | Swapped with the rose bush below it. `maps.test.ts` now fails if a hollyhock or climbing rose stands just south of a wall, fence or hedge |
| 10 | Low | mainland.ts | The bee garden's bottom row (and the cottage garden's) stood just inside the south picket fence, so the plants covered its rails | Moved up a row; the cottage garden spread out. `maps.test.ts` also fails if a garden plant, hive or planter stands just north of a boundary |

Checked and fine:
- **Random numbers.** Critters, routines, chatter and milling use `ambientRng`. A test runs two
  games 200 ticks, one with no critters, and their next game rolls match.
- **Not in the way.** Critters aren't in `occupied` or `walkable`. The player walks onto a sheep's
  tile. A critter on the player's tile steps aside.
- **Quests.** No quest or shop NPC got a routine. Talking to a walker stops it (`talkingUntil`),
  as before. Pickpocketing a walking dockhand uses the same chase as any NPC that moves.
- **HTML safety.** The critter examine label is built from `CritterDef.name`, which is content,
  not player text. Chatter goes through the canvas bubble, not the DOM.
- **Saves.** Nothing new is saved: critters, routes and loads are rebuilt with the area.
- **Drawing cost.**
  - Critters are drawn only in view.
  - The fish jumps test at most two tiles a frame.
  - Petals are three rectangles a tree.
  - The windmill and washing frames are cached sprites (8 and 2).
  - The minimap chart is one image per map (1376 × 960 for the mainland), built once.
- **Sprites.** Hex colours only. Creatures go through `creature()` like the others. The loads are
  drawn behind the body when walking away.

---

## 3. Coverage: what was checked, and how deeply

| File | Read | Notes |
|---|---|---|
| src/data/critters.ts | Full (new) | `CritterDef`, 18 kinds |
| src/game/critters.ts | Full (new) | `Critter`, `makeCritters`, `canStand`, `run`, `tickCritters` |
| src/data/maps/mainland.ts | Diff in full | `placeCritters`, `HAB`, `BLOOMS`, hand-placed critters, the duck pond, dockhand, angler and carter walkers |
| src/data/maps/brindlewick.ts | Diff in full | Villager and miller's lad walkers |
| src/data/maps/builder.ts | Diff in full | `RouteStop`, `walker`, `critter`, `MapData.critters` |
| src/data/npcs.ts | Diff in full | `chatter`, `CHATTER`, three new people and their dress, the new creature kinds |
| src/data/dialogues.ts | Diff in full | Lines for the miller's lad, the carter and the angler |
| src/game/entities.ts | Diff in full | Route state on `Npc` |
| src/game/game.ts | Diff in full | `makeArea`, `followRoute`, `chatter`, the critter tick, `examineCritter` |
| src/render/renderer.ts | Diff in full | `minimapChart`, `drawMinimap`, `drawCritter`, loads, `drawDrift`, `drawFishJumps`, animated scenery |
| src/render/sprites.ts | Diff in full | 16 critter drawings, sizes, the windmill and washing frames, `ANIMATED`, `carried` |
| src/ui/input.ts | Diff in full | Examine for critters |
| tests/townlife.test.ts | Full (new) | Eight tests |
| tests/maps.test.ts | Diff in full | Garden plants are kept off the rows either side of a boundary |

---

## 4. Accepted and deferred

- The sheepdog trotting after you and cats stretching (docs/10 §4.1) aren't built. The dogs and cats
  stay the creature NPCs they were.
- A critter's examine line is only in the long-press menu, so a tap on its tile still walks there.
- Only the current map ticks, so walkers on other maps pick up where they were on return, not
  where their routine would have taken them.
- Chatter bubbles are drawn on the canvas, so the minimap can cover one near the top right of the
  screen. Accepted: the line is short and the speaker can be walked to.
