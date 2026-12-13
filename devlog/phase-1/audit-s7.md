# Audit · Phase 1, session S7 (Brindlewick's quests and the quest helpers)

| | |
|---|---|
| **Date** | 2026-12-13 |
| **Scope** | Only what `npm run audit:scope` listed: 20 changed files and 1 new one (section 3) |
| **Baseline** | Commit `cbd41b9` (S6); S7 is uncommitted in the working tree |
| **Result** | 4 issues fixed during the build and review (1 medium, 3 low); 135 → 149 tests; `npm run check` passes |
| **Ledger** | The 21 files are stamped in [audit-ledger.json](../audit-ledger.json) |
| **Next audit** | After S8: run `npm run audit:scope` and audit only what it lists |

[Back to the index](../README.md) · [Phase 1 devlog](devlog.md)

---

## 1. Method

1. Ran `npm run audit:scope`: 20 changed and 1 new file, nothing deleted.
2. Read `tests/quests-s7.test.ts` line by line, and the full diff since the S6 audit of every
   changed file.
3. **Walked the new rules through:**
   - the three task kinds: a visit on another map (not counted), two places in range at once, a talk
     that ends by walking away (cancel) instead of the last option, talking to the same person twice,
     a hand-in with a full bag, a final hand-in
   - every stage of the four quests, including losing the grey stalk, the flour, the hammer or the
     charm partway
   - the stages each NPC's dialogue chooses when two quests want them at once (Bess, Odo and Wynne
     in *The Lantern's Call* and their own quests)
   - fog: first visit, a save from before S7, a save whose cell count isn't a multiple of 4, a junk
     `explored` value, and a charted map
4. **Checked the map with tests:** all 8 of Fen's places have a walkable tile in range that can be
   reached from the ferry.
5. **Checked outside input:**
   - Nothing new is typed by the player or read from a URL.
   - The new save field `explored` is checked against a hex pattern with a length cap before it's
     read; anything else is dropped.
   - Dialogue text with computed values only uses numbers and fixed strings.
6. **Took screenshots** at 844×390, 2×, and 1280×720: the fogged world map with Fen's places, the
   talk markers, the grey wheat and the chicken mask, Duchess in the graveyard, the new icons, the
   tracker's progress lines and the journal checklist.

---

## 2. Findings and fixes

| # | Severity | Area | Finding | Fix | Test |
|---|---|---|---|---|---|
| 1 | Medium | `renderer.ts` (markers) | During a talk task (*The Lantern's Call*, stage 10) the map fell back to the quest's start marker and sent the player to Aldous, who has nothing new to say | Talk tasks mark each person still to talk to, like visit tasks mark places | `talksLeft` in the Lantern's Call test; screenshot |
| 2 | Low | `renderer.ts` (markers) | Bess and Odo each showed two identical markers, one for *The Lantern's Call* and one for their own quest's start | Identical markers (same tile and label) are shown once | Screenshot |
| 3 | Low | `game.ts` / `quests.ts` (hand-in) | *Flour Power*'s last hand-in moved to stage 50, which has no journal entry; had `completeQuest` not followed at once, the journal would have shown a stale step | A final hand-in points at the last stage and leaves completing to `completeQuest` | New data test: every task's next stage has a journal entry |
| 4 | Low | `dialogues.ts` / `npcs.ts` | Duchess was "a brown hen" in the text, but the chicken sprite is white | The text says white | Screenshot |

**Checked and fine:**
- **Talk tasks.** A conversation counts when it starts, but the stage only moves on when it ends
  (normally or by walking away), so the NPC's opening line is chosen from the old stage. Each NPC
  counts once.
- **Visit tasks.** Only places on the current map are checked, and the loop stops when the stage
  moves on, so one tick can't double-count.
- **Hand-ins.** Items are checked before any are taken. Bess's flour, Wynne's charm and Odo's mask
  are given after items leave the bag; a full bag drops a reward at your feet, as elsewhere.
- **Lost items.** The grey stalk can be pulled again while Aldous is waiting for it, but only one
  is held at a time. Wynne replaces the charm. Once *Flour Power* reaches stage 30 the mill is
  open, so lost flour can be ground again.
- **The windmill.** Using any item on it before stage 30 goes to the quest step (a hammer used on
  it fixes the brake), so grain can't be ground early.
- **Two-bite food.** The half pie goes back into the same slot; pies don't stack, so nothing merges.
- **Fog.** Cells are resized without losing what was seen. The world-map haze is rebuilt only when
  the number of seen cells changes.
- **Older saves.** Without `explored` the mainland starts fogged, and the cells around the player
  are revealed on the first tick. The new quests start at stage 0.

---

## 3. Coverage: what was checked, and how deeply

**Full** (new files line by line; changed files through the full diff since the S6 audit):

| Files | Notes |
|---|---|
| `tests/quests-s7.test.ts` (new) | Read line by line |
| `src/game/game.ts`, `src/game/dialogue.ts`, `src/game/entities.ts`, `src/game/save.ts` | Tasks, progress, hand-ins, fog, two-bite food, altar healing, windmill and grey wheat, offer location, cook event |
| `src/data/quests.ts`, `src/data/dialogues.ts` | The four quests' stages, tasks, markers and rewards; every branch of the five quest givers and Duchess |
| `src/data/items.ts`, `src/data/objects.ts`, `src/data/recipes.ts`, `src/data/npcs.ts` | New items, the grey wheat, flour and pie recipes, Duchess |
| `src/data/maps/brindlewick.ts`, `src/data/maps/mainland.ts`, `src/data/maps/builder.ts` | Grey wheat and Duchess placement, region landmarks, `fog` |
| `src/render/renderer.ts`, `src/render/characters.ts`, `src/render/icons.ts`, `src/render/sprites.ts` | Fog image, task markers, hidden landmarks, chicken mask, new icons and sprite |
| `src/ui/ui.ts`, `src/ui/style.css` | Tracker progress line, journal checklist |
| `tests/data.test.ts` | The new task cross-reference check |

---

## 4. Accepted and deferred: don't re-raise unless something changes

| Item | Decision | Revisit when |
|---|---|---|
| The fog haze is cached by map and number of seen cells; importing a different save with the same count on the same map would reuse the old haze until the next cell is seen | Accept: rare, and fixes itself within a few steps | If it's noticed |
| *The Unfinished Map* visits 8 places in Gullwind and Brindlewick, not "the 8 hubs" of the old plan | Accept: the other hubs don't exist yet (docs/08 §1) | When the regions arrive, if the quest should grow |
| *The Lantern's Call* ends pointing at Mossgrove, which stays behind the gate | Deferred: *Roots of Rot* and Mossgrove are S9–S14 | S9 |
| Duchess can be talked to (clucks) before *A Hen's Tale* starts | Accept: a hint, and harmless | — |
| No headless test for the world-map haze or the markers (they're drawn by the renderer) | Accept: the logic underneath (`seen`, `placesLeft`, `talksLeft`) is tested; the drawing is checked on screen | If a DOM test setup is added |

---

## 5. Verification

- `npm run check`: type-check clean, lint clean, **149 / 149 tests**, build succeeds.
- Screenshots at 844×390, 2×:
  - the grey wheat at the top of the field, with the player wearing the chicken mask
  - Duchess in the graveyard, and her dialogue with the charm
  - the inventory with flour, uncooked pie, meat pie, half a pie, grey stalk, charm and mask
  - the tracker with three quests and their progress lines, and the *Flour Power* journal checklist
- World map at 1280×720: the fog with Fen's 8 places marked, and the talk markers for *The
  Lantern's Call* (one per person).
