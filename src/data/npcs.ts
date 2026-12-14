import type { Bonuses } from '../game/combat';

/** Animal sprites drawn by render/sprites.ts. */
export type CreatureKind = 'rat' | 'chicken' | 'goat' | 'gull' | 'cow' | 'rat_king' | 'frog' | 'dummy';

/**
 * A boss's special attack (docs/08 system 6). Every special is telegraphed: the boss winds up for
 * `windup` ticks while the tiles it will hit are marked, then strikes them.
 */
export interface BossAttack {
  id: string;
  /** Said (overhead and in chat) as the wind-up starts. */
  line: string;
  windup: number;
  /**
   * Which tiles it hits: `area` is a square of radius `r` around where the player stood when the
   * wind-up began; `reach` is every tile next to the boss (diagonals too).
   */
  shape: 'area' | 'reach';
  r?: number;
  /** Damage as a share of the player's maximum HP, so Defence and better gear don't soften it. */
  share: number;
  /** Interruptible: any damaging hit during the wind-up cancels it and stuns the boss this many ticks. */
  interrupt?: number;
  /** Ticks after the strike before the next special. */
  cooldown: number;
}

/** A stage of a boss fight, entered when the boss's HP falls to `below` (a share of its max). */
export interface BossPhase {
  below: number;
  line?: string;
  /** Adds called in when the phase starts. They don't respawn. */
  summon?: { npc: string; count: number };
  /** The specials used in this phase, in turn. */
  attacks: string[];
}

export interface BossDef {
  /** Said when the fight starts and when the boss falls. */
  intro: string;
  defeat: string;
  attacks: BossAttack[];
  /** In order; the first has `below: 1`. */
  phases: BossPhase[];
}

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
  sprite: 'humanoid' | CreatureKind;
  look?: Look;
  wander?: number; // tiles from spawn
  /** Hops away from the player when they come within this many tiles (a frog that won't be caught). */
  flee?: number;
  dialogue?: string;
  /** Shop id from data/shops: gives the NPC a Trade option. */
  shop?: string;
  thieving?: { level: number; xp: number; loot: DropTable; stunTicks: number; damage: number };
  /** A boss: specials, phases and lines (game.ts `bossTick`). */
  boss?: BossDef;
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

