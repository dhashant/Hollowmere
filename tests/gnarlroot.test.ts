import { describe, expect, it } from 'vitest';
import { ITEMS } from '../src/data/items';
import { buildSaltmarrow } from '../src/data/maps/saltmarrow';
import { FAMILIES, SHARDS, affinity, shardPassive, type Path } from '../src/data/shards';
import { NPCS } from '../src/data/npcs';
import { HOLLOW_OUT, HOLLOW_START, GNARL_SPAWN, TANGLE } from '../src/data/regions/mainland/map/hollow';
import { EAST_OX } from '../src/data/regions/mainland/map/layout';
import { Game } from '../src/game/game';
import type { Npc } from '../src/game/entities';
import { apply, serialize } from '../src/game/save';
import { xpForLevel, type Skill } from '../src/game/skills';
import { shardBowEffects } from '../src/game/systems/fighting';
import { foodHeal, shardSetDrop, tickShards } from '../src/game/systems/shards';
import { chapterDone } from '../src/game/trees';

const setLevel = (g: Game, s: Skill, lvl: number) => { g.player.xp[s] = xpForLevel(lvl); g.recalcLevels(); };
const act = (g: Game) => g as unknown as { objectOption(o: unknown, opt: string): void };
const objOf = (g: Game, id: string) => [...g.world.objects.values()].find((o) => o.def.id === id)!;
const choose = (g: Game, text: string) => {
  const i = g.dialogueOptions().findIndex((o) => o.text.includes(text));
  expect(i, `option "${text}"`).toBeGreaterThanOrEqual(0);
  g.advanceDialogue(i);
};
const talkTo = (g: Game, id: string) => g.startDialogue(g.npcs.find((n) => n.def.id === id)!);
const boss = (g: Game) => g.npcs.find((n) => n.def.id === 'old_gnarl')!;

/** A character ready for chapter 5: chapter 4 done, Deep T3, combat above 30. */
function ready() {
  const g = new Game(buildSaltmarrow(), 9);
  Object.assign(g.player.quests, { ore_and_anvil: 100, copper_seam: 100, company_way: 100, elder_stump: 100, tap_twice: 100 });
  for (const s of ['attack', 'strength', 'defence', 'vitality'] as const) setLevel(g, s, 40);
  setLevel(g, 'mining', 25); setLevel(g, 'smithing', 22);
  g.enterMap('mainland', EAST_OX + 240, 81);
  g.tick();
  return g;
}

/** Chapter 5 up to the Shard in your pack. */
function withShard() {
  const g = ready();
  talkTo(g, 'granna'); choose(g, 'Shard is near'); choose(g, 'cut my way in');
  g.giveItem('bronze_axe');
  act(g).objectOption(objOf(g, 'hollow_entrance'), 'Cut roots');
  g.enterMap('hollow', HOLLOW_START.x, HOLLOW_START.y);
  g.killNpc(boss(g), 'melee');
  return g;
}

