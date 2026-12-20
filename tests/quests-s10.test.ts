import { describe, expect, it } from 'vitest';
import { port, town } from '../src/data/regions/mainland/map/layout';
import { OLD_CROSSING, OLD_LAMPS } from '../src/data/regions/mainland/map/mainland';
import { buildSaltmarrow } from '../src/data/maps/saltmarrow';
import { QUESTS } from '../src/data/quests';
import { BOWED_WHEAT, FROG_SPAWN, FUSE_TICKS, LAMP_TICKS, PATIENT_LOG, SIGNAL_AT, SIGNAL_CODE, SLIVER_FARM, SLIVER_SEWERS, TELLS, drillAct } from '../src/data/regions/mainland/quests/quests-town';
import { TREES } from '../src/data/trees';
import type { Npc, WorldObject } from '../src/game/entities';
import { Game } from '../src/game/game';
import { count } from '../src/game/inventory';
import { findPath, neighbours8, type Pt } from '../src/game/pathfinding';
import { apply, serialize } from '../src/game/save';
import { xpForLevel, type Skill } from '../src/game/skills';

const run = (g: Game, ticks: number, until?: () => boolean) => {
  for (let i = 0; i < ticks; i++) { g.tick(); if (until?.()) return i; }
  return ticks;
};
const setLevel = (g: Game, s: Skill, lvl: number) => { g.player.xp[s] = xpForLevel(lvl); g.recalcLevels(); };
const npc = (g: Game, id: string) => g.npcs.find((n) => n.def.id === id && !n.dead)!;
const objAt = (g: Game, x: number, y: number) => g.objAt(x, y)!;
const act = (g: Game) => g as unknown as {
  objectOption(o: WorldObject, option: string): void;
  useItemOnObject(itemId: string, o: WorldObject): void;
  useItemOnNpc(itemId: string, n: Npc): void;
};
const bag = (g: Game, id: string) => count(g.player.inventory, id);

function talk(g: Game, id: string, ...picks: string[]): string {
  g.startDialogue(npc(g, id));
  const said: string[] = [];
  for (let guard = 0; g.dialogue && guard < 40; guard++) {
    said.push(g.dialogueText());
    const opts = g.dialogueOptions();
    if (!opts.length) { g.advanceDialogue(); continue; }
    const want = picks.shift();
    const i = want === undefined ? -1 : opts.findIndex((o) => o.text.includes(want));
    if (i < 0) { g.endDialogue(); break; }
    g.advanceDialogue(i);
  }
  return said.join(' | ');
}

/** A game on the mainland, Washed Ashore done, standing in the Brindlewick market. */
function onMainland(seed = 42) {
  const g = new Game(buildSaltmarrow(), seed);
  g.player.quests.washed_ashore = 100;
  g.player.flags.ferried = true;
  g.enterMap('mainland', town(64, 60).x, town(64, 60).y);
  g.tick();
  return g;
}
const at = (x: number, y: number) => town(x, y);
const stand = (g: Game, p: Pt) => { const q = g.world.walkable(p.x, p.y) ? p : g.world.nearestFree(p.x, p.y); g.teleport(q.x, q.y); };

