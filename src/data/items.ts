import type { Bonuses, DamageType } from '../game/combat';
import type { Skill } from '../game/skills';
import { discoverLists } from './registry';

export const EQUIP_SLOTS = ['head', 'cape', 'neck', 'ammo', 'weapon', 'body', 'shield', 'legs', 'hands', 'feet', 'ring'] as const;
export type EquipSlot = (typeof EQUIP_SLOTS)[number];

/** How worn gear shows on the character sprite. */
export type ArmourStyle = 'plate' | 'leather' | 'robe' | 'plumed' | 'crowned' | 'horned' | 'chicken';
export interface ArmourLook {
  color: string;
  /** Edging, plume and emblem colour (higher tiers). */
  trim?: string;
  /** Sparkle colour for rare gear. */
  glow?: string;
  style?: ArmourStyle;
}

export type ToolKind = 'axe' | 'pickaxe' | 'net' | 'rod' | 'flyrod' | 'pot' | 'snare';
/** Specialist trades: a shop that lists one buys every item marked with it. */
export type ItemTrade = 'fish' | 'craft' | 'metal' | 'ore' | 'bakery' | 'silk' | 'gems' | 'spice' | 'wood' | 'ranged' | 'bones';

export interface ItemDef {
  id: string;
  name: string;
  examine: string;
  /** Icon key resolved by render/icons.ts, e.g. "logs", "ore:copper", "sword:bronze". */
  icon: string;
  /** Base price in coins. Shops pay a share of it and sell at a markup (see game/shop.ts). */
  value: number;
  stackable?: boolean;
  /** A bank bundle of this item (see `bundleId`): one stacking slot that sells as the item and unties in the bank. */
  bundleOf?: string;
  /** False for quest items and rewards that can't be sold (default true). */
  tradeable?: boolean;
  /** Boss and raid uniques: shops pay only 10% of value, so the chase stays personal. */
  unique?: boolean;
  /** The Compendium area it is filed under; default: where a creature drops it (`itemArea`, data/codex.ts). */
  region?: string;
  /** Boss or encounter that drops this unique, used to group the Compendium collection. */
  uniqueSource?: string;
  equip?: {
    slot: EquipSlot; reqs?: Partial<Record<Skill, number>>; bonuses: Partial<Bonuses>; speed?: number;
    /** Bows: attack range in tiles. They fire the arrows in the ammo slot. */
    range?: number;
    /** Needs both hands: can't be wielded with a shield (bows, spears). */
    twoHanded?: boolean;
    /** Boss uniques: hits on creatures drawn as this sprite (`rat`) always find their weak spot. */
    bane?: string;
    /** Boss uniques: creatures drawn as this sprite take the wearer for their own and never start a fight. */
    kinship?: string;
    /** Shard bows: the chance a ranged hit poisons the target (it loses a hit point every few ticks for a while). */
    poison?: number;
    /** Shard gear: the wearer loses 1 HP every this many ticks (the price of a Draw Path unique). */
    selfDrain?: number;
    /** Shard gear: each hit on a Shard-touched creature heals the wearer this many hit points. */
    healOnHit?: number;
    /** Shard gear: a share added to what food heals while this is worn (the Mend Path). */
    foodBoost?: number;
    /** Overrides the look derived from the icon's material (e.g. for boss uniques). */
    look?: Partial<ArmourLook>;
  };
  /** `becomes`: what's left after a bite (a pie eaten in two halves). */
  food?: { heals: number; becomes?: string; /** The menu verb instead of Eat (Apply a bandage). */ verb?: string };
  tool?: { kind: ToolKind; power: number };
  /** The specialist trade that buys it, besides its bank category (fishmongers, chandlers). */
  trade?: ItemTrade;
  offerXp?: number; // Devotion xp when offered at a shrine
  /** XP lamps: rub to gain XP in a skill of your choice: `perLevel` × its level, at least `min`. */
  lamp?: { min: number; perLevel: number };
  /** An action of its own in the bag menu (Hum, Read), handled by a quest's `onItem`. */
  use?: string;
  /** A letter or note that is a lore piece: *Read* in the bag opens it in the lore journal. */
  lore?: string;
}

