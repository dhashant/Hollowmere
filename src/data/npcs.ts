import type { Affinity, Bonuses, DamageType, Element } from '../game/combat';
import { discoverLists } from './registry';

/** Animal sprites drawn by render/sprites.ts. */
export type CreatureKind = 'rat' | 'chicken' | 'goat' | 'gull' | 'cow' | 'rat_king' | 'warchief' | 'frog' | 'dummy' | 'dog' | 'cat' | 'cat_black' | 'horse' | 'horse_grey' | 'rock_beetle'
  // critters (docs/10 §4.1)
  | 'rabbit' | 'butterfly' | 'bee' | 'sheep' | 'pig' | 'deer' | 'squirrel' | 'robin' | 'pigeon' | 'duck' | 'duckling' | 'heron' | 'dragonfly'
  | 'crab' | 'oystercatcher' | 'seal' | 'forest_spider' | 'wolf' | 'thornling' | 'old_gnarl' | 'sapling' | 'treant';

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
  shape: 'area' | 'reach' | 'roots';
  r?: number;
  /** `roots`: how many tiles burst (always the one you stand on, the rest scattered round you within 3 tiles). */
  count?: number;
  /** Damage as a share of the player's maximum HP, so Defence and better gear don't soften it. */
  share: number;
  /** Interruptible: any damaging hit during the wind-up cancels it and stuns the boss this many ticks. */
  interrupt?: number;
  /** Ticks after the strike before the next special. */
  cooldown: number;
  /**
   * How it looks (docs/12 §1.3): the boss's pose while it winds up and as it strikes (poses its
   * sprite draws), and what the struck tiles show: `quake` (a shock ring, dust, cracks and a
   * shaking screen) or `chomp` (snapping jaws).
   */
  anim: { windup: string; strike: string; impact: 'quake' | 'chomp' | 'roots' };
}

/** A stage of a boss fight, entered when the boss's HP falls to `below` (a share of its max). */
export interface BossPhase {
  below: number;
  line?: string;
  /** Adds called in when the phase starts. They don't respawn. */
  summon?: { npc: string; count: number; from?: 'edge' };
  // 'edge': the adds arrive at the room's far side (ranged adds that shoot across it), not beside the boss.
  /** The specials used in this phase, in turn. */
  attacks: string[];
}

export type BossType = 'damage' | 'technical' | 'gear' | 'skill' | 'endurance';
export interface BossSetup {
  levels: Partial<Record<'attack' | 'strength' | 'defence' | 'vitality' | 'ranged' | 'magic' | 'devotion', number>>;
  /** Total healing from the food carried (not the healing per portion). */
  foodHeals: number;
}

/** How the Compendium sorts a boss: a mini boss, a main (story) boss, a dungeon boss or a raid boss. */
export type BossKind = 'mini' | 'main' | 'dungeon' | 'raid';

export interface BossDef {
  kind: BossKind;
  /** Said when the fight starts and when the boss falls. */
  intro: string;
  defeat: string;
  type: BossType;
  secondaryType?: BossType;
  /** Lowest setup the fight simulator has checked at a 95% skilled-bot win rate. */
  setup?: BossSetup;
  attacks: BossAttack[];
  /** In order; the first has `below: 1`. */
  phases: BossPhase[];
  /** The boss heals while adds of this kind live: `heal` HP per living add every `every` ticks (Old Gnarl and his saplings). */
  regrow?: { npc: string; heal: number; every: number; line: string };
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
  /** Clothes over the shirt, so a smith looks like a smith (S11 polish). */
  outfit?: Outfit;
}

export type HatStyle = 'cap' | 'wide' | 'hood' | 'scarf' | 'baker' | 'skullcap' | 'pointed';
/** Workwear and robes drawn over a townsperson's shirt, on the map and in portraits. */
export interface Outfit {
  /** An apron over the front (smiths, bakers, potters, innkeepers). */
  apron?: string;
  /** The shirt runs down to the ankles (priests, wizards, the well-off). */
  robe?: boolean;
  /** A waistcoat or jerkin, open over the shirt. */
  vest?: string;
  /** Two bands from the shoulders down the front (the Lantern Order's stole). */
  stole?: string;
  belt?: string;
  /** A collar or neckerchief. */
  collar?: string;
  hat?: { style: HatStyle; color: string; band?: string };
}

export interface NpcDef {
  id: string;
  name: string;
  /** Where the Compendium files a creature: an area id from a region manifest (`RegionManifest.areas`). Required for combat NPCs. */
  region?: string;
  /** Its kind in the Bestiary (bird, vermin, beast, goblinkin, crawler, plant, outlaw...). Required for combat NPCs. */
  family?: string;
  examine: string;
  /** 'humanoid' uses `look`; otherwise a creature sprite key (rat, chicken). */
  sprite: 'humanoid' | CreatureKind;
  look?: Look;
  wander?: number; // tiles from spawn
  /** Which way the NPC faces when standing still (worshippers face the altar). */
  face?: 'up' | 'down' | 'left' | 'right';
  /** Hops away from the player when they come within this many tiles (a frog that won't be caught). */
  flee?: number;
  dialogue?: string;
  /** Short lines said now and then in a bubble when the player is near (docs/10 §4.3; set in `CHATTER`). */
  chatter?: string[];
  /** Shop id from data/shops: gives the NPC a Trade option. */
  shop?: string;
  thieving?: { level: number; xp: number; loot: DropTable; stunTicks: number; damage: number };
  /** A boss: specials, phases and lines (game.ts `bossTick`). */
  boss?: BossDef;
  /** The Shard this boss gives (data/shards.ts): its Path decides the variant of the bow and set it drops. */
  shard?: number;
  /** Hits from a Shard bow that heal their wielder land on creatures with this set (the Hollow's trees). */
  shardTouched?: boolean;
  combat?: {
    level: number;
    hp: number;
    atk: number; str: number; def: number;
    bonuses: Bonuses;
    speed: number; // ticks between attacks
    /** The type of hit it deals (default blunt). Its armour per type goes in `bonuses.defT`. */
    type?: DamageType;
    /** Hits of this type or element meet its lowest defence (docs/03 §1.2, docs/04). */
    weakness?: Affinity;
    /** Hits of this type or element do half damage. */
    resist?: Affinity;
    /** A clue to the weakness, said after the examine line. */
    hint?: string;
    /** How this creature attacks. Defaults to melee. */
    mode?: 'melee' | 'ranged' | 'magic';
    /** Maximum tiles away for ranged and magic attacks. */
    range?: number;
    /** Maximum damage before weakness or resistance, for magic attacks. */
    maxHit?: number;
    /** Element carried by a magic attack. */
    element?: Element;
    /** A tinderbox sets it alight and it dies at once (saplings). */
    flammable?: boolean;
    aggressive?: boolean;
    aggroRange?: number;
    /** A creature that has you in its sights gives up once you are further than this many tiles away (default 8; 12 for bosses). */
    chaseRange?: number;
    respawnTicks: number;
    drops: DropTable;
  };
}

