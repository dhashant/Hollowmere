import type { Bonuses } from '../game/combat';

export interface DropEntry { item: string; min?: number; max?: number }
export interface DropTable {
  always?: DropEntry[];
  /** Weighted main table: exactly one roll. A null item means "nothing". */
  main?: { weight: number; drop: DropEntry | null }[];
  /** Independent 1/N rolls. */
  rare?: { chance: number; drop: DropEntry }[];
}

export type HairStyle = 'spiky' | 'long' | 'bun' | 'short' | 'ponytail' | 'none';

/** Anime-style character look, used for the map sprite and the dialogue portrait. */
export interface Look {
  skin: string;
  hair: string;
  hairStyle: HairStyle;
  eyes: string;
  shirt: string;
  legs: string;
  boots?: string;
  /** Goblin-style pointed ears, no eye shine. */
  monster?: boolean;
  beard?: boolean;
}

export interface NpcDef {
  id: string;
  name: string;
  examine: string;
  /** 'humanoid' uses `look`; otherwise a creature sprite key (rat, chicken). */
  sprite: 'humanoid' | 'rat' | 'chicken' | 'goat';
  look?: Look;
  wander?: number; // tiles from spawn
  dialogue?: string;
  /** Shop id from data/shops: gives the NPC a Trade option. */
  shop?: string;
  thieving?: { level: number; xp: number; loot: DropTable; stunTicks: number; damage: number };
  combat?: {
    level: number;
    hp: number;
    atk: number; str: number; def: number;
    bonuses: Bonuses;
    speed: number; // ticks between attacks
    aggressive?: boolean;
    aggroRange?: number;
    respawnTicks: number;
    drops: DropTable;
  };
}

const SKIN = { fair: '#f8d8bc', tan: '#e2b48c', deep: '#a8764e', goblin: '#8aae5a' };

const islanderPockets = { level: 1, xp: 8, stunTicks: 5, damage: 1, loot: { main: [{ weight: 8, drop: { item: 'coins', min: 3, max: 9 } }, { weight: 1, drop: { item: 'redberries' } }] } };

