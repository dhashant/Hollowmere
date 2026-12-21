import { ITEMS, item } from '../../data/items';
import type { DropTable } from '../../data/npcs';
import { SPELL } from '../../data/magic';
import { meleeXp, rollMagic, rollMelee, rollRanged, type AttackMode, type Combatant, type Shot } from '../combat';
import { AMMO_FOR, FLAIL_PIERCE, HAMMER_STAGGER, ROD_POWER } from '../../data/weapons';
import { Npc, type Mob, type Projectile } from '../entities';
import { count, remove, type Stack } from '../inventory';
import { chebyshev, findPath, isCardinalAdjacent, neighbours4, type Pt } from '../pathfinding';
import type { Skill } from '../skills';
import { slayKill } from '../slaying';
import { boostDamage, passives, resolveDrop, shardSetDrop } from './shards';
import type { HitQuality } from './shared';
import type { Game } from '../game';

export function playerCombatant(game: Game): Combatant {
  const p = game.player;
  return {
    atkLevel: game.blessed(p.levels.attack, 'atk'),
    strLevel: game.blessed(p.levels.strength, 'str'),
    defLevel: game.blessed(p.levels.defence, 'def') + passives(game).defence,
    bonuses: game.bonuses, style: p.style,
    type: game.attackMode === 'melee' ? game.hitType : 'blunt',
    pierce: game.weaponFamily === 'flail' ? FLAIL_PIERCE : 0,
  };
}

/** A creature's side of a fight: its type of hit, and what it's weak to or resists. */
/** Whether worn gear makes this creature take the player for its own (Grisk's crown and rats). */
export function kin(game: Game, n: Npc) {
  return Object.values(game.player.equipment).some((id) => id && item(id).equip?.kinship === n.def.sprite);
}

export function npcCombatant(_game: Game, n: Npc): Combatant {
  const c = n.def.combat!;
  return { atkLevel: c.atk, strLevel: c.str, defLevel: c.def, bonuses: c.bonuses, type: c.type, weakness: c.weakness, resist: c.resist };
}

export function startCombat(game: Game, n: Npc) {
  if (!n.def.combat || n.dead) return;
  const p = game.player;
  p.combatTarget = n;
  p.activity = null;
}

/** Clear flight path for arrows and spells: walls stop them, water and open ground don't. */
export function lineOfSight(game: Game, a: Pt, b: Pt): boolean {
  const n = Math.max(Math.abs(b.x - a.x), Math.abs(b.y - a.y));
  for (let i = 1; i < n; i++) {
    const x = Math.round(a.x + ((b.x - a.x) * i) / n), y = Math.round(a.y + ((b.y - a.y) * i) / n);
    const t = game.world.tile(x, y);
    if (t === '#' || t === 'x') return false;
  }
  return true;
}

export function inAttackRange(game: Game, n: Npc): boolean {
  const r = game.attackRange;
  if (r <= 1 || game.attackMode === 'melee') {
    if (isCardinalAdjacent(game.player, n)) return true;
    // A bill reaches two tiles in a straight line, over a tile nothing stands on.
    if (r < 2) return false;
    const p = game.player, dx = n.x - p.x, dy = n.y - p.y;
    if (!((dx === 0 && Math.abs(dy) === 2) || (dy === 0 && Math.abs(dx) === 2))) return false;
    const mx = p.x + Math.sign(dx), my = p.y + Math.sign(dy);
    return game.world.walkable(mx, my) && !game.npcs.some((o) => !o.dead && o !== n && o.x === mx && o.y === my);
  }
  const d = chebyshev(game.player, n);
  return d >= 1 && d <= r && game.lineOfSight(game.player, n);
}