const defs: ItemDef[] = [
  { id: 'coins', name: 'Coins', examine: 'Shiny and round.', icon: 'coins', value: 1, stackable: true, tradeable: false },
  { id: 'bones', name: 'Bones', examine: 'Someone had a bad day.', icon: 'bones', value: 2, offerXp: 5, trade: 'bones' },
  { id: 'feather', name: 'Feather', examine: 'Light as one.', icon: 'feather', value: 2, stackable: true, trade: 'ranged' },
  { id: 'rat_tail', name: 'Rat tail', examine: 'Long, pink and unpleasant. Nobody has found a use for one yet, but a shop will give you a coin for it.', icon: 'tail', value: 1 },

  { id: 'logs', name: 'Logs', examine: 'Freshly cut wood.', icon: 'logs:normal', value: 4, trade: 'wood' },
  { id: 'oak_logs', name: 'Oak logs', examine: 'Sturdy oak.', icon: 'logs:oak', value: 15, trade: 'wood' },
  { id: 'willow_logs', name: 'Willow logs', examine: 'Supple willow, good for cutting into arrow shafts.', icon: 'logs:willow', value: 25, trade: 'wood' },
  { id: 'plank', name: 'Plank', examine: 'A sawn board. Use a hammer on it to make a wooden shield.', icon: 'plank', value: 9, trade: 'wood' },
  { id: 'spider_silk', name: 'Spider silk', examine: 'Strong forest silk. A knife can tease it into thread.', icon: 'spider_silk', value: 6, trade: 'silk' },
  { id: 'woodland_mushroom', name: 'Woodland mushroom', examine: 'A mild edible mushroom found in the woods.', icon: 'woodland_mushroom', value: 4, food: { heals: 2 } },
  { id: 'copper_ore', name: 'Copper ore', examine: 'A lump of copper.', icon: 'ore:copper', value: 4, trade: 'ore' },
  { id: 'tin_ore', name: 'Tin ore', examine: 'A lump of tin.', icon: 'ore:tin', value: 4, trade: 'ore' },
  { id: 'iron_ore', name: 'Iron ore', examine: 'Reddish iron-bearing rock.', icon: 'ore:iron', value: 10, trade: 'ore' },
  { id: 'coal', name: 'Coal', examine: 'A dark lump of coal for a hot furnace.', icon: 'ore:coal', value: 10, trade: 'ore' },
  { id: 'silver_ore', name: 'Silver ore', examine: 'A pale vein runs through the stone.', icon: 'ore:silver', value: 22, trade: 'ore' },
  { id: 'cobalt_ore', name: 'Cobalt ore', examine: 'A blue-flecked ore from deep rock.', icon: 'ore:cobalt', value: 45, trade: 'ore' },
  { id: 'clay', name: 'Clay', examine: 'A lump of workable clay.', icon: 'ore:clay', value: 5, trade: 'ore' },
  { id: 'ore_box', name: 'Ore box', examine: 'A stout, iron-bound box on a strap. Mined ore drops in of its own accord, up to 28 of each kind. Empty it into your pack.', icon: 'ore_box', value: 0, tradeable: false, use: 'Empty' },
  { id: 'miners_lamp', name: 'Miner’s hand-lamp', examine: 'Granna’s lamp. Carry it for a tenth more Mining experience.', icon: 'miners_lamp', value: 0, tradeable: false },
  { id: 'slate_chip', name: 'Slate chip', examine: 'A small piece of slate. Use a knife to inscribe a gale glyph.', icon: 'ore:iron', value: 2 },
  { id: 'herbal_infusion', name: 'Herbal infusion', examine: 'A simple infusion of marrowleaf.', icon: 'herb:green', value: 12, food: { heals: 3 } },
  { id: 'hare_pelt', name: 'Hare pelt', examine: 'A soft woodland pelt. A tanner can make it into leather.', icon: 'hare_pelt', value: 4, trade: 'craft' },
  { id: 'hunter_snare', name: 'Hunter’s snare', examine: 'A reusable cord snare for the right sort of tracks.', icon: 'hunter_snare', value: 12, tradeable: false, tool: { kind: 'snare', power: 1 } },
  { id: 'hunters_pouch', name: 'Hunter’s pouch', examine: 'Carry this in your pack for a quarter more Hunting experience from tracking and snares.', icon: 'hunters_pouch', value: 0, tradeable: false },

  { id: 'raw_shrimp', name: 'Raw shrimp', examine: 'Wriggly. Needs cooking.', icon: 'fish:shrimp:raw', value: 3, trade: 'fish' },
  { id: 'shrimp', name: 'Shrimp', examine: 'Small but tasty.', icon: 'fish:shrimp:cooked', value: 5, food: { heals: 3 }, trade: 'fish' },
  { id: 'raw_sardine', name: 'Raw sardine', examine: 'Needs cooking.', icon: 'fish:sardine:raw', value: 5, trade: 'fish' },
  { id: 'sardine', name: 'Sardine', examine: 'Salty little fish.', icon: 'fish:sardine:cooked', value: 8, food: { heals: 4 }, trade: 'fish' },
  { id: 'raw_herring', name: 'Raw herring', examine: 'Silver and slippery. Needs cooking.', icon: 'fish:herring:raw', value: 8, trade: 'fish' },
  { id: 'herring', name: 'Herring', examine: 'Smoky and rich.', icon: 'fish:herring:cooked', value: 12, food: { heals: 5 }, trade: 'fish' },
  { id: 'raw_trout', name: 'Raw trout', examine: 'Speckled, with a pink stripe. Needs cooking.', icon: 'fish:trout:raw', value: 14, trade: 'fish' },
  { id: 'trout', name: 'Trout', examine: 'Flaky and sweet.', icon: 'fish:trout:cooked', value: 20, food: { heals: 7 }, trade: 'fish' },
  { id: 'raw_salmon', name: 'Raw salmon', examine: 'A fine fat salmon. Needs cooking.', icon: 'fish:salmon:raw', value: 24, trade: 'fish' },
  { id: 'salmon', name: 'Salmon', examine: 'Pink, rich and smoky.', icon: 'fish:salmon:cooked', value: 34, food: { heals: 9 }, trade: 'fish' },
  { id: 'raw_lobster', name: 'Raw lobster', examine: 'It is not happy about this. Needs cooking.', icon: 'lobster:raw', value: 40, trade: 'fish' },
  { id: 'lobster', name: 'Lobster', examine: 'A feast in a shell.', icon: 'lobster:cooked', value: 60, food: { heals: 12 }, trade: 'fish' },
  { id: 'raw_beef', name: 'Raw beef', examine: 'Cook it first.', icon: 'meat:raw', value: 3 },
  { id: 'cooked_beef', name: 'Cooked beef', examine: 'Hearty.', icon: 'meat:cooked', value: 7, food: { heals: 4 } },
  { id: 'bread', name: 'Bread', examine: 'Still warm from the oven.', icon: 'bread', value: 6, food: { heals: 4 }, trade: 'bakery' },
  { id: 'cake', name: 'Honey cake', examine: 'Sticky, golden and gone too soon.', icon: 'cake', value: 14, food: { heals: 6 }, trade: 'bakery' },
  { id: 'grain', name: 'Grain', examine: 'A sheaf of wheat. The mill turns it into flour.', icon: 'grain', value: 2, trade: 'bakery' },
  { id: 'flour', name: 'Flour', examine: 'A little sack of flour from the Brindlewick mill.', icon: 'flour', value: 5, trade: 'bakery' },
  { id: 'raw_pie', name: 'Uncooked pie', examine: 'Beef in a flour crust. It wants a hot range.', icon: 'pie:raw', value: 10 },
  { id: 'meat_pie', name: 'Meat pie', examine: 'Two good bites of hot beef pie.', icon: 'pie:whole', value: 30, food: { heals: 7, becomes: 'half_meat_pie' }, trade: 'bakery' },
  { id: 'half_meat_pie', name: 'Half a meat pie', examine: "One bite left. Don't drop it.", icon: 'pie:half', value: 14, food: { heals: 7 }, trade: 'bakery' },
  { id: 'ale', name: 'Salt & Lantern ale', examine: 'Dark, sweet and a little salty. Takes the chill off.', icon: 'ale', value: 3, food: { heals: 2 } },
  { id: 'raw_chicken', name: 'Raw chicken', examine: 'Cook it first!', icon: 'meat:raw', value: 2 },
  { id: 'egg', name: 'Egg', examine: 'Brown, still warm, from a Thistledown hen. Better fried.', icon: 'egg', value: 2, trade: 'bakery' },
  { id: 'fried_egg', name: 'Fried egg', examine: 'Sunny side up.', icon: 'egg:fried', value: 4, food: { heals: 3 } },
  { id: 'milk', name: 'Jug of milk', examine: 'Creamy, fresh from the farm.', icon: 'milk', value: 4, food: { heals: 3 }, trade: 'bakery' },
  { id: 'cooked_chicken', name: 'Cooked chicken', examine: 'Smells great.', icon: 'meat:cooked', value: 5, food: { heals: 3 } },
  { id: 'marrowleaf', name: 'Marrowleaf', examine: 'A salty coastal herb. Alchemists will want this.', icon: 'herb:green', value: 8 },
  { id: 'redberries', name: 'Redberries', examine: 'Tart and juicy.', icon: 'berries', value: 3, food: { heals: 2 } },
  { id: 'burnt_food', name: 'Burnt food', examine: 'Oops.', icon: 'burnt', value: 0 },

  { id: 'bronze_axe', name: 'Bronze axe', examine: 'For chopping trees.', icon: 'axe:bronze', value: 16,
    tool: { kind: 'axe', power: 1 }, equip: { slot: 'weapon', bonuses: { atk: 2, str: 3 }, speed: 5 } },
  { id: 'iron_axe', name: 'Iron axe', examine: 'A sturdy axe that cuts more readily than bronze.', icon: 'axe:iron', value: 900, trade: 'metal',
    tool: { kind: 'axe', power: 2 }, equip: { slot: 'weapon', reqs: { attack: 10 }, bonuses: { atk: 5, str: 6 }, speed: 5 } },
  { id: 'steel_axe', name: 'Steel axe', examine: 'A sharp steel axe for a working woodcutter.', icon: 'axe:steel', value: 1200, trade: 'metal',
    tool: { kind: 'axe', power: 3 }, equip: { slot: 'weapon', reqs: { attack: 20 }, bonuses: { atk: 8, str: 10 }, speed: 5 } },
  { id: 'bronze_pickaxe', name: 'Bronze pickaxe', examine: 'For mining rocks.', icon: 'pickaxe:bronze', value: 16,
    tool: { kind: 'pickaxe', power: 1 }, equip: { slot: 'weapon', bonuses: { atk: 3, str: 2 }, speed: 5 } },
  { id: 'iron_pickaxe', name: 'Iron pickaxe', examine: 'A sturdy iron pick for mining rocks.', icon: 'pickaxe:iron', value: 40, trade: 'metal',
    tool: { kind: 'pickaxe', power: 2 }, equip: { slot: 'weapon', reqs: { attack: 10 }, bonuses: { atk: 6, str: 5 }, speed: 5 } },
  { id: 'steel_pickaxe', name: 'Steel pickaxe', examine: 'A sharp steel pick for mining rocks.', icon: 'pickaxe:steel', value: 90, trade: 'metal',
    tool: { kind: 'pickaxe', power: 3 }, equip: { slot: 'weapon', reqs: { attack: 20 }, bonuses: { atk: 9, str: 8 }, speed: 5 } },
  { id: 'small_net', name: 'Small fishing net', examine: 'For catching small fish.', icon: 'net', value: 5, tool: { kind: 'net', power: 1 } },
  { id: 'fishing_rod', name: 'Fishing rod', examine: 'For bait fishing. Each catch uses up one bait.', icon: 'rod', value: 10, tool: { kind: 'rod', power: 1 } },
  { id: 'fishing_bait', name: 'Fishing bait', examine: 'Squirming lugworms. Fish love them; nobody else does.', icon: 'bait', value: 1, stackable: true },
  { id: 'fly_rod', name: 'Fly rod', examine: 'A light rod for river fishing. Tie a feather on as a lure; each catch uses one.', icon: 'rod:fly', value: 25, tool: { kind: 'flyrod', power: 1 } },
  { id: 'tinderbox', name: 'Tinderbox', examine: 'Flint, steel and a little dry moss.', icon: 'tinderbox', value: 3 },
  { id: 'bucket', name: 'Bucket', examine: 'An empty wooden bucket.', icon: 'bucket', value: 2 },
  { id: 'jug', name: 'Jug', examine: 'An empty clay jug.', icon: 'jug', value: 3 },
  { id: 'lobster_pot', name: 'Lobster pot', examine: 'A wicker trap. Lobsters crawl in and can\'t work out how to leave.', icon: 'pot', value: 40, tool: { kind: 'pot', power: 1 } },
  { id: 'blight_sample', name: 'Grey stalk', examine: 'A wheat stalk rotted grey from the root up. It smells of wet bark.', icon: 'stalk:grey', value: 0, tradeable: false },
  { id: 'lamp_novice', name: 'Lesson lamp', examine: 'A little brass lamp, warm from the hand that gave it. Rub it and think of a skill.', icon: 'lamp:brass', value: 0, tradeable: false, lamp: { min: 250, perLevel: 25 } },
  { id: 'lamp_adept', name: 'Bright lesson lamp', examine: 'A lamp with a steady blue flame. Rub it and think of a skill: you will learn a great deal.', icon: 'lamp:silver', value: 0, tradeable: false, lamp: { min: 1000, perLevel: 60 } },
  { id: 'hen_charm', name: 'Hen-speak charm', examine: "Wynne's charm of feathers and bone. Chickens make a lot more sense now. Mostly.", icon: 'charm:hen', value: 0, tradeable: false },
  { id: 'grisk_crown', name: "Grisk's crown", examine: 'A drain cover, bent into a crown and polished with great love. A chip of strange glass is set in the front, warm to the touch. Rats bow to whoever wears it: they never start a fight.', icon: 'crown', value: 0, tradeable: false, unique: true, uniqueSource: 'Rat-King Grisk',
    equip: { slot: 'head', kinship: 'rat', bonuses: { def: 1 }, look: { color: '#8a8a82', trim: '#d8b048', style: 'crowned' } } },
  { id: 'chicken_mask', name: 'Chicken mask', examine: 'Lord Bertram would like it known that he finds this in poor taste.', icon: 'mask:chicken', value: 0, tradeable: false,
    equip: { slot: 'head', bonuses: {}, look: { color: '#f4eee2', trim: '#d84a32', style: 'chicken' } } },
  { id: 'brannicks_pot', name: "Brannick's pot", examine: 'Weedy, battered and very much not stolen by a giant lobster.', icon: 'pot', value: 0, tradeable: false },

  { id: 'bronze_dagger', trade: 'metal', name: 'Bronze dagger', examine: 'Short and sharp.', icon: 'dagger:bronze', value: 15,
    equip: { slot: 'weapon', bonuses: { atk: 4, str: 3 }, speed: 4 } },
  { id: 'bronze_sword', trade: 'metal', name: 'Bronze sword', examine: 'A basic sword.', icon: 'sword:bronze', value: 26,
    equip: { slot: 'weapon', bonuses: { atk: 6, str: 5 }, speed: 4 } },
  { id: 'iron_sword', trade: 'metal', name: 'Iron sword', examine: 'A solid iron sword.', icon: 'sword:iron', value: 78,
    equip: { slot: 'weapon', reqs: { attack: 10 }, bonuses: { atk: 10, str: 9 }, speed: 4 } },
  // Weapon families (S12a, docs/03 §1.3): the icon's kind is the family. Arms of the countryside.
  { id: 'bronze_falchion', trade: 'metal', name: 'Bronze falchion', examine: 'A short, broad blade that swells toward a clipped point: a butcher\'s cleaver that went to war.', icon: 'falchion:bronze', value: 30,
    equip: { slot: 'weapon', bonuses: { atk: 5, str: 8 }, speed: 4 } },
  { id: 'iron_falchion', trade: 'metal', name: 'Iron falchion', examine: 'Heavy at the tip, sharp on one edge. It hews more than it cuts.', icon: 'falchion:iron', value: 90,
    equip: { slot: 'weapon', reqs: { attack: 10 }, bonuses: { atk: 9, str: 12 }, speed: 4 } },
  { id: 'bronze_flail', trade: 'metal', name: 'Bronze flail', examine: 'A threshing flail with a studded bronze swingle on a short chain. Grain or goblins, it isn\'t fussy.', icon: 'flail:bronze', value: 24,
    equip: { slot: 'weapon', bonuses: { atk: 5, str: 6 }, speed: 4 } },
  { id: 'iron_flail', trade: 'metal', name: 'Iron flail', examine: 'An iron-studded swingle on a chain. It comes round a raised shield.', icon: 'flail:iron', value: 72,
    equip: { slot: 'weapon', reqs: { attack: 10 }, bonuses: { atk: 9, str: 10 }, speed: 4 } },
  { id: 'bronze_bill', trade: 'metal', name: 'Bronze bill', examine: 'A hedger\'s billhook on a long ash haft, with a spike and a hook. Reaches two tiles; needs both hands.', icon: 'bill:bronze', value: 30,
    equip: { slot: 'weapon', bonuses: { atk: 7, str: 8 }, speed: 5, twoHanded: true } },
  { id: 'iron_bill', trade: 'metal', name: 'Iron bill', examine: 'The village muster\'s weapon: hook, spike and blade on six foot of ash. Reaches two tiles; needs both hands.', icon: 'bill:iron', value: 90,
    equip: { slot: 'weapon', reqs: { attack: 10 }, bonuses: { atk: 11, str: 13 }, speed: 5, twoHanded: true } },
  { id: 'ash_quarterstaff', name: 'Ash quarterstaff', examine: 'Six foot of seasoned ash, held in both hands. It turns a blow aside as well as it lands one.', icon: 'quarterstaff:wood', value: 16,
    equip: { slot: 'weapon', bonuses: { atk: 5, str: 5, def: 3 }, speed: 4, twoHanded: true } },
  { id: 'iron_shod_quarterstaff', trade: 'metal', name: 'Iron-shod quarterstaff', examine: 'Ash, capped and banded with iron at both ends. A drover\'s friend on a lonely road.', icon: 'quarterstaff:iron', value: 54,
    equip: { slot: 'weapon', reqs: { attack: 10 }, bonuses: { atk: 9, str: 9, def: 5 }, speed: 4, twoHanded: true } },
  { id: 'sling', name: "Shepherd's sling", examine: 'A leather cradle on two plaited cords, as shepherds use on crows. Wear sling stones in your ammo slot. Stones land blunt.', icon: 'sling:leather', value: 14,
    equip: { slot: 'weapon', bonuses: { rng: 5 }, speed: 4, range: 5 } },
  { id: 'sling_stones', name: 'Sling stones', examine: 'Smooth river stones, the size of a quail egg. Throw them with a sling.', icon: 'stones', value: 1, stackable: true,
    equip: { slot: 'ammo', bonuses: { rngStr: 5 } } },
  { id: 'rowan_rod', name: 'Rowan rod', examine: 'A rod of red-barked rowan with a bead of berries bound on. Old folk say rowan turns ill luck. Quicker spells than a staff, but weaker, and a hand left free.', icon: 'wand:rowan', value: 14,
    equip: { slot: 'weapon', bonuses: { mag: 4 }, speed: 4 } },
  { id: 'wooden_shield', name: 'Wooden shield', examine: 'Better than nothing.', icon: 'shield:wood', value: 20,
    equip: { slot: 'shield', bonuses: { def: 4 } } },
  { id: 'bronze_helm', trade: 'metal', name: 'Bronze helm', examine: 'Protects your head.', icon: 'helm:bronze', value: 24,
    equip: { slot: 'head', bonuses: { def: 3 } } },
  { id: 'bronze_platebody', trade: 'metal', name: 'Bronze platebody', examine: 'Heavy bronze armour.', icon: 'body:bronze', value: 80,
    equip: { slot: 'body', bonuses: { def: 10 } } },
  { id: 'bronze_platelegs', trade: 'metal', name: 'Bronze platelegs', examine: 'Bronze leg armour.', icon: 'legs:bronze', value: 52,
    equip: { slot: 'legs', bonuses: { def: 6 } } },
  { id: 'leather_boots', name: 'Leather boots', examine: 'Comfy.', icon: 'boots:leather', value: 9,
    equip: { slot: 'feet', bonuses: { def: 1, rng: 1 } } },
  { id: 'ranger_boots', name: 'Ranger boots', examine: 'Sturdy boots for a ranger; light enough to draw a bow.', icon: 'boots:leather', value: 0, tradeable: false,
    equip: { slot: 'feet', reqs: { ranged: 20 }, bonuses: { def: 3, rng: 3 } } },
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
  { id: 'thread', name: 'Thread', examine: 'Strong waxed thread for stitching.', icon: 'thread', value: 1, stackable: true },
  { id: 'bronze_bar', name: 'Bronze bar', examine: 'Copper and tin, smelted together.', icon: 'bar:bronze', value: 12, trade: 'ore' },
  { id: 'iron_bar', name: 'Iron bar', examine: 'Iron smelted from ore.', icon: 'bar:iron', value: 24, trade: 'ore' },
  { id: 'steel_bar', name: 'Steel bar', examine: 'Iron strengthened with coal.', icon: 'bar:steel', value: 40, trade: 'ore' },
  { id: 'cobalt_bar', name: 'Cobalt bar', examine: 'Blue metal smelted with coal.', icon: 'bar:cobalt', value: 95, trade: 'ore' },
  { id: 'bronze_arrowtips', name: 'Bronze arrowtips', examine: 'Fit them to headless arrows.', icon: 'tips:bronze', value: 1, stackable: true },
  { id: 'iron_arrowtips', name: 'Iron arrowtips', examine: 'Fit them to headless arrows.', icon: 'tips:iron', value: 2, stackable: true, trade: 'ranged' },
  { id: 'steel_arrowtips', name: 'Steel arrowtips', examine: 'Fit them to headless arrows.', icon: 'tips:steel', value: 3, stackable: true, trade: 'ranged' },
  { id: 'arrow_shaft', name: 'Arrow shaft', examine: 'Add feathers to make headless arrows.', icon: 'shaft', value: 1, stackable: true },
  { id: 'headless_arrow', name: 'Headless arrow', examine: 'Needs an arrowtip.', icon: 'arrow:headless', value: 3, stackable: true },
  { id: 'bronze_arrow', name: 'Bronze arrows', examine: 'Fired from a bow. Wear them in your ammo slot.', icon: 'arrow:bronze', value: 5, stackable: true, trade: 'ranged',
    equip: { slot: 'ammo', bonuses: { rngStr: 7 } } },
  { id: 'iron_arrow', name: 'Iron arrows', examine: 'Iron-tipped arrows for a bow.', icon: 'arrow:iron', value: 7, stackable: true, trade: 'ranged',
    equip: { slot: 'ammo', reqs: { ranged: 10 }, bonuses: { rngStr: 10 } } },
  { id: 'steel_arrow', name: 'Steel arrows', examine: 'Steel-tipped arrows for a bow.', icon: 'arrow:steel', value: 10, stackable: true, trade: 'ranged',
    equip: { slot: 'ammo', reqs: { ranged: 20 }, bonuses: { rngStr: 13 } } },
  { id: 'shortbow', name: 'Shortbow', examine: 'A simple bow. Takes both hands. Wield it with arrows in your ammo slot.', icon: 'bow:wood', value: 50, trade: 'ranged',
    equip: { slot: 'weapon', bonuses: { rng: 8 }, speed: 4, range: 7, twoHanded: true } },
  { id: 'oak_shortbow', name: 'Oak shortbow', examine: 'A sturdy oak bow, held in both hands.', icon: 'bow:oak', value: 80, trade: 'ranged',
    equip: { slot: 'weapon', reqs: { ranged: 10 }, bonuses: { rng: 12 }, speed: 4, range: 7, twoHanded: true } },
  { id: 'willow_shortbow', name: 'Willow shortbow', examine: 'A supple willow bow, held in both hands.', icon: 'bow:willow', value: 130, trade: 'ranged',
    equip: { slot: 'weapon', reqs: { ranged: 20 }, bonuses: { rng: 16 }, speed: 4, range: 7, twoHanded: true } },
  ...longbows(),
  ...crossbows(),
  ...bolts(),
  { id: 'driftwood_staff', name: 'Driftwood staff', examine: 'Sea-smoothed and humming faintly. Helps you aim spells.', icon: 'staff:wood', value: 15,
    equip: { slot: 'weapon', bonuses: { mag: 6, atk: 1, str: 1 }, speed: 5 } },
  { id: 'gale_glyph', name: 'Gale glyph', examine: 'A chip of slate carved with the sign of wind. Spells use it up.', icon: 'glyph:gale', value: 2, stackable: true },
  { id: 'tide_glyph', name: 'Tide glyph', examine: 'A chip of slate carved with the sign of water. Spells use it up.', icon: 'glyph:tide', value: 3, stackable: true },
  { id: 'goat_hide', name: 'Goat hide', examine: 'Tan it on a tanning rack to make leather.', icon: 'hide', value: 3, trade: 'craft' },
  { id: 'cowhide', name: 'Cowhide', examine: 'Tan it on a tanning rack to make leather.', icon: 'hide:cow', value: 5, trade: 'craft' },
  { id: 'silk', name: 'Silk', examine: 'A bolt of fine silk, smooth as water.', icon: 'silk', value: 20, trade: 'silk' },
  { id: 'spice', name: 'Spice', examine: 'A twist of paper full of something hot and red.', icon: 'spice', value: 10, trade: 'spice' },
  { id: 'sapphire', name: 'Uncut sapphire', examine: 'A rough blue stone. A jeweller could cut it.', icon: 'gem:sapphire', value: 50, trade: 'gems' },
  { id: 'emerald', name: 'Uncut emerald', examine: 'A rough green stone. A jeweller could cut it.', icon: 'gem:emerald', value: 100, trade: 'gems' },
  { id: 'leather', name: 'Leather', examine: 'Tanned hide, ready to stitch with a needle.', icon: 'leather', value: 6, trade: 'craft' },
  // ─── S10 town quests ───
  // Wick and Wax, Hesper's Candle: wax and wicks from Corra, candles from her bench
  { id: 'tallow', name: 'Tallow', examine: 'A block of rendered fat. Burns smoky and red.', icon: 'wax:tallow', value: 2, stackable: true, trade: 'craft' },
  { id: 'beeswax', name: 'Beeswax', examine: 'A cake of golden beeswax. Burns clean and bright.', icon: 'wax:bees', value: 4, stackable: true, trade: 'craft' },
  { id: 'wick', name: 'Wick', examine: 'A twist of plain cotton wick.', icon: 'wick:plain', value: 1, stackable: true, trade: 'craft' },
  { id: 'salted_wick', name: 'Salted wick', examine: 'A wick soaked in brine and dried. Corra says it changes the flame.', icon: 'wick:salted', value: 2, stackable: true, trade: 'craft' },
  { id: 'red_candle', name: 'Red candle', examine: 'Tallow on a plain wick. It burns a low, smoky red.', icon: 'candle:red', value: 3, trade: 'craft' },
  { id: 'white_candle', name: 'White candle', examine: 'Beeswax on a plain wick. A steady white flame.', icon: 'candle:white', value: 5, trade: 'craft' },
  { id: 'green_candle', name: 'Green candle', examine: 'Beeswax on a salted wick. The flame is the green of deep water.', icon: 'candle:green', value: 6, trade: 'craft' },
  { id: 'sputter_candle', name: 'Sputtering candle', examine: 'Tallow on a salted wick. It hisses, spits and smells of a wet dog.', icon: 'candle:sputter', value: 4 },
  { id: 'lumpy_candle', name: 'Lumpy candle', examine: 'It came out of the mould the wrong shape and the wrong colour. It still burns, sort of.', icon: 'candle:lumpy', value: 1 },
  { id: 'hesper_letter', name: "Hesper's letter", examine: "An old letter from Corra's loft, from Hesper to her sister. It's about candles.", icon: 'letter', value: 0, tradeable: false, lore: 'hesper_1' },
  { id: 'hesper_letter_2', name: "Hesper's second letter", examine: 'Kept by the Lantern Order for longer than anyone remembers.', icon: 'letter', value: 0, tradeable: false, lore: 'hesper_2' },
  { id: 'give_rhyme', name: 'Give rhyme', examine: "Bess's granny's Harvest Give rhyme, written out on the back of a flour bag.", icon: 'letter:rhyme', value: 0, tradeable: false, lore: 'rhymes_1' },
  { id: 'hesper_mould', name: "Hesper's mould", examine: 'A tin candle mould, old and dented, with an H scratched on the base.', icon: 'mould', value: 0, tradeable: false },
  { id: 'hesper_candle', name: "Hesper's candle", examine: 'Three white, one red, green at the heart. It has never been lit.', icon: 'candle:hesper', value: 0, tradeable: false },
  { id: 'hesper_candle_lit', name: "Hesper's candle (lit)", examine: 'Lit from the altar flame. It burns gold, and it does not flicker.', icon: 'candle:gold', value: 0, tradeable: false },
  // Weeds and Wonders: Wynne's herb walk
  { id: 'sweet_cicely', name: 'Sweet cicely', examine: 'Lacy leaves that smell of aniseed. Sweet enough to chew.', icon: 'herb:cicely', value: 6 },
  { id: 'hemlock', name: 'Hemlock', examine: 'Lacy like cicely, but the stem is blotched purple and it smells of mice. Do not chew.', icon: 'herb:hemlock', value: 1 },
  { id: 'feverfew', name: 'Feverfew', examine: 'Little daisies and a bitter smell. Good for headaches, Wynne says.', icon: 'herb:feverfew', value: 6 },
  { id: 'chamomile', name: 'Chamomile', examine: 'Little daisies that smell of apples. Sweet, not bitter.', icon: 'herb:chamomile', value: 5 },
  { id: 'comfrey', name: 'Comfrey', examine: 'Soft, hairy leaves and purple bells. Knitbone, the old folk call it.', icon: 'herb:comfrey', value: 7 },
  { id: 'foxglove', name: 'Foxglove', examine: 'Tall spires of speckled bells. Pretty, and poison.', icon: 'herb:foxglove', value: 1 },
  // Spellbound: Tobiah's glyphs
  { id: 'stone_glyph', name: 'Stone glyph', examine: 'A chip of slate carved with the sign of stone. Spells use it up.', icon: 'glyph:stone', value: 4, stackable: true },
  { id: 'ember_glyph', name: 'Ember glyph', examine: 'A chip of slate carved with the sign of fire. Spells use it up.', icon: 'glyph:ember', value: 5, stackable: true },
  { id: 'frog_wil', name: 'Wil (a frog)', examine: 'A frog with a very worried expression. It is wearing a tiny apprentice\'s scarf.', icon: 'frog', value: 0, tradeable: false },
  // Cord's Warning
  { id: 'tams_pouch', name: "Tam's pouch", examine: 'A grubby little pouch, heavier than it looks.', icon: 'pouch', value: 0, tradeable: false },
  { id: 'glass_token', name: 'Glass token', examine: 'A smooth disc of green glass, stamped with a hand. Cord will want to see this.', icon: 'token', value: 0, tradeable: false },
  // Bandages
  { id: 'linen', name: 'Linen', examine: 'A length of clean linen. Cut it with a knife to make bandages.', icon: 'linen', value: 2, trade: 'craft' },
  { id: 'bandage', name: 'Bandage', examine: 'A clean linen bandage. Apply it to stop bleeding and heal a little.', icon: 'bandage', value: 3, food: { heals: 3, verb: 'Apply' } },
  { id: 'comfrey_bandage', name: 'Comfrey bandage', examine: 'A bandage packed with comfrey leaf. Heals more than a plain one.', icon: 'bandage:comfrey', value: 12, food: { heals: 6, verb: 'Apply' } },
  // Militia Drill, Harvest Give
  { id: 'militia_jerkin', name: 'Militia jerkin', examine: 'Brindlewick red over boiled leather. Cord had it let out at the shoulders for you.', icon: 'body:leather', value: 0, tradeable: false,
    equip: { slot: 'body', bonuses: { def: 8, atk: 1, str: 1, rng: 2 }, look: { color: '#8a3a2e', trim: '#d8b048', style: 'leather' } } },
  { id: 'red_ribbon', name: 'Red ribbon', examine: 'A length of red silk ribbon.', icon: 'ribbon', value: 4, trade: 'silk' },
  { id: 'golden_grain', name: 'Golden grain', examine: 'A sheaf that shines like late sun. Bess says it is the field saying thank you.', icon: 'grain:gold', value: 0, tradeable: false },
  // Lamp Roads, What Grisk Ate
  { id: 'sealed_parcel', name: 'Sealed parcel', examine: 'Wrapped in oilcloth and sealed with a candle stub, burning. Hurry.', icon: 'parcel', value: 0, tradeable: false },
  { id: 'humming_chip', name: 'Humming chip', examine: "The glass chip from Grisk's crown. Hum to it, and it hums back.", icon: 'chip', value: 0, tradeable: false, use: 'Hum' },
  { id: 'glass_sliver', name: 'Glass sliver', examine: 'A sliver of the same strange glass. It hums a little tune when it is near its kin.', icon: 'sliver', value: 0, tradeable: false },
  ...warbone(),
  ...armourSet('iron', 'Iron', 10, 1.6, 3, 'Sturdy iron'),
  ...armourSet('steel', 'Steel', 20, 2.3, 8, 'Polished steel'),
  ...armourSet('cobalt', 'Cobalt', 30, 3.1, 20, 'Deep-blue cobalt, crested'),
  ...metalWeapons('iron', 10, 4, 3, ['dagger']),
  ...metalWeapons('steel', 20, 8, 8, ['dagger', 'sword', 'falchion', 'flail', 'bill']),
  ...metalWeapons('cobalt', 30, 12, 20, ['dagger', 'sword', 'falchion', 'flail', 'bill']),
  ...metalWeapons('bronze', 1, 0, 1, ['warhammer', 'poleaxe']),
  ...metalWeapons('iron', 10, 4, 3, ['warhammer', 'poleaxe']),
  ...metalWeapons('steel', 20, 8, 8, ['warhammer', 'poleaxe']),
  ...metalWeapons('cobalt', 30, 12, 20, ['warhammer', 'poleaxe']),

  // Boss uniques: each boss drops what it fights with (docs/04 §3). Grisk's sceptre, a bent drain fork.
  { id: 'grisk_fork', name: "Grisk's drain-fork", examine: 'The Rat-King\'s sceptre: an iron fork from a drain, bent and polished with love. Rats know it, and fear it. Reaches two tiles; needs both hands.', icon: 'fork:grisk', value: 400, unique: true, uniqueSource: 'Rat-King Grisk',
    equip: { slot: 'weapon', reqs: { attack: 12 }, bonuses: { atk: 12, str: 13 }, speed: 5, twoHanded: true, bane: 'rat' } },
  // Skarg's cleaver: the Warchief's own blade (docs/04 §3, docs/03 §4). Edge: the cleave strikes true against goblinkin.
  { id: 'skarg_cleaver', name: "Skarg's Cleaver", examine: "The Warchief's own blade: a slab of iron on a bound haft, notched by a hundred fights. Heavy, with a bite that goblins know too well. Needs both hands.", icon: 'axe:skarg', value: 900, unique: true, uniqueSource: 'Skarg the Warchief',
    equip: { slot: 'weapon', reqs: { attack: 20 }, bonuses: { atk: 17, str: 22 }, speed: 5, twoHanded: true } },
  { id: 'skarg_horn', name: "Skarg's war-horn", examine: 'A ram’s horn banded in iron, still warm from a goblin’s breath. Whoever holds it, the war-band follows. Quest item.', icon: 'horn', value: 0, tradeable: false },
  { id: 'nikks_shiv', name: "Nikk's Shiv", examine: 'A long dagger ground from a cleaver’s broken end and wrapped in goblin cord. Fast, mean, and made by someone who runs.', icon: 'dagger:nikk', value: 700, unique: true, uniqueSource: 'Quests',
    equip: { slot: 'weapon', reqs: { attack: 20 }, bonuses: { atk: 16, str: 14 }, speed: 3 } },
  // Boss uniques (their bosses arrive in later phases; obtainable with the dev console for now)
  { id: 'kragmaw_plate', name: 'Kragmaw Plate', examine: 'Hammered from the hide-plates of a beast that should not exist.', icon: 'body:kragmaw', value: 60000, unique: true, uniqueSource: 'Kragmaw the Rock Wyrm',
    equip: { slot: 'body', reqs: { defence: 65 }, bonuses: { def: 78, str: 2 } } },
  { id: 'crucible_cape', name: 'Crucible Cape', examine: 'Still warm from the thirtieth wave.', icon: 'cape:crucible', value: 0, tradeable: false, unique: true, uniqueSource: 'The Crucible (wave 30)',
    equip: { slot: 'cape', bonuses: { atk: 4, str: 4, def: 11 } } },
];

