# Audit · Phase 1, lived-in towns

| | |
|---|---|
| **Date** | 2026-12-14 |
| **Scope** | Only what `npm run audit:scope` listed (section 3) |
| **Baseline** | The S11 curves audit; these changes are uncommitted in the working tree |
| **Result** | 6 issues found and fixed before release; 239 tests; `npm run check` passes |
| **Ledger** | The files are stamped in [audit-ledger.json](../audit-ledger.json) |
| **Next audit** | After S11b: run `npm run audit:scope` and audit only what it lists |

[Back to the index](../README.md) · [Phase 1 devlog](devlog.md)

---

## 1. Method

1. Read the full diff of each listed file.
2. Ran `ground.test.ts`: chunks still match a whole-map paint with wear, ruts and pickets.
3. Ran the placement tests: no blocking prop on a road, a door or a spawn; every spawn on walkable
   ground; every animal reachable; *Lamp Roads*' margins.
4. Took screenshots at 1280×720 with a fresh browser profile:
   - the market square and the Gilded Goose
   - the cottages
   - Odo's garden
   - Thistledown's yard
   - Gullwind's harbour street

---

## 2. Findings and fixes

| # | Severity | File | Finding | Fix |
|---|---|---|---|---|
| 1 | Medium | mainland.ts | Props went down before the roads beyond the town and the wall: a lamp ended up under a road, and a hay cart on the bridge watchman's tile | The town is dressed last, inside the wall's block; watchmen use `spawnNear` |
| 2 | Medium | mainland.ts | Two animals spawned on blocked tiles (a dog in the militia post, a cat on a potted plant) | `m.spawnNear` picks the nearest free tile |
| 3 | Medium | mainland.ts | A street lamp on Fen's diagonal to the north gate made the old road a tick slower, breaking *Lamp Roads*' margin | Lamp dropped |
| 4 | Low | tiles.ts | Road puddles were too many and read as grey slabs | Rarer, smaller, darker water with a muddy rim and a gleam |
| 5 | Low | tiles.ts | Too much bare earth: cottages stood in a dirt field | Bare earth needs more wear; the grass yellows less |
| 6 | Low | mainland.ts | Odo's picket garden crossed the south road, and a tree grew inside it | Moved west of the house; its rectangle is quiet for the scenery scatter |

Checked and fine:
- **Chunk seams.**
  - Wear is sampled bilinearly on a 4 px world grid. The noise is in world pixels.
  - `ruts` looks at most 30 px along each axis, inside the field's 48 px margin.
  - Picket stamps stay within the 16 px reach.
- **Animals.**
  - Dogs, cats and horses have no `combat`, so they can't be attacked.
  - Their dialogue picks a line with `g.rngPick`, which is seeded.
  - Horses have `wander: 0`; the 26 × 22 sprite uses `CREATURE_SIZE`, like the rat king.
- **Flat props.** Litter and straw are `blocks: false, flat: true` with no actions, so a tap walks
  there, as it does on rugs.
- **Gates.** `field_gate` and `garden_gate` don't block. They sit on the opened tile of each
  enclosure, including the ones the fallback opens.

Noted, not changed:
- The ruts add work for every road pixel. The ground benchmark (`?bench=1`) is due in S11b with the
  plants; re-measure then.
- Saltmarrow's village hasn't been dressed yet. Its pen does have a field gate now.
- Animals don't follow routes yet (S11c).

---

## 3. Coverage: what was checked, and how deeply

| File | Read | Notes |
|---|---|---|
| src/data/dialogues.ts | Full diff | dog, cat, horse |
| src/data/maps/builder.ts | Full diff | `wearArea`, `prop`, `spawnNear`, picket, gate objects |
| src/data/maps/mainland.ts | Full diff | `brindlewickLife`, `gullwindLife`, farm, wear areas |
| src/data/npcs.ts | Full diff | animals, `CreatureKind` |
| src/data/objects.ts | Full diff | 17 objects |
| src/render/sprites.ts | Full diff | creatures and props |
| src/render/tiles.ts | Full diff | `worn`, `ruts`, pickets |
| tests/riverroad.test.ts | Full diff | town life test |

