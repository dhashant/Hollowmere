# Art and animation rules

These rules apply to **every sprite and every fight in the game**, drawn now or later: people,
animals, monsters, bosses and props. They collect the playtest feedback on how things look and
move, so it never has to be given twice. A session that adds a creature, a boss or a new kind of
prop works through the checklist in §3, and its audit checks it.

The look as a whole (storybook, Ghibli-like mood, soft outlines, everything drawn in code) is in
[docs/13](13-architecture.md)'s art pipeline and docs/04. Where things go on the map is in
[docs/11](11-world-building.md).

---

## 1. The rules

### 1.1 One family of proportions

- **Everything on the map is chibi.** People have a big round head, a small body and stubby legs.
  Animals and monsters follow the same proportions:
  - a head about as tall as the body
  - a round, short body
  - short, thick legs
  - big eyes with a highlight
- **Side on, four legs show only while walking.** A standing four-legged animal shows two legs:
  the near front and back legs hide the far ones. Walking, the near legs swing and the far pair
  steps out behind them, a shade darker.
- **Birds** stand on two short legs with small feet. Their head sits straight on a plump body,
  with no long neck or legs.
- **Detail lives in the portrait.** Map sprites stay simple and readable at a glance. Dialogue
  portraits carry the faces.

### 1.2 Bosses are big and detailed

- **Bigger than anything around them.** A boss sprite is at least two tiles wide, and taller than
  a person. Grisk is 36 × 36 and stands on the bottom row; `CREATURE_TOP` says how many rows are
  empty above his crown, so the health bar sits just above it.
- **Far more detailed than an ordinary creature:**
  - a costume that says who they are (a cape, a crown)
  - something carried (a sceptre)
  - scars and marks
  - texture (shaggy fur, folds)
  - a face that reads at a glance (a gleaming eye, teeth)
- **The anatomy adds up.** Count the limbs in every pose: no extra arms or spare pairs of feet.
  - A creature that carries or wields something (a sceptre, a weapon) stands upright on its hind
    legs, like Grisk, so its forepaws are free to hold it.
  - On all fours it has four feet and no extra arm.
  - A far limb hides behind the body until a pose needs it.
- **Overhead cues rise with the sprite.** The health bar, wind-up cues and speech bubble sit
  above the boss's head, never over its face.

### 1.3 Every attack is animated

A boss fight is read from the boss's body as much as from the red tiles. Each special
(`BossAttack.anim`) has three parts:

- **Wind-up pose:** held, and quivering, for the whole wind-up. It shows what is coming: Grisk
  raises his tail high before a slam, and rears up gnashing before a bite. The pose matches the
  wind-up line in chat.
- **Strike pose:** shown as the blow lands, for about a tick and a half. Grisk's tail comes down
  over his head, or he lunges with his jaws wide.
- **Impact on the struck tiles:** `quake` for heavy blows (a shock ring, dust, cracks and a short
  screen shake) or `chomp` for bites (jaws snapping shut).
  - A new kind of attack adds a new impact. It is never left as a plain hit.

Every boss sprite also draws three poses that aren't tied to one attack:

- **`melee`:** its ordinary blow.
- **`call`:** when it summons adds.
- **`dazed`:** after an interrupted wind-up. It slumps, its eyes swirl and its gear sits askew.

A boss is drawn as a little rig: offsets for the head, shoulders, paws and tail, plus a few mouth
and eye states. A new pose moves those same parts rather than redrawing the boss.

### 1.4 Motion stays readable

- **Tick dodging is part of the skill, and the screen shows it.** The player moves before the
  boss acts, so a special hits whoever stands on its tiles *after* their move on the landing
  tick.
  - A step off on the very tick it lands still dodges it.
  - A step onto a marked tile on that tick is hit.
  - To make that readable:
    - The telegraph fills a tick early. Its last tick, the dodge window, shows solid red with
      bright, fast-pulsing edges.
    - The impact appears on the landing tick, as a tick dodge starts walking away.
    - In boss fights only, the player's true tile is outlined in cream and the tile the next tick
      moves them to gets gold corner brackets (`drawTrueTiles`, `Game.nextTile`). Elsewhere
      they'd be clutter.
  - Any new timed attack follows the same rule.
