# World-building rules

These rules apply to **every area**, built now or later: each new region, town, dungeon entrance
and coast. They collect the playtest feedback so far, so it never has to be given twice. A session
that builds an area works through the checklist in §3 before it's called done, and its audit
checks it.

The world will grow very large over time: many regions, each its own country. These rules keep
it feeling like one place.

---

## 1. The rules

### 1.1 The land

- **Biomes.** The British Isles are the base theme; other parts of the world inspire the further
  regions ([10 §1a](10-living-mainland.md#1a-biome-direction)). All original: moods and palettes,
  never copied places.
- **Never flat.** Every area has relief:
  - rolling hills from the height field (`m.heights`), sized to the region
  - valleys along rivers and coasts
  - at least one feature that stands out, such as a cliff line, an escarpment, a knoll, a ridge
    or a gorge
  - Lowland towns and bogs stay gentle; uplands are bold.
- **Built the way people build: natural and realistic, not grid-aligned, and not "round" either.**
  - **Roads and streams** wind (`m.curve`). A path follows the easy ground.
  - **Walls, fences and hedgerows** run in straight-ish lines between corners that sit where the
    land, a road, a stream or a property line put them (`m.boundary`):
    - Corners are crisp but rarely square.
    - Each run wavers slightly, as a thing built by hand does: most in a hedge, least in a wall.
    - Where a hedge follows a road, it follows the road's curve (`smooth`).
  - **Enclosures** (`m.fence`) are uneven four- or five-sided shapes: each corner a little off
    square, and a kink on a longer side.
  - **No perfect rectangles, no perfect circles.**
  - The painter draws walls, fences and hedges along their line, never as one block per tile. The
    tiles underneath only decide where you can walk.
  - Scenery comes from noise, grouped by habitat, with sprite variants, and keeps a free tile
    around blockers.
- **Habitats decide what grows and lives there** (plants by habitat, critters by habitat; docs/10
  §3–4).

- **One quality everywhere.** Every ground effect (worn earth, mud, puddles, ruts, shading) is
  painted at the grass's own pixel quality:
  - fixed palette tones and texture in small clumps
  - crisp edges with a one-pixel rim where two grounds meet
  - dithered steps, never soft blends or blurs
  A new effect is checked side by side with the grass at zoom 3 before it ships.

### 1.2 Borders and settlements

- **Walls belong to towns.** A town's wall, fence or palisade stands close around its houses, like
  Brindlewick's dry-stone wall:
  - It has gateways where the roads come in, and a watchman at each.
  - A river or the sea can be one side.
  - It's built in the area's own material (stone here, timber in the woods, and so on).
- **Regions meet at natural borders:** a river, a ridge, a forest edge, a bog, a mountain pass.
  Roads cross them at a bridge, a ford or a pass, often with a checkpoint, a toll or an inn.
- **Barriers for land not built yet** are temporary and must look believable: hedgerows and barred
  field gates with militia, a washed-out bridge, a rockfall, a flooded ford. Each says in-world why
  it's shut (a guard's line, a sign). It's removed when the land behind it is built.
- **Farmland lies outside the walls**: fields, hedges, farmsteads and pasture along the roads
  between settlements.

### 1.3 Content

- **No dead content** ([10 §1b](10-living-mainland.md#1b-no-dead-content)). Every named place,
  landmark or one-off object is used by a quest, lore or both. If its use isn't built yet, it
  goes on the waiting list.
- **Quests are fun, never chores:** inventive, with a puzzle and a moment to remember, and the
  giver hands over everything they need.
- **Lived in.** A town must not look like grassland with houses on it.
  - **Ground:**
    - trodden grass, bare earth and mud where people and animals go, worn most along the lanes and
      at doorways (`m.wearArea`)
    - puddles in the road's hollows
    - cartwheel ruts on every road
  - **Animals:** dogs and cats about the streets, horses at a hitching rail, a sheepdog on a farm.
    They're patted, not fought.
  - **Work and trade in the street:** carts (goods, hay), sacks, crates, barrels, firewood stacks,
    troughs, straw where horses stand, and litter where the market is.
  - **Street furniture:** lamps along the lanes, benches in the square and by the water.
  - **Planting:** varied, not just grass and trees:
    - window planters
    - hollyhocks against cottage walls
    - roses, lavender, cherry trees in blossom
    - cottage gardens behind picket fences with garden gates
    - field gates (`field_gate`) on paddocks
  - **Composed, never scattered.** Every prop belongs to a place and a purpose, grouped with what
    goes with it, so a scene reads as one thing:
    - a cart's load stacked by its wheel
    - sacks by the baker's stall
    - firewood against a wall
    - hives in a row in a fenced bee garden among the flowers bees work
    - straw where horses stand
    Nothing floats alone in a field. If a prop has no reason to be in a spot, it doesn't go there.
  - **Groups are one image.** Things that stand together are drawn as one image, never as one-tile
    pieces on neighbouring tiles, which leave odd gaps:
    - **Goods:** barrels, crates and goods piles (`barrels`, `crates`, `goods`).
    - **Wild scatter:** `gatherClutter` gathers long grass, pebbles and toadstools into clumps
      (`clump_gpm`) a tile apart. A boulder, shrub, reed bed or log takes the small things beside
      it in at its foot (`boulder+gp`).
    - **Furniture in a row:** one long piece (`pew_long`, `back_bar_long`, `shelf_goods_long`),
      laid with `m.wide`.
    - **Left as separate pieces on purpose:** different furniture against a wall (a bed by the
      fire, a stool by a table), flower beds, the wheat field, gates of a double gateway and
      water tiles.
    - **New things:** when a new kind of thing comes in groups, draw its group sprite.
      `tests/maps.test.ts` fails if two single pieces of the same kind stand side by side.
  - Every building is furnished for its use.
  - Inns, chapels and workshops have people in them.
  - Townsfolk are dressed for their work (`DRESS`), with varied skin, hair and colours.
- **Findable.** Every shop has a map icon for its trade, and its label says what it buys. Every
  service (bank, range, altar) has a landmark.
- **The minimap is a clean chart** ([10 §4.4](10-living-mainland.md#44-the-minimap-is-a-clean-chart)):
  - flat ground colours
  - trees as dots
  - buildings as crisp shapes
  - no small scenery or ground detail
  Anything new that should be found on it (a building, a road, a body of water) must read there.
- **Alive.** Every habitat has its critters (docs/10 §4.1). Every town has people walking
  somewhere (`m.walker`), with a line or two to say (`CHATTER`). Something in it moves: smoke,
  washing, sails or falling petals.

### 1.4 Scale

- The world grows one region at a time. Each region is about one session's content.
- When the mainland map gets too big for one `MapData` (memory, build time, pathfinding), it splits
  into joined maps with `step` links at natural borders. That has to be planned before the first
  region past the current 344 × 240 map, and checked with the ground benchmark (`?bench=1`).
- Travel shortcuts (ferries, carts, home teleport) keep pace with the distances.

---

## 2. Where each rule is built

| Rule | Code |
|---|---|
| Height field and hill shading | `shapeLand` (`mainland.ts`), `hillShade` (`render/tiles.ts`) |
| Cliffs | tile `c`, `cliffLine` (`mainland.ts`), `drawCliff` |
| Walls, fences, hedgerows | `MapBuilder.boundary` / `fence` (`builder.ts`), `MapData.boundaries`, `drawBoundaries` (`render/tiles.ts`); tiles `w`, `x`, `h` |
| Town walls | `townWall` (`mainland.ts`), `gate_pier`, `watchman` |
| Barred gates | `boundary('hedge', …, { roadRun: 3 })`, `gate_closed`, `gate_guard` |
| Scenery by region | `decorate` and `SCENERY` (`mainland.ts`), `sceneryAt` (`sprites.ts`) |
| Plants by habitat | `PLANTS`, `FLORA.plants`, `drift`, `waterBodies` (`mainland.ts`); patches are `flat` + `centre` |
| Outfits | `DRESS` (`data/npcs.ts`) |
| Shop icons | `LandmarkKind` (`builder.ts`), `mapIcon` (`icons.ts`) |
| Worn ground, ruts, puddles | `m.wearArea` (`MapData.wear`), `worn` and `ruts` (`render/tiles.ts`) |
| Street life | `m.prop` (never on roads, doors or spawns), `m.spawnNear`; `brindlewickLife` and `gullwindLife` (`mainland.ts`) |
| Critters by habitat | `CRITTERS` (`data/critters.ts`), `placeCritters` (`mainland.ts`), `tickCritters` (`game/critters.ts`) |
| Routines and chatter | `m.walker` (`builder.ts`), `followRoute` and `chatter` (`game.ts`), `CHATTER` (`data/npcs.ts`) |
| Moving scenery | `ANIMATED` (`sprites.ts`), `DRIFTERS` and `drawFishJumps` (`renderer.ts`) |
| Minimap chart | `minimapChart` (`renderer.ts`) |

---

## 3. Checklist for a new area

- [ ] The biome fits §1.1 and docs/10 §1a.
- [ ] It has relief: its own hill amplitude in `shapeLand`, and at least one landmark landform.
- [ ] Everything looks built by people, not laid on the grid:
      - roads wind
      - walls, fences and hedges run straight-ish between corners at odd angles, with a slight
        hand-built waver
      - no perfect rectangles or circles
- [ ] Its borders are natural, and roads cross them at believable points.
- [ ] Any town has a close wall with guarded gates; its farmland lies outside.
- [ ] Temporary barriers look real and say why they're shut.
- [ ] Every set piece is used, or is on the list in docs/10 §1b.
- [ ] Buildings are furnished and peopled, and NPCs are dressed for their work.
- [ ] The town is lived in:
      - worn ground with mud and ruts
      - animals
      - carts and goods
      - litter
      - lamps and benches
      - gardens with varied plants
- [ ] Every prop sits in a composed group with a purpose; nothing is scattered at random.
- [ ] No single pieces of a kind stand side by side (barrels, crates, scatter, pews, bars,
      shelves): they are one group sprite or a long piece.
- [ ] Every new ground effect matches the grass's crisp pixel quality (no soft blends).
- [ ] Shops and services have trade icons and say what they buy.
- [ ] Each habitat has its critters, and the town has walkers with routines and lines to say.
- [ ] Buildings, roads and water read clearly on the minimap.
- [ ] Screenshots: on the ground, on the minimap and on the world map.
