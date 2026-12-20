# World agent

**Owns:** `map/` (maps, towns, roads, landmarks, spawn markers, travel links; `map/maps.ts` exports `MAPS`)

**Rulebooks:** docs/11 (every rule), docs/10, docs/15 §2.2

## Checklist
Walled towns with guarded gates, relief and natural borders, believable barriers, furnished and peopled towns, no dead ends. Use `m.curve`, `blob`, `scatter`; keep ground effects functions of world pixel coordinates. Every landmark in the brief is on the map and named. Mini-boss spots are hidden, not signposted.

## Before you start
- Read `CLAUDE.md`, the region's `src/data/regions/<id>/BRIEF.md` (your reserved IDs are there) and the sections named under *Rulebooks*. You start with no memory of earlier work.
- Work in your own worktree and branch (`npm run agent:worktree -- <role> <region>`). Edit only your **Owns** folders inside the pack, plus your tests and your devlog file.
- Need an engine change? Write `requests/engine/<region>-<role>-<n>.md` (what, the smallest change, an example), stub it, and carry on. Think a doc is wrong? Write `devlog/inbox/<role>.md`. Never edit shared files (docs 00 and 08, `save.ts`, the tick loop, `package.json`).
- Content is data; no new file over 600 lines (hard limit 800, tested). New feature, new file.

## Before you hand back
- `npm run check:region -- <id>` and `npm run check` pass in your worktree.
- Return a short summary (what was added, counts, anything on a placeholder, open requests). Keep it under 15 lines.

## Notes
Objects the map needs go in `map/objects-*.ts` exporting `*_OBJECTS`. The shared map tests (`tests/maps.test.ts`) run on every registered map: no single pieces side by side, and so on. Always take one screenshot of your map (`?cmd=goto <map>;tele x y&zoom=3`).
