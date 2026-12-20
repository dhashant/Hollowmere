import type { DropTable } from './npcs';
import { NPCS } from './npcs';
import type { ItemDef } from './items';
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

/** Items nobody drops or declares are filed under the mainland's hub area. */
export const DEFAULT_AREA = REGIONS.find((r) => r.id === 'mainland')?.hub ?? '';

/** Boss uniques whose encounter is planned for a later phase (docs/03, docs/04): no boss in the world yet. */
export const PLANNED_SOURCES = ['Kragmaw the Rock Wyrm', 'The Crucible (wave 30)'];

/** A source name that files a unique under the Bosses codex's "Quests" entry. */
export const QUEST_SOURCE = 'Quests';

let dropAreas: Map<string, string> | null = null;
function dropsOf(t: DropTable | undefined): string[] {
  if (!t) return [];
  return [...(t.always ?? []), ...(t.main ?? []).flatMap((m) => (m.drop ? [m.drop] : [])), ...(t.rare ?? []).map((r) => r.drop)].map((d) => d.item);
}

/** The area an item is filed under: its own `region`, else where a creature drops it, else the default area. */
export function itemArea(def: ItemDef): string {
  if (def.region) return def.region;
  if (!dropAreas) {
    dropAreas = new Map();
    for (const n of Object.values(NPCS)) {
      if (!n.combat || !n.region) continue;
      for (const id of dropsOf(n.combat.drops)) if (!dropAreas.has(id)) dropAreas.set(id, n.region);
    }
  }
  const src = def.uniqueSource ? Object.values(NPCS).find((n) => n.name === def.uniqueSource) : undefined;
  return src?.region ?? dropAreas.get(def.id) ?? DEFAULT_AREA;
}

/** Gear tier from the highest skill level it asks for (1 to 9); 'none' for what can't be worn. */
export function itemTier(def: ItemDef): string {
  if (!def.equip) return 'none';
  const top = Math.max(0, ...Object.values(def.equip.reqs ?? {}));
  return `t${Math.min(9, Math.floor(top / 10) + 1)}`;
}

/** The skill a piece of gear asks for ('none' if it asks for none). */
export function itemSkill(def: ItemDef): string {
  return Object.keys(def.equip?.reqs ?? {})[0] ?? 'none';
}

/** The highest level an item asks for, for sorting. */
export function itemLevel(def: ItemDef): number {
  return Math.max(0, ...Object.values(def.equip?.reqs ?? {}));
}