const defs: NpcDef[] = [
  {
    id: 'chicken', name: 'Chicken', examine: 'Yep, definitely a chicken.', sprite: 'chicken', wander: 3,
    combat: { level: 1, hp: 3, atk: 1, str: 1, def: 1, bonuses: { atk: -40, str: -40, def: -40 }, speed: 5, respawnTicks: 25,
      drops: { always: [{ item: 'bones' }, { item: 'raw_chicken' }], main: [{ weight: 1, drop: { item: 'feather', min: 3, max: 10 } }, { weight: 1, drop: null }] } },
  },
  {
    id: 'giant_rat', name: 'Giant rat', examine: 'Overgrown and overconfident.', sprite: 'rat', wander: 4,
    combat: { level: 3, hp: 5, atk: 2, str: 3, def: 2, bonuses: { atk: 0, str: 0, def: 0 }, speed: 4, respawnTicks: 30,
      drops: { always: [{ item: 'bones' }], main: [{ weight: 6, drop: null }, { weight: 3, drop: { item: 'coins', min: 1, max: 8 } }, { weight: 1, drop: { item: 'rat_tail' } }] } },
  },
  {
    id: 'goat', name: 'Cliff goat', examine: 'Stubborn, sure-footed, and wearing a perfectly good hide.', sprite: 'goat', wander: 3,
    combat: { level: 2, hp: 5, atk: 1, str: 2, def: 1, bonuses: { atk: 0, str: 0, def: 0 }, speed: 5, respawnTicks: 25,
      drops: { always: [{ item: 'bones' }, { item: 'goat_hide' }] } },
  },
  {
    id: 'goblin', name: 'Goblin', examine: 'An ugly green creature.', sprite: 'humanoid', wander: 4,
    look: { skin: SKIN.goblin, hair: '#3a2a20', hairStyle: 'none', eyes: '#d84a2a', shirt: '#7a5a38', legs: '#5a4630', boots: '#3a2a1a', monster: true },
    combat: { level: 5, hp: 7, atk: 4, str: 5, def: 3, bonuses: { atk: 2, str: 2, def: 2 }, speed: 4, aggressive: true, aggroRange: 3, respawnTicks: 40,
      drops: {
        always: [{ item: 'bones' }],
        main: [
          { weight: 10, drop: null },
          { weight: 8, drop: { item: 'coins', min: 3, max: 25 } },
          { weight: 2, drop: { item: 'bronze_dagger' } },
          { weight: 2, drop: { item: 'bronze_helm' } },
          { weight: 1, drop: { item: 'wooden_shield' } },
          { weight: 1, drop: { item: 'leather_boots' } },
        ],
        rare: [{ chance: 64, drop: { item: 'iron_sword' } }],
      } },
  },
  {
    id: 'wren', name: 'Wren', examine: 'The lighthouse keeper. Keen-eyed and salt-weathered.', sprite: 'humanoid',
    look: { skin: SKIN.fair, hair: '#dcdad0', hairStyle: 'long', eyes: '#3a5a7a', shirt: '#3a5a84', legs: '#3a3a4a', boots: '#4a3424' }, dialogue: 'wren',
  },
  {
    id: 'juno', name: 'Juno', examine: 'A travelling pedlar, stranded with her cart. She is already sizing up your pack.', sprite: 'humanoid',
    look: { skin: SKIN.tan, hair: '#4a2e22', hairStyle: 'bun', eyes: '#4a3a22', shirt: '#7a5aa0', legs: '#5a4636', boots: '#4a3424' }, dialogue: 'juno', shop: 'juno',
  },
  {
    id: 'tamsin', name: 'Old Tamsin', examine: 'The ferrywoman. She has been rowing since before you were born.', sprite: 'humanoid',
    look: { skin: SKIN.tan, hair: '#e4e0d4', hairStyle: 'bun', eyes: '#5a3e28', shirt: '#9a4a3e', legs: '#4a3a30', boots: '#4a3424' }, dialogue: 'tamsin',
  },
  {
    id: 'fisher', name: 'Fisher Gale', examine: 'Smells strongly of the sea.', sprite: 'humanoid', wander: 2, dialogue: 'fisher',
    look: { skin: SKIN.deep, hair: '#c06a34', hairStyle: 'short', eyes: '#3a4a2a', shirt: '#d8a840', legs: '#3e4a62', boots: '#4a3424' },
    thieving: islanderPockets,
  },
  {
    id: 'villager', name: 'Islander', examine: 'One of the few people living on Saltmarrow.', sprite: 'humanoid', wander: 4, dialogue: 'villager',
    look: { skin: SKIN.fair, hair: '#9a4a2c', hairStyle: 'ponytail', eyes: '#4a3020', shirt: '#6a9a7a', legs: '#5a4a3e', boots: '#4a3424' },
    thieving: islanderPockets,
  },
  {
    id: 'villager2', name: 'Islander', examine: 'Mending nets, mostly.', sprite: 'humanoid', wander: 4, dialogue: 'villager',
    look: { skin: SKIN.tan, hair: '#3e3028', hairStyle: 'spiky', eyes: '#3a2a20', shirt: '#c8743e', legs: '#4a4a52', boots: '#4a3424', beard: true },
    thieving: islanderPockets,
  },
  // Saltmarrow's teachers
  {
    id: 'brann', name: 'Brann the Smith', examine: 'Arms like anchor chains and a laugh to match.', sprite: 'humanoid', wander: 1, dialogue: 'brann',
    look: { skin: SKIN.deep, hair: '#2a2420', hairStyle: 'none', eyes: '#3a2a1e', shirt: '#6a5446', legs: '#3a3430', boots: '#2e2420', beard: true },
  },
  {
    id: 'ash', name: 'Ash the Bowyer', examine: 'Quiet, keen-eyed, and always whittling something.', sprite: 'humanoid', wander: 2, dialogue: 'ash',
    look: { skin: SKIN.fair, hair: '#6a8a3a', hairStyle: 'short', eyes: '#3a5a2a', shirt: '#5a7a44', legs: '#6a5236', boots: '#4a3424' },
  },
  {
    id: 'maren', name: 'Sister Maren', examine: 'Keeper of the Lantern shrine. Her sleeves smell of sea-salt and candle smoke.', sprite: 'humanoid', wander: 1, dialogue: 'maren',
    look: { skin: SKIN.tan, hair: '#f0eadc', hairStyle: 'long', eyes: '#5a4aa0', shirt: '#e8dcb8', legs: '#c8b88a', boots: '#7a5a3a' },
  },
  {
    id: 'orla', name: 'Orla the Net-mender', examine: 'Her fingers never stop moving, even while she talks.', sprite: 'humanoid', wander: 1, dialogue: 'orla',
    look: { skin: SKIN.fair, hair: '#c8482c', hairStyle: 'bun', eyes: '#3a5a4a', shirt: '#4a7a8a', legs: '#5a4a3e', boots: '#4a3424' },
  },
  {
    id: 'pip', name: 'Pip the Banker', examine: 'Counts everything twice. Then once more, for luck.', sprite: 'humanoid', wander: 1, dialogue: 'pip',
    look: { skin: SKIN.tan, hair: '#4a3020', hairStyle: 'ponytail', eyes: '#3a2a1e', shirt: '#3a4a7a', legs: '#2e2e3e', boots: '#2e2420' },
  },
];

export const NPCS: Record<string, NpcDef> = Object.fromEntries(defs.map((d) => [d.id, d]));
