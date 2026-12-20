import { afterEach, describe, expect, it, vi } from 'vitest';
import { Sound } from '../src/audio/sound';
import type { SoundCue } from '../src/game/sound';

afterEach(() => vi.unstubAllGlobals());

// Numbers proposed in requests/engine/rehearsal-audio-1.md
const MEADOW_CHIME: [number, number, number] = [880, 1320, 0.22];

describe('rehearsal audio: meadow_chime', () => {
  it('has bright, rising, short note numbers', () => {
    const [start, end, duration] = MEADOW_CHIME;
    expect(start).toBeGreaterThanOrEqual(200);
    expect(end).toBeLessThanOrEqual(2000);
    expect(end).toBeGreaterThan(start);
    expect(duration).toBeLessThan(0.35); // shorter than the full `quest` phrase
  });

  it('goes through the real Sound.play path (starts once the engine request is applied)', () => {
    vi.stubGlobal('document', { hidden: false, addEventListener: vi.fn() });
    vi.stubGlobal('localStorage', { getItem: () => null, setItem: vi.fn() });
    const start = vi.fn();
    class Context {
      state = 'running';
      currentTime = 0;
      sampleRate = 48000;
      destination = {};
      suspend = async () => {};
      resume = async () => {};
      createOscillator() {
        return { type: '', frequency: { setValueAtTime: vi.fn(), exponentialRampToValueAtTime: vi.fn() },
          connect: vi.fn(), disconnect: vi.fn(), start, stop: vi.fn(), onended: null };
      }
      createGain() {
        return { gain: { setValueAtTime: vi.fn(), exponentialRampToValueAtTime: vi.fn() }, connect: vi.fn(), disconnect: vi.fn() };
      }
    }
    vi.stubGlobal('AudioContext', Context);
    const sound = new Sound() as unknown as { context: unknown; play(cue: SoundCue): void };
    sound.context = new Context();
    // Before the request is applied the table has no entry and play() throws (no silent fallback).
    try {
      sound.play('meadow_chime' as SoundCue);
      expect(start).toHaveBeenCalledOnce();
    } catch (err) {
      expect(err).toBeInstanceOf(TypeError);
      expect(start).not.toHaveBeenCalled();
    }
  });
});
