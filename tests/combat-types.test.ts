import { describe, expect, it } from 'vitest';
import { ITEMS } from '../src/data/items';
import { buildSaltmarrow } from '../src/data/maps/saltmarrow';
import { NPCS } from '../src/data/npcs';
import { SPELLS } from '../src/data/magic';
import { FAMILY_STYLES, familyOfIcon, hitType, stylesOf } from '../src/data/weapons';
import { simulateMany } from '../src/game/bossSim';
import {
  addBonuses, defenceFor, lowestDefence, meleeDps, meleeHitChance, meleeMaxHit, spellMaxHit, weakMax, ZERO_BONUSES,
  type Bonuses, type Combatant, type MeleeStyle,
} from '../src/game/combat';
import { Npc } from '../src/game/entities';
import { Game } from '../src/game/game';
import { compareGear } from '../src/game/gear';
import { xpForLevel } from '../src/game/skills';

/*
 * S12a: attack types, defence per type, weaknesses and elements (docs/03 §1.2), and the weapon
 * families (docs/03 §1.3).
 */

const newGame = () => new Game(buildSaltmarrow(), 42);
const slot = (g: Game, id: string) => g.player.inventory.findIndex((s) => s?.id === id);
const wield = (g: Game, ...ids: string[]) => { for (const id of ids) { g.giveItem(id, ITEMS[id].stackable ? 50 : 1); g.equip(slot(g, id)); } };

/** A player at the given melee levels, wearing a weapon: their best style against a target. */
function player(weapon: string, lvl = 10): (style: MeleeStyle) => Combatant {
  const def = ITEMS[weapon];
  const fam = familyOfIcon(def.icon);
  const bonuses = addBonuses(ZERO_BONUSES, def.equip!.bonuses);
  return (style) => ({ atkLevel: lvl, strLevel: lvl, defLevel: lvl, bonuses, style, type: hitType(fam, style), pierce: fam === 'flail' ? 0.25 : 0 });
}
const bestDps = (weapon: string, d: Combatant) => {
  const p = player(weapon);
  const speed = ITEMS[weapon].equip!.speed ?? 4;
  return Math.max(...(['accurate', 'aggressive', 'defensive'] as const).map((s) => meleeDps(p(s), d, speed)));
};
const npcSide = (id: string): Combatant => {
  const c = NPCS[id].combat!;
  return { atkLevel: c.atk, strLevel: c.str, defLevel: c.def, bonuses: c.bonuses, type: c.type, weakness: c.weakness, resist: c.resist };
};

describe('defence per type', () => {
  it('adds per-type defences together and reads them', () => {
    const b = addBonuses(addBonuses(ZERO_BONUSES, { def: 10, defT: { blunt: -3 } }), { def: 2, defT: { blunt: 1, magic: 4 } });
    expect(defenceFor(b, 'blunt')).toBe(10);
    expect(defenceFor(b, 'magic')).toBe(16);
    expect(defenceFor(b, 'point')).toBe(12);
    expect(lowestDefence(b)).toBe(10);
  });

  it('plate turns blades and arrows but not hammers or spells; leather turns spells', () => {
    const plate = ITEMS.bronze_platebody.equip!.bonuses as Bonuses;
    expect(defenceFor(plate, 'edge')).toBeGreaterThan(plate.def);
    expect(defenceFor(plate, 'ranged')).toBeGreaterThan(plate.def);
    expect(defenceFor(plate, 'blunt')).toBeLessThan(plate.def);
    expect(defenceFor(plate, 'magic')).toBeLessThan(defenceFor(plate, 'blunt'));
    const leather = ITEMS.leather_body.equip!.bonuses as Bonuses;
    expect(defenceFor(leather, 'magic')).toBeGreaterThan(leather.def);
    expect(defenceFor(leather, 'ranged')).toBeLessThan(leather.def);
  });

  it('the gear comparison shows where a piece defends differently by type', () => {
    const levels = newGame().player.levels;
    const c = compareGear({ body: 'leather_body' }, levels, 'bronze_platebody')!;
    const vs = (t: string) => c.changes.find((x) => x.key === `def_${t}`);
    expect(vs('blunt')).toBeTruthy();
    expect(vs('magic')!.to).toBeLessThan(vs('magic')!.from);
  });
});

