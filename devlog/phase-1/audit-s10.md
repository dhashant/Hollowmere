# Audit · Phase 1, after S10 (town tier quests, quest hooks, Slaying contracts)

| | |
|---|---|
| **Date** | 2026-12-14 |
| **Scope** | Only what `npm run audit:scope` listed: 21 changed files and 5 new ones (section 3) |
| **Baseline** | The S9 audit; these changes are uncommitted in the working tree |
| **Result** | 9 issues found and fixed (1 medium, 7 low, 1 nit); 208 tests; `npm run check` passes |
| **Ledger** | The 26 files are stamped in [audit-ledger.json](../audit-ledger.json) |
| **Next audit** | After S11: run `npm run audit:scope` and audit only what it lists |

[Back to the index](../README.md) · [Phase 1 devlog](devlog.md)

---

## 1. Method

1. Ran `npm run audit:scope`: 21 changed and 5 new files.
2. Read the full diff of every changed file, and every new file in full.
3. **Walked every quest end to end in headless tests** (`tests/quests-s10.test.ts`), including
   each puzzle's wrong answers and resets.
4. **Checked every placement** with the pathfinder: each quest object, NPC, quest-NPC spot and
   sliver is reachable from the Brindlewick market.
5. **Tuned the Lamp Roads fuse** against real path lengths: the old road, the main road, and a
   detour that lights only the lamps east of Gull Water.
6. **Looked up every key that comes from outside:** the saved `slayTask`, quest vars, and the
   console's `quest` command on the new quests.
7. Took screenshots (1280×720): the harbour's lit pier post and Kip, the old road with its lamps
   and crossing stones, the tied sheaf, the frog by the tower, the woodcutters by the log, and
   all 28 new item icons.
8. Ran the full check.

---

## 2. Findings and fixes

