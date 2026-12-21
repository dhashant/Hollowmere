import { describe, expect, it } from 'vitest';
import { DIALOGUES } from '../src/data/dialogues';
import { ITEMS } from '../src/data/items';
import { FAMILIES } from '../src/data/shards';
import { LORE } from '../src/data/lore';
import { BLESSINGS, SPELLS } from '../src/data/magic';
import { MAP_BUILDERS } from '../src/data/maps';
import { buildSaltmarrow } from '../src/data/maps/saltmarrow';
import { type DropTable, NPCS } from '../src/data/npcs';
import { COOKING, OBJECTS } from '../src/data/objects';
import { QUESTS } from '../src/data/quests';
import { RECIPES } from '../src/data/recipes';
import { SHOPS } from '../src/data/shops';
import { shopBuys } from '../src/game/shop';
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

  it("marks every unique with its source and includes Grisk's crown in his rare drops", () => {
    const uniques = Object.values(ITEMS).filter((d) => d.unique && !d.bundleOf);
    for (const d of uniques) expect(d.uniqueSource, `${d.id} source`).toBeTruthy();
    expect(ITEMS.grisk_crown.unique).toBe(true);
    expect(ITEMS.grisk_crown.uniqueSource).toBe('Rat-King Grisk');
    const grisk = NPCS.grisk;
    if (!grisk?.combat) throw new Error('Rat-King Grisk must have combat drops');
    expect(dropItems(grisk.combat.drops)).toContain('grisk_crown');
    expect(dropItems(grisk.combat.drops)).toContain('grisk_fork');
  });

  it('readable items name real lore pieces', () => {
    for (const d of Object.values(ITEMS)) if (d.lore) expect(d.lore in LORE, `${d.id} → ${d.lore}`).toBe(true);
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
      for (const r of [o.resource, ...Object.values(o.methods ?? {})]) {
        for (const y of r?.yields ?? []) expect(isItem(y.item), `${o.id} yields ${y.item}`).toBe(true);
        if (r?.bait) expect(isItem(r.bait), `${o.id} bait ${r.bait}`).toBe(true);
      }
      // Every extra method needs its action listed, or the player can never choose it.
      for (const action of Object.keys(o.methods ?? {})) expect(o.actions, `${o.id} action ${action}`).toContain(action);
    }
    for (const n of Object.values(NPCS)) {
      if (n.combat) for (const id of dropItems(n.combat.drops)) for (const real of FAMILIES[id] ? Object.values(FAMILIES[id]) : [id]) expect(isItem(real), `${n.id} drops ${real}`).toBe(true);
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
      for (const [stage, ms] of Object.entries(q.markers ?? {})) for (const m of [ms].flat()) {
        if (m.npc) expect(m.npc in NPCS, `${q.id} marker ${stage} → ${m.npc}`).toBe(true);
        else expect(m.x !== undefined && m.y !== undefined, `${q.id} marker ${stage} needs an npc or x/y`).toBe(true);
      }
    }
  });

  it('tasks name real NPCs, items and maps, and move to a stage the journal knows', () => {
    for (const q of Object.values(QUESTS)) {
      for (const [stage, t] of Object.entries(q.tasks ?? {})) {
        const at = `${q.id} task ${stage}`;
        expect(q.journal[t.next], `${at} → stage ${t.next} has no journal entry`).toBeTruthy();
        expect(t.next, at).toBeGreaterThan(Number(stage));
        if (t.kind === 'talk') for (const n of t.npcs) expect(NPCS[n]?.dialogue, `${at} → ${n} must exist and talk`).toBeTruthy();
        if (t.kind === 'bring') {
          for (const id of Object.keys(t.items)) expect(id in ITEMS, `${at} → ${id}`).toBe(true);
          expect(t.to in NPCS, `${at} → ${t.to}`).toBe(true);
        }
        if (t.kind === 'visit') for (const pl of t.places) expect(!pl.map || pl.map in MAP_BUILDERS, `${at} → map ${pl.map}`).toBe(true);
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

describe('spells', () => {
  it('every spell uses at least one real glyph (so casts left is a real number)', () => {
    for (const sp of SPELLS) {
      expect(Object.keys(sp.glyphs).length, sp.id).toBeGreaterThan(0);
      for (const [id, q] of Object.entries(sp.glyphs)) { expect(isItem(id), `${sp.id} → ${id}`).toBe(true); expect(q).toBeGreaterThan(0); }
    }
  });
});

describe('shops and item values', () => {
  it('every shop has a real owner who points back at it, and stocks real items', () => {
    for (const [id, shop] of Object.entries(SHOPS)) {
      expect(shop.id).toBe(id);
      const owner = NPCS[shop.owner];
      expect(owner, `${id} owner`).toBeTruthy();
      expect(owner.shop, `${shop.owner}.shop`).toBe(id);
      for (const s of shop.stock) {
        expect(isItem(s.item), `${id} stocks ${s.item}`).toBe(true);
        expect(ITEMS[s.item].tradeable, `${id} stocks untradeable ${s.item}`).not.toBe(false);
        expect(s.qty).toBeGreaterThan(0);
      }
      // A shop may pay a premium for what it never sells (the Warren post buys bones), but never loses on a loop.
      const loops = shop.stock.some((s) => shopBuys(shop, ITEMS[s.item]));
      if (loops) expect(shop.buyRate).toBeLessThan(shop.sellRate);
    }
    for (const n of Object.values(NPCS)) if (n.shop) expect(SHOPS[n.shop], `${n.id}.shop`).toBeTruthy();
  });

  it('processing never loses value: what a recipe makes is worth at least what it uses', () => {
    // Hesper's mould is a quest puzzle: its wrong fillings are meant to waste the wax.
    for (const r of RECIPES.filter((x) => !x.tool || ITEMS[x.tool].tradeable !== false)) {
      const cost = Object.entries(r.inputs).reduce((n, [id, q]) => n + ITEMS[id].value * q, 0);
      expect(ITEMS[r.output].value * r.qty, `${r.id}: ${ITEMS[r.output].value}×${r.qty} vs ${cost}`).toBeGreaterThanOrEqual(cost);
    }
    for (const c of COOKING) expect(ITEMS[c.cooked].value, c.cooked).toBeGreaterThanOrEqual(ITEMS[c.raw].value);
  });

  it('metal tiers climb: each armour tier is worth more than the one below', () => {
    const tiers = ['bronze', 'iron', 'steel', 'cobalt'];
    for (const piece of ['helm', 'platebody', 'platelegs']) {
      const values = tiers.map((t) => ITEMS[`${t}_${piece}`]?.value ?? 0);
      for (let i = 1; i < values.length; i++) expect(values[i], `${tiers[i]}_${piece}`).toBeGreaterThan(values[i - 1]);
    }
  });
});

describe('quest tracker objectives', () => {
  it('has a short, sensible objective source for every started stage', () => {
    for (const q of Object.values(QUESTS)) {
      for (const [stage, text] of Object.entries(q.journal)) {
        if (Number(stage) === 0 || Number(stage) >= q.completeStage) continue;
        const marks = Object.keys(q.markers ?? {}).map(Number).filter((k) => k <= Number(stage));
        const first = text.split(/(?<=[.!?])\s/)[0];
        expect(marks.length > 0 || first.length > 0, `${q.id} stage ${stage}`).toBe(true);
      }
      for (const m of Object.values(q.markers ?? {}).flat()) {
        if (m.count) expect(m.count.need, `${q.id} count`).toBeGreaterThan(0);
      }
    }
  });
});
