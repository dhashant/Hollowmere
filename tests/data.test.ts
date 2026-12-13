import { describe, expect, it } from 'vitest';
import { DIALOGUES } from '../src/data/dialogues';
import { ITEMS } from '../src/data/items';
import { BLESSINGS, SPELLS } from '../src/data/magic';
import { buildSaltmarrow } from '../src/data/maps/saltmarrow';
import { type DropTable, NPCS } from '../src/data/npcs';
import { COOKING, OBJECTS } from '../src/data/objects';
import { QUESTS } from '../src/data/quests';
import { RECIPES } from '../src/data/recipes';
import { SKILL_UNLOCKS } from '../src/data/unlocks';
import { SKILLS } from '../src/game/skills';
import dialoguesSrc from '../src/data/dialogues.ts?raw';
import questsSrc from '../src/data/quests.ts?raw';

/*
 * Content is data spread over many files, and the files refer to each other by id. These tests catch
 * a typo in an id (a recipe needing an item that doesn't exist, a dialogue jumping to a missing node)
 * before it turns into a crash or a dead end in play.
 */

const isItem = (id: string) => id in ITEMS;
const dropItems = (t: DropTable) => [
  ...(t.always ?? []).map((d) => d.item),
  ...(t.main ?? []).flatMap((e) => (e.drop ? [e.drop.item] : [])),
  ...(t.rare ?? []).map((e) => e.drop.item),
];

