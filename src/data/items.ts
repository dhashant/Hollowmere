import type { Bonuses } from '../game/combat';
import type { Skill } from '../game/skills';

export const EQUIP_SLOTS = ['head', 'cape', 'neck', 'ammo', 'weapon', 'body', 'shield', 'legs', 'hands', 'feet', 'ring'] as const;
export type EquipSlot = (typeof EQUIP_SLOTS)[number];

/** How worn gear shows on the character sprite. */
export type ArmourStyle = 'plate' | 'leather' | 'robe' | 'plumed' | 'crowned' | 'horned';
export interface ArmourLook {
  color: string;
  /** Edging, plume and emblem colour (higher tiers). */
  trim?: string;
  /** Sparkle colour for rare gear. */
  glow?: string;
  style?: ArmourStyle;
}

export interface ItemDef {
  id: string;
  name: string;
  examine: string;
  /** Icon key resolved by render/icons.ts, e.g. "logs", "ore:copper", "sword:bronze". */
  icon: string;
  /** Base price in coins. Shops pay a share of it and sell at a markup (see game/shop.ts). */
  value: number;
  stackable?: boolean;
  /** False for quest items and rewards that can't be sold (default true). */
  tradeable?: boolean;
  /** Boss and raid uniques: shops pay only 10% of value, so the chase stays personal. */
  unique?: boolean;
  equip?: {
    slot: EquipSlot; reqs?: Partial<Record<Skill, number>>; bonuses: Partial<Bonuses>; speed?: number;
    /** Bows: attack range in tiles. They fire the arrows in the ammo slot. */
    range?: number;
    /** Needs both hands: can't be wielded with a shield (bows). */
    twoHanded?: boolean;
    /** Overrides the look derived from the icon's material (e.g. for boss uniques). */
    look?: Partial<ArmourLook>;
  };
  food?: { heals: number };
  tool?: { kind: 'axe' | 'pickaxe' | 'net'; power: number };
  offerXp?: number; // Devotion xp when offered at a shrine
}

