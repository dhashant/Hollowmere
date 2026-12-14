# Audit · Phase 1, after S10b (map fill, quest markers, doors, joystick)

| | |
|---|---|
| **Date** | 2026-12-14 |
| **Scope** | Only what `npm run audit:scope` listed: 13 changed files, no new ones (section 3) |
| **Baseline** | The S10 audit; these changes are uncommitted in the working tree |
| **Result** | 2 issues found and fixed (1 low, 1 nit); 213 tests; `npm run check` passes |
| **Ledger** | The 13 files are stamped in [audit-ledger.json](../audit-ledger.json) |
| **Next audit** | After S11: run `npm run audit:scope` and audit only what it lists |

[Back to the index](../README.md) · [Phase 1 devlog](devlog.md)

---

## 1. Method

1. Ran `npm run audit:scope`: 13 changed files, none new.
2. Read the full diff of every changed file.
3. **Dumped every house on Saltmarrow and the mainland** with the tiles around it, and checked
   that each door opens onto a path joined to a road. Only five didn't (Wynne's, Yara's, the
   militia post, two cottages). After the fix, a test checks the tile below each of those doors.
4. **Checked the new lanes** tile by tile for objects in the way. The foxglove patch was on one
   and moved.
5. **Tested the markers headlessly:**
   - untracking hides a quest's marker
   - a locked quest has no start marker
   - each signal post's marker hides once a candle is in it
6. **Tested the joystick rules headlessly:**
   - a flick let go before the tick steps once
   - a held direction stops on release
   - a dropped stick doesn't step
7. Took screenshots (844×390): the world map with the new start badges, and the new lanes by the
   militia post and between Wynne's and Yara's.

---

## 2. Findings and fixes

| # | Severity | Finding | Fix |
|---|---|---|---|
| 1 | Low | A stick dropped rather than let go (the app went to the background, or the stick hid for dialogue before the held direction had moved the player) counted as a flick, so the player took one step later | `setHeldDirection(dir, flick)`. The controls pass `false` on `pointercancel`, `lostpointercapture`, window blur and going to the background. Tested |
| 2 | Nit | `tests/ground.test.ts` "drops a map-image job…" failed about one run in two: with a 0.01 ms budget the painter could run out of time before starting the near chunk | The painter now always makes one pass per call (`do … while`). That's also right in play: a frame with no time to spare still nudges a chunk. 4 of 4 runs pass |

---

## 3. Coverage: what was checked, and how deeply

| File | Read | Notes |
|---|---|---|
| src/render/ground.ts | Diff in full | Map focus, nearest by point, one pass per call |
| src/render/renderer.ts | Diff in full | `mapBase`, map work while the map is open, start badges, minimap tracked-only |
| src/render/icons.ts | Diff in full | `map:quest_new` badge |
| src/game/game.ts | Diff in full | `questMarkers` moved here; flick step |
| src/game/dialogue.ts | Diff in full | `QuestMarker`, marker lists |
| src/game/entities.ts | Diff in full | `tapDir`, `heldUsed` (not saved: input state) |
| src/data/quests-town.ts | Diff in full | Signal-post and slate markers |
| src/data/maps/brindlewick.ts | Diff in full | Lanes; foxglove moved |
| src/ui/controls.ts | Diff in full | Floating origin, release on lost capture or background |
| src/ui/style.css | Diff in full | Wider stick catch area, kept short of the chat strip |
| tests/data.test.ts, tests/ground.test.ts, tests/quests-s10.test.ts | Diff in full | New tests |

---

## 4. Accepted and deferred: don't re-raise unless something changes

| Item | Decision | Revisit when |
|---|---|---|
| Inputs show on screen up to one tick (0.6 s) late | Accept: movement is tick-based by design. Flicks now always count | If combat needs faster input |
| `questMarkers` runs `canStartQuest` for every unstarted quest each frame (the minimap) | Accept: about 40 small checks a frame | If quest counts grow past a few hundred |
| The minimap shows no start badges | Accept: by request, the minimap shows only tracked quests. The world map shows where quests start | — |
| *Bandages*' three woodcutters share one marker | Accept: they lie a tile apart, and three badges would overlap | — |
| Headless Edge paints the whole map before the first screenshot, so the flat base couldn't be captured half-filled | Accept: the map-fill test covers the order | — |

---

## 5. Verification

- `npm run check`: type-check clean, lint clean, **213 / 213 tests**, build succeeds.
- Screenshots checked: the world map with tracked markers and the new start badges, and the
  lanes at the militia post, the cottages and Wynne's and Yara's.