describe('Thornheart (main chapter 5)', () => {
  it('waits for chapter 4, combat 30 and a third tier', () => {
    const g = ready();
    g.player.quests.tap_twice = 0;
    talkTo(g, 'granna');
    expect(g.dialogueOptions().some((o) => o.text.includes('Shard is near'))).toBe(false);
    const h = ready();
    h.player.quests.company_way = 0;
    talkTo(h, 'granna'); choose(h, 'Shard is near');
    expect(h.dialogueOptions().some((o) => o.text.includes('cut my way in'))).toBe(false);
  });

  it('keeps the Hollow shut until Granna sends you, and then wants an axe', () => {
    const g = ready();
    const mouth = objOf(g, 'hollow_entrance');
    act(g).objectOption(mouth, 'Cut roots');
    expect(g.player.flags.hollow_open).toBeFalsy();
    talkTo(g, 'granna'); choose(g, 'Shard is near'); choose(g, 'cut my way in');
    expect(g.questStage('thornheart')).toBe(10);
    act(g).objectOption(mouth, 'Cut roots'); // no axe
    expect(g.player.flags.hollow_open).toBeFalsy();
    g.giveItem('bronze_axe');
    act(g).objectOption(mouth, 'Cut roots');
    expect(g.player.flags.hollow_open).toBe(true);
    expect(g.questStage('thornheart')).toBe(20);
    expect(objOf(g, 'hollow_mouth')).toBeTruthy();
    expect([...g.world.objects.values()].some((o) => o.def.id === 'hollow_entrance')).toBe(false);
  });

  it('leads in through a link, and back out', () => {
    const g = withShard();
    expect(g.map.id).toBe('hollow');
    g.teleport(4, 17);
    g.travel = null;
    g.enterMap('mainland', HOLLOW_OUT.x, HOLLOW_OUT.y);
    expect(g.map.id).toBe('mainland');
    expect(g.world.walkable(HOLLOW_OUT.x, HOLLOW_OUT.y)).toBe(true);
    expect([...g.world.objects.values()].some((o) => o.def.id === 'hollow_mouth')).toBe(true); // the roots stay cut
  });

  it('runs from Granna to the Hollow, the Shard, and the Path choice', () => {
    const g = withShard();
    expect(g.questStage('thornheart')).toBe(30);
    expect(g.owned('shard_one')).toBe(1);
    g.enterMap('mainland', EAST_OX + 240, 81);
    talkTo(g, 'granna');
    choose(g, 'Seal');
    expect(g.questStage('thornheart')).toBe(100);
    expect(g.player.paths[1]).toBe('seal');
    expect(g.owned('shard_one')).toBe(0);
    expect(chapterDone(g, 5)).toBe(true);
  });

  it('gives the Shard again if you lose it before choosing', () => {
    const g = withShard();
    g.takeItem('shard_one');
    g.enterMap('hollow', HOLLOW_START.x, HOLLOW_START.y);
    g.killNpc(boss(g), 'melee');
    expect(g.owned('shard_one')).toBe(1);
  });

  it('keeps the Path in a save, and ignores a bad one', () => {
    const g = ready();
    g.player.paths[1] = 'mend';
    g.player.shardMisses[1] = 12;
    const data = serialize(g);
    const h = new Game(buildSaltmarrow(), 3);
    apply(h, structuredClone(data));
    expect(h.player.paths).toEqual({ 1: 'mend' });
    expect(h.player.shardMisses[1]).toBe(12);
    const bad = structuredClone(data);
    bad.player.paths = { 1: 'fire', 9: 'draw' };
    const i = new Game(buildSaltmarrow(), 3);
    apply(i, bad);
    expect(i.player.paths).toEqual({});
    const old = structuredClone(data);
    delete old.player.paths;
    const j = new Game(buildSaltmarrow(), 3);
    apply(j, old);
    expect(j.player.paths).toEqual({});
  });
});

describe('Path variants and drops', () => {
  it('has a real item behind every variant, in the colour of its Path', () => {
    for (const [family, variants] of Object.entries(FAMILIES)) {
      for (const [path, id] of Object.entries(variants)) {
        expect(ITEMS[id], `${family} ${path}`).toBeTruthy();
        expect(ITEMS[id].unique).toBe(true);
        expect(ITEMS[id].uniqueSource).toBe('Old Gnarl');
      }
    }
    expect(Object.keys(FAMILIES)).toEqual([SHARDS[1].weapon.family, ...SHARDS[1].set.pieces]);
  });

  it('drops the bow of the Path chosen, and nothing before one is chosen', () => {
    const table = { rare: [{ chance: 1, drop: { item: 'gnarlwood_bow' } }] };
    const g = ready();
    expect(g.rollDrops(table)).toEqual([]);
    for (const [path, id] of [['draw', 'rotwood_bow'], ['seal', 'ironbark_bow'], ['mend', 'greenheart_bow']] as [Path, string][]) {
      g.player.paths[1] = path;
      expect(g.rollDrops(table)).toEqual([{ id, qty: 1 }]);
    }
  });

  it('gives a set piece only after the Shard, never the one you have, and certainly after a long miss streak', () => {
    const g = ready();
    const gnarl = NPCS.old_gnarl;
    const n = { def: gnarl, summoned: false } as unknown as Npc;
    g.player.shardMisses[1] = 999;
    expect(shardSetDrop(g, n)).toEqual([]); // no Path chosen: the story kill gives no piece
    g.player.paths[1] = 'draw';
    const have = ['thornheart_helm_draw', 'thornheart_body_draw', 'thornheart_legs_draw'];
    for (const id of have) g.player.collectionLog[id] = 1;
    const drop = shardSetDrop(g, n);
    expect(drop).toEqual([{ id: 'thornheart_gloves_draw', qty: 1 }]);
    expect(g.player.shardMisses[1]).toBe(0);
    g.player.collectionLog.thornheart_gloves_draw = 1;
    g.player.shardMisses[1] = 999;
    expect(shardSetDrop(g, n)).toEqual([]); // the set is whole
  });

  it('counts the misses, and the rate is one in sixty-four before the streak runs out', () => {
    const g = new Game(buildSaltmarrow(), 77);
    g.player.paths[1] = 'seal';
    const n = { def: NPCS.old_gnarl, summoned: false } as unknown as Npc;
    let got = 0;
    for (let i = 0; i < 640; i++) {
      g.player.collectionLog = {}; // never whole
      if (shardSetDrop(g, n).length) got++;
    }
    expect(got).toBeGreaterThan(3);
    expect(got).toBeLessThan(30);
  });

  it('dresses the pieces by Path: Draw hits harder and guards less, Seal guards more, Mend feeds you', () => {
    const body = (p: Path) => ITEMS[`thornheart_body_${p}`].equip!;
    expect(body('draw').bonuses.atk!).toBeGreaterThan(body('mend').bonuses.atk!);
    expect(body('mend').bonuses.atk!).toBeGreaterThan(body('seal').bonuses.atk!);
    expect(body('seal').bonuses.def!).toBeGreaterThan(body('mend').bonuses.def!);
    expect(body('mend').bonuses.def!).toBeGreaterThan(body('draw').bonuses.def!);
    expect(body('mend').foodBoost).toBeGreaterThan(0);
    expect(body('draw').foodBoost).toBeUndefined();
    for (const p of ['draw', 'seal', 'mend'] as Path[]) expect(body(p).reqs).toEqual({ defence: 25 });
    expect(ITEMS.rootwoven_platebody.equip!.reqs).toEqual({ defence: 25 });
  });
});

