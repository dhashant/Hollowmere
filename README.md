# Hollowmere

An offline, single-player, tick-based 2D pixel-art RPG for desktop browsers and iPhone.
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

### On iPhone
1. Run `npm run dev` on your PC; Vite prints a `Network:` URL like `http://192.168.1.20:5173`.
2. Open that URL in Safari on the iPhone (same Wi-Fi) and play in landscape.
3. **Fully offline install:** a service worker only works over HTTPS. Host `dist/` on any static
   HTTPS host, open it in Safari, then Share → **Add to Home Screen**. After the first load, it runs
   full-screen with no connection.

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
