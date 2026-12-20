import { describe, expect, it } from 'vitest';
import { REHEARSAL_NPCS } from '../src/data/regions/rehearsal/creatures/creatures-rehearsal';

const RESERVED_ITEMS = ['meadow_tuft', 'meadow_tonic', 'brackenstaff', 'bones'];

describe('rehearsal creatures', () => {
  const byId = Object.fromEntries(REHEARSAL_NPCS.map((n) => [n.id, n]));
  it('defines the reserved npcs', () => {
    expect(Object.keys(byId).sort()).toEqual(['meadow_hare', 'warden_pim']);
  });
  it('hare has sane combat, a hint and reserved drops', () => {
    const c = byId.meadow_hare.combat!;
    expect(c.level).toBe(2);
    expect(c.hp).toBeGreaterThan(0);
    expect(c.chaseRange).toBeGreaterThan(0);
    expect(c.weakness || c.resist).toBeTruthy();
    expect(c.hint).toBeTruthy();
    expect(c.aggressive).toBeFalsy();
    expect(byId.meadow_hare.sprite).toBe('rat');
    const ids = [...(c.drops.always ?? []).map((d) => d.item), ...(c.drops.main ?? []).flatMap((e) => (e.drop ? [e.drop.item] : []))];
    expect(ids).toContain('bones');
    expect(ids).toContain('meadow_tuft');
    for (const id of ids) expect(RESERVED_ITEMS).toContain(id);
  });
  it('warden is a humanoid with look, dialogue and shop', () => {
    const p = byId.warden_pim;
    expect(p.sprite).toBe('humanoid');
    expect(p.look).toBeTruthy();
    expect(p.dialogue).toBe('warden_pim');
    expect(p.shop).toBe('rehearsal_stall');
    expect(p.combat).toBeUndefined();
  });
});
