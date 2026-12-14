# Audit · Phase 1, S12a: Attack types, weaknesses and weapon families

| | |
|---|---|
| **Date** | 2026-12-15 |
| **Scope** | Only what `npm run audit:scope` listed (section 3) |
| **Baseline** | The S11c audit; these changes are uncommitted in the working tree |
| **Result** | 7 issues found and fixed before release; 273 tests; `npm run check` passes |
| **Ledger** | The files are stamped in [audit-ledger.json](../audit-ledger.json) |
| **Next audit** | After the next session: run `npm run audit:scope` and audit only what it lists |

[Back to the index](../README.md) · [Phase 1 devlog](devlog.md)

---

## 1. Method

1. Ran `npm run audit:scope`. Read the full diff of each file it listed, and the new files in
   full.
2. Checked the balance claims with `meleeDps` in the tests: each weapon's best style against the
   goblin, the planned forest spider and a sewer rat, at Attack and Strength 10.
3. Ran the fight simulator on Grisk with the old loadouts (iron and bronze swords, skilled and
   careless) and with a bronze mace.
4. Took screenshots on the phone canvas (844×390 at 2×):
   - the bag with every new item
   - the Combat tab with a sword and with a mace
   - the long-press comparison of a platebody against a leather body, and a spear against a sword
   - close-ups (300×200 at 2×, `zoom=7`) of each new weapon held, facing each way

---

## 2. Findings and fixes

| # | Severity | File | Finding | Fix |
|---|---|---|---|---|
| 1 | Medium | combat.ts, npcs.ts | A weakness only changed accuracy. Goblins have little defence, so at low levels both weapons hit almost every swing, and a bronze mace barely beat a sword on them (0.187 against 0.183 damage a tick) | A weakness also hits about 25% harder, always at least 1 more max hit. Goblins got stronger stab and slash defence. A mace now beats a sword on goblins by more than 25% (tested) |
| 2 | Medium | ui.ts | The comparison chips look labels up in a short-name table, so the new per-type rows showed "undefined +5" | Short names added ("vs Crush") |
| 3 | Low | ui.ts | Speed changes in the comparison showed "+0s": the delay was rounded to whole seconds. This was there before S12a | Shown to one decimal (0.6s a tick) |
| 4 | Low | gear.ts | The comparison didn't show a spear's reach of two | Reach is worked out the same way as `attackRange` |
| 5 | Low | ui.ts | The Combat tab's heading cut the weapon name short ("Bronze sw…") and hid the type of hit | The heading shows the hit and the family ("Crush · mace"); the weapon is already in the grid above |
| 6 | Low | sprites.ts | Held, the bronze mace read as a wooden club, and the spear head was too small to see | Bigger, brighter flanged head with a spike on a dark haft; a larger spearhead on a pale ash pole |
| 7 | Low | npcs.ts | Grisk's examine hint called his crown bent tin; the crown's own examine says it is a drain cover | Reworded to match |

Checked and fine:
- **Saves.** Nothing new is saved. `player.style` still holds accurate, aggressive or defensive,
  and each family maps those to its own names and hits, so old saves load with the same style.
- **Random numbers.** The new rolls use the game's `rng` in the same order as before for swords,
  bows and spells. The old Grisk runs give the same results: skilled 100/100 with iron and with
  bronze, careless 0/100.
- **Spear reach.** Only in a straight line, two tiles, over a walkable tile with no living NPC on
  it. A spell chosen with a spear in hand uses the spell's range.
- **Ammo.** Bows fire only arrows and slings only stones, with a message naming the wrong ammo.
  The last stone says "stone", not "arrow".
- **HTML safety.** The new Combat tab text and tooltips come from item, spell and family data, not
  from anything the player typed.
- **Data.** Every new recipe makes something worth at least its inputs (`data.test.ts`). The
  smithing, fletching and crafting guides name the new pieces at their levels.
- **Art.** Hex colours only. Icons are 16 × 16 like the others; overlays use the same canvas sizes
  and grip points as the sword and staff.

---

## 3. Coverage: what was checked, and how deeply

| File | Read | Notes |
|---|---|---|
| src/data/weapons.ts | Full (new) | Families, styles, notes, ammo, quirk constants, type names |
| src/game/combat.ts | Diff in full | Types, `defT`, `defenceFor`, `lowestDefence`, `affinity`, `defenceAgainst`, `weakMax`, `meleeDps`, `Shot`, `spellMaxHit`, rolls |
| src/game/game.ts | Diff in full | `weaponFamily`, `hitType`, speed, range, mode, combatants, spear reach, sling ammo, wand casts, examine hints |
| src/game/gear.ts | Diff in full | Per-type defence changes, spear reach |
| src/game/bossSim.ts | Diff in full | `SimLoadout.style` |
| src/game/entities.ts | Diff in full | The `stone` projectile kind |
| src/data/items.ts | Diff in full | Nine new items, `ARMOUR_PROFILES`, `armourProfile`, the profile pass, ammo category |
| src/data/npcs.ts | Diff in full | `type`, `weakness`, `resist`, `hint` on all 11 creatures that fight |
| src/data/magic.ts | Diff in full | `element`, Stone Bolt, Ember Bolt |
| src/data/recipes.ts | Diff in full | Mace, scimitar, spear, wand, sling |
| src/data/shops.ts | Diff in full | Hobb's and Gus's new stock |
| src/data/unlocks.ts | Diff in full | Guide lines for the new pieces and bolts |
| src/render/icons.ts | Diff in full | Six item icons, two spell icons |
| src/render/sprites.ts | Diff in full | Overlays for five families in both views |
| src/render/renderer.ts | Diff in full | The stone projectile |
| src/ui/ui.ts | Diff in full | Styles per family, the heading, Defence by type, comparison chips |
| tests/combat-types.test.ts | Full (new) | Sixteen tests |
| tests/game.test.ts | Diff in full | The knife-on-logs choice now lists the wand |

---

## 4. Accepted and deferred

- The breakdown of Defence by type is in a tooltip, which phones can't hover. The comparison chips
  show the per-type changes on any device. Revisit with the bestiary in S12b.
- No creature shoots or casts yet, so armour's ranged and magic defence only matters from S12b.
- Iron maces, scimitars and spears are sold by Hobb only, until iron bars arrive (S14).
- Daggers and maces stay at speed 4, not the 3 and 5 in the draft table (docs/03 §1.3 says why).
- The simulator's "wrong type with careless play loses" check per boss comes with the boss types
  in S12b. Grisk is weak to crush, and the existing sword runs are unchanged.
