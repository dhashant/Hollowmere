# Audit · Phase 1, session S6 (Brindlewick, the hub)

| | |
|---|---|
| **Date** | 2026-12-13 |
| **Scope** | Only what `npm run audit:scope` listed: 13 changed files and 2 new ones (section 3) |
| **Baseline** | Commit `559060c` (S5); S6 is uncommitted in the working tree |
| **Result** | 4 issues fixed during the build and review (all low); 125 → 135 tests; `npm run check` passes |
| **Ledger** | The 15 files are stamped in [audit-ledger.json](../audit-ledger.json) |
| **Next audit** | After S7: run `npm run audit:scope` and audit only what it lists |

[Back to the index](../README.md) · [Phase 1 devlog](devlog.md)

---

## 1. Method

1. Ran `npm run audit:scope`: 13 changed and 2 new files, nothing deleted.
2. Read `maps/brindlewick.ts` and `tests/brindlewick.test.ts` line by line, and the full diff since
   the S5 audit of every changed file.
3. **Walked the new rules through:**
   - the home area: respawn on Saltmarrow before reaching town, at the chapel after, and the flag
     surviving a save (it's a normal player flag)
   - Moss's fee: no gravestone, too few coins, paid from the bag only, from bag and bank, and the
     items landing in the bank on any map
   - stall theft: level gate, full bag, success, getting caught, the ban on *Trade* and through
     the stall-holder's dialogue, and the ban running out
   - fly fishing (fly rod plus feathers as bait), the altar (shrine rules), tanning cowhide
   - dialogue `start` and option actions that need the NPC (stall-holders, gate guards)
4. **Checked the map with tests:**
   - every Brindlewick spawn is walkable and reachable from the Gullwind pier
   - Mossgrove, Copperhill and Fenwick can't be reached past the gates
5. **Checked outside input:**
   - Nothing new is typed by the player or read from a URL.
   - The new save state is one boolean flag (`home_mainland`), copied with the other flags.
     Stall bans are not saved.
   - Dialogue text with computed values only uses numbers and fixed strings.
6. **Took screenshots** at 844×390, 2×, and 1280×720: the world map, the market square, the
   chapel and forge yard, the windmill and wheat field, Odo's farm and the tanning rack, and the
   north and east gates.

---

## 2. Findings and fixes

| # | Severity | Area | Finding | Fix | Test |
|---|---|---|---|---|---|
| 1 | Low | `game.ts` (tanning rack) | With goat hide and cowhide recipes at the rack, using a hide on it opened a menu listing both, even when only one could be made | The rack offers only the hides you have, and starts at once if there is one | `tans cowhide into leather at the rack` |
| 2 | Low | `dialogue.ts` / `game.ts` | One stall-holder dialogue serves four stalls, and the gate guards need to know which gate they're at. `start` ran before the active dialogue was set, and option actions run after it ends, so neither could see the NPC | `start(g, npc)` and `action(g, npc)` receive the NPC | `buys from a market stall…`, the guard dialogue on screen |
| 3 | Low | `brindlewick.ts` (fence) | Where the Copperhill road runs along the north fence, every road tile became a gate: a 12-tile-wide gate | Only the first 3 gates of a run along the fence are kept; the rest are fence | Screenshot; the gate tests still pass |
| 4 | Low | `mainland.ts` / docs | S5's accepted item "respawn stays on Saltmarrow" is now resolved; the free ferry crossing to a gravestone stays, for players who die before reaching Brindlewick | Respawn moves to the chapel once you've been to town | `respawns on Saltmarrow before…`, `…at the chapel after` |

**Checked and fine:**
- **Fee payment.** Coins come from the bag first, then the bank. An emptied coin stack is removed
  from the bank. The total is checked before anything is taken, so a failed fetch takes nothing.
- **Gravestone removal.** Fetching deletes the gravestone on whichever map holds it, the same way
  picking it up and expiry do. The bank has no slot limit, so nothing can be lost on the way.
- **Theft.** Same chance curve as pickpocketing (60% at the level, +1% per level, at most 95%).
  A full bag refuses before the roll. The ban is per shop, so being caught at the baker's doesn't
  close the gem stall.
- **Gossip.** The random line is picked when the node is drawn, and the dialogue is drawn once
  per node, so it doesn't change while you read it.
- **Gates.** Gates are objects on road tiles with no action, so they block like other solid
  scenery. Fence tiles are `x` tiles, and fence lines are kept 4-connected so nothing slips through
  diagonally.
- **Older saves.** New shops create their stock on first visit. `home_mainland` is unset in older
  saves, so they respawn on Saltmarrow until they walk into town.

---

## 3. Coverage: what was checked, and how deeply

**Full** (new files line by line; changed files through the full diff since the S5 audit):

| Files | Notes |
|---|---|
| `src/data/maps/brindlewick.ts`, `tests/brindlewick.test.ts` (new) | Read line by line |
| `src/data/maps/mainland.ts`, `src/data/maps/builder.ts` | Bridge, river, `homeArea`, respawn point |
| `src/data/dialogues.ts`, `src/game/dialogue.ts` | Townsfolk, Moss's fee, stall-holders, guards, banker; NPC passed to `start` and actions |
| `src/data/items.ts`, `src/data/objects.ts`, `src/data/npcs.ts`, `src/data/shops.ts`, `src/data/recipes.ts` | New content; stalls, trades, the Lure method, cowhide |
| `src/game/game.ts` | Stalls and bans, `openBank`, altar, home area and respawn, gravestone fee and fetch, rack filter |
| `src/render/sprites.ts`, `src/render/icons.ts` | Cow, stalls, altar, windmill, wheat, tombstone, grate, gate, well; new icons |
| `tests/gullwind.test.ts` | The reach test now expects Brindlewick reachable and the unbuilt regions not |

---

## 4. Accepted and deferred: don't re-raise unless something changes

| Item | Decision | Revisit when |
|---|---|---|
| `respawnMap` knows only Brindlewick (`home_mainland`) | Accept: it's the only respawn town in Phase 1. Make it a list when Highmoor arrives | Phase 2 |
| Stall bans aren't saved, so reloading lifts one | Accept: a ban is 2 minutes, and reloading costs about as long | If it's abused in playtests |
| Townsfolk gossip draws from the game RNG when the dialogue is shown | Accept: nothing depends on the RNG sequence being reproducible | If replays or seeded tests need it |
| The quest givers (Aldous, Bess, Pell, Odo, Hobb, Wynne, Moss, Yara, Fen, Cord) only talk | Deferred: their quests are S7 | S7 |
| The sewer grate is closed | Deferred: the Sewers are S8 | S8 |
| Gates are scenery with no action; they're opened by rebuilding the map when a region arrives | Accept: no quest opens them in Phase 1 | S9 (Mossgrove) |

---

## 5. Verification

- `npm run check`: type-check clean, lint clean, **135 / 135 tests**, build succeeds.
- Screenshots at 844×390, 2×:
  - the market square with 4 stalls, their keepers and the well
  - the chapel door, the forge yard (furnace, anvil) and Hobb's
  - the windmill with Bess, the wheat field, the sewer grate, the river bridge and a fishing spot
  - Odo's farmhouse inside, the tanning rack, chickens and the pasture fence
  - the north gate (3 wide, with its guard) and the east gate
- World map at 1280×720: Brindlewick between Gull Water and the fence, with the river and farms.
