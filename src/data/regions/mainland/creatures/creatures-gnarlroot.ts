import type { NpcDef } from '../../../npcs';

/** Gnarlroot Hollow's creatures (S17, docs/04): the gnarled treants, and the saplings Old Gnarl wakes. */
export const GNARLROOT_NPCS: NpcDef[] = [
  {
    id: 'gnarled_treant', region: 'mossgrove', family: 'plant', name: 'Gnarled treant', examine: 'A stump the height of a man, walking on two roots, with one long bough for an arm and a green light in its knots.', sprite: 'treant', wander: 2, shardTouched: true,
    combat: { level: 26, hp: 44, atk: 19, str: 18, def: 16, bonuses: { atk: 7, str: 8, def: 8, defT: { point: 6, blunt: 3, ranged: 3 } }, speed: 5, type: 'blunt', weakness: 'edge',
      hint: 'Thick, but it has a grain. An axe or a sword splits it where a mace only dents it.', chaseRange: 12, aggressive: true, aggroRange: 3, respawnTicks: 70,
      drops: {
        always: [{ item: 'logs', min: 1, max: 3 }],
        main: [{ weight: 5, drop: { item: 'oak_logs', min: 1, max: 3 } }, { weight: 3, drop: { item: 'willow_logs', min: 1, max: 2 } }, { weight: 4, drop: { item: 'coins', min: 20, max: 70 } }, { weight: 3, drop: null }],
        rare: [{ chance: 30, drop: { item: 'rootwoven_helm' } }, { chance: 45, drop: { item: 'rootwoven_platelegs' } }, { chance: 60, drop: { item: 'rootwoven_platebody' } }],
      } },
  },
  {
    id: 'sapling', region: 'mossgrove', family: 'plant', name: 'Sapling', examine: 'A knee-high sprout of dry, brittle wood, pulled from the ground by a voice it cannot ignore. The roots of the Hollow feed it, and it feeds Old Gnarl.', sprite: 'sapling', shardTouched: true,
    combat: { level: 3, hp: 12, atk: 4, str: 4, def: 2, bonuses: { atk: 1, str: 1, def: 1 }, speed: 4, type: 'blunt', weakness: 'ember', flammable: true,
      hint: 'Dry as kindling. A spark from a tinderbox would finish it at once.', chaseRange: 12, aggressive: true, aggroRange: 6, respawnTicks: 9999, drops: {} },
  },
];
