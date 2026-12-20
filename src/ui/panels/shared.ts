import { ITEMS, itemCategory, type ItemDef } from '../../data/items';
import { familyOfIcon } from '../../data/weapons';
import type { Sound } from '../../audio/sound';


/** Panel tabs. Settings has no tab-bar button: the cog by the minimap opens it. */
export const TABS = ['skills', 'quests', 'compendium', 'inv', 'equip', 'magic', 'devotion', 'settings'] as const;
export type Tab = (typeof TABS)[number];

export interface MenuOption { label: string; run: () => void }

export interface UICallbacks {
  sound: Sound;
  save: () => void;
  exportSave: () => void;
  importSave: (file: File) => void;
  menu: () => void;
}

export const TYPE_CPS = 55; // dialogue typewriter speed (characters per second)
export const TRACKER_KEY = 'hollowmere.tracker.folded';
export const BANK_VIEW_KEY = 'hollowmere.bankview';
/** The bank's Bundle switch: withdraw items that don't stack as one bundle. */
export const BANK_BUNDLE_KEY = 'hollowmere.bank.bundle';
export const HIDE_DONE_KEY = 'hollowmere.quests.hidedone';
export const QUEST_VIEW_KEY = 'hollowmere.quests.view';
export const BOOK_VIEW_KEY = 'hollowmere.book.view';
export const BOOK_CATEGORY_KEY = 'hollowmere.book.category';
export const QUEST_VIEWS = ['list', 'trees', 'lore'] as const;
export type QuestView = (typeof QUEST_VIEWS)[number];
export const BOOK_VIEWS = ['bestiary', 'catalogue', 'collection'] as const;
export type BookView = (typeof BOOK_VIEWS)[number];
export const BOOK_CATEGORIES = ['all-gear', 'melee-weapons', 'ranged-weapons', 'magic-weapons', 'armour', 'ammo', 'food', 'materials', 'tools', 'misc'] as const;
export type BookCategory = (typeof BOOK_CATEGORIES)[number];
export const BOOK_CATEGORY_LABELS: Record<BookCategory, string> = {
  'all-gear': 'All gear',
  'melee-weapons': 'Melee weapons',
  'ranged-weapons': 'Ranged weapons',
  'magic-weapons': 'Magic weapons',
  armour: 'Armour',
  ammo: 'Ammunition',
  food: 'Food',
  materials: 'Materials',
  tools: 'Tools',
  misc: 'Other',
};
export const BANK_SORTS = ['custom', 'value', 'qty', 'name', 'type'] as const;
export type BankSort = (typeof BANK_SORTS)[number];

export function isBookCategory(category: string | null): category is BookCategory {
  return BOOK_CATEGORIES.some((value) => value === category);
}

export function bookCategoryForItem(def: ItemDef): BookCategory {
  if (def.bundleOf) {
    const original = ITEMS[def.bundleOf];
    if (!original) throw new Error(`Bundle item ${def.id} refers to missing item ${def.bundleOf}`);
    return bookCategoryForItem(original);
  }
  const category = itemCategory(def);
  if (category !== 'gear') return category;
  const equip = def.equip;
  if (!equip) throw new Error(`Gear item ${def.id} has no equipment definition`);
  if (equip.slot !== 'weapon') return 'armour';
  const family = familyOfIcon(def.icon);
  if (family === 'bow' || family === 'sling' || (equip.bonuses.rng ?? 0) > 0) return 'ranged-weapons';
  if (family === 'staff' || family === 'wand' || (equip.bonuses.mag ?? 0) > 0) return 'magic-weapons';
  return 'melee-weapons';
}

export const STARS: Record<string, number> = { Novice: 1, Adept: 2, Veteran: 3, Master: 4, Legend: 5, Grandmaster: 5 };
export const stars = (d: string) => '★'.repeat(STARS[d] ?? 1) + '☆'.repeat(5 - (STARS[d] ?? 1));

/** Short stat names for the comparison chips. */
export const SHORT: Record<string, string> = { atk: 'Atk', str: 'Str', def: 'Def', rng: 'Rng', rngStr: 'Arw', mag: 'Mag', speed: 'Spd', range: 'Reach', def_point: 'vs Point', def_edge: 'vs Edge', def_blunt: 'vs Blunt', def_ranged: 'vs Rng', def_magic: 'vs Mag' };
