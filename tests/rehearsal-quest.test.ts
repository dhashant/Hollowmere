import { describe, expect, it } from 'vitest';
import { ITEMS } from '../src/data/items';
import { MAP_BUILDERS } from '../src/data/maps';
import { NPCS } from '../src/data/npcs';
import { DIALOGUES } from '../src/data/dialogues';
import { QUESTS } from '../src/data/quests';
import { Game } from '../src/game/game';
import { buildSaltmarrow } from '../src/data/maps/saltmarrow';
import { REHEARSAL_QUESTS } from '../src/data/regions/rehearsal/quests/quests-rehearsal';
import { extendRehearsalDialogues } from '../src/data/regions/rehearsal/dialogues/dialogues-rehearsal';

const ready = 'rehearsal_meadow' in MAP_BUILDERS && 'meadow_tuft' in ITEMS && 'warden_pim' in NPCS;

describe('rehearsal quest (in isolation)', () => {
  it('defines a well-formed quest and dialogue', () => {
    const q = REHEARSAL_QUESTS.meadow_errand;
    expect(q.completeStage).toBe(100);
    for (const s of [0, 10, 100]) expect(q.journal[s]).toBeTruthy();
    expect(q.tasks![10]).toMatchObject({ kind: 'bring', to: 'warden_pim', next: 100 });
    const all = {} as typeof DIALOGUES;
    extendRehearsalDialogues(all);
    const d = all.warden_pim;
    expect(d.nodes[d.start({ questStage: () => 0, owned: () => 0 } as never, {} as never)]).toBeDefined();
    for (const n of Object.values(d.nodes)) for (const o of n.options ?? []) if (o.next) expect(d.nodes[o.next]).toBeDefined();
  });

  it.skipIf(!ready)('runs the errand end to end', () => {
    expect(QUESTS.meadow_errand).toBeDefined();
    const g = new Game(MAP_BUILDERS.rehearsal_meadow ? buildSaltmarrow() : buildSaltmarrow(), 7);
    const d = DIALOGUES.warden_pim;
    expect(d.start(g, {} as never)).toBe('hello');
    d.nodes.accept.action!(g);
    expect(g.questStage('meadow_errand')).toBe(10);
    expect(d.start(g, {} as never)).toBe('remind');
    g.giveItem('meadow_tuft', 3);
    expect(d.start(g, {} as never)).toBe('tufts');
    d.nodes.tufts.action!(g);
    expect(g.questStage('meadow_errand')).toBe(100);
    expect(g.owned('meadow_tonic')).toBe(3);
    expect(g.owned('meadow_tuft')).toBe(0);
  });
});
