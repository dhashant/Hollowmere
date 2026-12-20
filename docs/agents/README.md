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
