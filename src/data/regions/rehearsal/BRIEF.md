# Region brief: Testing Meadow (S14f rehearsal)

A one-screen throwaway region used to rehearse the agent pipeline (docs/16 §6). It is real content
(it must pass every check) but tiny. Reachable with the console command `goto rehearsal_meadow`;
a travel link from the mainland is out of scope (shared file) and is a known gap.

## Theme and tone
A small sunny meadow ringed by hedges and a low stone wall, kept by a warden. Warm, quiet, a little
funny. British Isles names; nothing copied from any game.

## Level band, gear tier and drop tier, size
Levels 1 to 5, tier 1. One map, `rehearsal_meadow`, about 36 x 24 tiles (one phone screen and a bit).

## Travel hub and links
The meadow's gate on the south edge; the player starts at the gate (tile 18, 21). No ferry or horse.

## Main arc
None. One side quest only.

## Side quests
`meadow_errand` "A Warden's Errand" (Novice, 1 Renown). Talk to Warden Pim, bring him 3 meadow tufts
(dropped by meadow hares), then he rewards 3 meadow tonics and teaches where Old Bracken lairs.
Reward type (docs/05 rule 9): a convenience (free food before the fight). Helps: the mini boss fight.

## Bosses
Mini boss **Old Bracken**, a huge shaggy ram hidden in the bracken patch in the north-east corner,
found by exploring (no signpost). Wields a crook-staff: drops the unique **Brackenstaff** (a staff,
about 1/100). Must pass the fight simulator at a 95% skilled-bot win rate in bronze-tier gear.

## Creatures and critters by area
`meadow_hare`: a small timid-looking but biting hare, level 2, the meadow floor, packs off
(solo), drops `meadow_tuft` often and bones. One person: Warden Pim, by the gate hut, sells the tonic.

## Items, recipes, shops and gear
- `meadow_tuft`: material; the hare's tuft of fur.
- `meadow_tonic`: food, heals 8, a herbal drink.
- `brackenstaff`: unique staff weapon (tier 1), dropped by Old Bracken only.
- Shop `rehearsal_stall` (owner `warden_pim`): sells `meadow_tonic`, buys materials at 60%.
No recipes.

## Shopping list for Art and Audio
- Art: one scenery sprite `meadow_stone` (a mossy waymarker stone); item icons for the three items
  (use new icon kinds `tuft`, `tonic`; the staff reuses `staff:oak`); Old Bracken and the hare reuse an
  existing creature sprite kind (`goat` for the ram, `rat` for the hare) unless Art files an engine request.
- Audio: one new sound cue `meadow_chime`, played when the quest completes (a request to the Engine
  is expected: cues live in shared `game/sound.ts`).

## Reserved IDs (one table per owner)
| Owner | IDs |
|---|---|
| World | map `rehearsal_meadow`; object ids `meadow_stone`, `warden_hut` (engine request if `data/objects.ts` is needed) |
| Creatures | npcs `meadow_hare`, `warden_pim` (person def and look; dialogue id `warden_pim`) |
| Bosses | npc `old_bracken` (boss def), test file `tests/rehearsal-boss.test.ts` |
| Items | items `meadow_tuft`, `meadow_tonic`, `brackenstaff`; shop `rehearsal_stall` |
| Story | quest `meadow_errand`; dialogue `warden_pim` and its quest nodes; lore: none |
| Art | scenery `meadow_stone`; icon kinds `tuft`, `tonic` |
| Audio | cue `meadow_chime` |

File names inside the pack (so registries find them): `map/maps.ts` (export `MAPS`),
`creatures/creatures-rehearsal.ts` (export `REHEARSAL_NPCS`), `bosses/bosses-rehearsal.ts` (export
`REHEARSAL_BOSS_NPCS`), `items/items-rehearsal.ts` (`REHEARSAL_ITEMS`),
`items/shops-rehearsal.ts` (`REHEARSAL_SHOPS`), `quests/quests-rehearsal.ts` (`REHEARSAL_QUESTS`),
`dialogues/dialogues-rehearsal.ts` (`extendRehearsalDialogues`). Art puts its self-registering files in
`src/render/sprites/rehearsal.ts` and `src/render/icons/rehearsal.ts`.

## Done when
`goto rehearsal_meadow`, talk to Pim, kill hares for tufts, finish the quest, find and beat Old
Bracken, and receive the Brackenstaff (the drop can be forced in a test). `npm run check` passes.
