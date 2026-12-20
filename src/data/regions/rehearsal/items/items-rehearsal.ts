import type { ItemDef } from '../../../items';

/** Testing Meadow items (S14f rehearsal). Tier 1. */
export const REHEARSAL_ITEMS: ItemDef[] = [
  { id: 'meadow_tuft', region: 'meadow', name: 'Meadow tuft', examine: 'A soft tuft of hare fur, still smelling of clover. Warden Pim collects them; a shop will pay a few coins.', icon: 'tuft', value: 3, trade: 'craft' },
  { id: 'meadow_tonic', region: 'meadow', name: 'Meadow tonic', examine: 'A herbal drink of clover and mint in a stoppered bottle. Sweet, and gentler than it looks.', icon: 'tonic', value: 10, food: { heals: 8 } },
  // Old Bracken's crook-staff. Technique first (spell aim, a little accuracy), no strength; its quirk is
  // herding: hits on creatures drawn as goats (rams and the like) always find their weak spot.
  { id: 'brackenstaff', region: 'meadow', name: 'Brackenstaff', examine: "Old Bracken's crook-staff, knotted oak hung with dried bracken. It helps you aim spells, and sheep and goats know a shepherd's stick: hits on them always find their mark.", icon: 'staff:oak', value: 120, unique: true, uniqueSource: 'Old Bracken',
    equip: { slot: 'weapon', bonuses: { mag: 8, atk: 3 }, speed: 5, bane: 'goat' } },
];
