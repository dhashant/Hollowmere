# A lived-in mainland (S11)

The world update for the part of the mainland that is in the game now: Gullwind Port, Brindlewick
and the outskirts inside the fence. Asked for 2026-12-14, after a playtest found the two towns
side by side (two banks about ten seconds apart) and the land between them empty.

Saltmarrow is out of scope. So are the regions beyond the gates (Mossgrove, Copperhill, Fenwick):
each gets the same treatment, from the same kit, in its own session.

## 1. Goals

- **Two towns, a journey between them.** Gullwind is the port where the ferry lands. Brindlewick is
  the market village up the river. A walk of about 45 seconds (25 running) along a road with
  things on it joins them, as [08 §2](08-mainland-phase1.md#2-layout) always intended.
- **Lived in.** People at work, smoke from chimneys, washing on lines, gardens, carts, animals
  in fields and creatures that don't care about you. The land should look farmed, walked and
  fished, not scattered.
- **More kinds of plants and animals.** They are placed by habitat (riverbank, wood edge, meadow,
  shore, farmland, garden), not just by region, so each place looks different.
- **Same rules as the rest of the art.**
  - Everything is drawn in code, with variants per tile.
  - It's placed by noise, so the same seed always gives the same world.
  - Nothing copied from another game.

## 1a. Biome direction

Asked for 2026-12-14. **The base theme is the British Isles**, and the user loves the UK: lowland
England, the Scottish Highlands, Irish and Welsh coasts and hills. Other parts of the world inspire
the later and further regions. Everything stays original: these are moods and plant and animal
palettes, not copied places.

| Where | Inspired by | What that means |
|---|---|---|
| Gullwind, the Saltings | Cornish and Welsh harbours, Norfolk salt marsh | Slate and whitewash, gulls, mudflats, samphire, oystercatchers |
| The River Road, Brindlewick, the outskirts | Lowland England (Cotswolds, the Weald) | Hedgerows, thatch, orchards, water meadows, weirs, sheep |
| Mossgrove Woods | Ancient English and Welsh woodland, Irish oakwoods | Mossy oaks, bluebells, ferns, deer, badgers |
| Copperhill | Welsh mining valleys, the Peak District, Scottish glens | Slate and stone walls, heather, cairns, red deer |
| Fenwick Bog | The Fens, Irish raised bogs, Scottish moss | Peat, cotton grass, bog myrtle, herons, will-o'-the-wisps |
| Later: high country | Switzerland and Austria | Alpine meadows, pines, chalets, goats, snowy peaks |
| Later: the Sunscar beyond the border | The Australian Outback | Red earth, spinifex, gum trees, rock spires |
| Later: other regions | US mountains and plains, the Amazon | Big pine ranges and canyons, open grassland, rainforest canopy |

## 1b. No dead content

Asked for 2026-12-14. Nothing on the map is only decoration if it stands out. **Every named place,
landmark or one-off object is used by a quest, a lore piece or both.** That includes set pieces
added for looks, like the Knoll's cairn. Ground cover from noise (trees, flowers, loose rocks,
hedgerows) is exempt.

- When a session adds such a thing before its use exists, it goes in the table below.
- A session that writes quests or lore first looks here for hooks, and gives the place a role that
  fits it. Story details go in `lore/`, not here.
- A row leaves the table once a quest or lore piece uses it. Each session's audit checks for new
  unused set pieces.

