import { afterEach, describe, expect, it, vi } from 'vitest';
import { Sound } from '../src/audio/sound';
import { buildSaltmarrow } from '../src/data/maps/saltmarrow';
import { Game } from '../src/game/game';
import { serialize } from '../src/game/save';

afterEach(() => vi.unstubAllGlobals());

describe('sound', () => {
  it('keeps bounded, unsaved sound events in the headless simulation', () => {
    const g = new Game(buildSaltmarrow(), 42);
    g.addXp('fletching', 5);
    g.emit({ type: 'make', item: 'shortbow', qty: 1 });
    expect(g.soundEvents).toContain('xp');
    expect(g.soundEvents).toContain('make');
    for (let i = 0; i < 100; i++) g.sound('hit');
    expect(g.soundEvents).toHaveLength(64);
    expect(serialize(g)).not.toHaveProperty('soundEvents');
  });

  it('does not queue attack sounds when the UI reads the hit type', () => {
    const g = new Game(buildSaltmarrow(), 42);
    g.soundEvents.length = 0;
    for (let i = 0; i < 10; i++) expect(g.hitType).toBe('blunt');
    expect(g.soundEvents).toEqual([]);
  });

  it('unlocks on a gesture, respects mute, and suspends while hidden', async () => {
    const listeners = new Map<string, () => void>();
    const document = { hidden: false, addEventListener: (type: string, handler: () => void) => listeners.set(type, handler) };
    const storage = new Map<string, string>();
    vi.stubGlobal('document', document);
    vi.stubGlobal('localStorage', {
      getItem: (key: string) => storage.get(key) ?? null,
      setItem: (key: string, value: string) => storage.set(key, value),
    });
    const start = vi.fn();
    const noiseStart = vi.fn();
    const suspend = vi.fn(async () => {});
    const resume = vi.fn(async () => {});
    class Context {
      state = 'running';
      currentTime = 0;
      sampleRate = 48000;
      destination = {};
      suspend = suspend;
      resume = resume;
      createOscillator() {
        return { type: '', frequency: { setValueAtTime: vi.fn(), exponentialRampToValueAtTime: vi.fn() },
          connect: vi.fn(), disconnect: vi.fn(), start, stop: vi.fn(), onended: null };
      }
      createGain() {
        return { gain: { setValueAtTime: vi.fn(), exponentialRampToValueAtTime: vi.fn() }, connect: vi.fn(), disconnect: vi.fn() };
      }
      createBuffer() { return { getChannelData: () => new Float32Array(5760) }; }
      createBufferSource() { return { buffer: null, connect: vi.fn(), disconnect: vi.fn(), start: noiseStart, stop: vi.fn() }; }
      createBiquadFilter() { return { type: '', frequency: { value: 0 }, connect: vi.fn(), disconnect: vi.fn() }; }
    }
    vi.stubGlobal('AudioContext', Context);
    const sound = new Sound();
    sound.play('ui');
    expect(start).not.toHaveBeenCalled();
    listeners.get('pointerdown')!();
    sound.play('ui');
    expect(start).toHaveBeenCalledOnce();
    sound.play('chop');
    expect(noiseStart).toHaveBeenCalledOnce();
    expect(start).toHaveBeenCalledTimes(2);
    sound.save({ ...sound.settings, muted: true });
    sound.play('hit');
    expect(start).toHaveBeenCalledTimes(2);
    expect(noiseStart).toHaveBeenCalledOnce();
    expect(JSON.parse(storage.get('hollowmere.audio')!).muted).toBe(true);
    document.hidden = true;
    listeners.get('visibilitychange')!();
    expect(suspend).toHaveBeenCalledOnce();
    document.hidden = false;
    listeners.get('visibilitychange')!();
    expect(resume).toHaveBeenCalledOnce();
  });
});
