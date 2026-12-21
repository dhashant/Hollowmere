import type { Skill } from '../game/skills';
import type { ToolKind } from './items';
import { discoverLists } from './registry';
import type { DropTable } from './npcs';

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
  agility?: { level: number; xp: number; text?: string };
  onWater?: boolean;
  /** Drawn flat on the floor under everything (rugs); its sprite's top-left sits on the tile. */
  flat?: boolean;
  /**
   * Furniture as one piece over this many tiles to the right of its own (a long pew): the sprite is
   * centred on the run, and the other tiles hold a `_part` of it with no sprite (`MapBuilder.wide`).
   */
  wide?: number;
  /** A flat sprite drawn centred on its tile instead (a clump a little bigger than the tile). */
  centre?: boolean;
  /**
   * A market stall: Trade opens `shop`; Steal-from is a Thieving attempt. Getting caught means the
   * stall won't trade with you for STALL_BAN_TICKS.
   */
  stall?: { shop: string; level: number; xp: number; loot: DropTable };
  /** Kept out of the skill guides: telling these apart is a quest's puzzle (Wynne's herb walk). */
  secret?: boolean;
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

/** A market stall that sells from shop `shop` and can be stolen from at Thieving `level`. */
function stall(id: string, name: string, examine: string, shop: string, level: number, xp: number, loot: DropTable): ObjectDef {
  return { id, name, examine, sprite: id, blocks: true, actions: ['Trade', 'Steal-from'], stall: { shop, level, xp, loot } };
}

/** A sea fishing spot worked with a net (shrimp, then sardines at 5). */
function seaSpot(id: string): ObjectDef {
  return {
    id, name: 'Fishing spot', examine: 'Something is moving under the water.', sprite: 'fishing_spot', blocks: true, onWater: true, actions: ['Net'],
    resource: fish('net', [{ item: 'raw_sardine', level: 5, xp: 20 }, { item: 'raw_shrimp', level: 1, xp: 10 }], 5, 0.3, 0.85, 'You cast your net out.'),
  };
}

