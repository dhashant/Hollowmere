# Phase 0.5 · Playtest polish — developer log

2026-12-13 · Polish committed in `7198b1c` (plan in `3ee3d5d`); the audit and the devlog split are not committed yet. Times are local (AEDT, UTC+11). [Back to the index](../README.md).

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
Added [CLAUDE.md](../../CLAUDE.md) (project guidance for Claude Code) and the developer log (then a single `DEVLOG.md`; now this folder).

### 14:05 · Phase 1 plan: economy, new tabs, dev sessions
**Request:** there's nowhere to sell items that are no longer useful. Sketch Phase 1 with an economy,
split into dev sessions. Also add new tabs (Magic, Devotion), because everything won't fit as the game
grows.

**Done (docs only, no code):**
- [docs/08 §7 Economy](../../docs/08-mainland-phase1.md#7-economy):
  - Selling rules: general stores pay 40%, specialists 60%; saturation pricing with restock drift;
    a `tradeable` flag; boss uniques sell for 10%.
  - Quick selling: junk marking with "Sell junk", item-on-shopkeeper selling, and price lines on
    examine.
  - 14 Phase 1 shops, including Juno the Pedlar on Saltmarrow.
  - Coin sources and sinks, coins-per-hour targets, and a value pass.
- [docs/08 §8](../../docs/08-mainland-phase1.md#8-interface-growth-more-tabs): new Magic and Devotion
  tabs; Settings moves to a cog by the minimap; a Journal hub tab later; at most 8 tabs on the bar.
- [docs/08 §10](../../docs/08-mainland-phase1.md#10-development-sessions): Phase 1 split into 18
  sessions (S1–S18). The new milestone M0 (economy and tabs on Saltmarrow) comes first.
- docs/06 links to the new selling rules.

### 14:10 · Commits `7198b1c` and `3ee3d5d`
Made by the user: "Phase 0: bug fixing and dev log" (all the polish above, plus CLAUDE.md and this
log) and "planning: scope out future dev" (the Phase 1 plan).

### 16:50 · Code audit, debugging and tidy-up
**Request:** a full audit, debug and tidy-up of the codebase to industry standard, before Phase 1.

**Done:** audited the whole codebase and fixed 2 security holes and 6 bugs. Added a Biome linter, a
`npm run check` command, stricter TypeScript, consistent line endings, and a data-integrity test
suite (33 → 53 tests). The full report, including what was checked and how deeply, is in
[audit.md](audit.md).

### 17:20 · Developer log split by phase; audit ledger
**Request:** keep the audit in its own file; move the devlog into its own folder, one log per phase
with its audits beside it; avoid re-auditing code that was already checked.

**Done:**
- `DEVLOG.md` became [devlog/](../README.md): an index plus `planning/`, `phase-0/`, `phase-0.5/`
  and `phase-1/`, each with its own `devlog.md`.
- The audit moved to [audit.md](audit.md), rewritten as a report: findings, coverage per file,
  accepted items and verification.
- [audit-ledger.json](../audit-ledger.json) records a hash of every audited file and how deeply it
  was checked. `npm run audit:scope` lists what changed since, and `npm run audit:stamp` records a
  new audit (see the [index](../README.md#audits)).
- CLAUDE.md, the README and docs/08 now point at the new locations.
