# Audit · Phase 1, after S9 (quest trees, XP lamps, lore journal, waking stage)

| | |
|---|---|
| **Date** | 2026-12-14 |
| **Scope** | Only what `npm run audit:scope` listed: 12 changed files and 4 new ones (section 3) |
| **Baseline** | The S8d audit; these changes are uncommitted in the working tree |
| **Result** | 4 issues found and fixed (all low); 186 tests; `npm run check` passes |
| **Ledger** | The 16 files are stamped in [audit-ledger.json](../audit-ledger.json) |
| **Next audit** | After S10: run `npm run audit:scope` and audit only what it lists |

[Back to the index](../README.md) · [Phase 1 devlog](devlog.md)

---

## 1. Method

1. Ran `npm run audit:scope`: 12 changed and 4 new files.
2. Read the full diff of every changed file, and every new file in full.
3. **Checked the tree data against `docs/lore/04-quests.md` §2–§4**, line by line:
   - each tier's needs
   - each chapter's gates
   - every cross-requirement in the §4 table
4. **Looked up every key that comes from outside:** save files, console arguments and the
   `?journal=` URL parameter.
5. Took screenshots of the new views on the phone (844×390 at ×2) and on the desktop (1280×720):
   - the Trees view
   - a tree's tiers
   - the story
   - a lore set
   - the lamp picker
   - a quest journal
6. Ran the full check.

---

## 2. Findings and fixes

| # | Severity | Area | Finding | Fix | Test |
|---|---|---|---|---|---|
| 1 | Low | `save.ts`, `game.ts`, `debug.ts`, `ui.ts` | The lore and journal lookups used plain object indexing. So `constructor` passed as a lore id from a save, and `lore constructor` in the console crashed on `set.name`. A crafted `?journal=tree:constructor` link crashed the tree journal | `Object.hasOwn` for lore ids, tree keys, lore-set keys and quest ids in the journal | `trees.test.ts`: lore journal |
| 2 | Low | `style.css` | The tier-row border and padding also applied to the needs list nested inside each row, so every need had its own dashed line | Child selector (`ol.tiers > li`); needs are now inline chips, shown only on locked tiers | Screenshot |
| 3 | Low | `data/trees.ts`, lore/04 | *What Grisk Ate* (Shard Hunt T2) needed Slaying 10, but there is no way to train Slaying until that quest starts the tasks | The gate is combat 15. The lore doc is updated | `trees.test.ts`: reachability |
| 4 | Low | `ui.ts` | The missing pages in a lore set were full-height sections | They are now one dim line each | Screenshot |

**Checked and fine:**
- **Old saves.** The new `lore` field is optional. A save without it loads as an empty journal.
  Unknown and repeated ids are dropped (tested).
- **Saves mid-quest.** *Tall Tales* now also needs *Mending Ways*. Only the start is gated, so a
  save already on *Tall Tales* plays on as before.
- **No story names leak into the UI.** Unbuilt tiers and chapters show "???" with their number and
  label. Needs that point at them read "The Deep, tier 4" or "Chapter 9 of the story".
- **HTML safety.** Every string the new views show is data written in the repo: tree names, need
  texts, lore texts and labels. The journal key from the URL is only used to look things up, and
  is never written into the page.
- **Lamps.**
  - Lamps can't be sold or traded.
  - Rubbing a lamp checks the skill name, takes the lamp only after that check, and gives XP
    through `addXp` (so level-ups and XP drops work as usual).
  - The picker uses the bag slot it was opened for. If the bag changes first, it uses whatever
    lamp is now in that slot, or does nothing.
- **The tick loop is untouched.** Tree states are worked out when a panel is drawn.
  `waking()` reads flags and quest stages only.
- **Import cycles.** `data/dialogues` → `game/trees` → `data/quests` and `data/trees`. None of
  them imports dialogues back.

---

## 3. Coverage: what was checked, and how deeply

**Full** (the full diff since the S8d audit, or the whole file if new):

| Files | Notes |
|---|---|
| `src/data/trees.ts` (new) | 14 trees, 12 chapters, side and tutorial quests, `QUEST_PLACE` |
| `src/data/lore.ts` (new) | 7 sets, 1 piece |
| `src/game/trees.ts` (new) | Needs, tier states, `canStartQuest`, place lines, waking |
| `tests/trees.test.ts` (new) | Data integrity, label ladder, reachability, tier states, lamps, lore and saves |
| `src/data/dialogues.ts` | Brannick's tree gate (`nonets`), Aldous's `song` node |
| `src/data/items.ts` | `lamp` on items, two lamps |
| `src/game/dialogue.ts` | `difficulty: Label` |
| `src/game/entities.ts` | `player.lore` |
| `src/game/game.ts` | `lampXp`, `rubLamp`, `addLore` |
| `src/game/save.ts` | `lore` saved and cleaned on load |
| `src/game/debug.ts` | `lore` command |
| `src/main.ts` | `?qview=`, `?lamp=1` |
| `src/render/icons.ts` | The `lamp` icon |
| `src/ui/ui.ts` | Quests views, tree, story and lore journals, the lamp picker, `placeMenu` |
| `src/ui/style.css` | Tree rows, pips, tier list, needs, lore pages, the picker grid |
| `tests/gullwind.test.ts` | *Tall Tales* now needs *Mending Ways* |

---

## 4. Accepted and deferred: don't re-raise unless something changes

| Item | Decision | Revisit when |
|---|---|---|
| Three Master tiers (Root & Remedy T6, Field T6, Shard Hunt T6) need chapter 10, which is labelled Legend | Accept for now. The label rule as written covers the tiers a tier needs, not chapters. Their level gates (70) make them late anyway | Balance pass (S22) |
| No quest gives a lamp or a lore piece yet | Deferred: the S10 town quests are the first to give them | S10 |
| The tutorials' small surprises (lore/04 §9) | Deferred to S10, which touches the same towns | S10 |
| Grandmaster shows 5 stars, like Legend | Accept: the label text tells them apart | — |
| The waking stage has no effect in the world yet | Accept: only Faint exists until chapter 5 is built | S16 |

---

## 5. Verification

- `npm run check`: type-check clean, lint clean, **186 / 186 tests**, build succeeds.
- Screenshots checked: the Trees view, Tide & Hearth's tiers (phone), the story (desktop), a lore
  set (phone), the lamp picker (phone), the *Tall Tales* journal (desktop).
