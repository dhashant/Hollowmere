# Audit · Phase 1 end (S15a to S15j), as an outside reviewer

| | |
|---|---|
| **Date** | 2026-12-21 |
| **Scope** | Everything `npm run audit:scope` listed after [audit-s14](audit-s14.md): 53 changed and 17 new files (70 files, about 2000 lines added), from S15a (long furniture) to S15j (main chapter 4) |
| **Baseline** | `2e21abb` (S15j pushed); the fixes below are uncommitted |
| **Result** | 4 issues fixed, 7 items accepted or deferred; 400 tests; `npm run check` passes |
| **Ledger** | Stamped in [audit-ledger.json](../audit-ledger.json) |

[Back to the index](../README.md) · [Phase 1 devlog](devlog.md)

## 1. Method

Read the new gameplay code line by line (the delving system, the quarry maps, the quests and
dialogues, and the diffs of the shared systems they touch: crafting, objects, maps, shops, save,
entities). Treated every dialogue node, quest hook and map link as something a player could reach
in an order the tests did not think of.
- **Dead exports:** a script counted every `src` export's uses across `src` and `tests`. Only the
  registry-found ones (`extend*`, `*_QUESTS`, `*_SIDE_QUESTS`, ...) and `checkRegion` (a script
  entry point) have a single use, as expected; one real dead export was found (below).
- **HTML safety:** every `innerHTML` and `h(...)` with an interpolation in the codex, book, journal
  and quest panels against the `escapeHtml` rule. Nothing player-typed or save-carried reaches them
  unescaped.
- **Saves:** the new player fields (`standing`, `oreBox`) are optional and default for older saves;
  the quarry collapse is a flag re-applied on entering the map.
- **Import cycles:** the guard test (`tests/guard.test.ts`) passes with the new
  `systems/maps.ts` to `systems/objects.ts` and `systems/shops.ts` to `systems/delving.ts` edges.
- Typecheck, lint, tests, build, and screenshots of the quarry rim, galleries, hall and gate, the
  clan stone, the survey post and the ore box icon.

## 2. Findings and fixes

1. **Mined ore was lost when the pack filled mid-work (pre-existing, found while adding the ore
   box).** `processActivity` added the ore with no room check and still gave the XP and the "You get
   some ore" message; only the start of the task checked for a free slot. Fixed: a failed add ends
   the activity with "Your inventory is too full" before bait or XP is spent. The start check also
   lets you begin when an ore box is carried. Test: *mining with a full pack*.
2. **Hobb's greeting recursed forever for a Company-side player.** `dialogues-copperhill.ts` wrapped
   `hobb.nodes.a.text` in a function that called `hobbNode.text`, which by then was the wrapper
   itself. The tests only reached Hobb's later nodes, so nothing rendered node `a`. Fixed by keeping
   the original text first. Test: the Company-side test now reads `dialogueText()`.
3. **A saved codex choice could hide everything with no way to clear it.** A saved region id or facet
   value that no longer exists (content moved between versions) filtered every entry out, and a facet
   with fewer than two values has no control to reset it. Fixed in `renderCodex`: a stale region falls
   back to "Here", a stale facet value is dropped.
4. **Dead code:** `hasNpcPicture` (`render/npcPicture.ts`) and `oreBoxContents`
   (`systems/delving.ts`) had no callers; removed, with the import they left behind. The ore box's
   empty loop also carried a redundant `count()` test; simplified.

## 3. Coverage

- **Full:** the new gameplay and data files (`systems/delving.ts`, `map/quarry.ts`, the Copperhill
  and smithing quests and dialogues, `side-mainland.ts`, `codex.ts`, `codexModel.ts`, `data/codex.ts`),
  the diffs of `crafting.ts`, `objects.ts`, `maps.ts`, `shops.ts`, `shop.ts`, `save.ts`, `entities.ts`,
  `game.ts`, `inventory.ts`, `items.ts`, `objects.ts`, `shops.ts`, `npcs.ts`, `trees.ts`, `lore.ts`,
  and the S15g to S15j tests.
- **Partial:** the large UI and renderer files changed by the codex and world map work (`book.ts`,
  `codexQuests.ts`, `journal.ts`, `quests.ts`, `ui.ts`, `hud.ts`, `renderer.ts`, `ground.ts`,
  `worldmap.ts`, `minimap.ts`, `bench.ts`, `main.ts`, `debug.ts`): the HTML-safety scan, the
  changed functions, and screenshots, but not every line.
- **Automated:** sprites and icons (`quarry.ts`, `furniture.ts`, `riverroad.ts`, `townlife.ts`,
  `basics.ts`, `interface.ts`, `npcPicture.ts`), `style.css`, the map placements
  (`mainland.ts`, `brindlewick.ts`, `saltmarrow.ts`, `layout.ts`, `builder.ts`), the rehearsal pack
  edits, `regions/types.ts`, the manifests, and the older tests touched only to follow a rename.

## 4. Accepted and deferred

1. **Standing has no screen.** `Player.standing` is saved and changed by *The Company Way* but only
   shows in dialogue. A reputation view belongs with the next branching quest (S16, *Warchief's Toll*).
2. **`warrens_open` is read by nothing yet.** It is set for the Company branch and waits for the
   Kobold Warrens (S16).
3. **The ore box only catches mined ore**, not ore dropped by creatures.
4. **The *Company Way* journal's last entry is the same for both branches** (it is keyed by stage).
   The difference shows in the world and in the NPCs' lines.
5. **`quests-mossgrove` still has a value import cycle** (on the guard test's allowlist, with
   `quests.ts` and `game/trees.ts`).
6. **The rehearsal pack and `testfield` ship in production builds.** Gating them out is a decision
   for the start of Phase 2.
7. **Sourceless items:** `lamp_adept`, and `kragmaw_plate` and `crucible_cape`, which docs/03
   documents as placeholders for later phases.

## 5. Verification

- `npm run check`: typecheck, lint, 400 tests and the production build pass.
- New tests for each fix: *mining with a full pack* (item 1), the Company-side Hobb greeting
  (item 2). Item 3 has no unit test: it is a render-time guard.
- Screenshots after the quarry slices (rim, galleries, hall, gate, clan stone, survey post, ore box
  icon). Not re-shot after the fixes: none of them change what is drawn.
