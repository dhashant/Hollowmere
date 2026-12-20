/**
 * The region pack format (docs/15 §2.1, docs/16 §4). A region lives in `src/data/regions/<id>/`:
 *
 *   manifest.ts          exports `MANIFEST: RegionManifest`
 *   BRIEF.md             the region brief: the contract between agents
 *   map/                 World: maps, landmarks, spawn markers
 *   quests/              Story: files named `quests-*.ts` (exporting `*_QUESTS`)
 *   dialogues/           Story: files named `dialogues-*.ts` (exporting `extend*Dialogues`)
 *   creatures/ bosses/ items/ art/ audio/   the other owners' folders
 *
 * Each agent edits only its own folder. Registries find the files by name (data/registry.ts).
 */
/**
 * A named part of a region. `maps` are the maps it covers; on a shared map, `rects` (tiles, as
 * [x, y, w, h]) say which part of it. On a map several areas share, an area with no `rects` is the
 * fallback for anywhere no rectangle covers.
 */
export interface CodexAreaDef {
  id: string;
  name: string;
  maps: string[];
  rects?: [number, number, number, number][];
}

export interface RegionManifest {
  id: string;
  name: string;
  /** Combat level band the region is built for. */
  levels: [number, number];
  /** Gear and drop tier (docs/03). */
  tier: number;
  /** Map ids this region adds (each listed in its map registry). */
  maps: string[];
  /** The town or stop where travel links arrive. */
  hub: string;
  /** Region ids reached from here. */
  links: string[];
  /** The named parts of the region the Compendium groups entries under, in order. */
  areas?: CodexAreaDef[];
  /** Music mood id (docs/09). */
  music?: string;
}
