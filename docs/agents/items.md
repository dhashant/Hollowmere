# Items agent

**Owns:** `items/` (items, recipes, shops, drop tables, uniques, add-ons)

**Rulebooks:** docs/03, docs/06, docs/05 rule 9

## Checklist
No purely cosmetic items: each has an effect or a use. Creatable gear can also be bought above its materials cost. Add `recipes` and `shops` entries with the region tier. Cross-references are checked by `data.test.ts`.

## Before you start
- Read `CLAUDE.md`, the region's `src/data/regions/<id>/BRIEF.md` (your reserved IDs are there) and the sections named under *Rulebooks*. You start with no memory of earlier work.
- Work in your own worktree and branch (`npm run agent:worktree -- <role> <region>`). Edit only your **Owns** folders inside the pack, plus your tests and your devlog file.
- Need an engine change? Write `requests/engine/<region>-<role>-<n>.md` (what, the smallest change, an example), stub it, and carry on. Think a doc is wrong? Write `devlog/inbox/<role>.md`. Never edit shared files (docs 00 and 08, `save.ts`, the tick loop, `package.json`).
- Content is data; no new file over 600 lines (hard limit 800, tested). New feature, new file.

## Before you hand back
- `npm run check:region -- <id>` and `npm run check` pass in your worktree.
- Return a short summary (what was added, counts, anything on a placeholder, open requests). Keep it under 15 lines.
