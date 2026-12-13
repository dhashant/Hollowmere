# CLAUDE.md

Guidance for Claude Code when working in this repository.

## Project

**Hollowmere** is an offline, single-player, tick-based 2D pixel-art RPG. It runs in the browser on
desktop and on **iPhone in landscape** (installable web app with a service worker).

- **Mechanics** are inspired by classic tick-based MMOs: skill ladders, quests that unlock things,
  dungeons, bosses and raids. **All content is original.** Never copy names, characters, maps, art or
  text from any existing game.
- **Look:** a soft, warm, storybook style (Ghibli-like mood, not copied designs). Soft dark outlines
  tinted from the neighbouring colour, blended terrain, cozy chibi characters on the map, detailed
  portraits in dialogue.
- **All art is generated in code.** There are no image assets apart from the app icons in `public/icons`.
- Long grind is fine (about 30 hours to 99 in one skill). Story choices branch and decide gear drops.

Design docs are in [docs/](docs/00-overview.md). The history of every change is in
[DEVLOG.md](DEVLOG.md).

## Commands

```sh
npm run dev       # Vite dev server on :5173, also on the LAN (for testing on the phone)
npm test          # vitest: unit tests and headless gameplay tests
npm run build     # tsc --noEmit, then vite build into dist/
npm run preview   # serve dist/ (service worker active)
npx tsc --noEmit  # type-check only
```

On Windows PowerShell, `npm` may be blocked by the execution policy. Use `npm.cmd`, or run
`Set-ExecutionPolicy -Scope CurrentUser RemoteSigned` once.

Before reporting a change as done, run all three: `npx tsc --noEmit`, `npx vitest run` and
`npx vite build`. `tsconfig.json` sets `noUnusedLocals` and `noUnusedParameters`, so prefix an unused
parameter with `_`.

## Code layout

```
src/
  core/      constants (TILE = 16, tick = 0.6 s, SAVE_KEY), seeded RNG
  data/      content as data: items, npcs, objects, quests, dialogues, recipes, magic,
             unlocks (skill guides), maps/ (builder + saltmarrow)
  game/      simulation with no DOM, so tests can run it headless:
             game.ts (tick loop and every action), entities, combat, skills (XP curve),
             inventory, pathfinding, dialogue, world, save, debug (console commands)
  render/    procedural art and the canvas renderer:
             px.ts (pixel canvas helper), palette, tiles, buildings, characters,
             sprites (scenery, creatures, weapon overlays), icons, renderer.ts
  ui/        HTML/CSS overlay: ui.ts (panels, bank, dialogue, map, tracker, XP bar),
             controls (joystick, keys), input (tap / long-press / drag), style.css
tests/       core.test.ts (math, pathfinding), game.test.ts (headless gameplay)
docs/        design docs 00–08
public/      manifest, service worker (sw.js), app icons
scripts/     make-icons.mjs (app icons)
```

## Architecture notes

- **Tick loop.** `Game.tick()` advances the world every 0.6 s. Rendering runs every frame and
  interpolates between ticks. Gameplay rules belong in `src/game`, never in the renderer or UI.
- **Content is data.** Add items, NPCs, objects, quests, dialogue and recipes in `src/data`. Quests
  have stages; `setQuestStage` also pins newly started quests to the on-screen tracker.
- **Save.** JSON in `localStorage` under `hollowmere.save.<slot>`. When a field is added, make it
  optional in the save type and give older saves a sensible default on load (see `trackedQuests`).
  UI preferences use their own keys (`hollowmere.joystick`, `hollowmere.bankview`,
  `hollowmere.tracker.folded`).
- **Equipment.** `equip.twoHanded` items (bows) cannot be worn with a shield. `equip()` swaps the
  clashing item into the bag, or refuses if the bag is full.

### Art pipeline (`src/render/px.ts`)

- `new Px(w, h, k)` is a canvas with a logical size of w×h and a resolution factor `k`.
  - Icons, characters and everything in `sprites.ts` use **k = 2**.
  - Tiles and buildings use k = 1.