---

## Addendum · crisp ground, composed props (same day)

Playtest feedback: the mud looked soft next to the grass, and the props near the hives looked
scattered.
- Read the diff of `tiles.ts` (`worn`) and `mainland.ts` (the bee garden and the regrouped props).
- **Checked.**
  - `worn` reads only world-pixel noise, the bilinear wear and its own neighbours' noise (±1 px),
    so chunks still match (`ground.test.ts`).
  - No colour is blended between tones any more, except the stepped yellowing of trodden grass.
  - The bee garden's gate faces the house. Its hives are reachable through it, and the
    placement tests pass.
- **Screenshots:** compared side by side with the grass at zoom 3: the Goose, the square, the farm.
- No new issues.

## Addendum 2 · group sprites

- Read the diff:
  - `sprites.ts`: `barrelAt`, `crateAt`, and the `barrels`, `crates` and `goods` sprites
  - `objects.ts`
  - the merged placements in five map files
- **Checked:**
  - Each group sprite is at most 20 px wide, so it overhangs its tile by 2 px a side at most.
  - Only the anchor tile blocks; the tiles freed by merging are open floor.
  - The cellar and sewer rats still path, and the boss and quest tests pass.
  - No placement test names the props that were removed.
- **Screenshots:** the market square, the dock yard and the Sewers.
- No new issues.

## Addendum 3 · scatter clumps and long furniture

- Read the diff:
  - `gatherClutter`
  - `clumpSprite` and `withFoot`
  - the generated defs (`clumps()` and the `_long` and `_part` defs)
  - `MapBuilder.wide`
  - the renderer's `centre` and `wide` offsets (the scene and the map image)
  - the new map test
- **Checked:**
  - `gatherClutter` only removes non-blocking flat objects (long grass, pebbles, toadstools). It
    never makes a tile blocking, so paths and the decorate free-tile rule hold.
  - A merged boulder or shrub keeps its def (`...b`), so it still blocks.
  - A `_part` has an empty sprite: `scenery('')` gives null, so nothing is drawn, and the map
    image skips it too.
  - Examine on a part names the piece.
  - The centred flat clumps are 24 px, so they reach 4 px past their tile. The flat pass draws
    within 4 tiles of the view, so nothing pops at the edges.
  - The generated sprite registry keys line up with the object ids: the map test asserts every
    placed id has a def, and the screenshots show the sprites.
- **Screenshots:** the chapel, a Copperhill slope, the woods.
- No new issues. Groups now take fewer objects, so there is less to draw.

## Addendum 4 · chibi animals

- Read the diff:
  - `sprites.ts`: `legs4`, `eye`, the redrawn goat, cow, dog, cat and horse, and the horse's size
  - `main.ts`: the `?sprites=creatures` sheet
- **Checked:**
  - Every leg, head and tail stays inside its canvas, so no outline is clipped on the sheet.
  - The horse at 22 × 21 still stands on its tile's bottom edge (`blitOnTile`), and the shadow
    is the same as before.
  - `CREATURE_KINDS` is derived from the creature table, so a new creature appears on the sheet
    by itself.
  - The dev sheet runs only with its URL parameter, and it reads `kinds` only to filter a fixed
    list. Nothing it reads is put into HTML.
- **Screenshots:** the creature sheet at two scales, and the Goose's horses in the game.
- No new issues.

## Addendum 5 · chicken and gull

- Read the diff of `drawChicken` and `drawGull`.
- **Checked:**
  - Both stay inside 16 × 16, including the bob and the raised wing.
  - Both reuse `eye`, and their colours are the same as before.
- **Screenshot:** the creature sheet.
- No new issues.

## Addendum 6 · Grisk redrawn

- Read the diff:
  - `drawRatKing`
  - `creatureSize`, `headroom` and the shadow width
  - the sheet layout in `main.ts`
