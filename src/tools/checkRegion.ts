import { MAP_BUILDERS } from '../data/maps';
import { REGIONS } from '../data/regions';
import { ALLOWLIST, HARD_LINES } from './sizeLimits';

const files = import.meta.glob('../data/regions/**/*', { query: '?raw', import: 'default', eager: true }) as Record<string, string>;
const OWNED = ['map', 'quests', 'dialogues', 'creatures', 'bosses', 'items', 'art', 'audio'];

/** Problems with one region pack, found without running the game (docs/16 §5). Empty means it passes. */
export function checkRegion(id: string): string[] {
  const out: string[] = [];
  const base = `../data/regions/${id}/`;
  const mine = Object.entries(files).filter(([p]) => p.startsWith(base));
  if (!mine.length) return [`No pack folder src/data/regions/${id}/`];
  const manifest = REGIONS.find((r) => r.id === id);
  if (!manifest) out.push('manifest.ts is missing or exports no MANIFEST');
  else {
    if (manifest.levels[0] > manifest.levels[1]) out.push('manifest levels are the wrong way round');
    for (const m of manifest.maps) if (!MAP_BUILDERS[m]) out.push(`manifest lists map "${m}", but map/maps.ts does not register it`);
    for (const l of manifest.links) if (!REGIONS.some((r) => r.id === l)) out.push(`links to unknown region "${l}"`);
  }
  const brief = mine.find(([p]) => p === `${base}BRIEF.md`);
  if (!brief) out.push('BRIEF.md is missing');
  else if (/^## .*\n+(?=## |$)/m.test(`${brief[1].trimEnd()}\n`)) out.push('BRIEF.md has empty sections: fill them in before building');
  for (const [p, text] of mine) {
    const n = text.split('\n').length;
    const repoPath = `src/data/regions/${id}/${p.slice(base.length)}`;
    if (/\.ts$/.test(p) && n > HARD_LINES && !(repoPath in ALLOWLIST)) out.push(`${p.replace(base, '')} is ${n} lines (limit ${HARD_LINES})`);
    const dir = p.slice(base.length).split('/')[0];
    if (p.slice(base.length).includes('/') && !OWNED.includes(dir)) out.push(`${p.replace(base, '')} is in a folder no agent owns`);
  }
  for (const [p] of mine) {
    const rel = p.slice(base.length);
    if (/^quests\/.+\.ts$/.test(rel) && !/^quests\/(quests|side)-[\w-]+\.ts$/.test(rel)) out.push(`${rel}: quest files must be named quests-*.ts (or side-*.ts for the side-quest list)`);
    if (/^dialogues\/.+\.ts$/.test(rel) && !/^dialogues\/dialogues-[\w-]+\.ts$/.test(rel)) out.push(`${rel}: dialogue files must be named dialogues-*.ts`);
  }
  return out;
}