- **The top of the screen stays clear in a fight.**
  - The boss's health is the bar across the top, with no second bar overhead.
  - The XP bar moves below it (`#ui.bossfight`).
  - Overhead cues stay below both.
- Wind-up poses are held long enough to dodge, and match the telegraph.
- Screen shake is short (under half a tick) and small (a couple of pixels). It is for heavy
  impacts only.
- Effects use the palette's tones and crisp shapes, so they match the sprites.

### 1.5 Things that stand together are one image

See [docs/11 §1.3](11-world-building.md). Groups of barrels, crates, scatter and furniture are
one group sprite or one long piece, never single pieces side by side.

### 1.6 Every item looks like itself (asked for 2026-12-15, planned)

Herring and sardine icons are the same fish today. Items of one kind must tell apart at a glance,
by **silhouette first**, then colour and markings, never by colour alone:
- Fish: each species its own shape and marks (sardine small and slim with a spotted silver flank,
  herring deeper-bodied blue-green back, trout speckled with a pink band, salmon hooked jaw, pike
  long with a duck-bill snout, eel a ribbon, and so on).
- The same goes for ores and bars, logs, herbs, hides, bones and potions: every tier or species
  its own shape or mark, not a recolour.
- **Planned pass:** a contact sheet of every icon (a test page drawing all of them in a grid),
  look-alikes listed, each redrawn; then a check that no two items in a family share a silhouette.
- A new item from now on gets an icon that passes this rule.

---

## 2. Where each rule is built

| Rule | Code |
|---|---|
| Chibi people | `drawSprite` (`render/characters.ts`), 16 × 21 |
| Chibi animals, legs | `legs4` and `eye` (`render/sprites.ts`), the `draw*` creature functions |
| Creature sizes | `CREATURE_SIZE`, `CREATURE_TOP`, `creatureSize` and `creatureTop` (`sprites.ts`) |
| Boss rig and poses | `drawRatKing(p, f, pose)` (`sprites.ts`), `creature(kind, facing, frame, pose)` |
| Attack animations | `BossAttack.anim` (`data/npcs.ts`); `BossState.struck` and `calledAt` (`game/entities.ts`, set in `bossTick`) |
| Choosing a pose | `bossPose` (`render/renderer.ts`) |
| Impacts and shake | `drawImpact` and `quake` (`renderer.ts`) |
| Overhead cues | `headroom` (`renderer.ts`) |
| Critters | `draw*` functions and `CREATURES` (`sprites.ts`); `drawCritter` (`renderer.ts`): lift, bob, shadow, poses `fly`, `swim`, `graze`, `sit`, `hop`, `bound` |
| Carried loads | `carried` (`sprites.ts`), drawn in `drawNpc` (in front, or behind when walking away) |
| Previews | `?sprites=creatures` (`&kinds=…`, `&poses=…`); console `boss <attack>`, `boss land <attack>`, `boss call`, `boss daze` |

---

## 3. Checklist for a new creature or boss

- [ ] It is chibi: a big head, a round body, short legs and big eyes, beside a person on
      `?sprites=creatures`.
- [ ] A four-legged creature standing shows two legs; walking shows four (`legs4`).
- [ ] Its limbs add up in every pose. If it holds something, it stands upright.
- [ ] For a boss:
  - [ ] It is at least two tiles wide and detailed per §1.2.
  - [ ] Its health bar and cues clear its head.
- [ ] Every boss attack has `anim`:
  - [ ] a wind-up pose that shows what's coming
  - [ ] a strike pose
  - [ ] an impact
- [ ] The boss draws `melee`, `call` and `dazed`.
- [ ] For a critter:
  - [ ] It has a pose for each thing it does (a flier's `fly`, a swimmer's `swim`, a grazer's
        `graze`), and two frames to move in.
  - [ ] A flier or hoverer reads off the ground: its shadow stays down while it rises.
  - [ ] Every pose is checked on `?sprites=creatures`, beside a person.
- [ ] Screenshots:
  - the pose sheet (`?sprites=creatures&kinds=<id>&poses=…`)
  - each wind-up (`boss <attack>`) and landing (`boss land <attack>`) in the fight's room