/** Wick and Wax: the harbour's three signal posts, Hesper's old code, dark or lit in a colour. */
export const SIGNAL_POSTS = [
  { id: 'rocks', name: 'Rocks signal post', examine: 'On the point above the rocks south of the harbour.' },
  { id: 'quay', name: 'Quay signal post', examine: 'At the north end of the quay.' },
  { id: 'pier', name: 'Pier signal post', examine: 'At the root of the fishing pier.' },
] as const;
export const SIGNAL_COLOURS = ['red', 'white', 'green'] as const;
const defs: ObjectDef[] = [
  tree('tree', 'Tree', 'logs', 1, 25, 0.25, 25),
  tree('oak', 'Oak tree', 'oak_logs', 15, 38, 0.125, 40),
  tree('pine', 'Pine tree', 'logs', 1, 25, 0.25, 25),
  tree('birch', 'Birch tree', 'logs', 1, 25, 0.25, 25),
  { ...tree('willow_tree', 'Willow tree', 'willow_logs', 30, 68, 0.1, 55), sprite: 'willow' },
  { id: 'weeping_oak', name: 'Weeping oak', examine: 'Clear sap beads on the oak’s bark.', sprite: 'oak', blocks: true, actions: ['Inspect'] },
  { id: 'stump', name: 'Tree stump', examine: 'It will grow back.', sprite: 'stump', blocks: true, actions: [] },
  rock('copper_rock', 'Copper rock', 'copper_ore', 1, 18),
  rock('tin_rock', 'Tin rock', 'tin_ore', 1, 18),
  rock('clay_rock', 'Clay deposit', 'clay', 5, 12),
  rock('iron_rock', 'Iron rock', 'iron_ore', 15, 35),
  rock('silver_rock', 'Silver rock', 'silver_ore', 20, 45),
  rock('coal_rock', 'Coal rock', 'coal', 30, 55),
  rock('gem_rock', 'Gem rock', 'sapphire', 35, 75),
  { id: 'copper_seam', name: 'Copper seam', examine: 'A copper seam crosses a sheltered rock face.', sprite: 'copper_rock', blocks: true,
    actions: ['Inspect', 'Listen', 'Tap once', 'Tap twice'] },
  { ...rock('slate_rock', 'Slate rock', 'slate_chip', 1, 10), sprite: 'rock_empty' },
  {
    id: 'animal_tracks', name: 'Animal tracks', examine: 'Small tracks and feathers among the grass.', sprite: 'straw', blocks: false,
    actions: ['Follow', 'Read tracks', 'Read droppings', 'Read grass', 'Set hare snare', 'Set bird snare'],
    resource: { skill: 'hunting', tool: 'none', yields: [{ item: 'feather', level: 1, xp: 30 }], interval: 5, successLow: 0.6, successHigh: 0.9,
      depleteChance: 0, respawnTicks: 0, verb: 'You follow the tracks and look for signs of wildlife.' },
    methods: { 'Set hare snare': { skill: 'hunting', tool: 'snare', yields: [{ item: 'hare_pelt', level: 10, xp: 45 }],
      interval: 6, successLow: 0.55, successHigh: 0.85, depleteChance: 0, respawnTicks: 0, verb: 'You set the snare and wait quietly.' } },
  },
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
    id: 'river_spot', name: 'Fishing spot', examine: 'Trout flicker in the running water.', sprite: 'fishing_spot', blocks: true, onWater: true,
    actions: ['Bait', 'Lure'],
    resource: fish('rod', [{ item: 'raw_trout', level: 20, xp: 50 }], 5, 0.25, 0.8, 'You cast your line into the stream.', 'fishing_bait'),
    methods: { Lure: fish('flyrod', [{ item: 'raw_salmon', level: 30, xp: 70 }, { item: 'raw_trout', level: 20, xp: 50 }], 5, 0.22, 0.8, 'You flick your lure across the water.', 'feather') },
  },
  {
    id: 'herb_bush', name: 'Herb patch', examine: 'Wild marrowleaf grows here.', sprite: 'herb_bush', blocks: true, actions: ['Forage', 'Give back'],
    resource: { skill: 'foraging', tool: 'none', yields: [{ item: 'marrowleaf', level: 1, xp: 15 }], interval: 3, successLow: 0.45, successHigh: 0.95,
      depleteChance: 0.34, depletedAs: 'bush_empty', respawnTicks: 50, verb: 'You search the patch for herbs.' },
  },
  {
    id: 'woodland_herbs', name: 'Woodland herb patch', examine: 'Soft, hairy comfrey leaves grow in the shade.', sprite: 'herb_bush', blocks: true, actions: ['Forage', 'Give back'],
    resource: { skill: 'foraging', tool: 'none', yields: [{ item: 'comfrey', level: 15, xp: 30 }], interval: 3, successLow: 0.4, successHigh: 0.9,
      depleteChance: 0.34, depletedAs: 'bush_empty', respawnTicks: 50, verb: 'You gather the comfrey.' },
  },
  {
    id: 'woodland_mushrooms', name: 'Edible mushrooms', examine: 'Pale caps growing under the trees.', sprite: 'woodland_mushrooms', blocks: true, actions: ['Forage'],
    resource: { skill: 'foraging', tool: 'none', yields: [{ item: 'woodland_mushroom', level: 10, xp: 22 }], interval: 3, successLow: 0.4, successHigh: 0.9,
      depleteChance: 0.34, depletedAs: 'bush_empty', respawnTicks: 50, verb: 'You gather an edible mushroom.' },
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
  { id: 'barrels', name: 'Barrels', examine: 'Three barrels, rolled close together.', sprite: 'barrels', blocks: true, actions: [] },
  // The Hill Fort (S16d): the old defences, worked by hand
  { id: 'fort_entrance', name: 'Hill Fort', examine: 'An old gatehouse arch at the foot of a stony track. A Glass War fort stands above it.', sprite: 'fort_arch', blocks: true, actions: ['Enter'], wide: 2 },
  { id: 'fort_entrance_part', name: 'Hill Fort', examine: 'An old gatehouse arch at the foot of a stony track.', sprite: '', blocks: true, actions: ['Enter'] },
  { id: 'fort_gate', name: 'Portcullis', examine: 'Iron bars in a stone slot, shut. A chain runs back to a winch outside. You could shoot through the bars, but you cannot walk through them.', sprite: 'fort_gate', blocks: true, actions: [] },
  { id: 'fort_gate_open', name: 'Raised portcullis', examine: 'Wound up into its slot.', sprite: 'fort_gate_open', blocks: false, flat: true, actions: [] },
  { id: 'fort_winch', name: 'Gate winch', examine: 'A timber drum with a long crank. Stiff: it wants a strong back (Strength 25).', sprite: 'fort_winch', blocks: true, actions: ['Turn'] },
  { id: 'fort_sluice', name: 'Ditch sluice', examine: 'A stone housing with an iron lever. The lake behind it fed the ditch once.', sprite: 'fort_sluice', blocks: true, actions: ['Open sluice'] },
  { id: 'fort_sluice_open', name: 'Open sluice', examine: 'Water runs through, filling the ditch.', sprite: 'fort_sluice_open', blocks: true, actions: [] },
  { id: 'ditch_dry', name: 'Dry ditch', examine: 'A dry ditch before the wall: packed earth and old stones. It would flood from the sluice.', sprite: 'ditch_dry', blocks: false, flat: true, actions: [] },
  { id: 'ditch_water', name: 'Flooded ditch', examine: 'Deep, cold and green. Nothing crosses it but the causeway.', sprite: 'ditch_water', blocks: true, flat: true, actions: [] },
  { id: 'ballista', name: 'Ballista', examine: 'A siege bolt-thrower on a mound, still strung. Its bolts shoot through the portcullis bars.', sprite: 'ballista', blocks: true, actions: ['Fire'] },
  { id: 'fort_flagpole', name: 'Flagpole', examine: 'The keep’s flagpole, bare.', sprite: 'fort_flagpole', blocks: true, actions: ['Raise banner'] },
  { id: 'fort_flagpole_up', name: 'Flagpole', examine: 'The militia banner snaps in the wind.', sprite: 'fort_flagpole_up', blocks: true, actions: [] },
  { id: 'soldiers_chest', name: 'Soldier’s chest', examine: 'An old iron-bound chest, lid sprung. Papers inside, and not much else.', sprite: 'crates', blocks: true, actions: ['Search'] },
  { id: 'crates', name: 'Crates', examine: 'Stacked crates, nailed shut.', sprite: 'crates', blocks: true, actions: [] },
  { id: 'goods', name: 'Goods', examine: 'Crates, a keg and a sack, waiting to be carried in.', sprite: 'goods', blocks: true, actions: [] },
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
  // Interiors (S11 polish)
  { id: 'back_bar', name: 'Bar', examine: 'Bottles, mugs and a cask with a dripping tap.', sprite: 'back_bar', blocks: true, actions: [] },
  { id: 'stool', name: 'Stool', examine: 'Wobbly, but it holds.', sprite: 'stool', blocks: false, actions: [] },
  { id: 'pew', name: 'Pew', examine: 'Worn smooth by four hundred years of sitting still.', sprite: 'pew', blocks: true, actions: [] },
  { id: 'candles', name: 'Candle stand', examine: 'Three candles, kept burning by whoever passes.', sprite: 'candles', blocks: true, actions: [] },
  { id: 'fireplace', name: 'Fireplace', examine: 'A good fire, and a kettle that is never quite empty.', sprite: 'fireplace', blocks: true, actions: [] },
  { id: 'shelf_goods', name: 'Shelves', examine: 'Jars, sacks and tins, all labelled in a tidy hand.', sprite: 'shelf_goods', blocks: true, actions: [] },
  { id: 'shelf_cloth', name: 'Shelves', examine: 'Bolts of cloth and spools of thread in every colour.', sprite: 'shelf_cloth', blocks: true, actions: [] },
  { id: 'shelf_pots', name: 'Shelves', examine: 'Pots, jugs and bowls, a few still drying.', sprite: 'shelf_pots', blocks: true, actions: [] },
  { id: 'shelf_candles', name: 'Shelves', examine: 'Candles by the dozen, sorted by colour.', sprite: 'shelf_candles', blocks: true, actions: [] },
  { id: 'weapon_rack', name: 'Weapon rack', examine: 'Swords, a spear and an axe, polished and for sale.', sprite: 'weapon_rack', blocks: true, actions: [] },
  { id: 'armour_stand', name: 'Armour stand', examine: 'A suit of mail on a wooden dummy. It looks braver than most.', sprite: 'armour_stand', blocks: true, actions: [] },
  { id: 'map_table', name: 'Map table', examine: 'A half-drawn map, a compass and a lot of crossings-out.', sprite: 'map_table', blocks: true, actions: [] },
  { id: 'herb_rack', name: 'Drying rack', examine: 'Bunches of herbs, hung to dry. The whole room smells green.', sprite: 'herb_rack', blocks: true, actions: [] },
  { id: 'cauldron', name: 'Cauldron', examine: 'Something green is bubbling. It might be soup.', sprite: 'cauldron', blocks: true, actions: [] },
  // Natural scenery: shapes the land, with nothing to gather.
  { id: 'boulder', name: 'Boulder', examine: 'Moss has been climbing it for a hundred years.', sprite: 'boulder', blocks: true, actions: [] },
  { id: 'pebbles', name: 'Pebbles', examine: 'Smooth stones in the grass.', sprite: 'pebbles', blocks: false, actions: [], flat: true },
  { id: 'reeds', name: 'Reeds', examine: 'They whisper when the wind blows.', sprite: 'reeds', blocks: true, actions: [] },
  { id: 'shrub', name: 'Shrub', examine: 'A thick, rounded bush.', sprite: 'shrub', blocks: true, actions: [] },
  { id: 'fallen_log', name: 'Fallen log', examine: 'An old tree, slowly turning back into soil.', sprite: 'fallen_log', blocks: true, actions: [] },
  { id: 'mushrooms', name: 'Toadstools', examine: 'Pretty, and almost certainly poisonous.', sprite: 'mushrooms', blocks: false, actions: [], flat: true },
  { id: 'tall_grass', name: 'Long grass', examine: 'Grass that nobody has cut in years.', sprite: 'tall_grass', blocks: false, actions: [], flat: true },
  { id: 'potted_plant', name: 'Potted plant', examine: 'Someone waters this every day.', sprite: 'potted_plant', blocks: true, actions: [] },
  { id: 'net_pile', name: 'Fishing nets', examine: 'A tangle of nets waiting to be mended.', sprite: 'net_pile', blocks: true, actions: [] },
  // Gullwind
  { id: 'snagged_pot', name: 'Tangled rope', examine: 'Rope and weed, snagged on the last stone of the breakwater.', sprite: 'snagged_pot', blocks: true, actions: ['Pull up'] },
  { id: 'signpost', name: 'Signpost', examine: 'East: over the bridge, the River Road to Thistledown Farm and Brindlewick, a good walk. West: the ferry.', sprite: 'signpost', blocks: true, actions: ['Read'] },
  { id: 'signpost_gate', name: 'Signpost', examine: 'Back: Brindlewick. Beyond the gate: the wild country, barred until the wardens say otherwise.', sprite: 'signpost', blocks: true, actions: ['Read'] },
  { id: 'lamp_cold', name: 'Cold lamp', examine: 'The great lamp of the Gullwind light. It went out the night of the storm, and no oil will light it.', sprite: 'lamp_cold', blocks: true, actions: [] },
  // The River Road country (S11a)
  { id: 'hedge', name: 'Hedgerow', examine: 'Hawthorn and hazel, laid by hand years ago and thick with birds.', sprite: 'hedge', blocks: true, actions: [] },
  { id: 'samphire', name: 'Samphire', examine: 'Little green fingers on the mud, salty as the sea.', sprite: 'samphire', blocks: false, actions: [], flat: true },
  { id: 'beehive', name: 'Beehive', examine: "A straw skep, humming. Best admired from here.", sprite: 'beehive', blocks: true, actions: [] },
  { id: 'washing_line', name: 'Washing line', examine: 'Shirts, sheets and one very large sock, drying in the wind off the river.', sprite: 'washing_line', blocks: true, actions: [] },
  { id: 'apple_tree', name: 'Apple tree', examine: 'An old orchard tree, knobbly and laden.', sprite: 'apple_tree', blocks: true, actions: [] },
  { id: 'hay_bale', name: 'Hay bale', examine: 'Sweet-smelling, and itchy.', sprite: 'hay_bale', blocks: true, actions: [] },
  { id: 'scarecrow', name: 'Scarecrow', examine: 'He wears a better coat than you do.', sprite: 'scarecrow', blocks: true, actions: [] },
  { id: 'wayside_lamp', name: 'Wayside lamp', examine: 'A Lantern Order lamp on a post, kept trimmed by whoever passes with oil to spare.', sprite: 'old_lamp_lit', blocks: true, actions: [] },
  { id: 'milestone', name: 'Milestone', examine: 'Carved deep: "Gullwind 2 · Brindlewick 2". Somebody has added "Farm ↑" in chalk.', sprite: 'milestone', blocks: true, actions: ['Read'] },
  { id: 'bench', name: 'Bench', examine: 'A plank on two stones, worn smooth by tired walkers.', sprite: 'bench', blocks: true, actions: [] },
  { id: 'eel_trap', name: 'Eel trap', examine: "A long wicker trap staked below the weir. Somebody's breakfast, not yours.", sprite: 'eel_trap', blocks: true, onWater: true, actions: [] },
  { id: 'street_lamp', name: 'Street lamp', examine: 'Lit at dusk by the watch, and trimmed by whoever passes with oil to spare.', sprite: 'street_lamp', blocks: true, actions: [] },
  { id: 'town_bench', name: 'Bench', examine: 'Slatted oak on iron ends, warm from the last person who sat here.', sprite: 'town_bench', blocks: true, actions: [] },
  { id: 'cart_goods', name: 'Cart', examine: "A carrier's cart, half unloaded. Someone will be back for it.", sprite: 'cart_goods', blocks: true, actions: [] },
  { id: 'cart_hay', name: 'Hay cart', examine: 'Piled high with hay, and shedding it everywhere.', sprite: 'cart_hay', blocks: true, actions: [] },
  { id: 'hitching_rail', name: 'Hitching rail', examine: 'Rubbed smooth by a thousand reins.', sprite: 'hitching_rail', blocks: true, actions: [] },
  { id: 'trough', name: 'Water trough', examine: 'Cold water for horses, dogs and the occasional sweaty traveller.', sprite: 'trough', blocks: true, actions: [] },
  { id: 'sacks', name: 'Sacks', examine: 'Flour and grain, waiting for a cart.', sprite: 'sacks', blocks: true, actions: [] },
  { id: 'firewood', name: 'Firewood', examine: 'Split and stacked for winter.', sprite: 'firewood', blocks: true, actions: [] },
  { id: 'litter', name: 'Litter', examine: "Scraps of the day's business.", sprite: 'litter', blocks: false, flat: true, actions: [] },
  { id: 'straw', name: 'Straw', examine: 'Trodden in by hooves and cartwheels.', sprite: 'straw', blocks: false, flat: true, actions: [] },
  { id: 'hollyhock', name: 'Hollyhocks', examine: 'Taller than you, and proud of it.', sprite: 'hollyhock', blocks: true, actions: [] },
  { id: 'lavender', name: 'Lavender', examine: 'Bees love it. So does your nose.', sprite: 'lavender', blocks: false, actions: [] },
  { id: 'rose_bush', name: 'Rose bush', examine: 'Lovely, and thorny about it.', sprite: 'rose_bush', blocks: true, actions: [] },
  { id: 'planter', name: 'Planter', examine: 'Half a barrel, full of flowers.', sprite: 'planter', blocks: true, actions: [] },
  { id: 'cherry_tree', name: 'Cherry tree', examine: 'In blossom, and dropping petals on everyone.', sprite: 'cherry_tree', blocks: true, actions: [] },
  { id: 'field_gate', name: 'Gate', examine: 'Propped open. Shut it behind you, says the sign. Nobody does.', sprite: 'field_gate', blocks: false, actions: [] },
  { id: 'garden_gate', name: 'Garden gate', examine: 'It squeaks.', sprite: 'garden_gate', blocks: false, actions: [] },
  { id: 'gate_pier', name: 'Gate pier', examine: 'A squared stone pier with a lantern bracket. The town wall leans on it.', sprite: 'gate_pier', blocks: true, actions: [] },
  { id: 'cairn', name: 'Cairn', examine: 'Stones piled by walkers, one each. From up here you can see both towns and the sea.', sprite: 'cairn', blocks: true, actions: [] },
  { id: 'willow', name: 'Weeping willow', examine: 'It trails its fingers in the water.', sprite: 'willow', blocks: true, actions: [] },
  // Plants by habitat (docs/10 §3): small ones are walkable patches drawn centred, the rest block.
  { id: 'poppies', name: 'Poppies', examine: 'A red corner of the meadow, nodding in the wind.', sprite: 'poppies', blocks: false, actions: [], flat: true, centre: true },
  { id: 'daisies', name: 'Daisies', examine: 'Enough for a chain, and a crown besides.', sprite: 'daisies', blocks: false, actions: [], flat: true, centre: true },
  { id: 'buttercups', name: 'Buttercups', examine: 'Hold one under your chin: you like butter.', sprite: 'buttercups', blocks: false, actions: [], flat: true, centre: true },
  { id: 'cornflowers', name: 'Cornflowers', examine: 'A blue you only ever see in a field.', sprite: 'cornflowers', blocks: false, actions: [], flat: true, centre: true },
  { id: 'clover', name: 'Clover', examine: 'Three leaves each. You check anyway.', sprite: 'clover', blocks: false, actions: [], flat: true, centre: true },
  { id: 'willowherb', name: 'Rosebay willowherb', examine: 'Pink spires in the clearings. Fireweed, some call it.', sprite: 'willowherb', blocks: false, actions: [], flat: true, centre: true },
  { id: 'thistles', name: 'Thistles', examine: 'Purple crowns on a fistful of prickles.', sprite: 'thistles', blocks: false, actions: [], flat: true, centre: true },
  { id: 'nettles', name: 'Nettles', examine: 'You know better than to brush past them.', sprite: 'nettles', blocks: false, actions: [], flat: true, centre: true },
  { id: 'ferns', name: 'Ferns', examine: 'Fronds unrolling in the green shade.', sprite: 'ferns', blocks: false, actions: [], flat: true, centre: true },
  { id: 'bluebells', name: 'Bluebells', examine: 'A blue haze under the trees, sweet to smell.', sprite: 'bluebells', blocks: false, actions: [], flat: true, centre: true },
  { id: 'irises', name: 'Yellow flags', examine: 'Wild irises, standing up to their knees in the wet.', sprite: 'irises', blocks: false, actions: [], flat: true, centre: true },
  { id: 'lilies', name: 'Water lilies', examine: 'Pads like green plates, and a flower or two on top.', sprite: 'lilies', blocks: false, actions: [], flat: true, centre: true },
  { id: 'marram', name: 'Marram grass', examine: 'Stiff grass that holds the dunes together.', sprite: 'marram', blocks: false, actions: [], flat: true, centre: true },
  { id: 'thrift', name: 'Sea thrift', examine: 'Pink pompoms in a cushion, happy in the salt wind.', sprite: 'thrift', blocks: false, actions: [], flat: true, centre: true },
  { id: 'sea_lavender', name: 'Sea lavender', examine: 'A lilac haze over the salt marsh.', sprite: 'sea_lavender', blocks: false, actions: [], flat: true, centre: true },
  { id: 'shells', name: 'Shells', examine: 'Washed up by the tide and left for you.', sprite: 'shells', blocks: false, actions: [], flat: true, centre: true },
  { id: 'driftwood', name: 'Driftwood', examine: 'Bleached silver by the sea. Who knows where it grew.', sprite: 'driftwood', blocks: false, actions: [], flat: true, centre: true },
  { id: 'alder', name: 'Alder', examine: 'It likes its feet wet, and its little cones hang on all winter.', sprite: 'alder', blocks: true, actions: [] },
  { id: 'hazel', name: 'Hazel', examine: 'Cut back long ago, it grew a dozen stems instead of one.', sprite: 'hazel', blocks: true, actions: [] },
  { id: 'hawthorn', name: 'Hawthorn', examine: 'Frothing with blossom. Mind the thorns.', sprite: 'hawthorn', blocks: true, actions: [] },
  { id: 'elder', name: 'Elder', examine: 'Flat plates of cream flowers, smelling of summer.', sprite: 'elder', blocks: true, actions: [] },
  { id: 'old_stump', name: 'Old stump', examine: 'Gone soft and mossy, with fungus climbing its side.', sprite: 'old_stump', blocks: true, actions: [] },
  { id: 'elder_stump', name: 'Elder Stump', examine: 'A great, moss-covered stump, older than the paths through these woods.', sprite: 'elder_stump', blocks: true, actions: ['Listen'], wide: 2 },
  { id: 'elder_stump_part', name: 'Elder Stump', examine: 'A great, moss-covered stump, older than the paths through these woods.', sprite: '', blocks: true, actions: ['Listen'] },
  { id: 'singing_stone', name: 'Singing stone', examine: 'A weathered standing stone. The wind hums through a narrow cleft.', sprite: 'singing_stone', blocks: true, actions: ['Listen'] },
  { id: 'warren_entrance', name: 'Goblin Warren', examine: 'A low cave mouth ringed with bones and daubed with red hands. Goblins live here.', sprite: 'cave_mouth', blocks: true, actions: ['Enter'], wide: 2 },
  { id: 'warren_entrance_part', name: 'Goblin Warren', examine: 'A low cave mouth ringed with bones and daubed with red hands. Goblins live here.', sprite: '', blocks: true, actions: ['Enter'] },
  { id: 'alarm_gong', name: 'Alarm gong', examine: 'A bronze disc on a bone frame. A goblin who sees you will ring it, and the whole Warren will come.', sprite: 'alarm_gong', blocks: true, actions: ['Muffle'] },
  { id: 'alarm_gong_muffled', name: 'Muffled gong', examine: 'Rag packed round the rim. It only thuds now.', sprite: 'alarm_gong_muffled', blocks: true, actions: [] },
  { id: 'quarry_entrance', name: 'Old Quarry Depths', examine: 'The old quarry mouth, timbered long ago. Cold air breathes out of it.', sprite: 'cave_mouth', blocks: true, actions: ['Enter'], wide: 2 },
  { id: 'quarry_entrance_part', name: 'Old Quarry Depths', examine: 'The old quarry mouth, timbered long ago. Cold air breathes out of it.', sprite: '', blocks: true, actions: ['Enter'] },
  { id: 'clan_stone', name: 'Carved stone', examine: 'A smooth, standing stone, scratched all over with marks.', sprite: 'clan_stone', blocks: true, actions: ['Read'] },
  { id: 'cracked_floor', name: 'Cracked floor', examine: 'The stone sounds hollow under it. It may give way.', sprite: 'cracked_floor', blocks: false, flat: true, actions: ['Jump down'] },
  { id: 'quarry_rope', name: 'Rope ladder', examine: 'A knotted rope ladder, hung from the gallery above.', sprite: 'ladder', blocks: true, actions: ['Climb-up'] },
  { id: 'timber_prop', name: 'Pit prop', examine: 'A rotting post, holding up the roof. It is the only thing between you and the fall.', sprite: 'timber_prop', blocks: true, actions: ['Knock out'] },
  { id: 'timber_prop_down', name: 'Fallen prop', examine: 'A post lying where it was knocked.', sprite: 'timber_prop_down', blocks: false, flat: true, actions: [] },
  { id: 'rubble_wall', name: 'Fallen rubble', examine: 'A heap of old fall packs the passage. A shake from the roof might break it up.', sprite: 'rubble_wall', blocks: true, actions: [] },
  { id: 'rubble_clear', name: 'Scattered stone', examine: 'The fall has shaken the heap loose.', sprite: 'rubble_clear', blocks: false, flat: true, actions: [] },
  { id: 'deepforge_gate', name: 'Deepforge gate', examine: 'Iron doors, sealed with a great gold lock. Something older and hotter lies beyond, and it is shut. For now.', sprite: 'deepforge_gate', blocks: true, actions: ['Listen', 'Tap twice'], wide: 2 },
  { id: 'survey_post', name: 'Survey post', examine: 'A fresh-cut stake with a chalked cord and a Company tag.', sprite: 'survey_post', blocks: true, actions: ['Inspect'] },
  { id: 'deepforge_gate_part', name: 'Deepforge gate', examine: 'Iron doors, sealed with a great gold lock. Something older and hotter lies beyond, and it is shut. For now.', sprite: '', blocks: true, actions: ['Listen', 'Tap twice'] },
  rock('cobalt_rock', 'Cobalt rock', 'cobalt_ore', 40, 70),
  rock('deep_gem_rock', 'Deep gem vein', 'emerald', 60, 110),
  { id: 'hollow_entrance', name: 'Hollow entrance', examine: 'Tangled roots close the dark hollow. There is no way through. Something has pulled them tight, as if in a fist.', sprite: 'rooted_cave', blocks: true, actions: ['Cut roots'], wide: 2 },
  { id: 'hollow_entrance_part', name: 'Hollow entrance', examine: 'Tangled roots close the dark hollow.', sprite: '', blocks: true, actions: ['Cut roots'] },
  { id: 'woodland_waterfall', name: 'Waterfall', examine: 'Clear water tumbles from the spring into the woodland stream.', sprite: 'woodland_waterfall', blocks: true, onWater: true, actions: [] },
  { id: 'veg_bed', name: 'Vegetable bed', examine: 'Neat rows, weeded by someone who cares.', sprite: 'veg_bed', blocks: true, actions: [], wide: 2 },
  { id: 'veg_bed_part', name: 'Vegetable bed', examine: 'Neat rows, weeded by someone who cares.', sprite: '', blocks: true, actions: [] },
  { id: 'herb_pots', name: 'Herb pots', examine: 'Rosemary, mint and thyme, handy for the kitchen.', sprite: 'herb_pots', blocks: true, actions: [] },
  { id: 'climbing_rose', name: 'Climbing rose', examine: 'Trained up a trellis, and climbing on regardless.', sprite: 'climbing_rose', blocks: true, actions: [] },
  // Brindlewick
  { id: 'altar', name: 'Lantern altar', examine: 'The Lantern Order\'s altar. Offer bones here, or pray to restore Devotion points.', sprite: 'altar', blocks: true, actions: ['Offer bones', 'Pray'] },
  stall('baker_stall', "Baker's stall", 'Loaves, buns and honey cakes, all smelling wonderful.', 'baker', 5, 16,
    { main: [{ weight: 3, drop: { item: 'bread' } }, { weight: 1, drop: { item: 'cake' } }] }),
  stall('silk_stall', 'Silk stall', 'Bolts of silk in every colour of the sea and sky.', 'silk', 10, 24, { always: [{ item: 'silk' }] }),
  stall('spice_stall', 'Spice stall', 'Your nose tingles from three paces away.', 'spice', 15, 36, { always: [{ item: 'spice' }] }),
  stall('gem_stall', 'Gem stall', 'Rough stones that glint when the light finds them.', 'gems', 20, 54,
    { main: [{ weight: 6, drop: { item: 'sapphire' } }, { weight: 1, drop: { item: 'emerald' } }] }),
  { id: 'blighted_wheat', name: 'Grey wheat', examine: 'Wheat rotted grey from the root up.', sprite: 'wheat_blight', blocks: false, actions: ['Take-sample'] },
  {
    id: 'wheat', name: 'Wheat', examine: 'Golden and ready to pick.', sprite: 'wheat', blocks: false, actions: ['Pick'],
    resource: { skill: 'farming', tool: 'none', yields: [{ item: 'grain', level: 1, xp: 8 }], interval: 3, successLow: 0.7, successHigh: 1,
      depleteChance: 1, depletedAs: 'wheat_cut', respawnTicks: 60, verb: 'You start picking wheat.' },
  },
  { id: 'wheat_cut', name: 'Stubble', examine: 'Someone has picked this clean. It will grow back.', sprite: 'wheat_cut', blocks: false, actions: [] },
  { id: 'windmill', name: 'Windmill', examine: 'Its sails creak round and round. Miller Bess grinds the village\'s flour here.', sprite: 'windmill', blocks: true, actions: ['Grind'] },
  { id: 'tombstone', name: 'Tombstone', examine: 'The name has worn away.', sprite: 'tombstone', blocks: true, actions: [] },
  { id: 'sewer_grate', name: 'Sewer grate', examine: 'An iron grate over the town sewers. Something down there is squeaking.', sprite: 'sewer_grate', blocks: false, flat: true, actions: ['Climb-down'] },
  { id: 'gate_closed', name: 'Gate', examine: 'Barred shut. The militia guard it.', sprite: 'gate', blocks: true, actions: [] },
  { id: 'well', name: 'Well', examine: 'Deep, cold and full of wishes.', sprite: 'well', blocks: true, actions: [] },
  // The Brindlewick Sewers
  { id: 'ladder_goose', name: 'Ladder', examine: 'Up to the Gilded Goose, and the smell of supper.', sprite: 'ladder', blocks: true, actions: ['Climb-up'] },
  { id: 'sewer_ladder', name: 'Rusty rungs', examine: 'Iron rungs up to the grate by the graveyard.', sprite: 'sewer_ladder', blocks: true, actions: ['Climb-up'] },
  { id: 'sewer_water', name: 'Sewer water', examine: 'Brown, slow and best not thought about.', sprite: 'sewer_water', blocks: true, flat: true, actions: [] },
  {
    id: 'sewer_pipe', name: 'Narrow pipe', examine: 'An old overflow pipe through the wall. A tight squeeze, but it goes through.', sprite: 'sewer_pipe',
    blocks: true, actions: ['Squeeze-through'], agility: { level: 5, xp: 15, text: 'You wriggle through the pipe on your elbows and drop out the other side.' },
  },
  { id: 'valve', name: 'Valve wheel', examine: 'A big iron wheel. A chain runs from it to the sluice gates.', sprite: 'valve', blocks: true, actions: ['Turn'] },
  { id: 'sluice', name: 'Sluice gate', examine: 'An iron gate across the tunnel. A chain runs back to a valve somewhere.', sprite: 'sluice', blocks: true, actions: [] },
  { id: 'sluice_open', name: 'Raised sluice gate', examine: 'Wound up out of the way, dripping.', sprite: 'sluice_open', blocks: false, flat: true, actions: [] },
  { id: 'junk_throne', name: 'Junk throne', examine: 'Spoons, buckles, a teapot and a lot of string. Fit for a king, if the king is a rat.', sprite: 'junk_throne', blocks: true, actions: ['Search'] },
  { id: 'bone_pile', name: 'Bones', examine: 'Fish bones, chicken bones, and better not to ask.', sprite: 'bone_pile', blocks: true, actions: [] },
  // ─── S10 town quests ───
  // Wick and Wax: Corra's candle bench and the harbour's signal posts
  { id: 'candle_bench', name: 'Candle bench', examine: "Corra's bench: a wax pot, wick spools and a row of moulds. Use wax and a wick here.", sprite: 'candle_bench', blocks: true, actions: ['Make-candles'] },
  ...signalPosts(),
  // Lamp Roads: the old lamp road along the north of the outskirts, and its broken crossing
  { id: 'old_lamp', name: 'Old road lamp', examine: 'A lamp post from the old coast road, its glass cracked and its wick long dry.', sprite: 'old_lamp', blocks: true, actions: [] },
  { id: 'old_lamp_lit', name: 'Old road lamp', examine: 'Burning again, for the first time in years.', sprite: 'old_lamp_lit', blocks: true, actions: [] },
  {
    id: 'lamp_road_stones', name: 'Old crossing stones', examine: 'Where the old road\'s bridge stood, only its footings are left. Someone nimble could hop them.', sprite: 'stepping_stones',
    blocks: true, onWater: true, actions: ['Cross'], agility: { level: 10, xp: 30, text: 'You hop from footing to footing across Gull Water.' },
  },
  // Weeds and Wonders: six herb patches, three of them decoys
  herb('sweet_cicely_patch', 'Lacy herb', 'Fern-like leaves and flat white flowers. It smells of aniseed.', 'sweet_cicely'),
  herb('hemlock_patch', 'Lacy herb', 'Fern-like leaves and flat white flowers. The stem is blotched purple, and it smells of mice.', 'hemlock'),
  herb('feverfew_patch', 'Daisy-flowered herb', 'Little white daisies, bitter-smelling, leaning on a gravestone.', 'feverfew'),
  herb('chamomile_patch', 'Daisy-flowered herb', 'Little white daisies. They smell of apples.', 'chamomile'),
  herb('comfrey_patch', 'Bell-flowered herb', 'Soft, hairy leaves and purple bells, its roots in the river mud.', 'comfrey'),
  herb('foxglove_patch', 'Bell-flowered herb', 'Tall spires of speckled pink bells, well away from the water.', 'foxglove'),
  // Harvest Give: the sheaf that bows, tied or not
  { id: 'bowed_wheat', name: 'Bowed wheat', examine: 'One sheaf of wheat leans hard to the west, towards the town, though there is no wind.', sprite: 'wheat_bowed', blocks: false, actions: ['Look'] },
  { id: 'sheaf_given', name: 'Given sheaf', examine: 'Left standing, tied with red, for the field.', sprite: 'sheaf_given', blocks: false, actions: ['Say-words'] },
  // Spellbound, What Grisk Ate
  { id: 'scorched_slate', name: 'Scorched slate', examine: 'A slate scorched black in the middle. Three strokes are carved round the scorch mark.', sprite: 'scorched_slate', blocks: true, actions: ['Read'] },
  { id: 'contract_board', name: 'Contract board', examine: 'The militia\'s board of pest contracts. Most of the notices are about rats.', sprite: 'contract_board', blocks: true, actions: ['Read'] },
  { id: 'gravestone', name: 'Gravestone', examine: 'Your belongings rest here. Hurry.', sprite: 'gravestone', blocks: true, actions: ['Loot'] },
];

