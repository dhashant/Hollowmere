# Hollowmere

An offline, single-player, tick-based 2D pixel-art RPG for Windows, browsers, iPhone and Android.
Design docs are in [docs/](docs/00-overview.md).

**Status:** Phase 0 is done: the engine and the full Saltmarrow Isle tutorial island, with six quests. Phase 0.5 (playtest polish and the first full audit) is done, and Phase 1 is planned. See [devlog/](devlog/README.md) for the full history and the audits.

## Run it

```sh
npm install
npm run dev        # http://localhost:5173, also reachable from your phone on the same Wi-Fi
npm test           # unit, data-integrity and headless gameplay tests
npm run lint       # Biome linter
npm run check      # typecheck + lint + tests + build (run before committing)
npm run build      # production build in dist/
npm run preview    # serve the build (service worker / offline mode active here)
```

### Windows playtest

Run the shared `Hollowmere Setup` executable, choose an install location and launch Hollowmere.
This early build is unsigned, so Windows SmartScreen may warn that its publisher is unknown.
It includes its runtime and does not need an internet connection to play.

Saves are stored on the computer under `%APPDATA%\Hollowmere`. In Settings, use **Export** to
back up a save and **Import** to restore it or transfer it from a browser or another device.
Saves do not sync automatically. Uninstalling the game leaves its application data in place.

To build the 64-bit Windows installer yourself, run `npm run desktop:build`; it is written to
`release/`.

### iPhone and Android

The same installable web app works on both platforms; no app store or APK is required. A shared
link is not yet hosted. To make one, build with `npm run build` and serve the contents of `dist/`
from a static HTTPS host. Open that link while online:

- **iPhone:** in Safari, choose Share → **Add to Home Screen**.
- **Android:** in Chrome, open the menu → **Install app** or **Add to Home screen**.

Open the installed app in landscape. Once the first load and offline setup have completed, it
can be played offline. For local testing only, `npm run dev` prints a `Network:` URL reachable
on the same Wi-Fi; plain HTTP on a phone does not provide offline installation. Phone, browser
and Windows saves are separate; use Settings → Export and Import to move a save between them.

## Controls

| Action | Touch | Mouse / keys |
|---|---|---|
| Walk / default action | Tap | Left-click |
| All options (Attack, Examine...) | Long-press | Right-click |
| Toggle run | Tap the yellow orb | Same |
| Tabs | Right-side buttons | F1–F7 |
| Settings | The cog on the minimap | Same |
| Favourite blessings on/off | Long-press the blue orb | Right-click the blue orb |
| Dialogue | Tap / tap an option | Space / 1–5 |
| Developer console | Settings → Developer console | `` ` `` |

Dev shortcut: `?cmd=tele 31 21;give bronze_sword;setlvl attack 20` runs console commands at startup.

## Code layout

```
src/
  core/        constants, seeded RNG
  data/        items, NPCs, objects, quests, dialogue, maps (content as data)
  game/        simulation: tick loop, combat, skills, pathfinding, save/load (no DOM, so it's testable)
  render/      procedural pixel art (tiles, sprites, icons) + canvas renderer
  ui/          HTML overlay: panels, menus, dialogue, bank, input
tests/         vitest: math, pathfinding, data cross-references, and headless gameplay (chop, fish, cook,
               fight, die, quest, save)
```
