import type { Skill } from '../game/skills';
import type { ToolKind } from './items';

export interface ResourceDef {
  skill: Skill;
  tool: ToolKind | 'none';
  /** Item used up by each catch (fishing bait). */
  bait?: string;
  /** Possible yields, best first: the best one the player has the level for is rolled first. */
  yields: { item: string; level: number; xp: number }[];
  interval: number; // ticks per attempt
  successLow: number; // chance at level 1
  successHigh: number; // chance at level 99
  depleteChance: number; // per successful gather
  depletedAs?: string; // object id while depleted (stump, empty rock)
  respawnTicks: number;
  verb: string; // "You swing your axe at the tree."
}

export interface ObjectDef {
  id: string;
  name: string;
  examine: string;
  sprite: string;
  blocks: boolean;
  actions: string[]; // first is the default (tap) action; "Examine" is always added
  resource?: ResourceDef;
  /** Other gathering methods by action name (a fishing spot you can net or bait); `resource` is the first action's. */
  methods?: Record<string, ResourceDef>;
  /** Agility shortcut: hop across this tile to the opposite side. */
  agility?: { level: number; xp: number };
  onWater?: boolean;
  /** Drawn flat on the floor under everything (rugs); its sprite's top-left sits on the tile. */
  flat?: boolean;
}

const tree = (id: string, name: string, item: string, level: number, xp: number, deplete: number, respawn: number): ObjectDef => ({
  id, name, examine: `A ${name.toLowerCase()}.`, sprite: id, blocks: true, actions: ['Chop down'],
  resource: { skill: 'woodcutting', tool: 'axe', yields: [{ item, level, xp }], interval: 4, successLow: 0.25, successHigh: 0.9,
    depleteChance: deplete, depletedAs: 'stump', respawnTicks: respawn, verb: 'You swing your axe at the tree.' },
});

const rock = (id: string, name: string, item: string, level: number, xp: number): ObjectDef => ({
  id, name, examine: `A rock containing ${name.toLowerCase().replace(' rock', '')}.`, sprite: id, blocks: true, actions: ['Mine'],
  resource: { skill: 'mining', tool: 'pickaxe', yields: [{ item, level, xp }], interval: 4, successLow: 0.3, successHigh: 0.95,
    depleteChance: 1, depletedAs: 'rock_empty', respawnTicks: 5, verb: 'You swing your pickaxe at the rock.' },
});

/** A fishing method: no depletion, the spot never moves. */
function fish(tool: ToolKind, yields: ResourceDef['yields'], interval: number, low: number, high: number, verb: string, bait?: string): ResourceDef {
  return { skill: 'fishing', tool, bait, yields, interval, successLow: low, successHigh: high, depleteChance: 0, respawnTicks: 0, verb };
}

/** Rod and bait at sea: herring. */
const BAIT_SEA = fish('rod', [{ item: 'raw_herring', level: 10, xp: 30 }], 5, 0.28, 0.85, 'You cast your line out.', 'fishing_bait');

/** A sea fishing spot worked with a net (shrimp, then sardines at 5). */
function seaSpot(id: string): ObjectDef {
  return {
    id, name: 'Fishing spot', examine: 'Something is moving under the water.', sprite: 'fishing_spot', blocks: true, onWater: true, actions: ['Net'],
    resource: fish('net', [{ item: 'raw_sardine', level: 5, xp: 20 }, { item: 'raw_shrimp', level: 1, xp: 10 }], 5, 0.3, 0.85, 'You cast your net out.'),
  };
}