describe('S10: the town tier quests are linked and placed', () => {
  it('every tier quest from S10 is linked, Novice, and in QUESTS', () => {
    const ids = ['wick_and_wax', 'weeds_and_wonders', 'spellbound', 'cords_warning', 'militia_drill', 'bandages', 'harvest_give', 'lamp_roads', 'hespers_candle', 'what_grisk_ate'];
    const linked = TREES.flatMap((t) => t.tiers.map((x) => x.quest)).filter(Boolean);
    for (const id of ids) {
      expect(linked, id).toContain(id);
      expect(QUESTS[id]?.difficulty, id).toBe('Novice');
    }
  });

  it('every skill tree has a built first tier (S10 is done when each tree can be started)', () => {
    for (const t of TREES) expect(t.tiers[0].quest, t.id).toBeTruthy();
  });

  it('every quest object and NPC stands where it can be reached from the market', () => {
    const g = onMainland();
    const from = { x: g.player.x, y: g.player.y };
    const reach = (p: Pt, label: string) => {
      const goals = [p, ...neighbours8(p)].filter((q) => g.world.walkable(q.x, q.y));
      expect(goals.length, label).toBeGreaterThan(0);
      const path = findPath(g.world.walkable, from, goals, { maxNodes: 60000 });
      expect(path?.length ?? 0, label).toBeGreaterThan(0);
    };
    const objects: [string, Pt][] = [
      ['candle_bench', port(19, 68)], ['signal_rocks', SIGNAL_AT.rocks], ['signal_quay', SIGNAL_AT.quay], ['signal_pier', SIGNAL_AT.pier],
      ['scorched_slate', port(30, 50)], ['sweet_cicely_patch', at(63, 55)], ['hemlock_patch', at(48, 79)], ['feverfew_patch', at(57, 67)],
      ['chamomile_patch', at(68, 77)], ['comfrey_patch', at(70, 78)], ['foxglove_patch', at(91, 68)], ['fallen_log', PATIENT_LOG],
      ['contract_board', at(52, 44)], ['bowed_wheat', BOWED_WHEAT], ...OLD_LAMPS.map(([x, y]): [string, Pt] => ['old_lamp', port(x, y)]),
    ];
    for (const [id, p] of objects) {
      expect(g.objAt(p.x, p.y)?.def.id, `${id} at ${p.x},${p.y}`).toBe(id);
      reach(p, id);
    }
    for (const id of ['ness', 'tam', 'mabb', 'jory', 'drill_rig']) reach(npc(g, id), id);
    // Quest NPCs come and go: their spots must be free ground (or have free ground beside them).
    for (const q of Object.values(QUESTS)) for (const qn of q.npcs ?? []) {
      if (qn.map !== 'mainland') continue;
      reach(qn, `${q.id}: ${qn.npc}`);
    }
    reach(FROG_SPAWN, 'frog');
    reach(SLIVER_FARM, 'farm sliver');
  });
});

describe('Wick and Wax', () => {
  it('makes the three colours, sets the posts by the code, and the fog brings Kip home', () => {
    const g = onMainland();
    talk(g, 'corra', 'loft', "Let's find out");
    expect(g.questStage('wick_and_wax')).toBe(10);
    expect(g.player.lore).toContain('hesper_1');
    expect(bag(g, 'hesper_letter')).toBe(1); // the letter the code is in, readable from the bag
    g.takeItem('hesper_letter');
    talk(g, 'corra');
    expect(bag(g, 'hesper_letter')).toBe(1); // lost it? Corra hands it over again
    for (const id of ['red_candle', 'white_candle', 'green_candle']) g.emit({ type: 'make', item: id, qty: 1 });
    expect(g.questStage('wick_and_wax')).toBe(20);
    expect(talk(g, 'nell', 'boat')).toContain('fishing pier');

    for (const id of ['red_candle', 'white_candle', 'green_candle']) g.giveItem(id);
    // Wrong first: green on the quay. The harbour doesn't answer; the candle comes back out.
    act(g).useItemOnObject('green_candle', objAt(g, SIGNAL_AT.quay.x, SIGNAL_AT.quay.y));
    expect(objAt(g, SIGNAL_AT.quay.x, SIGNAL_AT.quay.y).def.id).toBe('signal_quay_green');
    act(g).objectOption(objAt(g, SIGNAL_AT.quay.x, SIGNAL_AT.quay.y), 'Take-candle');
    expect(bag(g, 'green_candle')).toBe(1);

    for (const [post, colour] of Object.entries(SIGNAL_CODE)) act(g).useItemOnObject(`${colour}_candle`, objAt(g, SIGNAL_AT[post].x, SIGNAL_AT[post].y));
    expect(g.questStage('wick_and_wax')).toBe(30);
    expect(npc(g, 'kip')).toBeTruthy();
    talk(g, 'corra');
    expect(g.questStage('wick_and_wax')).toBe(100);
  });

  it('keeps the posts lit after leaving the map and coming back', () => {
    const g = onMainland();
    g.player.quests.wick_and_wax = 100;
    g.enterMap('saltmarrow', 58, 21);
    g.enterMap('mainland', at(64, 60).x, at(64, 60).y);
    for (const [post, colour] of Object.entries(SIGNAL_CODE)) expect(objAt(g, SIGNAL_AT[post].x, SIGNAL_AT[post].y).def.id).toBe(`signal_${post}_${colour}`);
  });

  it('the bench makes each colour from the right wax and wick', () => {
    const g = onMainland();
    g.player.quests.wick_and_wax = 10;
    g.giveItem('beeswax'); g.giveItem('salted_wick');
    stand(g, port(19, 69));
    act(g).useItemOnObject('salted_wick', objAt(g, port(19, 68).x, port(19, 68).y));
    run(g, 10, () => bag(g, 'green_candle') > 0 || !!g.choice);
    if (g.choice) g.startMake('green_candle', objAt(g, port(19, 68).x, port(19, 68).y));
    run(g, 10, () => bag(g, 'green_candle') > 0);
    expect(bag(g, 'green_candle')).toBe(1);
  });
});