export function processPlayerCombat(game: Game) {
  const p = game.player;
  const n = p.combatTarget!;
  game.recordCreatureSeen(n);
  if (n.dead || n.curHp <= 0) { if (n.dead) p.combatTarget = null; return; }
  if (!game.inAttackRange(n)) {
    // Chase the target until it's in reach.
    const goals = neighbours4(n).filter((g) => game.world.walkable(g.x, g.y));
    p.path = findPath(game.world.walkable, p, goals, { target: n }) ?? [];
    if (!p.path.length) { p.combatTarget = null; game.message("I can't reach that.", 'warn'); return; }
    game.moveAlongPath();
    if (!game.inAttackRange(n)) return;
  }
  p.path = [];
  p.face(n);
  if (p.attackCooldown > 0) return;
  const mode = game.attackMode;
  const quality = game.playerHitQuality(n);
  if (mode === 'magic') { if (!game.castAt(n, quality)) return; }
  else if (mode === 'ranged') { if (!game.shootAt(n, quality)) return; }
  else {
    // A bane weapon (a boss unique) finds the weak spot of one kind of creature.
    const target = game.npcCombatant(n);
    const bane = p.equipment.weapon ? item(p.equipment.weapon).equip?.bane : undefined;
    if (bane && n.def.sprite === bane) target.weakness = game.hitType;
    // A Downright Blow: a committed strike, 50% sharper and 25% harder, for half the wind.
    const blow = game.specialArmed && p.special >= SPECIAL_COST;
    const me = game.playerCombatant();
    if (blow) { me.atkLevel = Math.ceil(me.atkLevel * 1.5); me.strLevel = Math.ceil(me.strLevel * 1.25); p.special -= SPECIAL_COST; game.message('Downright Blow!', 'quest'); }
    game.specialArmed = false;
    const dmg = Math.min(n.curHp, boostDamage(game, rollMelee(me, target, game.rng)));
    game.hit(n, dmg, quality);
    if (dmg > 0) game.recordCombatAttempt(n, game.playerHitTypes(), quality, quality ? game.discoveredAffinityType(n, quality) : undefined);
    game.hitBoss(n, dmg);
    if (dmg > 0 && n.curHp > 0 && game.weaponFamily === 'warhammer' && game.rng() < HAMMER_STAGGER) {
      n.staggeredUntil = Math.max(n.staggeredUntil, game.tickCount + 2);
      game.message(`${n.def.name} staggers under the blow.`);
    }
    const xp = meleeXp(p.style, dmg);
    for (const [s, v] of Object.entries(xp) as [Skill, number][]) game.addXp(s, v);
  }
  game.sound(mode === 'melee' ? 'swing' : mode === 'ranged' ? 'shot' : 'magic');
  p.attackCooldown = game.attackSpeed;
  p.lastAttackTick = game.tickCount;
  p.lastCombatTick = n.lastCombatTick = game.tickCount;
  if (!n.target) n.target = p;
  game.alertPack(n);
  if (mode === 'melee' && n.curHp <= 0) game.killNpc(n, 'melee');
}

/** Weapon art (docs/03): the Downright Blow, learned in *The Old Forms*. */
export const SPECIAL_COST = 50;
export const SPECIAL_REGEN = 10 / 50; // 10% every 30 seconds (50 ticks)
export const OLD_FORMS_QUEST = 'old_forms';

export function toggleSpecial(game: Game) {
  if (game.questStage(OLD_FORMS_QUEST) < 100) { game.message('You do not know a weapon art yet. The old forms might teach one.', 'warn'); return; }
  if (game.attackMode !== 'melee') { game.message('The Downright Blow is a melee form.', 'warn'); return; }
  if (!game.specialArmed && game.player.special < SPECIAL_COST) { game.message('You are too winded for the Downright Blow. Wait for your wind to come back.', 'warn'); return; }
  game.specialArmed = !game.specialArmed;
  game.message(game.specialArmed ? 'You set your feet. The next blow will be a Downright Blow.' : 'You let the form go.');
  game.touch();
}

/** Fire one arrow. It lands next tick; about half the arrows can be picked up again. */
export function toggleStraightShot(game: Game) {
  if (game.questStage('wolf_at_the_door') < 10) { game.message('You have not learned the Straight Shot yet.', 'warn'); return; }
  if (game.weaponFamily !== 'bow' && game.weaponFamily !== 'longbow') { game.message('The Straight Shot needs a bow.', 'warn'); return; }
  game.straightShot = !game.straightShot;
  game.message(game.straightShot ? 'Your next arrow will be a Straight Shot.' : 'You put the Straight Shot aside.');
  game.touch();
}

