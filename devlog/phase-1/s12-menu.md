# Phase 1 · S12 · Tutorial island and opening menu

2026-12-16 · [Phase 1 log](devlog.md)

### 11:15 · Preparing the first experience

**Asked:** refresh the tutorial island and add an opening menu before the Windows playtest build.

**Done:**
- Added an opening menu with rotating in-game scenery, version, shared joystick setting, three
  save slots and backup import; kept the original save in slot 1 and confirmed replacements.
- Kept the simulation and autosaves stopped until a slot is chosen, protected damaged saves and
  made in-game saves, imports and the return to menu respect the selected slot. Prepared the app
  shell for offline use as soon as the menu opens.
- Added coastal relief, worn ground, habitat plants and ambient wildlife to Saltmarrow without
  moving its routes or quest locations; corrected outdated combat guidance.
- Checked slot isolation and tutorial routes; `npm run check` passed (300 tests). Inspected phone
  and desktop screenshots and exercised menu, save, import, settings and an offline restart.

**Files:** `src/main.ts`, `src/game/save.ts`, `src/ui/`, `public/sw.js`, `src/data/maps/saltmarrow.ts`,
`src/data/dialogues.ts`, `tests/save-slots.test.ts`, `tests/game.test.ts`,
`tests/service-worker.test.ts`, `docs/08-mainland-phase1.md`, `docs/13-architecture.md`.
