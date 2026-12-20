import { describe, expect, it } from 'vitest';
import { ITEMS } from '../src/data/items';
import { SHOPS } from '../src/data/shops';

describe('rehearsal items', () => {
  it('registers the items', () => {
    for (const id of ['meadow_tuft', 'meadow_tonic', 'brackenstaff']) expect(ITEMS[id], id).toBeDefined();
    expect(ITEMS.meadow_tonic.food?.heals).toBe(8);
    expect(ITEMS.meadow_tuft.equip).toBeUndefined();
  });
  it('the staff is a unique weapon that is not for sale', () => {
    const s = ITEMS.brackenstaff;
    expect(s.equip?.slot).toBe('weapon');
    expect(s.unique).toBe(true);
    expect(s.uniqueSource).toBe('Old Bracken');
    for (const shop of Object.values(SHOPS)) for (const st of shop.stock) expect(st.item).not.toBe('brackenstaff');
  });
  it('the stall stocks real items and buys tufts', () => {
    const shop = SHOPS.rehearsal_stall;
    expect(shop.owner).toBe('warden_pim');
    expect(shop.buyRate).toBe(0.6);
    for (const st of shop.stock) expect(ITEMS[st.item], st.item).toBeDefined();
    expect(shop.stock.some((s) => s.item === 'meadow_tonic')).toBe(true);
    expect(ITEMS.meadow_tuft.trade).toBe('craft');
    expect(shop.buys).toContain('craft');
  });
});