describe('Weeds and Wonders', () => {
  it('takes the decoys away and finishes with the three riddle herbs', () => {
    const g = onMainland();
    talk(g, 'wynne', 'teach me', "I'm ready");
    expect(g.questStage('weeds_and_wonders')).toBe(10);
    g.giveItem('hemlock');
    expect(talk(g, 'wynne')).toContain('hemlock');
    expect(bag(g, 'hemlock')).toBe(0);
    for (const id of ['sweet_cicely', 'feverfew', 'comfrey']) g.giveItem(id);
    talk(g, 'wynne');
    expect(g.questStage('weeds_and_wonders')).toBe(100);
  });
});

describe('Spellbound', () => {
  it('a glyph thrown from a few tiles off catches the frog, though it hops away from anyone near', () => {
    const g = onMainland();
    talk(g, 'tobiah', 'worried', 'catch him');
    const frog = npc(g, 'frog')!;
    g.interact({ type: 'use-on-npc', itemId: 'stone_glyph', npc: frog });
    for (let i = 0; i < 300 && g.questStage('spellbound') === 10; i++) g.tick();
    expect(g.questStage('spellbound')).toBe(20);
  });

  it('catches the frog with a stone glyph, and turns a newt back into Wil with the right strokes', () => {
    const g = onMainland();
    talk(g, 'tobiah', 'worried', 'catch him');
    expect(g.questStage('spellbound')).toBe(10);
    const frog = npc(g, 'frog');
    expect(frog).toBeTruthy();
    act(g).useItemOnNpc('tide_glyph', frog); // not handled without a tide glyph? it is: the frog gets wet
    act(g).useItemOnNpc('stone_glyph', frog);
    expect(g.questStage('spellbound')).toBe(20);
    expect(bag(g, 'frog_wil')).toBe(1);
    expect(g.npcs.some((n) => n.def.id === 'frog')).toBe(false);
    talk(g, 'tobiah');
    expect(g.questStage('spellbound')).toBe(30);
    act(g).objectOption(objAt(g, port(30, 50).x, port(30, 50).y), 'Read');
    // Curl first makes a newt and starts again; then wave, crack, curl.
    expect(talk(g, 'tobiah', 'I know the strokes', 'curl', 'wave', 'crack', 'curl', 'Thank')).toContain('newt');
    expect(g.questStage('spellbound')).toBe(100);
    expect(bag(g, 'frog_wil')).toBe(0);
    expect(npc(g, 'wil')).toBeTruthy();
  });

  it('the glyph shop opens only after Spellbound', () => {
    const g = onMainland();
    g.openShop('glyphs');
    expect(g.shopOpen).toBeFalsy();
    g.player.quests.spellbound = 100;
    g.openShop('glyphs');
    expect(g.shopOpen).toBeTruthy();
  });

  it('the frog hops away from anyone who comes close', () => {
    const g = onMainland();
    g.player.quests.spellbound = 10;
    g.syncQuestWorld();
    const frog = npc(g, 'frog');
    stand(g, { x: frog.x + 1, y: frog.y });
    const start = { x: frog.x, y: frog.y };
    run(g, 6);
    expect(frog.x !== start.x || frog.y !== start.y).toBe(true);
  });
});

