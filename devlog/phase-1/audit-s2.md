# Audit · Phase 1, session S2 (Magic and Devotion tabs, joystick chat strip)

| | |
|---|---|
| **Date** | 2026-12-13 |
| **Scope** | Only what `npm run audit:scope` listed: 12 changed files, no new ones (section 3) |
| **Baseline** | Commit `e17a33f` (S1); S2 is uncommitted in the working tree |
| **Result** | 2 issues found in the S2 work and fixed; 1 accepted; 80 → 86 tests; `npm run check` passes |
| **Ledger** | The 12 files are stamped in [audit-ledger.json](../audit-ledger.json) |
| **Next audit** | After S3: run `npm run audit:scope` and audit only what it lists |

[Back to the index](../README.md) · [Phase 1 devlog](devlog.md)

---

## 1. Method

1. Ran `npm run audit:scope`: 12 changed files (the S2 work and the chat strip), with nothing new
   or deleted.
2. Read the full diff of each changed file. The unchanged parts match their ledger hashes from the
   S1 and Phase 0.5 audits.
3. Followed each new path:
   - tab selection from the bar, the F-keys, the cog and `?tab=`
   - the Devotion orb (tap and long-press)
   - favourites on and off, with no points and with locked favourites
   - casts-left counting, and favourites through save → load
4. Checked layout on screen:
   - iPhone SE 667×375, standard 844×390 and Pro Max 932×430
   - each with and without the joystick, and with the Magic, Devotion, Combat and Inventory panels
     open
   - desktop at 1280×720
5. Checked that all text pointing players to spells and blessings now names the right tab: quest
   hints, journal, Maren's dialogue and skill guides.
6. Wrote a test for each fix, and confirmed the favourites test fails with its fix reverted.

---

## 2. Findings and fixes

Severity is as in the Phase 0.5 audit. Both were found in new S2 code before it was committed.

| # | Severity | Area | Finding | Fix | Test |
|---|---|---|---|---|---|
| 1 | Low | `game.ts` | `quickBless` with 0 Devotion points printed one identical "no points" warning per favourite. With every favourite still locked, it did nothing and printed nothing | Checks once: "none unlocked yet", or "no points left", then turns on the unlocked ones | `quick blessings warn once…` (fails with the fix reverted) |
| 2 | Low | `game.ts` (`castsLeft`) | A spell with no glyph cost would report `Infinity` casts | No such spell exists; a data test now requires every spell to use at least one real glyph | `every spell uses at least one real glyph…` |

**Checked and fine:**
- `?tab=` now accepts only names in `TABS`. Before, an unknown name opened an empty panel.
- **Save:**
  - Favourites keep only real blessing ids, once each.
  - Older saves load with no favourites.
  - Blessings stay saved as before.
- **HTML:** the new tiles and the points bar build `innerHTML` only from `src/data` names and
  numbers.
- **Layout:** with 7 tabs, nothing overlaps the minimap, orbs, cog, chat, joystick or action button
  at the three phone sizes. Phone tabs stay at 38 px.
- **Text:** the old "Combat tab" wording remains only where it is still correct (combat styles).

---

## 3. Coverage: what was checked, and how deeply

**Full** (the whole diff, read on top of the earlier full or partial reads):

| Files | Notes |
|---|---|
| `src/ui/ui.ts` | `TABS`, tab bar, cog, Devotion orb, F1–F7, Magic and Devotion panels, Combat trimmed, chat line count in joystick mode |
| `src/ui/style.css` | Cog, ability tiles, points bar, phone tab size /8, chat strip in joystick mode, tracker height in joystick mode |
| `src/game/game.ts`, `src/game/entities.ts`, `src/game/save.ts` | `castsLeft`, `blessingDrain`, favourites and `quickBless`; `favBlessings` field and save |
| `src/main.ts` | `?tab=` validation |
| `src/render/icons.ts` | `spell:*` and `bless:*` icons (also checked on screen) |
| `src/data/dialogues.ts`, `src/data/quests.ts`, `src/data/magic.ts`, `src/game/skills.ts` | Wording only |
| `tests/game.test.ts` | 5 new tests |

`tests/data.test.ts` changed during this audit (the spell glyph test). It's stamped with this report.

---

## 4. Accepted and deferred: don't re-raise unless something changes

| Item | Decision | Revisit when |
|---|---|---|
| A panel redraws whenever game state changes. Holding a Devotion tile while a point drains (or a tick changes the bag) can cancel the long-press. Inventory has always worked the same way | Accept. It's rare, and only costs a second press | When panels become modules with targeted updates |
| Settings has no keyboard shortcut since F6 became Magic | Accept. The cog is always visible, and Escape closes panels | If players ask for one |
| Two favourites that boost the same stat: the later one replaces the earlier, as with manual toggling | Accept. That's the existing one-per-stat rule | When more blessings arrive (Phase 1 S13+) |

---

## 5. Verification

- `npm run check`: type-check clean, lint clean (47 files), **86 / 86 tests**, build succeeds.
- Regression test 1 was confirmed to fail with its fix reverted.
- Screenshots of the production build:
  - standard phone: the Magic tab
  - SE: the Devotion tab; the Magic tab with the joystick; the chat strip with no panel open
  - Pro Max: the Combat tab (styles only); the Devotion tab with the joystick and chat strip
  - standard phone: the Inventory panel with the joystick and chat strip
  - desktop: the Devotion tab, the bottom bar with 7 tabs, and the cog on the minimap
