import type { ItemCategory, ItemTrade } from './items';
import { discoverRecords } from './registry';

/**
 * NPC shops. Selling rules are in docs/08-mainland-phase1.md §7: general stores buy anything
 * tradeable for 40% of its value; specialists buy only their own categories, for 60%.
 */
export interface ShopDef {
  id: string;
  name: string;
  /** NPC who runs it (their Trade option opens it). */
  owner: string;
  /**
   * What the shop buys from the player: everything tradeable, or only items in some bank categories
   * or specialist trades (an empty list buys nothing).
   */
  buys: 'all' | (ItemCategory | ItemTrade)[];
  /** Share of an item's value the shop pays (before saturation). */
  buyRate: number;
  /** Markup on the shop's own stock: 1.3 = 130% of value. */
  sellRate: number;
  /** Normal stock. Bought-out items restock toward it; items the player sells drift back down to it. */
  stock: { item: string; qty: number }[];
}

export const SHOPS: Record<string, ShopDef> = {
  warren_trade: {
    id: 'warren_trade', name: "Nikk's Warren Post", owner: 'nikk', buys: ['bones'], buyRate: 3, sellRate: 1.2,
    stock: [{ item: 'trout', qty: 25 }, { item: 'iron_arrow', qty: 200 }, { item: 'steel_arrow', qty: 100 }, { item: 'iron_dagger', qty: 3 }],
  },
  kobold_trade: {
    id: 'kobold_trade', name: "Snik's Quarry Trade", owner: 'snik', buys: ['ore'], buyRate: 0.7, sellRate: 1.1,
    stock: [{ item: 'coal', qty: 30 }, { item: 'cobalt_ore', qty: 6 }, { item: 'silver_ore', qty: 10 }, { item: 'sapphire', qty: 3 }],
  },
  copperhill_ore: {
    id: 'copperhill_ore', name: "Deryn's Ore & Tools", owner: 'deryn', buys: ['ore'], buyRate: 0.6, sellRate: 1.5,
    stock: [
      { item: 'bronze_pickaxe', qty: 4 }, { item: 'iron_pickaxe', qty: 3 },
      { item: 'steel_pickaxe', qty: 2 }, { item: 'coal', qty: 20 },
    ],
  },
  ranger: {
    id: 'ranger', name: "Ilsa's Bowyer", owner: 'ranger_ilsa', buys: ['ranged'], buyRate: 0.6, sellRate: 1.2,
    stock: [
      { item: 'shortbow', qty: 3 }, { item: 'oak_shortbow', qty: 3 }, { item: 'willow_shortbow', qty: 2 },
      { item: 'feather', qty: 300 }, { item: 'bronze_arrow', qty: 200 }, { item: 'iron_arrow', qty: 150 },
      { item: 'steel_arrow', qty: 100 }, { item: 'iron_arrowtips', qty: 150 }, { item: 'steel_arrowtips', qty: 150 },
    ],
  },
  camp_axes: {
    id: 'camp_axes', name: "Woodcutters' camp", owner: 'camp_sawyer', buys: ['wood'], buyRate: 0.6, sellRate: 1.2,
    stock: [
      { item: 'bronze_axe', qty: 4 }, { item: 'iron_axe', qty: 3 }, { item: 'steel_axe', qty: 2 },
      { item: 'hammer', qty: 3 }, { item: 'iron_arrowtips', qty: 150 }, { item: 'steel_arrowtips', qty: 150 },
    ],
  },
  juno: {
    id: 'juno', name: "Juno's Pedlar Cart", owner: 'juno', buys: 'all', buyRate: 0.4, sellRate: 1.3,
    stock: [
      { item: 'bronze_axe', qty: 2 },
      { item: 'bronze_pickaxe', qty: 2 },
      { item: 'small_net', qty: 3 },
      { item: 'hammer', qty: 2 },
      { item: 'knife', qty: 2 },
      { item: 'needle', qty: 3 },
      { item: 'feather', qty: 300 },
      { item: 'shrimp', qty: 10 },
    ],
  },
  // The River Road
  thistledown: {
    id: 'thistledown', name: 'Thistledown Farm', owner: 'maud', buys: ['bakery'], buyRate: 0.6, sellRate: 1.1,
    stock: [
      { item: 'egg', qty: 20 },
      { item: 'milk', qty: 10 },
      { item: 'grain', qty: 15 },
    ],
  },
  // Gullwind Port
  marisol: {
    id: 'marisol', name: "Marisol's Fish Stall", owner: 'marisol', buys: ['fish'], buyRate: 0.6, sellRate: 1.2,
    stock: [
      { item: 'small_net', qty: 5 },
      { item: 'fishing_rod', qty: 5 },
      { item: 'fly_rod', qty: 3 },
      { item: 'fishing_bait', qty: 500 },
      { item: 'raw_shrimp', qty: 20 },
      { item: 'raw_sardine', qty: 10 },
    ],
  },
  chandler: {
    id: 'chandler', name: "Corra's Chandlery", owner: 'corra', buys: ['craft', 'silk', 'gems'], buyRate: 0.6, sellRate: 1.2,
    stock: [
      { item: 'needle', qty: 5 },
      { item: 'thread', qty: 200 },
      { item: 'knife', qty: 3 },
      { item: 'hammer', qty: 3 },
      { item: 'leather', qty: 10 },
      { item: 'feather', qty: 200 },
      { item: 'tallow', qty: 40 },
      { item: 'beeswax', qty: 40 },
      { item: 'wick', qty: 40 },
      { item: 'salted_wick', qty: 20 },
    ],
  },
  tavern: {
    id: 'tavern', name: 'The Salt & Lantern', owner: 'dunn', buys: [], buyRate: 0, sellRate: 1.3,
    stock: [
      { item: 'ale', qty: 30 },
      { item: 'shrimp', qty: 15 },
      { item: 'herring', qty: 10 },
      { item: 'trout', qty: 5 },
    ],
  },
  // Brindlewick
  general: {
    id: 'general', name: "Gus's General Store", owner: 'gus', buys: 'all', buyRate: 0.4, sellRate: 1.2,
    stock: [
      { item: 'bronze_axe', qty: 3 },
      { item: 'bronze_pickaxe', qty: 3 },
      { item: 'iron_pickaxe', qty: 3 },
      { item: 'steel_pickaxe', qty: 2 },
      { item: 'small_net', qty: 3 },
      { item: 'hammer', qty: 3 },
      { item: 'knife', qty: 3 },
      { item: 'needle', qty: 3 },
      { item: 'tinderbox', qty: 5 },
      { item: 'bucket', qty: 5 },
      { item: 'jug', qty: 5 },
      { item: 'linen', qty: 20 },
      { item: 'sling', qty: 2 },
      { item: 'ash_quarterstaff', qty: 2 },
      { item: 'sling_stones', qty: 300 },
      { item: 'bread', qty: 10 },
    ],
  },
  hobb: {
    id: 'hobb', name: "Hobb's Arms & Armour", owner: 'hobb', buys: ['metal'], buyRate: 0.6, sellRate: 1.3,
    stock: [
      { item: 'bronze_dagger', qty: 3 },
      { item: 'bronze_sword', qty: 3 },
      { item: 'bronze_flail', qty: 3 },
      { item: 'bronze_falchion', qty: 2 },
      { item: 'bronze_bill', qty: 2 },
      { item: 'bronze_helm', qty: 2 },
      { item: 'bronze_platebody', qty: 2 },
      { item: 'bronze_platelegs', qty: 2 },
      { item: 'iron_sword', qty: 2 },
      { item: 'iron_flail', qty: 2 },
      { item: 'iron_falchion', qty: 1 },
      { item: 'iron_bill', qty: 1 },
      { item: 'iron_shod_quarterstaff', qty: 1 },
      { item: 'iron_helm', qty: 2 },
      { item: 'iron_platebody', qty: 1 },
      { item: 'iron_platelegs', qty: 1 },
      { item: 'steel_helm', qty: 1 },
      { item: 'steel_platebody', qty: 1 },
      { item: 'steel_platelegs', qty: 1 },
    ],
  },
  // Tobiah's glyphs, opened from his dialogue once Spellbound is done.
  glyphs: {
    id: 'glyphs', name: "Tobiah's Glyphs", owner: 'tobiah', buys: [], buyRate: 0, sellRate: 1.3,
    stock: [{ item: 'gale_glyph', qty: 500 }, { item: 'tide_glyph', qty: 300 }, { item: 'stone_glyph', qty: 300 }, { item: 'ember_glyph', qty: 200 }],
  },
  baker: stallShop('baker', "Baker's stall", 'bakery', [{ item: 'bread', qty: 10 }, { item: 'cake', qty: 5 }]),
  silk: stallShop('silk', 'Silk stall', 'silk', [{ item: 'silk', qty: 8 }, { item: 'red_ribbon', qty: 10 }]),
  spice: stallShop('spice', 'Spice stall', 'spice', [{ item: 'spice', qty: 10 }]),
  gems: stallShop('gems', 'Gem stall', 'gems', [{ item: 'sapphire', qty: 3 }, { item: 'emerald', qty: 1 }]),
};

// Shops added by region packs (`regions/<id>/items/shops-*.ts` exporting `*_SHOPS`).
Object.assign(SHOPS, discoverRecords<ShopDef>(import.meta.glob('./regions/*/items/shops-*.ts', { eager: true }), '_SHOPS'));

/** A Brindlewick market stall: it buys and sells its own goods (60%), and its keeper shares its id. */
function stallShop(id: string, name: string, trade: ItemTrade, stock: ShopDef['stock']): ShopDef {
  return { id, name, owner: `${id}_keeper`, buys: [trade], buyRate: 0.6, sellRate: 1.25, stock };
}
