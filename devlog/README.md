# Hollowmere developer log

Every change to the game, one small file per session, grouped by phase, with each phase's audit
beside it. Times are
local (AEDT, UTC+11). The design plan and its phases are in
[docs/00-overview.md](../docs/00-overview.md).

| Phase | Scope | Status | Log | Audits |
|---|---|---|---|---|
| Planning | Design docs 00–07 | Done, 2026-12-13 | [devlog](planning/devlog.md) | — |
| Phase 0 | Engine foundation, Saltmarrow Isle tutorial island | Done. Commit `7ab2831` | [devlog](phase-0/devlog.md) | Covered by the Phase 0.5 audit |
| Phase 0.5 | Playtest polish, Phase 1 plan, first full audit | Done. Polish in `7198b1c` and `3ee3d5d`; audit and devlog split committed | [devlog](phase-0.5/devlog.md) | [audit](phase-0.5/audit.md) (full codebase) |
| Phase 1 | Economy, new tabs, mainland early game, 23 sessions | In progress: S1 `e17a33f`, S2 `57c0d03`, S3 `4f5563a`, S4 `37f2601` (interiors `4c38275`), S5 `559060c`, S6 `cbd41b9`, S7 `76afcd1`, S8 `8973e86` | [devlog](phase-1/devlog.md) | [S1](phase-1/audit-s1.md) · [S2](phase-1/audit-s2.md) · [S3](phase-1/audit-s3.md) · [S4](phase-1/audit-s4.md) · [S5](phase-1/audit-s5.md) · [S6](phase-1/audit-s6.md) · [S7](phase-1/audit-s7.md) · [S8](phase-1/audit-s8.md) · [S8b](phase-1/audit-s8b.md) · [S8c](phase-1/audit-s8c.md) · [S8d](phase-1/audit-s8d.md) · [S9](phase-1/audit-s9.md) · [S10](phase-1/audit-s10.md) · [S10b](phase-1/audit-s10b.md) · [S10c](phase-1/audit-s10c.md) · [S10d](phase-1/audit-s10d.md) · [S10e](phase-1/audit-s10e.md) · [S10f](phase-1/audit-s10f.md) · [S10g](phase-1/audit-s10g.md) · [S10h](phase-1/audit-s10h.md) · [S10i](phase-1/audit-s10i.md) · [S10j](phase-1/audit-s10j.md) · [S10k](phase-1/audit-s10k.md) · [S11 fixes](phase-1/audit-s11-fixes.md) · [S11a](phase-1/audit-s11a.md) · [S11 polish](phase-1/audit-s11-polish.md) · [S11 elevation](phase-1/audit-s11-elevation.md) · [S11 wall](phase-1/audit-s11-wall.md) · [S11 curves](phase-1/audit-s11-curves.md) · [S11 town life](phase-1/audit-s11-town-life.md) · [S11b](phase-1/audit-s11b.md) · [S11c](phase-1/audit-s11c.md) · [S12a](phase-1/audit-s12a.md) · [S12a arms](phase-1/audit-s12a-arms.md) · [Tokens](phase-1/audit-tokens.md) · [S14 pre-S15](phase-1/audit-s14.md) · [S15](phase-1/audit.md) · end-of-phase audit: to come (after S23) |
| Phase 2–4 | Mid game, late game and raids, endgame | Planned | — | — |

## Writing log entries

Each session has its own small file, `phase-N/s<NN>.md` (for example `phase-1/s12b.md`), listed in
that phase's `devlog.md` index. A follow-up goes in the file of the session it belongs to. Keep
entries short:

```
### HH:MM · Short title
**Asked:** what was asked, in a line.
**Done:** two to five bullets: what changed, grouped by area; tests when the count changes.
**Files:** the main files touched.
```

When a phase starts, create `phase-N/devlog.md` as an index, add it to the table above, and update
the status of the phase before it.

## Audits

**One audit per phase, at its end** (decided 2026-12-15; until then, Phase 1 audited every build,
S1 to S12a). Builds in between only need `npm run check` and screenshots of anything visual. The
phase audit is a larger task: it covers **all the code that changed** since the last audit, so
nothing already checked is checked again. It can also be run ad hoc when asked.

**How it works**
- [audit-ledger.json](audit-ledger.json) records every auditable file (`src/`, `tests/`,
  `scripts/`, `public/` and the root config files): a hash of the exact content that was audited,
  how deeply it was checked, and which report covered it.
- **Depth:**
  - `full`: read line by line
  - `partial`: read in part (the report says which part)
  - `automated`: covered only by type-checking, lint, tests and screenshots
- Hashes ignore line endings, so a CRLF checkout doesn't count as a change.

**Steps for each audit**
1. `npm run audit:scope` lists:
   - files **changed** since they were audited: audit these
   - **new** files: audit these
   - **deleted** files: check nothing still depends on them
   - unchanged files below `full` depth: optional, only to deepen coverage
2. Audit only those files, plus whatever they call that the change affects. Start from section 4 of
   the previous reports, so accepted items aren't raised again.
3. Run `npm run check` and screenshot anything visual.
4. Write the report as `phase-N/audit.md`, using the same sections as the
   [Phase 0.5 audit](phase-0.5/audit.md): method, findings and fixes, coverage, accepted and
   deferred, verification.
5. Stamp the ledger:
   `npm run audit:stamp -- devlog/phase-N/audit.md` (paths are from the project root)
   - changed and new files are recorded as `full`
   - name exceptions with `--partial a.ts,b.ts` or `--automated c.ts`
   - add `--full d.ts` to upgrade an unchanged file you read in full
6. Add the audit to the phase table above and to that phase's devlog index.

Fixes made during an audit change files after they're read, which is fine: the stamp records the
fixed content as audited.
