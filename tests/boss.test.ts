import { describe, expect, it } from 'vitest';
import { simulateMany, type SimLoadout, type SimResult } from '../src/game/bossSim';

/*
 * The fight simulator's checks (docs/08 S8, docs/03 §1.1). Grisk's dungeon is a tier 1 (Warbone)
 * dungeon, so the tier below is iron. Warbone arrives in S14; until then iron stands in for the tier
 * he drops too, which makes the careless check easier to pass than it will be, so it's rerun then.
 */
const LEVELS = { attack: 12, strength: 12, defence: 12, vitality: 15 };
const FOOD = { id: 'herring', qty: 10 };
const BRONZE: SimLoadout = { levels: LEVELS, gear: ['bronze_sword', 'wooden_shield', 'bronze_helm', 'bronze_platebody', 'bronze_platelegs'], food: FOOD };
const IRON: SimLoadout = { levels: LEVELS, gear: ['iron_sword', 'wooden_shield', 'iron_helm', 'iron_platebody', 'iron_platelegs'], food: FOOD };
const GRISK = { map: 'sewers', boss: 'grisk', start: { x: 36, y: 24 } };

const summary = (label: string, r: { wins: number; results: SimResult[] }) => {
  const avg = (k: keyof SimResult) => (r.results.reduce((n, x) => n + Number(x[k]), 0) / r.results.length).toFixed(1);
  return `${label}: ${r.wins}/${r.results.length} won · ${avg('ticks')} ticks · food left ${avg('foodLeft')} · specials taken ${avg('specialsTaken')} · interrupts ${avg('interrupts')}`;
};

describe('fight simulator: Rat-King Grisk', () => {
  it('a skilled bot in the tier below (iron) wins at least 95% of runs', () => {
    const r = simulateMany({ ...GRISK, loadout: IRON, bot: 'skilled' }, 100);
    console.log(summary('skilled · iron', r));
    expect(r.rate).toBeGreaterThanOrEqual(0.95);
  });

  it('still wins at least 95% a tier lower again (bronze): the mechanics carry the fight', () => {
    const r = simulateMany({ ...GRISK, loadout: BRONZE, bot: 'skilled' }, 100);
    console.log(summary('skilled · bronze', r));
    expect(r.rate).toBeGreaterThanOrEqual(0.95);
  });

  it('a careless bot that ignores the mechanics loses most runs', () => {
    const r = simulateMany({ ...GRISK, loadout: IRON, bot: 'careless' }, 100);
    console.log(summary('careless · iron', r));
    expect(r.rate).toBeLessThan(0.5);
  });

  it('is deterministic for a seed', () => {
    const a = simulateMany({ ...GRISK, loadout: IRON, bot: 'skilled' }, 3, 5);
    const b = simulateMany({ ...GRISK, loadout: IRON, bot: 'skilled' }, 3, 5);
    expect(a.results).toEqual(b.results);
  });
});
