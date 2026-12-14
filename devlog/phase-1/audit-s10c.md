# Audit · Phase 1, after S10c (map panning, readable quest letters)

| | |
|---|---|
| **Date** | 2026-12-14 |
| **Scope** | Only what `npm run audit:scope` listed: 9 changed files, no new ones (section 3) |
| **Baseline** | The S10b audit; these changes are uncommitted in the working tree |
| **Result** | No new issues in the changed code. One content gap (quest letters only in the lore journal) fixed across 3 quests; 214 tests; `npm run check` passes |
| **Ledger** | The 9 files are stamped in [audit-ledger.json](../audit-ledger.json) |
| **Next audit** | After S11: run `npm run audit:scope` and audit only what it lists |

[Back to the index](../README.md) · [Phase 1 devlog](devlog.md)

---

## 1. Method

1. Ran `npm run audit:scope`: 9 changed files, none new.
2. Read the full diff of every changed file.
3. **Walked all 22 quests' journals and givers' dialogue** for anything the player needs: tools,
   materials, levels, letters and notes. For each, checked whether it is handed over, sold
   nearby, or pointed to in the journal.
4. **Tested in headless play:**
   - each of the three letters is handed over when its quest starts
   - Hesper's letter is handed over again when it's lost
5. Took screenshots (844×390): the three letter icons in the bag, the letter's *Read* menu, and
   the world map panned so the west coast sits in the middle.

---

## 2. Findings and fixes

| # | Severity | Finding | Fix |
|---|---|---|---|
| 1 | Medium (content) | *Wick and Wax*, *Hesper's Candle* and *Harvest Give* refer to a letter or rhyme that was only added to the lore journal: nothing in the bag, and no hint where to look | Readable items with `lore`: *Hesper's letter*, *Hesper's second letter*, the *Give rhyme*. Each giver hands it over and gives it again if lost; *Read* opens the lore journal; the journals say so. The lore message names the Quests tab |
| 2 | Low (content) | *Hesper's Candle* didn't say where to get the wax and wick for the mould | The journal says Corra sells them |

---

## 3. Coverage: what was checked, and how deeply

| File | Read | Notes |
|---|---|---|
| src/render/renderer.ts | Diff in full | `place`: zoomed in, the centre can be any point of the map |
| src/data/items.ts | Diff in full | `ItemDef.lore`, three letters (non-tradeable, value 0) |
| src/render/icons.ts | Diff in full | `letter` icon, `letter:rhyme` variant |
| src/data/dialogues-town.ts | Diff in full | Letters given on accept and again in the reminders |
| src/data/quests-town.ts | Diff in full | Journal text |
| src/ui/ui.ts | Diff in full | *Read* in the bag menu; `LORE[lore]` is safe because the data test proves every `lore` id exists |
| src/game/game.ts | Diff in full | Lore message text |
| tests/data.test.ts, tests/quests-s10.test.ts | Diff in full | New checks |

---

## 4. Accepted and deferred: don't re-raise unless something changes

| Item | Decision | Revisit when |
|---|---|---|
| The joystick still feels poor to the user | Deferred: a full redesign is queued for a later update, at the user's request | The next controls session |
| *Read* also adds the lore piece if it's missing (an old save holding the item but not the piece) | Accept: harmless, and it repairs such saves | — |

---

## 5. Verification

- `npm run check`: type-check clean, lint clean, **214 / 214 tests**, build succeeds.
- Screenshots checked: the letters in the bag and their menu, and the west coast panned to the
  middle of the world map.
