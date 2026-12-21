import type { Skill } from '../game/skills';
import { discoverRecords } from './registry';

/*
 * The quest trees and the main story (docs/05-quests.md; full stories in docs/lore/04-quests.md).
 * Each tree has 7 tiers and a Mastery quest (tier 8, shown as ★). Finishing a tier unlocks the
 * next; from tier 4 up, most tiers also need a tier of another tree or a main-story chapter.
 * A tier with no `quest` isn't built yet: the journal shows only its number, label and needs.
 */

export const LABELS = ['Novice', 'Adept', 'Veteran', 'Master', 'Legend', 'Grandmaster'] as const;
export type Label = (typeof LABELS)[number];

/** The difficulty ladder: the label of each tier (index 0 = tier 1, index 7 = Mastery). */
export const LADDER: Label[] = ['Novice', 'Novice', 'Adept', 'Veteran', 'Veteran', 'Master', 'Legend', 'Grandmaster'];
export const MASTERY = 8;

/**
 * Something a tier or chapter needs, besides the tier before it:
 * a skill level, a level in any one of several skills, a combat level, a tier of a tree,
 * a chapter, a number of different trees finished up to a tier, or any one of several needs.
 */
export type Need =
  | { skill: Skill; level: number }
  | { anyOf: Skill[]; level: number }
  | { combat: number }
  | { tree: string; tier: number }
  | { chapter: number }
  | { trees: number; tier: number }
  | { either: Need[] };

export interface TierDef {
  /** 1–7, or 8 for the Mastery quest. */
  tier: number;
  name: string;
  /** The quest that plays this tier, once built. */
  quest?: string;
  needs: Need[];
}

export interface TreeDef {
  id: string;
  name: string;
  /** The skills the tree trains; the first gives the tree its icon. */
  skills: Skill[];
  tiers: TierDef[];
}

export interface ChapterDef {
  n: number;
  name: string;
  quest?: string;
  label: Label;
  needs: Need[];
  /** The waking stage the world reaches when this chapter is finished. */
  wakes?: 'Stirring' | 'Singing';
}

const lv = (skill: Skill, level: number): Need => ({ skill, level });
/** Both skills of a paired tree. */
const pair = (a: Skill, b: Skill, la: number, lb: number): Need[] => [lv(a, la), lv(b, lb)];
const tr = (tree: string, tier: number): Need => ({ tree, tier });
const ch = (chapter: number): Need => ({ chapter });

/** Builds a tree's 8 tiers from [name, needs, quest?] rows. */
function tree(id: string, name: string, skills: Skill[], rows: [string, Need[], string?][]): TreeDef {
  return { id, name, skills, tiers: rows.map(([n, needs, quest], i) => ({ tier: i + 1, name: n, needs, quest })) };
}

const MELEE: Skill[] = ['attack', 'strength', 'defence'];

