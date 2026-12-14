# Phase 1 · S11 · Elevation, walls and hedges, lived-in towns

2026-12-14 · [Phase 1 log](devlog.md)

### 23:59 · Elevation: hills, valleys, cliffs and the Knoll

- **Asked:** the map is too flat. Add elevation: hills, valleys and so on. This region doesn't need
  everything.
- **Height field:**
  - `MapData.heights` holds one float per tile, built by `shapeLand` (`mainland.ts`) after the
    scenery.
  - Hills come from noise, scaled by region and blurred across borders: the towns 0.35, the
    outskirts 1.2, the wilds 1.5, Mossgrove 1.6, Copperhill 3, the bog 0.25.
  - They fade to nothing within 8 tiles of water, so rivers and coasts sit in valleys.
- **Shading:**
  - `hillShade` (`tiles.ts`) lights slopes from the north-west and darkens the far sides by up to
    30%. High ground is a touch warmer.
  - It's sampled on a 4 px world grid, so chunks still match a whole-map paint.
  - Water isn't shaded.
- **Cliffs:**
  - A new tile, `c`, blocks movement and is drawn as a rock face: a grass lip, strata, cracks,
    moss, and lit and shaded ends.
  - **Harrow Edge** runs under the old lamp road above Thistledown Farm, with ways up at
    columns 44–46 and 70–72. A road crossing it leaves a ramp.
  - The Gullwind headland steps up behind the harbour.
  - The cliffs aren't in the height field. Their step, smoothed, shaded as streaks along the foot.
- **The Knoll:** a round hill south of the lower river, with a new cairn object and a few boulders
  on top.
- **Tests:** a riverroad test checks the height field, that the cliff blocks, that the way up goes
  round by a gap, and the cairn. `npm run check` passes (237 tests).
- **Screenshots:** Harrow Edge and its gap, the Gullwind cliff, the Knoll, Copperhill and the
  world map.
- **Files:**
  - src/data/maps/builder.ts, maps/mainland.ts, objects.ts
  - src/render/tiles.ts, renderer.ts, sprites.ts
  - tests/riverroad.test.ts
  - docs/10-living-mainland.md, docs/08-mainland-phase1.md, CLAUDE.md
- **Audit:** [audit-s11-elevation.md](audit-s11-elevation.md)

### 23:59 · Plan: no dead content on the map

- **Asked:** add to the plan that nothing on the map should be dead content. Everything should be
  used in quests and lore; the cairn, for example, should tie into a quest later.
- **Changed:**
  - docs/08 §1 has a new decision row: every named place, landmark or one-off object is meant for
    a quest, lore or both. Ground cover is exempt.
  - docs/10 has a new §1b with the rule and a table of set pieces waiting for a use: the Knoll's
    cairn, Harrow Edge, the Gullwind cliff, the Old Weir's eel trap, the milestone, the scarecrow
    and sheep field, and the Saltings' boardwalk.
  - CLAUDE.md's working rules include the rule.
- **Files:** docs/08-mainland-phase1.md, docs/10-living-mainland.md, CLAUDE.md

### 23:59 · Brindlewick's wall, hedgerows for the outskirts, world-building rules

- **Asked:**
  1. The fencing round the town looks odd and is far too far out. Make it realistic: close round
     the town, with guards. If the rest of the map comes in later sessions, add that to the notes.
  2. Apply all this feedback to future areas too. The map will grow very large, and the same
     feedback shouldn't have to be given again.
- **Town wall:**
  - A new tile, `w`: dry stone with capstones and coursed faces, a shadow at the foot, and a lit
    top on north–south runs. It blocks movement.
  - `townWall` lays it close round Brindlewick: north along its row 41, and west and east down to
    the river, which guards the south.
  - The roads pass through open gateways between `gate_pier`s, stone pillars with lanterns.
  - A new NPC, the `watchman` (blue vest and cap), stands at each gateway and at the bridge, with
    a welcome line and four everyday lines.
- **The outer ring is hedgerows now:**
  - `fenceLine` takes `hedge`. The militia's barred gates and guards stay on the roads.
  - Where a road runs along the hedge, the extra gates become hedge and the tile becomes grass.
- **Lamp Roads:** the old road's route now leaves through the north gate, 2 ticks longer, so the
  fuse is 48 (was 46). The main road still loses.
- **Rules for every area:**
  - New [docs/11-world-building.md](../../docs/11-world-building.md) collects every piece of world
    feedback as a rule:
    - the land: biomes, never flat, nothing on a grid
    - borders and settlements: close town walls, natural region borders, believable temporary
      barriers
    - content: no dead content, fun quests, lived-in towns, findable shops
    - scale: one region at a time, and split the map before it outgrows one `MapData`
  - It has a checklist for every new area.
  - docs/10 §1c records the hedge as temporary: when each region is built, its stretch of hedge
    goes and the border becomes natural.
  - Also updated: docs/08 §1 (a new row, and the access row), docs/00, CLAUDE.md, and a memory
    entry for future sessions.
