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
- **Nothing on a grid.** Roads and streams are curves. Scenery comes from noise, grouped by
  habitat, with sprite variants, and keeps a free tile around blockers.
- **Habitats decide what grows and lives there** (plants by habitat, critters by habitat; docs/10
  §3–4).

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
- **Lived in.**
  - Every building is furnished for its use.
  - Inns, chapels and workshops have people in them.
  - Townsfolk are dressed for their work (`DRESS`), with varied skin, hair and colours.
- **Findable.** Every shop has a map icon for its trade, and its label says what it buys. Every
  service (bank, range, altar) has a landmark.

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
| Town walls | tile `w`, `townWall` (`mainland.ts`), `drawTownWall`, `gate_pier`, `watchman` |
| Hedgerows and barred gates | `fenceLine(…, hedge = true)` (`brindlewick.ts`), `gate_closed`, `gate_guard` |
| Scenery by region | `decorate` and `SCENERY` (`mainland.ts`), `sceneryAt` (`sprites.ts`) |
| Outfits | `DRESS` (`data/npcs.ts`) |
| Shop icons | `LandmarkKind` (`builder.ts`), `mapIcon` (`icons.ts`) |

---

## 3. Checklist for a new area

- [ ] The biome fits §1.1 and docs/10 §1a.
- [ ] It has relief: its own hill amplitude in `shapeLand`, and at least one landmark landform.
- [ ] Its borders are natural, and roads cross them at believable points.
- [ ] Any town has a close wall with guarded gates; its farmland lies outside.
- [ ] Temporary barriers look real and say why they're shut.
- [ ] Every set piece is used, or is on the list in docs/10 §1b.
- [ ] Buildings are furnished and peopled, and NPCs are dressed for their work.
- [ ] Shops and services have trade icons and say what they buy.
- [ ] Screenshots: on the ground and on the world map.