describe('Shard I passives', () => {
  it('adds up per Path, and counts Affinity', () => {
    expect(shardPassive({ 1: 'draw' })).toEqual({ damage: 0.03, maxHp: 0.02, defence: 0, food: 0 });
    expect(shardPassive({ 1: 'seal' }).defence).toBe(2);
    expect(shardPassive({ 1: 'mend' }).food).toBe(0.05);
    expect(shardPassive({})).toEqual({ damage: 0, maxHp: 0, defence: 0, food: 0 });
    expect(affinity({ 1: 'draw' }, 'draw')).toBe(1);
    expect(affinity({ 1: 'draw' }, 'seal')).toBe(0);
  });

  it('Draw trims maximum HP, Seal adds Defence levels, Mend lets food heal a little more', () => {
    const g = ready();
    const hp = g.player.maxHp, def = g.playerCombatant().defLevel;
    g.player.paths[1] = 'draw';
    expect(g.player.maxHp).toBe(Math.round(hp * 0.98));
    g.player.paths[1] = 'seal';
    expect(g.player.maxHp).toBe(hp);
    expect(g.playerCombatant().defLevel).toBe(def + 2);
    g.player.paths[1] = 'mend';
    let total = 0;
    for (let i = 0; i < 400; i++) total += foodHeal(g, 20);
    expect(total / 400).toBeGreaterThan(20.5);
    expect(total / 400).toBeLessThan(21.5);
  });
});

describe('Shard bows', () => {
  it('Rotwood poisons now and then, and drinks from you', () => {
    const g = ready();
    g.enterMap('hollow', HOLLOW_START.x, HOLLOW_START.y);
    g.player.equipment.weapon = 'rotwood_bow';
    const n = boss(g);
    let poisoned = false;
    for (let i = 0; i < 100 && !poisoned; i++) { shardBowEffects(g, n); poisoned = n.poisoned > 0; }
    expect(poisoned).toBe(true);
    const hp = n.curHp;
    g.tickCount = 99;
    n.poisoned = 12;
    for (let i = 0; i < 12; i++) { g.tickCount++; tickShards(g); }
    expect(n.curHp).toBeLessThan(hp);
    g.player.curHp = 20;
    g.tickCount = 33 * 3 - 1;
    g.tickCount++;
    tickShards(g);
    expect(g.player.curHp).toBe(19);
  });

  it('Greenheart gives a hit point back from creatures the Shard has touched, and only those', () => {
    const g = ready();
    g.enterMap('hollow', HOLLOW_START.x, HOLLOW_START.y);
    g.player.equipment.weapon = 'greenheart_bow';
    g.player.curHp = 10;
    shardBowEffects(g, boss(g));
    expect(g.player.curHp).toBe(11);
    shardBowEffects(g, g.npcs.find((m) => !m.def.shardTouched)!);
    expect(g.player.curHp).toBe(11);
  });

  it('Ironbark is plain strength', () => {
    expect(ITEMS.ironbark_bow.equip!.bonuses.rngStr).toBe(4);
    expect(ITEMS.ironbark_bow.equip!.poison).toBeUndefined();
  });
});

