import type { Skill } from '../game/skills';
import { discoverLists } from './registry';

/**
 * Everything made by hand: smelting at a furnace, smithing at an anvil, tanning on a rack, and
 * item-on-item work (knife on logs, feathers on shafts, needle on leather).
 */
export interface Recipe {
  id: string;
  label: string;
  skill: Skill;
  level: number;
  /** XP per item made. */
  xp: number;
  /** Consumed per item made. */
  inputs: Record<string, number>;
  output: string;
  /** Items produced per make. */
  qty: number;
  /** Needed in the inventory but not used up. */
  tool?: string;
  /** Object this is made at; none means use one item on another. */
  station?: 'furnace' | 'anvil' | 'tanning_rack' | 'windmill' | 'candle_bench';
  /** Make up to this many at once (arrows: 15 per action). */
  batch?: number;
  /** Ticks per make. */
  ticks: number;
  /** Chance of losing ingredients without output below this skill level. */
  failure?: { below: number; chance: number };
  /** Learned by finishing this quest (Bandages teaches bandage-making). */
  quest?: string;
  verb: string;
}

export const RECIPES: Recipe[] = [
  // Smelting
  { id: 'bronze_bar', label: 'Bronze bar', skill: 'smithing', level: 1, xp: 6, inputs: { copper_ore: 1, tin_ore: 1 }, output: 'bronze_bar', qty: 1,
    station: 'furnace', ticks: 4, verb: 'You smelt the copper and tin together into a bronze bar.' },
  { id: 'iron_bar', label: 'Iron bar', skill: 'smithing', level: 12, xp: 18, inputs: { iron_ore: 1 }, output: 'iron_bar', qty: 1,
    station: 'furnace', ticks: 4, failure: { below: 30, chance: 0.5 }, verb: 'You smelt the ore into an iron bar.' },
  { id: 'steel_bar', label: 'Steel bar', skill: 'smithing', level: 23, xp: 30, inputs: { iron_ore: 1, coal: 2 }, output: 'steel_bar', qty: 1,
    station: 'furnace', ticks: 4, verb: 'You smelt the iron and coal into a steel bar.' },
  { id: 'cobalt_bar', label: 'Cobalt bar', skill: 'smithing', level: 34, xp: 48, inputs: { cobalt_ore: 1, coal: 4 }, output: 'cobalt_bar', qty: 1,
    station: 'furnace', ticks: 4, verb: 'You smelt the cobalt and coal into a cobalt bar.' },
  // Smithing (needs a hammer)
  { id: 'bronze_dagger', label: 'Bronze dagger', skill: 'smithing', level: 1, xp: 12, inputs: { bronze_bar: 1 }, output: 'bronze_dagger', qty: 1,
    tool: 'hammer', station: 'anvil', ticks: 4, verb: 'You hammer the bar into a dagger.' },
  { id: 'bronze_arrowtips', label: 'Bronze arrowtips (15)', skill: 'smithing', level: 1, xp: 12, inputs: { bronze_bar: 1 }, output: 'bronze_arrowtips', qty: 15,
    tool: 'hammer', station: 'anvil', ticks: 4, verb: 'You hammer out a handful of arrowtips.' },
  { id: 'bronze_axe', label: 'Bronze axe', skill: 'smithing', level: 2, xp: 12, inputs: { bronze_bar: 1 }, output: 'bronze_axe', qty: 1,
    tool: 'hammer', station: 'anvil', ticks: 4, verb: 'You hammer the bar into an axe head.' },
  { id: 'bronze_flail', label: 'Bronze flail', skill: 'smithing', level: 2, xp: 14, inputs: { bronze_bar: 1, logs: 1 }, output: 'bronze_flail', qty: 1,
    tool: 'hammer', station: 'anvil', ticks: 4, verb: 'You stud a swingle with bronze and chain it to a handstaff.' },
  { id: 'bronze_helm', label: 'Bronze helm', skill: 'smithing', level: 3, xp: 12, inputs: { bronze_bar: 1 }, output: 'bronze_helm', qty: 1,
    tool: 'hammer', station: 'anvil', ticks: 4, verb: 'You hammer the bar into a helm.' },
  { id: 'bronze_sword', label: 'Bronze sword', skill: 'smithing', level: 4, xp: 25, inputs: { bronze_bar: 2 }, output: 'bronze_sword', qty: 1,
    tool: 'hammer', station: 'anvil', ticks: 4, verb: 'You hammer two bars into a sword.' },
  { id: 'bronze_falchion', label: 'Bronze falchion', skill: 'smithing', level: 5, xp: 25, inputs: { bronze_bar: 2 }, output: 'bronze_falchion', qty: 1,
    tool: 'hammer', station: 'anvil', ticks: 4, verb: 'You draw two bars out into a broad, heavy blade.' },
  { id: 'bronze_bill', label: 'Bronze bill', skill: 'smithing', level: 6, xp: 25, inputs: { bronze_bar: 2, logs: 1 }, output: 'bronze_bill', qty: 1,
    tool: 'hammer', station: 'anvil', ticks: 4, verb: 'You forge a hooked bill with a spike and fit it to a long haft.' },
  ...heavyWeapons('bronze', 1, 12),
  ...boltRecipe('bronze', 1, 12),
  { id: 'bronze_platelegs', label: 'Bronze platelegs', skill: 'smithing', level: 8, xp: 37, inputs: { bronze_bar: 3 }, output: 'bronze_platelegs', qty: 1,
    tool: 'hammer', station: 'anvil', ticks: 5, verb: 'You hammer three bars into platelegs.' },
  { id: 'bronze_platebody', label: 'Bronze platebody', skill: 'smithing', level: 12, xp: 62, inputs: { bronze_bar: 5 }, output: 'bronze_platebody', qty: 1,
    tool: 'hammer', station: 'anvil', ticks: 5, verb: 'You hammer five bars into a platebody.' },
  ...smithingTier('iron', 12, 18),
  ...smithingTier('steel', 23, 30),
  ...smithingTier('cobalt', 34, 48),
  // Fletching (knife on logs, then assemble arrows)
  { id: 'arrow_shaft', label: 'Arrow shafts (15)', skill: 'fletching', level: 1, xp: 5, inputs: { logs: 1 }, output: 'arrow_shaft', qty: 15,
    tool: 'knife', ticks: 3, verb: 'You carefully cut the logs into arrow shafts.' },
  { id: 'willow_shafts', label: 'Willow arrow shafts (30)', skill: 'fletching', level: 30, xp: 25, inputs: { willow_logs: 1 }, output: 'arrow_shaft', qty: 30,
    tool: 'knife', ticks: 3, verb: 'You cut the willow into arrow shafts.' },
  { id: 'shortbow', label: 'Shortbow', skill: 'fletching', level: 1, xp: 10, inputs: { logs: 1 }, output: 'shortbow', qty: 1,
    tool: 'knife', ticks: 3, verb: 'You carve the logs into a shortbow and string it.' },
  { id: 'oak_shortbow', label: 'Oak shortbow', skill: 'fletching', level: 15, xp: 30, inputs: { oak_logs: 1 }, output: 'oak_shortbow', qty: 1,
    tool: 'knife', ticks: 3, verb: 'You carve and string an oak shortbow.' },
  { id: 'willow_shortbow', label: 'Willow shortbow', skill: 'fletching', level: 30, xp: 55, inputs: { willow_logs: 1 }, output: 'willow_shortbow', qty: 1,
    tool: 'knife', ticks: 3, verb: 'You carve and string a willow shortbow.' },
  ...longbowRecipes(),
  ...crossbowRecipes(),
  { id: 'rowan_rod', label: 'Rowan rod', skill: 'fletching', level: 3, xp: 12, inputs: { logs: 1, redberries: 1 }, output: 'rowan_rod', qty: 1,
    tool: 'knife', ticks: 3, verb: 'You whittle a straight rod and bind a bead of berries to its tip, for luck.' },
  { id: 'ash_quarterstaff', label: 'Ash quarterstaff', skill: 'fletching', level: 5, xp: 16, inputs: { logs: 2 }, output: 'ash_quarterstaff', qty: 1,
    tool: 'knife', ticks: 3, verb: 'You trim and smooth a long, straight staff.' },
  { id: 'headless_arrow', label: 'Headless arrows', skill: 'fletching', level: 1, xp: 1, inputs: { arrow_shaft: 1, feather: 1 }, output: 'headless_arrow', qty: 1,
    batch: 15, ticks: 2, verb: 'You attach feathers to the shafts.' },
  { id: 'bronze_arrow', label: 'Bronze arrows', skill: 'fletching', level: 1, xp: 1.3, inputs: { headless_arrow: 1, bronze_arrowtips: 1 }, output: 'bronze_arrow', qty: 1,
    batch: 15, ticks: 2, verb: 'You fit the arrowtips to the arrows.' },
  { id: 'iron_arrow', label: 'Iron arrows', skill: 'fletching', level: 10, xp: 2, inputs: { headless_arrow: 1, iron_arrowtips: 1 }, output: 'iron_arrow', qty: 1,
    batch: 15, ticks: 2, verb: 'You fit iron tips to the arrows.' },
  { id: 'steel_arrow', label: 'Steel arrows', skill: 'fletching', level: 20, xp: 3, inputs: { headless_arrow: 1, steel_arrowtips: 1 }, output: 'steel_arrow', qty: 1,
    batch: 15, ticks: 2, verb: 'You fit steel tips to the arrows.' },
  { id: 'gale_glyph', label: 'Gale glyphs (2)', skill: 'inscription', level: 1, xp: 25, inputs: { slate_chip: 1 }, output: 'gale_glyph', qty: 2,
    tool: 'knife', ticks: 3, verb: 'You carve the sign of wind into the slate.' },
  { id: 'herbal_infusion', label: 'Herbal infusion', skill: 'alchemy', level: 1, xp: 25, inputs: { marrowleaf: 1, jug: 1 }, output: 'herbal_infusion', qty: 1,
    ticks: 3, verb: 'You steep marrowleaf in the jug.' },
  // Crafting
  { id: 'wooden_shield', label: 'Wooden shield', skill: 'crafting', level: 1, xp: 10, inputs: { plank: 1 }, output: 'wooden_shield', qty: 1,
    tool: 'hammer', ticks: 3, verb: 'You shape the plank into a wooden shield.' },
  { id: 'hunter_snare', label: 'Hunter’s snare', skill: 'crafting', level: 8, xp: 18, inputs: { logs: 1, thread: 2 }, output: 'hunter_snare', qty: 1,
    quest: 'tracks_in_the_moss', ticks: 3, verb: 'You fashion a reusable snare from a bent stick and cord.' },
  { id: 'leather_hare', label: 'Leather (hare pelt)', skill: 'crafting', level: 1, xp: 4, inputs: { hare_pelt: 1 }, output: 'leather', qty: 1,
    station: 'tanning_rack', ticks: 3, verb: 'You tan the pelt into leather.' },
  { id: 'spider_thread', label: 'Spider-silk thread (6)', skill: 'crafting', level: 5, xp: 8, inputs: { spider_silk: 1 }, output: 'thread', qty: 6,
    tool: 'knife', ticks: 3, verb: 'You tease the spider silk into strong thread.' },
  { id: 'leather', label: 'Leather', skill: 'crafting', level: 1, xp: 3, inputs: { goat_hide: 1 }, output: 'leather', qty: 1,
    station: 'tanning_rack', ticks: 3, verb: 'You scrape and tan the hide into leather.' },
  { id: 'leather_cow', label: 'Leather (cowhide)', skill: 'crafting', level: 1, xp: 4, inputs: { cowhide: 1 }, output: 'leather', qty: 1,
    station: 'tanning_rack', ticks: 3, verb: 'You scrape and tan the cowhide into leather.' },
  // Baking (Flour Power): grain is ground at the windmill, then the pie is baked on a range.
  { id: 'flour', label: 'Flour', skill: 'cooking', level: 1, xp: 2, inputs: { grain: 1 }, output: 'flour', qty: 1,
    station: 'windmill', ticks: 2, verb: 'The millstones grind your grain into flour.' },
  { id: 'raw_pie', label: 'Uncooked pie', skill: 'cooking', level: 1, xp: 8, inputs: { flour: 1, raw_beef: 1 }, output: 'raw_pie', qty: 1,
    ticks: 2, verb: 'You wrap the beef in a flour crust.' },
  { id: 'leather_gloves', label: 'Leather gloves', skill: 'crafting', level: 1, xp: 14, inputs: { leather: 1 }, output: 'leather_gloves', qty: 1,
    tool: 'needle', ticks: 3, verb: 'You stitch a pair of leather gloves.' },
  { id: 'sling', label: "Shepherd's sling", skill: 'crafting', level: 3, xp: 15, inputs: { leather: 1, thread: 2 }, output: 'sling', qty: 1,
    tool: 'needle', ticks: 3, verb: 'You stitch a leather pouch and plait two cords to it.' },
  { id: 'leather_boots', label: 'Leather boots', skill: 'crafting', level: 5, xp: 16, inputs: { leather: 1 }, output: 'leather_boots', qty: 1,
    tool: 'needle', ticks: 3, verb: 'You stitch a pair of leather boots.' },
  { id: 'leather_cowl', label: 'Leather cowl', skill: 'crafting', level: 9, xp: 18, inputs: { leather: 1 }, output: 'leather_cowl', qty: 1,
    tool: 'needle', ticks: 3, verb: 'You stitch a leather cowl.' },
  { id: 'leather_body', label: 'Leather body', skill: 'crafting', level: 14, xp: 25, inputs: { leather: 2 }, output: 'leather_body', qty: 1,
    tool: 'needle', ticks: 4, verb: 'You stitch a leather body.' },
  // Candles at Corra's bench (Wick and Wax): the wax and the wick decide the colour of the flame.
  ...candle('red_candle', 'Tallow, plain wick', 'tallow', 'wick', 'You dip a plain wick in tallow, again and again.'),
  ...candle('white_candle', 'Beeswax, plain wick', 'beeswax', 'wick', 'You dip a plain wick in beeswax, again and again.'),
  ...candle('green_candle', 'Beeswax, salted wick', 'beeswax', 'salted_wick', 'You dip a salted wick in beeswax, again and again.'),
  ...candle('sputter_candle', 'Tallow, salted wick', 'tallow', 'salted_wick', 'You dip a salted wick in tallow. It spits at you.'),
  // Hesper's mould (Hesper's Candle): only one filling makes her candle.
  ...mould('hesper_candle', '3 beeswax, 1 tallow, salted wick', { beeswax: 3, tallow: 1, salted_wick: 1 }),
  ...mould('lumpy_candle', '3 tallow, 1 beeswax, salted wick', { tallow: 3, beeswax: 1, salted_wick: 1 }, 'lumpy_a'),
  ...mould('lumpy_candle', '3 beeswax, 1 tallow, plain wick', { beeswax: 3, tallow: 1, wick: 1 }, 'lumpy_b'),
  ...mould('lumpy_candle', '4 beeswax, salted wick', { beeswax: 4, salted_wick: 1 }, 'lumpy_c'),
  // Bandages (taught by Bandages)
  { id: 'bandage', label: 'Bandages (2)', skill: 'crafting', level: 1, xp: 4, inputs: { linen: 1 }, output: 'bandage', qty: 2,
    tool: 'knife', ticks: 2, verb: 'You cut the linen into strips and roll them.', quest: 'bandages' },
  { id: 'comfrey_bandage', label: 'Comfrey bandage', skill: 'crafting', level: 5, xp: 10, inputs: { bandage: 1, comfrey: 1 }, output: 'comfrey_bandage', qty: 1,
    ticks: 2, verb: 'You pack comfrey leaf into the bandage.', quest: 'bandages' },
];

