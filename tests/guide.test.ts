import { describe, expect, it } from 'vitest';
import { ITEMS } from '../src/data/items';
import { buildSaltmarrow } from '../src/data/maps/saltmarrow';
import { Game } from '../src/game/game';
import { guideEntries, skillRows, usedIn } from '../src/game/guide';
import { SKILLS } from '../src/game/skills';

describe('skill guides list what each skill does', () => {
  it('every row names a real icon item or skill, with something to say about how', () => {
    const g = new Game(buildSaltmarrow(), 1);
    for (const s of SKILLS) for (const r of skillRows(g, s)) {
      expect(r.name, s).toBeTruthy();
      expect(r.needs.length, `${s} ${r.name}`).toBeGreaterThan(0);
    }
  });

  it('recipes show their ingredients and place, and the quest that opens them', () => {
    const g = new Game(buildSaltmarrow(), 1);
    const gloves = skillRows(g, 'crafting').find((r) => r.name === ITEMS.leather_gloves.name)!;
    expect(gloves.needs.join(' ')).toContain(ITEMS.leather.name);
    const red = skillRows(g, 'crafting').find((r) => r.name === ITEMS.red_candle.name)!;
    expect(red.needs.join(' ')).toContain("Corra's candle bench");
    expect(red.gate).toBe('Wick and Wax');
    // the candle colours are Wick and Wax's puzzle: no ingredients until it's done
    expect(red.needs.join(' ')).not.toContain(ITEMS.tallow.name);
    expect(usedIn(g, 'tallow')).toEqual([]);
    g.player.quests.wick_and_wax = 100;
    const after = skillRows(g, 'crafting').find((r) => r.name === ITEMS.red_candle.name)!;
    expect(after.gate).toBeUndefined();
    expect(after.needs.join(' ')).toContain(ITEMS.tallow.name);
  });

  it("keeps quest puzzles and keepsake tools out: Wynne's herbs, Hesper's mould", () => {
    const g = new Game(buildSaltmarrow(), 1);
    expect(skillRows(g, 'foraging').some((r) => r.name === ITEMS.foxglove.name)).toBe(false);
    expect(skillRows(g, 'crafting').some((r) => r.name === ITEMS.hesper_candle.name)).toBe(false);
    g.giveItem('hesper_mould');
    expect(skillRows(g, 'crafting').some((r) => r.name === ITEMS.hesper_candle.name)).toBe(true);
  });

  it('gathering rows say the tool, and an item says what it is used in', () => {
    const g = new Game(buildSaltmarrow(), 1);
    expect(skillRows(g, 'mining').every((r) => r.needs.includes('a pickaxe'))).toBe(true);
    expect(usedIn(g, 'leather').some((u) => u.startsWith(ITEMS.leather_gloves.name))).toBe(true);
    expect(usedIn(g, 'raw_shrimp')[0]).toContain('Cooking 1');
    expect(usedIn(g, 'rat_tail')).toEqual([]);
  });
});

describe('one list per guide', () => {
  it('writes what each unlock takes under it, and adds lines only for what no unlock names', () => {
    const g = new Game(buildSaltmarrow(), 1);
    const craft = guideEntries(g, 'crafting');
    const gloves = craft.find((e) => e.text === 'Leather gloves')!;
    expect(gloves.details[0].needs.join(' ')).toContain('Leather');
    const tan = craft.find((e) => e.text === 'Tan hides into leather')!;
    expect(tan.details).toHaveLength(3); // goat hide, cowhide and hare pelt
    expect(craft.filter((e) => e.text === 'Leather gloves')).toHaveLength(1); // not listed twice
    expect(craft.some((e) => !e.unlock && e.text === ITEMS.red_candle.name)).toBe(true); // no unlock names it: its own line
    const fish = guideEntries(g, 'fishing');
    expect(fish.find((e) => e.text === 'Shrimp')!.details[0].needs).toContain('a small net');
  });
});