function metalWeapons(mat: string, level: number, bonus: number, price: number, kinds: string[]): ItemDef[] {
  const bases: Record<string, { atk: number; str: number; value: number; speed: number; twoHanded?: boolean }> = {
    dagger: { atk: 4, str: 3, value: 15, speed: 4 },
    sword: { atk: 6, str: 5, value: 26, speed: 4 },
    falchion: { atk: 5, str: 8, value: 30, speed: 4 },
    flail: { atk: 5, str: 6, value: 24, speed: 4 },
    bill: { atk: 7, str: 8, value: 30, speed: 5, twoHanded: true },
    warhammer: { atk: 6, str: 14, value: 55, speed: 6, twoHanded: true },
    poleaxe: { atk: 8, str: 12, value: 55, speed: 6, twoHanded: true },
  };
  return kinds.map((kind) => {
    const b = bases[kind], name = `${mat[0].toUpperCase()}${mat.slice(1)} ${kind}`;
    const examine = kind === 'warhammer' ? `A heavy ${mat} warhammer. Damaging blows can stagger a foe; needs both hands.`
      : kind === 'poleaxe' ? `A ${mat} poleaxe with spike, axe and hammer. Needs both hands.` : `A ${mat} ${kind}.`;
    return { id: `${mat}_${kind}`, name, examine, icon: `${kind}:${mat}`, trade: 'metal',
      value: b.value * price, equip: { slot: 'weapon', reqs: { attack: level }, bonuses: { atk: b.atk + bonus, str: b.str + bonus }, speed: b.speed, twoHanded: b.twoHanded } };
  });
}

