# Hollowmere developer log

This log lists every change, newest phase last. Times are local (AEDT, UTC+11). Each entry gives
the request, what changed and the main files touched. The design plan and its phases are in
[docs/00-overview.md](docs/00-overview.md).

| Phase | Scope | Status |
|---|---|---|
| Planning | Design docs 00–07 | Done, 2026-12-13 |
| Phase 0 | Engine foundation, Saltmarrow Isle tutorial island | Done. Committed as `7ab2831` |
| Phase 0.5 | Playtest polish on Phase 0 | In progress. **Uncommitted** |
| Phase 1 | Economy, new tabs, mainland early game ([docs/08](docs/08-mainland-phase1.md)), 18 sessions | Planned |
| Phase 2–4 | Mid game, late game and raids, endgame | Planned |

---

## Planning — 2026-12-13

### 07:59 · Design plan
**Request:** an offline RPG inspired by Old School RuneScape mechanics: dungeons, raids, bosses,
many skills, lots of quests, a dense world, 2D pixel art. Build in phases (early, mid, late game).
Plan quests, gear, monsters and the map first.

**Done:** wrote the design docs, under the working title *Hollowmere*.
- [00-overview](docs/00-overview.md): vision, pillars, tech, build phases 0–4.
- [01-world-and-map](docs/01-world-and-map.md): lore (the Astral Crown, the seven Shards, the
  Hollow King), factions and regions.
- [02-skills](docs/02-skills.md): 22 skills, XP curve, combat level.
- [03-combat-and-gear](docs/03-combat-and-gear.md): tick combat, the style triangle, 8 metal tiers,
  boss uniques.
- [04-mobs-dungeons-bosses-raids](docs/04-mobs-dungeons-bosses-raids.md): about 50 monsters,
  13 bosses, 2 raids.
- [05-quests](docs/05-quests.md): 12 main chapters and 38 side quests.
- [06-systems-and-economy](docs/06-systems-and-economy.md): death, bank, simulated market, saves, UI.

### 08:11 · Design decisions
**Request:** must play on iPhone; generate generic sprites in code; a long grind is fine; more
branching story, tied to gear drops.

**Done:**
- [07-story-branching](docs/07-story-branching.md):
  - Three Paths (Radiant, Ironbound, Hollow), chosen at each Shard. The Path decides which variant
    of a boss unique drops.
  - Also covers factions, 15 branching quests and 4 endings.
- XP curve replaced. The first draft made early levels about 7× too slow. The new curve gives about
  2.8M XP at level 99, roughly 30 hours.
- Stack chosen: **TypeScript + Vite + Canvas 2D** (not Phaser), with a PWA for offline iPhone play.

---

## Phase 0 — Engine foundation — 2026-12-13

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
- **Mainland plan:** wrote [docs/08-mainland-phase1.md](docs/08-mainland-phase1.md).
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

---

## Phase 0.5 — Playtest polish — 2026-12-13 (uncommitted)

### 13:27 · Side view cleanup
**Request:** the shield sits below the sprite when walking sideways; the sword tip is cut off; a thin
pink line appears above the eye; simplify the profile.

**Done:**
- **Weapon overlays:** bigger canvases with margins, and a pointed, two-tone blade.
  - Forward version 13×9, normal 9×11.
  - Every weapon type redrawn.
- **Pink line:** came from a bare forehead sliver plus `light()`.
  - Closed the gap in the hair and helmet rows.
  - Turned off `light()` on map sprites.
- **Profile:** ear removed, tufts swept back, eyelash and front lock removed, a single fringe line.
- Files: `characters.ts`, `sprites.ts`, `renderer.ts`.

### 13:30 · Side-walk feet
**Done:**
- The back foot pointed backwards; both feet now point the walking direction.
- The near and far legs alternate between frames.
- The toe glint is drawn only when both feet are down.
- **Dev tool:** `?sprites=1` sprite sheet.
- Files: `characters.ts`, `main.ts`.

### 13:44 · Shield and sword layering
**Done:** the shield is held forward in side views.
- Facing right: the sword is in front and the shield behind.
- Facing left: the shield is in front and the sword behind.

Files: `renderer.ts`.

### 13:47 · Walk animation rebuilt
**Request:** the legs look disjointed from the body.

**Done:**
- Added a hip row (row 17) that both legs come out of.
- Side frames: the legs angle from the hips (an upside-down V), the near leg is lighter and they
  alternate.
- Up and down: the lifted foot stays under its own hip.
- Files: `characters.ts`.

