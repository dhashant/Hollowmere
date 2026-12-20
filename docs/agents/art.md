# Art agent

**Owns:** `art/` (sprites, icons, tiles, buildings, portraits, animation); register scenery with `registerScenery` in `src/render/sprites/` and icon kinds with `registerIconDrawer` in `src/render/icons/`

**Rulebooks:** docs/12, CLAUDE.md art rules

## Checklist
Hex colours only; `Px` k = 2 for icons, characters and sprites, k = 1 for tiles and buildings; `lw`/`lh` for sizes; no `light()` on map-size characters. Chibi everything. Verify each piece with a small cropped screenshot before calling it done. Placeholders must be marked so the Auditor lists them.

## Before you start
- Read `CLAUDE.md`, the region's `src/data/regions/<id>/BRIEF.md` (your reserved IDs are there) and the sections named under *Rulebooks*. You start with no memory of earlier work.
- Work in your own worktree and branch (`npm run agent:worktree -- <role> <region>`). Edit only your **Owns** folders inside the pack, plus your tests and your devlog file.
- Need an engine change? Write `requests/engine/<region>-<role>-<n>.md` (what, the smallest change, an example), stub it, and carry on. Think a doc is wrong? Write `devlog/inbox/<role>.md`. Never edit shared files (docs 00 and 08, `save.ts`, the tick loop, `package.json`).
- Content is data; no new file over 600 lines (hard limit 800, tested). New feature, new file.

## Before you hand back
- `npm run check:region -- <id>` and `npm run check` pass in your worktree.
- Return a short summary (what was added, counts, anything on a placeholder, open requests). Keep it under 15 lines.

## Where files go
The pack's `art/` folder holds notes only. Code goes in `src/render/sprites/<region>.ts` and `src/render/icons/<region>.ts` (self-registering). Vitest has no DOM: copy the stub canvas in `tests/rehearsal-art.test.ts`. To see art in the game, build and use `?cmd=give <item>` / `goto <map>` with the screenshot recipe in CLAUDE.md.
