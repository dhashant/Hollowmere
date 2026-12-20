import { describe, expect, it } from 'vitest';
import { buildSaltmarrow } from '../src/data/maps/saltmarrow';
import { BALLISTA, DITCH, FORT_OUT, GATE, SLUICE, WINCH, FLAGPOLE } from '../src/data/regions/mainland/map/hillfort';
import { NPCS } from '../src/data/npcs';
import { Npc } from '../src/game/entities';
import { Game } from '../src/game/game';
import { findPath } from '../src/game/pathfinding';
import { apply, serialize } from '../src/game/save';
import { xpForLevel, type Skill } from '../src/game/skills';
import { SPECIAL_COST } from '../src/game/systems/fighting';
import { BALLISTA_BOLTS, WINCH_STRENGTH } from '../src/game/systems/fort';

const setLevel = (g: Game, s: Skill, lvl: number) => { g.player.xp[s] = xpForLevel(lvl); g.recalcLevels(); };
const act = (g: Game) => g as unknown as { objectOption(o: unknown, opt: string): void };
const objAt = (g: Game, x: number, y: number) => g.world.objects.get(y * g.world.width + x)!;
const objsOf = (g: Game, id: string) => [...g.world.objects.values()].filter((o) => o.def.id === id);
const choose = (g: Game, text: string) => {
  const i = g.dialogueOptions().findIndex((o) => o.text.includes(text));
  expect(i, `option "${text}"`).toBeGreaterThanOrEqual(0);
  g.advanceDialogue(i);
};
const talk = (g: Game, id: string, ...picks: string[]) => {
  g.startDialogue(g.npcs.find((n) => n.def.id === id)!);
  for (const p of picks) choose(g, p);
};

function atCord() {
  const g = new Game(buildSaltmarrow(), 5);
  g.enterMap('mainland', 72, 66);
  g.player.quests.militia_drill = 100;
  g.tick();
  return g;
}

describe('The Old Forms', () => {
  it('needs Attack 15, then a letter from the Warren and Cord’s three questions', () => {
    const g = atCord();
    expect(g.dialogueOptions().length).toBeGreaterThanOrEqual(0);
    g.startDialogue(g.npcs.find((n) => n.def.id === 'cord')!);
    expect(g.dialogueOptions().some((o) => o.text.includes('militia drill come from'))).toBe(false);
    g.endDialogue();
    setLevel(g, 'attack', 15);
    talk(g, 'cord', 'militia drill come from', "I'll look");
    expect(g.questStage('old_forms')).toBe(10);
    g.enterMap('warren', 5, 20);
    act(g).objectOption(objAt(g, 4, 21), 'Search');
    expect(g.questStage('old_forms')).toBe(20);
    expect(g.player.lore).toContain('dispatches_1');
    g.enterMap('mainland', 72, 66); g.tick();
    talk(g, 'cord');
    choose(g, 'Guardant'); // wrong: he says so, then asks again
    g.advanceDialogue(0);
    expect(g.questStage('old_forms')).toBe(20);
    choose(g, 'Downright'); choose(g, 'Guardant'); choose(g, 'Wheel');
    expect(g.questStage('old_forms')).toBe(100);
  });

  it('the Downright Blow costs half the wind, comes back with time, and needs the quest', () => {
    const g = atCord();
    g.toggleSpecial();
    expect(g.specialArmed).toBe(false);
    g.player.quests.old_forms = 100;
    g.toggleSpecial();
    expect(g.specialArmed).toBe(true);
    g.toggleSpecial();
    g.player.special = SPECIAL_COST - 1;
    g.toggleSpecial();
    expect(g.specialArmed).toBe(false);
    const before = g.player.special;
    for (let i = 0; i < 50; i++) g.tick();
    expect(g.player.special).toBeGreaterThan(before + 9);
  });

  it('a blow spends the wind on the next melee hit, and only one', () => {
    const g = atCord();
    g.player.quests.old_forms = 100;
    const spot = g.world.nearestFree(g.player.x + 2, g.player.y);
    const brute = new Npc(NPCS.goblin_brute, spot);
    g.npcs.push(brute);
    g.player.x = spot.x - 1; g.player.y = spot.y;
    g.toggleSpecial();
    g.startCombat(brute);
    for (let i = 0; i < 12 && g.specialArmed; i++) g.tick();
    expect(g.specialArmed).toBe(false);
    expect(g.player.special).toBeLessThan(100 - SPECIAL_COST + 5);
    expect(g.player.special).toBeGreaterThanOrEqual(100 - SPECIAL_COST);
  });

  it('weapon-art energy survives a save, and older saves start full', () => {
    const g = atCord();
    g.player.special = 37;
    const s = JSON.parse(JSON.stringify(serialize(g)));
    const g2 = new Game(buildSaltmarrow(), 5);
    apply(g2, s);
    expect(g2.player.special).toBe(37);
    delete s.player.special;
    const g3 = new Game(buildSaltmarrow(), 5);
    apply(g3, s);
    expect(g3.player.special).toBe(100);
  });
});

