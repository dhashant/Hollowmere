import { CRITTERS } from '../data/critters';
import { ITEMS } from '../data/items';
import { MAP_BUILDERS } from '../data/maps';
import { NPCS } from '../data/npcs';
import { QUESTS } from '../data/quests';
import { REGIONS } from '../data/regions';
import { SKILLS } from '../game/skills';

export interface CountRow { label: string; built: number; target?: number; note?: string }

/** Content built against the full-game targets in docs/00 §6. Used by `npm run content:count` and its test. */
export function countContent(): CountRow[] {
  const npcs = Object.values(NPCS);
  const bosses = npcs.filter((n) => n.boss);
  return [
    // The mainland is region 1 until it becomes a pack (S14e).
    { label: 'Regions', built: 1 + REGIONS.length, target: 18 },
    { label: 'Maps', built: Object.keys(MAP_BUILDERS).length },
    { label: 'Skills', built: SKILLS.length, target: 22 },
    { label: 'Quests', built: Object.keys(QUESTS).length, target: 400, note: '150 main, 250 side; not yet told apart' },
    { label: 'Bosses (mini and main)', built: bosses.length, target: 75, note: '50 mini, 25 main; not yet told apart' },
    { label: 'Monsters', built: npcs.filter((n) => n.combat && !n.boss).length, target: 120 },
    { label: 'Critters', built: Object.keys(CRITTERS).length },
    { label: 'People (no combat)', built: npcs.filter((n) => !n.combat).length },
    { label: 'Items', built: Object.keys(ITEMS).length, target: 900 },
  ];
}
