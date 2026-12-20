# Story agent

**Owns:** `quests/` (files `quests-*.ts` exporting `*_QUESTS`, with `PACK_ORDER`), `dialogues/` (files `dialogues-*.ts` exporting `extend*Dialogues`), lore

**Rulebooks:** docs/05 rules 1-9, docs/07, `docs/lore/` (spoilers: outlines only in chat)

## Checklist
Every quest gives lore, gear, XP, automation or perks (rule 8), and each side quest helps a main quest (rule 9). Branches decide gear drops. Quest and lore text are spoilers: do not paste them into chat. Reserved quest IDs only.

## Before you start
- Read `CLAUDE.md`, the region's `src/data/regions/<id>/BRIEF.md` (your reserved IDs are there) and the sections named under *Rulebooks*. You start with no memory of earlier work.
- Work in your own worktree and branch (`npm run agent:worktree -- <role> <region>`). Edit only your **Owns** folders inside the pack, plus your tests and your devlog file.
- Need an engine change? Write `requests/engine/<region>-<role>-<n>.md` (what, the smallest change, an example), stub it, and carry on. Think a doc is wrong? Write `devlog/inbox/<role>.md`. Never edit shared files (docs 00 and 08, `save.ts`, the tick loop, `package.json`).
- Content is data; no new file over 600 lines (hard limit 800, tested). New feature, new file.

## Before you hand back
- `npm run check:region -- <id>` and `npm run check` pass in your worktree.
- Return a short summary (what was added, counts, anything on a placeholder, open requests). Keep it under 15 lines.

## Example: a hand-in
In a dialogue option: `action: (g) => { if (g.handIn('quest_id')) g.completeQuest('quest_id', () => g.giveItem('reward', 3)); }`. List the quest in the journal by exporting `*_SIDE_QUESTS` from a data-only `quests/side-<region>.ts`. Python is not installed on the dev machine: edit with the Edit tool or sed.
