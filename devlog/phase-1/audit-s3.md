# Audit · Phase 1, session S3 (several maps, leaner panels, gear comparison)

| | |
|---|---|
| **Date** | 2026-12-13 |
| **Scope** | Only what `npm run audit:scope` listed: 11 changed files and 5 new ones (section 3) |
| **Baseline** | Commit `57c0d03` (S2); S3 is uncommitted in the working tree |
| **Result** | 1 bug fixed (older than S3, exposed by map changes); 3 issues caught on screen and fixed before the report; 1 coverage gap closed; 86 → 101 tests; `npm run check` passes |
| **Ledger** | The 16 files, plus the two test files touched by the fixes, are stamped in [audit-ledger.json](../audit-ledger.json) |
| **Next audit** | After S4: run `npm run audit:scope` and audit only what it lists |

[Back to the index](../README.md) · [Phase 1 devlog](devlog.md)

---

## 1. Method

1. Ran `npm run audit:scope`: 11 changed and 5 new files, nothing deleted.
2. Read the new files line by line, and the full diff of the changed ones.
3. **Followed the map-change path end to end:**
   - link → `startTravel` → the tick → `enterMap`
   - what `enterMap` clears: actions, dialogue, combat targets, projectiles, pending hits
   - death on another map, and save → load on either side
4. **Searched the UI and renderer for references to one map's world or NPCs held past a map
   change.** None: every lookup goes through the `Game` getters at call time, and the renderer
   reloads its art when `game.map` changes.
5. **Checked outside input:**
   - `?inspect=` is used only to find a bag slot.
   - The `goto` command's replies are escaped like every console reply.
   - The world-map title uses `textContent`.
   - Comparison chips use only data labels and numbers.
6. **Took screenshots of the build (844×390):** the kitchen trapdoor, the cellar, both comparison
   menus, and the Combat, Devotion, Quests and Settings panels.

---

## 2. Findings and fixes

| # | Severity | Area | Finding | Fix | Test |
|---|---|---|---|---|---|
| 1 | Medium | `game.ts` (`cancelActions`) | **Older than S3, exposed by map changes.** Walking away mid-conversation cleared the dialogue but left the NPC's `talkingUntil` 9999 ticks ahead. That NPC stood frozen for about 100 minutes. Changing maps mid-dialogue hit the same path | `cancelActions` releases the NPC as `endDialogue` does | `walking away from (or leaving the map during) a conversation frees the NPC` (fails with the fix reverted) |
| 2 | Low | `cellar.ts` | The plank-floor corner drew as a raised wooden block (plank tiles are house structure) | The cellar is all stone floor | Screenshot |
| 3 | Low | `renderer.ts` | The minimap and world map painted deep sea around the cellar | Both use the map's `backdrop` | Screenshot |
| 4 | Low | `style.css` | The Devotion points bar touched the tiles once its text was removed | Spacing added | Screenshot |
| 5 | Low | `tests/game.test.ts` | The reachability test didn't include the trapdoor | Added to the target list | `has every key location reachable…` |

Items 2–4 were found on screen during the build, before this report.

**Checked and fine:**
- **A trip that's pending ignores input**, and the NPCs on the map being left stop targeting the
  player.
- **Arrival:** if the destination tile is blocked, the player lands on the nearest free tile. If
  that's off the map, they land on the map's start.
- **Links:** a data test checks that every link leads to a walkable tile on a real map, never onto
  another step link. Every object link must sit on an object that has an action.
- **Save loading:**
  - An unknown `map`, or a position that's not walkable, falls back to home.
  - Gravestone coordinates, items and timer are clamped or checked.
- **Gear comparison:**
  - Two-handed clashes: a bow counts the shield it would take off, and a shield counts the bow.
  - The comparison doesn't run for items that can't be worn, and items already worn show "You are
    wearing one".

---

## 3. Coverage: what was checked, and how deeply

**Full:**

| Files | Notes |
|---|---|
| `src/data/maps/index.ts`, `src/data/maps/cellar.ts`, `src/game/gear.ts`, `tests/maps.test.ts`, `tests/gear.test.ts` (all new) | Read line by line |
| `src/game/game.ts` | Areas and getters, `areaFor`, `enterMap`, `startTravel`, `linkAt`; tick and timers on every map; object links; death and respawn; `gravestoneAt`; `cancelActions` fix |
| `src/game/save.ts`, `src/game/debug.ts` | `map` and `gravestone.map` with fallbacks; the `goto` command |
| `src/data/maps/builder.ts`, `src/data/maps/saltmarrow.ts`, `src/data/objects.ts` | `MapLink`, `backdrop` and `dark`; the trapdoor and its link; the trapdoor and ladder objects |
| `src/render/renderer.ts`, `src/render/sprites.ts` | `loadMap` with a ground cache, backdrop, lantern light; trapdoor and ladder sprites (also checked on screen) |
| `src/ui/ui.ts`, `src/ui/style.css`, `src/main.ts` | Fade, map title, comparison menus and tooltips, trimmed panels, `?inspect=` |

---

## 4. Accepted and deferred: don't re-raise unless something changes

| Item | Decision | Revisit when |
|---|---|---|
| Ground art is cached for every map visited this session | Fine with two small maps. S4 (chunked rendering) replaces the cache | S4 |
| Maps you're not on don't tick: fishing spots and NPC wandering pause there | Intended. Timed things (respawns, depletion, gravestones) catch up from their tick stamps | If a mechanic ever needs live off-map time |
| Hover tooltips don't appear on phones | Intended. The user asked for hints only where needed, and long-press menus already show the comparison | If playtesting shows a hint is missed |
| `playerDeath` is private, so the test calls it through a cast | Accept for a single test | When death gets a public trigger |

---

## 5. Verification

- `npm run check`: type-check clean, lint clean (52 files), **101 / 101 tests**, build succeeds.
- Regression test 1 was confirmed to fail with its fix reverted.
- Screenshots of the production build (844×390):
  - the kitchen with the trapdoor
  - the cellar: ladder, crates, barrels, rats, lantern light and a dark minimap
  - the iron sword compared with a bronze sword ("Atk +4, Str +4, Needs Attack 10")
  - the shortbow compared with sword + shield (red Atk, Str and Def; green Rng and Reach)
  - the trimmed Combat, Devotion, Quests and Settings panels