| # | Severity | Area | Finding | Fix | Test |
|---|---|---|---|---|---|
| 1 | Medium | *Lamp Roads* | Walking diagonally costs the same as walking straight, so the detour south to the bridge was nearly free: 37 running ticks against about 33 on the old road. No plain fuse could pass one and fail the other | Each old road lamp adds 3 ticks to the stub as it lights (a lamplighter's seal, hinted by Fen and the journal). Fuse 26 | Pathfinder test on three routes |
| 2 | Low | *Lamp Roads* | A banked parcel stopped the fuse: bank it in Brindlewick, take it out at Nell's office beside the lighthouse | The stub burns while the parcel is owned anywhere; when it burns out it's taken from bag and bank. Fen checks `owned` before giving another | Lamp Roads: fuse |
| 3 | Low | `game.ts` | Crossing stones mirrored the player through the stones, so coming at them from a diagonal said "approach it straight on", which the road made likely | The hop also tries landing straight across on either axis | Lamp Roads: crossing |
| 4 | Low | `dialogues-town.ts` | Wynne's decoy line read which decoy you held after her node action had taken it away, so she said "Hm." | The decoy is noted in a quest var before it's taken | Weeds and Wonders |
| 5 | Low | `objects.ts` | `signalPosts()` read `SIGNAL_POSTS` while the object table was being built, before the constant was defined (a crash on load) | The constants move above the table | Data tests |
| 6 | Low | `objects.ts` | The cold lamp's examine text ("nobody will say why") contradicted the lore everyone tells: it went out the night of the storm | Text updated | — |
| 7 | Low | `objects.ts`, Field tree | Nothing trained Farming, so *Harvest Give* (Farming 10) could never start | Wheat trains Farming; *Flour Power* gives Farming XP instead of Foraging. Skill guides updated | Harvest Give |
| 8 | Low | `tests/data.test.ts` | The "recipes never lose value" rule clashed with the puzzles: the wrong mould fillings and the sputtering candle are meant to be worse | The rule skips recipes that need a non-tradeable quest tool; the sputtering candle and comfrey bandage are priced to pass | Data tests |
| 9 | Nit | `game.ts` | A `say` helper (speech bubble plus chat) was added and never used | Removed | — |

**Checked and fine:**
- **Old saves.** `slayTask` is optional and loads as none. A task id that isn't a real contract
  (`constructor` too) is dropped; counts are clamped (tested). Quest vars are plain numbers.
- **World marks are never saved.** Lit posts, lamps and the tied sheaf are worked out again from
  stages and quest vars on every map entry (`onArea`) and stage change. Loading a save goes
  through `enterMap`, so they're right after a load.
- **Quest NPCs.** Spawned only on their own map while `when` holds, at the nearest free tile.
  One that dies (the glittering rat) is removed, not respawned. Leaving a stage removes them and
  ends any conversation with them.
- **Hook order.** Quest hooks run before an object's own behaviour and return false for anything
  they don't own. Examine has its own path and never reaches a hook.
- **Gates.** Every giver offers its quest only through `canStartQuest`; the not-yet line lists
  the missing needs by name. *Hesper's Candle* needs the Vigil's tier 1 as well (tested).
- **Recipes.** Bandage recipes are hidden until *Bandages* is done; the mould recipes show only
  while you carry the mould.
- **HTML safety.** Every new message, dialogue line and lore text is written in the repo. No
  player text is shown.
- **The tick loop.** `onTick` runs only for quests in progress; only *Lamp Roads* has one, and it
  returns at once unless the parcel is owned.
- **Import cycles.** `data/dialogues` → `dialogues-town` → `quests-town` → `maps/mainland`,
  `objects`, `game/slaying`. None imports dialogues back.

---

## 3. Coverage: what was checked, and how deeply

All read in full (new) or as full diffs (changed).

| Files | Notes |
|---|---|
| `src/data/quests-town.ts` (new) | The ten quests, the drill and triage logic, the fuse, humming |
| `src/data/dialogues-town.ts` (new) | New NPCs' dialogue, the extensions, `extendDialogues` |
| `src/data/slaying.ts`, `src/game/slaying.ts` (new) | Contracts, kills on contract, the board |
| `tests/quests-s10.test.ts` (new) | Every quest, placements, the fuse, saves |
| `src/game/dialogue.ts` | The hooks, `QuestNpc`, new events |
| `src/game/game.ts` | Hook calls, `syncQuestWorld`, `useItem`, fleeing NPCs, held NPCs, known recipes, the candle bench, the glyph shop gate, stall-ban and run-energy rewards, the hop fix, Apply |
| `src/game/entities.ts`, `src/game/save.ts` | `heldUntil`, `questNpc`, `slayTask` |
| `src/game/skills.ts`, `src/data/unlocks.ts` | Skill guide text |
| `src/data/items.ts`, `objects.ts`, `npcs.ts`, `recipes.ts`, `shops.ts`, `lore.ts`, `trees.ts`, `quests.ts`, `dialogues.ts` | Content and links |
| `src/data/maps/brindlewick.ts`, `mainland.ts` | Placements and the old lamp road |
| `src/render/icons.ts`, `src/render/sprites.ts` | New icons, creatures and scenery (screenshots) |
| `src/ui/ui.ts` | Item actions and the food verb in the bag menu |
| `tests/data.test.ts` | The value rule's exemption |

---

## 4. Accepted and deferred: don't re-raise unless something changes

| Item | Decision | Revisit when |
|---|---|---|
| The tutorials' small surprises (lore/04 §9) | Deferred again: S10 was the town quests | The next Saltmarrow or Gullwind pass |
| Bryn is described as lying flat but drawn standing | Accept: NPCs have no poses yet | When NPC poses exist |
| The Straw Sergeant opens with *Talk-to* | Accept: it's how every interactive NPC opens | UI pass |
| The glittering rat has no fight simulation | Accept: it's an ordinary creature, not a boss (combat 12, the quest needs combat 15) | If it gets specials |
| Running the old road on foot (not running) fails the fuse | Accept: Fen says "run" | — |

---

## 5. Verification

- `npm run check`: type-check clean, lint clean, **208 / 208 tests**, build succeeds.
- Screenshots checked: the harbour (lit pier post, Kip), the old lamp road and crossing stones,
  the tied sheaf in Bess's field, the frog by Tobiah's tower, the woodcutters at the log, the bag
  full of the 28 new items.