const defs: ItemDef[] = [
  { id: 'coins', name: 'Coins', examine: 'Shiny and round.', icon: 'coins', value: 1, stackable: true, tradeable: false },
  { id: 'bones', name: 'Bones', examine: 'Someone had a bad day.', icon: 'bones', value: 2, offerXp: 5 },
  { id: 'feather', name: 'Feather', examine: 'Light as one.', icon: 'feather', value: 2, stackable: true },
  { id: 'rat_tail', name: 'Rat tail', examine: 'Long, pink and unpleasant.', icon: 'tail', value: 1 },

  { id: 'logs', name: 'Logs', examine: 'Freshly cut wood.', icon: 'logs:normal', value: 4 },
  { id: 'oak_logs', name: 'Oak logs', examine: 'Sturdy oak.', icon: 'logs:oak', value: 15 },
  { id: 'copper_ore', name: 'Copper ore', examine: 'A lump of copper.', icon: 'ore:copper', value: 4 },
  { id: 'tin_ore', name: 'Tin ore', examine: 'A lump of tin.', icon: 'ore:tin', value: 4 },

  { id: 'raw_shrimp', name: 'Raw shrimp', examine: 'Wriggly. Needs cooking.', icon: 'fish:shrimp:raw', value: 3 },
  { id: 'shrimp', name: 'Shrimp', examine: 'Small but tasty.', icon: 'fish:shrimp:cooked', value: 5, food: { heals: 3 } },
  { id: 'raw_sardine', name: 'Raw sardine', examine: 'Needs cooking.', icon: 'fish:sardine:raw', value: 5 },
  { id: 'sardine', name: 'Sardine', examine: 'Salty little fish.', icon: 'fish:sardine:cooked', value: 8, food: { heals: 4 } },
  { id: 'raw_chicken', name: 'Raw chicken', examine: 'Cook it first!', icon: 'meat:raw', value: 2 },
  { id: 'cooked_chicken', name: 'Cooked chicken', examine: 'Smells great.', icon: 'meat:cooked', value: 5, food: { heals: 3 } },
  { id: 'marrowleaf', name: 'Marrowleaf', examine: 'A salty coastal herb. Alchemists will want this.', icon: 'herb:green', value: 8 },
  { id: 'redberries', name: 'Redberries', examine: 'Tart and juicy.', icon: 'berries', value: 3, food: { heals: 2 } },
  { id: 'burnt_food', name: 'Burnt food', examine: 'Oops.', icon: 'burnt', value: 0 },

  { id: 'bronze_axe', name: 'Bronze axe', examine: 'For chopping trees.', icon: 'axe:bronze', value: 16,
    tool: { kind: 'axe', power: 1 }, equip: { slot: 'weapon', bonuses: { atk: 2, str: 3 }, speed: 5 } },
  { id: 'bronze_pickaxe', name: 'Bronze pickaxe', examine: 'For mining rocks.', icon: 'pickaxe:bronze', value: 16,
    tool: { kind: 'pickaxe', power: 1 }, equip: { slot: 'weapon', bonuses: { atk: 3, str: 2 }, speed: 5 } },
  { id: 'small_net', name: 'Small fishing net', examine: 'For catching small fish.', icon: 'net', value: 5, tool: { kind: 'net', power: 1 } },

  { id: 'bronze_dagger', name: 'Bronze dagger', examine: 'Short and sharp.', icon: 'dagger:bronze', value: 15,
    equip: { slot: 'weapon', bonuses: { atk: 4, str: 3 }, speed: 4 } },
  { id: 'bronze_sword', name: 'Bronze sword', examine: 'A basic sword.', icon: 'sword:bronze', value: 26,
    equip: { slot: 'weapon', bonuses: { atk: 6, str: 5 }, speed: 4 } },
  { id: 'iron_sword', name: 'Iron sword', examine: 'A solid iron sword.', icon: 'sword:iron', value: 78,
    equip: { slot: 'weapon', reqs: { attack: 10 }, bonuses: { atk: 10, str: 9 }, speed: 4 } },
  { id: 'wooden_shield', name: 'Wooden shield', examine: 'Better than nothing.', icon: 'shield:wood', value: 20,
    equip: { slot: 'shield', bonuses: { def: 4 } } },
  { id: 'bronze_helm', name: 'Bronze helm', examine: 'Protects your head.', icon: 'helm:bronze', value: 24,
    equip: { slot: 'head', bonuses: { def: 3 } } },
  { id: 'bronze_platebody', name: 'Bronze platebody', examine: 'Heavy bronze armour.', icon: 'body:bronze', value: 80,
    equip: { slot: 'body', bonuses: { def: 10 } } },
  { id: 'bronze_platelegs', name: 'Bronze platelegs', examine: 'Bronze leg armour.', icon: 'legs:bronze', value: 52,
    equip: { slot: 'legs', bonuses: { def: 6 } } },
  { id: 'leather_boots', name: 'Leather boots', examine: 'Comfy.', icon: 'boots:leather', value: 9,
    equip: { slot: 'feet', bonuses: { def: 1, rng: 1 } } },
  { id: 'leather_gloves', name: 'Leather gloves', examine: 'Stitched by hand. Yours, in fact.', icon: 'gloves:leather', value: 8,
    equip: { slot: 'hands', bonuses: { def: 1, rng: 2 } } },
  { id: 'leather_cowl', name: 'Leather cowl', examine: 'A snug hood for archers.', icon: 'helm:leather', value: 10,
    equip: { slot: 'head', bonuses: { def: 2, rng: 2 } } },
  { id: 'leather_body', name: 'Leather body', examine: 'Light armour that lets an archer move.', icon: 'body:leather', value: 21,
    equip: { slot: 'body', bonuses: { def: 6, rng: 4 } } },

  // Artisan tools and materials (tutorial)
  { id: 'hammer', name: 'Hammer', examine: 'For hitting hot metal on an anvil.', icon: 'hammer', value: 6 },
  { id: 'knife', name: 'Knife', examine: 'For whittling wood into shafts and bows.', icon: 'knife', value: 4 },
  { id: 'needle', name: 'Needle', examine: 'For stitching leather.', icon: 'needle', value: 2 },
  { id: 'bronze_bar', name: 'Bronze bar', examine: 'Copper and tin, smelted together.', icon: 'bar:bronze', value: 12 },
  { id: 'bronze_arrowtips', name: 'Bronze arrowtips', examine: 'Fit them to headless arrows.', icon: 'tips:bronze', value: 1, stackable: true },
  { id: 'arrow_shaft', name: 'Arrow shaft', examine: 'Add feathers to make headless arrows.', icon: 'shaft', value: 1, stackable: true },
  { id: 'headless_arrow', name: 'Headless arrow', examine: 'Needs an arrowtip.', icon: 'arrow:headless', value: 3, stackable: true },
  { id: 'bronze_arrow', name: 'Bronze arrows', examine: 'Fired from a bow. Wear them in your ammo slot.', icon: 'arrow:bronze', value: 5, stackable: true,
    equip: { slot: 'ammo', bonuses: { rngStr: 7 } } },
  { id: 'shortbow', name: 'Shortbow', examine: 'A simple bow. Takes both hands. Wield it with arrows in your ammo slot.', icon: 'bow:wood', value: 50,
    equip: { slot: 'weapon', bonuses: { rng: 8 }, speed: 4, range: 7, twoHanded: true } },
  { id: 'driftwood_staff', name: 'Driftwood staff', examine: 'Sea-smoothed and humming faintly. Helps you aim spells.', icon: 'staff:wood', value: 15,
    equip: { slot: 'weapon', bonuses: { mag: 6, atk: 1, str: 1 }, speed: 5 } },
  { id: 'gale_glyph', name: 'Gale glyph', examine: 'A chip of slate carved with the sign of wind. Spells use it up.', icon: 'glyph:gale', value: 2, stackable: true },
  { id: 'tide_glyph', name: 'Tide glyph', examine: 'A chip of slate carved with the sign of water. Spells use it up.', icon: 'glyph:tide', value: 3, stackable: true },
  { id: 'goat_hide', name: 'Goat hide', examine: 'Tan it on a tanning rack to make leather.', icon: 'hide', value: 3 },
  { id: 'leather', name: 'Leather', examine: 'Tanned hide, ready to stitch with a needle.', icon: 'leather', value: 6 },
  ...armourSet('iron', 'Iron', 10, 1.6, 3, 'Sturdy iron'),
  ...armourSet('steel', 'Steel', 20, 2.3, 8, 'Polished steel'),
  ...armourSet('cobalt', 'Cobalt', 30, 3.1, 20, 'Deep-blue cobalt, crested'),

  // Boss uniques (their bosses arrive in later phases; obtainable with the dev console for now)
  { id: 'kragmaw_plate', name: 'Kragmaw Plate', examine: 'Hammered from the hide-plates of a beast that should not exist.', icon: 'body:kragmaw', value: 60000, unique: true,
    equip: { slot: 'body', reqs: { defence: 65 }, bonuses: { def: 78, str: 2 } } },
  { id: 'crucible_cape', name: 'Crucible Cape', examine: 'Still warm from the thirtieth wave.', icon: 'cape:crucible', value: 0, tradeable: false, unique: true,
    equip: { slot: 'cape', bonuses: { atk: 4, str: 4, def: 11 } } },
];