- **Size helpers.** Use `lw(img)` / `lh(img)` (logical size) when placing images. Never use
  `img.width`, which is the physical size.
- **Drawing calls.**
  - `rect`, `set` and `grid` paint whole logical pixels.
  - `ellipse`, `tri` and `line` sample every fine pixel. `dot` paints one fine pixel.
- **Finishing.** `light(rim, shadow)` adds a rim light and lower-right shading.
  `softOutline(strength)` adds the warm outline.
- **Colours.** Use hex colours only. `mix`, `shade` and `mirror` work on them.
- **No `light()` on map-size character sprites.** It brightens bare skin into a stripe. Portraits and
  icons can use it.
- **Weapon and shield overlays.** These are drawn in `renderer.ts` with per-facing offsets and
  front/behind ordering.
  - Facing right: the sword is in front and the shield is behind.
  - Facing left: the shield is in front and the sword is behind.

### UI conventions

- **Panels.** Every tab panel starts with `panelHead(root, title, icon, meta)`. Inside, group content
  in `.jsec` sections.
  - Buttons: `.pills` / `.pills.c3` for groups, `button.toggle` for on/off options, `button.danger`
    for destructive actions.
- **Phone layout.** Phone styles live in the `@media` block of `style.css`. The right side holds the
  tab column and the panel (`--right`).
  - Respect the safe areas (`--safe-l`, `--safe-t`, …).
  - Check that nothing overlaps the minimap, orbs, chat or joystick.
- **iOS Safari.** Text auto-resizing is turned off on purpose, because it caused the dialogue font
  to jump. Keep it off.

## Testing and debugging

**Developer console.**
- Open it with `` ` `` or from Settings.
- Commands: `help`, `tele x y`, `give id [n]`, `setlvl skill n`, `xp skill n`, `heal`, `spawn id`,
  `talk npc`, `bank`, `wear id`, `face dir`, `use`, `walk x y`, `act x y`, `pos`, `items`, `quest`.

**URL parameters** (combine freely):

| Param | Effect |
|---|---|
| `?cmd=a;b;c` | Run console commands at startup, e.g. `?cmd=tele 31 22;xp woodcutting 40` |
| `?touch=1` / `0` | Force the joystick on or off |
| `?tab=` | Open a panel tab |
| `?journal=<questId>` | Open a quest journal |
| `?guide=<skill>` | Open a skill guide |
| `?map=1` | Open the full-screen map |
| `?zoom=n` | Set the camera zoom |
| `?bankfill=1` | Fill the bank with test items |
| `?sprites=1` | Show the player's walk frames (rows down/up/left/right, columns frame 0–2) |

**Screenshots.**
- Build first, then run `npx vite preview --port 4173 --strictPort` in the background.
- Capture with headless Edge:
  `msedge --headless=new --disable-gpu --hide-scrollbars --window-size=844,390 --force-device-scale-factor=2 --virtual-time-budget=3000 --screenshot=<file> "<url>"`
- 844×390 is the phone landscape size. Use 1280×720 for desktop.
- **Limit: headless Edge does not advance game ticks**, so walking never happens. Use `act`, `xp`,
  `face`, `wear` or `?sprites=1` to set up the state you want to see.
- Stop the preview server when you're done.

## Working rules

- **Do not commit** unless the user asks. Report uncommitted changes in summaries.
- **Log every change.** After each change, add an entry to [DEVLOG.md](DEVLOG.md) under the current
  phase and date: what was asked, what changed, and the files touched.
- **Keep the docs in step.** If a change alters the design, update the matching file in `docs/`.
  Section 1 of `docs/08-mainland-phase1.md` lists decisions that override the older docs.
- **Editing in PowerShell.** `Get-Content` / `Set-Content` corrupt UTF-8 (the source uses `─`, `✦`,
  `▾` and similar). Use the Edit tool, or Python with `encoding='utf-8'`, for scripted edits.
- **Verify art changes visually** with a screenshot before calling them done.
