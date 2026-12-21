import type { NpcDef } from '../../../npcs';

/**
 * Old Gnarl (docs/04, S17): a great oak drowned in raw Song, holding the Hollow. Technical fight:
 * root bursts tear up the ground round you (move off the marked tiles), and his saplings feed him
 * while they live, so put them out (cut them down, or a tinderbox finishes one at once).
 */
export const GNARLROOT_NPCS: NpcDef[] = [
  {
    id: 'old_gnarl', region: 'mossgrove', family: 'plant', name: 'Old Gnarl', examine: 'A tree the size of a cottage, walking. Something that was once a great oak has been woken far too hard, and a plate of green glass hums in its chest.', sprite: 'old_gnarl', wander: 1, shard: 1, shardTouched: true,
    combat: { level: 40, hp: 160, atk: 30, str: 28, def: 12, bonuses: { atk: 14, str: 14, def: 5, defT: { point: 5, blunt: 3, ranged: 3 } }, speed: 6, type: 'blunt', weakness: 'edge', hint: 'He has a grain, and the glass in his chest is the heart of him. An edge finds it. Mind the ground, and put out his saplings.', chaseRange: 14, aggressive: true, aggroRange: 5, respawnTicks: 220,
      drops: {
        always: [{ item: 'bones' }, { item: 'oak_logs', min: 3, max: 6 }, { item: 'coins', min: 250, max: 600 }],
        main: [{ weight: 4, drop: { item: 'rootwoven_helm' } }, { weight: 3, drop: { item: 'rootwoven_platelegs' } }, { weight: 2, drop: { item: 'rootwoven_platebody' } }, { weight: 3, drop: { item: 'willow_logs', min: 4, max: 8 } }, { weight: 3, drop: { item: 'steel_arrow', min: 15, max: 30 } }],
        rare: [{ chance: 40, drop: { item: 'gnarlwood_bow' } }],
      } },
    boss: {
      kind: 'main',
      type: 'technical',
      secondaryType: 'skill',
      setup: { levels: { attack: 28, strength: 28, defence: 28, vitality: 30 }, foodHeals: 154 },
      intro: 'THE SONG… IS SO LOUD… LEAVE… OR TAKE ROOT.',
      defeat: 'Quiet… at last… the green… goes quiet…',
      regrow: { npc: 'sapling', heal: 1, every: 3, line: 'The saplings feed Old Gnarl, and his wounds knit. Put them out!' },
      attacks: [
        { id: 'roots', line: 'The ground round you shudders, and the roots rise!', windup: 3, shape: 'roots', count: 7, share: 0.2, cooldown: 5, anim: { windup: 'rumble', strike: 'burst', impact: 'roots' } },
        { id: 'sweep', line: 'Old Gnarl draws back a great bough!', windup: 3, shape: 'reach', share: 0.3, interrupt: 4, cooldown: 8, anim: { windup: 'wind', strike: 'sweep', impact: 'quake' } },
        { id: 'grasp', line: 'The whole floor of the Hollow heaves!', windup: 2, shape: 'roots', count: 11, share: 0.17, cooldown: 3, anim: { windup: 'rumble', strike: 'burst', impact: 'roots' } },
      ],
      phases: [
        { below: 1, attacks: ['roots', 'roots', 'sweep'] },
        { below: 0.75, line: 'GROW! GROW! FEED ME!', summon: { npc: 'sapling', count: 2 }, attacks: ['roots', 'sweep', 'roots'] },
        { below: 0.45, line: 'THE HOLLOW… ANSWERS… ME…', summon: { npc: 'sapling', count: 3 }, attacks: ['roots', 'roots', 'sweep'] },
        { below: 0.2, line: 'TAKE… ROOT…!', summon: { npc: 'sapling', count: 3 }, attacks: ['grasp', 'sweep', 'grasp'] },
      ],
    },
  },
];
