# Phase 1 · S11 · Group sprites, chibi animals, Grisk animated, fair boss strikes

2026-12-14 · [Phase 1 log](devlog.md)

### Group sprites for props that stand together

- **Asked:** props close together should be one combined image. Three barrels or crates on
  neighbouring tiles look oddly spaced.
- **Changed:**
  - Three group sprites: `barrels` (three huddled together), `crates` (two with one stacked on
    top) and `goods` (crates, a keg and a sack). Each is an object that blocks one tile.
  - Every pair of barrels or crates on neighbouring tiles is now one group sprite:
    - Brindlewick: the Goose's kitchen, two shop back rooms and the market cart's load
    - Gullwind: interiors, the dock yard (two goods piles) and the quay
    - the Saltmarrow storehouse
    - the kitchen cellar
    - the Sewers
  - The farm keeps one firewood stack.
- **Rule:** docs/11 §1.3 ("groups are one image"), with a checklist item, plus CLAUDE.md and
  memory.
- **Tests:** `npm run check` passes (239 tests).
- **Screenshots:** the market square, Gullwind's dock yard and the Sewers.
- **Files:**
  - src/render/sprites.ts
  - src/data/objects.ts
  - src/data/maps/brindlewick.ts, cellar.ts, sewers.ts, mainland.ts, saltmarrow.ts
  - docs/11-world-building.md, CLAUDE.md
- **Audit:** [audit-s11-town-life.md](audit-s11-town-life.md), second addendum

### Everything that stands together is one image

- **Asked:** merge all neighbouring map objects that can't be interacted with into combined
  assets.
- **Found:** a test build listed every pair of neighbouring objects. Nearly all were the wild
  scatter on the mainland:
  - long grass beside long grass (609 pairs)
  - pebbles beside pebbles (363)
  - mixes of the two with toadstools, and with boulders, shrubs, reeds and logs
  - indoors, pews, back bars and shelves in twos
- **Scatter** (`gatherClutter`, mainland.ts, after `decorate`):
  - A boulder, shrub, reed bed or log takes the long grass, pebbles and toadstools around it in
    at its foot (`boulder+gp` and so on, drawn by `withFoot`).
  - The rest gather into clumps a little bigger than a tile, at least a tile apart: `clump_g`,
    `clump_p`, `clump_m` and the mixes, with mixed ones named "Undergrowth".
  - Clumps are flat and drawn centred on their tile (`ObjectDef.centre`).
  - 753 groups replace the pairs.
