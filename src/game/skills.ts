/** All 22 skills, grouped: combat · gathering · artisan · support (see docs/02-skills.md). */
export const SKILLS = [
  'attack', 'strength', 'defence', 'vitality', 'ranged', 'magic', 'devotion',
  'mining', 'fishing', 'woodcutting', 'foraging', 'hunting',
  'smithing', 'cooking', 'fletching', 'crafting', 'alchemy', 'inscription',
  'agility', 'thieving', 'slaying', 'farming',
] as const;
export type Skill = (typeof SKILLS)[number];

export const SKILL_NAMES: Record<Skill, string> = {
  attack: 'Attack', strength: 'Strength', defence: 'Defence', vitality: 'Vitality',
  ranged: 'Ranged', magic: 'Magic', devotion: 'Devotion',
  mining: 'Mining', fishing: 'Fishing', woodcutting: 'Woodcutting', foraging: 'Foraging', hunting: 'Hunting',
  smithing: 'Smithing', cooking: 'Cooking', fletching: 'Fletching', crafting: 'Crafting', alchemy: 'Alchemy', inscription: 'Inscription',
  agility: 'Agility', thieving: 'Thieving', slaying: 'Slaying', farming: 'Farming',
};

/** How to train each skill right now, shown in the Skills tab. */
export const SKILL_HOWTO: Record<Skill, string> = {
  attack: 'Fight in the <b>Accurate</b> style (Combat tab). Higher Attack lets you wield better weapons and hit more often.',
  strength: 'Fight in the <b>Aggressive</b> style (Combat tab). Higher Strength means bigger hits.',
  defence: 'Fight in the <b>Defensive</b> style (Combat tab). Higher Defence lets you wear better armour and get hit less.',
  vitality: 'Grows a little with every hit you land, whatever the style. Your Vitality level is your maximum hitpoints.',
  ranged: 'Wield a <b>bow</b> and wear <b>arrows</b> in the ammo slot, then attack from up to 7 tiles away. Ash the Bowyer teaches the basics.',
  magic: 'Choose a spell in the <b>Magic tab</b> and attack: each cast uses glyphs. Sister Maren at the shrine teaches the basics and gives glyphs; Tobiah in Gullwind sells them once you have helped him.',
  devotion: '<b>Offer bones</b> at a shrine (tap it, or use bones on it). Blessings in the <b>Devotion tab</b> use Devotion points; <b>Pray</b> at a shrine to restore them.',
  mining: 'Tap a rock with a <b>pickaxe</b> in your pack. Copper and tin are in the quarry south of the village; Brann the Smith teaches the basics.',
  fishing: 'Tap a fishing spot with a <b>small net</b> in your pack. The east dock has shrimp, and sardines from level 5.',
  woodcutting: 'Tap a tree with an <b>axe</b> in your pack. Trees grow north of the village; oaks from level 15.',
  foraging: 'Pick herbs and berries from bushes around the village. Thessaly teaches how to leave a redberry when gathering herbs for an extra yield.',
  hunting: 'Follow animal tracks near the Mossgrove woodcutters’ camp. Ranger Ilsa teaches how to read signs and use a reusable snare.',
  smithing: 'Smelt copper and tin into <b>bronze bars</b> at the furnace, then hammer bars into gear on the <b>anvil</b> (needs a hammer). The forge is beside the quarry.',
  cooking: 'Use raw food on the <b>range</b> in the village kitchen (or just tap it). You burn less as your level rises.',
  fletching: 'Use a <b>knife</b> on logs for arrow shafts or a bow, <b>feathers</b> on shafts, then <b>arrowtips</b> on headless arrows. Pick an item, choose Use, then tap the other.',
  crafting: 'Tan <b>hides</b> on the tanning rack in Orla\'s cottage, then use a <b>needle</b> on the leather. Cliff goats in the south-east meadow drop hides.',
  alchemy: 'Use <b>marrowleaf</b> with a <b>jug</b> to make a simple infusion. More brewing arrives in Phase 2.',
  inscription: 'Mine <b>slate</b> near the Mossgrove camp, then use a <b>knife</b> on it to carve gale glyphs. More glyphs arrive in Phase 2.',
  agility: 'Take shortcuts like the <b>stepping stones</b> across the creek. Courses arrive on the mainland.',
  thieving: '<b>Pickpocket</b> islanders (long-press them). Getting caught stuns and hurts you a little.',
  slaying: 'Take a contract from the board in the Gilded Goose (after <i>What Grisk Ate</i>). Kills on contract give Slaying XP, and the board pays when it is done.',
  farming: 'Pick wheat in Miller Bess\'s field beside the Brindlewick windmill. Farming patches arrive in Phase 2.',
};

/**
 * The Skills tab grid, row by row: a combat skill, then a gathering skill and the skill that uses
 * what it gathers (Mining › Smithing). Woodcutting › Fletching sits beside Ranged, which uses the
 * arrows; Inscription sits by Magic, which uses the glyphs. `feeds` marks the gather › make pairs.
 */
export const SKILL_LAYOUT: { skill: Skill; feeds?: true }[][] = [
  [{ skill: 'attack' }, { skill: 'mining', feeds: true }, { skill: 'smithing' }],
  [{ skill: 'strength' }, { skill: 'fishing', feeds: true }, { skill: 'cooking' }],
  [{ skill: 'defence' }, { skill: 'hunting', feeds: true }, { skill: 'crafting' }],
  [{ skill: 'vitality' }, { skill: 'foraging', feeds: true }, { skill: 'alchemy' }],
  [{ skill: 'ranged' }, { skill: 'woodcutting', feeds: true }, { skill: 'fletching' }],
  [{ skill: 'magic' }, { skill: 'inscription' }, { skill: 'farming' }],
  [{ skill: 'devotion' }, { skill: 'agility' }, { skill: 'thieving' }],
  [{ skill: 'slaying' }],
];

export const MAX_LEVEL = 99;

/**
 * XP curve: increments grow ~exponentially (doubling every 8.5 levels) with a small linear term.
 * Level 10 ≈ 1k, 40 ≈ 22k, 70 ≈ 265k, 99 ≈ 2.8M. See docs/02-skills.md.
 */
const XP_TABLE: number[] = (() => {
  const t = [0, 0]; // t[L] = total xp required for level L; levels start at 1
  let acc = 0;
  for (let l = 1; l < MAX_LEVEL; l++) {
    acc += Math.floor(l + 300 * 2 ** (l / 8.5));
    t.push(Math.floor(acc / 4));
  }
  return t;
})();

export function xpForLevel(level: number): number {
  return XP_TABLE[Math.max(1, Math.min(MAX_LEVEL, level))];
}

export function levelForXp(xp: number): number {
  let lo = 1, hi = MAX_LEVEL;
  while (lo < hi) {
    const mid = (lo + hi + 1) >> 1;
    if (XP_TABLE[mid] <= xp) lo = mid; else hi = mid - 1;
  }
  return lo;
}

export function combatLevel(lv: Record<Skill, number>): number {
  const base = (lv.defence + lv.vitality + Math.floor(lv.devotion / 2)) / 4;
  const melee = lv.attack + lv.strength;
  const off = Math.max(melee, lv.ranged * 1.5, lv.magic * 1.5);
  return Math.floor(base + off * 0.325);
}