export function shootAt(game: Game, n: Npc, quality?: HitQuality): boolean {
  const p = game.player;
  const ammo = p.equipment.ammo;
  const sling = game.weaponFamily === 'sling';
  const crossbow = game.weaponFamily === 'crossbow';
  const weapon = sling ? 'sling' : crossbow ? 'crossbow' : 'bow';
  const what = sling ? 'sling stones' : crossbow ? 'bolts' : 'arrows';
  const fits = AMMO_FOR[game.weaponFamily];
  if (!ammo || p.ammoQty <= 0 || !item(ammo).equip?.bonuses.rngStr || (fits && !fits(ammo))) {
    game.message(ammo && fits && !fits(ammo)
      ? `Your ${weapon} can't fire ${item(ammo).name.toLowerCase()}. Equip ${what} instead.`
      : `You have no ${what} in your ammo slot. Equip some to use your ${weapon}.`, 'warn');
    p.combatTarget = null;
    return false;
  }
  const straight = game.straightShot && (game.weaponFamily === 'bow' || game.weaponFamily === 'longbow');
  if (straight && p.ammoQty < 2) {
    game.straightShot = false;
    game.message('A Straight Shot needs two arrows. Equip more arrows and try again.', 'warn');
    p.combatTarget = null;
    game.touch();
    return false;
  }
  game.straightShot = false;
  p.ammoQty -= straight ? 2 : 1;
  if (p.ammoQty <= 0) { delete p.equipment.ammo; game.message(`That was your last ${sling ? 'stone' : crossbow ? 'bolt' : 'arrow'}!`, 'warn'); }
  // A sling stone is a ranged hit that also counts as blunt for weaknesses.
  const shot: Shot = sling ? { type: 'ranged', also: 'blunt' } : { type: 'ranged' };
  const rolled = rollRanged(p.levels.ranged, game.bonuses, game.npcCombatant(n), game.rng, shot);
  const dmg = Math.min(n.curHp, boostDamage(game, straight ? Math.ceil(rolled * 1.25) : rolled));
  game.launch(n, dmg, 'ranged', sling ? 'stone' : 'arrow', sling ? '#a8a49a' : '#c8a878', quality);
  if (game.rng() < 0.5) game.dropGround(n.x, n.y, ammo, 1);
  game.addXp('ranged', dmg * 4);
  game.addXp('vitality', Math.round(dmg * 1.33 * 10) / 10);
  game.touch();
  return true;
}

/** Cast the selected spell, using up its glyphs. */
export function castAt(game: Game, n: Npc, quality?: HitQuality): boolean {
  const p = game.player;
  const sp = SPELL[p.spell!];
  for (const [g, q] of Object.entries(sp.glyphs)) {
    if (count(p.inventory, g) < q) {
      game.message(`You don't have enough ${item(g).name.toLowerCase()}s to cast ${sp.name}.`, 'warn');
      p.combatTarget = null;
      return false;
    }
  }
  for (const [g, q] of Object.entries(sp.glyphs)) remove(p.inventory, g, q);
  const roll = rollMagic(p.levels.magic, game.bonuses, sp.maxHit, game.npcCombatant(n), game.rng, sp.element, game.weaponFamily === 'wand' ? ROD_POWER : 1);
  const echo = game.questStage('scratch_and_catch') >= 100 && game.map.id === 'mainland'
    && [...game.world.objects.values()].some((o) => o.def.id === 'singing_stone' && chebyshev(p, o) <= 5);
  const dmg = Math.min(n.curHp, boostDamage(game, Math.max(0, echo ? Math.ceil(roll * 1.15) : roll)));
  game.launch(n, dmg, 'magic', 'spell', sp.color, quality);
  game.addXp('magic', sp.xp + dmg * 2);
  if (dmg > 0) game.addXp('vitality', Math.round(dmg * 1.33 * 10) / 10);
  game.touch();
  return true;
}

export function launch(game: Game, n: Npc, dmg: number, mode: AttackMode, kind: Projectile['kind'], color: string, quality?: HitQuality) {
  const p = game.player;
  // Reserve the damage now so a second shot can't overkill, but show it when the shot lands.
  n.curHp -= dmg;
  const attemptTypes = game.playerHitTypes();
  game.pendingHits.push({
    target: n, dmg, at: game.tickCount + 1, mode, quality,
    qualityType: quality ? game.discoveredAffinityType(n, quality) : undefined,
    attemptTypes,
  });
  game.projectiles.push({ fx: p.x, fy: p.y, tx: n.x, ty: n.y, kind, color, tick: game.tickCount });
}

export function launchAtPlayer(game: Game, n: Npc, dmg: number, mode: AttackMode, kind: Projectile['kind'], color: string) {
  game.pendingHits.push({ target: game.player, source: n, dmg, at: game.tickCount + 1, mode });
  game.projectiles.push({ fx: n.x, fy: n.y, tx: game.player.x, ty: game.player.y, kind, color, tick: game.tickCount });
}