// Recipes added by region packs (`regions/<id>/items/recipes-*.ts` exporting `*_RECIPES`).
RECIPES.push(...discoverLists<Recipe>(import.meta.glob('./regions/*/items/recipes-*.ts', { eager: true }), '_RECIPES'));

function smithingTier(mat: 'iron' | 'steel' | 'cobalt', level: number, xp: number): Recipe[] {
  const bar = `${mat}_bar`;
  const pieces: [string, number, number, boolean][] = [
    ['dagger', 0, 1, false], ['flail', 1, 1, true], ['helm', 2, 1, false],
    ['sword', 3, 2, false], ['falchion', 4, 2, false], ['bill', 5, 2, true],
    ['platelegs', 7, 3, false], ['platebody', 11, 5, false],
  ];
  const recipes: Recipe[] = pieces.map(([kind, offset, bars, haft]) => ({
    id: `${mat}_${kind}`, label: `${mat[0].toUpperCase()}${mat.slice(1)} ${kind}`, skill: 'smithing',
    level: level + offset, xp: xp * bars, inputs: { [bar]: bars, ...(haft ? { logs: 1 } : {}) },
    output: `${mat}_${kind}`, qty: 1, tool: 'hammer', station: 'anvil', ticks: bars > 2 ? 5 : 4,
    verb: `You forge a ${mat} ${kind}.`,
  }));
  recipes.push(...heavyWeapons(mat, level, xp), ...boltRecipe(mat, level, xp));
  if (mat !== 'cobalt') recipes.push({
    id: `${mat}_arrowtips`, label: `${mat[0].toUpperCase()}${mat.slice(1)} arrowtips (15)`,
    skill: 'smithing', level, xp, inputs: { [bar]: 1 }, output: `${mat}_arrowtips`, qty: 15,
    tool: 'hammer', station: 'anvil', ticks: 4, verb: `You hammer out ${mat} arrowtips.`,
  });
  return recipes;
}