describe('Old Gnarl', () => {
  function inHall() {
    const g = ready();
    g.enterMap('hollow', 52, 21);
    g.player.xp.vitality = xpForLevel(99); g.recalcLevels(); g.player.curHp = g.player.maxHp;
    return g;
  }

  it('is a big tree with a wind-up, a strike and an impact for every attack', () => {
    const b = NPCS.old_gnarl.boss!;
    expect(b.attacks.map((a) => a.anim.impact)).toContain('roots');
    for (const a of b.attacks) expect(a.windup).toBeGreaterThanOrEqual(2);
    expect(b.regrow?.npc).toBe('sapling');
    expect(b.phases.filter((ph) => ph.summon).length).toBeGreaterThanOrEqual(2);
    expect(NPCS.old_gnarl.shard).toBe(1);
  });

  it('marks the ground round you for a root burst, always including your own tile', () => {
    const g = inHall();
    const n = boss(g);
    for (let i = 0; i < 60 && !n.boss?.cast; i++) { g.player.combatTarget = null; g.tick(); }
    const cast = n.boss!.cast!;
    expect(cast.atk.id).toBe('roots');
    expect(cast.tiles.some((q) => q.x === g.player.x && q.y === g.player.y)).toBe(true);
    expect(cast.tiles.length).toBeGreaterThan(3);
    expect(cast.tiles.length).toBeLessThanOrEqual(7);
    expect(new Set(cast.tiles.map((q) => `${q.x},${q.y}`)).size).toBe(cast.tiles.length);
  });

  it('hurts if you stand on a burst, and not if you step off', () => {
    const run = (stepOff: boolean) => {
      const g = inHall();
      const n = boss(g);
      n.attackCooldown = 9999; // he casts but never swings: the burst is the only thing that can hurt
      for (let i = 0; i < 60 && !n.boss?.cast; i++) g.tick();
      const cast = n.boss!.cast!;
      const hp = g.player.curHp;
      if (stepOff) {
        const free = [...Array(9).keys()].flatMap((i) => [{ x: g.player.x + (i % 3) - 1, y: g.player.y + Math.floor(i / 3) - 1 }]).find((q) => g.world.walkable(q.x, q.y) && !cast.tiles.some((c) => c.x === q.x && c.y === q.y));
        expect(free).toBeTruthy();
        g.teleport(free!.x, free!.y);
      }
      for (let i = 0; i < 6 && n.boss?.cast; i++) g.tick();
      return { lost: hp - g.player.curHp, cast };
    };
    expect(run(false).lost).toBeGreaterThanOrEqual(Math.ceil(0.2 * 99) - 1);
    expect(run(true).lost).toBe(0);
  });

  it('heals while his saplings live, and stops when they are put out', () => {
    const g = inHall();
    const n = boss(g);
    n.boss = { phase: 0, cast: null, nextSpecial: 99999, turn: 0, stunnedUntil: 0 };
    n.heldUntil = 99999;
    n.curHp = 80;
    g.summon(n, 'sapling', 2);
    const saplings = g.npcs.filter((m) => m.summoned && m.def.id === 'sapling');
    expect(saplings.length).toBe(2);
    for (const s of saplings) s.heldUntil = 99999;
    for (let i = 0; i < 30; i++) g.tick();
    expect(n.curHp).toBeGreaterThan(80);
    const before = n.curHp;
    for (const s of saplings) { s.curHp = 0; g.killNpc(s, 'melee'); }
    for (let i = 0; i < 30; i++) g.tick();
    expect(n.curHp).toBeLessThanOrEqual(before); // no more healing (he may take a blow from you)
  });

  it('burns a sapling at a touch of a tinderbox, from beside it only', () => {
    const g = inHall();
    const n = boss(g);
    g.summon(n, 'sapling', 1);
    const s = g.npcs.find((m) => m.summoned && m.def.id === 'sapling')!;
    g.giveItem('tinderbox');
    g.teleport(s.x + 4, s.y);
    g.useItemOnNpc('tinderbox', s);
    expect(s.dead).toBe(false);
    g.teleport(s.x + 1, s.y);
    g.useItemOnNpc('tinderbox', s);
    expect(s.dead).toBe(true);
    // and on anything that is not kindling, nothing
    g.useItemOnNpc('tinderbox', n);
    expect(n.dead).toBe(false);
  });

  it('gives his own bow for the Path chosen, and the Shard to the quest, but no set piece on the story kill', () => {
    const g = withShard();
    expect(g.groundItems.some((i) => ITEMS[i.id].unique && i.id.startsWith('thornheart'))).toBe(false);
    expect(g.owned('shard_one')).toBe(1);
  });
});