describe('weaknesses and resistances', () => {
  it('a hit to a weakness meets the lowest defence; a resisted hit does half', () => {
    const d: Combatant = { atkLevel: 5, strLevel: 5, defLevel: 5, bonuses: { atk: 0, str: 0, def: 10, defT: { blunt: -8, edge: 10 } }, weakness: 'point', resist: 'edge' };
    const a = (type: 'point' | 'edge'): Combatant => ({ atkLevel: 20, strLevel: 20, defLevel: 1, bonuses: { atk: 10, str: 10, def: 0 }, type });
    // the point is a weakness: it meets blunt's 2 (as a blunt hit would), not point's 10, and hits harder
    expect(meleeHitChance(a('point'), d)).toBe(meleeHitChance({ ...a('point'), type: 'blunt' }, { ...d, weakness: undefined }));
    expect(meleeMaxHit(a('point'), d)).toBe(weakMax(meleeMaxHit(a('point'))));
    expect(meleeMaxHit(a('edge'), d)).toBe(Math.floor(meleeMaxHit(a('edge')) / 2));
  });

  it('a spell of the element a foe is weak to hits about 25% harder; a resisted one half', () => {
    const d: Combatant = { atkLevel: 1, strLevel: 1, defLevel: 1, bonuses: ZERO_BONUSES, weakness: 'ember', resist: 'tide' };
    expect(spellMaxHit(8, 'ember', d)).toBe(10);
    expect(spellMaxHit(8, 'tide', d)).toBe(4);
    expect(spellMaxHit(8, 'gale', d)).toBe(8);
    expect(spellMaxHit(8, 'gale', d, 0.8)).toBe(6); // a rod's weaker casts
    for (const s of SPELLS) expect(['gale', 'tide', 'stone', 'ember']).toContain(s.element);
  });

  it('every creature that fights has a type of hit and an examine hint', () => {
    for (const n of Object.values(NPCS)) {
      if (!n.combat) continue;
      expect(n.combat.type, n.id).toBeTruthy();
      expect(n.combat.hint, n.id).toBeTruthy();
    }
  });

  it('examining a creature gives its hint', () => {
    const g = newGame();
    const goblin = new Npc(NPCS.goblin, g.world.nearestFree(g.player.x + 2, g.player.y));
    g.examineNpc(goblin);
    expect(g.messages.at(-1)!.text).toBe(NPCS.goblin.combat!.hint);
  });
});

describe('the attack-type checks (docs/08 S12)', () => {
  it('a flail clearly beats a sword on goblins', () => {
    const goblin = npcSide('goblin');
    for (const [flail, sword] of [['bronze_flail', 'bronze_sword'], ['iron_flail', 'iron_sword']]) {
      expect(bestDps(flail, goblin), `${flail} vs ${sword}`).toBeGreaterThan(bestDps(sword, goblin) * 1.25);
    }
  });

  it('a sword beats a flail on spiders', () => {
    for (const [flail, sword] of [['bronze_flail', 'bronze_sword'], ['iron_flail', 'iron_sword']]) {
      expect(bestDps(sword, npcSide('forest_spider')), `${sword} vs ${flail}`).toBeGreaterThan(bestDps(flail, npcSide('forest_spider')) * 1.5);
    }
  });

  it('on a foe with no weakness the families stay close (no one weapon wins everywhere)', () => {
    const rat = npcSide('sewer_rat');
    const dps = ['bronze_sword', 'bronze_flail', 'bronze_falchion', 'bronze_bill', 'ash_quarterstaff'].map((w) => bestDps(w, rat));
    expect(Math.max(...dps) / Math.min(...dps)).toBeLessThan(1.3);
  });
});

