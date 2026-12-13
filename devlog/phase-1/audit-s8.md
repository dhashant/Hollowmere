# Audit · Phase 1, session S8 (the Sewers, the boss framework and Rat-King Grisk)

| | |
|---|---|
| **Date** | 2026-12-13 |
| **Scope** | Only what `npm run audit:scope` listed: 17 changed files and 4 new ones (section 3) |
| **Baseline** | Commit `76afcd1` (S7); S8 is uncommitted in the working tree |
| **Result** | 6 issues fixed during the build and review (1 medium, 5 low); 149 → 164 tests; `npm run check` passes |
| **Ledger** | The 21 files are stamped in [audit-ledger.json](../audit-ledger.json) |
| **Next audit** | After S9: run `npm run audit:scope` and audit only what it lists |

[Back to the index](../README.md) · [Phase 1 devlog](devlog.md)

---

## 1. Method

1. Ran `npm run audit:scope`: 17 changed and 4 new files, nothing deleted.
2. Read the four new files line by line (`src/data/maps/sewers.ts`, `src/game/bossSim.ts`,
   `tests/sewers.test.ts`, `tests/boss.test.ts`), and the full diff since the S7 audit of every
   changed file.
3. **Walked the boss rules through, tick by tick:**
   - the order inside a tick (the player moves and swings before NPCs act), so a step or a hit on a
     strike's own tick still counts
   - a hit that lands on the strike's tick, a miss, the killing blow during a wind-up, an arrow
     or spell landing a tick later
   - phase 2 starting mid-wind-up
   - leaving the map, dying, the leash and a reload mid-fight
   - adds killed, adds left alive when Grisk falls, and adds removed while an arrow is in flight
4. **Walked the map and quest through:**
   - with the sluice shut and with it open
   - a save south of the sluice, reloaded (gates shut again)
   - the pipe at Agility 1 and 5
   - both shortcut ends before and after the quest
   - killing Grisk before finding the lair
   - giant rats killed in town while the quest is at stage 10
5. **Checked outside input:**
   - The new save field `homeTpAt` is clamped to `[0, now + 20 minutes]`.
   - Boss lines are drawn on the canvas (`fillText`) and written to chat from fixed data. Nothing
     the player types reaches them.
6. **Ran the simulator** over 100 seeds per check, and checked that a seed gives the same result
   twice.
7. **Took screenshots:**
   - at 844×390, 2×: the gnash wind-up with Grisk's intro bubble and the boss bar, the cellar with
     the crown worn, the tunnel and channel, the pipe, and the sluice gate
   - at 1280×720: the slam telegraph, and the Magic tab with *Lantern's Return*

---

## 2. Findings and fixes

| # | Severity | Area | Finding | Fix | Test |
|---|---|---|---|---|---|
| 1 | Medium | `game.ts` (`killNpc`) | The boss was reset before it was marked dead, and the reset heals a living boss: Grisk was put back to full HP as he died | Mark dead first, then reset | "summoned adds never respawn" (Grisk stays down) |
| 2 | Low | `game.ts` (`resetBoss`) | An arrow or spell in flight at an add removed by a reset could still land on it and drop its loot | Pending hits on summoned adds are dropped with them, and the player stops targeting them | Read through |
| 3 | Low | `bossSim.ts` | `messages.slice(-0)` returned the whole chat on ticks with no new message, so interrupts were miscounted (385 a fight) | Only slice when there are new messages | Simulator stats (about 2 a fight) |
| 4 | Low | `renderer.ts` | The "! MOVE !" cue was wider than a tile and covered the player standing next to the boss | Smaller cue, closer to the boss's head | Screenshot |
| 5 | Low | `sprites.ts` | Sewer water showed a grid of light tile centres; the three sluice tiles looked like three crates | Water is flat with sparse ripples; the gate spans the full tile | Screenshots |
| 6 | Low | `quests.ts` | Stage 10's marker pointed into the sewers, so it didn't show in town, where the player is when the step starts | The marker is on the Goose trapdoor | Screenshot |

**Checked and fine:**
- **Telegraph timing.** A wind-up started on tick T strikes on T + `windup`. The player gets
  `windup` moves to leave, enough to clear a 3×3 square from its centre. On the strike's own tick
  the player moves first, so a last-moment step out of reach counts.
- **Interrupts.** Only damage above 0 interrupts. Melee calls `hitBoss` after the hit, and ranged
  and magic call it when they land. A killing blow interrupts, then the kill resets the state.
