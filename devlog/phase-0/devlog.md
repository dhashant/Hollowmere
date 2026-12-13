# Phase 0 · Engine foundation — developer log

2026-12-13 · Committed as `7ab2831`. Times are local (AEDT, UTC+11). [Back to the index](../README.md).

### 08:33 · Engine and test island
**Done:**
- **World and controls:**
  - Tick loop (0.6 s), tile world, A* pathfinding.
  - Tap or click to walk; long-press or right-click for all options.
- **Skills:** Woodcutting, Mining, Fishing, Cooking, and Devotion (offering bones at a shrine).
- **Combat:** rats, chickens and goblins, with hit splats, drops and combat styles.
- **Death:** you keep your 3 most valuable items; the rest go into a gravestone that lasts 20 minutes.
- **Systems:** bank, equipment shown on the character, prologue quest *Washed Ashore* with branching
  dialogue, autosave (also on iOS backgrounding), service worker.
- **Tests:** headless gameplay tests (18). They caught and fixed a bug where objects couldn't be used
  from a diagonal tile.
- Files: all of `src/`, `tests/`, `public/`, `README.md`.

### 08:34 · Windows setup note
Explained the PowerShell execution-policy error for `npm` (use `npm.cmd`, or set `RemoteSigned`).
No code change.

### 08:38 · Phone layout
**Request:** the UI overlaps and is too large on phone.

**Done:**
- **Phone layout:**
  - Minimap and orbs top-left; a slim tab column on the right with a full-height panel beside it.
  - Dialogue and bank sit left of the panel. The camera re-centres when the panel is open.
  - Sizes scale with screen height, and the notch and home-indicator areas are respected.
- **Dev tools:** `talk` and `bank` console commands, `?tab=` URL parameter.
- Files: `style.css`, `ui.ts`, `renderer.ts`, `debug.ts`.

### 08:41 · Skills, quest log, art, doors, joystick
**Request:** only 14 skills visible; the quest UI is poor; make the art 1980s anime; buildings need
doors; add a see-through joystick.

**Done:**
- **Skills:** all 22 skills listed.
  - Newly trainable: Foraging (bushes), Thieving (pickpocketing, with a stun on failure) and Agility
    (stepping stones).
  - The rest are marked "later phase".
- **Quest Log:** Renown, cards with status and difficulty, and a journal showing steps and rewards.
- **Art:** 1980s anime look (later replaced, see 09:12). Typewriter dialogue with portraits.
- **Doors:** every building has a door that opens when someone stands next to it.
- **Controls:**
  - Translucent joystick plus a context action button.
  - WASD / arrow keys and E / F on desktop. On/off switch in Settings.
- Tests: 23.

### 09:12 · Ghibli art direction
**Request:** a Studio Ghibli feel; the dialogue font jumps in size; side-view heads look odd; the
weapon points at the body; terrain doesn't blend.

**Done:**
- **New palette:** layered greens, turquoise shallows, cream sand.
- **Outlines:** soft, tinted from the neighbouring colour instead of navy ink.
- **Atmosphere:** drifting cloud shadows and a warm tint.
- **UI:** cream paper panels.
- **Font fix:** iOS text auto-resizing turned off. Untyped dialogue text is laid out invisibly, so
  lines don't reflow while typing.
- **Characters:** side profile redrawn. Weapons point away from the body in all four directions.
- **Terrain:** per-pixel blended edges between beach, grass, path and water, with wet sand and foam.
- **Dev tools:** `wear` and `face` commands, `?zoom=`.
- Files: `palette.ts`, `tiles.ts`, `characters.ts`, `sprites.ts`, `style.css`, `renderer.ts`.

### 11:52 · Taller houses, organic village, cozy sprites
**Done:**
- **Houses:**
  - Three-quarter view with two-tile fronts, four roof styles, chimneys with smoke.
  - The roof fades when you walk inside. Characters and trees north of a house are drawn behind it.
- **Village:** irregular green, offset houses with winding paths, a fourth cottage, gardens.
- **Lighthouse:** a striped tower over the keeper's cottage.
- **Sprites:** chibi map sprites (big head, small body). Portraits keep their full detail.
- **Moved to fit:** all doors now face south; the bank chest and kitchen range moved indoors.
- Files: `buildings.ts`, `maps/saltmarrow.ts`, `characters.ts`, `renderer.ts`.

