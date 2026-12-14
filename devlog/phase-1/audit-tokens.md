# Audit · Phase 1: Token use (lean CLAUDE.md, creatures split)

| | |
|---|---|
| **Date** | 2026-12-15 |
| **Scope** | Only what `npm run audit:scope` listed (section 3) |
| **Baseline** | `d7d305e` (S12a); these changes are uncommitted |
| **Result** | No issues; 277 tests; `npm run check` passes |
| **Ledger** | Stamped in [audit-ledger.json](../audit-ledger.json) |

[Back to the index](../README.md) · [Phase 1 devlog](devlog.md)

## 1. Method

- Moved code by script, not by hand: the creature section of sprites.ts was cut at its two
  section markers and checked for names the rest of the file still uses (none).
- Typecheck, lint, tests and build; a `?sprites=creatures` screenshot (rat, Grisk, sheep, duck).
- CLAUDE.md: every rule kept is either in the new file or moved word for word into docs/13.

## 2. Findings and fixes

None. An unused `CreatureKind` import left in sprites.ts by the split was removed before the check.

## 3. Coverage

| File | Read | Notes |
|---|---|---|
| src/render/creatures.ts | Full (new) | The moved creature section, with its own cache and imports |
| src/render/sprites.ts | Diff in full | Section removed, re-export added, header comment |

## 4. Accepted and deferred

- game.ts (106 KB), ui.ts (80 KB) and renderer.ts (73 KB) stay whole. They're read by searching
  and line ranges, and splitting the `Game` class would be a large change for little saving.
