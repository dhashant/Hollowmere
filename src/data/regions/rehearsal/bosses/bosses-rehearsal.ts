import type { NpcDef } from '../../../npcs';

/*
 * Testing Meadow bosses (S14f rehearsal). Old Bracken is a mini boss found by exploring the bracken
 * patch in the north-east corner, like Grisk. He reuses the 'goat' creature sprite and the existing
 * poses (raise, slam, rear, bite). He wields a crook-staff: the unique `brackenstaff` (about 1/100).
 */
export const REHEARSAL_BOSS_NPCS: NpcDef[] = [
  {
    id: 'old_bracken', region: 'meadow', family: 'beast', name: 'Old Bracken', examine: 'A ram as broad as a haycart, fleece matted with a lifetime of bracken. One horn carries a shepherd\'s crook.', sprite: 'goat', wander: 2,
    combat: { level: 8, hp: 32, atk: 7, str: 6, def: 4, bonuses: { atk: 4, str: 2, def: 2 }, speed: 4, type: 'blunt', weakness: 'point', hint: 'He lowers his head before he charges: step aside. His tangled fleece takes a poke better than a swing.', aggressive: true, aggroRange: 4, respawnTicks: 80,
      drops: {
        always: [{ item: 'bones' }],
        main: [{ weight: 4, drop: { item: 'coins', min: 10, max: 30 } }, { weight: 2, drop: { item: 'meadow_tuft', min: 1, max: 2 } }, { weight: 1, drop: null }],
        rare: [{ chance: 100, drop: { item: 'brackenstaff' } }],
      } },
    boss: {
      kind: 'mini',
      type: 'technical',
      secondaryType: 'damage',
      setup: { levels: { attack: 10, strength: 10, defence: 10, vitality: 12 }, foodHeals: 40 },
      intro: 'Old Bracken lowers his horns. This is his hill, and you are standing on it.',
      defeat: 'The old ram sags into the bracken with a long, offended sigh.',
      attacks: [
        { id: 'charge', line: 'Bracken paws the ground and lowers his horns!', windup: 3, shape: 'area', r: 1, share: 0.25, cooldown: 7, anim: { windup: 'raise', strike: 'slam', impact: 'quake' } },
        { id: 'butt', line: 'Bracken rears back to butt you!', windup: 3, shape: 'reach', share: 0.3, interrupt: 4, cooldown: 7, anim: { windup: 'rear', strike: 'bite', impact: 'chomp' } },
        { id: 'stomp', line: 'Bracken rises on his hind legs!', windup: 4, shape: 'area', r: 2, share: 0.2, cooldown: 8, anim: { windup: 'raise', strike: 'slam', impact: 'quake' } },
      ],
      phases: [
        { below: 1, attacks: ['charge', 'butt'] },
        { below: 0.65, line: 'Bracken snorts and shakes the bracken from his fleece.', attacks: ['butt', 'charge', 'stomp'] },
        { below: 0.3, line: 'Bracken bellows, wild-eyed!', attacks: ['stomp', 'butt', 'charge', 'charge'] },
      ],
    },
  },
];