const defs: ObjectDef[] = [
  tree('tree', 'Tree', 'logs', 1, 25, 0.25, 25),
  tree('oak', 'Oak tree', 'oak_logs', 15, 38, 0.125, 40),
  { id: 'stump', name: 'Tree stump', examine: 'It will grow back.', sprite: 'stump', blocks: true, actions: [] },
  rock('copper_rock', 'Copper rock', 'copper_ore', 1, 18),
  rock('tin_rock', 'Tin rock', 'tin_ore', 1, 18),
  { id: 'rock_empty', name: 'Rocks', examine: 'There is no ore left.', sprite: 'rock_empty', blocks: true, actions: [] },
  { ...seaSpot('fishing_spot'), actions: ['Net'] },
  { ...seaSpot('sea_spot'), actions: ['Net', 'Bait'], methods: { Bait: BAIT_SEA } },
  {
    id: 'rock_spot', name: 'Fishing spot', examine: 'Dark water between the rocks. Lobsters like it here.', sprite: 'fishing_spot', blocks: true, onWater: true,
    actions: ['Cage', 'Bait'],
    resource: fish('pot', [{ item: 'raw_lobster', level: 40, xp: 90 }], 6, 0.2, 0.7, 'You lower the lobster pot into the water.'),
    methods: { Bait: BAIT_SEA },
  },
  {
    id: 'river_spot', name: 'Fishing spot', examine: 'Trout flicker where the brook meets the sea.', sprite: 'fishing_spot', blocks: true, onWater: true,
    actions: ['Bait'],
    resource: fish('rod', [{ item: 'raw_trout', level: 20, xp: 50 }], 5, 0.25, 0.8, 'You cast your line into the brook.', 'fishing_bait'),
  },
  {
    id: 'herb_bush', name: 'Herb patch', examine: 'Wild marrowleaf grows here.', sprite: 'herb_bush', blocks: true, actions: ['Forage'],
    resource: { skill: 'foraging', tool: 'none', yields: [{ item: 'marrowleaf', level: 1, xp: 15 }], interval: 3, successLow: 0.45, successHigh: 0.95,
      depleteChance: 0.34, depletedAs: 'bush_empty', respawnTicks: 50, verb: 'You search the patch for herbs.' },
  },
  {
    id: 'berry_bush', name: 'Redberry bush', examine: 'Plump red berries.', sprite: 'berry_bush', blocks: true, actions: ['Pick'],
    resource: { skill: 'foraging', tool: 'none', yields: [{ item: 'redberries', level: 1, xp: 8 }], interval: 3, successLow: 0.6, successHigh: 1,
      depleteChance: 0.25, depletedAs: 'bush_empty', respawnTicks: 40, verb: 'You start picking berries.' },
  },
  { id: 'bush_empty', name: 'Bare bush', examine: 'Picked clean. It will regrow.', sprite: 'bush_empty', blocks: true, actions: [] },
  {
    id: 'stepping_stones', name: 'Stepping stones', examine: 'A quick way across the creek, if you keep your balance.', sprite: 'stepping_stones',
    blocks: true, onWater: true, actions: ['Cross'], agility: { level: 1, xp: 12 },
  },
  { id: 'range', name: 'Cooking range', examine: 'Hot enough to cook on.', sprite: 'range', blocks: true, actions: ['Cook'] },
  { id: 'bank_booth', name: 'Bank chest', examine: 'Your belongings are kept safe here.', sprite: 'bank', blocks: true, actions: ['Bank'] },
  { id: 'shrine', name: 'Lantern shrine', examine: 'A small shrine to the Lantern. Offer bones here, or pray to restore Devotion points.', sprite: 'shrine', blocks: true, actions: ['Offer bones', 'Pray'] },
  { id: 'furnace', name: 'Furnace', examine: 'Roaring hot. Smelt ore into bars here.', sprite: 'furnace', blocks: true, actions: ['Smelt'] },
  { id: 'anvil', name: 'Anvil', examine: 'Hammer bars into weapons and armour here. You need a hammer.', sprite: 'anvil', blocks: true, actions: ['Smith'] },
  { id: 'tanning_rack', name: 'Tanning rack', examine: 'Stretch and tan hides into leather here.', sprite: 'tanning_rack', blocks: true, actions: ['Tan'] },
  { id: 'archery_target', name: 'Archery target', examine: 'Straw, paint and a lot of old holes.', sprite: 'archery_target', blocks: true, actions: [] },
  { id: 'wreck', name: 'Shipwreck', examine: 'Your ship. Or what is left of it.', sprite: 'wreck', blocks: true, actions: ['Search'] },
  { id: 'barrel', name: 'Barrel', examine: 'Smells of old fish.', sprite: 'barrel', blocks: true, actions: [] },
  { id: 'crate', name: 'Crate', examine: 'Nailed shut.', sprite: 'crate', blocks: true, actions: [] },
  // Ways between maps: the destination is a link on the map (see MapLink in maps/builder.ts).
  { id: 'trapdoor', name: 'Trapdoor', examine: 'A hatch in the floor. Cool air rises from below.', sprite: 'trapdoor', blocks: true, actions: ['Climb-down'] },
  { id: 'ladder_up', name: 'Ladder', examine: 'It leads back up to the kitchen.', sprite: 'ladder', blocks: true, actions: ['Climb-up'] },
  // Furniture
  { id: 'rug_red', name: 'Rug', examine: 'Hand-woven, and only a little sandy.', sprite: 'rug_red', blocks: false, flat: true, actions: [] },
  { id: 'rug_blue', name: 'Rug', examine: 'A blue rug, faded where the sun reaches it.', sprite: 'rug_blue', blocks: false, flat: true, actions: [] },
  { id: 'rug_green', name: 'Rug', examine: 'Green as a spring meadow.', sprite: 'rug_green', blocks: false, flat: true, actions: [] },
  { id: 'bed', name: 'Bed', examine: 'Neatly made, with a patchwork quilt.', sprite: 'bed', blocks: true, actions: [] },
  { id: 'bed_blue', name: 'Bed', examine: 'It smells faintly of sea salt.', sprite: 'bed_blue', blocks: true, actions: [] },
  { id: 'bookshelf', name: 'Bookshelf', examine: 'Tide tables, ledgers and a well-thumbed book of sea shanties.', sprite: 'bookshelf', blocks: true, actions: [] },
  { id: 'table', name: 'Table', examine: 'A mug of something still warm.', sprite: 'table', blocks: true, actions: [] },
  { id: 'chair', name: 'Chair', examine: 'Comfortable enough.', sprite: 'chair', blocks: true, actions: [] },
  { id: 'cupboard', name: 'Cupboard', examine: 'The good plates live up here.', sprite: 'cupboard', blocks: true, actions: [] },
  { id: 'potted_plant', name: 'Potted plant', examine: 'Someone waters this every day.', sprite: 'potted_plant', blocks: true, actions: [] },
  { id: 'net_pile', name: 'Fishing nets', examine: 'A tangle of nets waiting to be mended.', sprite: 'net_pile', blocks: true, actions: [] },
  // Gullwind
  { id: 'snagged_pot', name: 'Tangled rope', examine: 'Rope and weed, snagged on the last stone of the breakwater.', sprite: 'snagged_pot', blocks: true, actions: ['Pull up'] },
  { id: 'barricade', name: 'Barricade', examine: 'The bridge beyond is washed out. Brindlewick\'s crews are working on it.', sprite: 'barricade', blocks: true, actions: [] },
  { id: 'signpost', name: 'Signpost', examine: 'East: Brindlewick (bridge out). West: the ferry.', sprite: 'signpost', blocks: true, actions: ['Read'] },
  { id: 'lamp_cold', name: 'Cold lamp', examine: 'The great lamp of Gullwind light. Dark for years, and nobody will say why.', sprite: 'lamp_cold', blocks: true, actions: [] },
  { id: 'gravestone', name: 'Gravestone', examine: 'Your belongings rest here. Hurry.', sprite: 'gravestone', blocks: true, actions: ['Loot'] },
];

export const OBJECTS: Record<string, ObjectDef> = Object.fromEntries(defs.map((d) => [d.id, d]));

export interface CookDef { raw: string; cooked: string; level: number; xp: number; stopBurn: number }
export const COOKING: CookDef[] = [
  { raw: 'raw_shrimp', cooked: 'shrimp', level: 1, xp: 30, stopBurn: 25 },
  { raw: 'raw_sardine', cooked: 'sardine', level: 1, xp: 40, stopBurn: 30 },
  { raw: 'raw_chicken', cooked: 'cooked_chicken', level: 1, xp: 30, stopBurn: 25 },
  { raw: 'raw_herring', cooked: 'herring', level: 10, xp: 50, stopBurn: 40 },
  { raw: 'raw_trout', cooked: 'trout', level: 20, xp: 70, stopBurn: 50 },
  { raw: 'raw_lobster', cooked: 'lobster', level: 40, xp: 120, stopBurn: 70 },
];