describe("Cord's Warning", () => {
  it('starts when caught at a stall, and runs clues, accusation, pickpocket and choice', () => {
    const g = onMainland();
    g.emit({ type: 'caught', shop: 'baker' });
    expect(g.questStage('cords_warning')).toBe(5);
    talk(g, 'cord');
    expect(g.questStage('cords_warning')).toBe(10);
    for (const id of ['baker_keeper', 'silk_keeper', 'spice_keeper', 'gems_keeper']) talk(g, id);
    expect(g.questStage('cords_warning')).toBe(20);
    expect(talk(g, 'cord', 'Mabb.', "I'm not sure")).toContain('choir');
    expect(g.questStage('cords_warning')).toBe(20);
    talk(g, 'cord', 'Tam.');
    expect(g.questStage('cords_warning')).toBe(30);
    g.emit({ type: 'steal', npc: 'tam', ok: true });
    expect(bag(g, 'tams_pouch')).toBe(1);
    talk(g, 'cord', 'run errands');
    expect(g.questStage('cords_warning')).toBe(100);
    expect(bag(g, 'glass_token')).toBe(1);
  });
});

describe('Militia Drill', () => {
  it('a careful sparrer reads the tells and lands three clean strikes', () => {
    const g = onMainland();
    setLevel(g, 'attack', 5);
    talk(g, 'cord', 'train', "I'm ready");
    expect(g.questStage('militia_drill')).toBe(10);
    g.startDialogue(npc(g, 'drill_rig'));
    g.advanceDialogue(0); // Begin
    let pending = false; // a clack two beats back
    let lastTell = TELLS[g.questVar('militia_drill', 'tell')];
    for (let beat = 0; beat < 200 && g.questStage('militia_drill') === 10; beat++) {
      const swing = lastTell === 'creak' || pending;
      pending = lastTell === 'clack';
      drillAct(g, swing ? 0 : lastTell === 'sag' ? 1 : 2);
      lastTell = TELLS[g.questVar('militia_drill', 'tell')];
      expect(g.player.curHp).toBeGreaterThanOrEqual(1);
      expect(['', 'block', 'strike', 'idle']).toContain(['', 'block', 'hit', 'strike', 'miss', 'counter', 'idle'][g.questVar('militia_drill', 'res')]);
    }
    expect(g.questStage('militia_drill')).toBe(20);
    g.endDialogue();
    talk(g, 'cord');
    expect(g.questStage('militia_drill')).toBe(100);
    expect(g.owned('militia_jerkin')).toBe(1);
  });

  it('hitting straw that is not open gets you clouted and resets the count', () => {
    const g = onMainland();
    g.player.quests.militia_drill = 10;
    g.setQuestVar('militia_drill', 'cur', 0);
    g.setQuestVar('militia_drill', 'streak', 2);
    drillAct(g, 1);
    expect(g.questVar('militia_drill', 'streak')).toBe(0);
  });
});

describe('Bandages', () => {
  it('fails on the wrong order and passes on Hale, Rook, then sitting Bryn up', () => {
    const g = onMainland();
    talk(g, 'wynne', 'hand', "I'll go");
    expect(g.questStage('bandages')).toBe(10);
    expect(bag(g, 'bandage')).toBe(2);
    expect(npc(g, 'hale')).toBeTruthy();
    talk(g, 'rook', 'Bandage');
    expect(g.questVar('bandages', 'rook')).toBe(0); // Hale was bleeding faster: the scene starts again
    expect(bag(g, 'bandage')).toBe(2);
    talk(g, 'bryn', 'Bandage');
    expect(bag(g, 'bandage')).toBe(2);
    talk(g, 'hale', 'Bandage');
    talk(g, 'rook', 'Bandage');
    talk(g, 'bryn', 'Sit');
    expect(g.questStage('bandages')).toBe(20);
    expect(g.npcs.some((n) => n.def.id === 'hale')).toBe(false);
    talk(g, 'wynne');
    expect(g.questStage('bandages')).toBe(100);
  });

  it('teaches bandage-making only once done', () => {
    const g = onMainland();
    g.giveItem('knife'); g.giveItem('linen');
    const slots = () => [g.player.inventory.findIndex((s) => s?.id === 'knife'), g.player.inventory.findIndex((s) => s?.id === 'linen')] as const;
    g.useItemOnItem(...slots());
    expect(g.player.activity).toBeNull();
    g.player.quests.bandages = 100;
    g.useItemOnItem(...slots());
    expect(g.player.activity?.type).toBe('make');
  });
});

