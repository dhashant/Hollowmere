# Planning — developer log

2026-12-13 · Times are local (AEDT, UTC+11). [Back to the index](../README.md).

### 07:59 · Design plan
**Request:** an offline RPG inspired by Old School RuneScape mechanics: dungeons, raids, bosses,
many skills, lots of quests, a dense world, 2D pixel art. Build in phases (early, mid, late game).
Plan quests, gear, monsters and the map first.

**Done:** wrote the design docs, under the working title *Hollowmere*.
- [00-overview](../../docs/00-overview.md): vision, pillars, tech, build phases 0–4.
- [01-world-and-map](../../docs/01-world-and-map.md): lore (the Astral Crown, the seven Shards, the
  Hollow King), factions and regions.
- [02-skills](../../docs/02-skills.md): 22 skills, XP curve, combat level.
- [03-combat-and-gear](../../docs/03-combat-and-gear.md): tick combat, the style triangle, 8 metal tiers,
  boss uniques.
- [04-mobs-dungeons-bosses-raids](../../docs/04-mobs-dungeons-bosses-raids.md): about 50 monsters,
  13 bosses, 2 raids.
- [05-quests](../../docs/05-quests.md): 12 main chapters and 38 side quests.
- [06-systems-and-economy](../../docs/06-systems-and-economy.md): death, bank, simulated market, saves, UI.

### 08:11 · Design decisions
**Request:** must play on iPhone; generate generic sprites in code; a long grind is fine; more
branching story, tied to gear drops.

**Done:**
- [07-story-branching](../../docs/07-story-branching.md):
  - Three Paths (Radiant, Ironbound, Hollow), chosen at each Shard. The Path decides which variant
    of a boss unique drops.
  - Also covers factions, 15 branching quests and 4 endings.
- XP curve replaced. The first draft made early levels about 7× too slow. The new curve gives about
  2.8M XP at level 99, roughly 30 hours.
- Stack chosen: **TypeScript + Vite + Canvas 2D** (not Phaser), with a PWA for offline iPhone play.
