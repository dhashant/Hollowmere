# CLAUDE.md

**Hollowmere**: an offline, single-player, tick-based 2D pixel-art RPG for the browser, desktop and
**iPhone in landscape** (installable, service worker).

- Mechanics are inspired by classic tick-based MMOs (skill ladders, quests, dungeons, bosses).
  **All content is original**: never copy names, characters, maps, art, text, weapon lists or
  style names from any game (no RuneScape terms). Use period-appropriate British Isles names.
- Look: a warm storybook style (Ghibli-like mood). Soft tinted outlines, blended terrain, chibi
  characters on the map, detailed portraits. **All art is generated in code**; the only image
  assets are the app icons.
- Long grind is fine (about 30 hours to 99). Story choices branch and decide gear drops.

**Where things are documented:**
- [docs/13-architecture.md](docs/13-architecture.md): the code layout, every system's notes, the
  art pipeline, UI conventions, console commands and URL parameters. Read the section for an
  area before changing it.
- Design: [docs/](docs/00-overview.md). History: [devlog/](devlog/README.md).

## Commands

```sh
npm run dev        # Vite on :5173, also on the LAN (phone testing)
npm run check      # typecheck, lint (Biome), tests (vitest), build: must pass before "done"
npm run save:playtest            # writes playtest/hollowmere-playtest.json (Settings, Import): a character past the early content
npm run audit:scope              # files changed since last audited
npm run audit:stamp -- <report>  # record an audit
```

On Windows use `npm.cmd` / `npx.cmd`. TypeScript is strict (`noUnused*`; prefix unused params
with `_`). Biome lints only; rules turned off in `biome.json` are off on purpose. LF, no BOM.

## Layout in one line each

- `src/core`: constants (TILE 16, tick 0.6 s) and the seeded RNG.
- `src/data`: content as data (items, npcs, objects, quests, dialogues, recipes, magic, weapons,
  critters, shops, unlocks, trees, lore; maps in `data/maps/`, every map listed in `maps/index.ts`).
- `src/game`: the simulation, with no DOM (`game.ts` holds the tick loop and every action).
- `src/render`: procedural art and the canvas renderer. `src/ui`: the HTML overlay.
- `tests/`: unit, data-integrity and headless gameplay tests.

## Rules for every change

- **Gameplay rules live in `src/game`**, never in the renderer or UI. The simulation never reads
  the wall clock. Anything ambient (critters, chatter) uses `Game.ambientRng`, never `rng`.
- **Content is data** in `src/data`. Run the tests after adding content (`data.test.ts` checks
  cross-references).
- **HTML safety:** anything the player typed, a URL carried or a save contained goes through
  `escapeHtml` (`ui/dom.ts`) before `innerHTML`.
- **Saves** go only through `game/save.ts`. A new field is optional, with a default for older
  saves. If the mainland moves, bump `MAINLAND_LAYOUT` and add a `moveMainland` step.
- **Art:** hex colours only. `Px` k = 2 for icons, characters and sprites, k = 1 for tiles and
  buildings. Place images with `lw`/`lh`, never `img.width`. No `light()` on map-size character
  sprites. Verify art with a screenshot before calling it done.
- **Ground painter:** every effect is a function of world pixel coordinates within the 3-tile
  chunk margin; loops `yield` once per band of rows.
- **Panels** start with `panelHead`, group content in `.jsec`, keep the one fixed panel size, and
  reuse the storybook styles (no new colours or flat boxes). Hints go in `title` tooltips.
- **Bosses** must pass the fight simulator (`tests/boss.test.ts`) and drop what they wield as a
  rare unique, true to their look and style (docs/04). No purely cosmetic items: every drop has
  an effect or a use.
- **Quest and lore text are spoilers**: outlines only in chat.
- **Editing:** never PowerShell `Get-Content`/`Set-Content` (they corrupt UTF-8). Use the Edit
  tool, or Python with `encoding='utf-8'` and `newline='\n'`.

## Standing rulebooks

- World-building ([docs/11](docs/11-world-building.md)), for every area: relief, natural borders,
  walled towns with guarded gates, believable barriers, no dead content, furnished and peopled
  towns, shop icons by trade.
- Art and animation ([docs/12](docs/12-art-and-animation.md)), for every sprite and fight:
  everything chibi (two legs standing, four walking), big detailed bosses, poses that add up,
  every boss attack with a wind-up, strike and impact.

## Working rules

- **Do not commit** unless asked. Report uncommitted changes.
- **Log every change, briefly,** in the session's own file `devlog/phase-N/s<NN>.md` (listed in
  that phase's `devlog.md` index): Asked, two to five Done bullets, Files. Format in
  [devlog/README.md](devlog/README.md#writing-log-entries).
- **No audit per build.** One larger audit at the end of each phase (or when asked):
  `npm run audit:scope`, report `devlog/phase-N/audit.md`, then `npm run audit:stamp -- <report>`.
  Steps in [devlog/README.md](devlog/README.md#audits). Don't re-raise earlier section 4 items.
- **Keep the docs in step** with design changes. `docs/08` §1 lists decisions that override the
  older docs.

## Screenshots

Build, then `npx vite preview --port 4173 --strictPort` in the background (stop it afterwards if
you started it). Capture with headless Edge (`--headless=new --disable-gpu --hide-scrollbars
--window-size=844,390 --force-device-scale-factor=2 --virtual-time-budget=3000 --screenshot=<file>
"<url>"`). 844×390 is the phone; 1280×720 desktop. Use a fresh `--user-data-dir` each time. Headless
runs only a few ticks: set state with `?cmd=` (`goto`, `tele`, `wear`, `face`, `act`, `setlvl`) and
`&zoom=7` for close-ups. Prefer small, cropped captures (300×200) for checking a sprite.
