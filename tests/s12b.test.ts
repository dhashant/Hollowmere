import { describe, expect, it } from 'vitest';
import { ITEMS } from '../src/data/items';
import { buildSaltmarrow } from '../src/data/maps/saltmarrow';
import { buildSewers, GRISK_LAIR } from '../src/data/regions/mainland/map/sewers';
import { NPCS } from '../src/data/npcs';
import { Game } from '../src/game/game';
import { Npc } from '../src/game/entities';
import { apply, serialize } from '../src/game/save';
import { xpForLevel } from '../src/game/skills';

const island = () => new Game(buildSaltmarrow(), 42);
const cavern = () => new Game(buildSewers(), 42);
const slot = (g: Game, id: string) => g.player.inventory.findIndex((s) => s?.id === id);

describe('S12b enemy combat', () => {
  it('lands a reserved arrow hit without subtracting its damage twice', () => {
    const g = island();
    const at = { x: 10, y: 10 };
    g.teleport(at.x, at.y);
    g.player.xp.ranged = xpForLevel(99);
    g.recalcLevels();
    g.giveItem('shortbow');
    g.equip(slot(g, 'shortbow'));
    g.giveItem('bronze_arrow', 10);
    g.equip(slot(g, 'bronze_arrow'));
    const target = new Npc(NPCS.chicken, { x: at.x + 2, y: at.y });
    g.npcs.push(target);
    g.startCombat(target);

    g.tick();
    const reservedHp = target.curHp;
    expect(g.projectiles.some((projectile) => projectile.kind === 'arrow')).toBe(true);
    g.tick();

    expect(target.curHp).toBe(reservedHp);
    expect(target.splats.at(-1)?.dmg).toBeGreaterThan(0);
  });

  it('uses the declared ranged and magic attack modes', () => {
    const g = cavern();
    g.teleport(23, 4);
    for (const [id, kind, x] of [
      ['gull', 'arrow', 21],
      ['shard_rat', 'spell', 21],
    ] as const) {
      const target = new Npc(NPCS[id], { x, y: 4 });
      target.target = g.player;
      g.npcs.push(target);
      g.tick();
      expect(g.projectiles.some((projectile) => projectile.kind === kind), id).toBe(true);
      g.npcs.splice(g.npcs.indexOf(target), 1);
      g.projectiles = [];
    }
  });

  it('records a spell element, rather than only the magic damage type, as a discovered weakness', () => {
    const g = island();
    g.teleport(10, 10);
    g.player.xp.magic = xpForLevel(99);
    g.recalcLevels();
    g.player.spell = 'stone_bolt';
    g.giveItem('gale_glyph', 30);
    g.giveItem('stone_glyph', 30);
    const def = NPCS.shard_rat;
    const target = new Npc({ ...def, combat: { ...def.combat!, weakness: 'stone', hp: 500 } }, { x: 12, y: 10 });
    g.npcs.push(target);
    g.startCombat(target);
    for (let i = 0; i < 50 && !g.player.bestiary.shard_rat?.weakness; i++) g.tick();

    expect(g.player.bestiary.shard_rat?.weakness).toBe('stone');
    expect(g.player.bestiary.shard_rat?.tried).toContain('stone');
    expect(g.player.bestiary.shard_rat?.tried).toContain('magic');
  });

  it('gives sewer rats shared pack identity and keeps their movement inside its bounds', () => {
    const g = cavern();
    const pack = g.npcs.filter((npc) => npc.packId === 'west-run');
    expect(pack).toHaveLength(5);
    expect(pack.every((npc) => !!npc.wanderArea)).toBe(true);
    const rat = pack[0];
    g.teleport(rat.x, rat.y - 1);
    g.startCombat(rat);
    for (let i = 0; i < 12; i++) g.tick();
    expect(pack.every((npc) => npc.x >= 6 && npc.x < 22 && npc.y >= 10 && npc.y < 22)).toBe(true);
    expect(pack.some((npc) => npc !== rat && npc.target === g.player)).toBe(true);
  });
});

describe('S12b Commonplace Book and boss guidance', () => {
  it('persists learned creature and item knowledge and defaults old saves safely', () => {
    const g = cavern();
    g.giveItem('grisk_fork');
    g.examineItem('iron_sword');
    g.recordItemSource('bones', 'Told by the gravedigger', true);
    g.player.bestiary.grisk = { kills: 1, tried: ['blunt'], weakness: 'blunt', drops: ['grisk_fork'] };
    g.player.collectionLog.grisk_fork = 1;
    const data = JSON.parse(JSON.stringify(serialize(g)));
    const loaded = cavern();
    apply(loaded, data);

    expect(loaded.player.seenItems).toContain('grisk_fork');
    expect(loaded.player.seenItems).toContain('iron_sword');
    expect(loaded.player.toldItems).toContain('bones');
    expect(loaded.player.itemSources.bones).toEqual(['Told by the gravedigger']);
    expect(loaded.player.bestiary.grisk.weakness).toBe('blunt');
    expect(loaded.player.collectionLog.grisk_fork).toBe(1);

    delete data.player.bestiary;
    delete data.player.seenItems;
    delete data.player.toldItems;
    const old = cavern();
    apply(old, data);
    expect(old.player.bestiary).toEqual({});
    expect(old.player.toldItems).toEqual([]);
  });

  it('warns once when entering Grisk’s room below the recommended setup', () => {
    const g = cavern();
    g.teleport(GRISK_LAIR.x - 6, GRISK_LAIR.y - 6);
    g.tick();
    g.tick();
    expect(g.messages.filter((message) => message.text.includes("Ahead lies Rat-King Grisk")).length).toBe(1);
    expect(g.player.bossWarnings).toContain('grisk');
  });

  it('does not warn when the recommended levels and carried healing are met', () => {
    const g = cavern();
    const setup = NPCS.grisk.boss!.setup!;
    for (const [skill, level] of Object.entries(setup.levels)) g.player.xp[skill as keyof typeof g.player.xp] = xpForLevel(level);
    g.recalcLevels();
    g.giveItem('herring', setup.foodHeals / ITEMS.herring.food!.heals);
    g.teleport(GRISK_LAIR.x - 6, GRISK_LAIR.y - 6);
    g.tick();
    expect(g.messages.some((message) => message.text.includes("Ahead lies Rat-King Grisk"))).toBe(false);
  });
});
