import { describe, expect, it } from 'vitest';
import { ITEMS } from '../src/data/items';
import { LORE, LORE_SET } from '../src/data/lore';
import { buildSaltmarrow } from '../src/data/maps/saltmarrow';
import { QUESTS } from '../src/data/quests';
import { CHAPTERS, LABELS, LADDER, MASTERY, type Need, QUEST_PLACE, SIDE_QUESTS, TREE, TREES } from '../src/data/trees';
import { Game } from '../src/game/game';
import { apply, serialize } from '../src/game/save';
import { SKILLS, xpForLevel, type Skill } from '../src/game/skills';
import { canStartQuest, needText, questNeeds, questPlaceLine, tierState, waking } from '../src/game/trees';

const setLevel = (g: Game, s: Skill, lvl: number) => { g.player.xp[s] = xpForLevel(lvl); g.recalcLevels(); };
const rank = (l: string) => LABELS.indexOf(l as (typeof LABELS)[number]);

/** Every tree tier and chapter a need points at, through `either`. */
function refs(n: Need): Need[] { return 'either' in n ? n.either.flatMap(refs) : [n]; }

describe('quest tree data', () => {
  it('has 14 trees of 7 tiers and a Mastery quest, covering all 22 skills', () => {
    expect(TREES).toHaveLength(14);
    for (const t of TREES) expect(t.tiers.map((x) => x.tier)).toEqual([1, 2, 3, 4, 5, 6, 7, MASTERY]);
    expect(new Set(TREES.flatMap((t) => t.skills))).toEqual(new Set(SKILLS));
    expect(new Set(TREES.map((t) => t.id)).size).toBe(14);
  });

  it('points only at trees, tiers, chapters and skills that exist', () => {
    const all = [...TREES.flatMap((t) => t.tiers.flatMap((x) => x.needs)), ...CHAPTERS.flatMap((c) => c.needs)].flatMap(refs);
    for (const n of all) {
      if ('tree' in n) { expect(TREE[n.tree], n.tree).toBeDefined(); expect(n.tier).toBeGreaterThanOrEqual(1); expect(n.tier).toBeLessThanOrEqual(MASTERY); }
      if ('chapter' in n) expect(CHAPTERS[n.chapter - 1]?.n).toBe(n.chapter);
      if ('skill' in n) expect(SKILLS).toContain(n.skill);
      if ('anyOf' in n) for (const s of n.anyOf) expect(SKILLS).toContain(s);
    }
    CHAPTERS.forEach((c, i) => { expect(c.n).toBe(i + 1); });
  });

  it('places every quest: in a tree, the story, or as a tutorial or side quest', () => {
    for (const id of Object.keys(QUESTS)) expect(QUEST_PLACE[id] || SIDE_QUESTS[id], id).toBeTruthy();
    for (const t of TREES) for (const x of t.tiers) if (x.quest) expect(QUESTS[x.quest], x.quest).toBeDefined();
    for (const c of CHAPTERS) if (c.quest) expect(QUESTS[c.quest], c.quest).toBeDefined();
    for (const id of Object.keys(SIDE_QUESTS)) expect(QUEST_PLACE[id], `${id} is a side quest and in a tree`).toBeUndefined();
  });

  it("gives each built quest its tier's label (or its chapter's)", () => {
    for (const [id, place] of Object.entries(QUEST_PLACE)) {
      for (const { tier } of place.tiers) expect(QUESTS[id].difficulty, id).toBe(LADDER[tier.tier - 1]);
      if (place.chapter) expect(QUESTS[id].difficulty, id).toBe(place.chapter.label);
    }
  });

  it('never drops a label along a chain, or below a tier it needs', () => {
    for (let i = 1; i < LADDER.length; i++) expect(rank(LADDER[i])).toBeGreaterThanOrEqual(rank(LADDER[i - 1]));
    for (let i = 1; i < CHAPTERS.length; i++) expect(rank(CHAPTERS[i].label)).toBeGreaterThanOrEqual(rank(CHAPTERS[i - 1].label));
    const check = (label: string, needs: Need[], who: string) => {
      for (const n of needs.flatMap(refs)) {
        if ('tree' in n) expect(rank(label), `${who} needs ${n.tree} T${n.tier}`).toBeGreaterThanOrEqual(rank(LADDER[n.tier - 1]));
        if ('trees' in n) expect(rank(label), `${who} needs any T${n.tier}`).toBeGreaterThanOrEqual(rank(LADDER[n.tier - 1]));
      }
    };
    for (const t of TREES) for (const x of t.tiers) check(LADDER[x.tier - 1], x.needs, `${t.id} T${x.tier}`);
    for (const c of CHAPTERS) check(c.label, c.needs, `Chapter ${c.n}`);
  });

  it('has no cycles: with every skill at 99, every tier and chapter can be reached', () => {
    const done = new Set<string>();
    const met = (n: Need): boolean => {
      if ('tree' in n) return done.has(`${n.tree}:${n.tier}`);
      if ('chapter' in n) return done.has(`ch:${n.chapter}`);
      if ('trees' in n) return TREES.filter((t) => done.has(`${t.id}:${n.tier}`)).length >= n.trees;
      if ('either' in n) return n.either.some(met);
      return true; // skill, combat and any-skill needs are all met at 99
    };
    for (let changed = true; changed;) {
      changed = false;
      for (const t of TREES) for (const x of t.tiers) {
        const k = `${t.id}:${x.tier}`;
        if (!done.has(k) && (x.tier === 1 || done.has(`${t.id}:${x.tier - 1}`)) && x.needs.every(met)) { done.add(k); changed = true; }
      }
      for (const c of CHAPTERS) {
        const k = `ch:${c.n}`;
        if (!done.has(k) && (c.n === 1 || done.has(`ch:${c.n - 1}`)) && c.needs.every(met)) { done.add(k); changed = true; }
      }
    }
    const missing = [...TREES.flatMap((t) => t.tiers.map((x) => `${t.id}:${x.tier}`)), ...CHAPTERS.map((c) => `ch:${c.n}`)].filter((k) => !done.has(k));
    expect(missing).toEqual([]);
  });

  it('names unbuilt tiers and chapters only by number', () => {
    expect(needText({ tree: 'deep', tier: 1 })).toBe('Ore and Anvil');
    expect(needText({ tree: 'deep', tier: 4 })).toBe('The Deep, tier 4');
    expect(needText({ chapter: 1 })).toBe('Washed Ashore');
    expect(needText({ chapter: 9 })).toBe('Chapter 9 of the story');
    expect(needText({ anyOf: ['attack', 'strength', 'defence'], level: 5 })).toBe('Attack, Strength or Defence 5');
  });
});

