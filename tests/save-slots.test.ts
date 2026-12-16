import { afterEach, describe, expect, it, vi } from 'vitest';
import { SAVE_KEY } from '../src/core/constants';
import { buildSaltmarrow } from '../src/data/maps/saltmarrow';
import { Game } from '../src/game/game';
import { apply, readSaveSlot, saveToStorage } from '../src/game/save';

afterEach(() => vi.unstubAllGlobals());

describe('save slots', () => {
  it('keeps the original slot and other games separate across saves and loads', () => {
    const storage = new Map<string, string>();
    vi.stubGlobal('localStorage', {
      getItem: (key: string) => storage.get(key) ?? null,
      setItem: (key: string, value: string) => storage.set(key, value),
    });
    const original = new Game(buildSaltmarrow(), 1);
    original.player.name = 'First';
    expect(saveToStorage(original)).toBe(true);
    const before = storage.get(`${SAVE_KEY}.0`);
    const another = new Game(buildSaltmarrow(), 2);
    another.player.name = 'Second';
    another.tick();
    expect(saveToStorage(another, 1)).toBe(true);
    expect(storage.get(`${SAVE_KEY}.0`)).toBe(before);
    const saved = readSaveSlot(1);
    expect(saved.status).toBe('saved');
    if (saved.status !== 'saved') throw new Error('Second slot was not saved');
    const loaded = new Game(buildSaltmarrow(), 3);
    apply(loaded, saved.data);
    expect(loaded.player.name).toBe('Second');
    expect(loaded.tickCount).toBe(1);
    expect(readSaveSlot(2).status).toBe('empty');
  });

  it('distinguishes damaged and inaccessible saves from empty slots', () => {
    vi.stubGlobal('localStorage', { getItem: () => '{damaged' });
    expect(readSaveSlot(0).status).toBe('invalid');
    vi.stubGlobal('localStorage', { getItem: () => { throw new Error('unavailable'); } });
    expect(readSaveSlot(0).status).toBe('unavailable');
  });
});
