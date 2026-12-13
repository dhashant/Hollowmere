# Audit · Phase 0.5 (full codebase)

| | |
|---|---|
| **Date** | 2026-12-13 |
| **Scope** | The whole codebase: first audit, so everything was in scope |
| **Baseline** | Commit `3ee3d5d`; fixes made in the working tree on top of it |
| **Result** | 2 security holes and 6 bugs fixed; tooling added; 33 → 53 tests; `npm run check` passes |
| **Ledger** | Every file below is stamped in [audit-ledger.json](../audit-ledger.json) with its depth |
| **Next audit** | Run `npm run audit:scope` and audit only what it lists (see [the index](../README.md#audits)) |

[Back to the index](../README.md) · [Phase 0.5 devlog](devlog.md)

---

## 1. Method

1. Ran the baseline: type-check, tests and build all passed. A search for `any`, `@ts-` comments,
   TODO markers and stray `console` calls found nothing worth changing.
2. Read the simulation, save, input, UI and app wiring line by line (section 3 lists exactly what).
3. Followed every path from outside data (URL parameters, imported save files, localStorage, typed
   text) into `innerHTML`.
4. Added the Biome linter and fixed every finding.
5. Scanned for unused exports, byte-order marks and mixed line endings.
6. Wrote a test for each bug, then confirmed each test fails with its fix removed and passes with it.
7. Checked phone and desktop screenshots of the build: bank, panels, XP bar, and a hostile `?cmd=`
   link.

---

## 2. Findings and fixes

Severity: **High** means exploitable or data-losing; **Medium** means wrong behaviour players can
hit; **Low** means robustness or tidiness.

| # | Severity | Area | Finding | Fix | Test |
|---|---|---|---|---|---|
| 1 | High | `main.ts` | **Reflected XSS.** `?cmd=` replies echo the command and were written into the chat as HTML. A crafted link could run script on the site hosting the game (for example, to wipe the save) | Replies go through `escapeHtml` | Screenshot: a payload shows as plain text |
| 2 | Medium | `save.ts`, `ui.ts` | **HTML injection from an imported save.** The player name went into the dialogue box unescaped. Numbers were not checked either (NaN HP, huge run energy, string XP) | `cleanName`, number clamping, `isSaveData` on load and import; the name is escaped in the UI | `loads a hostile or damaged save safely`, `cleans names and recognises save files` |
| 3 | Low | `ui.ts` | The bank search echoed typed text as HTML (self-only) | Escaped | — |
| 4 | Medium | `game.ts` | **A dying NPC kept attacking.** With a killing arrow or spell in flight, the NPC sat at 0 HP and could still swing for a tick | `processNpc` skips NPCs at 0 HP | `an NPC whose killing blow is still in flight does not attack` |
| 5 | Medium | `game.ts` | NPCs respawned on the player's tile | Respawn waits until the spawn tile is free | `a dead NPC waits to respawn…` |
| 6 | Low | `game.ts`, `ui.ts` | The chat missed new lines once the 100-line history was full and two lines arrived in one tick | `Game.messageSeq` counter | `counts messages past the history cap…` |
| 7 | Low | `game.ts`, `ui.ts` | The simulation read the wall clock (`performance.now()` on XP drops), and the UI trimmed game state | XP drops are a queue the UI drains, capped at 50 | same test |
| 8 | Low | `ui.ts` | Corrupt bank-view settings in localStorage could select a tab that doesn't exist | Validated against the known tabs and sorts | — |
| 9 | Low | `sw.js` | Offline with an uncached file, the service worker answered with nothing (a TypeError) | `Response.error()` fallback | — |
| 10 | Low | `main.ts` | Import wrote a hard-coded storage key, bypassing the save module | Uses `writeSave` / `isSaveData` | — |
| 11 | Low | `debug.ts` | `give` with a bad quantity added NaN items; `quest` took any input; `help` was out of date | Validated; `help` lists every command | — |

**Tidy-up (no behaviour change):**
- **Dead code removed:** `randInt`, `rangedMaxHit`, `roofColor`, `minimapColor`,
  `Renderer.hoverText`.
- **DOM helpers moved** from `ui.ts` to the new `ui/dom.ts`: `h`, `fmt`, `qtyLabel`, `stripTags`,
  `escapeHtml`, `bindPress`, `isDragging`.
- **Lint fixes:** template strings, optional chaining, `forEach` callbacks that returned values,
  an assignment inside an expression, `Math.SQRT2`, `**`.
- **Files:** 14 files were CRLF and are now LF; 2 had a byte-order mark, now removed. An outdated
  save comment was deleted.

**Tooling added:**
- **Biome linter** (`biome.json`), with three rules off on purpose:
  - `noNonNullAssertion`: the `!` uses are deliberate (`getContext('2d')!`).
  - `noDescendingSpecificity`: phone media-query overrides always trigger it.
  - `noImportantStyles`: the `!important` uses are intentional utilities.
- **New scripts:** `check`, `typecheck`, `lint`, `lint:fix`, `test:watch`; `engines` set to Node 20
  or later.
- **Stricter TypeScript:** `noImplicitReturns`, `noImplicitOverride` and
  `forceConsistentCasingInFileNames`.
- **Line endings:** `.gitattributes` (LF) and `.editorconfig`.
- **Tests:**
  - `tests/data.test.ts` (13 tests): cross-references between content files, including 35 item ids
    found in dialogue and quest scripts.
  - Regression tests for findings 2 and 4–7.
  - Tests for the text helpers.

---

## 3. Coverage: what was checked, and how deeply

This is what the ledger records. A file needs auditing again only if its content changes. Files
below "full" depth are listed as optional by `audit:scope`, so a later audit can deepen coverage
without repeating work.

**Full: read line by line**

| Files | What was verified |
|---|---|
| `src/game/game.ts` | Tick order, movement and running, actions and reach, gathering, cooking and offering, making (batches, a full bag), equip / unequip (ammo stacks, two-handed rule), bank deposit and withdraw, dialogue flow, combat (melee, ranged, magic, projectiles, overkill reservation, XP), drops, NPC AI (leash, aggression, wandering), death and gravestones, timers and regen |
| `src/game/{entities,inventory,world,combat,skills,pathfinding,dialogue,debug,save}.ts` | Data models; stack add / remove edge cases; walkability; hit and max-hit formulas; XP table and level lookup; A* (heap, goal sets, closest fallback, corner cutting); save round-trip, migration hook and load validation; every console command |
| `src/core/{constants,rng}.ts` | Constants match the docs (tick 0.6 s, gravestone 20 minutes, autosave 60 s); PRNG and hash |
| `src/main.ts` | Boot, save load and error handling, dev parameters, game loop (tick accumulator, pause clamp), save on hide and pagehide, service-worker registration |
| `src/ui/ui.ts`, `src/ui/dom.ts` | Every panel, the bank, dialogue and typewriter, the tracker, the XP bar, menus, keyboard shortcuts, change detection, localStorage use, every `innerHTML` sink |
| `src/ui/{input,controls}.ts` | Tap / long-press / right-click options, the tall-tree hit test, joystick dead zone and 8-way snap. Keyboard movement doesn't fire while typing, because both inputs stop propagation |
| `public/sw.js`, `public/manifest.webmanifest`, `index.html` | Caching strategy, scope, iOS meta tags |
| `package.json`, `tsconfig.json`, `vite.config.ts`, `biome.json`, `scripts/audit-scope.mjs` | Configuration and scripts |
| `tests/data.test.ts` | Written in this audit |

**Partial: read in part**

| File | What was read | Not read line by line |
|---|---|---|
| `src/render/renderer.ts` | Setup and resize, camera and screen↔world maths, hit testing, `blit`, the world-map image and quest markers, the minimap, the cloud texture | The per-frame draw of tiles, objects, mobs, overlays, splats and the activity bar (checked by screenshots) |
| `src/data/{items,npcs,objects,recipes,magic,unlocks}.ts` | Types and helpers (`item`, `itemCategory`, `recipesAt`, `recipesForPair`) | The individual entries, which are covered by `data.test.ts` |
| `tests/{core,game}.test.ts` | The helpers and the tests added in this audit | Older test bodies (all pass) |

**Automated only: type-check, lint, data tests and screenshots**

| Files | Why it's acceptable for now |
|---|---|
| `src/render/{px,icons,characters,sprites,tiles,buildings,palette}.ts` | Procedural art: it doesn't touch game state or outside input. Problems show up visually, and every art change this phase was screenshot-checked |
| `src/data/{dialogues,quests}.ts`, `src/data/maps/{builder,saltmarrow}.ts` | Content. Cross-references are checked by `data.test.ts`, reachability by `game.test.ts`, and quest completion by the gameplay tests |
| `src/ui/style.css` | Linted. The layout was checked in phone and desktop screenshots |
| `scripts/make-icons.mjs` | A build-time helper for app icons; not shipped |

---

## 4. Accepted and deferred: don't re-raise unless something changes

| Item | Decision | Revisit when |
|---|---|---|
| `game.ts` (~1,250 lines) and `ui.ts` (~1,000 lines) are large | Keep for now: S1 (shops) and S2 (tabs become panel modules) split them naturally | During S1 / S2 |
| No auto-formatter (Prettier, or Biome's formatter) | Off, so real changes aren't buried in a reformat | A formatting-only commit, any time |
| `noUncheckedIndexedAccess` off | Hundreds of safe lookups, little gain at this size | If index bugs ever appear |
| Dev URL parameters work in production | Needed for phone testing. With replies escaped, a link can at worst change the player's own local save | Before any public release |
| Chat, menus and panels use `innerHTML` with static game text | Fine. Only outside input needs escaping, and that's the rule in CLAUDE.md | When adding any player-entered text |
| Service-worker cache never prunes old hashed assets until `VERSION` is bumped | Small files, single-player | Before public hosting |
| No CI pipeline | No git remote yet. `npm run check` is the gate | When a remote is added |

---

## 5. Verification

- `npm run check`: type-check clean, lint clean (44 files), **53 / 53 tests**, build succeeds.
- Regression tests 4 and 5 were confirmed to fail with their fix reverted.
- Screenshots of the production build:
  - phone landscape (844×390): bank with 48 items, inventory, tab bar
  - desktop (1280×720): Skills panel, XP bar
  - `?cmd=<img onerror=…>`: rendered as text, and the script did not run