const SKIN = { fair: '#f8d8bc', rose: '#f4c8ae', olive: '#d6a678', tan: '#e2b48c', brown: '#8e5c3c', deep: '#a8764e', goblin: '#8aae5a' };

const islanderPockets = { level: 1, xp: 8, stunTicks: 5, damage: 1, loot: { main: [{ weight: 8, drop: { item: 'coins', min: 3, max: 9 } }, { weight: 1, drop: { item: 'redberries' } }] } };

/** Thieving 5: the first pockets on the mainland. */
const dockPockets = { level: 5, xp: 14, stunTicks: 5, damage: 2, loot: { main: [{ weight: 8, drop: { item: 'coins', min: 6, max: 18 } }, { weight: 2, drop: { item: 'fishing_bait', min: 3, max: 8 } }, { weight: 1, drop: { item: 'thread', min: 2, max: 5 } }] } };

const defs: NpcDef[] = [
  {
    id: 'kobold', region: 'copperhill', family: 'goblinkin', name: 'Kobold miner', examine: 'A small, sharp-eyed miner in a battered leather cap.', sprite: 'humanoid', wander: 3,
    look: { skin: '#9e9272', hair: '#51473b', hairStyle: 'short', eyes: '#3a3026', shirt: '#746c50', legs: '#4e493c', boots: '#3a3026', monster: true },
    combat: { level: 11, hp: 15, atk: 9, str: 8, def: 8, bonuses: { atk: 3, str: 3, def: 4 }, speed: 4, type: 'point', weakness: 'point',
      hint: 'A point can slip through the gaps in the miner’s patchwork armour.', respawnTicks: 45,
      drops: { always: [{ item: 'bones' }], main: [{ weight: 3, drop: { item: 'iron_ore' } }, { weight: 2, drop: { item: 'copper_ore' } }, { weight: 2, drop: null }], rare: [{ chance: 32, drop: { item: 'iron_pickaxe' } }] } },
  },
  {
    id: 'rock_beetle', region: 'copperhill', family: 'crawler', name: 'Rock beetle', examine: 'Its pebbled shell blends into the quarry floor.', sprite: 'rock_beetle', wander: 3,
    combat: { level: 15, hp: 20, atk: 10, str: 10, def: 14, bonuses: { atk: 3, str: 4, def: 8, defT: { point: 6, edge: 8 } }, speed: 5, type: 'blunt',
      weakness: 'blunt', hint: 'Its shell turns blades and points. A heavy knock might crack it.', respawnTicks: 55,
      drops: { main: [{ weight: 3, drop: { item: 'coal' } }, { weight: 2, drop: { item: 'iron_ore' } }, { weight: 2, drop: null }] } },
  },
  {
    id: 'road_bandit', region: 'copperhill', family: 'outlaw', name: 'Road bandit', examine: 'A road robber watching for travellers.', sprite: 'humanoid', wander: 3,
    look: { skin: SKIN.tan, hair: '#4a3024', hairStyle: 'short', eyes: '#3a3026', shirt: '#77543e', legs: '#4a3e34', boots: '#3a2a1e' },
    combat: { level: 18, hp: 23, atk: 14, str: 12, def: 10, bonuses: { atk: 5, str: 5, def: 4 }, speed: 4, type: 'edge',
      hint: 'Worn leather leaves no obvious weak spot.', aggressive: true, aggroRange: 3, respawnTicks: 60,
      drops: { always: [{ item: 'bones' }], main: [{ weight: 4, drop: { item: 'coins', min: 12, max: 45 } }, { weight: 2, drop: null }], rare: [{ chance: 40, drop: { item: 'steel_dagger' } }] } },
  },
  person('granna', 'Granna Tump', 'A Burrowen seam-reader, with ash-grey hair and a worn miner’s coat.', 'granna',
    { skin: '#c4b8aa', hair: '#4e4a46', hairStyle: 'bun', eyes: '#3a3026', shirt: '#6a6250', legs: '#4a463c', boots: '#3a3026' }, { wander: 0 }),
  person('duggan', 'Foreman Duggan', 'A foreman of the Delving Company, with a ledger under one arm and chalk on his sleeves.', 'duggan',
    { skin: SKIN.tan, hair: '#5a4a3a', hairStyle: 'short', eyes: '#3a3026', shirt: '#4a5a6a', legs: '#3e3a34', boots: '#2e2420', beard: true }, { wander: 0 }),
  person('nikk', 'Nikk', 'A scrawny goblin in a stolen militia tabard, ears notched, keeping well back from the cave mouth.', 'nikk',
    { skin: SKIN.goblin, hair: '#2a2018', hairStyle: 'none', eyes: '#d8b030', shirt: '#7a3a3a', legs: '#4a4a30', boots: '#3a2a1a', outfit: { belt: '#2a1e16' } }, { shop: 'warren_trade', wander: 0 }),
  person('snik', 'Snik', 'A kobold envoy in a patched coat, wearing a tiny brass badge that says NEGOTIATOR.', 'snik',
    { skin: '#9e9272', hair: '#51473b', hairStyle: 'short', eyes: '#3a3026', shirt: '#7a5a44', legs: '#4e493c', boots: '#3a3026' }, { shop: 'kobold_trade', wander: 1 }),
  person('deryn', 'Deryn', 'A merchant who buys ore and bars.', 'deryn',
    { skin: SKIN.rose, hair: '#6a4630', hairStyle: 'short', eyes: '#4a3a2a', shirt: '#7a7050', legs: '#4a463c', boots: '#3a3026' }, { shop: 'copperhill_ore', wander: 0 }),
  person('stablemaster_copperhill', 'Stablemaster Brynna', 'Keeps the Copperhill post-horses.', 'stablemaster_copperhill',
    { skin: SKIN.olive, hair: '#4a3424', hairStyle: 'ponytail', eyes: '#3a4a2a', shirt: '#7a6040', legs: '#4a3e34', boots: '#3a2a1e' }, { wander: 0 }),
  person('copperhill_miner', 'Copperhill miner', 'A miner with a leather apron and dusty boots.', 'copperhill_miner',
    { skin: SKIN.brown, hair: '#3a3026', hairStyle: 'short', eyes: '#3a3026', shirt: '#7a6a50', legs: '#4a463c', boots: '#3a3026' }, { wander: 1 }),
  {
    id: 'chicken', region: 'saltmarrow', family: 'bird', name: 'Chicken', examine: 'Yep, definitely a chicken.', sprite: 'chicken', wander: 3,
    combat: { level: 1, hp: 3, atk: 1, str: 1, def: 1, bonuses: { atk: -40, str: -40, def: -40 }, speed: 5, type: 'point', weakness: 'edge', hint: 'All fluff. A blade goes through feathers easily.', chaseRange: 4, respawnTicks: 25,
      drops: { always: [{ item: 'bones' }, { item: 'raw_chicken' }], main: [{ weight: 1, drop: { item: 'feather', min: 3, max: 10 } }, { weight: 1, drop: null }] } },
  },
  {
    id: 'giant_rat', region: 'saltmarrow', family: 'vermin', name: 'Giant rat', examine: 'Overgrown and overconfident.', sprite: 'rat', wander: 4,
    combat: { level: 3, hp: 5, atk: 2, str: 3, def: 2, bonuses: { atk: 0, str: 0, def: 0 }, speed: 4, type: 'point', hint: 'Soft all over: any weapon will do.', chaseRange: 6, respawnTicks: 30,
      drops: { always: [{ item: 'bones' }], main: [{ weight: 6, drop: null }, { weight: 3, drop: { item: 'coins', min: 1, max: 8 } }, { weight: 1, drop: { item: 'rat_tail' } }] } },
  },
  {
    id: 'goat', region: 'saltmarrow', family: 'beast', name: 'Cliff goat', examine: 'Stubborn, sure-footed, and wearing a perfectly good hide.', sprite: 'goat', wander: 3,
    combat: { level: 2, hp: 5, atk: 1, str: 2, def: 1, bonuses: { atk: 0, str: 0, def: 0, defT: { edge: 3 } }, speed: 5, type: 'blunt', weakness: 'point', hint: 'Thick, matted hair turns an edge, but a point finds the gaps.', respawnTicks: 25,
      drops: { always: [{ item: 'bones' }, { item: 'goat_hide' }] } },
  },
  {
    id: 'goblin_archer', region: 'mossgrove', family: 'goblinkin', name: 'Goblin archer', examine: 'A wiry goblin with a short horn bow and a quiver of ragged arrows.', sprite: 'humanoid', wander: 2,
    look: { skin: SKIN.goblin, hair: '#3a2a20', hairStyle: 'none', eyes: '#d84a2a', shirt: '#5a6a3a', legs: '#4a4a30', boots: '#3a2a1a', monster: true, outfit: { hat: { style: 'hood', color: '#4a5a30' }, belt: '#3a2a1a' } },
    combat: { level: 10, hp: 12, atk: 6, str: 6, def: 4, bonuses: { atk: 2, str: 2, def: 2, rng: 6, rngStr: 4, defT: { point: 3, edge: 2, ranged: 6 } }, speed: 5, type: 'ranged', mode: 'ranged', range: 6, weakness: 'blunt', hint: 'Thin and hunched, and slow to bring a blade round. Get close and hit hard.', chaseRange: 14, aggressive: true, aggroRange: 6, respawnTicks: 50,
      drops: { always: [{ item: 'bones' }], main: [{ weight: 6, drop: { item: 'iron_arrow', min: 3, max: 9 } }, { weight: 5, drop: { item: 'coins', min: 6, max: 30 } }, { weight: 2, drop: { item: 'bronze_arrow', min: 5, max: 12 } }, { weight: 4, drop: null }] } },
  },
  {
    id: 'goblin_brute', region: 'mossgrove', family: 'goblinkin', name: 'Goblin brute', examine: 'A broad goblin in a hide jerkin studded with bone. One of Skarg’s war-band.', sprite: 'humanoid', wander: 2,
    look: { skin: '#7a9a4a', hair: '#2a2018', hairStyle: 'none', eyes: '#e8402a', shirt: '#6a4a30', legs: '#4a3826', boots: '#2e2218', monster: true, outfit: { vest: '#8a7a5a', belt: '#2a1e16' } },
    combat: { level: 16, hp: 28, atk: 12, str: 13, def: 9, bonuses: { atk: 5, str: 7, def: 6, defT: { point: 6, edge: 8, ranged: 3 } }, speed: 5, type: 'blunt', weakness: 'point', hint: 'Bone plates over the ribs, but the straps leave gaps. A point finds them.', chaseRange: 14, aggressive: true, aggroRange: 4, respawnTicks: 70,
      drops: { always: [{ item: 'bones' }], main: [{ weight: 6, drop: { item: 'coins', min: 20, max: 60 } }, { weight: 3, drop: { item: 'iron_flail' } }, { weight: 2, drop: { item: 'iron_helm' } }, { weight: 3, drop: null }],
      rare: [{ chance: 30, drop: { item: 'warbone_helm' } }, { chance: 40, drop: { item: 'warbone_platelegs' } }, { chance: 60, drop: { item: 'warbone_platebody' } }] } },
  },
  {
    id: 'skarg', region: 'mossgrove', family: 'goblinkin', name: 'Skarg the Warchief', examine: 'A hulking goblin in a wolf-pelt cloak, wearing a helm of bone horns and carrying a cleaver the length of a man.', sprite: 'warchief', wander: 1,
    combat: { level: 32, hp: 140, atk: 24, str: 24, def: 16, bonuses: { atk: 14, str: 14, def: 10, defT: { point: 2, edge: 8, ranged: 4 } }, speed: 5, type: 'edge', weakness: 'point', hint: 'The bone studs on his jerkin leave gaps at the ribs. A point finds them. And watch his arms: the wide swing can be knocked off.', chaseRange: 14, aggressive: true, aggroRange: 5, respawnTicks: 200,
      drops: {
        always: [{ item: 'bones' }, { item: 'coins', min: 150, max: 400 }],
        main: [{ weight: 4, drop: { item: 'steel_helm' } }, { weight: 3, drop: { item: 'steel_platelegs' } }, { weight: 2, drop: { item: 'steel_platebody' } }, { weight: 3, drop: { item: 'warbone_helm' } }, { weight: 2, drop: { item: 'warbone_platelegs' } }, { weight: 1, drop: { item: 'warbone_platebody' } }, { weight: 3, drop: { item: 'steel_arrow', min: 10, max: 25 } }],
        rare: [{ chance: 32, drop: { item: 'skarg_cleaver' } }],
      } },
    boss: {
      kind: 'dungeon',
      type: 'damage',
      secondaryType: 'endurance',
      setup: { levels: { attack: 20, strength: 20, defence: 20, vitality: 22 }, foodHeals: 154 },
      intro: 'WHO WALKS IN MY WARREN? Bring me their bones!',
      defeat: 'The war-band... scatter... Skarg falls...',
      attacks: [
        { id: 'slam', line: 'Skarg heaves his cleaver overhead!', windup: 3, shape: 'area', r: 1, share: 0.28, cooldown: 7, anim: { windup: 'raise', strike: 'slam', impact: 'quake' } },
        { id: 'cleave', line: 'Skarg draws the cleaver back for a wide swing!', windup: 3, shape: 'reach', share: 0.35, interrupt: 5, cooldown: 8, anim: { windup: 'wind', strike: 'sweep', impact: 'quake' } },
        { id: 'frenzy', line: 'Skarg roars and hacks wildly!', windup: 2, shape: 'area', r: 1, share: 0.18, cooldown: 4, anim: { windup: 'raise', strike: 'slam', impact: 'quake' } },
      ],
      phases: [
        { below: 1, attacks: ['slam', 'cleave'] },
        { below: 0.5, line: 'WAR-BAND! TO ME!', summon: { npc: 'goblin_archer', count: 2, from: 'edge' }, attacks: ['cleave', 'slam', 'slam'] },
        { below: 0.25, line: 'You will not take my Warren!', attacks: ['frenzy', 'cleave', 'frenzy'] },
      ],
    },
  },
  {
    id: 'goblin_shaman', region: 'mossgrove', family: 'goblinkin', name: 'Goblin shaman', examine: 'A goblin hung with feathers and finger-bones, muttering to a skull on a stick.', sprite: 'humanoid', wander: 1,
    look: { skin: '#9aae6a', hair: '#5a4a3a', hairStyle: 'spiky', eyes: '#f0d840', shirt: '#6a3a6a', legs: '#4a3a4a', boots: '#2e2218', monster: true, outfit: { robe: true, hat: { style: 'pointed', color: '#5a2e5a' }, belt: '#c8a040' } },
    combat: { level: 22, hp: 34, atk: 14, str: 15, def: 8, bonuses: { atk: 6, str: 8, def: 5, defT: { point: 3, edge: 3, ranged: 2 } }, speed: 5, type: 'blunt', weakness: 'ranged', hint: 'Flimsy under the feathers and slow to turn. Hit it from range before it gets going.', chaseRange: 14, aggressive: true, aggroRange: 4, respawnTicks: 90,
      drops: { always: [{ item: 'bones' }], main: [{ weight: 6, drop: { item: 'coins', min: 30, max: 90 } }, { weight: 3, drop: { item: 'steel_arrow', min: 3, max: 8 } }, { weight: 3, drop: null }] } },
  },
  {
    id: 'goblin', region: 'mossgrove', family: 'goblinkin', name: 'Goblin', examine: 'An ugly green creature.', sprite: 'humanoid', wander: 4,
    look: { skin: SKIN.goblin, hair: '#3a2a20', hairStyle: 'none', eyes: '#d84a2a', shirt: '#7a5a38', legs: '#5a4630', boots: '#3a2a1a', monster: true },
    combat: { level: 5, hp: 7, atk: 4, str: 5, def: 3, bonuses: { atk: 2, str: 2, def: 2, defT: { point: 8, edge: 6, ranged: 2 } }, speed: 4, type: 'edge', weakness: 'blunt', hint: 'A dented pot for a helmet, over a thick skull. Something heavy would ring both.', chaseRange: 14, aggressive: true, aggroRange: 3, respawnTicks: 40,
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
    id: 'forest_spider', region: 'mossgrove', family: 'crawler', name: 'Forest spider', examine: 'A dark, armoured spider with a silvery spinneret.', sprite: 'forest_spider', wander: 3,
    combat: { level: 8, hp: 11, atk: 7, str: 6, def: 6, bonuses: { atk: 2, str: 2, def: 3, defT: { blunt: 6, point: 2 } }, speed: 4, type: 'point', weakness: 'edge', resist: 'blunt', hint: 'Its shell turns a heavy blow, but a blade can cut its joints.', respawnTicks: 45,
      drops: { main: [{ weight: 4, drop: { item: 'spider_silk' } }, { weight: 1, drop: null }] } },
  },
  {
    id: 'wolf', region: 'mossgrove', family: 'beast', name: 'Wolf', examine: 'A lean grey wolf, watching for movement.', sprite: 'wolf', wander: 4,
    combat: { level: 12, hp: 16, atk: 10, str: 9, def: 8, bonuses: { atk: 3, str: 3, def: 3 }, speed: 4, type: 'point', hint: 'Quick teeth, but no armour.', aggressive: true, aggroRange: 3, chaseRange: 12, respawnTicks: 55,
      drops: { always: [{ item: 'bones' }] } },
  },
  {
    id: 'alpha_wolf', region: 'mossgrove', family: 'beast', name: 'Alpha wolf', examine: 'A large wolf standing its ground near the lodge.', sprite: 'wolf', wander: 0,
    combat: { level: 20, hp: 28, atk: 14, str: 12, def: 10, bonuses: { atk: 4, str: 4, def: 4 }, speed: 4, type: 'point',
      hint: 'Quick teeth, but no armour. Keep your distance.', respawnTicks: 60, drops: { always: [{ item: 'bones' }] } },
  },
  {
    id: 'thornling', region: 'mossgrove', family: 'plant', name: 'Thornling', examine: 'A bramble tangle walking on two roots.', sprite: 'thornling', wander: 3,
    combat: { level: 14, hp: 19, atk: 11, str: 10, def: 10, bonuses: { atk: 4, str: 4, def: 5 }, speed: 5, type: 'point', weakness: 'ember', hint: 'Dry thorns catch readily in a flame.', respawnTicks: 60,
      drops: { main: [{ weight: 3, drop: { item: 'logs' } }, { weight: 1, drop: { item: 'marrowleaf' } }, { weight: 2, drop: null }] } },
  },
  {
    id: 'camp_sawyer', name: 'Merrit', examine: 'The camp sawyer, dusted with pale wood shavings.', sprite: 'humanoid',
    look: { skin: SKIN.rose, hair: '#6a4028', hairStyle: 'bun', eyes: '#3a4a32', shirt: '#6a8050', legs: '#5a4636', boots: '#3a2a1a', outfit: { apron: '#a88a64' } },
    dialogue: 'camp_sawyer', shop: 'camp_axes',
  },
  {
    id: 'thessaly', name: 'Thessaly', examine: 'A woodland healer with leaves caught in her hair.', sprite: 'humanoid',
    look: { skin: SKIN.olive, hair: '#4a5a32', hairStyle: 'long', eyes: '#5a6a42', shirt: '#71805a', legs: '#66543c', boots: '#493b29' },
    dialogue: 'thessaly',
  },
  {
    id: 'ranger_ilsa', name: 'Ranger Ilsa', examine: 'A watchful ranger in a weathered green coat.', sprite: 'humanoid',
    look: { skin: SKIN.tan, hair: '#3a2a20', hairStyle: 'ponytail', eyes: '#5a6a42', shirt: '#526a42', legs: '#4a4634', boots: '#3a2a1a' }, dialogue: 'ranger_ilsa', shop: 'ranger',
  },
  {
    id: 'ranger_apprentice', name: 'Ranger apprentice', examine: 'Ilsa’s apprentice, studying the woodland path.', sprite: 'humanoid',
    look: { skin: SKIN.fair, hair: '#6a4028', hairStyle: 'short', eyes: '#4a3a22', shirt: '#6a8050', legs: '#5a4636', boots: '#3a2a1a' }, dialogue: 'ranger_apprentice',
  },
  {
    id: 'camp_cook', name: 'Camp cook', examine: 'A cook keeping the woodcutters fed.', sprite: 'humanoid',
    look: { skin: SKIN.fair, hair: '#8a6040', hairStyle: 'short', eyes: '#4a3a22', shirt: '#a86a48', legs: '#5a4636', boots: '#3a2a1a', outfit: { apron: '#d8c8a8' } }, dialogue: 'camp_cook',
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
    id: 'dock_rat', region: 'brindlewick', family: 'vermin', name: 'Dock rat', examine: 'Fat on fish heads and bold with it.', sprite: 'rat', wander: 4,
    combat: { level: 2, hp: 4, atk: 2, str: 2, def: 1, bonuses: { atk: 0, str: 0, def: 0 }, speed: 4, type: 'point', hint: 'Soft all over: any weapon will do.', respawnTicks: 25,
      drops: { always: [{ item: 'bones' }], main: [{ weight: 5, drop: null }, { weight: 3, drop: { item: 'coins', min: 1, max: 6 } }, { weight: 2, drop: { item: 'rat_tail' } }, { weight: 1, drop: { item: 'raw_sardine' } }] } },
  },
  {
    id: 'gull', region: 'brindlewick', family: 'bird', name: 'Seagull', examine: 'It is looking at your lunch.', sprite: 'gull', wander: 5,
    combat: { level: 3, hp: 5, atk: 3, str: 2, def: 2, bonuses: { atk: 0, str: 0, def: 0, rng: 2, rngStr: 1 }, speed: 4, type: 'ranged', mode: 'ranged', range: 4, weakness: 'ranged', hint: 'Hard to catch, but easy to hit from a distance.', respawnTicks: 25,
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
    id: 'cow', region: 'brindlewick', family: 'beast', name: 'Cow', examine: 'Chewing thoughtfully. Mostly grass, occasionally you.', sprite: 'cow', wander: 4,
    combat: { level: 2, hp: 8, atk: 1, str: 2, def: 1, bonuses: { atk: -10, str: 0, def: 0, defT: { edge: 3 } }, speed: 6, type: 'blunt', weakness: 'point', hint: 'A tough hide over a lot of cow. A point goes in where an edge slides off.', respawnTicks: 30,
      drops: { always: [{ item: 'bones' }, { item: 'cowhide' }, { item: 'raw_beef' }] } },
  },
  {
    id: 'farm_rat', region: 'brindlewick', family: 'vermin', name: 'Farm rat', examine: 'Fat on stolen grain.', sprite: 'rat', wander: 4,
    combat: { level: 2, hp: 4, atk: 2, str: 2, def: 1, bonuses: { atk: 0, str: 0, def: 0 }, speed: 4, type: 'point', hint: 'Soft all over: any weapon will do.', respawnTicks: 25,
      drops: { always: [{ item: 'bones' }], main: [{ weight: 5, drop: null }, { weight: 3, drop: { item: 'coins', min: 1, max: 6 } }, { weight: 2, drop: { item: 'rat_tail' } }, { weight: 1, drop: { item: 'grain' } }] } },
  },
  // ─── the Brindlewick Sewers (Rats in the Cellar) ───
  {
    id: 'sewer_rat', region: 'brindlewick', family: 'vermin', name: 'Sewer rat', examine: 'Wet, bold and bigger than a cat.', sprite: 'rat', wander: 3,
    combat: { level: 6, hp: 7, atk: 5, str: 4, def: 3, bonuses: { atk: 0, str: 0, def: 0 }, speed: 4, type: 'point', hint: 'Soft all over: any weapon will do.', aggressive: true, aggroRange: 3, respawnTicks: 30,
      drops: { always: [{ item: 'bones' }], main: [{ weight: 5, drop: null }, { weight: 4, drop: { item: 'coins', min: 2, max: 12 } }, { weight: 2, drop: { item: 'rat_tail' } }] } },
  },
  {
    id: 'grisk', region: 'brindlewick', family: 'vermin', name: 'Rat-King Grisk', examine: 'A rat the size of a pony, wearing a crown made from a drain cover.', sprite: 'rat_king', wander: 2,
    combat: { level: 18, hp: 50, atk: 12, str: 10, def: 8, bonuses: { atk: 10, str: 5, def: 5 }, speed: 4, type: 'point', weakness: 'blunt', hint: 'His crown is a bent drain cover over a hard old skull. A good knock would ring both.', aggressive: true, aggroRange: 5, respawnTicks: 100,
      drops: {
        always: [{ item: 'bones' }, { item: 'coins', min: 30, max: 80 }],
        main: [{ weight: 4, drop: { item: 'rat_tail', min: 2, max: 4 } }, { weight: 3, drop: { item: 'herring', min: 2, max: 3 } }, { weight: 2, drop: { item: 'iron_helm' } }, { weight: 1, drop: { item: 'iron_platelegs' } }],
        rare: [{ chance: 12, drop: { item: 'iron_sword' } }, { chance: 40, drop: { item: 'grisk_fork' } }, { chance: 64, drop: { item: 'grisk_crown' } }],
      } },
    boss: {
      kind: 'dungeon',
      type: 'damage',
      secondaryType: 'technical',
      setup: { levels: { attack: 12, strength: 12, defence: 12, vitality: 15 }, foodHeals: 50 },
      intro: 'Who dares the royal drain? Subjects, behold: lunch!',
      defeat: 'The crown... it was... a lovely crown...',
      attacks: [
        { id: 'slam', line: 'Grisk raises his tail high!', windup: 3, shape: 'area', r: 1, share: 0.3, cooldown: 7, anim: { windup: 'raise', strike: 'slam', impact: 'quake' } },
        { id: 'gnash', line: 'Grisk rears up, gnashing his teeth!', windup: 3, shape: 'reach', share: 0.4, interrupt: 5, cooldown: 7, anim: { windup: 'rear', strike: 'bite', impact: 'chomp' } },
      ],
      phases: [
        { below: 1, attacks: ['slam', 'gnash'] },
        { below: 0.5, line: 'To me, my subjects! TO ME!', summon: { npc: 'sewer_rat', count: 2 }, attacks: ['gnash', 'slam', 'slam'] },
      ],
    },
  },
  // ─── Town animals (S11 polish): pets and working beasts, to talk to, never to fight ───
  { id: 'dog', name: 'Dog', examine: 'A scruffy mongrel who belongs to the whole street.', sprite: 'dog', wander: 5, dialogue: 'dog' },
  { id: 'sheepdog', name: 'Fly', examine: "Maud's sheepdog. Watching the field, and you.", sprite: 'dog', wander: 2, dialogue: 'dog' },
  { id: 'cat', name: 'Cat', examine: 'A ginger tom with a torn ear and a full belly.', sprite: 'cat', wander: 2, dialogue: 'cat' },
  { id: 'cat_black', name: 'Cat', examine: 'A black cat, considering you from a safe distance.', sprite: 'cat_black', wander: 2, dialogue: 'cat' },
  { id: 'horse', name: 'Horse', examine: 'A bay mare, tethered and dozing on three legs.', sprite: 'horse', wander: 0, dialogue: 'horse' },
  { id: 'horse_grey', name: 'Horse', examine: 'A dapple-grey cob, patient as a milestone.', sprite: 'horse_grey', wander: 0, dialogue: 'horse' },
  person('stablemaster_gullwind', 'Stablemaster Elowen', 'Keeps the post-horses at the Salt & Lantern.', 'stablemaster_gullwind',
    { skin: SKIN.olive, hair: '#4a3424', hairStyle: 'bun', eyes: '#3a4a2a', shirt: '#8a6a4a', legs: '#4a3e34', boots: '#3a2a1e' }, { wander: 0 }),
  person('stablemaster_brindlewick', 'Stablemaster Oswin', 'Keeps the post-horses at the Gilded Goose.', 'stablemaster_brindlewick',
    { skin: SKIN.brown, hair: '#3a2a20', hairStyle: 'short', eyes: '#3a2a1e', shirt: '#6a7a4a', legs: '#4a3e34', boots: '#3a2a1e' }, { wander: 0 }),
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
  // ─── S11c town life: people with somewhere to be (their routines are in data/maps) ───
  person('millhand', "Miller's lad", "Bess's helper, white with flour from the eyebrows down.", 'millhand',
    { skin: SKIN.olive, hair: '#6a4a2a', hairStyle: 'spiky', eyes: '#3a2a1e', shirt: '#c8b898', legs: '#5a4a3e', boots: '#4a3424' }, { wander: 0 }),
  person('carter', 'Carter Hamm', 'Drives the River Road between the port and the town. The horse knows the way better than he does.', 'carter',
    { skin: SKIN.tan, hair: '#3a2a20', hairStyle: 'short', eyes: '#3a2a1e', shirt: '#6a5a3a', legs: '#4a3e34', boots: '#2e2420', beard: true }, { wander: 0 }),
  person('angler', 'Old Wenlock', 'An angler with more patience than fish.', 'angler',
    { skin: SKIN.fair, hair: '#d8d4c8', hairStyle: 'short', eyes: '#3a4a5a', shirt: '#4a6a5a', legs: '#4a4a52', boots: '#3a2a1e' }, { wander: 0 }),
  person('gate_guard', 'Militia guard', 'Leaning on a spear, trying to look fierce.', 'gate_guard',
    { skin: SKIN.tan, hair: '#5a3a22', hairStyle: 'short', eyes: '#3a2a1e', shirt: '#7a3a2e', legs: '#3a3a44', boots: '#2e2420' }, { wander: 0 }),
  person('watchman', 'Town watch', 'Keeps an eye on who comes through the gate, and a kinder one on who goes out.', 'watchman',
    { skin: SKIN.olive, hair: '#2e2620', hairStyle: 'short', eyes: '#3a2a1e', shirt: '#4a5a6a', legs: '#3a3a44', boots: '#2e2420', beard: true }, { wander: 1 }),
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
  // ─── people indoors (S11 polish): inn regulars and the chapel's faithful ───
  person('patron', 'Regular', 'Has been on that spot so long the floor has a dip in it.', 'patron',
    { skin: SKIN.tan, hair: '#6a4a2e', hairStyle: 'short', eyes: '#3a2a1e', shirt: '#7a6a3a', legs: '#4a3e34', boots: '#3a2a1e', beard: true }, { wander: 0 }),
  person('patron2', 'Regular', 'Nursing a mug and a grudge against the weather.', 'patron',
    { skin: SKIN.olive, hair: '#2a2420', hairStyle: 'ponytail', eyes: '#3a2a1e', shirt: '#8a3a4a', legs: '#4a4a52', boots: '#2e2420' }, { wander: 0 }),
  person('patron3', 'Sailor', 'Off a boat and not keen to get back on one.', 'patron',
    { skin: SKIN.brown, hair: '#1e1a18', hairStyle: 'short', eyes: '#3a2a1e', shirt: '#e8e4dc', legs: '#2e3e5a', boots: '#2e2420' }, { wander: 0 }),
  person('patron4', 'Fisher', 'Telling the one about the fish that got away. It gets bigger every time.', 'patron',
    { skin: SKIN.rose, hair: '#c8a060', hairStyle: 'long', eyes: '#3a4a6a', shirt: '#4a6a8a', legs: '#4a4a52', boots: '#3a2a1e' }, { wander: 0 }),
  person('worshipper', 'Worshipper', 'Head bowed, lips moving. Praying for someone.', 'worshipper',
    { skin: SKIN.fair, hair: '#a8a49a', hairStyle: 'bun', eyes: '#3a4a2a', shirt: '#6a5a8a', legs: '#4a4a52', boots: '#3a2a1e' }, { wander: 0, face: 'up' }),
  person('worshipper2', 'Worshipper', 'Kneeling with a candle stub, very still.', 'worshipper',
    { skin: SKIN.deep, hair: '#2a2420', hairStyle: 'short', eyes: '#3a2a1e', shirt: '#5a6a4a', legs: '#4a3e34', boots: '#3a2a1e' }, { wander: 0, face: 'up' }),
  {
    // What Grisk Ate: a rat that ate a sliver of the strange glass, and grew bold on it.
    id: 'shard_rat', region: 'brindlewick', family: 'vermin', name: 'Glittering rat', examine: 'A farm rat with something glinting in its fur. It is far too bold.', sprite: 'rat', wander: 3,
    combat: { level: 12, hp: 18, atk: 9, str: 8, def: 6, bonuses: { atk: 4, str: 4, def: 4, defT: { edge: 6, point: 3 } }, speed: 4, type: 'magic', mode: 'magic', range: 4, maxHit: 3, element: 'stone', weakness: 'blunt', resist: 'edge', hint: 'Glass glints all through its fur. A blade only scrapes it, but glass breaks. Its stony shimmer can reach you from afar.', aggressive: true, aggroRange: 4, respawnTicks: 999999,
      drops: { always: [{ item: 'bones' }] } },
  },
];

/** A talking townsperson (no combat). Wanders 1 tile unless told otherwise. */
function person(id: string, name: string, examine: string, dialogue: string, look: Look, opts: { shop?: string; wander?: number; face?: NpcDef['face'] } = {}): NpcDef {
  return { id, name, examine, sprite: 'humanoid', look, dialogue, shop: opts.shop, wander: opts.wander ?? 1, face: opts.face };
}

/**
 * How each townsperson dresses for their work (S11 polish): aprons for smiths, bakers and
 * innkeepers, robes and stoles for the Lantern Order, hats for farmers and sailors, and more skin
 * tones and colours, so a crowd isn't all one look. Merged over each NPC's `look`.
 */
const LANTERN = '#e8c060', LANTERN_ROBE = '#3e4a7a';
const DRESS: Record<string, Partial<Look>> = {
  // Saltmarrow
  wren: { outfit: { hat: { style: 'cap', color: '#2e4a6a' }, collar: '#e8e0d0', belt: '#4a3424' } },
  juno: { skin: SKIN.olive, outfit: { hat: { style: 'scarf', color: '#c8502e' }, vest: '#6a3a5a', belt: '#c8a040' } },
  tamsin: { outfit: { hat: { style: 'scarf', color: '#5a7a9a' }, vest: '#4a3a2e' } },
  fisher: { skin: SKIN.brown, outfit: { hat: { style: 'wide', color: '#e0c040' }, apron: '#d8c040' } },
  villager: { skin: SKIN.rose, outfit: { vest: '#6a5a3a', collar: '#c8604a' } },
  villager2: { skin: SKIN.olive, outfit: { hat: { style: 'scarf', color: '#7a9a6a' }, apron: '#c8b898' } },
  brann: { skin: SKIN.brown, shirt: '#d8ccb0', outfit: { apron: '#6e4a2e', belt: '#2e2018' } },
  ash: { outfit: { vest: '#4a6a3a', belt: '#5a3e2a', hat: { style: 'hood', color: '#3e5a32' } } },
  maren: { skin: SKIN.olive, shirt: LANTERN_ROBE, outfit: { robe: true, stole: LANTERN, hat: { style: 'hood', color: '#4a5688' } } },
  orla: { outfit: { hat: { style: 'scarf', color: '#d88a3a' }, apron: '#8aa8b8' } },
  pip: { skin: SKIN.rose, outfit: { vest: '#6a2e3a', collar: '#f0e8d8', belt: '#2e2420' } },
  // Gullwind
  nell: { outfit: { hat: { style: 'cap', color: '#1e2e4a', band: '#c8a040' }, vest: '#1e2e4a', collar: '#f0e8d8' } },
  brannick: { skin: SKIN.tan, outfit: { hat: { style: 'scarf', color: '#b8302e' }, vest: '#2e3e5a', belt: '#5a3e2a' } },
  tobiah: { shirt: '#5a3a7a', outfit: { robe: true, hat: { style: 'pointed', color: '#4a2e6a', band: '#e8c060' }, belt: '#c8a040' } },
  marisol: { outfit: { apron: '#e8e4dc', hat: { style: 'scarf', color: '#4a8a8a' } } },
  dunn: { outfit: { apron: '#e8dcc0', vest: '#5a2e22' } },
  stablemaster_gullwind: { outfit: { hat: { style: 'cap', color: '#6a5034' }, vest: '#5a4a3a' } },
  corra: { skin: SKIN.olive, outfit: { apron: '#8a6a4a', collar: '#c8402e', hat: { style: 'scarf', color: '#3a5a4a' } } },
  dockhand: { skin: SKIN.brown, outfit: { hat: { style: 'cap', color: '#5a4a3a' }, belt: '#3a2a1e' } },
  dockhand2: { outfit: { hat: { style: 'scarf', color: '#3a5a8a' }, vest: '#6a5a4a' } },
  poppy: { outfit: { collar: '#ffffff', hat: { style: 'scarf', color: '#e86a6a' } } },
  gullwinder: { skin: SKIN.rose, outfit: { hat: { style: 'cap', color: '#3a4a5a' }, collar: '#e8c84a' } },
  maud: { outfit: { hat: { style: 'wide', color: '#d8c080', band: '#8a4a3a' }, apron: '#c8b8a0' } },
  ness: { skin: SKIN.brown, outfit: { hat: { style: 'hood', color: '#5a4a6a' }, stole: LANTERN, belt: '#3a2a1e' } },
  kip: { skin: SKIN.olive, outfit: { hat: { style: 'wide', color: '#e0c040' } } },
  wil: { outfit: { robe: true, hat: { style: 'pointed', color: '#6a5a9a' } } },
  // Brindlewick
  aldous: { shirt: LANTERN_ROBE, outfit: { robe: true, stole: LANTERN, hat: { style: 'skullcap', color: '#2e3660' }, belt: '#c8a040' } },
  millhand: { outfit: { apron: '#f4f0e4', hat: { style: 'cap', color: '#e8e0c8' } } },
  carter: { outfit: { hat: { style: 'wide', color: '#6a5034' }, vest: '#4a3a2a' } },
  angler: { outfit: { hat: { style: 'wide', color: '#5a6a3a' }, vest: '#6a7a4a' } },
  bess: { skin: SKIN.rose, outfit: { apron: '#f4f0e4', hat: { style: 'scarf', color: '#e8e0c8' } } },
  pell: { skin: SKIN.brown, outfit: { apron: '#f0e8d4', vest: '#7a2e2a', collar: '#e8c060' } },
  stablemaster_brindlewick: { outfit: { hat: { style: 'cap', color: '#5a4a3a' }, vest: '#6a5034' } },
  odo: { outfit: { hat: { style: 'wide', color: '#c8a868', band: '#5a3e2a' }, vest: '#6a5a3a' } },
  hobb: { shirt: '#d8ccb0', outfit: { apron: '#6e4a2e', belt: '#2a1e16' } },
  wynne: { skin: SKIN.olive, outfit: { hat: { style: 'hood', color: '#5a7a4a' }, apron: '#b8a878', belt: '#6a4a2e' } },
  moss: { outfit: { hat: { style: 'wide', color: '#3a3a36' }, vest: '#2e2e2a' } },
  yara: { skin: SKIN.brown, outfit: { apron: '#b8785a', hat: { style: 'scarf', color: '#d8a050' } } },
  fen: { outfit: { vest: '#5a4a6a', collar: '#e8e0d0', hat: { style: 'cap', color: '#6a5a3a' } } },
  cord: { outfit: { vest: '#8a2e2a', belt: '#c8a040', hat: { style: 'cap', color: '#7a2a26', band: '#c8a040' } } },
  tilda: { skin: SKIN.olive, outfit: { vest: '#2e4a3a', collar: '#f0e8d8' } },
  gus: { skin: SKIN.rose, outfit: { apron: '#6a8a5a' } },
  baker_keeper: { outfit: { apron: '#f8f4ea', hat: { style: 'baker', color: '#faf6ee' } } },
  silk_keeper: { skin: SKIN.brown, outfit: { robe: true, hat: { style: 'scarf', color: '#c84a8a' }, belt: '#e8c848', collar: '#4a7ac8' } },
  spice_keeper: { skin: SKIN.olive, outfit: { hat: { style: 'scarf', color: '#d8502e' }, vest: '#c88a30', belt: '#5a2e1e' } },
  gems_keeper: { outfit: { vest: '#2e4a7a', collar: '#e8c060', hat: { style: 'cap', color: '#2e2a4a' } } },
  townsfolk: { skin: SKIN.brown, outfit: { vest: '#7a6a4a' } },
  townsfolk2: { skin: SKIN.rose, outfit: { hat: { style: 'scarf', color: '#e8a8a8' }, apron: '#e8e0d0' } },
  townsfolk3: { skin: SKIN.olive, outfit: { hat: { style: 'cap', color: '#4a5a3a' } } },
  townsfolk4: { outfit: { hat: { style: 'wide', color: '#8a7a5a' }, collar: '#c8b8a0' } },
  watchman: { outfit: { vest: '#2e4a6a', belt: '#8a6a3a', hat: { style: 'cap', color: '#2a3a52' } } },
  gate_guard: { outfit: { vest: '#8a2e2a', belt: '#c8a040', hat: { style: 'cap', color: '#7a2a26' } } },
  mabb: { skin: SKIN.brown, outfit: { apron: '#d8d0c0', hat: { style: 'scarf', color: '#8a6aa8' } } },
  jory: { outfit: { vest: '#5a6a3a', hat: { style: 'cap', color: '#6a4a2e' } } },
  rook: { outfit: { vest: '#5a3e2a', belt: '#2e2018' } },
  patron: { outfit: { vest: '#4a3a2a' } },
  patron2: { outfit: { hat: { style: 'scarf', color: '#3a6a5a' }, collar: '#e8c060' } },
  patron3: { outfit: { hat: { style: 'cap', color: '#2e3e5a' }, belt: '#5a3e2a' } },
  patron4: { outfit: { hat: { style: 'wide', color: '#e0c040' } } },
  worshipper: { outfit: { hat: { style: 'scarf', color: '#e8e0d0' }, collar: '#e8c060' } },
  worshipper2: { outfit: { stole: '#e8c060' } },
  hale: { outfit: { hat: { style: 'cap', color: '#5a6a3a' } } },
  bryn: { outfit: { vest: '#4a5a3a' } },
};
/** What people say in passing (docs/10 §4.3): a few short lines each, in a bubble. */
const CHATTER: Record<string, string[]> = {
  townsfolk: ['Lovely morning for it.', 'Have you tried the stew at the Goose?', 'Now where did I leave that basket...'],
  townsfolk2: ['Careful, eggs!', 'One, two, three... still all whole.', 'Fresh eggs, mind your elbows.'],
  townsfolk3: ['~ hm hm hmm ~', 'Off to the well.', 'Fine day, fine day.'],
  townsfolk4: ['In my day the bridge was rope.', 'No hurry. No hurry at all.', 'Ooh, my knees.'],
  dockhand: ['Mind your toes!', 'Heave!', 'Coming through!'],
  dockhand2: ['This lot is for the ferry.', 'Who stacked these?', 'Heave... ho.'],
  gullwinder: ['Mind the nets.', 'Smells like rain.', 'Herring are running.'],
  baker_keeper: ['Fresh bread!', 'Buns, warm buns!'],
  spice_keeper: ['Pepper! Saffron! Ah... ah-choo!'],
  silk_keeper: ['Finest cloth this side of the sea!'],
  gems_keeper: ['Polished this morning!'],
  millhand: ['Flour for the baker!', 'Mind the sack!', 'Heavy one today.'],
  carter: ['Fish for the market!', 'Good dry road today.', 'Hup, hup.'],
  angler: ['Something is biting.', 'Shh. The fish.'],
};

// Creatures, people and bosses added by region packs (`regions/<id>/creatures/` and `bosses/`, files `creatures-*.ts` / `bosses-*.ts` exporting `*_NPCS`).
defs.push(...discoverLists<NpcDef>(import.meta.glob(['./regions/*/creatures/creatures-*.ts', './regions/*/bosses/bosses-*.ts'], { eager: true }), '_NPCS'));

for (const d of defs) {
  const dress = DRESS[d.id];
  if (dress && d.look) d.look = { ...d.look, ...dress };
  if (CHATTER[d.id]) d.chatter = CHATTER[d.id];
}

export const NPCS: Record<string, NpcDef> = Object.fromEntries(defs.map((d) => [d.id, d]));