- **Tests:** a riverroad test for the wall, the four watchmen, the six piers, the gateways and the
  hedges. `npm run check` passes (238 tests).
- **Screenshots:** the north gateway, the west gateway, the hedge at the north gate.
- **Files:**
  - src/data/maps/builder.ts, maps/brindlewick.ts, maps/mainland.ts, npcs.ts, dialogues.ts,
    objects.ts, quests-town.ts
  - src/render/tiles.ts, renderer.ts, sprites.ts
  - tests/riverroad.test.ts
  - docs/00-overview.md, docs/08-mainland-phase1.md, docs/10-living-mainland.md,
    docs/11-world-building.md (new), CLAUDE.md
- **Audit:** [audit-s11-wall.md](audit-s11-wall.md)

### 23:59 · Walls, fences and hedges follow curves

- **Asked:** the rules say nothing is laid on a grid. Apply that to the walls, hedges and so on;
  they're all squares and sharp angles.
- **Smooth boundaries:**
  - `MapBuilder.boundary(kind, points)` lays a dry-stone wall, a post-and-rail fence or a
    hedgerow along a Catmull-Rom curve.
  - The tiles it crosses block (`w`, `x`, and the new `h` for hedges), kept 4-connected by filling
    the corner nearer the line.
  - It leaves roads open and returns them in order; `roadRun` gates only the first tiles where a
    road runs along it.
  - Its samples (under a pixel apart) go into `MapData.boundaries`.
- **`m.fence`** now makes enclosures with rounded corners and sides a little off straight: the
  graveyard, the wheat field, the chicken coop, the cow pasture, Saltmarrow's pen, and the sheep
  field (as a hedge).
- **Painting:**
  - `drawBoundaries` (`tiles.ts`) stamps each sample:
    - a wall: capstones lit from the north-west over a coursed face and a shadow
    - a fence: two rails with a post every 11 px
    - a hedge: a bumpy crown of leaf clumps with hawthorn blossom and haws, a darker side, a soft
      outline and a shadow
  - Each pixel keeps the strongest layer and is painted once. Stamps reach 16 px, and the work
    window has a 1 px border, so chunks still match a whole-map paint.
  - The per-tile fence and wall painters are gone.
- **Placement:**
  - The town wall is an uneven loop, with rounded corners and the north-east bowing out.
  - The outskirts' hedge ring is one smooth line. The old north-gate control point was in the wrong
    coordinates (56 columns east), so the line had doubled back on itself.
  - The roadside hedgerows on the River Road are curves between their gaps.
  - `fenceLine` and the `hedge` object's map uses are retired.
- **Tests:** the riverroad wall test checks the `h` tiles, that all three kinds are drawn, and the
  sample spacing. `npm run check` passes (238 tests).
- **Screenshots:**
  - the town wall's north-west and north-east curves and its north gate
  - the sheep field
  - the hedge ring at the north gate
  - the graveyard
  - Saltmarrow's pen
- **Docs:** docs/11 (the rule and the checklist), CLAUDE.md.
- **Files:**
  - src/data/maps/builder.ts, maps/mainland.ts, maps/brindlewick.ts
  - src/render/tiles.ts, renderer.ts
  - tests/riverroad.test.ts
  - docs/11-world-building.md, CLAUDE.md
- **Audit:** [audit-s11-curves.md](audit-s11-curves.md)

### 23:59 · Boundaries look hand-built, not round

- **Asked:** the point isn't to be round; it's to look naturally built and realistic.
- **Changed:**
  - `m.boundary` now runs straight from corner to corner by default. Each run wavers slightly
    sideways (hedge 0.3 tiles, fence 0.16, wall 0.1), and the waver is nil at the corners, so
    corners stay crisp. `smooth: true` keeps the old curve, for a hedge that follows a road.
  - `m.fence` makes an uneven quadrilateral: each corner off square by up to half a tile, and a
    kink outward on one side 7 tiles or longer.
  - Brindlewick's wall is a polygon of straight runs with corners at odd angles.
  - The outskirts' hedge ring runs straight between its corners, like field boundaries.
- **Rules:** docs/11 §1.1 and its checklist now say "built the way people build": no grid, no
  perfect rectangles or circles. CLAUDE.md and the memory entry match.
- **Tests:** `npm run check` passes (238 tests).
- **Screenshots** (fresh profile):
  - the town wall's north-west corner
  - Saltmarrow's pen
  - the graveyard and the wheat field
  - the sheep field