describe('The Hollow', () => {
  it('has a root tangle that an axe cuts, and it grows back', () => {
    const g = ready();
    g.enterMap('hollow', HOLLOW_START.x, HOLLOW_START.y);
    const tangle = g.world.objectAt(TANGLE.x, TANGLE.y)!;
    expect(tangle.def.id).toBe('root_tangle');
    expect(tangle.def.resource?.tool).toBe('axe');
    expect(tangle.def.blocks).toBe(true);
    expect(tangle.def.resource?.depletedAs).toBe('root_cut');
    expect(tangle.def.resource?.respawnTicks).toBeGreaterThan(0);
  });

  it('reaches Old Gnarl from the mouth once the tangle is gone, and not before', () => {
    const g = ready();
    g.enterMap('hollow', HOLLOW_START.x, HOLLOW_START.y);
    const reach = () => {
      const seen = new Set<string>([`${HOLLOW_START.x},${HOLLOW_START.y}`]);
      const queue: { x: number; y: number }[] = [{ x: HOLLOW_START.x, y: HOLLOW_START.y }];
      while (queue.length) {
        const c = queue.pop()!;
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const q = { x: c.x + dx, y: c.y + dy };
          if (seen.has(`${q.x},${q.y}`) || !g.world.walkable(q.x, q.y)) continue;
          seen.add(`${q.x},${q.y}`); queue.push(q);
        }
      }
      return seen.has(`${GNARL_SPAWN.x},${GNARL_SPAWN.y + 1}`);
    };
    expect(reach()).toBe(false);
    g.world.objects.delete(g.world.key(TANGLE.x, TANGLE.y));
    expect(reach()).toBe(true);
  });
});

describe('The Sleeping Grove (Bough & Bow T3)', () => {
  function grove() {
    const g = ready();
    Object.assign(g.player.quests, { woodcutters_camp: 100, feathers_and_flight: 100 });
    setLevel(g, 'woodcutting', 25); setLevel(g, 'fletching', 22);
    return g;
  }

  it('stands in Mossgrove with old oaks and their deadfall', () => {
    const g = grove();
    const all = [...g.world.objects.values()];
    expect(all.filter((o) => o.def.id === 'sleeping_oak').length).toBeGreaterThanOrEqual(3);
    expect(all.filter((o) => o.def.id === 'deadfall').length).toBeGreaterThanOrEqual(2);
  });

  it('can be spared: Hollin standing, and deadfall to gather by hand', () => {
    const g = grove();
    talkTo(g, 'camp_sawyer'); choose(g, 'more timber work'); choose(g, "go and see");
    expect(g.questStage('sleeping_grove')).toBe(10);
    act(g).objectOption(objOf(g, 'sleeping_oak'), 'Look over');
    expect(g.questStage('sleeping_grove')).toBe(20);
    const deadfall = objOf(g, 'deadfall');
    act(g).objectOption(deadfall, 'Gather');
    expect(g.player.activity).toBeNull(); // not yet theirs to take
    talkTo(g, 'camp_sawyer'); choose(g, 'Leave them');
    expect(g.questStage('sleeping_grove')).toBe(100);
    expect(g.player.flags.hollin_deadfall).toBe(true);
    expect(g.player.standing.hollin).toBe(150);
    act(g).objectOption(deadfall, 'Gather');
    expect(g.player.activity?.type).toBe('gather');
  });

  it('can be felled: coin and XP, and Hollin standing lost', () => {
    const g = grove();
    talkTo(g, 'camp_sawyer'); choose(g, 'more timber work'); choose(g, "go and see");
    act(g).objectOption(objOf(g, 'sleeping_oak'), 'Look over');
    const coins = g.owned('coins');
    talkTo(g, 'camp_sawyer'); choose(g, 'Fell them');
    expect(g.questStage('sleeping_grove')).toBe(100);
    expect(g.player.flags.grove_felled).toBe(true);
    expect(g.player.flags.hollin_deadfall).toBeFalsy();
    expect(g.player.standing.hollin).toBe(-150);
    expect(g.owned('coins')).toBe(coins + 500);
  });
});