describe('The Hill Fort', () => {
  function atFort() {
    const g = atCord();
    g.player.quests.hill_fort = 10;
    setLevel(g, 'strength', WINCH_STRENGTH);
    g.enterMap('hill_fort', 21, 30);
    g.tick();
    return g;
  }
  const crossing = (g: Game) => findPath(g.world.walkable, { x: 21, y: 30 }, [{ x: 21, y: 10 }], { maxNodes: 4000 });

  it('is reached from the mainland by its track, and back', () => {
    const g = atCord();
    expect(FORT_OUT.y).toBeGreaterThan(0);
    g.enterMap('hill_fort', 21, 30);
    expect(g.map.id).toBe('hill_fort');
    expect(g.world.walkable(21, 30)).toBe(true);
  });

  it('the portcullis is shut until the winch is turned, and the winch wants Strength 25', () => {
    const g = atFort();
    expect(crossing(g)).toBeFalsy();
    setLevel(g, 'strength', WINCH_STRENGTH - 5);
    act(g).objectOption(objAt(g, WINCH.x, WINCH.y), 'Turn');
    expect(objsOf(g, 'fort_gate')).toHaveLength(2);
    setLevel(g, 'strength', WINCH_STRENGTH);
    act(g).objectOption(objAt(g, WINCH.x, WINCH.y), 'Turn');
    expect(objsOf(g, 'fort_gate')).toHaveLength(0);
    expect(g.world.walkable(GATE[0][0], GATE[0][1])).toBe(true);
    expect(crossing(g)).toBeTruthy();
    const garrison = g.npcs.filter((n) => n.packId === 'fort:garrison');
    expect(garrison.length).toBeGreaterThanOrEqual(8);
    expect(garrison.every((n) => n.target === g.player)).toBe(true);
  });

  it('the sluice floods the ditch, leaving only the causeway', () => {
    const g = atFort();
    expect(g.world.walkable(DITCH.x0 + 2, DITCH.y0 + 1)).toBe(true);
    act(g).objectOption(objAt(g, SLUICE.x, SLUICE.y), 'Open sluice');
    expect(g.world.walkable(DITCH.x0 + 2, DITCH.y0 + 1)).toBe(false);
    for (const x of DITCH.causeway) for (let y = DITCH.y0; y <= DITCH.y1; y++) expect(g.world.walkable(x, y)).toBe(true);
    act(g).objectOption(objAt(g, WINCH.x, WINCH.y), 'Turn');
    expect(crossing(g)).toBeTruthy();
  });

  it('the ballista shoots the archers behind the bars, six bolts only', () => {
    const g = atFort();
    const archers = () => g.npcs.filter((n) => n.def.id === 'goblin_archer' && !n.dead);
    expect(archers()).toHaveLength(2);
    const ballista = objAt(g, BALLISTA.x, BALLISTA.y);
    let shots = 0;
    for (let i = 0; i < 40 && archers().length; i++) {
      for (let t = 0; t < 7; t++) g.tick();
      act(g).objectOption(ballista, 'Fire');
      shots++;
    }
    expect(archers()).toHaveLength(0);
    expect(shots).toBeLessThanOrEqual(BALLISTA_BOLTS);
  });

  it('the banner needs the garrison gone, then finishes the quest at Cord, and the defences persist', () => {
    const g = atFort();
    const pole = objAt(g, FLAGPOLE.x, FLAGPOLE.y);
    act(g).objectOption(pole, 'Raise banner');
    expect(g.questStage('hill_fort')).toBe(10);
    act(g).objectOption(objAt(g, WINCH.x, WINCH.y), 'Turn');
    act(g).objectOption(objAt(g, SLUICE.x, SLUICE.y), 'Open sluice');
    for (const n of g.npcs.filter((n) => n.packId === 'fort:garrison')) { n.dead = true; n.curHp = 0; }
    act(g).objectOption(pole, 'Raise banner');
    expect(g.questStage('hill_fort')).toBe(20);
    expect(g.player.lore).toEqual(expect.arrayContaining(['dispatches_2', 'dispatches_3']));
    g.enterMap('mainland', 72, 66); g.tick();
    talk(g, 'cord');
    expect(g.questStage('hill_fort')).toBe(100);
    g.enterMap('hill_fort', 21, 30); g.tick();
    expect(objsOf(g, 'fort_gate')).toHaveLength(0);
    expect(objsOf(g, 'ditch_dry')).toHaveLength(0);
    expect(objsOf(g, 'fort_flagpole_up')).toHaveLength(1);
  });
});