| Place or object | Where | Added | Waiting for |
|---|---|---|---|
| The Knoll and its cairn | South bank of the lower river | Elevation pass | A quest or lore piece (e.g. a cairn stone to add, a view to read) |
| Harrow Edge | Above Thistledown Farm, under the old lamp road | Elevation pass | A quest or lore piece (the climb, what the escarpment hides) |
| The Gullwind headland cliff | Behind Gullwind's harbour | Elevation pass | Lore or a quest |
| The Old Weir and its eel trap | Lower river | S11a | A quest (the trap is scenery for now) |
| The milestone | The River Road | S11a | A lore piece (its *Read* text is a start) |
| Thistledown's scarecrow and the hedged sheep field | Thistledown Farm | S11a | Maud's quest line; the sheep arrive in S11c |
| The Saltings' boardwalk | The estuary | S11a | A quest or lore piece |
| Elder Stump | Mossgrove Woods | S12c | Main chapter 3 |
| Singing stone | Mossgrove Woods | S12c | The Glyph tier quest |
| Wolf ridge and spider glade | Mossgrove Woods | S12c | A quest or lore piece |
| The sealed warren and hollow entrances | Mossgrove Woods | S12c | Their respective dungeon sessions |
| Ranger Ilsa's lodge and the woodcutters' camp | Mossgrove Woods | S12c | Their Mossgrove quests |

## 1c. Brindlewick's wall and the outskirts' hedgerows

Playtest 2026-12-14: the fence ran far out across the fields, and looked odd.
- **Built:** a dry-stone wall close round Brindlewick, north, west and east, down to the river,
  which guards the south. Each road enters through a gateway between lantern piers, and a watchman
  stands at each gateway and at the bridge.
- **The outer ring is now hedgerows** with the militia's barred gates on the roads. It's temporary:
  it stands only because Mossgrove, Copperhill, Fenwick and the Sunscar road aren't built.
