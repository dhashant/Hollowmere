# Audit · Phase 1, polish before S11b (NPC outfits, interiors, shop map icons)

| | |
|---|---|
| **Date** | 2026-12-14 |
| **Scope** | Only what `npm run audit:scope` listed (section 3) |
| **Baseline** | The S11a audit; these changes are uncommitted in the working tree |
| **Result** | 2 issues found and fixed before release; 236 tests; `npm run check` passes |
| **Ledger** | The files are stamped in [audit-ledger.json](../audit-ledger.json) |
| **Next audit** | After S11b: run `npm run audit:scope` and audit only what it lists |

[Back to the index](../README.md) · [Phase 1 devlog](devlog.md)

---

## 1. Method

1. Read the full diff of each listed file.
2. Checked that every `DRESS` key names a real NPC (a one-off script: 57 keys, none unknown).
3. Walked each furnished room against its door, its NPC and its quest objects. Every NPC, the
   range, the trapdoor, the contract board, Corra's bench and the altar can still be reached.
4. Took screenshots at 1280×720:
   - the Gilded Goose, the chapel, Hobb's and the market
   - the world map's labels
   - Hobb's and Aldous's dialogue portraits

---

## 2. Findings and fixes

| # | Severity | File | Finding | Fix |
|---|---|---|---|---|
| 1 | Low | quests-s7.test.ts | The layout 2 → 3 save test put a gravestone on (20, 66). Corra's new candle shelf stands there, so the stone moved to the next free tile | The test's gravestone is on the harbour road |
| 2 | Low | npcs.ts | The smiths' leather aprons barely showed against their brown shirts (seen in Hobb's portrait) | Linen shirts under the aprons |

Checked and fine:
- **Outfits.**
  - They're drawn only when no body armour is worn (`B ? undefined : look.outfit`), so the
    player's gear look is unchanged.
  - The sprite and portrait caches key on the whole look, outfit included.
  - Every colour is hex.
- **`NpcDef.face`** only sets the starting direction. Worshippers still turn to the player when
  spoken to.
- **New furniture.** Stools are the only non-blocking pieces. Nothing new stands on a door, a
  spawn or a quest object; the riverroad placement test checks roads, doors and spawns map-wide.
- **Map labels.** The world map's overlap check hides a label that would cover another. The four
  market badges show at the zoom where they fit.

Noted, not changed:
- Stone floors indoors would need their own tile code: the wall painter treats any floor other
  than planks as outside. Left for a later pass.
- Saltmarrow's interiors weren't furnished in this pass. The request named the mainland's bar and
  chapel.

---

## 3. Coverage: what was checked, and how deeply

| File | Read | Notes |
|---|---|---|
| src/render/characters.ts | Diff in full | Outfit layers and hats on the map sprite (down, up, side) and in the portrait |
| src/data/npcs.ts | Diff in full | `Outfit` / `HatStyle`, three skin tones, `face`, six new people, `DRESS` |
| src/render/sprites.ts | Diff in full | 12 furniture sprites, `back_bar` variants |
| src/data/objects.ts | Diff in full | 14 object defs |
| src/data/dialogues.ts | Diff in full | `patron` and `worshipper` lines |
| src/data/maps/brindlewick.ts, mainland.ts, saltmarrow.ts | Diff in full | Furniture, people, landmarks by trade with what they buy |
| src/data/maps/builder.ts | Diff in full | 14 new `LandmarkKind`s |
| src/render/icons.ts | Diff in full | Badge pictures and the gold shop ring |
| src/game/entities.ts | Diff in full | `facing` from `def.face` |
| tests/quests-s7.test.ts | Diff in full | The gravestone spot |

---

## 4. Accepted and deferred

- Stone interior floors (needs a tile code).
- Saltmarrow interiors.