/** Thieving 5: the first pockets on the mainland. */
const dockPockets = { level: 5, xp: 14, stunTicks: 5, damage: 2, loot: { main: [{ weight: 8, drop: { item: 'coins', min: 6, max: 18 } }, { weight: 2, drop: { item: 'fishing_bait', min: 3, max: 8 } }, { weight: 1, drop: { item: 'thread', min: 2, max: 5 } }] } };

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
  // ─── Gullwind Port ───
  {
    id: 'dock_rat', name: 'Dock rat', examine: 'Fat on fish heads and bold with it.', sprite: 'rat', wander: 4,
    combat: { level: 2, hp: 4, atk: 2, str: 2, def: 1, bonuses: { atk: 0, str: 0, def: 0 }, speed: 4, respawnTicks: 25,
      drops: { always: [{ item: 'bones' }], main: [{ weight: 5, drop: null }, { weight: 3, drop: { item: 'coins', min: 1, max: 6 } }, { weight: 2, drop: { item: 'rat_tail' } }, { weight: 1, drop: { item: 'raw_sardine' } }] } },
  },
  {
    id: 'gull', name: 'Seagull', examine: 'It is looking at your lunch.', sprite: 'gull', wander: 5,
    combat: { level: 3, hp: 5, atk: 3, str: 2, def: 2, bonuses: { atk: 2, str: 0, def: 0 }, speed: 4, respawnTicks: 25,
      drops: { always: [{ item: 'bones' }], main: [{ weight: 1, drop: { item: 'feather', min: 4, max: 12 } }, { weight: 1, drop: null }] } },
  },
  {
    id: 'nell', name: 'Harbourmaster Nell', examine: 'Ledger under one arm, spyglass under the other. Misses nothing.', sprite: 'humanoid', wander: 1, dialogue: 'nell',
    look: { skin: SKIN.deep, hair: '#2a2420', hairStyle: 'ponytail', eyes: '#3a2a1e', shirt: '#2e4a6a', legs: '#3a3a44', boots: '#2e2420' },
  },
  // ─── the River Road (S11a) ───
  {
    id: 'maud', name: 'Farmer Maud', examine: 'Runs Thistledown Farm with a sheepdog, a stick and no patience for nonsense.', sprite: 'humanoid', wander: 2, dialogue: 'maud', shop: 'thistledown',
    look: { skin: SKIN.fair, hair: '#a8a49a', hairStyle: 'bun', eyes: '#3a4a2a', shirt: '#8a6a3a', legs: '#4a5a3a', boots: '#3a2a1e' },
  },
  {
    id: 'brannick', name: 'Sailor Brannick', examine: 'Weathered, tattooed and halfway through a story.', sprite: 'humanoid', wander: 2, dialogue: 'brannick',
    look: { skin: SKIN.tan, hair: '#8a8a84', hairStyle: 'short', eyes: '#3a4a5a', shirt: '#e8e4d8', legs: '#2e3a5a', boots: '#3a2a1e', beard: true },
  },
  {
    id: 'tobiah', name: 'Tobiah', examine: 'A hedge wizard. His hat has more patches than hat.', sprite: 'humanoid', wander: 1, dialogue: 'tobiah', shop: 'glyphs',
    look: { skin: SKIN.fair, hair: '#c8c0b0', hairStyle: 'long', eyes: '#5a4aa0', shirt: '#5a4a8a', legs: '#3e3460', boots: '#3a2a1e', beard: true },
  },
  {
    id: 'marisol', name: 'Marisol', examine: 'The fishmonger. Can gut a herring faster than you can blink.', sprite: 'humanoid', wander: 1, dialogue: 'marisol', shop: 'marisol',
    look: { skin: SKIN.tan, hair: '#1e1a18', hairStyle: 'bun', eyes: '#3a2a1e', shirt: '#4a8a8a', legs: '#4a4a52', boots: '#2e2420' },
  },
  {
    id: 'dunn', name: 'Dunn', examine: 'Keeper of the Salt & Lantern. Hears everything, repeats most of it.', sprite: 'humanoid', wander: 1, dialogue: 'dunn', shop: 'tavern',
    look: { skin: SKIN.fair, hair: '#a84a2a', hairStyle: 'short', eyes: '#3a4a2a', shirt: '#8a6a4a', legs: '#4a3a30', boots: '#3a2a1e', beard: true },
  },
  {
    id: 'corra', name: 'Corra the Chandler', examine: 'Sells rope, thread and everything else a ship forgets.', sprite: 'humanoid', wander: 1, dialogue: 'corra', shop: 'chandler',
    look: { skin: SKIN.fair, hair: '#d8a848', hairStyle: 'ponytail', eyes: '#3a5a4a', shirt: '#8a4a5a', legs: '#5a4a3e', boots: '#4a3424' },
  },
  {
    id: 'dockhand', name: 'Dockhand', examine: 'Hauling crates, with heavy pockets.', sprite: 'humanoid', wander: 4, dialogue: 'dockhand',
    look: { skin: SKIN.deep, hair: '#2a2420', hairStyle: 'short', eyes: '#3a2a1e', shirt: '#a87a4a', legs: '#3e4a62', boots: '#3a2a1e' },
    thieving: dockPockets,
  },
  {
    id: 'dockhand2', name: 'Dockhand', examine: 'Coiling rope and whistling badly.', sprite: 'humanoid', wander: 4, dialogue: 'dockhand',
    look: { skin: SKIN.fair, hair: '#c8a060', hairStyle: 'spiky', eyes: '#3a4a5a', shirt: '#6a7a5a', legs: '#4a3e34', boots: '#3a2a1e' },
    thieving: dockPockets,
  },
  {
    id: 'poppy', name: 'Poppy', examine: 'A small girl with a bag of crusts and a great many gull friends.', sprite: 'humanoid', wander: 3, dialogue: 'poppy',
    look: { skin: SKIN.tan, hair: '#6a3a22', hairStyle: 'ponytail', eyes: '#3a2a1e', shirt: '#e8c84a', legs: '#6a8ab0', boots: '#8a5a3a' },
  },
  {
    id: 'gullwinder', name: 'Gullwinder', examine: 'A local, smelling faintly of tar and kippers.', sprite: 'humanoid', wander: 4, dialogue: 'gullwinder',
    look: { skin: SKIN.fair, hair: '#4a3a2a', hairStyle: 'long', eyes: '#3a4a2a', shirt: '#7a8aa8', legs: '#4a4a52', boots: '#3a2a1e' },
  },
  // ─── Brindlewick ───
  {
    id: 'cow', name: 'Cow', examine: 'Chewing thoughtfully. Mostly grass, occasionally you.', sprite: 'cow', wander: 4,
    combat: { level: 2, hp: 8, atk: 1, str: 2, def: 1, bonuses: { atk: -10, str: 0, def: 0 }, speed: 6, respawnTicks: 30,
      drops: { always: [{ item: 'bones' }, { item: 'cowhide' }, { item: 'raw_beef' }] } },
  },
  {
    id: 'farm_rat', name: 'Farm rat', examine: 'Fat on stolen grain.', sprite: 'rat', wander: 4,
    combat: { level: 2, hp: 4, atk: 2, str: 2, def: 1, bonuses: { atk: 0, str: 0, def: 0 }, speed: 4, respawnTicks: 25,
      drops: { always: [{ item: 'bones' }], main: [{ weight: 5, drop: null }, { weight: 3, drop: { item: 'coins', min: 1, max: 6 } }, { weight: 2, drop: { item: 'rat_tail' } }, { weight: 1, drop: { item: 'grain' } }] } },
  },
  // ─── the Brindlewick Sewers (Rats in the Cellar) ───
  {
    id: 'sewer_rat', name: 'Sewer rat', examine: 'Wet, bold and bigger than a cat.', sprite: 'rat', wander: 3,
    combat: { level: 6, hp: 7, atk: 5, str: 4, def: 3, bonuses: { atk: 0, str: 0, def: 0 }, speed: 4, aggressive: true, aggroRange: 3, respawnTicks: 30,
      drops: { always: [{ item: 'bones' }], main: [{ weight: 5, drop: null }, { weight: 4, drop: { item: 'coins', min: 2, max: 12 } }, { weight: 2, drop: { item: 'rat_tail' } }] } },
  },
  {
    id: 'grisk', name: 'Rat-King Grisk', examine: 'A rat the size of a pony, wearing a crown made from a drain cover.', sprite: 'rat_king', wander: 2,
    combat: { level: 18, hp: 50, atk: 12, str: 10, def: 8, bonuses: { atk: 10, str: 5, def: 5 }, speed: 4, aggressive: true, aggroRange: 5, respawnTicks: 100,
      drops: {
        always: [{ item: 'bones' }, { item: 'coins', min: 30, max: 80 }],
        main: [{ weight: 4, drop: { item: 'rat_tail', min: 2, max: 4 } }, { weight: 3, drop: { item: 'herring', min: 2, max: 3 } }, { weight: 2, drop: { item: 'iron_helm' } }, { weight: 1, drop: { item: 'iron_platelegs' } }],
        rare: [{ chance: 12, drop: { item: 'iron_sword' } }, { chance: 64, drop: { item: 'grisk_crown' } }],
      } },
    boss: {
      intro: 'Who dares the royal drain? Subjects, behold: lunch!',
      defeat: 'The crown... it was... a lovely crown...',
      attacks: [
        { id: 'slam', line: 'Grisk raises his tail high!', windup: 3, shape: 'area', r: 1, share: 0.3, cooldown: 7 },
        { id: 'gnash', line: 'Grisk rears up, gnashing his teeth!', windup: 3, shape: 'reach', share: 0.4, interrupt: 5, cooldown: 7 },
      ],
      phases: [
        { below: 1, attacks: ['slam', 'gnash'] },
        { below: 0.5, line: 'To me, my subjects! TO ME!', summon: { npc: 'sewer_rat', count: 2 }, attacks: ['gnash', 'slam', 'slam'] },
      ],
    },
  },
  {
    // A Hen's Tale: Farmer Odo's runaway hen, who insists she is a cursed baron. Not for eating.
    id: 'duchess', name: 'Duchess', examine: 'A white hen with an air of faded grandeur.', sprite: 'chicken', wander: 2, dialogue: 'duchess',
  },
  person('aldous', 'Brother Aldous', 'A Lantern Order brother, round-faced and kind, with ink on his fingers.', 'aldous',
    { skin: SKIN.fair, hair: '#8a7a6a', hairStyle: 'none', eyes: '#4a3a2a', shirt: '#e8dcb8', legs: '#c8b88a', boots: '#7a5a3a', beard: true }),
  person('bess', 'Miller Bess', 'Dusted head to toe in flour, and proud of it.', 'bess',
    { skin: SKIN.fair, hair: '#e8d8a0', hairStyle: 'bun', eyes: '#3a5a7a', shirt: '#e8e0d0', legs: '#8a7a5a', boots: '#5a4030' }),
  person('pell', 'Innkeeper Pell', 'Keeps the Gilded Goose warm, full and mostly quiet.', 'pell',
    { skin: SKIN.tan, hair: '#3a2a20', hairStyle: 'short', eyes: '#3a2a1e', shirt: '#a85a3a', legs: '#3a3430', boots: '#2e2420', beard: true }),
  person('odo', 'Farmer Odo', 'Mud on his boots and worry on his brow. Something about a hen.', 'odo',
    { skin: SKIN.tan, hair: '#a86a3a', hairStyle: 'spiky', eyes: '#3a4a2a', shirt: '#7a8a4a', legs: '#5a4a34', boots: '#4a3424' }, { wander: 3 }),
  person('hobb', 'Smith Hobb', 'Broad as a door and twice as solid.', 'hobb',
    { skin: SKIN.deep, hair: '#2a2420', hairStyle: 'short', eyes: '#3a2a1e', shirt: '#5a4a40', legs: '#3a3430', boots: '#2e2420', beard: true }, { shop: 'hobb' }),
  person('wynne', 'Herbalist Wynne', 'Smells of rosemary and something you can\'t name.', 'wynne',
    { skin: SKIN.fair, hair: '#5a7a3a', hairStyle: 'long', eyes: '#4a7a4a', shirt: '#6a8a5a', legs: '#5a4a3e', boots: '#4a3424' }),
  person('moss', 'Gravedigger Moss', 'Leans on his spade like it\'s an old friend. It probably is.', 'moss',
    { skin: SKIN.fair, hair: '#9a9a8a', hairStyle: 'short', eyes: '#3a3a3a', shirt: '#4a4a52', legs: '#3a3a3a', boots: '#2e2420', beard: true }),
  person('yara', 'Potter Yara', 'Clay to the elbows, humming.', 'yara',
    { skin: SKIN.deep, hair: '#1e1a18', hairStyle: 'ponytail', eyes: '#3a2a1e', shirt: '#c8743e', legs: '#5a4a3e', boots: '#4a3424' }),
  person('fen', 'Cartographer Fen', 'Squints at everything as if measuring it. Usually is.', 'fen',
    { skin: SKIN.tan, hair: '#6a4a2a', hairStyle: 'ponytail', eyes: '#3a5a4a', shirt: '#3a5a6a', legs: '#4a4a52', boots: '#3a2a1e' }),
  person('cord', 'Sergeant Cord', 'Brindlewick\'s militia, all of it that matters.', 'cord',
    { skin: SKIN.tan, hair: '#4a3020', hairStyle: 'short', eyes: '#3a2a1e', shirt: '#7a3a2e', legs: '#3a3a44', boots: '#2e2420' }),
  person('tilda', 'Tilda the Banker', 'Brindlewick\'s banker. Her ledger is neater than anyone\'s handwriting.', 'tilda',
    { skin: SKIN.fair, hair: '#c8a060', hairStyle: 'bun', eyes: '#3a4a5a', shirt: '#3a4a7a', legs: '#2e2e3e', boots: '#2e2420' }),
  person('gus', 'Gus', 'Runs the general store. Has one of everything, and opinions on all of it.', 'gus',
    { skin: SKIN.fair, hair: '#6a5a4a', hairStyle: 'none', eyes: '#3a3a2a', shirt: '#8a7a5a', legs: '#4a3e34', boots: '#3a2a1e', beard: true }, { shop: 'general' }),
  person('baker_keeper', 'Baker', 'Flour on the nose, a smile for everyone, and one eye on the buns.', 'stallkeeper',
    { skin: SKIN.tan, hair: '#4a2e22', hairStyle: 'bun', eyes: '#3a2a1e', shirt: '#f0e8d8', legs: '#7a6a5a', boots: '#4a3424' }, { shop: 'baker', wander: 0 }),
  person('silk_keeper', 'Silk merchant', 'Dressed in their own wares, head to toe.', 'stallkeeper',
    { skin: SKIN.fair, hair: '#2a2420', hairStyle: 'long', eyes: '#5a4aa0', shirt: '#a84a8a', legs: '#4a3a6a', boots: '#3a2a1e' }, { shop: 'silk', wander: 0 }),
  person('spice_keeper', 'Spice seller', 'Their sneezes are legendary.', 'stallkeeper',
    { skin: SKIN.deep, hair: '#1e1a18', hairStyle: 'short', eyes: '#3a2a1e', shirt: '#c8502e', legs: '#5a4030', boots: '#3a2a1e', beard: true }, { shop: 'spice', wander: 0 }),
  person('gems_keeper', 'Gem trader', 'Looks at your hands before your face.', 'stallkeeper',
    { skin: SKIN.fair, hair: '#d8d0c0', hairStyle: 'ponytail', eyes: '#3a5a7a', shirt: '#2e4a5a', legs: '#2e2e3e', boots: '#2e2420' }, { shop: 'gems', wander: 0 }),
  person('townsfolk', 'Villager', 'A Brindlewick local, out and about.', 'townsfolk',
    { skin: SKIN.fair, hair: '#9a4a2c', hairStyle: 'long', eyes: '#3a4a2a', shirt: '#6a8aa8', legs: '#5a4a3e', boots: '#4a3424' }, { wander: 5 }),
  person('townsfolk2', 'Villager', 'Carrying a basket of eggs very carefully.', 'townsfolk',
    { skin: SKIN.tan, hair: '#3e3028', hairStyle: 'spiky', eyes: '#3a2a20', shirt: '#a8a050', legs: '#4a4a52', boots: '#4a3424' }, { wander: 5 }),
  person('townsfolk3', 'Villager', 'Whistling a tune you almost know.', 'townsfolk',
    { skin: SKIN.deep, hair: '#2a2420', hairStyle: 'bun', eyes: '#3a2a1e', shirt: '#8a5a8a', legs: '#5a4a3e', boots: '#3a2a1e' }, { wander: 5 }),
  person('townsfolk4', 'Villager', 'Old, slow, and in no hurry at all.', 'townsfolk',
    { skin: SKIN.fair, hair: '#e0dcd0', hairStyle: 'short', eyes: '#3a4a5a', shirt: '#7a6a5a', legs: '#4a3e34', boots: '#3a2a1e', beard: true }, { wander: 3 }),
  person('gate_guard', 'Militia guard', 'Leaning on a spear, trying to look fierce.', 'gate_guard',
    { skin: SKIN.tan, hair: '#5a3a22', hairStyle: 'short', eyes: '#3a2a1e', shirt: '#7a3a2e', legs: '#3a3a44', boots: '#2e2420' }, { wander: 0 }),
  // ─── S10 town quests ───
  person('ness', 'Ness the Lamplighter', 'Lit every lamp on the coast road once. Now she keeps the dark lighthouse company.', 'ness',
    { skin: SKIN.fair, hair: '#e8e4dc', hairStyle: 'bun', eyes: '#3a4a5a', shirt: '#4a5a3a', legs: '#3a3a44', boots: '#3a2a1e' }, { wander: 0 }),
  person('kip', 'Kip', 'A young fisher, salt-crusted and very glad to be ashore.', 'kip',
    { skin: SKIN.tan, hair: '#c87a3a', hairStyle: 'spiky', eyes: '#3a4a2a', shirt: '#d8c060', legs: '#3e4a62', boots: '#3a2a1e' }),
  person('wil', 'Wil', "Tobiah's apprentice. Still checks his hands now and then, to make sure they're hands.", 'wil',
    { skin: SKIN.fair, hair: '#3a2a20', hairStyle: 'short', eyes: '#4a7a4a', shirt: '#6a5a9a', legs: '#3e3460', boots: '#3a2a1e' }),
  {
    // Spellbound: Wil, as a frog. Hops away from anyone who comes near.
    id: 'frog', name: 'Worried frog', examine: "A frog in a tiny scarf. It looks at you as if it knows you.", sprite: 'frog', wander: 4, flee: 3, dialogue: 'frog',
  },
  {
    id: 'tam', name: 'Tam', examine: 'A small, grubby child, humming off-key.', sprite: 'humanoid', wander: 2, dialogue: 'tam',
    look: { skin: SKIN.fair, hair: '#8a5a2e', hairStyle: 'spiky', eyes: '#3a4a2a', shirt: '#7a8a4a', legs: '#5a4a3e', boots: '#4a3424' },
    thieving: { level: 1, xp: 8, stunTicks: 4, damage: 1, loot: { main: [{ weight: 3, drop: { item: 'coins', min: 1, max: 4 } }, { weight: 1, drop: { item: 'redberries' } }] } },
  },
  person('mabb', 'Mabb', 'Sings while she sweeps. She sings in the chapel choir too, loudly.', 'mabb',
    { skin: SKIN.deep, hair: '#2a2420', hairStyle: 'bun', eyes: '#3a2a1e', shirt: '#c8a8d8', legs: '#5a4a5a', boots: '#3a2a1e' }, { wander: 2 }),
  person('jory', 'Jory', 'Gangly and very, very tall. Ducks under every doorway.', 'jory',
    { skin: SKIN.tan, hair: '#c8a060', hairStyle: 'long', eyes: '#3a4a5a', shirt: '#5a7a8a', legs: '#4a4a52', boots: '#3a2a1e' }, { wander: 2 }),
  {
    // Militia Drill: a straw dummy on a swinging rig.
    id: 'drill_rig', name: 'Straw Sergeant', examine: 'A straw dummy on a creaking wooden rig. It swings back.', sprite: 'dummy', dialogue: 'drill_rig',
  },
  person('rook', 'Rook', 'A woodcutter, sitting very still and holding his shin.', 'patient',
    { skin: SKIN.tan, hair: '#4a3020', hairStyle: 'short', eyes: '#3a2a1e', shirt: '#7a5a3a', legs: '#4a3e34', boots: '#3a2a1e', beard: true }, { wander: 0 }),
  person('hale', 'Hale', 'A woodcutter, pale as milk, clutching his arm.', 'patient',
    { skin: SKIN.fair, hair: '#a86a3a', hairStyle: 'spiky', eyes: '#3a4a2a', shirt: '#5a7a4a', legs: '#4a3e34', boots: '#3a2a1e' }, { wander: 0 }),
  person('bryn', 'Bryn', 'A woodcutter, flat on his back by the log, grey-lipped.', 'patient',
    { skin: SKIN.deep, hair: '#1e1a18', hairStyle: 'short', eyes: '#3a2a1e', shirt: '#8a4a3a', legs: '#4a3e34', boots: '#3a2a1e' }, { wander: 0 }),
  {
    // What Grisk Ate: a rat that ate a sliver of the strange glass, and grew bold on it.
    id: 'shard_rat', name: 'Glittering rat', examine: 'A farm rat with something glinting in its fur. It is far too bold.', sprite: 'rat', wander: 3,
    combat: { level: 12, hp: 18, atk: 9, str: 8, def: 6, bonuses: { atk: 4, str: 4, def: 4 }, speed: 4, aggressive: true, aggroRange: 4, respawnTicks: 999999,
      drops: { always: [{ item: 'bones' }] } },
  },
];

/** A talking townsperson (no combat). Wanders 1 tile unless told otherwise. */
function person(id: string, name: string, examine: string, dialogue: string, look: Look, opts: { shop?: string; wander?: number } = {}): NpcDef {
  return { id, name, examine, sprite: 'humanoid', look, dialogue, shop: opts.shop, wander: opts.wander ?? 1 };
}

export const NPCS: Record<string, NpcDef> = Object.fromEntries(defs.map((d) => [d.id, d]));