describe('weapon families', () => {
  it('every weapon belongs to a family, and each swinging family names three styles', () => {
    for (const d of Object.values(ITEMS)) {
      if (d.equip?.slot !== 'weapon') continue;
      expect(familyOfIcon(d.icon), d.id).not.toBe('unarmed');
    }
    for (const [f, s] of Object.entries(FAMILY_STYLES)) {
      expect(s.map((x) => x.style), f).toEqual(['accurate', 'aggressive', 'defensive']);
      expect(new Set(s.map((x) => x.name)).size, f).toBe(3);
    }
    expect(stylesOf('sword')!.map((s) => `${s.name}:${s.type}`)).toEqual(['Thrust:point', 'Downright:edge', 'Guardant:edge']);
    expect(stylesOf('bow')).toBeNull();
  });

  it('the Combat tab style picks the hit: a sword thrusts with the point or cuts with the edge, a flail is blunt', () => {
    const g = newGame();
    expect(g.hitType).toBe('blunt'); // fists
    wield(g, 'bronze_sword');
    g.player.style = 'accurate';
    expect(g.hitType).toBe('point');
    g.player.style = 'aggressive';
    expect(g.hitType).toBe('edge');
    wield(g, 'bronze_flail');
    expect(g.hitType).toBe('blunt');
  });

  it('a bill takes both hands and reaches two tiles in a straight line, over a clear tile', () => {
    const g = newGame();
    wield(g, 'wooden_shield', 'bronze_bill');
    expect(g.player.equipment.shield).toBeUndefined();
    expect(g.attackMode).toBe('melee');
    // find an open row of three tiles
    let at = { x: 0, y: 0 };
    search: for (let y = 5; y < g.world.height - 5; y++) for (let x = 5; x < g.world.width - 5; x++) {
      if ([0, 1, 2].every((d) => g.world.walkable(x + d, y)) && !g.npcs.some((n) => n.y === y && n.x >= x && n.x <= x + 2)) { at = { x, y }; break search; }
    }
    g.teleport(at.x, at.y);
    const goblin = new Npc(NPCS.goblin, { x: at.x + 2, y: at.y });
    g.npcs.push(goblin);
    expect(g.inAttackRange(goblin)).toBe(true);
    // something standing in between blocks the reach
    const rat = new Npc(NPCS.giant_rat, { x: at.x + 1, y: at.y });
    g.npcs.push(rat);
    expect(g.inAttackRange(goblin)).toBe(false);
    rat.dead = true;
    // a diagonal two away is out of reach
    goblin.x = at.x + 2; goblin.y = at.y + 2;
    expect(g.inAttackRange(goblin)).toBe(false);
    // a sword reaches only next door
    g.giveItem('bronze_sword'); g.equip(slot(g, 'bronze_sword'));
    goblin.x = at.x + 2; goblin.y = at.y;
    expect(g.inAttackRange(goblin)).toBe(false);
  });

  it('a sling fires stones, not arrows, and its stones fly as stones', () => {
    const g = newGame();
    g.player.xp.ranged = xpForLevel(5); g.recalcLevels();
    wield(g, 'sling', 'bronze_arrow');
    expect(g.attackMode).toBe('ranged');
    const chicken = g.npcs.find((n) => n.def.id === 'chicken')!;
    g.teleport(chicken.spawn.x + 3, chicken.spawn.y);
    g.interact({ type: 'npc', npc: chicken, option: 'Attack' });
    for (let i = 0; i < 5; i++) g.tick();
    expect(g.messages.some((m) => m.text.includes("can't fire bronze arrows"))).toBe(true);
    wield(g, 'sling_stones');
    g.interact({ type: 'npc', npc: chicken, option: 'Attack' });
    let stone = false;
    for (let i = 0; i < 200 && !chicken.dead; i++) { g.tick(); if (g.projectiles.some((p) => p.kind === 'stone')) stone = true; }
    expect(chicken.dead).toBe(true);
    expect(stone).toBe(true);
    expect(g.player.ammoQty).toBeLessThan(50);
  });

  it('a rowan rod casts a tick quicker than a staff', () => {
    const g = newGame();
    wield(g, 'driftwood_staff');
    g.setSpell('gale_bolt');
    expect(g.attackSpeed).toBe(5);
    wield(g, 'rowan_rod');
    expect(g.attackSpeed).toBe(4);
    expect(g.player.equipment.weapon).toBe('rowan_rod');
  });

  it('lets a crossbow and any shield be equipped in either order, but not a longbow', () => {
    for (const shield of Object.values(ITEMS).filter((d) => d.equip?.slot === 'shield')) {
      for (const order of [[shield.id, 'bronze_crossbow'], ['bronze_crossbow', shield.id]]) {
        const g = newGame();
        for (const skill of ['attack', 'defence', 'ranged'] as const) g.player.xp[skill] = xpForLevel(99);
        g.recalcLevels();
        wield(g, ...order);
        expect(g.player.equipment.weapon, shield.id).toBe('bronze_crossbow');
        expect(g.player.equipment.shield, shield.id).toBe(shield.id);
      }
    }
    const g = newGame();
    wield(g, 'wooden_shield', 'longbow');
    expect(g.player.equipment.shield).toBeUndefined();
    expect(g.attackRange).toBe(10);
    expect(g.attackSpeed).toBe(6);
  });

  it('fires only the right ammunition and supports Straight Shot with a longbow', () => {
    const g = newGame();
    wield(g, 'bronze_crossbow', 'bronze_arrow');
    const chicken = g.npcs.find((n) => n.def.id === 'chicken')!;
    g.teleport(chicken.spawn.x + 3, chicken.spawn.y);
    g.interact({ type: 'npc', npc: chicken, option: 'Attack' });
    for (let i = 0; i < 5; i++) g.tick();
    expect(g.messages.some((m) => m.text.includes("crossbow can't fire bronze arrows"))).toBe(true);
    wield(g, 'bronze_bolt');
    g.interact({ type: 'npc', npc: chicken, option: 'Attack' });
    for (let i = 0; i < 10 && g.player.ammoQty === 50; i++) g.tick();
    expect(g.player.ammoQty).toBe(49);

    wield(g, 'longbow', 'bronze_arrow');
    g.player.quests.wolf_at_the_door = 10;
    g.toggleStraightShot();
    const before = g.player.ammoQty;
    g.interact({ type: 'npc', npc: chicken, option: 'Attack' });
    for (let i = 0; i < 10 && g.player.ammoQty === before; i++) g.tick();
    expect(g.player.ammoQty).toBe(before - 2);
    expect(g.straightShot).toBe(false);
  });

  it('a warhammer stagger delays ordinary attacks for two ticks and poleaxe styles vary their hit', () => {
    const g = newGame();
    wield(g, 'bronze_warhammer');
    const chicken = g.npcs.find((n) => n.def.id === 'chicken')!;
    const spot = g.world.nearestFree(chicken.x + 1, chicken.y);
    g.teleport(spot.x, spot.y);
    chicken.curHp = 100;
    const rolls = [0, 0.9, 0];
    g.rng = () => rolls.shift() ?? 0;
    g.interact({ type: 'npc', npc: chicken, option: 'Attack' });
    g.tick();
    expect(chicken.staggeredUntil).toBe(g.tickCount + 2);
    expect(chicken.lastAttackTick).not.toBe(g.tickCount);
    g.tick();
    expect(chicken.lastAttackTick).not.toBe(g.tickCount);
    g.tick();
    expect(chicken.lastAttackTick).toBe(g.tickCount);
    expect(stylesOf('poleaxe')!.map((s) => s.type)).toEqual(['point', 'edge', 'blunt']);
  });

  it('preserves the boss wind-up rules when a warhammer staggers', () => {
    for (const id of ['slam', 'gnash']) {
      const g = newGame();
      wield(g, 'bronze_warhammer');
      const boss = new Npc(NPCS.grisk, g.world.nearestFree(g.player.x + 1, g.player.y));
      g.teleport(boss.x - 1, boss.y);
      g.npcs.push(boss);
      boss.target = g.player;
      const atk = boss.def.boss!.attacks.find((a) => a.id === id)!;
      boss.boss = { phase: 0, cast: { atk, release: 1, tiles: [{ x: g.player.x, y: g.player.y }] }, nextSpecial: 10, turn: 0, stunnedUntil: 0 };
      const rolls = [0, 0.9, 0];
      g.rng = () => rolls.shift() ?? 0;
      g.interact({ type: 'npc', npc: boss, option: 'Attack' });
      g.tick();
      expect(boss.staggeredUntil).toBe(g.tickCount + 2);
      if (id === 'gnash') {
        expect(boss.boss.stunnedUntil).toBeGreaterThan(g.tickCount);
        expect(boss.boss.struck).toBeUndefined();
      } else {
        expect(boss.boss.struck?.atk.id).toBe('slam');
      }
    }
  });
});