function longbows(): ItemDef[] {
  return ([['longbow', 'wood', 1, 70, 9], ['oak_longbow', 'oak', 10, 110, 13],
    ['willow_longbow', 'willow', 20, 170, 17]] as const).map(([id, mat, level, value, rng]) => ({
    id, name: `${mat === 'wood' ? '' : `${mat[0].toUpperCase()}${mat.slice(1)} `}longbow`,
    examine: 'A long-reaching war bow. Slow, powerful and held in both hands.', icon: `longbow:${mat}`,
    value, trade: 'ranged', equip: { slot: 'weapon', reqs: { ranged: level }, bonuses: { rng, rngStr: 4 }, speed: 6, range: 10, twoHanded: true },
  }));
}

function crossbows(): ItemDef[] {
  return ([['bronze', 1, 60, 14], ['iron', 10, 100, 19], ['steel', 20, 180, 24], ['cobalt', 30, 350, 29]] as const)
    .map(([mat, level, value, rng]) => ({
      id: `${mat}_crossbow`, name: `${mat[0].toUpperCase()}${mat.slice(1)} crossbow`,
      examine: 'A crossbow that fires bolts. It can be used with a shield.', icon: `crossbow:${mat}`,
      value, trade: 'ranged', equip: { slot: 'weapon', reqs: { ranged: level }, bonuses: { rng }, speed: 5, range: 7 },
    }));
}