export const TREES: TreeDef[] = [
  tree('deep', 'The Deep', ['mining', 'smithing'], [
    ['Ore and Anvil', pair('mining', 'smithing', 1, 1), 'ore_and_anvil'],
    ['The Copper Seam', pair('mining', 'smithing', 10, 8), 'copper_seam'],
    ['The Company Way', pair('mining', 'smithing', 25, 22), 'company_way'],
    ["Granna's Seal", [...pair('mining', 'smithing', 40, 38), tr('courier', 3)]],
    ['Fire for the Halls', [...pair('mining', 'smithing', 55, 52), tr('tide', 4)]],
    ["The Foremen's Logs", [...pair('mining', 'smithing', 70, 68), ch(8)]],
    ['The First Forge', [...pair('mining', 'smithing', 85, 82), tr('glass', 6)]],
    ['Song of the Deep', pair('mining', 'smithing', 99, 99)],
  ]),
  tree('tide', 'Tide & Hearth', ['fishing', 'cooking'], [
    ['Mending Ways', [lv('fishing', 1)], 'mending_ways'],
    ['Tall Tales', [lv('fishing', 10)], 'tall_tales'],
    ['First One Back', pair('fishing', 'cooking', 25, 20)],
    ['Harbour Dues', [...pair('fishing', 'cooking', 40, 35), { either: [tr('fingers', 2), tr('vigil', 3)] }]],
    ['Bread That Keeps', [...pair('fishing', 'cooking', 55, 55), tr('field', 4)]],
    ['The Singing Fish', [...pair('fishing', 'cooking', 70, 68), ch(9)]],
    ['Salt and Ember', [...pair('fishing', 'cooking', 85, 85), tr('courier', 5)]],
    ["The Tide's Table", pair('fishing', 'cooking', 99, 99)],
  ]),
  tree('glass', 'Hide & Glass', ['hunting', 'crafting'], [
    ['Wick and Wax', [lv('crafting', 1)], 'wick_and_wax'],
    ['Tracks in the Moss', pair('hunting', 'crafting', 10, 8), 'tracks_in_the_moss'],
    ['Clear as Glass', pair('hunting', 'crafting', 25, 25)],
    ['The Glass Hunt', [...pair('hunting', 'crafting', 40, 40), tr('fingers', 3)]],
    ['Feathers on the Wind', [...pair('hunting', 'crafting', 55, 52), tr('shot', 4)]],
    ['What the Glass Held', [...pair('hunting', 'crafting', 70, 70), ch(9)]],
    ['The Lens', [...pair('hunting', 'crafting', 85, 85), tr('deep', 6)]],
    ['Many Hands', pair('hunting', 'crafting', 99, 99)],
  ]),
  tree('root', 'Root & Remedy', ['foraging', 'alchemy'], [
    ['Weeds and Wonders', [lv('foraging', 1)], 'weeds_and_wonders'],
    ["Take What's Given", pair('foraging', 'alchemy', 10, 5), 'take_whats_given'],
    ['Toil and Trouble', pair('foraging', 'alchemy', 25, 22)],
    ["The Hag's Kettle", [...pair('foraging', 'alchemy', 40, 40), tr('glyph', 3)]],
    ['Fairy Rings', [...pair('foraging', 'alchemy', 55, 52), tr('bough', 4)]],
    ['The Stillsong Recipe', [...pair('foraging', 'alchemy', 70, 70), ch(10)]],
    ['The Ring of the Give', [...pair('foraging', 'alchemy', 85, 85), tr('field', 6)]],
    ['The Green Remembers', pair('foraging', 'alchemy', 99, 99)],
  ]),
  tree('bough', 'Bough & Bow', ['woodcutting', 'fletching'], [
    ['Feathers and Flight', [lv('woodcutting', 1)], 'feathers_and_flight'],
    ["The Woodcutters' Camp", pair('woodcutting', 'fletching', 10, 8), 'woodcutters_camp'],
    ['The Sleeping Grove', [...pair('woodcutting', 'fletching', 25, 22), ch(3)], 'sleeping_grove'],
    ['Straight Branches', pair('woodcutting', 'fletching', 40, 38)],
    ['Orrin Wakes', [...pair('woodcutting', 'fletching', 55, 55), tr('root', 4), ch(6)]],
    ['Arrows for the Wardens', [...pair('woodcutting', 'fletching', 70, 70), tr('shot', 5)]],
    ['Song-tipped', [...pair('woodcutting', 'fletching', 85, 85), tr('glyph', 6)]],
    ['Heartwood', pair('woodcutting', 'fletching', 99, 99)],
  ]),
  tree('glyph', 'The Glyph Tree', ['magic', 'inscription'], [
    ['Spellbound', [lv('magic', 1)], 'spellbound'],
    ['Scratch and Catch', pair('magic', 'inscription', 10, 5), 'scratch_and_catch'],
    ['The Unreadable Stones', pair('magic', 'inscription', 25, 25)],
    ["Tobiah's Suspicion", [...pair('magic', 'inscription', 40, 40), ch(6)]],
    ['The Lament', [...pair('magic', 'inscription', 55, 55), tr('root', 4)]],
    ['The Archive Glyph', [...pair('magic', 'inscription', 70, 70), ch(7)]],
    ['The Glyphscribe', [...pair('magic', 'inscription', 85, 85), tr('vigil', 6)]],
    ['The Whole Choir', pair('magic', 'inscription', 99, 99)],
  ]),
  tree('field', 'The Field', ['farming'], [
    ['Flour Power', [lv('farming', 1)], 'flour_power'],
    ['Harvest Give', [lv('farming', 10)], 'harvest_give'],
    ['Seeds Through the Dark', [lv('farming', 25)]],
    ['The Windmill on Windless Nights', [lv('farming', 40), tr('courier', 3)]],
    ["Odo's Orchard", [lv('farming', 55), tr('root', 4)]],
    ['The Greying Field', [lv('farming', 70), ch(10)]],
    ['Green in the Furrow', [lv('farming', 85), tr('bough', 6)]],
    ['Mother Field', [lv('farming', 99)]],
  ]),
  tree('courier', "The Courier's Road", ['agility'], [
    ['The Unfinished Map', [], 'unfinished_map'],
    ['Lamp Roads', [lv('agility', 10)], 'lamp_roads'],
    ['Dark-Winter Runners', [lv('agility', 25)]],
    ['Over the Mere', [lv('agility', 40), tr('tide', 3)]],
    ['Highmoor Rooftops', [lv('agility', 55), ch(7)]],
    ['The First Glide', [lv('agility', 70), tr('shot', 5), ch(9)]],
    ['Song-Winds', [lv('agility', 85), tr('glyph', 6)]],
    ['Every Road', [lv('agility', 99)]],
  ]),
  tree('fingers', 'Light Fingers', ['thieving'], [
    ["Cord's Warning", [lv('thieving', 1)], 'cords_warning'],
    ['Cargo of Secrets', [lv('thieving', 10)]],
    ['The Cache', [lv('thieving', 25)]],
    ['Desert Rules', [lv('thieving', 40), tr('courier', 3)]],
    ['The Charter', [lv('thieving', 55), tr('deep', 3)]],
    ['Into the Archive', [lv('thieving', 70)]],
    ['The Glass Throne', [lv('thieving', 85)]],
    ['Nothing Taken', [lv('thieving', 99)]],
  ]),
  tree('vigil', 'The Vigil', ['devotion'], [
    ["The Lantern's Light", [lv('devotion', 1)], 'lanterns_light'],
    ["Hesper's Candle", [lv('devotion', 10), tr('glass', 1)], 'hespers_candle'],
    ['Five Faiths', [lv('devotion', 25)]],
    ['The Snuff', [lv('devotion', 40), ch(6)]],
    ['Prayer Is a Give', [lv('devotion', 55), tr('root', 5)]],
    ['The Mother House', [lv('devotion', 70), ch(7)]],
    ["Hesper's Lantern", [lv('devotion', 85), tr('glyph', 6)]],
    ['The Long Vigil', [lv('devotion', 99)]],
  ]),
  tree('war', 'The Glass War Schools', MELEE, [
    ['Militia Drill', [{ anyOf: MELEE, level: 5 }], 'militia_drill'],
    ['The Old Forms', [lv('attack', 15)], 'old_forms'],
    ['The Hill Fort', [lv('strength', 25)], 'hill_fort'],
    ['Shield Wall', [lv('defence', 40), tr('deep', 3)]],
    ['The Duel', [lv('attack', 55), lv('strength', 50)]],
    ['The Last Flask', [lv('attack', 70), lv('strength', 70), lv('defence', 70), ch(8)]],
    ['Gauntlets of the Wars', [lv('attack', 85), lv('strength', 85), lv('defence', 85)]],
    ['Masters of Three', [{ anyOf: MELEE, level: 99 }]],
  ]),
  tree('healers', 'The Winter Healers', ['vitality'], [
    ['Bandages', [lv('vitality', 1)], 'bandages'],
    ['Dark-Winter Remedies', [lv('vitality', 10)]],
    ['Fever in Fenwick', [lv('vitality', 25), tr('root', 2)]],
    ['The Cold Ward', [lv('vitality', 40)]],
    ['Hollin Sap', [lv('vitality', 55), tr('bough', 3)]],
    ["The Healer's Road", [lv('vitality', 70), ch(9)]],
    ['Warmth Within', [lv('vitality', 85)]],
    ['Unbroken', [lv('vitality', 99)]],
  ]),
  tree('shot', 'Straight Shot', ['ranged'], [
    ['Feathers and Flight', [lv('ranged', 1)], 'feathers_and_flight'],
    ['Lost in the Woods', [lv('ranged', 10)], 'lost_in_the_woods'],
    ['Wolf at the Door', [lv('ranged', 25)], 'wolf_at_the_door'],
    ['Rimeholt Trial', [lv('ranged', 40)]],
    ["The Warden's Oath", [lv('ranged', 55), tr('courier', 4)]],
    ['Gale Archery', [lv('ranged', 70), ch(9)]],
    ['The Draw', [lv('ranged', 85)]],
    ['True Flight', [lv('ranged', 99)]],
  ]),
  tree('shard', 'The Shard Hunt', ['slaying'], [
    ['Rats in the Cellar', [], 'rats_in_cellar'],
    // Slaying can't be trained before its tasks begin (in this tier), so the gate is combat.
    ['What Grisk Ate', [{ combat: 15 }], 'what_grisk_ate'],
    ['The Bold Beasts', [lv('slaying', 25)]],
    ['Free or Fell', [lv('slaying', 40), tr('root', 3)]],
    ["The Hunter's Mark", [lv('slaying', 55)]],
    ['Shard-Sick', [lv('slaying', 70), ch(10)]],
    ["The Slayer's Helm", [lv('slaying', 85)]],
    ['The Last Beast', [lv('slaying', 99)]],
  ]),
];