- **Furniture:**
  - Long pews (the chapel's four pairs), long back bars (the Goose and the Salt & Lantern) and
    a two-bay shelf unit (the general store).
  - They are laid with `m.wide`: the piece, plus a `_part` with no sprite on the next tile. The
    renderer centres a `wide` sprite on its run.
- **Left alone on purpose** (docs/11):
  - interactable things (trees, wheat, bushes, fishing spots)
  - different furniture against a wall (a bed by the fire, a stool by a table)
  - flower beds
  - double gates
  - sewer water
  - Gullwind's shelf beside a barrel
- **Test:** `tests/maps.test.ts` checks every map for single pieces of a kind side by side.
- **Docs:** docs/11 §1.3 and its checklist, and CLAUDE.md.
- **Tests:** `npm run check` passes (243 tests).
- **Screenshots:**
  - the chapel's long pews
  - a Copperhill slope of grass-and-pebble clumps
  - the woods
- **Files:**
  - src/data/maps/mainland.ts, builder.ts, brindlewick.ts
  - src/data/objects.ts
  - src/render/sprites.ts, renderer.ts
  - tests/maps.test.ts
  - docs/11-world-building.md, CLAUDE.md
- **Audit:** [audit-s11-town-life.md](audit-s11-town-life.md), third addendum

### Chibi animals: two legs standing, proportioned like the people

- **Asked:** the animals looked odd. When standing, show two legs instead of four, and give them
  the same proportions as the people.
- **Changed** (`sprites.ts`):
  - The dog, goat, cow and horses are redrawn chibi style: a bigger head (about as tall as the
    body), a rounder, shorter body and short, thick legs.
  - Their eyes are bigger, with a highlight (`eye`), like the people's.
  - `legs4` draws the legs:
    - Standing, the near front and back legs hide the far ones, so two show.
    - Walking, the near legs swing and the far pair steps out behind them, a shade darker.
  - The horse shrinks from 26 × 22 to 22 × 21, with a shorter, thicker neck. Its forelock sits
    between the ears, and its tether rope is a lighter tan.
  - The cats get the same big heads and eyes.
  - The chicken, gull, rat, frog and Grisk already stood on two feet and are unchanged.
- **Dev:** `?sprites=creatures` (`&kinds=` to pick some) lays out every creature standing and
  stepping, beside the player for scale.
- **Docs:** CLAUDE.md (art pipeline and the URL table), and memory.
- **Tests:** `npm run check` passes.
- **Screenshots:** the creature sheet, and the horses by the Goose.
- **Files:** src/render/sprites.ts, src/main.ts, CLAUDE.md
- **Audit:** [audit-s11-town-life.md](audit-s11-town-life.md), fourth addendum

### Chibi chicken and gull

- **Asked:** the chicken still looked odd.
- **Changed** (`sprites.ts`):
  - The chicken is redrawn chibi style: a big round head straight on a plump body, a big eye
    (`eye`), a neat three-bump comb, a small beak and wattle, a rounded tail tuft, and short legs
    with little feet.
  - The gull had the same small head and long legs, so it gets the same treatment: a bigger
    head and eye, a rounder body and shorter legs. It still flaps its wing up when walking.
- **Tests:** `npm run check` passes.
- **Screenshots:** `?sprites=creatures&kinds=chicken,gull`
- **Files:** src/render/sprites.ts
- **Audit:** [audit-s11-town-life.md](audit-s11-town-life.md), fifth addendum

### A bigger, more detailed boss

- **Asked** (mid-turn): do the boss as well. It should be more impressive, and boss sprites
  should be more detailed and bigger.
- **Changed:**
  - Rat-King Grisk is redrawn at 36 × 32 (from 24 × 20), about two tiles wide. The sprite now
    has:
    - a huge hunched body with shaggy, uneven fur and a pale belly
    - a tattered crimson cape with folds, a gold-trimmed collar and a badly sewn patch
    - a long scaly tail
    - a scarred brow and a gleaming yellow eye
    - a bitten ear and long yellow teeth
    - a bent drain-cover crown with gold-painted points and a bottle-glass gem
    - a bent iron fork carried as a sceptre in a clawed paw
  - Walking, its tail sways, its cape hem stirs and its feet step.
  - Overhead, the health bar, the wind-up and dazed cues and the speech bubble rise with a tall
    sprite (`headroom`, from `creatureSize`).
  - A creature's shadow is as wide as its sprite.
- **Dev:** `?sprites=creatures` sizes its columns to the biggest creature shown.
- **Rule:** boss sprites are big and detailed, in CLAUDE.md (Bosses) and memory.
- **Tests:** `npm run check` passes. The fight simulator is unchanged, since this is art only.
- **Screenshots:**
  - the creature sheet
  - Grisk dazed mid-fight in the Sewers, with the health bar above the crown
- **Files:** src/render/sprites.ts, renderer.ts, src/main.ts, CLAUDE.md
- **Audit:** [audit-s11-town-life.md](audit-s11-town-life.md), sixth addendum

### Grisk's attacks animated; art and animation rules for the whole game

- **Asked:**
  1. Give the boss's attacks animations as well.
  2. Make these guideline rules for the full game.
- **Boss data:**
  - Every `BossAttack` now has `anim` (required): its wind-up pose, its strike pose, and an
    impact on the struck tiles.
  - Grisk's *slam* is `raise` → `slam`, impact `quake`.
  - His *gnash* is `rear` → `bite`, impact `chomp`.
  - `bossTick` records the special that lands (`BossState.struck`) and when adds are called
    (`calledAt`). Both are for the renderer only and are not saved.
- **Grisk is drawn as a rig** (`drawRatKing(p, f, pose)`, 36 × 36 with 4 rows to rear into,
  `CREATURE_TOP`). The head, shoulders, paws, sceptre and tail move per pose, with mouth and eye
  states:
  - `raise`: tail curled high, quivering
  - `slam`: tail brought over his head onto the ground in front, dust flying
  - `rear`: reared up, claws out, sceptre raised over the shoulder, jaws chattering
  - `bite` / `melee`: jaws wide, lunging
  - `call`: sceptre held high, squealing
  - `dazed`: slumped, eyes swirling, crown knocked askew
- **Renderer:**
  - `bossPose` picks the pose:
    - the wind-up pose (quivering) for the whole wind-up
    - the strike pose for about 1.5 ticks
    - `dazed` while stunned
    - `call` after a summon
    - `melee` on an ordinary blow
  - `drawImpact` draws the landing:
    - `quake`: a shock ring, cracks and thrown dust, plus a short screen shake (`quake`)
    - `chomp`: two rows of teeth snapping shut over each struck tile, with snap lines
- **Dev:**
  - `?sprites=creatures&kinds=rat_king&poses=…` shows a boss's poses in both frames.
  - The console gains `boss land <attack>` (a landing frozen for screenshots) and `boss call`.
- **Rules:**
  - New docs/12-art-and-animation.md covers:
    - chibi proportions for everything, with two legs standing and four walking
    - big, detailed bosses
    - every attack animated (a wind-up pose, a strike pose and an impact), plus `melee`,
      `call` and `dazed`
    - readable motion
    - a checklist for each new creature or boss
  - It is linked from docs/00 and CLAUDE.md (the working rules and the Bosses notes), and saved
    in memory.
- **Tests:** `npm run check` passes. The fight simulator is unchanged, since the poses only
  change the drawing.
- **Screenshots:**
  - the pose sheet
  - in the Sewers: the slam wind-up and landing, and the gnash landing
- **Files:**
  - src/data/npcs.ts
  - src/game/entities.ts, game.ts, debug.ts
  - src/render/sprites.ts, renderer.ts
  - src/main.ts
  - docs/12-art-and-animation.md (new), docs/00-overview.md
  - CLAUDE.md
- **Audit:** [audit-s11-town-life.md](audit-s11-town-life.md), seventh addendum

### Grisk stands upright

- **Asked:**
  - Does Grisk have two sets of paws and another arm? Maybe he should be standing.
  - Are the paws at the bottom his feet?
- **Found:** yes. He was on all fours (four feet on the ground) with a fifth limb holding the
  sceptre, and a sixth when he reared.
- **Changed** (`drawRatKing`): he now stands upright like a king.
  - **Body:**
    - two big hind feet, the far one darker behind, under a haunch
    - an upright pear-shaped body with a pale belly
    - the cape hanging from gold-trimmed shoulders down his back
    - the tail trailing on the ground behind him
  - **Arms:**
    - The near arm holds the sceptre.
    - The far arm stays hidden behind him, and only reaches out, claws first, when he rears.
  - **Poses:** all of them work on the new body.
    - `raise`: the tail curls up high behind him.
    - `slam`: it comes over his head onto the ground in front.
    - `rear`: he rises onto his toes with the sceptre planted and his far paw clawing.
    - `bite`: he lunges with the sceptre forward.
    - `call`: he thrusts the sceptre skyward behind his head.
    - `dazed`: he slumps with the crown askew.
  - `CREATURE_TOP` is now 1, so the health bar sits just above the crown.
- **Rule:** docs/12 §1.2 "the anatomy adds up": count the limbs in every pose, and a creature
  that holds something stands upright. Also on the checklist, in CLAUDE.md and in memory.
- **Tests:** `npm run check` passes.
- **Screenshots:**
  - the pose sheet
  - in the Sewers: dazed, and the slam landing
- **Files:** src/render/sprites.ts, docs/12-art-and-animation.md, CLAUDE.md
- **Audit:** [audit-s11-town-life.md](audit-s11-town-life.md), eighth addendum

### Fair boss strikes; the XP bar clears the boss bar and is smaller on phones

- **Asked:**
  1. The XP bar covers Grisk's health bar, and is too big on mobile in general.
  2. The specials' hit detection feels odd: sometimes you stand on the tile when it fills and
     aren't hit, and sometimes you're hit when you shouldn't be.
- **Cause of the odd hits:**
  - On the landing tick, the player's move was processed first, and the strike then tested the
    tile the player was moving *to*.
  - On screen, at the moment the fill completes, the walk animation is only starting from the
    old tile.
  - So what was tested was one step ahead of what was seen:
    - A step queued just before the landing escaped a hit you could see land.
    - A step onto a marked tile was hit before it showed.
- **Fix** (`bossTick`):
  - The strike tests `p.px`, `p.py`: the tile held at the end of the tick before, which is what
    the screen shows as the fill completes.
  - A step taken the tick before is in time; a step still being walked is too late.
  - The simulator's skilled bot now steps out one tick earlier. It still wins over 95%.
  - A new test in `sewers.test.ts` checks both timings.
- **Top of the screen in a fight:**
  - The UI sets `#ui.bossfight` while a boss fight is on. The XP bar then sits under the boss
    bar, and XP drops move down with it.
  - The boss has no small health bar overhead; the top bar shows it.
  - Its overhead cues (MOVE!, HIT!, dazed, its speech) stay below both bars when it stands near
    the top of the view.
- **Phone XP bar:** a slim strip, 190 px wide instead of 220, with a 15 px icon, smaller text
  and a 4 px bar.
- **Rules:** docs/12 §1.4 (a hit is judged on what the screen showed; the top of the screen
  stays clear in a fight) and CLAUDE.md (Bosses).
- **Tests:** `npm run check` passes (244 tests).
- **Screenshots:**
  - phone and desktop in the slam wind-up, with the XP bar showing
  - phone XP bar outside a fight
- **Files:**
  - src/game/game.ts, bossSim.ts
  - src/render/renderer.ts
  - src/ui/ui.ts, style.css
  - tests/sewers.test.ts
  - docs/12-art-and-animation.md, CLAUDE.md
- **Audit:** [audit-s11-town-life.md](audit-s11-town-life.md), ninth addendum

### Tick dodging back, made readable; true and next tiles in boss fights

- **Asked:** bring tick dodging back, since it's part of this kind of game. Add a highlight on
  the current tile and the tile being moved to, but only in boss fights; elsewhere it's
  overkill.
- **Rule** (back to the original):
  - The strike tests the player's tile after their move on the landing tick (`p.x`, `p.y`;
    the player moves before the boss acts).
  - A step off on the landing tick dodges. A step onto a marked tile on that tick is hit.
  - The simulator's skilled bot again tick-dodges the gnash, swinging until the tick it lands.