function bolts(): ItemDef[] {
  return ([['bronze', 1, 2, 7], ['iron', 10, 2, 10], ['steel', 20, 3, 13], ['cobalt', 30, 7, 16]] as const)
    .map(([mat, level, value, rngStr]) => ({
      id: `${mat}_bolt`, name: `${mat[0].toUpperCase()}${mat.slice(1)} bolts`,
      examine: 'Short bolts for a crossbow.', icon: `bolt:${mat}`, value, stackable: true, trade: 'ranged',
      equip: { slot: 'ammo', reqs: { ranged: level }, bonuses: { rngStr } },
    }));
}

/**
 * Helm, platebody and platelegs for one smithing tier, scaled from bronze: `k` scales defence,
 * `price` scales value (the tier ladder: iron ×3, steel ×8, cobalt ×20).
 */
/**
 * Warbone (docs/03 §1.1, tier 1): hide plated with bone, dropped by Skarg's war-band. Between iron and
 * steel in weight of defence, and it turns blunt blows and edges well but is thin against arrows and spells,
 * so it rewards choosing the right fights. Wear Defence 15.
 */
function warbone(): ItemDef[] {
  const parts: [string, string, EquipSlot, number, number][] = [
    ['helm', 'Warbone helm', 'head', 6, 500], ['platebody', 'Warbone platebody', 'body', 20, 1600], ['platelegs', 'Warbone platelegs', 'legs', 12, 1000],
  ];
  return parts.map(([kind, name, slot, def, value]) => ({
    id: `warbone_${kind}`, name, examine: 'Boiled hide studded with the bones of the war-band’s kills. It stops a club or a blade well, and arrows and spells less so.',
    icon: `${kind === 'platebody' ? 'body' : kind === 'platelegs' ? 'legs' : 'helm'}:warbone`, value, trade: 'metal' as const,
    equip: { slot, reqs: { defence: 15 }, bonuses: { def, defT: { blunt: Math.round(def * 0.2), edge: Math.round(def * 0.1), ranged: -Math.round(def * 0.1), magic: -Math.round(def * 0.2) } } },
  }));
}

