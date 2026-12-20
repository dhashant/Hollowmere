import type { ShopDef } from '../../../shops';

export const REHEARSAL_SHOPS: Record<string, ShopDef> = {
  rehearsal_stall: {
    id: 'rehearsal_stall', name: "Pim's Gate Stall", owner: 'warden_pim', buys: ['materials', 'craft'], buyRate: 0.6, sellRate: 1.2,
    stock: [{ item: 'meadow_tonic', qty: 10 }],
  },
};