function heavyWeapons(mat: 'bronze' | 'iron' | 'steel' | 'cobalt', level: number, xp: number): Recipe[] {
  return (['warhammer', 'poleaxe'] as const).map((kind, i) => ({
    id: `${mat}_${kind}`, label: `${mat[0].toUpperCase()}${mat.slice(1)} ${kind}`, skill: 'smithing',
    level: level + 6 + i, xp: xp * 3, inputs: { [`${mat}_bar`]: 3, logs: 1 },
    output: `${mat}_${kind}`, qty: 1, tool: 'hammer', station: 'anvil', ticks: 5,
    verb: `You forge a ${mat} ${kind} and fit its haft.`,
  }));
}

function boltRecipe(mat: 'bronze' | 'iron' | 'steel' | 'cobalt', level: number, xp: number): Recipe[] {
  return [{ id: `${mat}_bolt`, label: `${mat[0].toUpperCase()}${mat.slice(1)} bolts (15)`,
    skill: 'smithing', level, xp, inputs: { [`${mat}_bar`]: 1 }, output: `${mat}_bolt`, qty: 15,
    tool: 'hammer', station: 'anvil', ticks: 4, verb: `You forge a handful of ${mat} bolts.` }];
}

function longbowRecipes(): Recipe[] {
  return ([['longbow', 'logs', 10, 20], ['oak_longbow', 'oak_logs', 20, 45],
    ['willow_longbow', 'willow_logs', 35, 75]] as const).map(([id, wood, level, xp]) => ({
    id, label: id.replaceAll('_', ' '), skill: 'fletching', level, xp, inputs: { [wood]: 2 },
    output: id, qty: 1, tool: 'knife', ticks: 4, verb: 'You carve and string a longbow.',
  }));
}