### 12:08 · Black screen, thin walls, visible armour
**Done:**
- **Black half-screen:** likely fix (couldn't reproduce). The canvas always fills the screen and
  re-checks its size every frame.
- **Interior walls:** thin strips in the roof colour. The roof fades out fully indoors.
- **Visible armour:**
  - Helmets (plumes, crowns, horns by tier), platebodies with shoulder plates and trim, legs, boots,
    gloves.
  - Capes flutter. Rare gear sparkles. Portraits show the same gear.
- **New items:** iron, steel and cobalt armour; Kragmaw Plate and Crucible Cape (console only for now).
- Files: `characters.ts`, `buildings.ts`, `items.ts`, `renderer.ts`, `main.ts`.

### 12:21 · Icons in panels, full-screen map
**Done:**
- **Skills:** icons for all 22 skills.
- **Equipment:** empty slots show silhouettes.
- **Full-screen map** (⤢ button or M):
  - Painted from the game art, with landmark badges colour-coded by type.
  - A pulsing quest marker that follows NPCs. Tap to walk.
- **Minimap:** uses the same art and badges.
- Files: `icons.ts`, `ui.ts`, `renderer.ts`, `style.css`.

### 12:30 · Full tutorial island
**Request:** flesh out the tutorial with enough quests to learn the core skills; skill guides showing
future unlocks.

**Done:**
- **Five teacher quests:**

  | Quest | Teacher | Skills taught |
  |---|---|---|
  | Ore and Anvil | Brann | Mining, Smithing |
  | Feathers and Flight | Ash | Fletching, Ranged |
  | The Lantern's Light | Maren | Devotion, Magic |
  | Mending Ways | Orla | Crafting |
  | Safe Keeping | Pip | Banking, Foraging |

- **"Make" menu:** furnace, anvil, tanning rack, and item-on-item. Covers the recipes in Smithing,
  Fletching and Crafting.
- **Combat additions:**
  - Ranged: 7-tile range, line of sight, ammo slot, about 50% arrow recovery.
  - Magic: Gale Bolt and Tide Bolt, which use glyphs.
  - Four blessings that drain Devotion points.
  - Projectiles fly to the target.
- **Skill guides:** unlock lists for all 22 skills, with done / next / region tags.
- **World map:** labels move around each other to avoid overlap.
- Tests: 29.
- Files: `quests.ts`, `dialogues.ts`, `npcs.ts`, `objects.ts`, `recipes.ts`, `magic.ts`,
  `unlocks.ts`, `game.ts`, `combat.ts`, `ui.ts`.

### 12:55 · Dialogue scroll glitch, mainland plan
**Done:**
- **Scroll glitch:** the bouncing ▼ in Ash's dialogue made a scroll bar flicker. It now bounces
  upward instead.
- **Mainland plan:** wrote [docs/08-mainland-phase1.md](../../docs/08-mainland-phase1.md).
  - Five regions, 19 quests, nine milestones.
  - Section 1 lists changes to the older docs.
  - Flags the renderer's single whole-map image as a memory risk on iPhone, to be solved with
    chunked ground drawing.

### 13:02 · Playtest round 1
**Request:** bigger trees; the down-walk doesn't move the legs; can't rearrange the inventory; the
bank needs tabs and sorting.

**Done:**
- **Trees:** about 50% larger, and tapping the canopy counts as tapping the tree.
- **Walk cycle:** for up and down: alternating feet, arm swing, bob.
- **Inventory:** drag to swap slots.
- **Bank:**
  - Tabs (All, Gear, Ammo, Food, Materials, Tools, Misc) and sorting (My order, Value, Quantity,
    Name, Type).
  - Search, withdraw amounts, Deposit bag / Deposit worn, drag to reorder.
  - Remembers the chosen tab and sort.
- **Dev tools:** `?bankfill=1`, `walk x y`.
- Tests: 30.

### 13:09 · Double-resolution art, consistent UI
**Request:** icons and sprites look blocky; some UI still has the old look.

**Done:**
- **`Px` rewrite:** added a resolution factor `k`, fine-pixel sampling, `light()` and finer outlines.
  - Icons, characters and sprites are now drawn at k = 2.
  - Tiles and buildings stay at k = 1.
- **Redrawn:**
  - Every item icon, plus the skill and tab icons, equipment silhouettes and map badges.
  - Creatures (rat, chicken, goat), tree canopies and rocks.
- **UI:** a shared panel header (`panelHead`) on every tab.
  - Combat and Settings rebuilt with sections, pill buttons, toggles and a danger button.
  - Equipment bonuses shown in a grid.
- Files: `px.ts`, `icons.ts`, `characters.ts`, `sprites.ts`, `renderer.ts`, `ui.ts`, `style.css`.

### 13:24 · Commit `7ab2831` "Phase 0: Initial build and commit"
Made by the user. Everything above is in this commit.
