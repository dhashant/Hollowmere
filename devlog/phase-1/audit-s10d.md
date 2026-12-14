# Audit · Phase 1, after S10d (save import, bigger desktop minimap)

| | |
|---|---|
| **Date** | 2026-12-14 |
| **Scope** | Only what `npm run audit:scope` listed: 4 changed files, no new ones (section 3) |
| **Baseline** | The S10c audit; these changes are uncommitted in the working tree |
| **Result** | 1 high-severity bug found and fixed (importing a save never worked); 214 tests; `npm run check` passes |
| **Ledger** | The 4 files are stamped in [audit-ledger.json](../audit-ledger.json) |
| **Next audit** | After S11: run `npm run audit:scope` and audit only what it lists |

[Back to the index](../README.md) · [Phase 1 devlog](devlog.md)

---

## 1. Method

1. Ran `npm run audit:scope`: 4 changed files, none new.
2. **Read the user's exported save** (`hollowmere-save-2026-12-14.json`): it was whole. It holds
   the mainland, 10 finished quests and the S2 layout, and it passes `isSaveData`. So the fault
   was in the import, not the export.
3. **Traced the import:** it parses the file, writes it to the slot and reloads. The reload fires
   `pagehide` (and `visibilitychange`), and both call `game.onSave`. That wrote the game in
   memory over the imported file before the page came back.
4. Read the full diff of the 4 files.
5. Took screenshots: 1280×720 (the new minimap, with the bag panel below it) and 844×390 (the
   phone layout, unchanged).

---

## 2. Findings and fixes

| # | Severity | Finding | Fix |
|---|---|---|---|
| 1 | High | **Import never worked.** The reload after an import saved the running game over the imported file, so the player stayed where they were (here a fresh Saltmarrow start) | `importSave` turns off `game.onSave` before writing (and turns it back on if the write fails). The next load says "Save imported". *Reset* already did this |

---

## 3. Coverage: what was checked, and how deeply

| File | Read | Notes |
|---|---|---|
| src/main.ts | Diff in full, plus the save and load paths | The import fix; `IMPORTED_KEY` in sessionStorage (a flag only, no data) |
| src/ui/style.css | Diff in full | `--mm: 240px` on desktop (the phone block keeps its own). `--panel-h` is now 100vh − 330 px at most, so the panel clears the minimap |
| src/ui/ui.ts | Diff in full | Minimap canvas 480 px |
| src/render/renderer.ts | Diff in full | Minimap badges and the player's square scale with the canvas |

---

## 4. Accepted and deferred: don't re-raise unless something changes

| Item | Decision | Revisit when |
|---|---|---|
| On a 720 px-high desktop window the tab panel is 390 px high, not 470 | Accept: it scrolls, and it's full height from about 800 px | If a panel needs its full height |
| There's no headless test of importing (it needs the DOM, a file and a reload) | Accept: the fix is three lines in `main.ts`, and the cause is documented above | If save handling moves into `game/save.ts` |
| An import doesn't warn when the file is older than the current save | Deferred: offered earlier as part of the save-sync work | When the user asks for save sync |

---

## 5. Verification

- `npm run check`: type-check clean, lint clean, **214 / 214 tests**, build succeeds.
- Screenshots checked: the desktop minimap at 240 px, with the bag panel clear below it; the
  phone layout unchanged.