describe('quest tree rules', () => {
  it('opens a tier once the tier before it and its levels are done', () => {
    const g = new Game(buildSaltmarrow(), 1);
    const tide = TREE.tide;
    expect(tierState(g, tide, tide.tiers[0])).toBe('open');
    expect(tierState(g, tide, tide.tiers[1])).toBe('locked');
    expect(canStartQuest(g, 'tall_tales')).toBe(false);
    setLevel(g, 'fishing', 10);
    expect(canStartQuest(g, 'tall_tales')).toBe(false);
    expect(questNeeds(g, 'tall_tales')).toEqual([{ text: 'Mending Ways', ok: false }, { text: 'Fishing 10', ok: true }]);
    g.setQuestStage('mending_ways', 100);
    expect(tierState(g, tide, tide.tiers[0])).toBe('done');
    expect(canStartQuest(g, 'tall_tales')).toBe(true);
    expect(tierState(g, tide, tide.tiers[1])).toBe('open');
    g.setQuestStage('tall_tales', 10);
    expect(tierState(g, tide, tide.tiers[1])).toBe('active');
    // An unbuilt tier whose needs are met waits, marked as not in the world yet.
    g.setQuestStage('tall_tales', 100);
    setLevel(g, 'fishing', 25); setLevel(g, 'cooking', 20);
    expect(tierState(g, tide, tide.tiers[2])).toBe('unbuilt');
  });

  it('counts a quest shared by two trees in both', () => {
    const g = new Game(buildSaltmarrow(), 1);
    g.setQuestStage('feathers_and_flight', 100);
    expect(tierState(g, TREE.bough, TREE.bough.tiers[0])).toBe('done');
    expect(tierState(g, TREE.shot, TREE.shot.tiers[0])).toBe('done');
    expect(questPlaceLine('feathers_and_flight')).toBe('Bough & Bow · Tier 1 & Straight Shot · Tier 1');
    expect(questPlaceLine('lanterns_call')).toBe('Story · Chapter 2');
    expect(questPlaceLine('hens_tale')).toBe('Side quest');
  });

  it('starts the world Faint', () => {
    const g = new Game(buildSaltmarrow(), 1);
    expect(waking(g)).toBe('Faint');
    g.player.flags.waking_stirring = true;
    expect(waking(g)).toBe('Stirring');
  });
});

describe('XP lamps', () => {
  it('gives XP to the chosen skill, scaled by its level, and is used up', () => {
    const g = new Game(buildSaltmarrow(), 1);
    g.player.inventory = g.player.inventory.map(() => null);
    g.giveItem('lamp_novice', 1);
    const slot = g.player.inventory.findIndex((s) => s?.id === 'lamp_novice');
    const before = g.player.xp.cooking;
    expect(g.lampXp('lamp_novice', 'cooking')).toBe(250); // level 1: the minimum
    g.rubLamp(slot, 'cooking');
    expect(g.player.xp.cooking - before).toBe(250);
    expect(g.player.inventory[slot]).toBeNull();
    setLevel(g, 'mining', 20);
    expect(g.lampXp('lamp_novice', 'mining')).toBe(500);
    expect(g.lampXp('lamp_adept', 'mining')).toBe(1200);
  });

  it('ignores a skill that does not exist', () => {
    const g = new Game(buildSaltmarrow(), 1);
    g.giveItem('lamp_novice', 1);
    const slot = g.player.inventory.findIndex((s) => s?.id === 'lamp_novice');
    g.rubLamp(slot, 'sailing' as Skill);
    expect(g.player.inventory[slot]?.id).toBe('lamp_novice');
  });

  it('are quest rewards: never sold', () => {
    for (const id of ['lamp_novice', 'lamp_adept']) expect(ITEMS[id].tradeable).toBe(false);
  });
});

describe('lore journal', () => {
  it('keeps each piece once, and saves it', () => {
    for (const p of Object.values(LORE)) { expect(LORE_SET[p.set]).toBeDefined(); expect(p.n).toBeLessThanOrEqual(LORE_SET[p.set].size); }
    const g = new Game(buildSaltmarrow(), 1);
    g.addLore('hesper_1');
    g.addLore('hesper_1');
    g.addLore('no_such_page');
    g.addLore('constructor');
    expect(g.player.lore).toEqual(['hesper_1']);
    const data = serialize(g);
    data.player.lore = ['hesper_1', 'made_up', 'constructor', 'hesper_1'];
    const g2 = new Game(buildSaltmarrow(), 1);
    apply(g2, data);
    expect(g2.player.lore).toEqual(['hesper_1']);
    delete data.player.lore; // saves from before S9
    const g3 = new Game(buildSaltmarrow(), 1);
    apply(g3, data);
    expect(g3.player.lore).toEqual([]);
  });
});