/**
 * Helm, platebody and platelegs for one smithing tier, scaled from bronze: `k` scales defence,
 * `price` scales value (the tier ladder: iron ×3, steel ×8, cobalt ×20).
 */
function armourSet(mat: string, name: string, level: number, k: number, price: number, flavour: string): ItemDef[] {
  const reqs = { defence: level };
  return [
    { id: `${mat}_helm`, name: `${name} helm`, examine: `${flavour} helm.`, icon: `helm:${mat}`, value: 24 * price,
      equip: { slot: 'head', reqs, bonuses: { def: Math.round(3 * k) } } },
    { id: `${mat}_platebody`, name: `${name} platebody`, examine: `${flavour} armour.`, icon: `body:${mat}`, value: 80 * price,
      equip: { slot: 'body', reqs, bonuses: { def: Math.round(10 * k) } } },
    { id: `${mat}_platelegs`, name: `${name} platelegs`, examine: `${flavour} leg armour.`, icon: `legs:${mat}`, value: 52 * price,
      equip: { slot: 'legs', reqs, bonuses: { def: Math.round(6 * k) } } },
  ];
}

export const ITEMS: Record<string, ItemDef> = Object.fromEntries(defs.map((d) => [d.id, d]));

/** Bank tabs. Every item falls in exactly one, worked out from what it is. */
export const ITEM_CATEGORIES = ['gear', 'ammo', 'food', 'materials', 'tools', 'misc'] as const;
export type ItemCategory = (typeof ITEM_CATEGORIES)[number];

export function itemCategory(d: ItemDef): ItemCategory {
  if (d.tool || ['hammer', 'knife', 'needle'].includes(d.id)) return 'tools';
  if (d.equip?.slot === 'ammo' || d.id.includes('arrow') || d.id.endsWith('_glyph')) return 'ammo';
  if (d.equip) return 'gear';
  if (d.food || d.id.startsWith('raw_') || d.id === 'burnt_food') return 'food';
  if (/_ore$|logs$|_bar$|hide$|^leather$|^marrowleaf$|^feather$|^bones$/.test(d.id)) return 'materials';
  return 'misc';
}

export function item(id: string): ItemDef {
  const d = ITEMS[id];
  if (!d) throw new Error(`Unknown item: ${id}`);
  return d;
}