function crossbowRecipes(): Recipe[] {
  return ([['bronze', 5, 20], ['iron', 15, 35], ['steel', 25, 55], ['cobalt', 35, 80]] as const)
    .map(([mat, level, xp]) => ({
      id: `${mat}_crossbow`, label: `${mat[0].toUpperCase()}${mat.slice(1)} crossbow`, skill: 'fletching',
      level, xp, inputs: { logs: 1, [`${mat}_bar`]: 1 }, output: `${mat}_crossbow`, qty: 1,
      tool: 'knife', ticks: 4, verb: `You fit a ${mat} bow to a carved stock.`,
    }));
}

function candle(output: string, label: string, wax: string, wick: string, verb: string): Recipe[] {
  return [{ id: output, label, skill: 'crafting', level: 1, xp: 8, inputs: { [wax]: 1, [wick]: 1 }, output, qty: 1, station: 'candle_bench', ticks: 3, verb }];
}

function mould(output: string, label: string, inputs: Record<string, number>, id = output): Recipe[] {
  return [{ id, label: `Mould: ${label}`, skill: 'crafting', level: 1, xp: 12, inputs, output, qty: 1, tool: 'hesper_mould', station: 'candle_bench', ticks: 4,
    verb: 'You layer the wax into Hesper\'s mould and let it set.' }];
}

export const RECIPE: Record<string, Recipe> = Object.fromEntries(RECIPES.map((r) => [r.id, r]));

/** Recipes that use item `a` on item `b` (in either order), tools included. */
export function recipesForPair(a: string, b: string): Recipe[] {
  const uses = (r: Recipe, id: string) => r.tool === id || id in r.inputs;
  return RECIPES.filter((r) => !r.station && a !== b && uses(r, a) && uses(r, b));
}

export function recipesAt(station: Recipe['station']): Recipe[] {
  return RECIPES.filter((r) => r.station === station);
}