- **Resets.** No target means a reset on the boss's next turn. That covers walking away (map
  change clears targets), death (the respawn clears them) and the leash. Areas aren't saved, so a
  reload is a fresh fight.
- **Adds.** They are not in the map's spawns. They're removed when killed, on a reset, and when
  the boss falls. They never respawn.
- **Sluice gates.** They stay open for the session. A reload shuts them again, but there is a
  second valve beyond them, so nobody is shut in. Pathfinding treats a shut gate as a wall.
- **Shortcut.** Both the grate and the rungs check the flag before following the link. The flag is
  set in Pell's completion rewards.
- **Quest.** Giant rats count only on the sewers map. Killing Grisk at stages 10–30 moves to
  stage 40, so a player who skips ahead isn't stuck.
- **Lantern's Return.** It won't cast within 10 ticks of combat, while travelling or at 0 HP. The
  cooldown is an absolute tick, and the tick count is saved, so it survives a reload. Saves from
  before S8 load as ready. The panel refreshes each minute and when the cooldown ends.
- **Bosses ignore the combat-level check for aggression**, so a strong player is still challenged
  in the lair (Grisk only aggroes within 5 tiles of his spawn).

---

## 3. Coverage: what was checked, and how deeply

**Full** (new files line by line; changed files through the full diff since the S7 audit):

| Files | Notes |
|---|---|
| `src/data/maps/sewers.ts` (new) | Layout, links, the pipe, valves, spawns; reachability tested |
| `src/game/bossSim.ts` (new) | Both bots, the safe-tile search, result counting, determinism |
| `tests/sewers.test.ts`, `tests/boss.test.ts` (new) | Read line by line |
| `src/game/game.ts`, `src/game/entities.ts`, `src/game/save.ts`, `src/game/debug.ts`, `src/core/constants.ts` | Boss tick, interrupts, summons and resets, the valve, shortcut locks, agility text, home teleport and its saved cooldown, the `boss` command |
| `src/data/npcs.ts`, `src/data/items.ts`, `src/data/objects.ts`, `src/data/quests.ts`, `src/data/dialogues.ts`, `src/data/maps/brindlewick.ts`, `src/data/maps/index.ts` | Boss types, Grisk and sewer rats, the crown, the sewer objects, *Rats in the Cellar*, Pell's dialogue, the trapdoor and grate links |
| `src/render/renderer.ts`, `src/render/sprites.ts`, `src/render/icons.ts` | Telegraphs, cues, bubbles, boss bar; the new sprites and icons |
| `src/ui/ui.ts`, `src/ui/style.css` | The *Lantern's Return* tile and its cooldown style |

---

## 4. Accepted and deferred: don't re-raise unless something changes

| Item | Decision | Revisit when |
|---|---|---|
| Grisk drops iron as a stand-in for Warbone, so the careless check runs in iron, which is weaker than Warbone will be | Deferred (docs/08 §1) | S13, when Warbone exists |
| The skilled bot fights in melee, though the Sewers are the tier 1 *ranged* dungeon | Accept: ranged gear tiers come with Warbone's style pieces; melee is what a player has now | S13 |
| The fight takes about 4.4 minutes in the simulator (a lot of it walking off telegraphs) | Accept for now: the user's playtest decides | After the S8 playtest |
| Sewer walls use the generic wall look, like the kitchen cellar | Deferred: each dungeon gets a themed tileset with the style-dungeon passes (docs/04) | When dungeon tilesets are designed |
| The boss bar, cues and bubbles are drawn by the renderer and have no headless test | Accept: the state underneath is tested; the drawing is checked on screen | If a DOM test setup is added |
| Sluice gates reset on reload | Accept: a second valve beyond them, and the pipe | — |

---

## 5. Verification

- `npm run check`: type-check clean, lint clean, **164 / 164 tests**, build succeeds.
- Simulator (100 seeds each):
  - skilled bot in iron: 100/100 wins, about 435 ticks, 6 of 10 herring left
  - skilled bot in bronze: 100/100 wins, about 445 ticks, 5 herring left
  - careless bot in iron: 0/100 wins, dead in about 141 ticks after about 10 specials
- Screenshots at 844×390, 2×:
  - the gnash wind-up with HIT!, Grisk's speech bubble and the boss bar
  - the cellar, with the player wearing the crown
  - the tunnel, its channel and the plank bridge
  - the pipe
  - the sluice gate
- Screenshots at 1280×720: the slam telegraph (MOVE!) and the Magic tab with *Lantern's Return*.