export function landProjectiles(game: Game) {
  const due = game.pendingHits.filter((h) => h.at <= game.tickCount);
  if (!due.length) return;
  game.pendingHits = game.pendingHits.filter((h) => h.at > game.tickCount);
  for (const h of due) {
    if (h.target instanceof Npc) {
      const n = h.target;
      if (n.dead) continue;
      game.hit(n, h.dmg, h.quality, true);
      n.lastCombatTick = game.tickCount;
      if (h.dmg > 0) game.recordCombatAttempt(n, h.attemptTypes ?? [], h.quality, h.qualityType);
      if (h.dmg > 0 && h.mode === 'ranged') shardBowEffects(game, n);
      game.hitBoss(n, h.dmg);
      if (n.curHp <= 0) game.killNpc(n, h.mode);
    } else {
      const p = h.target;
      if (p.curHp <= 0 || !h.source) continue;
      game.hit(p, Math.min(p.curHp, h.dmg));
      p.lastCombatTick = h.source.lastCombatTick = game.tickCount;
      game.touch();
      if (p.curHp <= 0) game.playerDeath();
    }
  }
}

/** A Shard bow's gifts on a landed arrow: Rotwood's poison, Greenheart's healing on Shard-touched creatures. */
export function shardBowEffects(game: Game, n: Npc) {
  const w = game.player.equipment.weapon ? item(game.player.equipment.weapon).equip : undefined;
  if (!w) return;
  if (w.poison && n.curHp > 0 && game.rng() < w.poison) {
    if (!n.poisoned) game.message(`The arrow's rot takes hold of ${n.def.name}.`);
    n.poisoned = 12;
  }
  if (w.healOnHit && n.def.shardTouched && game.player.curHp < game.player.maxHp) { game.player.curHp = Math.min(game.player.maxHp, game.player.curHp + w.healOnHit); game.touch(); }
}

export function hit(game: Game, m: Mob, dmg: number, quality?: HitQuality, reserved = false) {
  game.sound(dmg > 0 ? 'hit' : 'miss');
  if (!reserved) {
    if (m instanceof Npc) m.curHp -= dmg; else game.player.curHp -= dmg;
  }
  const offset = m.splats.filter((s) => game.tickCount - s.tick < 2).length;
  m.splats.push({ dmg, tick: game.tickCount, offset, quality });
  if (m.splats.length > 6) m.splats.shift();
}

export function killNpc(game: Game, n: Npc, mode: AttackMode) {
  const c = n.def.combat!;
  n.dead = true; // before resetBoss, which heals only a living boss
  if (n.def.boss) { game.message(`${n.def.name}: "${n.def.boss.defeat}"`, 'npc'); game.resetBoss(n); }
  if (n.summoned || n.questNpc) game.area.npcs = game.npcs.filter((m) => m !== n);
  n.target = null;
  n.respawnAt = game.tickCount + c.respawnTicks;
  if (game.player.combatTarget === n) game.player.combatTarget = null;
  game.pendingHits = game.pendingHits.filter((h) => h.target !== n);
  const drops = [...game.rollDrops(c.drops), ...shardSetDrop(game, n)];
  game.sound(drops.some((d) => ITEMS[d.id].unique) ? 'rare' : 'defeat');
  game.noteNpcDrops(n, drops);
  for (const d of drops) game.dropGround(n.x, n.y, d.id, d.qty);
  game.emit({ type: 'kill', npc: n.def.id, mode });
  slayKill(game, n);
}

export function rollDrops(game: Game, t: DropTable): Stack[] {
  const out: Stack[] = [];
  const qty = (min = 1, max = min) => min + Math.floor(game.rng() * (max - min + 1));
  const put = (id: string, q: number) => { const r = resolveDrop(game, id); if (r) out.push({ id: r, qty: q }); };
  for (const d of t.always ?? []) put(d.item, qty(d.min, d.max));
  if (t.main?.length) {
    const total = t.main.reduce((s, e) => s + e.weight, 0);
    let r = game.rng() * total;
    for (const e of t.main) {
      r -= e.weight;
      if (r < 0) { if (e.drop) put(e.drop.item, qty(e.drop.min, e.drop.max)); break; }
    }
  }
  for (const e of t.rare ?? []) if (game.rng() < 1 / e.chance) put(e.drop.item, qty(e.drop.min, e.drop.max));
  return out;
}