export const TREE: Record<string, TreeDef> = Object.fromEntries(TREES.map((t) => [t.id, t]));

/** The main story, *The Listener's Song*. Each chapter also needs the one before it. */
export const CHAPTERS: ChapterDef[] = [
  { n: 1, name: 'Washed Ashore', quest: 'washed_ashore', label: 'Novice', needs: [] },
  { n: 2, name: "The Lantern's Call", quest: 'lanterns_call', label: 'Novice', needs: [] },
  { n: 3, name: 'The Elder Stump', quest: 'elder_stump', label: 'Adept', needs: [{ either: [tr('bough', 2), tr('root', 2)] }] },
  { n: 4, name: 'Tap Twice', quest: 'tap_twice', label: 'Adept', needs: [tr('deep', 2)] },
  { n: 5, name: 'Thornheart', quest: 'thornheart', label: 'Veteran', needs: [{ combat: 30 }, { trees: 1, tier: 3 }], wakes: 'Stirring' },
  { n: 6, name: "The Lady's Light", label: 'Veteran', needs: [{ trees: 3, tier: 3 }] },
  { n: 7, name: 'The Sealed Archive', label: 'Master', needs: [{ either: [tr('fingers', 4), tr('vigil', 4)] }] },
  { n: 8, name: 'The Halls Below', label: 'Master', needs: [tr('deep', 4)] },
  { n: 9, name: 'Wind and Wave', label: 'Master', needs: [{ trees: 2, tier: 5 }] },
  { n: 10, name: 'The Greying', label: 'Legend', needs: [{ trees: 3, tier: 5 }], wakes: 'Singing' },
  { n: 11, name: 'Remaking', label: 'Legend', needs: [tr('deep', 6), tr('glass', 6), tr('tide', 6), { either: [tr('courier', 6), tr('shot', 6)] }] },
  { n: 12, name: 'Auren Below', label: 'Legend', needs: [{ combat: 85 }] },
];

/** Quests outside the trees and the story: the tutorial and side quests. */
export const SIDE_QUESTS: Record<string, 'Tutorial' | 'Side quest'> = {
  safe_keeping: 'Tutorial',
  hens_tale: 'Side quest',
  // Packs list theirs in `regions/<id>/quests/side-*.ts` (data only) as an exported `*_SIDE_QUESTS` record.
  ...discoverRecords<'Tutorial' | 'Side quest'>(import.meta.glob('./regions/*/quests/side-*.ts', { eager: true }), '_SIDE_QUESTS'),
};

/** Where a quest sits: the tree tiers it plays (a quest can count in two trees), or its chapter. */
export interface QuestPlaceInfo { tiers: { tree: TreeDef; tier: TierDef }[]; chapter?: ChapterDef }

export const QUEST_PLACE: Record<string, QuestPlaceInfo> = (() => {
  const out: Record<string, QuestPlaceInfo> = {};
  const at = (id: string) => { out[id] ??= { tiers: [] }; return out[id]; };
  for (const t of TREES) for (const tier of t.tiers) if (tier.quest) at(tier.quest).tiers.push({ tree: t, tier });
  for (const c of CHAPTERS) if (c.quest) at(c.quest).chapter = c;
  return out;
})();