/** A herb patch for Wynne's herb walk: picked like any herb bush, each with its own herb. */
function herb(id: string, name: string, examine: string, item: string): ObjectDef {
  return {
    id, name, examine, sprite: 'herb_bush', blocks: true, actions: ['Forage'], secret: true,
    resource: { skill: 'foraging', tool: 'none', yields: [{ item, level: 1, xp: 10 }], interval: 3, successLow: 0.6, successHigh: 1,
      depleteChance: 0.5, depletedAs: 'bush_empty', respawnTicks: 30, verb: 'You search the patch.' },
  };
}

function signalPosts(): ObjectDef[] {
  const out: ObjectDef[] = [];
  for (const p of SIGNAL_POSTS) {
    out.push({ id: `signal_${p.id}`, name: p.name, examine: `${p.examine} Its lantern box is empty.`, sprite: 'signal_post', blocks: true, actions: ['Look'] });
    for (const c of SIGNAL_COLOURS) out.push({ id: `signal_${p.id}_${c}`, name: p.name, examine: `${p.examine} A ${c} candle burns in its lantern box.`, sprite: `signal_${c}`, blocks: true, actions: ['Take-candle'] });
  }
  return out;
}

/**
 * Scenery that grew together, as one image (`gatherClutter`, mainland.ts): clumps of long grass (g),
 * pebbles (p) and toadstools (m), and boulders, shrubs, reeds and logs with them round their foot.
 */