### 13:48 · Two-handed rule
**Request:** should a bow work with a shield? (No.)

**Done:**
- New `equip.twoHanded` flag; the shortbow is two-handed.
- Equipping a bow takes off the shield, and equipping a shield puts away the bow. The swap is refused
  if the bag is full.
- The driftwood staff stays one-handed.
- Tests: 32.
- Files: `items.ts`, `game.ts`, `tests/game.test.ts`.

### 13:49 · Ammo drain explained
No code change. One arrow per shot; 50% chance the arrow drops under the target. Ground piles last
300 ticks, and the timer resets when another arrow lands. Spells use their glyphs with none recovered.

### 13:50 · Skilling progress bar
**Request:** hard to tell whether the character is still chopping.

**Done:**
- `Game.activityStatus()` returns the current activity.
- `Renderer.drawActivity()` draws a bar above the head that fills once per attempt, with the skill
  icon and a label.
- The character lunges on each attempt (`lastActionTick`).
- **Dev tool:** `act x y` command.
- Files: `game.ts`, `entities.ts`, `renderer.ts`, `debug.ts`.

### 13:54 · Quest tracker
**Request:** choose which quests show on screen, top-left.

**Done:**
- **Tracker panel** (top-left): the name and current journal step of each tracked quest. Tap a quest
  to open its journal. Tap the header to fold the panel; the folded state is remembered.
- **Phone:** one line per step, and the panel scrolls with a fade.
- **Choosing quests:** "+ Track" / "✓ Tracking" buttons on quest cards and in the journal.
  - Starting a quest tracks it automatically; finishing it removes it.
- **Save:** `trackedQuests` added. Older saves track every quest in progress.
- Tests: 33.
- Files: `ui.ts`, `style.css`, `game.ts`, `entities.ts`, `save.ts`, `tests/game.test.ts`.

### 13:57 · XP progress bar
**Request:** show how close a skill is to its next level when gaining XP.

**Done:**
- **XP bar** (top centre): skill icon, "Skill Lv N", "X xp to Lv N+1" and a fill bar.
  - Hides 3.5 s after the last XP gain.
  - On a level-up: gold glow and "Level up!" for 5 s.
- **Combat:** Vitality XP doesn't take over the bar from the main skill.
- **XP drops:** show the skill icon and rise into the bar.
- **Fixes:** a false level-up glow right after page load; text cut off on phone.
- **Dev tool:** `xp skill n` command.
- Files: `ui.ts`, `style.css`, `debug.ts`.

### 14:01 · CLAUDE.md and developer log
Added [CLAUDE.md](CLAUDE.md) (project guidance for Claude Code) and this log.

### 14:05 · Phase 1 plan: economy, new tabs, dev sessions
**Request:** there's nowhere to sell items that are no longer useful. Sketch Phase 1 with an economy,
split into dev sessions. Also add new tabs (Magic, Devotion), because everything won't fit as the game
grows.

**Done (docs only, no code):**
- [docs/08 §7 Economy](docs/08-mainland-phase1.md#7-economy):
  - Selling rules: general stores pay 40%, specialists 60%; saturation pricing with restock drift;
    a `tradeable` flag; boss uniques sell for 10%.
  - Quick selling: junk marking with "Sell junk", item-on-shopkeeper selling, and price lines on
    examine.
  - 14 Phase 1 shops, including Juno the Pedlar on Saltmarrow.
  - Coin sources and sinks, coins-per-hour targets, and a value pass.
- [docs/08 §8](docs/08-mainland-phase1.md#8-interface-growth-more-tabs): new Magic and Devotion
  tabs; Settings moves to a cog by the minimap; a Journal hub tab later; at most 8 tabs on the bar.
- [docs/08 §10](docs/08-mainland-phase1.md#10-development-sessions): Phase 1 split into 18
  sessions (S1–S18). The new milestone M0 (economy and tabs on Saltmarrow) comes first.
- docs/06 links to the new selling rules.

---

## Next up
- Commit the Phase 0.5 work.
- Phase 1, session S1 ([docs/08 §10](docs/08-mainland-phase1.md#10-development-sessions)): economy core
  and Juno the Pedlar on Saltmarrow. Then S2: Magic and Devotion tabs.
- Open questions from docs/08 section 8: one seamless mainland map or one map per region; whether
  Saltmarrow's pace feels right.
- Optional follow-ups offered earlier:
  - Longer legs or a fourth walk frame.
  - Two-handed staffs.
  - Auto-collect arrows or a quiver.
  - Upgrade tiles and buildings to k = 2.
