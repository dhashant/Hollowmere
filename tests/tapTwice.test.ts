import { describe, expect, it } from 'vitest';
import { buildSaltmarrow } from '../src/data/maps/saltmarrow';
import { EAST_OX } from '../src/data/regions/mainland/map/layout';
import { Game } from '../src/game/game';
import { xpForLevel, type Skill } from '../src/game/skills';
import { chapterDone } from '../src/game/trees';

const setLevel = (g: Game, s: Skill, lvl: number) => { g.player.xp[s] = xpForLevel(lvl); g.recalcLevels(); };
const act = (g: Game) => g as unknown as { objectOption(o: unknown, opt: string): void };
const objOf = (g: Game, id: string) => [...g.world.objects.values()].find((o) => o.def.id === id)!;
const choose = (g: Game, text: string) => {
  const i = g.dialogueOptions().findIndex((o) => o.text.includes(text));
  expect(i, `option "${text}"`).toBeGreaterThanOrEqual(0);
  g.advanceDialogue(i);
};
const granna = (g: Game) => g.startDialogue(g.npcs.find((n) => n.def.id === 'granna')!);

function ready(chapter3 = true) {
  const g = new Game(buildSaltmarrow(), 9);
  Object.assign(g.player.quests, { ore_and_anvil: 100, copper_seam: 100, elder_stump: chapter3 ? 100 : 0 });
  setLevel(g, 'mining', 10); setLevel(g, 'smithing', 8);
  g.enterMap('mainland', EAST_OX + 240, 81);
  g.tick();
  return g;
}

describe('Tap Twice (main chapter 4)', () => {
  it('waits for chapter 3', () => {
    const g = ready(false);
    granna(g);
    expect(g.dialogueOptions().some((o) => o.text.includes('something wrong'))).toBe(false);
  });

  it('runs from Granna to the gate, the survey post and back', () => {
    const g = ready();
    granna(g); choose(g, 'something wrong'); choose(g, 'I will go');
    expect(g.questStage('tap_twice')).toBe(10);
    g.enterMap('quarry_depths', 33, 30);
    const gate = objOf(g, 'deepforge_gate');
    act(g).objectOption(gate, 'Tap twice'); // not heard yet
    expect(g.questStage('tap_twice')).toBe(10);
    act(g).objectOption(gate, 'Listen');
    act(g).objectOption(gate, 'Tap twice');
    expect(g.questStage('tap_twice')).toBe(20);
    act(g).objectOption(objOf(g, 'survey_post'), 'Inspect');
    expect(g.questStage('tap_twice')).toBe(30);
    expect(g.player.lore).toContain('charter_1');
    g.enterMap('mainland', EAST_OX + 240, 81);
    g.tick();
    const mining = g.player.xp.mining;
    granna(g);
    expect(g.questStage('tap_twice')).toBe(100);
    expect(g.player.xp.mining).toBeGreaterThan(mining);
    expect(chapterDone(g, 4)).toBe(true);
  });
});
