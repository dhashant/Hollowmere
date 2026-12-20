# Agent briefs

One short brief per role for the parallel region pipeline ([docs/16](../16-parallel-development.md)).
Each agent starts cold: give it its own brief and the region's `BRIEF.md`, nothing else.

- [World](world.md)
- [Story](story.md)
- [Bosses](bosses.md)
- [Creatures](creatures.md)
- [Items](items.md)
- [Art](art.md)
- [Audio](audio.md)
- [Engine](engine.md)
- [Balance](balance.md)
- [Integrator](integrator.md)
- [Auditor](auditor.md)
- [Director](director.md)

Commands: `npm run region:new -- <id> "<Name>"`, `npm run agent:worktree -- <role> <region>`,
`npm run check:region -- <id>`, `npm run content:count`, `npm run check`.

## Registry file names (what each agent's files must be called)
`map/maps.ts` exports `MAPS` · `creatures/creatures-*.ts` and `bosses/bosses-*.ts` export `*_NPCS` ·
`items/items-*.ts` export `*_ITEMS` · `items/shops-*.ts` export `*_SHOPS` · `items/recipes-*.ts` export
`*_RECIPES` · `quests/quests-*.ts` export `*_QUESTS` · `dialogues/dialogues-*.ts` export `extend*Dialogues`.
Art self-registers from `src/render/sprites/<region>.ts` and `src/render/icons/<region>.ts`. Anything
else that is shared (`objects.ts`, `sound.ts`, creature sprite kinds) needs an engine request.
`map/objects-*.ts` exports `*_OBJECTS` · `quests/side-*.ts` (data only, no imports) exports `*_SIDE_QUESTS`.
**Registry rule:** a file found by a glob must not import (directly or not) the module that globs it; a cycle works in tests but leaves `undefined` in the production build.