function armourSet(mat: string, name: string, level: number, k: number, price: number, flavour: string): ItemDef[] {
  const reqs = { defence: level };
  return [
    { id: `${mat}_helm`, trade: 'metal', name: `${name} helm`, examine: `${flavour} helm.`, icon: `helm:${mat}`, value: 24 * price,
      equip: { slot: 'head', reqs, bonuses: { def: Math.round(3 * k) } } },
    { id: `${mat}_platebody`, trade: 'metal', name: `${name} platebody`, examine: `${flavour} armour.`, icon: `body:${mat}`, value: 80 * price,
      equip: { slot: 'body', reqs, bonuses: { def: Math.round(10 * k) } } },
    { id: `${mat}_platelegs`, trade: 'metal', name: `${name} platelegs`, examine: `${flavour} leg armour.`, icon: `legs:${mat}`, value: 52 * price,
      equip: { slot: 'legs', reqs, bonuses: { def: Math.round(6 * k) } } },
  ];
}

/**
 * Defence per type (docs/03 §1.2), worked out from what armour is made of, as shares of its `def`:
 * plate turns an edge and arrows but not a blunt blow or spells, leather turns spells, robes turn melee.
 * Items that list their own `defT` keep it.
 */
export const ARMOUR_PROFILES: Record<'plate' | 'leather' | 'robe' | 'shield', Record<DamageType, number>> = {
  plate: { point: 1, edge: 1.15, blunt: 0.75, ranged: 1.2, magic: 0.5 },
  leather: { point: 0.9, edge: 0.85, blunt: 0.9, ranged: 0.8, magic: 1.2 },
  robe: { point: 1.1, edge: 1.1, blunt: 1.1, ranged: 0.6, magic: 1 },
  shield: { point: 1, edge: 1, blunt: 1, ranged: 1.1, magic: 1 },
};