describe('item references', () => {
  it('every item has a matching id key, a name and a non-negative value', () => {
    for (const [id, d] of Object.entries(ITEMS)) {
      expect(d.id, id).toBe(id);
      expect(d.name.length, id).toBeGreaterThan(0);
      expect(d.value, id).toBeGreaterThanOrEqual(0);
    }
  });

  it('recipes only use and make items that exist', () => {
    for (const r of RECIPES) {
      expect(isItem(r.output), `${r.id} output`).toBe(true);
      if (r.tool) expect(isItem(r.tool), `${r.id} tool`).toBe(true);
      for (const id of Object.keys(r.inputs)) expect(isItem(id), `${r.id} input ${id}`).toBe(true);
      expect(r.qty, r.id).toBeGreaterThan(0);
      expect(r.ticks, r.id).toBeGreaterThan(0);
    }
  });

  it('cooking, gathering, drops, pickpocket loot and spell glyphs name real items', () => {
    for (const c of COOKING) expect(isItem(c.raw) && isItem(c.cooked), c.raw).toBe(true);
    for (const o of Object.values(OBJECTS)) {
      for (const y of o.resource?.yields ?? []) expect(isItem(y.item), `${o.id} yields ${y.item}`).toBe(true);
    }
    for (const n of Object.values(NPCS)) {
      if (n.combat) for (const id of dropItems(n.combat.drops)) expect(isItem(id), `${n.id} drops ${id}`).toBe(true);
      if (n.thieving) for (const id of dropItems(n.thieving.loot)) expect(isItem(id), `${n.id} loot ${id}`).toBe(true);
    }
    for (const s of SPELLS) for (const id of Object.keys(s.glyphs)) expect(isItem(id), `${s.id} glyph ${id}`).toBe(true);
  });

  it('item ids written in dialogue and quest scripts exist', () => {
    // Scripts give and take items in code, e.g. g.giveItem('bronze_axe'); scan the source for them.
    const calls = /\b(?:giveItem|takeItem|count|hasItem)\([^'"]*['"]([a-z0-9_]+)['"]/g;
    let checked = 0;
    for (const [file, src] of [['dialogues.ts', dialoguesSrc], ['quests.ts', questsSrc]]) {
      for (const m of src.matchAll(calls)) {
        expect(isItem(m[1]), `${file}: ${m[0]}`).toBe(true);
        checked++;
      }
    }
    expect(checked).toBeGreaterThan(10); // the scan itself still finds the scripts' item ids
  });
});

describe('objects and NPCs', () => {
  it('depleted objects turn into objects that exist', () => {
    for (const o of Object.values(OBJECTS)) {
      if (o.resource?.depletedAs) expect(o.resource.depletedAs in OBJECTS, `${o.id} → ${o.resource.depletedAs}`).toBe(true);
    }
  });

  it('every NPC with dialogue points at a dialogue that exists', () => {
    for (const n of Object.values(NPCS)) if (n.dialogue) expect(n.dialogue in DIALOGUES, n.id).toBe(true);
  });

  it('humanoid NPCs have a look and fighters have sane stats', () => {
    for (const n of Object.values(NPCS)) {
      if (n.sprite === 'humanoid') expect(n.look, n.id).toBeTruthy();
      if (n.combat) {
        expect(n.combat.hp, n.id).toBeGreaterThan(0);
        expect(n.combat.speed, n.id).toBeGreaterThan(0);
        expect(n.combat.respawnTicks, n.id).toBeGreaterThan(0);
      }
    }
  });
});

describe('dialogue graphs', () => {
  it('every next / option target is a node in the same dialogue', () => {
    for (const [id, d] of Object.entries(DIALOGUES)) {
      for (const [nodeId, node] of Object.entries(d.nodes)) {
        if (node.next) expect(node.next in d.nodes, `${id}.${nodeId} → ${node.next}`).toBe(true);
        for (const o of node.options ?? []) {
          if (o.next) expect(o.next in d.nodes, `${id}.${nodeId} option "${o.text}" → ${o.next}`).toBe(true);
        }
      }
    }
  });
});

describe('quests', () => {
  it('have a journal entry for the final stage and markers that point at real NPCs', () => {
    for (const q of Object.values(QUESTS)) {
      expect(q.journal[q.completeStage], `${q.id} journal for stage ${q.completeStage}`).toBeTruthy();
      for (const [stage, m] of Object.entries(q.markers ?? {})) {
        if (m.npc) expect(m.npc in NPCS, `${q.id} marker ${stage} → ${m.npc}`).toBe(true);
        else expect(m.x !== undefined && m.y !== undefined, `${q.id} marker ${stage} needs an npc or x/y`).toBe(true);
      }
    }
  });
});

describe('skills, spells and blessings', () => {
  it('every skill has an unlock list in level order', () => {
    for (const s of SKILLS) {
      const levels = SKILL_UNLOCKS[s].map((u) => u.level);
      expect(levels.length, s).toBeGreaterThan(0);
      expect([...levels].sort((a, b) => a - b), s).toEqual(levels);
    }
  });

  it('ids are unique', () => {
    for (const list of [SPELLS, BLESSINGS, RECIPES]) {
      const ids = list.map((x) => x.id);
      expect(new Set(ids).size).toBe(ids.length);
    }
  });
});

describe('Saltmarrow map data', () => {
  const map = buildSaltmarrow();
  const inside = (p: { x: number; y: number }) => p.x >= 0 && p.y >= 0 && p.x < map.width && p.y < map.height;

  it('has a tile for every cell and everything placed inside the map', () => {
    expect(map.tiles.length).toBe(map.width * map.height);
    for (const o of map.objects) expect(inside(o) && o.id in OBJECTS, `${o.id} at ${o.x},${o.y}`).toBe(true);
    for (const s of map.spawns) expect(inside(s) && s.npc in NPCS, `${s.npc} at ${s.x},${s.y}`).toBe(true);
    for (const l of map.landmarks) expect(inside(l), l.label).toBe(true);
    expect(inside(map.playerStart) && inside(map.respawn)).toBe(true);
  });

  it('never puts two objects on one tile', () => {
    const seen = new Set<string>();
    for (const o of map.objects) {
      const k = `${o.x},${o.y}`;
      expect(seen.has(k), `two objects at ${k}`).toBe(false);
      seen.add(k);
    }
  });
});
