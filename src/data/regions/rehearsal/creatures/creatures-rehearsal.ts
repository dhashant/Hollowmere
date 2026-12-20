import type { NpcDef } from '../../../npcs';

/** Creatures and people of the Testing Meadow (S14f rehearsal). */
export const REHEARSAL_NPCS: NpcDef[] = [
  {
    id: 'meadow_hare', region: 'meadow', family: 'beast', name: 'Meadow hare', examine: 'Looks timid. Bites like it has a grudge.', sprite: 'rat', wander: 4,
    combat: {
      level: 2, hp: 5, atk: 2, str: 2, def: 1, bonuses: { atk: 0, str: 0, def: 0 }, speed: 4, type: 'point', weakness: 'edge',
      hint: 'Long ears, thin skin: a quick blade does the job.', chaseRange: 6, respawnTicks: 30,
      drops: { always: [{ item: 'bones' }], main: [{ weight: 3, drop: { item: 'meadow_tuft' } }, { weight: 2, drop: null }] },
    },
  },
  {
    id: 'warden_pim', name: 'Warden Pim', examine: 'Keeper of the meadow, with a crooked hat and a ring of keys.', sprite: 'humanoid', wander: 1,
    look: {
      skin: '#f4c8ae', hair: '#7a5a3a', hairStyle: 'short', eyes: '#4a3a2a', shirt: '#6a7a4a', legs: '#4a463c', boots: '#3a3026',
      outfit: { hat: { style: 'wide', color: '#8a7a4a' }, belt: '#4a3424' },
    },
    dialogue: 'warden_pim', shop: 'rehearsal_stall',
    chatter: ['Mind the hedges, they bite back.', 'Fine weather for hares.', 'Something large sleeps in the bracken, they say.'],
  },
];
