# Audit · Phase 1: Pre-S15 (S14b to S14f), as an outside reviewer

| | |
|---|---|
| **Date** | 2026-12-20 |
| **Scope** | Everything `npm run audit:scope` listed (about 170 files since 2026-12-14), judged for dead code, needless complexity, import hygiene, performance and safety |
| **Baseline** | `be582a3` (S14f pushed); the fixes below are uncommitted |
| **Result** | 5 issues fixed, 11 items accepted or deferred; 365 tests; `npm run check` passes |
| **Ledger** | Stamped in [audit-ledger.json](../audit-ledger.json) |

[Back to the index](../README.md) · [Phase 1 devlog](devlog.md)

## 1. Method

Treated the code as someone new to it would. No line-by-line read of the 170 files: most of the
change is mechanical moves (S14c to S14e) already proved by the type-checker, the 342 original tests
and before/after screenshots. Instead, tools over the whole tree:
- **Dead exports and files:** a script counted every exported name's uses across `src` and `tests`;
  another walked the import graph from `main.ts`.
- **Import cycles:** Tarjan's algorithm on value imports only (type-only imports erased), including
  `import.meta.glob` edges.
- **Duplication:** a hashed 8-line sliding window over `src` (the usual tool, `jscpd`, was not
  installed, and downloading it was blocked).
- **Dead content:** items, creatures and objects with no recipe, shop, drop, spawn or placement.
- **Performance, measured:** map build time, simulation ticks per second, test time per file, bundle
  size; per-frame code read for allocations and forced layout.
- **Safety:** every `innerHTML` with an interpolation, and every URL parameter, against the
  `escapeHtml` rule in CLAUDE.md.
- Typecheck, lint, tests, build, and headless screenshots of the minimap, world map, skills icons and
  the item comparison after the fixes.

## 2. Findings and fixes

| # | Finding | Fix |
|---|---|---|
| 1 | **Four value-level import cycles** (a cycle works in tests but can leave `undefined` in the production bundle, which already broke S14f's first side-quest hook): the renderer layers imported `Renderer` for three static constants; `inventory.ts` imported `UI` for one; the icon families imported the core `icons.ts` for `iconCanvas` | Moved the constants into `layers/shared.ts` and `panels/shared.ts`; moved the icon cache and `iconCanvas`/`iconUrl` into `icons/shared.ts`, with the core registering its painter. Three cycles gone |
| 2 | One cycle remains: `quests.ts` globs `quests-mossgrove.ts`, which imports `game/trees.ts`, which imports `quests.ts` (used only inside functions, so it works) | Not removed (needs a restructure). **New guard test** in `tests/guard.test.ts` fails on any other cycle; this one is its shrink-only allowlist |
| 3 | Dead code: `loadFromStorage`, `clearStorage` (`save.ts`), `tierLabel` (`game/trees.ts`), `HOME_MAP` (`maps/index.ts`) were used nowhere | Deleted, with the imports they left unused |
| 4 | Two lint warnings: a string concatenation in `checkRegion.ts`, three `any`s in `rehearsal-art.test.ts` | Fixed (a typed stub) |
| 5 | **Checked, no issue:** the XSS rule. URL `?cmd=` replies are escaped before they reach chat, the console uses `textContent`, other URL parameters are only used as lookup keys | None needed |

## 3. Coverage

| Files | Depth | Notes |
|---|---|---|
| `src/data/registry.ts`, `src/tools/*`, `scripts/*.mjs`, `tests/guard.test.ts`, `src/data/regions/types.ts`, `regions/index.ts`, the shared files of `render/icons`, `render/layers`, `ui/panels`, `game/systems`, `src/render/icons.ts`, `src/game/trees.ts` | Full | Written or changed in this audit or S14b |
| The Testing Meadow pack and its tests, `src/data/regions/mainland/BRIEF.md` | Partial | Agent-written; read the code in full, not every test |
| `src/game/systems/*`, `src/ui/panels/*`, `src/render/layers/*`, `src/render/sprites/*`, `src/render/icons/*`, the mainland pack's moved files, and the other changed files | Automated | Moved by script; covered by the type-checker, lint, 365 tests, a before/after screenshot comparison, and the checks above |

## 4. Accepted and deferred

- **The Testing Meadow and the `testfield` map ship to players** (the bundle grew from 738 to 753 kB).
  Both are reachable only by console. Decide: delete the meadow after S15, or exclude both from
  production builds.
- **The facade layer.** `Game` has 149 one-line forwarding methods (`UI` 55, `Renderer` 41). Each system
  function's signature exists twice, and `private` was dropped so systems can reach members. Accepted
  for now: it kept every caller and test unchanged. Revisit when the systems are stable: have callers
  use the systems directly, or generate the forwarders.
- **Per tick,** `activeQuests()` runs `Object.values(QUESTS).filter` twice. Measured: 0.06 ms per tick
  against a 600 ms budget, so no change; cache the list if quests pass about 1,000.
- **Per frame,** `UI.update` reads `getBoundingClientRect` and `renderPanel` rebuilds the whole panel
  on every combat hit (the Bestiary collapse bug; planned for S15). The render list builds one closure
  per drawable per frame: fine now, watch it on phones.
- **Tests:** 72 s of CPU across files. `buildMainland` takes about 250 ms and is rebuilt roughly 25
  times; the slowest tests are simulations (Mossgrove 9 s, post-horses 3 s). Share built maps and
  parallelise sims before the content triples.
- **Bundle:** one 753 kB chunk (256 kB gzipped); code splitting per region is planned (docs/15).
- **Large functions:** `buildingArt` 418 lines, `drawBasics` 357 (a switch), `drawSprite` 304,
  `startGame` 176. Art code and one entry function; left alone.
- **Duplication:** the only clone found is the two near-identical branches of `weaponOverlay` (about
  25 lines, in `sprites/held.ts`). Left alone: art code, low risk, easy to break.
- **Content with no source** (against the "no dead content" rule): `lamp_adept`, `kragmaw_plate`,
  `crucible_cape` are defined but nothing gives them out. The last two look like planned boss uniques;
  `lamp_adept` has no mention in the docs. Resolve in S16 to S17, or remove.
- **About 229 exports** are used only inside their own file (mostly types). Harmless; trim when touched.
- **Not done:** `npm audit` (it sends the package list to a registry) and `jscpd` (download blocked).
  CLAUDE.md suggests Python for edits, but Python is not installed on this machine (every agent hit it):
  worth one word of change.

## 5. Verification

- `npm run check`: typecheck, lint (no warnings), 365 tests, build.
- Headless screenshots after the fixes: skills tab (prefix icon family), the item comparison chips
  (`SHORT`), the minimap, and no uncaught errors in the page console.
- The new cycle test was proved by making it fail on purpose.
