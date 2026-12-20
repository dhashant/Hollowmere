import { REGIONS } from './regions';
import type { CodexAreaDef } from './regions/types';

/**
 * The Compendium's regions (RegionManifest.areas), in pack order, then area order. Entries in a
 * codex grid are grouped under these; an entry whose `region` is not listed fails the data test.
 */
export const CODEX_AREAS: (CodexAreaDef & { pack: string })[] = REGIONS.flatMap((r) => (r.areas ?? []).map((a) => ({ ...a, pack: r.id })));

/** The codex area at a place: where the player is standing. '' if no area covers the map. */
export function areaAt(map: string, x: number, y: number): string {
  const on = CODEX_AREAS.filter((a) => a.maps.includes(map));
  const hit = on.find((a) => a.rects?.some(([rx, ry, w, h]) => x >= rx && x < rx + w && y >= ry && y < ry + h));
  return (hit ?? on.find((a) => !a.rects) ?? on[0])?.id ?? '';
}

export function areaName(id: string): string {
  return CODEX_AREAS.find((a) => a.id === id)?.name ?? id;
}

/** Position of an area in the codex order (unknown areas last). */
export function areaOrder(id: string): number {
  const i = CODEX_AREAS.findIndex((a) => a.id === id);
  return i < 0 ? CODEX_AREAS.length : i;
}

/** Combat level bands for the Bestiary filter. */
export const LEVEL_BANDS: { id: string; name: string; max: number }[] = [
  { id: 'b1', name: 'Levels 1 to 5', max: 5 },
  { id: 'b2', name: 'Levels 6 to 10', max: 10 },
  { id: 'b3', name: 'Levels 11 to 20', max: 20 },
  { id: 'b4', name: 'Levels 21 to 40', max: 40 },
  { id: 'b5', name: 'Levels 41 and up', max: Infinity },
];

export function levelBand(level: number): string {
  return LEVEL_BANDS.find((b) => level <= b.max)!.id;
}