function clumps(): ObjectDef[] {
  const out: ObjectDef[] = [];
  const named: Record<string, [string, string]> = {
    g: ['Long grass', 'Grass that nobody has cut in years.'],
    p: ['Pebbles', 'Smooth stones scattered in the grass.'],
    m: ['Toadstools', 'A whole crop of them. Pretty, and almost certainly poisonous.'],
  };
  for (const k of ['g', 'p', 'm', 'gp', 'gm', 'pm', 'gpm']) {
    const [name, examine] = named[k] ?? ['Undergrowth', 'Long grass, stones and toadstools, left to themselves.'];
    out.push({ id: `clump_${k}`, name, examine, sprite: `clump_${k}`, blocks: false, actions: [], flat: true, centre: true });
    for (const base of ['boulder', 'shrub', 'reeds', 'fallen_log']) {
      const b = defs.find((d) => d.id === base)!;
      out.push({ ...b, id: `${base}+${k}`, sprite: `${base}+${k}` });
    }
  }
  return out;
}
defs.push(...clumps());

/** Two-tile furniture: one image instead of two pieces side by side (docs/11 §1.3). */
for (const base of ['pew', 'back_bar', 'shelf_goods', 'table', 'bench', 'town_bench', 'hitching_rail', 'cart_goods', 'cart_hay']) {
  const b = defs.find((d) => d.id === base)!;
  defs.push({ ...b, id: `${base}_long`, sprite: `${base}_long`, wide: 2 }, { ...b, id: `${base}_long_part`, sprite: '' });
}