/** Which profile a piece of armour takes, from its icon (`body:leather`, `shield:wood`) or its look. */
export function armourProfile(d: ItemDef): keyof typeof ARMOUR_PROFILES | null {
  const e = d.equip;
  if (!e || !(e.bonuses.def ?? 0) || e.slot === 'weapon' || e.slot === 'ammo') return null;
  const [kind, mat] = d.icon.split(':');
  if (kind === 'shield') return 'shield';
  if (mat === 'leather' || e.look?.style === 'leather') return 'leather';
  if (mat === 'robe' || e.look?.style === 'robe') return 'robe';
  if (['helm', 'body', 'legs'].includes(kind)) return 'plate';
  return null;
}

// Items added by region packs (`regions/<id>/items/items-*.ts` exporting `*_ITEMS`).
defs.push(...discoverLists<ItemDef>(import.meta.glob('./regions/*/items/items-*.ts', { eager: true }), '_ITEMS'));

for (const d of defs) {
  const prof = armourProfile(d);
  if (!prof || d.equip!.bonuses.defT) continue;
  const def = d.equip!.bonuses.def ?? 0;
  const defT: Partial<Record<DamageType, number>> = {};
  for (const [t, k] of Object.entries(ARMOUR_PROFILES[prof]) as [DamageType, number][]) {
    const v = Math.round(def * (k - 1));
    if (v) defT[t] = v;
  }
  d.equip!.bonuses = { ...d.equip!.bonuses, defT };
}

