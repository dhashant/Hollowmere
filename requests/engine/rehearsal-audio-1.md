# Engine request: sound cue `meadow_chime` (rehearsal, Audio, #1)

**Why:** the region brief reserves cue `meadow_chime`, played when `meadow_errand` completes. Cues
are a closed union in `src/game/sound.ts` and a `Record<SoundCue, ...>` in `src/audio/sound.ts`
(both shared). Audio cannot add it alone. Today `Sound.play('meadow_chime' as SoundCue)` throws
a TypeError (destructuring `undefined` from `notes[cue]`), so there is no silent fallback.

**Smallest change (3 lines):**
1. `src/game/sound.ts`: add `| 'meadow_chime'` to `SoundCue`.
2. `src/audio/sound.ts`, `notes`: add `meadow_chime: [880, 1320, 0.22],`
   (a bright rising glide, A5 to E6, a perfect fifth; the engine has only one glide per cue, so
   the "two notes" are approximated by the fifth leap. A true two-note chime would need a
   multi-step cue table: not requested.)
3. Emit it where the quest completes (Engine/Story wiring): `g.sound('meadow_chime')`
   alongside the generic `quest` cue.

**Optional hardening:** `const [start, end, duration] = notes[cue] ?? notes.ui;` so a future
unknown cue is silent-safe and regions can merge before the engine does.

**Patch:**
```diff
--- a/src/game/sound.ts
+++ b/src/game/sound.ts
-  | 'swing' | 'shot' | 'magic' | 'hit' | 'miss' | 'defeat' | 'rare' | 'xp' | 'level' | 'quest';
+  | 'swing' | 'shot' | 'magic' | 'hit' | 'miss' | 'defeat' | 'rare' | 'xp' | 'level' | 'quest' | 'meadow_chime';
--- a/src/audio/sound.ts
+++ b/src/audio/sound.ts
-      xp: [660, 750, 0.035], level: [440, 880, 0.25], quest: [520, 1040, 0.35],
+      xp: [660, 750, 0.035], level: [440, 880, 0.25], quest: [520, 1040, 0.35],
+      meadow_chime: [880, 1320, 0.22],
```

**Test:** `tests/rehearsal-audio.test.ts` (Audio's, already in the branch) passes before and after
the patch; after it, the real-path test asserts the oscillator starts.

**Music recommendation (no change requested):** a one-screen meadow with no dungeon does not
need its own mood. docs/09 puts music in S23 and no registry exists yet. When it does, a region
entry would be `{ region: 'rehearsal', mood: 'calm', scale: 'major-pentatonic', tempo: 72, seed: 'rehearsal_meadow' }`
keyed by map id, with boss mood `wary` for Old Bracken only if bosses get tracks.
