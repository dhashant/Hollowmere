import { describe, expect, it } from 'vitest';
import { MapBuilder } from '../src/data/maps/builder';
import { MAP_BUILDERS } from '../src/data/maps';
import { ITEMS } from '../src/data/items';
import { NPCS } from '../src/data/npcs';
import { REHEARSAL_BOSS_NPCS } from '../src/data/regions/rehearsal/bosses/bosses-rehearsal';
import { simulateMany, type SimLoadout } from '../src/game/bossSim';

/*
 * Old Bracken (Testing Meadow mini boss): the def's shape, and the fight simulator at a 95% skilled-bot
 * win rate in tier 1 (bronze) gear. The real-map run waits for `rehearsal_meadow`; a local scratch map
 * (registered here only, never in the pack) lets the same fight run before it exists.
 */
const BRACKEN = REHEARSAL_BOSS_NPCS.find((n) => n.id === 'old_bracken')!;
const LOADOUT: SimLoadout = {
  levels: { attack: 10, strength: 10, defence: 10, vitality: 12 },
  gear: ['bronze_sword', 'wooden_shield', 'bronze_helm', 'bronze_platebody', 'bronze_platelegs'],
  food: { id: 'herring', qty: 6 },
};

describe('Old Bracken: definition', () => {
  const boss = BRACKEN.boss!;
  it('is registered and uses an existing sprite', () => {
    expect(NPCS.old_bracken).toBeDefined();
    expect(BRACKEN.sprite).toBe('goat');
    expect(BRACKEN.combat!.level).toBeGreaterThanOrEqual(6);
    expect(BRACKEN.combat!.level).toBeLessThanOrEqual(10);
  });
  it('has phases from 1 downwards that name real attacks', () => {
    expect(boss.phases[0].below).toBe(1);
    const ids = new Set(boss.attacks.map((a) => a.id));
    let prev = 2;
    for (const p of boss.phases) { expect(p.below).toBeLessThan(prev); prev = p.below; for (const a of p.attacks) expect(ids.has(a)).toBe(true); }
    expect(boss.attacks.length).toBeGreaterThanOrEqual(2);
    expect(boss.setup).toBeDefined();
  });
  it('gives every attack a wind-up, a strike and an impact', () => {
    for (const a of boss.attacks) { expect(a.windup).toBeGreaterThanOrEqual(2); expect(a.anim.windup).toBeTruthy(); expect(a.anim.strike).toBeTruthy(); expect(a.anim.impact).toBeTruthy(); }
  });
  it('always drops bones and drops the reserved unique at about 1/100', () => {
    const d = BRACKEN.combat!.drops!;
    expect(d.always?.some((e) => e.item === 'bones')).toBe(true);
    const rare = d.rare!.find((r) => r.drop.item === 'brackenstaff')!;
    expect(rare.chance).toBeGreaterThanOrEqual(100);
    expect(rare.chance).toBeLessThanOrEqual(150);
  });
});

describe('Old Bracken: fight simulator', () => {
  const run = (map: string, start: { x: number; y: number }) => {
    const r = simulateMany({ map, boss: 'old_bracken', start, loadout: LOADOUT, bot: 'skilled' }, 100);
    console.log(`Old Bracken on ${map}: ${r.wins}/${r.results.length}`);
    expect(r.rate).toBeGreaterThanOrEqual(0.95);
  };

  it('a skilled bot in bronze wins at least 95% on the scratch map', () => {
    // 36 x 24 meadow, the ram in the north-east corner, the player a few tiles away.
    MAP_BUILDERS.__bracken_scratch = () => {
      const m = new MapBuilder(36, 24, '.');
      m.spawn(31, 4, 'old_bracken');
      return m.build('__bracken_scratch', 'Scratch', { x: 18, y: 21 }, { x: 18, y: 21 });
    };
    // The Items agent's drops may not exist yet: stub them for this run only.
    const stubbed = ['meadow_tuft', 'brackenstaff'].filter((id) => !ITEMS[id]);
    for (const id of stubbed) ITEMS[id] = { id, name: id, examine: '', icon: 'logs', value: 1 };
    try { run('__bracken_scratch', { x: 27, y: 8 }); } finally { delete MAP_BUILDERS.__bracken_scratch; for (const id of stubbed) delete ITEMS[id]; }
  });

  it.skipIf(!('rehearsal_meadow' in MAP_BUILDERS))('a skilled bot in bronze wins at least 95% on rehearsal_meadow', () => {
    run('rehearsal_meadow', { x: 28, y: 8 });
  });
});