// Objects added by region packs (`regions/<id>/map/objects-*.ts` exporting `*_OBJECTS`).
defs.push(...discoverLists<ObjectDef>(import.meta.glob('./regions/*/map/objects-*.ts', { eager: true }), '_OBJECTS'));

export const OBJECTS: Record<string, ObjectDef> = Object.fromEntries(defs.map((d) => [d.id, d]));

export interface CookDef { raw: string; cooked: string; level: number; xp: number; stopBurn: number }
export const COOKING: CookDef[] = [
  { raw: 'raw_shrimp', cooked: 'shrimp', level: 1, xp: 30, stopBurn: 25 },
  { raw: 'raw_sardine', cooked: 'sardine', level: 1, xp: 40, stopBurn: 30 },
  { raw: 'raw_chicken', cooked: 'cooked_chicken', level: 1, xp: 30, stopBurn: 25 },
  { raw: 'raw_herring', cooked: 'herring', level: 10, xp: 50, stopBurn: 40 },
  { raw: 'raw_trout', cooked: 'trout', level: 20, xp: 70, stopBurn: 50 },
  { raw: 'raw_beef', cooked: 'cooked_beef', level: 1, xp: 30, stopBurn: 25 },
  { raw: 'raw_salmon', cooked: 'salmon', level: 30, xp: 90, stopBurn: 58 },
  { raw: 'egg', cooked: 'fried_egg', level: 3, xp: 25, stopBurn: 28 },
  { raw: 'raw_pie', cooked: 'meat_pie', level: 5, xp: 60, stopBurn: 38 },
  { raw: 'raw_lobster', cooked: 'lobster', level: 40, xp: 120, stopBurn: 70 },
];
