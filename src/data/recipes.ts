import type { Skill } from '../game/skills';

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
  station?: 'furnace' | 'anvil' | 'tanning_rack' | 'windmill';
  /** Make up to this many at once (arrows: 15 per action). */
  batch?: number;
  /** Ticks per make. */
  ticks: number;
  verb: string;
}

export const RECIPES: Recipe[] = [
  // Smelting
  { id: 'bronze_bar', label: 'Bronze bar', skill: 'smithing', level: 1, xp: 6, inputs: { copper_ore: 1, tin_ore: 1 }, output: 'bronze_bar', qty: 1,
    station: 'furnace', ticks: 4, verb: 'You smelt the copper and tin together into a bronze bar.' },
  // Smithing (needs a hammer)
  { id: 'bronze_dagger', label: 'Bronze dagger', skill: 'smithing', level: 1, xp: 12, inputs: { bronze_bar: 1 }, output: 'bronze_dagger', qty: 1,
    tool: 'hammer', station: 'anvil', ticks: 4, verb: 'You hammer the bar into a dagger.' },
  { id: 'bronze_arrowtips', label: 'Bronze arrowtips (15)', skill: 'smithing', level: 1, xp: 12, inputs: { bronze_bar: 1 }, output: 'bronze_arrowtips', qty: 15,
    tool: 'hammer', station: 'anvil', ticks: 4, verb: 'You hammer out a handful of arrowtips.' },
  { id: 'bronze_axe', label: 'Bronze axe', skill: 'smithing', level: 2, xp: 12, inputs: { bronze_bar: 1 }, output: 'bronze_axe', qty: 1,
    tool: 'hammer', station: 'anvil', ticks: 4, verb: 'You hammer the bar into an axe head.' },
  { id: 'bronze_helm', label: 'Bronze helm', skill: 'smithing', level: 3, xp: 12, inputs: { bronze_bar: 1 }, output: 'bronze_helm', qty: 1,
    tool: 'hammer', station: 'anvil', ticks: 4, verb: 'You hammer the bar into a helm.' },
  { id: 'bronze_sword', label: 'Bronze sword', skill: 'smithing', level: 4, xp: 25, inputs: { bronze_bar: 2 }, output: 'bronze_sword', qty: 1,
    tool: 'hammer', station: 'anvil', ticks: 4, verb: 'You hammer two bars into a sword.' },
  { id: 'bronze_platelegs', label: 'Bronze platelegs', skill: 'smithing', level: 8, xp: 37, inputs: { bronze_bar: 3 }, output: 'bronze_platelegs', qty: 1,
    tool: 'hammer', station: 'anvil', ticks: 5, verb: 'You hammer three bars into platelegs.' },
  { id: 'bronze_platebody', label: 'Bronze platebody', skill: 'smithing', level: 12, xp: 62, inputs: { bronze_bar: 5 }, output: 'bronze_platebody', qty: 1,
    tool: 'hammer', station: 'anvil', ticks: 5, verb: 'You hammer five bars into a platebody.' },
  // Fletching (knife on logs, then assemble arrows)
  { id: 'arrow_shaft', label: 'Arrow shafts (15)', skill: 'fletching', level: 1, xp: 5, inputs: { logs: 1 }, output: 'arrow_shaft', qty: 15,
    tool: 'knife', ticks: 3, verb: 'You carefully cut the logs into arrow shafts.' },
  { id: 'shortbow', label: 'Shortbow', skill: 'fletching', level: 1, xp: 10, inputs: { logs: 1 }, output: 'shortbow', qty: 1,
    tool: 'knife', ticks: 3, verb: 'You carve the logs into a shortbow and string it.' },
  { id: 'headless_arrow', label: 'Headless arrows', skill: 'fletching', level: 1, xp: 1, inputs: { arrow_shaft: 1, feather: 1 }, output: 'headless_arrow', qty: 1,
    batch: 15, ticks: 2, verb: 'You attach feathers to the shafts.' },
  { id: 'bronze_arrow', label: 'Bronze arrows', skill: 'fletching', level: 1, xp: 1.3, inputs: { headless_arrow: 1, bronze_arrowtips: 1 }, output: 'bronze_arrow', qty: 1,
    batch: 15, ticks: 2, verb: 'You fit the arrowtips to the arrows.' },
  // Crafting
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
  { id: 'leather_boots', label: 'Leather boots', skill: 'crafting', level: 5, xp: 16, inputs: { leather: 1 }, output: 'leather_boots', qty: 1,
    tool: 'needle', ticks: 3, verb: 'You stitch a pair of leather boots.' },
  { id: 'leather_cowl', label: 'Leather cowl', skill: 'crafting', level: 9, xp: 18, inputs: { leather: 1 }, output: 'leather_cowl', qty: 1,
    tool: 'needle', ticks: 3, verb: 'You stitch a leather cowl.' },
  { id: 'leather_body', label: 'Leather body', skill: 'crafting', level: 14, xp: 25, inputs: { leather: 2 }, output: 'leather_body', qty: 1,
    tool: 'needle', ticks: 4, verb: 'You stitch a leather body.' },
];

export const RECIPE: Record<string, Recipe> = Object.fromEntries(RECIPES.map((r) => [r.id, r]));

/** Recipes that use item `a` on item `b` (in either order), tools included. */
export function recipesForPair(a: string, b: string): Recipe[] {
  const uses = (r: Recipe, id: string) => r.tool === id || id in r.inputs;
  return RECIPES.filter((r) => !r.station && a !== b && uses(r, a) && uses(r, b));
}

export function recipesAt(station: Recipe['station']): Recipe[] {
  return RECIPES.filter((r) => r.station === station);
}