- **Files:**
  - src/data/maps/builder.ts, maps/mainland.ts
  - docs/11-world-building.md, CLAUDE.md
- **Audit:** [audit-s11-curves.md](audit-s11-curves.md), addendum

### 23:59 · Lived-in towns

- **Asked:**
  1. Make the towns feel lived in: horses, carts, tracks, mud, dirt, litter, goods, dogs and cats.
     The town ground was the same grass as the open country.
  2. During the work: more varied plants, flowers and trees, fencing, gates, lamp posts, benches.
- **Ground:**
  - `m.wearArea` builds `MapData.wear`, worn most within a few tiles of roads, cobbles and doors,
    and lightly everywhere inside the area, fading at its edges.
  - Areas: Brindlewick inside its wall, Odo's farmyard, Gullwind, Thistledown's yard.
  - The painter (`worn`) turns it into trodden yellowed grass, patches of bare earth, mud, and now
    and then a puddle with a muddy rim and a gleam of sky in the road.
  - `ruts` cuts two cartwheel grooves along every road, measured across its narrower axis inside
    the field margin.
- **Animals** (creature sprites, with short lines, no combat):
  - dogs, a ginger cat and a black cat
  - a bay horse and a dapple grey, tethered
  - Fly, Maud's sheepdog
- **New objects:**
  - street lamps and town benches
  - goods carts and hay carts, hitching rails, water troughs
  - sacks, firewood, litter, straw
  - hollyhocks (three colours), lavender, rose bushes (three colours), planters, cherry trees in
    blossom
  - field gates and garden gates
- **Fencing:**
  - A new boundary kind, `picket`, a white picket fence.
  - `m.fence` now puts an open field gate (or a garden gate for pickets) on each of its gates.
  - Odo has a cottage garden behind pickets.
- **Placement:**
  - `brindlewickLife` and `gullwindLife` dress the towns, and the farm got its share.
  - Dressing runs after the roads and the wall, with `m.prop` (never on roads, doorsteps or spawns)
    and `m.spawnNear`.
  - A street lamp on Fen's route to the north gate was dropped, to keep *Lamp Roads*' margins.
- **Tests:** a riverroad test checks the wear, every animal and prop kind, the picket fence, and
  that the animals can be reached. `npm run check` passes (239 tests).
- **Screenshots** (fresh profile):
  - the market square and the Gilded Goose (horses, rail, trough)
  - the cottages
  - Odo's garden
  - Thistledown's yard
  - Gullwind's harbour street (twice)
- **Docs:** docs/11 §1.3 and its checklist (the lived-in rule), CLAUDE.md.
- **Files:**
  - src/data/maps/builder.ts, maps/mainland.ts, npcs.ts, objects.ts, dialogues.ts
  - src/render/sprites.ts, tiles.ts
  - tests/riverroad.test.ts
  - docs/11-world-building.md, CLAUDE.md
- **Audit:** [audit-s11-town-life.md](audit-s11-town-life.md)

### 23:59 · Crisp worn ground; props composed, not scattered

- **Asked:**
  1. The mud doesn't look crisp next to the grass. The quality should be consistent.
  2. New things shouldn't look randomly placed: the beehives and what stood next to them looked
     dropped there, not part of a garden.
- **Ground** (`worn`, `tiles.ts`):
  - No more soft blends. Bare earth and mud are fixed tones, textured in 2 × 2 clumps like the
    grass, with pebbles and wet glints.
  - A one-pixel dark rim runs where they meet the grass, with tufts of grass left at the edge.
  - Trodden grass yellows in dithered steps.
  - Puddles have a crisp mud rim and a sky gleam on their upper-left edge.
- **Composition:**
  - Thistledown has a picket-fenced bee garden west of the house: three hives in a row among
    lavender, roses and hollyhocks, its gate facing the house. The yard has the hay cart with its
    sacks and straw, and firewood against the house wall.
  - In Brindlewick's market, the carrier's cart has its load (crates, sacks, a keg) stacked by the
    wheel, sacks stand by the baker's stall, and litter lies round the stalls. The loose crates in
    the middle of the square are gone.
  - On Gullwind's quay, the cart's sacks and kegs wait by its wheel.
- **Rules:**
  - docs/11 §1.1: one quality everywhere.
  - docs/11 §1.3: composed, never scattered.
  - Both are on the checklist, in CLAUDE.md and in memory.
- **Tests:** `npm run check` passes (239 tests).
- **Screenshots** (fresh profile):
  - the Goose at zoom 3, next to the grass
  - the market square
  - the farm and its bee garden
- **Files:**
  - src/render/tiles.ts
  - src/data/maps/mainland.ts
  - docs/11-world-building.md, CLAUDE.md
- **Audit:** [audit-s11-town-life.md](audit-s11-town-life.md), addendum
