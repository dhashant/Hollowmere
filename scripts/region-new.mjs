#!/usr/bin/env node
/*
 * Scaffold a region pack: npm run region:new -- <id> "<Name>"
 * Creates src/data/regions/<id>/ with a manifest, the BRIEF.md template and the owned folders
 * (docs/16 §4-5). Nothing outside that folder is edited.
 */
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const [id, ...rest] = process.argv.slice(2);
if (!id || !/^[a-z][a-z0-9_]*$/.test(id)) {
  console.error('usage: npm run region:new -- <id> "<Name>"   (id: lowercase letters, digits, underscores)');
  process.exit(1);
}
const name = rest.join(' ') || id;
const dir = join('src', 'data', 'regions', id);
if (existsSync(dir)) {
  console.error(`${dir} already exists`);
  process.exit(1);
}
const folders = ['map', 'quests', 'dialogues', 'creatures', 'bosses', 'items', 'art', 'audio'];
for (const f of folders) {
  mkdirSync(join(dir, f), { recursive: true });
  writeFileSync(join(dir, f, '.gitkeep'), '');
}
const write = (f, s) => writeFileSync(join(dir, f), s.replace(/\r?\n/g, '\n'));
write('manifest.ts', `import type { RegionManifest } from '../types';

export const MANIFEST: RegionManifest = {
  id: '${id}',
  name: '${name.replace(/'/g, "\\'")}',
  levels: [1, 10],
  tier: 1,
  maps: [],
  hub: '',
  links: ['mainland'],
};
`);
write('map/maps.ts', `import type { MapData } from '../../../maps/builder';

/** Map builders this region adds, by map id (found by data/maps/index.ts). */
export const MAPS: Record<string, () => MapData> = {};
`);
write('BRIEF.md', `# Region brief: ${name}

Written in stage 0 and approved before any agent builds (docs/16 §3-4).

## Theme and tone

## Level band, gear tier and drop tier, size

## Travel hub and links

## Main arc (8-10 main quests, one line each, with the Shard or story thread)

## Side quests (reward type from docs/05 rule 9, and the main quest each helps)

## Bosses (mini bosses and where each is hidden, main bosses, dungeon, raid, uniques)

## Creatures and critters by area

## Items, recipes, shops and gear

## Shopping list for Art and Audio

## Reserved IDs (one table per owner)

## Done when
`);
console.log(`Created ${dir}. Fill in BRIEF.md, then run npm run check.`);
