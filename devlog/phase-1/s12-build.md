# Phase 1 · S12 · Windows playtest build and creation vision

2026-12-16 · [Phase 1 log](devlog.md)

### 12:05 · Preparing the playtest

**Asked:** make a shareable Windows installer and incorporate player-creation feedback into the plan.

**Done:**
- Packaged the offline game in an unsigned per-user Electron/NSIS installer; documented installation,
  save backups, transfers and the clean-machine test still needed.
- Checked the unpacked desktop app's menu, save/restart, replacement confirmation and backup
  export/import. `npm run check` passed (300 tests).
- Recorded optional, safely validated player creation and AI assistance as a future product vision,
  preserving the original game and offline play; corrected a stale tutorial journal instruction.
- Kept the installable phone web app ready for an HTTPS host, with its icons in the offline shell.

**Files:** `desktop/main.cjs`, `package.json`, `package-lock.json`, `README.md`, `public/sw.js`,
`tests/service-worker.test.ts`, `src/data/quests.ts`, `docs/00-overview.md`,
`docs/08-mainland-phase1.md`, `docs/13-architecture.md`, `docs/14-player-creation.md`.
