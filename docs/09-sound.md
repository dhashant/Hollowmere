# Sound

How Hollowmere sounds, and the plan to build it. Asked for 2026-12-14. Before that, the plan held
music only (system 9 of [08](08-mainland-phase1.md#6-systems-to-build-first), in S23) and boss
cues ([03 §1](03-combat-and-gear.md#1-combat-system)). No sound effects were planned.

## 1. Rules

- **All sound is made in code**, like the art: Web Audio oscillators, noise, filters and
  envelopes. No sound files.
- **Soft and warm,** to match the storybook look:
  - plucked strings, wooden knocks, gentle bells, breathy winds
  - nothing harsh, nothing loud
  - short sounds with soft attacks
- **Sound is a cue, never the only one.** Everything heard is also shown (a boss's wind-up tiles,
  a level-up banner), so the game is fully playable muted.
- **The tick is the beat.** Game sounds are triggered by game events on the tick (a hit, a catch,
  a level). The simulation stays silent and headless: it queues events, and the UI plays them, as
  it already does with XP drops.
- **iPhone:**
  - Audio starts on the first tap (iOS needs a user gesture).
  - It pauses when the app is hidden and resumes on return.
  - It respects the silent switch where Safari allows.

## 2. What makes a sound

| Group | Sounds |
|---|---|
| Interface | Tab and button taps, opening a panel or the map, a menu choice, an error buzz (bag full, can't reach), coins (buying, selling) |
| Gathering | Axe chops, pickaxe ticks, the splash of a cast and a catch, rustling herbs, a pick's spark on a gem |
| Making | Furnace roar, anvil rings, the rasp of a knife on wood, a needle's stitch, the windmill's creak, a candle's hiss |
| Combat | Swing, hit and miss per damage type (point, edge, blunt), bow twang, arrow thud, one spell sound per element, block, the player taking damage, a creature's death |
| Bosses | A distinct wind-up for every telegraphed attack (heard 1–2 ticks before it lands), a phase sting, a victory chord |
| Rewards | XP drop (very quiet), level up (a short rising phrase), quest complete (a longer phrase), a rare drop (a bright bell) |
| World | Footsteps by ground (grass, sand, stone, wood, water), doors, the ferry's bell, gulls by the sea, the Gullwind light, the chapel bell, rain later |

## 3. Music

- One calm track per region, generated in code from a seed and a mood: scale, tempo and
  instruments per region.
- It crossfades as you cross regions.
- Dungeons have their own darker tracks. Bosses have a fight track that changes at each phase.
- A music page (in the later Journal tab) lists the tracks heard so far.

## 4. Settings

Separate volumes for effects, music and ambience, and a master mute. They're stored like other
UI preferences, under `hollowmere.audio`.

## 5. Build order

1. **S13, engine and first effects.**
   - Build `src/audio/`:
     - a small synth (voices, envelopes, noise, filters)
     - the event queue from the game
     - the settings
     - the iOS unlock
   - Add effects for the interface, gathering, making, combat basics and rewards.
   - **Done when:** every common action is heard, nothing clips, it works on iPhone after the
     first tap, and muting leaves the game fully playable.
2. **From S13 on,** each session gives its new actions, creatures and bosses their sounds, as
   part of "done".
3. **S23, music and ambience.** Region tracks, crossfades, dungeon and boss tracks, world
   ambience (sea, birds, wind).