export const ITEMS: Record<string, ItemDef> = Object.fromEntries(defs.map((d) => [d.id, d]));

/** The id of an item's bank bundle. */
export const bundleId = (id: string) => `bundle:${id}`;
/**
 * Bank bundles: anything that doesn't stack and can be sold can be withdrawn tied up in twine, as
 * one stacking slot. It sells as the item and turns back into the item when banked, but can't be
 * eaten, worn or used. A separate id, so nothing that counts the real item ever counts a bundle.
 */
for (const d of defs) {
  if (d.stackable || d.tradeable === false || d.lore) continue;
  ITEMS[bundleId(d.id)] = {
    id: bundleId(d.id), name: `${d.name} (bundle)`, icon: `bundle:${d.icon}`, value: d.value, stackable: true,
    examine: `${d.name}, tied up in twine. Shops buy it as it is; a bank unties it.`, trade: d.trade, unique: d.unique, uniqueSource: d.uniqueSource, bundleOf: d.id,
  };
}

/** Bank tabs. Every item falls in exactly one, worked out from what it is. */
export const ITEM_CATEGORIES = ['gear', 'ammo', 'food', 'materials', 'tools', 'misc'] as const;
export type ItemCategory = (typeof ITEM_CATEGORIES)[number];

export function itemCategory(d: ItemDef): ItemCategory {
  if (d.bundleOf) return itemCategory(ITEMS[d.bundleOf]);
  if (d.tool || ['hammer', 'knife', 'needle', 'thread', 'fishing_bait', 'tinderbox', 'bucket', 'jug'].includes(d.id)) return 'tools';
  if (d.equip?.slot === 'ammo' || d.id.includes('arrow') || d.id.endsWith('_glyph') || d.id === 'sling_stones') return 'ammo';
  if (d.equip) return 'gear';
  if (d.food || d.id.startsWith('raw_') || d.id === 'burnt_food') return 'food';
  if (/_ore$|logs$|_bar$|hide$|^plank$|^spider_silk$|^leather$|^marrowleaf$|^sweet_cicely$|^hemlock$|^feverfew$|^chamomile$|^comfrey$|^foxglove$|^tallow$|^beeswax$|wick$|^linen$|^red_ribbon$|^feather$|^bones$|^silk$|^spice$|^grain$|^sapphire$|^emerald$|^flour$/.test(d.id)) return 'materials';
  return 'misc';
}

export function item(id: string): ItemDef {
  const d = ITEMS[id];
  if (!d) throw new Error(`Unknown item: ${id}`);
  return d;
}
