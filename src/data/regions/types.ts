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
  /** Music mood id (docs/09). */
  music?: string;
}