- **When each region is built** (S12 onwards), its stretch of hedge and its barred gate go. The
  border becomes natural (the Mossgrove stream and the woods' edge, the Copperhill slopes, the
  bog's edge), following [11-world-building.md](11-world-building.md) §1.2.
- **S12c:** the northern hedge and gate are gone. The eastern hedge still bars the unbuilt regions,
  including the woodland road towards Copperhill; the southern gate also remains closed.

## 2. Moving Gullwind

**Built 2026-12-14 (S11a).** What changed from the plan below:
- The farmer is **Farmer Maud**, because Hale is already one of the woodcutters in *Bandages*. She
  sells eggs, milk and grain. Eggs fry on a range (Cooking 3).
- **Moved to S11c:** the carter, who needs routes. So do the sheep and pigs: the sheep field is
  hedged and waiting, with hay bales and a scarecrow, and there is no sty yet.
- **The Old Weir** is a stone sill you can walk across. With the Saltings' boardwalk over the
  estuary, the lower river's south bank can be reached from the road.
- **Lamp Roads.** The two roads now run side by side and are about the same length (64 and 66
  running ticks), so the lamps are what win the race. The new lamps stand at (78, 35) and
  (50, 34), in `port` coordinates, and the fuse went from 26 to 46 ticks (48 once the town wall
  sent the route through the north gate).
- `town(x, y)` now places Brindlewick and `port(x, y)` places Gullwind. The land beyond the gates
  is built in the old coordinates, shifted `EAST_OX` columns east.
- **Fixed:** the south gate's signpost stood on the road.
- **Elevation** (playtest 2026-12-14: "the map is a bit too flat"):
  - The ground has a height per tile (`MapData.heights`). Rolling hills come from noise. They are
    gentle in the towns and the bog, bigger in the wilds and Mossgrove, biggest at Copperhill, and
    they sink into valleys along every river and coast.
  - The renderer lights slopes from the north-west, darkens the far sides and warms the high ground.
    It only shades; movement is unchanged.
  - **Cliffs** are a blocking tile (`c`) drawn as a rock face. **Harrow Edge** runs above
    Thistledown Farm, under the old lamp road, with two ways up (Gullwind columns 44–46 and 70–72).
    The Gullwind headland steps up behind the harbour.
  - **The Knoll**, a round hill on the lower river's south bank, has a walkers' cairn on top.

### 2.1 The new shape

- The mainland grows **56 columns to the west** (288 × 240 → **344 × 240**).
- Gullwind keeps its own layout and sits at the new west coast.
- Everything else moves 56 tiles east, unchanged among itself:
  - Brindlewick and the outskirts
  - the fence and the gates
  - the regions beyond
- Between the two lies **the lower river**:
  - The river now runs on west from Brindlewick and widens into a reedy estuary.
  - The estuary meets Gull Water, the inlet beside Gullwind.
  - The **River Road** follows its north bank: about 75 tiles of winding road from Gullwind's
    bridge to Brindlewick's west lane.
- Fifty-six is seven fog cells (8 tiles each), so explored fog moves over whole cells.

### 2.2 Along the River Road

Each place is a reason to slow down, and none of them is a chore.

| Place | What's there |
|---|---|
| **The Saltings** (by Gull Water) | Salt marsh and mudflats at the estuary. Samphire and sea lavender, herons and oystercatchers, crabs on the mud. A boardwalk over the wettest part. |
| **The Old Weir** | A stone weir across the river with an eel trap and a fishing spot (the river's existing fish), a willow, a bench, and a heron that always stands just out of reach. |
| **Thistledown Farm** (halfway) | A farmstead with a farmhouse, an orchard, beehives, a pigsty and a sheep field, hedged fields and a washing line. Farmer Hale and a sheepdog. Hale has a few lines and sells eggs and milk; quests come later. |
| **The wayside lamp** | A Lantern Order lamp on a post at the crossroads where a track leaves for the farm, with a milestone ("Gullwind 2 · Brindlewick 2") and a seat. |
| **Hedgerows** | Hawthorn and hazel hedges along the road and the fields, with gaps for gates, and flowers at their feet. |

A **carter** drives a cart and pony between the two towns along the road, stopping at the farm,
and says hello in passing. This is the first NPC that follows a route (§4.3). It's also the
groundwork for the hired post-horses planned for travel.

### 2.3 What moves with it

- **`data/maps/layout.ts`:**
  - Gullwind gets its own placement (`port(x, y)`), and `town(x, y)` gains the 56-column shift for
    Brindlewick.
  - `MAINLAND_W` becomes 344.
  - `MAINLAND_LAYOUT` becomes 3.
- **Saves.** `moveMainland` learns layout 2 → 3:
  - a player standing east of Gull Water moves 56 tiles east, and so does a gravestone there
  - the explored fog shifts 7 cells
  - anyone in Gullwind stays where they are
- **Quest places:**
  - the ferry landing (`FERRY_LANDING`)
  - Gullwind's signal posts, the scorched slate and the lighthouse
  - the quest markers that name Gullwind places
- **Lamp Roads.** The old coast road becomes 56 tiles longer:
  - It gets two more lamps.
  - The candle fuse (`FUSE_TICKS`, `LAMP_TICKS`) is tuned again so the run stays tense but fair.
  - The crossing stones stay at the inlet.
- **Signposts** say the new distances. Nell's bank chest in Gullwind stays, and is now worth having.
- **Docs.** The docs/08 layout diagram and *Places at a glance* table, and CLAUDE.md's
  mainland notes.

## 3. Plants

**Built 2026-12-14 (S11b).** What changed from the plan below:

- **No wild foxgloves.** A quest hides a foxglove among its herbs, and drifts of them everywhere would
  spoil the search. Rosebay willowherb (pink spires in clearings and at wood edges) takes their place.
- **Moss on stones** was already there: the boulders carry it.
- **The duck pond** waits for S11c, when the ducks come (§4.1).
- **Flower boxes under windows** were already drawn on the cottages (`buildings.ts`).

### 3.1 New scenery

All new scenery is drawn in code, with two to four variants each.

| Habitat | New plants |
|---|---|
| Riverbanks, ponds | Weeping willows, alders, bulrushes, yellow flag irises, water lilies on still water |
| Wood edges, copses | Hazel, hawthorn in blossom, elder, ferns and bracken, bluebells in the shade, moss on stones, old stumps |
| Meadows | Clumps of wildflowers (poppies, daisies, buttercups, cornflowers, foxgloves), clover, thistles, nettle patches |
| Shore and saltings | Marram grass on the dunes, sea thrift, samphire, sea lavender, driftwood, shells on the sand |
| Farmland | Hedgerows, an orchard of apple trees, a vegetable field in rows, hay bales, scarecrows |
| Town gardens | Vegetable plots, flower boxes under windows, climbing roses on cottage walls, herb pots, a duck pond in Brindlewick |

### 3.2 How plants are placed

- `decorate` (`data/maps/mainland.ts`) works out each tile's **habitat** from what's around it:
  - the distance to water, sand, woods, roads and buildings
  - the noise fields it already uses
- Each region's `FLORA` table becomes a table per habitat, with weights.
- Wildflowers grow in **drifts**: noise picks one kind per patch, so a meadow has a poppy corner
  and a daisy bank rather than confetti.
- Hedgerows are lines, laid along roads and field edges by the builder, not by noise.
- Blocking plants keep the free tile around them, as now. Flowers, ferns, clover and lilies don't
  block.
- Ground effects stay functions of world position, within the chunk margin
  ([docs/13](13-architecture.md), ground rendering).

**As built:**

- **Habitats** (`Habitat` in `mainland.ts`), checked in this order:
  - **shore:** within two tiles of salt water. That's the sea, the inlet and the estuary: water joined
    to the map's edge (`waterBodies`), broad, and not the river above the estuary.
  - **bank:** beside fresh water; a step back from it for alders and the odd willow.
  - **edge:** a little way out from a grove, where the grove noise is just under the woods' level.
  - **wayside:** within three tiles of a road.
  - **meadow:** everywhere else in the open.
  - **Still water** (ponds, pools, tarns and the lake: water not joined to the edge) grows lilies.
- **Small plants** are walkable patches, a little bigger than a tile and drawn centred, like the
  clumps. `PLANTS` lists them per habitat, with weights. Each region's `FLORA.plants` says how
  thickly each habitat flowers. Mossgrove, Copperhill and Fenwick have their own meadow lists:
  bluebells and willowherb, thistles, yellow flags.
- **Drifts:** each kind is chosen by the nearest of a scatter of seed points, about 12 tiles apart
  in meadows and 6 elsewhere. The patches it makes are irregular, with one kind in each.
- **Spacing:** a patch keeps a tile from every other object, and the small scatter keeps clear of
  patches. Two patches never stand side by side (`tests/maps.test.ts`).
- **Bushes:** at wood edges, hazel, hawthorn, elder, shrubs, old stumps and logs (`EDGE_BUSHES`).
  They block, and keep the free tile.
- **Gardens:**
  - vegetable beds (`veg_bed`, two tiles long) in rows at Thistledown Farm, in a plot across the
    lane from Wynne's and Yara's, and behind a Gullwind cottage
  - herb pots by doors
  - climbing roses on trellises between cottages
- **Drawing:** the renderer looks up only the tiles in view for objects, rather than walking the
  whole list. The mainland has about 6,500 objects now.
- **Benchmark** (`?bench=1`, phone size 844 × 390 at 2×, running across the meadows and the River
  Road): average 10.9–11.0 ms and p95 13.9–14.4 ms, against 10.7–10.8 ms and 14.1–14.2 ms before.
  No stalls either way.

## 4. Animals and town life

**Built 2026-12-14** (S11c, `tests/townlife.test.ts`). What changed from the plan is noted under
each part, in *As built*.

### 4.1 Critters

Critters are a new, light kind of creature: no combat, no drops, never saved, spawned by habitat.

| Where | Critters | Behaviour |
|---|---|---|
| Meadows | Rabbits, butterflies, bees by flowers and hives | Rabbits hop and bolt when you come near; butterflies drift; bees hover |
| Fields and farm | Sheep (a flock in a field), pigs, a sheepdog, loose hens | Graze and wander inside their pen; the dog trots after you a little way and goes home |
| Wood edges | Deer, squirrels, songbirds | Deer watch, then bound away; squirrels run up the nearest tree; birds fly off |
| Water | Ducks (some with ducklings), herons, frogs, dragonflies, fish that jump | Ducks swim and ducklings follow; herons stand in the shallows and fly off if you come close; a jumping fish leaves a ring of ripples |
| Shore | Gulls (as now), crabs, oystercatchers, seals on Gullwind's rocks | Crabs scuttle sideways; seals loll and bark |
| Towns | Cats (on steps, on walls), a dog in each town, pigeons in the market | Cats sleep and stretch; pigeons scatter when you walk through them |

- **Behaviours** are a short list, shared by all critters:
  - wander
  - graze
  - flee (run from the player)
  - fly off (leave and land somewhere else nearby)
  - swim (water tiles only)
  - perch
  - follow (a leader or the player)
- **Movement.** Critters move on the tick like everything else, and the renderer smooths it.
- **Ticking.** Only critters near the view tick. The rest wait.
- **Not targets.** Critters can't be attacked and aren't in the way: you walk through them, and
  they get out of your way. Tapping one gives its examine line.
- Hunting (rabbits and deer for meat and hides) is a later decision, not part of this pass.
- **Art.** Each critter has 2–3 frames per action in `sprites.ts`, the cozy chibi style at map
  size, without `light()`.
- **Budget.** At most about 40 critters active near the player. The ground benchmark (`?bench=1`)
  must not get slower.

*As built:*
- **Data:** `CRITTERS` (`data/critters.ts`) holds 18 kinds. Each sets its medium (land, water,
  air), range, chance to step, grazing, what scares it and how it reacts (flee, fly, hide), and
  whether it hovers, follows or calls.
- **Placement:** `placeCritters` (`mainland.ts`) puts them by habitat, with a tile of room round
  each, about 380 on the mainland.
  - Still water: ducks, with ducklings trailing behind, and dragonflies.
  - Flower patches: butterflies and bees.
  - The shore: crabs and oystercatchers. The banks: herons and frogs.
  - Wood edges: deer, robins and squirrels. Meadows: rabbits.
  - Placed by hand: the farm's flock, hens and bees at the hives; the pigs in Brindlewick's pen;
    pigeons in the market and on Gullwind's quay; seals on Gullwind's rocks; and a new **duck
    pond** with a bench, west of the wheat field.
- **Ticking:** `tickCritters` (`game/critters.ts`) ticks those within 22 tiles of the player, 40
  at most, after the NPCs. It uses its own random numbers (`Game.ambientRng`), so the game's
  rolls are the same with or without critters.
- **Behaviours:** perching is a squirrel's dash up the nearest tree (`hide`); songbirds and
  pigeons fly off and land elsewhere. A critter on the player's tile steps aside.
- **Examine:** in the long-press menu, so a tap on a critter's tile still walks there.
- **Drawing:** a smooth step; fliers rise off their shadow and settle again; hoverers bob;
  swimmers sit in the water with no shadow. Rabbits hop and fleeing deer bound.
- **Fish that jump** are a renderer effect: now and then a fish leaps from open water in view and
  drops back in a ring of ripples. They are never in the game state.
- **Not built:** the sheepdog trotting after you, and cats stretching. The dogs and cats stay the
  creature NPCs they were.

### 4.2 Things that move

- **Smoke** curls from the chimneys of lived-in houses and from the forge. It drifts with the wind
  that already sways the grass.
- **Washing** on lines flaps, and the windmill's sails keep turning.
- **Petals and leaves** drift from blossom trees and willows now and then.

*As built:* the windmill turns its sails (8 frames a quarter turn) and washing flaps in uneven
gusts (`ANIMATED` and `animatedScenery` in `sprites.ts`). Each one keeps its own phase. Cherry trees
drop petals and willows drop leaves (`DRIFTERS`, `drawDrift` in `renderer.ts`). Smoke was already
there.

### 4.3 Townsfolk with something to do

- **Routines.** Named townsfolk follow a slow routine, about 12 minutes round:
  - work at their stall or bench
  - a walk to the well or the market
  - the tavern
  - home
  The dockhands carry crates along the quay, and Bess's helper carts flour sacks to the baker.
- **Speech bubbles.** Now and then a townsperson says a short line in a bubble ("Fresh bread!",
  "Mind the nets"). This is the bubble the bosses already use, with a few lines per person.
- **Routes.** NPCs can follow a route of points (the carter, a fisher going down to the weir). The
  route is data in `data/maps`, and the NPC goes back to it if pushed off.
- **Quest NPCs** stay where their quests expect them, unless a quest says otherwise.

*As built:*
- **Routes:** `m.walker(npc, stops)` (`builder.ts`) spawns an NPC with a routine. Each stop is a
  place, a wait in ticks and what's carried on the way there (`crate`, `sack`), drawn in their
  arms.
- **Following a route:** `followRoute` (`game.ts`) finds the way once a leg. A walker steps round
  whoever is in the way with a short search, finds the way again if pushed off it, and mills about
  a stop while waiting. Talking to them stops them, as before.
- **Who walks:**
  - Brindlewick's six villagers: market, well, the Goose, the cottages and lanes.
  - Two of Gullwind's dockhands carry crates up and down the quay.
  - New: Bess's **miller's lad** carries flour from the mill to the baker's stall.
  - New: **Carter Hamm** works the River Road between the bridge and Brindlewick's west gate.
  - New: **Old Wenlock** walks down from the farm to fish the weir.
- **Speech bubbles:** `NpcDef.chatter`, set in `CHATTER` (`data/npcs.ts`). One bubble at a time,
  within 7 tiles of the player. Bubbles stay out of the chat log.

### 4.4 The minimap is a clean chart

Added at the player's request. The minimap shows where things are, not the painted ground:
- **Ground:** flat colours per tile for water (with a lighter rim by the shore), grass, sand,
  roads (with darker edges), stone, fences, hedges and walls.
- **Trees:** round canopy dots, with pines darker.
- **Buildings:** crisp outlined rectangles in their roof colour, with a ridge line and a door
  notch.
- **Left out:** small scenery and the ground painting's detail.

It's drawn by `minimapChart` (`layers/minimap.ts`). The full-screen world map uses the same chart and the same outlined buildings (`drawChartBuildings`), crisp when zoomed in, smoothed when shrunk; since S15 there is no painted map image.

## 5. Fixes and conveniences in this session

**Built 2026-12-14**, ahead of the rest of S11 (`tests/conveniences.test.ts`).

### 5.1 Making things with a full bag

- **What happens.** Smelting a bronze bar fails with "Your inventory is too full" when every slot
  is taken. Yet the copper and tin it uses free two slots for the one bar.
- **The cause.** The make step (`processPlayer`, the `make` activity in `game/game.ts`) checks for
  room *before* it takes the ingredients out.
- **The fix.** Count the slots the ingredients free before checking for room, the same way for
  every recipe: smelting, smithing, fletching, crafting, cooking.
- **Test.** With a full bag holding copper and tin, a bronze bar is made. It's still refused when
  the output can't fit even after the inputs are gone.

### 5.2 Choosing what to cook

- **Now.** *Cook* on a range quietly picks the first raw food you can cook. With shrimp and
  sardines in the bag, you can't choose the sardines, short of using one on the range, which
  nothing tells you about.
- **Change:**
  - With more than one kind of raw food in the bag, *Cook* opens the same *What would you like
    to make?* choice the anvil uses: each food with its icon, the count you have and its level.
  - The range remembers your last choice for the next *Cook*.
  - Using a raw food on the range still cooks that food at once.
- **Also:** the long-press menu on a range lists *Cook <food>* for each kind you carry.

### 5.3 Dropping all junk

- **Now.** Items marked as junk sell in one tap at a shop (*Sell junk*), but away from a shop the
  only way to clear them is one at a time.
- **Change:** the long-press menu of any junk item gets *Drop all junk (N)*. It drops every junk
  item in the bag at once, onto your tile, where it vanishes on the usual timer.
- **No prompt.** Junk is junk by your own choice, and the menu says how many.

### 5.4 Withdrawing as a bundle

- **Now.** The bank only hands out single items. Fifty sardines take fifty slots, so selling a
  bank's worth of anything means many trips.
- **Change:**
  - The bank gets a **Bundle** switch beside *Take 1 · 5 · 10 · All*.
  - With it on, items come out as a **bundle**: one stacking slot, shown with a twine-tied icon
    over the item.
  - **Bundles can be:** sold in shops (at the item's price, to any shop that buys the item),
    given back to the bank (they become items again), and examined.
  - **Bundles can't be:** eaten, worn or used.
  - Stackable items (coins, arrows, glyphs) ignore the switch.
- The switch is remembered (`hollowmere.bank.bundle`, a UI preference).
- **Save.** A bundle is the item id with a `bundle` mark on the stack. Old saves need nothing.

## 6. Build order

S11 is split into three sittings. Each is playable and committed before the next:

1. **S11a: Gullwind moved and the River Road** (§2). **Built 2026-12-14.** This goes first: it's the riskiest (map layout,
   save migration, quest places), and the rest builds on the new ground.
2. **S11b: Plants by habitat** (§3). **Built 2026-12-14.**
3. **S11c: Critters and town life** (§4). **Built 2026-12-14**, with the minimap chart (§4.4).

The fixes in §5 were built first, on their own.

## 7. Tests

- **Reachable on foot.** A path exists from the ferry landing to Brindlewick's bank, and from the
  bank to every gate. The road walk is between 60 and 100 tiles.
- **Placement:**
  - no blocking scenery on a road, a door or an NPC's spawn
  - the free tile is kept around blocking objects
  - critters spawn only in their habitat
- **Save migration (`moveMainland` 2 → 3):**
  - positions in Gullwind stay
  - positions east of Gull Water move 56 tiles
  - fog moves 7 cells
  - a layout 1 save goes through both steps
- **Quests.** Every quest place that moved is still where its quest expects it (the `town` / `port`
  helpers), and *Lamp Roads* can be finished with the new fuse at a normal walking pace.
- **Ground.** The ground chunks still match a whole-map paint (`tests/ground.test.ts`).
- **The fixes and conveniences in §5:**
  - the full-bag making fix
  - the cooking choice (two kinds of raw fish give a choice, and the last choice is remembered)
  - *Drop all junk* (drops only junk, and every piece of it)
  - bundles (they withdraw, stack, sell at the item's price, go back to the bank, and can't be
    eaten)

## 8. Done when

- Walking from the ferry to Brindlewick takes about 45 seconds, past the saltings, the weir and the
  farm, and it's somewhere you'd stop.
- **Every habitat looks different.** Standing anywhere inside the fence, you can tell from what
  grows and what moves whether you're by water, in a meadow, at a wood's edge, on a farm or in a
  garden.
- **Both towns feel lived in.** Smoke, washing, animals, and people walking somewhere and saying
  something.
- Old saves load into the right place, with their fog.
- A full bag no longer stops smelting or smithing. You choose what to cook, junk drops in one
  tap, and a bank's worth of fish comes out in one slot as a bundle.
- Phone frame times are no worse than before (`?bench=1` on the test field and on the River Road).

## 6. A wider mainland (asked for 2026-12-15, planned for S12d)

- **A realistic distance.** A port and an inland market town would not sit a short stroll apart.
  The River Road becomes a real journey: about three minutes' walk (roughly 250–300 tiles, two
  to three times today's gap). `EAST_OX` grows (a multiple of 8), layout 4 with a `moveMainland` step.
  - The way is broken up so it isn't empty walking: a ford and a toll bridge, a coaching inn
    halfway, a hamlet with a smithy, milestones; a carter's cart (paid) and a waystone come later.
- **Brindlewick grows** into a proper walled market town, about twice its size: a market square
  with stalls, a church and churchyard, a mill on a leat, a tannery and dyers' lane by the river,
  more streets and houses. Still walled, gates guarded (docs/11).
- **The world map is cleaner.** Towns are named; everything else is a symbol only (shops, banks,
  altars, dungeons, quest starts, waystones), explained in a **key** beside the map. No other text.
- **The land fills with the quests.** The new country is not dead space: each stretch is set aside
  for planned quests, Slaying spots and gathering (listed in §1b's backlog as they're designed), and
  fills in as those quests are built. Until then it carries scenery, critters and travellers only.