describe('Harvest Give', () => {
  it('needs Farming 10 and Flour Power; wheat now trains Farming', () => {
    const g = onMainland();
    talk(g, 'bess', 'harvest', "I'll do it");
    expect(g.questStage('harvest_give')).toBe(0);
    g.player.quests.flour_power = 100;
    setLevel(g, 'farming', 10);
    talk(g, 'bess', 'harvest', "I'll do it");
    expect(g.questStage('harvest_give')).toBe(10);
    expect(g.player.lore).toContain('rhymes_1');
    expect(bag(g, 'give_rhyme')).toBe(1);
    g.giveItem('red_ribbon');
    act(g).useItemOnObject('red_ribbon', objAt(g, BOWED_WHEAT.x, BOWED_WHEAT.y));
    expect(g.questStage('harvest_give')).toBe(20);
    expect(objAt(g, BOWED_WHEAT.x, BOWED_WHEAT.y).def.id).toBe('sheaf_given');
    talk(g, 'odo', "It's tradition", 'Your father');
    expect(g.questStage('harvest_give')).toBe(30);
    act(g).objectOption(objAt(g, BOWED_WHEAT.x, BOWED_WHEAT.y), 'Say-words');
    expect(g.questStage('harvest_give')).toBe(40);
    talk(g, 'bess');
    expect(g.questStage('harvest_give')).toBe(100);
    expect(bag(g, 'golden_grain')).toBe(1);
  });
});

describe('Lamp Roads', () => {
  /** Running ticks (2 tiles a tick) along the shortest walk from `a` to beside `b`. */
  const runTicks = (g: Game, a: Pt, b: Pt) => {
    const path = findPath(g.world.walkable, a, neighbours8(b).filter((q) => g.world.walkable(q.x, q.y)), { maxNodes: 60000 }) ?? [];
    expect(path.length).toBeGreaterThan(0);
    return Math.ceil(path.length / 2);
  };

  it('the fuse is long enough for the old road, and too short for the main road', () => {
    const g = onMainland();
    const fen = npc(g, 'fen'), ness = npc(g, 'ness');
    const east = port(OLD_CROSSING.x + 1, OLD_CROSSING.y), west = port(OLD_CROSSING.x - 1, OLD_CROSSING.y);
    const lamps = OLD_LAMPS.length * LAMP_TICKS;
    const old = runTicks(g, fen, { x: east.x + 1, y: east.y }) + 2 + runTicks(g, west, ness);
    const main = runTicks(g, fen, ness); // the stones block, so this is the bridge on the main road
    // Lighting the lamps east of Gull Water, then cutting down to the bridge, isn't enough either.
    const eastLamps = OLD_LAMPS.filter(([x]) => x > OLD_CROSSING.x).map(([x, y]) => port(x, y));
    const far = eastLamps[eastLamps.length - 1];
    const detour = runTicks(g, fen, far) + runTicks(g, far, ness);
    expect(old).toBeLessThan(FUSE_TICKS + lamps - 8);
    expect(main).toBeGreaterThan(FUSE_TICKS + 4);
    expect(detour).toBeGreaterThan(FUSE_TICKS + eastLamps.length * LAMP_TICKS);
  });

  it('the crossing stones need Agility 10 and carry you over Gull Water', () => {
    const g = onMainland();
    const stones = objAt(g, port(OLD_CROSSING.x, OLD_CROSSING.y).x, port(OLD_CROSSING.x, OLD_CROSSING.y).y);
    expect(stones.def.id).toBe('lamp_road_stones');
    const east = port(OLD_CROSSING.x + 1, OLD_CROSSING.y);
    g.teleport(east.x, east.y);
    act(g).objectOption(stones, 'Cross');
    expect(g.player.x).toBe(east.x);
    setLevel(g, 'agility', 10);
    act(g).objectOption(stones, 'Cross');
    expect(g.player.x).toBe(east.x - 2);
  });

  it('spoils the parcel when the fuse runs out, and Fen gives another', () => {
    const g = onMainland();
    g.player.quests.unfinished_map = 100;
    setLevel(g, 'agility', 10);
    talk(g, 'fen', 'carried', 'run it');
    expect(g.questStage('lamp_roads')).toBe(10);
    expect(bag(g, 'sealed_parcel')).toBe(1);
    // Banking it doesn't stop the stub burning.
    g.player.inventory[g.player.inventory.findIndex((s) => s?.id === 'sealed_parcel')] = null;
    g.player.bank.push({ id: 'sealed_parcel', qty: 1 });
    run(g, FUSE_TICKS + 1);
    expect(g.owned('sealed_parcel')).toBe(0);
    talk(g, 'fen');
    expect(bag(g, 'sealed_parcel')).toBe(1);
    // Passing a lamp lights it.
    const [lx, ly] = OLD_LAMPS[0];
    stand(g, port(lx, ly + 1));
    g.tick();
    expect(objAt(g, port(lx, ly).x, port(lx, ly).y).def.id).toBe('old_lamp_lit');
    stand(g, ness(g));
    talk(g, 'ness');
    expect(g.questStage('lamp_roads')).toBe(100);
    for (const [x, y] of OLD_LAMPS) expect(objAt(g, port(x, y).x, port(x, y).y).def.id).toBe('old_lamp_lit');
  });
  const ness = (g: Game) => ({ x: npc(g, 'ness').x + 1, y: npc(g, 'ness').y });
});