- **Checked:**
  - Every part of Grisk stays within 36 × 32, so the outline isn't clipped.
  - The sprite is drawn centred on the boss's tile and overhangs about a tile on each side.
    Depth sorting is by tile, as before.
  - The fight's tile telegraphs are separate from the sprite, so the fight reads the same.
  - `headroom` is 0 for people and one-tile creatures, so their bars haven't moved.
- **Screenshots:** the sheet, and Grisk dazed in the Sewers.
- No new issues.

## Addendum 7 · boss attack animations

- Read the diff:
  - `BossAttack.anim`
  - `BossState.struck` and `calledAt`, and where `bossTick` sets them
  - the debug `land` and `call` commands
  - the `drawRatKing` rig
  - `bossPose`, `drawImpact` and `quake`
  - the pose sheet
  - docs/12
- **Checked:**
  - **Game logic.** `struck` and `calledAt` are written, never read by game logic, so the
    fight's rules and the simulator's results are unchanged. `resetBoss` clears them with
    `n.boss = null`.
  - **Debug.** `boss land` skips the HP argument, because its second word is the attack's id.
  - **Pose sprites.** Each pose is cached per kind, frame, facing and pose, so there are seven
    poses × two frames × two facings, all small.
  - **Screen shake.** It lasts at most 0.6 of a tick and moves the camera by at most 1.6 world
    px. It only shifts `camY`, which ground, sprites and overlays all read, so they stay aligned.
  - **Impacts.** They are drawn under the sprites, after the telegraphs, and only for 1.5 ticks.
  - **Canvas.** Every pose stays within 36 × 36, as the sheet shows.
- **Screenshots:** the sheet, the slam's wind-up and landing, and the gnash landing.
- No new issues.

## Addendum 8 · Grisk upright

- Read the diff of `drawRatKing`, now upright, with the sceptre as a closure drawn behind the
  cape only for `call`.
- **Checked:**
  - Every pose stays within 36 × 36, including the slam tail and the clawing paw.
  - The limb count holds in every pose: two feet, the near arm on the sceptre, and the far arm
    hidden except in `rear`.
  - With `CREATURE_TOP` at 1, the bar clears the crown in the fight screenshots.
- **Screenshots:** the sheet, plus dazed and slam in the Sewers.
- No new issues.

## Addendum 9 · strike timing, top-of-screen layout

- Read the diff:
  - `bossTick`'s hit test
  - the bot in `bossSim.ts`
  - the new test
  - `#ui.bossfight` in `ui.ts` and `style.css`
  - the renderer's overhead-bar and cue changes
- **Checked:**
  - `p.px` / `p.py` are set at the start of every tick, before the player moves, so they always
    hold the tile from the end of the tick before.
  - Teleports and map changes happen through `startTravel` on a later tick, so a player leaving
    the room is judged where they stood, as before.
  - The new test fails under the old rule: a step taken on the landing tick escaped the hit.
  - The bot change keeps the boss simulator's bounds.
  - The class is toggled only when the fight starts or ends, not every frame.
  - The cue clamp only moves cues down, and only for bosses.
- **Screenshots:** phone and desktop.
- No new issues.

## Addendum 10 · tick dodging restored

- Read the diff:
  - the strike test, back to `p.x` / `p.y`
  - `Game.nextTile`
  - the bot
  - `drawTelegraphs` (early fill, dodge window)
  - `drawTrueTiles`
  - the console `last` option
  - the test
- **Checked:**
  - `nextTile` matches `processPlayer`'s order: stun first, then a held direction, then a tap
    (only with no action or path), then the path, with the same `canStep` and two steps at a
    run. It changes nothing.
  - It skips the step an action would path toward before its path is built. That is a one-tick
    gap after a click on an object, and harmless in a fight.
  - The early fill guards a one-tick wind-up (`Math.max(1, windup - 1)`).
  - The markers draw only while a boss fight is on.
  - The console's `last` isn't read as an HP percentage.
- **Screenshots:** desktop and phone.
- No new issues.

## 4. Open items carried forward

- Re-run the ground benchmark in S11b (ruts and wear).
- Dress Saltmarrow's village.
