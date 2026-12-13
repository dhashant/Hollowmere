import { QUESTS } from '../data/quests';
import { CHAPTERS, LADDER, MASTERY, type Label, type Need, QUEST_PLACE, SIDE_QUESTS, TREE, TREES, type TierDef, type TreeDef } from '../data/trees';
import type { Game } from './game';
import { SKILL_NAMES } from './skills';

/*
 * Quest-tree rules (docs/05-quests.md): what a tier needs, whether it's met, and how each tier
 * stands for the player. Pure functions of game state, so the UI and the tests share them.
 */

export type TierState = 'done' | 'active' | 'open' | 'locked' | 'unbuilt';

const done = (g: Game, quest?: string) => !!quest && !!QUESTS[quest] && g.questStage(quest) >= QUESTS[quest].completeStage;

export const tierLabel = (tier: number): Label => LADDER[tier - 1];
export const tierName = (tier: number) => (tier === MASTERY ? '★ Mastery' : `Tier ${tier}`);

export function tierDone(g: Game, tree: string, tier: number) { return done(g, TREE[tree]?.tiers[tier - 1]?.quest); }
export function chapterDone(g: Game, n: number) { return done(g, CHAPTERS[n - 1]?.quest); }

/** How many different trees are finished up to at least `tier`. */
function treesAtTier(g: Game, tier: number) { return TREES.filter((t) => tierDone(g, t.id, tier)).length; }

export function needMet(g: Game, n: Need): boolean {
  if ('skill' in n) return g.player.levels[n.skill] >= n.level;
  if ('anyOf' in n) return n.anyOf.some((s) => g.player.levels[s] >= n.level);
  if ('combat' in n) return g.combatLevel >= n.combat;
  if ('tree' in n) return tierDone(g, n.tree, n.tier);
  if ('chapter' in n) return chapterDone(g, n.chapter);
  if ('trees' in n) return treesAtTier(g, n.tier) >= n.trees;
  return n.either.some((e) => needMet(g, e));
}

const COUNT = ['', 'one', 'two', 'three', 'four', 'five'];

/** A need in words. Unbuilt tiers and chapters are named only by number, to keep the story fresh. */
export function needText(n: Need): string {
  if ('skill' in n) return `${SKILL_NAMES[n.skill]} ${n.level}`;
  if ('anyOf' in n) {
    const names = n.anyOf.map((s) => SKILL_NAMES[s]);
    return `${names.slice(0, -1).join(', ')} or ${names[names.length - 1]} ${n.level}`;
  }
  if ('combat' in n) return `Combat level ${n.combat}`;
  if ('tree' in n) {
    const t = TREE[n.tree].tiers[n.tier - 1];
    return t.quest && QUESTS[t.quest] ? QUESTS[t.quest].name : `${TREE[n.tree].name}, ${tierName(n.tier).toLowerCase()}`;
  }
  if ('chapter' in n) {
    const c = CHAPTERS[n.chapter - 1];
    return c.quest && QUESTS[c.quest] ? QUESTS[c.quest].name : `Chapter ${n.chapter} of the story`;
  }
  if ('trees' in n) return `Tier ${n.tier} of any ${COUNT[n.trees] ?? n.trees} tree${n.trees > 1 ? 's' : ''}`;
  return n.either.map(needText).join(' or ');
}

/** Level-1 needs are always met, so the journal leaves them out. */
const shown = (n: Need) => !('skill' in n && n.level <= 1) && !('anyOf' in n && n.level <= 1);

/** Every need of a tier, the tier before it included, in words with whether it's met. */
export function tierNeeds(g: Game, tree: TreeDef, tier: TierDef): { text: string; ok: boolean }[] {
  const all: Need[] = tier.tier > 1 ? [{ tree: tree.id, tier: tier.tier - 1 }, ...tier.needs] : tier.needs;
  return all.filter(shown).map((n) => ({ text: needText(n), ok: needMet(g, n) }));
}

export function chapterNeeds(g: Game, n: number): { text: string; ok: boolean }[] {
  const c = CHAPTERS[n - 1];
  const all: Need[] = n > 1 ? [{ chapter: n - 1 }, ...c.needs] : c.needs;
  return all.filter(shown).map((x) => ({ text: needText(x), ok: needMet(g, x) }));
}

export function tierState(g: Game, tree: TreeDef, tier: TierDef): TierState {
  const q = tier.quest && QUESTS[tier.quest];
  if (q && g.questStage(q.id) >= q.completeStage) return 'done';
  if (q && g.questStage(q.id) > 0) return 'active';
  if (!tierNeeds(g, tree, tier).every((n) => n.ok)) return 'locked';
  return q ? 'open' : 'unbuilt';
}

/** The needs of every tree tier and chapter a quest plays, without repeats. */
export function questNeeds(g: Game, id: string): { text: string; ok: boolean }[] {
  const place = QUEST_PLACE[id];
  if (!place) return [];
  const all = [...place.tiers.flatMap(({ tree, tier }) => tierNeeds(g, tree, tier)), ...(place.chapter ? chapterNeeds(g, place.chapter.n) : [])];
  return all.filter((n, i) => all.findIndex((m) => m.text === n.text) === i);
}

/** Whether a quest's tree and story needs are all met (quest-givers check this before starting it). */
export function canStartQuest(g: Game, id: string) { return questNeeds(g, id).every((n) => n.ok); }

/** A short line saying where a quest sits: "The Deep · Tier 1", "Story · Chapter 2", "Side quest". */
export function questPlaceLine(id: string): string {
  const place = QUEST_PLACE[id];
  if (place?.chapter) return `Story · Chapter ${place.chapter.n}`;
  if (place?.tiers.length) return place.tiers.map(({ tree, tier }) => `${tree.name} · ${tierName(tier.tier)}`).join(' & ');
  return SIDE_QUESTS[id] ?? 'Side quest';
}

export type Waking = 'Faint' | 'Stirring' | 'Singing';

/**
 * How awake the Song is. It is set by the main story (the chapter that wakes each stage); the
 * flags `waking_stirring` and `waking_singing` force a stage, for testing.
 */
export function waking(g: Game): Waking {
  const f = g.player.flags;
  const reached = (stage: Waking) => CHAPTERS.some((c) => c.wakes === stage && chapterDone(g, c.n));
  if (f.waking_singing || reached('Singing')) return 'Singing';
  if (f.waking_stirring || reached('Stirring')) return 'Stirring';
  return 'Faint';
}
