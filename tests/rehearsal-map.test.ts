import { describe, expect, it } from 'vitest';
import { BLOCKING_TILES } from '../src/data/maps/builder';
import { MAPS } from '../src/data/regions/rehearsal/map/maps';

const RESERVED_NPCS = new Set(['meadow_hare', 'warden_pim', 'old_bracken']);

describe('rehearsal_meadow map', () => {
  const map = MAPS.rehearsal_meadow();
  const tile = (x: number, y: number) => map.tiles[y * map.width + x];

  it('loads with the right size and id', () => {
    expect(map.id).toBe('rehearsal_meadow');
    expect(map.width).toBe(36);
    expect(map.height).toBe(24);
  });
  it('starts the player on a walkable tile at the gate', () => {
    expect(map.playerStart).toEqual({ x: 18, y: 21 });
    expect(BLOCKING_TILES.has(tile(18, 21))).toBe(false);
  });
  it('spawns only reserved npcs, on walkable tiles', () => {
    for (const s of map.spawns) {
      expect(RESERVED_NPCS.has(s.npc), s.npc).toBe(true);
      expect(BLOCKING_TILES.has(tile(s.x, s.y)), `${s.npc} at ${s.x},${s.y}`).toBe(false);
    }
    const ids = map.spawns.map((s) => s.npc);
    expect(ids).toContain('warden_pim');
    expect(ids).toContain('old_bracken');
    expect(ids.filter((i) => i === 'meadow_hare').length).toBeGreaterThan(2);
  });
});
