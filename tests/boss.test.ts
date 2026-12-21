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

/** Skarg's Warren is a Warbone (tier 1) melee dungeon: the tier below is iron. Better armour only if you play it. */
const SKARG_LEVELS = { attack: 20, strength: 20, defence: 20, vitality: 22 };
const SKARG_FOOD = { id: 'trout', qty: 22 };
const SKARG = { map: 'warren', boss: 'skarg', start: { x: 47, y: 24 } };
const SKARG_IRON: SimLoadout = { levels: SKARG_LEVELS, gear: ['iron_sword', 'wooden_shield', 'iron_helm', 'iron_platebody', 'iron_platelegs'], food: SKARG_FOOD };
const SKARG_WARBONE: SimLoadout = { ...SKARG_IRON, gear: ['iron_sword', 'wooden_shield', 'warbone_helm', 'warbone_platebody', 'warbone_platelegs'] };

describe('fight simulator: Skarg the Warchief', () => {
  it('a skilled bot in iron wins at least 95% of runs', () => {
    const r = simulateMany({ ...SKARG, loadout: SKARG_IRON, bot: 'skilled' }, 100);
    console.log(summary('skilled · iron', r));
    expect(r.rate).toBeGreaterThanOrEqual(0.95);
  });

  it('a careless bot loses most runs even in Warbone, the tier he drops', () => {
    const r = simulateMany({ ...SKARG, loadout: SKARG_WARBONE, bot: 'careless' }, 100);
    console.log(summary('careless · warbone', r));
    expect(r.rate).toBeLessThan(0.5);
  });

  it('is fought with the setup the boss definition records', async () => {
    const { NPCS } = await import('../src/data/npcs');
    const setup = NPCS.skarg.boss!.setup!;
    expect(setup.levels).toEqual(SKARG_LEVELS);
    expect(setup.foodHeals).toBe(SKARG_FOOD.qty * 7);
  });
});

/** Old Gnarl's Hollow is a Rootwoven (tier 2) dungeon, and the tier below is steel: a steel sword, shield and plate. */
const GNARL_LEVELS = { attack: 28, strength: 28, defence: 28, vitality: 30 };
const GNARL_FOOD = { id: 'trout', qty: 22 };
const GNARL = { map: 'hollow', boss: 'old_gnarl', start: { x: 46, y: 22 } };
/** The Hollow's hint says an edge finds his grain, so the aggressive style (the sword's cut) is the fair way to fight him. */
const GNARL_STEEL: SimLoadout = { levels: GNARL_LEVELS, gear: ['steel_sword', 'wooden_shield', 'steel_helm', 'steel_platebody', 'steel_platelegs'], food: GNARL_FOOD, style: 'aggressive' };
const GNARL_ROOTWOVEN: SimLoadout = { ...GNARL_STEEL, gear: ['steel_sword', 'wooden_shield', 'rootwoven_helm', 'rootwoven_platebody', 'rootwoven_platelegs'] };

describe('fight simulator: Old Gnarl', () => {
  it('a skilled bot in steel wins at least 95% of runs', () => {
    const r = simulateMany({ ...GNARL, loadout: GNARL_STEEL, bot: 'skilled' }, 100);
    console.log(summary('skilled · steel', r));
    expect(r.rate).toBeGreaterThanOrEqual(0.95);
  });

  it('a careless bot loses most runs even in Rootwoven, the tier he drops', () => {
    const r = simulateMany({ ...GNARL, loadout: GNARL_ROOTWOVEN, bot: 'careless' }, 100);
    console.log(summary('careless · rootwoven', r));
    expect(r.rate).toBeLessThan(0.5);
  });

  it('is fought with the setup the boss definition records', async () => {
    const { NPCS } = await import('../src/data/npcs');
    const setup = NPCS.old_gnarl.boss!.setup!;
    expect(setup.levels).toEqual(GNARL_LEVELS);
    expect(setup.foodHeals).toBe(GNARL_FOOD.qty * 7);
  });
});