describe('arms of the countryside', () => {
  it('no style or family borrows the old stab / slash / crush names', () => {
    const banned = /^(stab|slash|crush|lunge|pound|pummel|smash|chop|hack|swipe|punch|kick|block|spike|impale|bash|focus|fend)$/i;
    for (const [f, styles] of Object.entries(FAMILY_STYLES)) for (const s of styles) expect(banned.test(s.name), `${f}: ${s.name}`).toBe(false);
  });

  it('a falchion hews harder than a sword but only with the edge', () => {
    expect(stylesOf('falchion')!.every((s) => s.type === 'edge')).toBe(true);
    const dummy = npcSide('sewer_rat');
    expect(meleeMaxHit(player('bronze_falchion')('aggressive'), dummy)).toBeGreaterThanOrEqual(meleeMaxHit(player('bronze_sword')('aggressive'), dummy));
  });

  it('a quarterstaff takes both hands and turns aside some melee hits', () => {
    const taken = (weapon: string) => {
      const g = newGame();
      g.player.xp.vitality = xpForLevel(40); g.recalcLevels();
      wield(g, weapon);
      const goblin = new Npc(NPCS.goblin, g.world.nearestFree(g.player.x + 1, g.player.y));
      goblin.x = g.player.x + 1; goblin.y = g.player.y;
      g.npcs.push(goblin);
      goblin.target = g.player;
      g.player.autoRetaliate = false;
      let hp = 0;
      for (let i = 0; i < 400; i++) { g.player.curHp = g.player.maxHp; const before = g.player.curHp; g.tick(); hp += before - g.player.curHp; }
      return hp;
    };
    const g = newGame();
    wield(g, 'wooden_shield', 'ash_quarterstaff');
    expect(g.player.equipment.shield).toBeUndefined();
    expect(taken('ash_quarterstaff')).toBeLessThan(taken('bronze_dagger'));
  });

  it('a rowan rod is bound with berries: logs and redberries, whittled with a knife', () => {
    const g = newGame();
    g.giveItem('knife'); g.giveItem('logs'); g.giveItem('redberries');
    g.player.xp.fletching = xpForLevel(3); g.recalcLevels();
    g.useItemOnItem(slot(g, 'knife'), slot(g, 'logs'));
    expect(g.choice?.recipes.map((r) => r.id)).toContain('rowan_rod');
  });
});