- **Making it readable:**
  - **Telegraph** (`drawTelegraphs`): it fills over the wind-up minus one tick, so it completes
    a tick before the landing. That last tick, the dodge window, shows solid red with
    cream-white edges pulsing twice as fast.
  - **Impact:** it appears on the landing tick as before, which is when a tick dodge begins to
    walk away.
  - **True and next tiles** (`drawTrueTiles`), only while a boss fight is on:
    - a cream outline on the tile the game has the player on now
    - gold corner brackets on the tile the next tick will move them to
  - `Game.nextTile()` predicts that tile without moving the player, matching `processPlayer`:
    - a held or tapped direction, with diagonal sliding
    - or the path
    - two steps at a run
    - none while stunned
- **Console:** `boss <attack> last` starts a wind-up already in its last tick (for screenshots of
  the dodge window).
- **Tests:** `sewers.test.ts` covers four cases:
  - standing on a marked tile is hit
  - stepping off early dodges
  - stepping off on the landing tick dodges
  - stepping onto a marked tile on the landing tick is hit, with `nextTile` showing that step
- **Docs:** docs/12 §1.4 and CLAUDE.md (Bosses, console).
- **Checks:** `npm run check` passes.
- **Screenshots:**
  - desktop during the wind-up, with both markers
  - phone in the dodge window
- **Files:**
  - src/game/game.ts, bossSim.ts, debug.ts
  - src/render/renderer.ts
  - tests/sewers.test.ts
  - docs/12-art-and-animation.md, CLAUDE.md
- **Audit:** [audit-s11-town-life.md](audit-s11-town-life.md), tenth addendum