describe("Hesper's Candle", () => {
  it('needs Wick and Wax; the mould makes it, and only the altar flame lights it', () => {
    const g = onMainland();
    setLevel(g, 'devotion', 10);
    g.player.quests.lanterns_call = 100;
    g.player.quests.lanterns_light = 100; // the Vigil's tier 1
    expect(talk(g, 'aldous')).not.toContain('harbour posts');
    g.player.quests.wick_and_wax = 100;
    talk(g, 'aldous', 'harbour posts', 'honoured');
    expect(g.questStage('hespers_candle')).toBe(10);
    expect(bag(g, 'hesper_letter_2')).toBe(1);
    expect(g.player.lore).toContain('hesper_2');
    g.emit({ type: 'make', item: 'lumpy_candle', qty: 1 });
    expect(g.questStage('hespers_candle')).toBe(10);
    g.emit({ type: 'make', item: 'hesper_candle', qty: 1 });
    expect(g.questStage('hespers_candle')).toBe(20);
    g.giveItem('hesper_candle');
    const altar = [...g.world.objects.values()].find((o) => o.def.id === 'altar')!;
    act(g).useItemOnObject('hesper_candle', altar);
    expect(g.questStage('hespers_candle')).toBe(30);
    expect(bag(g, 'hesper_candle_lit')).toBe(1);
    talk(g, 'aldous');
    expect(g.questStage('hespers_candle')).toBe(100);
  });
});