describe('fight simulator with damage types', () => {
  const LEVELS = { attack: 12, strength: 12, defence: 12, vitality: 15 };
  const GRISK = { map: 'sewers', boss: 'grisk', start: { x: 36, y: 24 } };
  const kit = (weapon: string) => ({ levels: LEVELS, gear: [weapon, 'wooden_shield', 'bronze_helm', 'bronze_platebody', 'bronze_platelegs'], food: { id: 'herring', qty: 10 } });

  it('Grisk is weak to blunt: a skilled bot with a bronze flail wins as surely, and sooner', () => {
    const flail = simulateMany({ ...GRISK, loadout: kit('bronze_flail'), bot: 'skilled' }, 40);
    const sword = simulateMany({ ...GRISK, loadout: kit('bronze_sword'), bot: 'skilled' }, 40);
    expect(flail.rate).toBeGreaterThanOrEqual(0.95);
    const ticks = (r: typeof flail) => r.results.reduce((n, x) => n + x.ticks, 0) / r.results.length;
    expect(ticks(flail)).toBeLessThan(ticks(sword));
  });
});

describe('boss uniques', () => {
  it("Grisk drops his own sceptre, the drain-fork, as a rare unique", () => {
    const rare = NPCS.grisk.combat!.drops.rare ?? [];
    expect(rare.some((r) => r.drop?.item === 'grisk_fork')).toBe(true);
    expect(ITEMS.grisk_fork.unique).toBe(true);
    expect(familyOfIcon(ITEMS.grisk_fork.icon)).toBe('fork');
  });

  it('the drain-fork reaches two tiles and finds every rat\'s weak spot', () => {
    const fight = (sprite: string) => {
      const g = newGame();
      for (const sk of ['attack', 'strength'] as const) g.player.xp[sk] = xpForLevel(30);
      g.recalcLevels();
      wield(g, 'grisk_fork');
      expect(g.attackRange).toBe(2);
      // soaked in defence against the fork's point: only the bane gets past it
      const def = { ...NPCS.sewer_rat, sprite, combat: { ...NPCS.sewer_rat.combat!, hp: 9999, bonuses: { atk: 0, str: 0, def: 0, defT: { point: 300 } } } };
      const rat = new Npc(def as typeof NPCS.sewer_rat, g.world.nearestFree(g.player.x + 1, g.player.y));
      rat.x = g.player.x + 1; rat.y = g.player.y;
      g.npcs.push(rat);
      g.startCombat(rat);
      for (let i = 0; i < 300; i++) { g.player.curHp = g.player.maxHp; g.tick(); }
      return 9999 - rat.curHp;
    };
    expect(fight('rat')).toBeGreaterThan(fight('goblin') * 2);
  });

  it("rats never start a fight with whoever wears Grisk's crown", () => {
    const aggro = (crown: boolean) => {
      const g = newGame();
      if (crown) wield(g, 'grisk_crown');
      const def = { ...NPCS.sewer_rat, combat: { ...NPCS.sewer_rat.combat!, aggressive: true, aggroRange: 5 } };
      const rat = new Npc(def as typeof NPCS.sewer_rat, g.world.nearestFree(g.player.x + 2, g.player.y));
      g.npcs.push(rat);
      for (let i = 0; i < 5; i++) g.tick();
      return rat.target === g.player;
    };
    expect(aggro(false)).toBe(true);
    expect(aggro(true)).toBe(false);
  });
});