describe('What Grisk Ate', () => {
  it('finds the chip at the throne, hums to two slivers, and opens the contract board', () => {
    const g = onMainland();
    g.player.quests.rats_in_cellar = 100;
    for (const s of ['attack', 'strength', 'defence', 'vitality'] as const) setLevel(g, s, 20);
    talk(g, 'pell', 'Shiny', "I'll go");
    expect(g.questStage('what_grisk_ate')).toBe(10);
    talk(g, 'tobiah', "didn't get the crown");
    expect(g.questStage('what_grisk_ate')).toBe(15);

    g.enterMap('sewers', 36, 26);
    const throne = [...g.world.objects.values()].find((o) => o.def.id === 'junk_throne')!;
    act(g).objectOption(throne, 'Search');
    expect(g.questStage('what_grisk_ate')).toBe(20);
    const chip = () => g.player.inventory.findIndex((s) => s?.id === 'humming_chip');
    const last = () => g.messages[g.messages.length - 1]?.text ?? '';
    g.useItem(chip());
    expect(last()).toMatch(/hums back|singing/);
    stand(g, { x: SLIVER_SEWERS.x, y: SLIVER_SEWERS.y + 1 });
    g.useItem(chip());
    expect(bag(g, 'glass_sliver')).toBe(1);

    g.enterMap('mainland', SLIVER_FARM.x, SLIVER_FARM.y + 1);
    stand(g, { x: SLIVER_FARM.x, y: SLIVER_FARM.y + 1 });
    g.useItem(chip());
    const rat = npc(g, 'shard_rat');
    expect(rat).toBeTruthy();
    g.emit({ type: 'kill', npc: 'shard_rat', mode: 'melee' });
    expect(g.questStage('what_grisk_ate')).toBe(30);
    expect(g.player.lore).toContain('rhymes_2');
    talk(g, 'tobiah');
    expect(g.questStage('what_grisk_ate')).toBe(100);

    const board = objAt(g, at(52, 44).x, at(52, 44).y);
    act(g).objectOption(board, 'Read');
    expect(g.player.slayTask).toBeTruthy();
  });

  it('a Slaying contract counts kills and survives a save', () => {
    const g = onMainland();
    g.player.slayTask = { task: 'cows', left: 9, total: 9 };
    const h = new Game(buildSaltmarrow(), 1);
    apply(h, JSON.parse(JSON.stringify(serialize(g))));
    expect(h.player.slayTask).toEqual({ task: 'cows', left: 9, total: 9 });
    const bad = JSON.parse(JSON.stringify(serialize(g)));
    bad.player.slayTask = { task: 'constructor', left: 5, total: 5 };
    const k = new Game(buildSaltmarrow(), 1);
    apply(k, bad);
    expect(k.player.slayTask).toBeNull();
  });
});

describe('map markers and doors', () => {
  it('marks only tracked quests, and quests you could start now', () => {
    const g = onMainland();
    g.setQuestStage('wick_and_wax', 10);
    const corraBench = (m: { label: string }) => m.label.startsWith('Make a red');
    expect(g.questMarkers().some(corraBench)).toBe(true);
    g.toggleTrack('wick_and_wax');
    expect(g.questMarkers().some(corraBench)).toBe(false);
    // Hesper's Candle needs Wick and Wax first: no start marker for it until then
    expect(g.questMarkers().some((m) => m.quest === 'hespers_candle')).toBe(false);
    expect(g.questMarkers().filter((m) => m.start).length).toBeGreaterThan(0);
  });

  it('hides each part of a stage once it is done', () => {
    const g = onMainland();
    g.setQuestStage('wick_and_wax', 20);
    const posts = () => g.questMarkers().filter((m) => m.label.endsWith('post'));
    expect(posts()).toHaveLength(3);
    g.setQuestVar('wick_and_wax', 'post_quay', 2);
    expect(posts().map((m) => m.label)).toEqual(['Light the rocks post', 'Light the pier post']);
  });

  it('every Brindlewick door opens onto a path', () => {
    const g = onMainland();
    for (const [x, y] of [[44, 71], [52, 71], [72, 70], [80, 70], [87, 70]] as const) expect(g.world.tile(at(x, y).x, at(x, y).y)).toBe('=');
  });
});

describe('held direction', () => {
  it('a flick let go before the tick still takes one step; a held one stops on release', () => {
    const g = onMainland();
    const p = g.player, x0 = p.x;
    g.setHeldDirection({ dx: 1, dy: 0 });
    g.setHeldDirection(null);
    g.tick();
    expect(p.x).toBe(x0 + 1);
    g.tick();
    expect(p.x).toBe(x0 + 1);
    g.setHeldDirection({ dx: -1, dy: 0 });
    g.tick();
    g.setHeldDirection(null);
    g.tick();
    expect(p.x).toBe(x0);
    // dropped rather than let go (the app went to the background): no step
    g.setHeldDirection({ dx: 1, dy: 0 });
    g.setHeldDirection(null, false);
    g.tick();
    expect(p.x).toBe(x0);
  });
});
