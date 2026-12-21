import { ITEMS } from '../../data/items';
import { NPCS } from '../../data/npcs';
import { Npc } from '../entities';
import { chebyshev, neighbours4, neighbours8, type Pt } from '../pathfinding';
import { SKILL_NAMES, type Skill } from '../skills';
import type { Game } from '../game';

export function checkBossRoomWarning(game: Game) {
  const room = game.map.bossRooms?.find((r) =>
    game.player.x >= r.x && game.player.x < r.x + r.w && game.player.y >= r.y && game.player.y < r.y + r.h);
  if (!room || game.player.bossWarnings.includes(room.npc)) return;
  const boss = NPCS[room.npc]?.boss;
  const setup = boss?.setup;
  if (!boss || !setup) return;
  const lowStats = Object.entries(setup.levels)
    .filter(([skill, level]) => game.player.levels[skill as Skill] < Math.floor(level * 0.8))
    .map(([skill]) => SKILL_NAMES[skill as Skill]);
  const carriedHealing = game.player.inventory.reduce((sum, stack) => {
    const food = stack ? ITEMS[stack.id]?.food : undefined;
    return sum + (stack && food ? food.heals * stack.qty : 0);
  }, 0);
  if (!lowStats.length && carriedHealing >= Math.floor(setup.foodHeals * 0.8)) return;
  game.player.bossWarnings.push(room.npc);
  const gaps = [
    ...(lowStats.length ? [`your ${lowStats.join(', ')} level${lowStats.length === 1 ? '' : 's'}`] : []),
    ...(carriedHealing < Math.floor(setup.foodHeals * 0.8) ? ['your carried food'] : []),
  ];
  game.message(`Ahead lies ${NPCS[room.npc].name}. You are below the simulator's suggested setup for ${gaps.join(' and ')}. Suggested: ${game.bossGuidance(boss.type, boss.secondaryType, setup)}`, 'warn');
  game.touch();
}

/**
 * A boss's turn: phase changes, then its telegraphed specials. Returns true while it is busy
 * (winding up, striking or stunned), which skips its ordinary attack and movement.
 */
export function bossTick(game: Game, n: Npc): boolean {
  const b = n.def.boss!, t = game.tickCount, p = game.player;
  if (!n.boss) { n.boss = { phase: 0, cast: null, nextSpecial: t + 5, turn: 0, stunnedUntil: 0 }; game.bossSay(n, b.intro); }
  const s = n.boss;
  while (s.phase + 1 < b.phases.length && n.curHp / n.maxHp <= b.phases[s.phase + 1].below) {
    const ph = b.phases[++s.phase];
    s.turn = 0;
    if (ph.line) game.bossSay(n, ph.line);
    if (ph.summon) { game.summon(n, ph.summon.npc, ph.summon.count, ph.summon.from); s.calledAt = t; }
  }
  // The saplings feed him: each living one heals him every few ticks until they are put out.
  const feed = b.regrow;
  if (feed && t % feed.every === 0) {
    const living = game.npcs.filter((m) => m.summoned && !m.dead && m.def.id === feed.npc).length;
    if (living && n.curHp < n.maxHp) {
      n.curHp = Math.min(n.maxHp, n.curHp + feed.heal * living);
      if (t - (s.regrewAt ?? -99) > 24) game.message(feed.line, 'warn');
      s.regrewAt = t;
    }
  }
  if (t < s.stunnedUntil) return true;
  if (s.cast) {
    if (t < s.cast.release) return true;
    const { atk, tiles } = s.cast;
    s.cast = null;
    s.struck = { atk, tick: t, tiles };
    s.nextSpecial = t + atk.cooldown;
    n.lastAttackTick = t;
    n.attackCooldown = Math.max(n.attackCooldown, 2);
    // Judged on where the player stands after their move this tick (they move before the boss
    // acts): a step off on the landing tick itself dodges (tick dodging), a step onto a marked
    // tile on that tick is hit. The telegraph fills a tick early so that last tick is the
    // window, and the boss fight marks the player's true and next tiles (docs/12 §1.4).
    if (tiles.some((q) => q.x === p.x && q.y === p.y)) {
      // A share of max HP: Defence and armour don't soften it, so dodging matters at any tier.
      game.hit(p, Math.min(p.curHp, Math.ceil(atk.share * p.maxHp)));
      p.lastCombatTick = t;
      game.touch();
      if (p.curHp <= 0) game.playerDeath();
    }
    return true;
  }
  const ph = b.phases[s.phase];
  if (t >= s.nextSpecial && ph.attacks.length) {
    const atk = b.attacks.find((a) => a.id === ph.attacks[s.turn % ph.attacks.length])!;
    if (chebyshev(n, p) <= (atk.shape === 'area' ? 4 : atk.shape === 'roots' ? 9 : 1)) {
      s.turn++;
      const tiles: Pt[] = [];
      if (atk.shape === 'area') {
        const r = atk.r ?? 1;
        for (let y = p.y - r; y <= p.y + r; y++) for (let x = p.x - r; x <= p.x + r; x++) if (game.world.walkable(x, y)) tiles.push({ x, y });
      } else if (atk.shape === 'roots') {
        // The tile you stand on, and the ground round you torn up in a scatter: stand still and it takes you.
        tiles.push({ x: p.x, y: p.y });
        const around: Pt[] = [];
        for (let y = p.y - 3; y <= p.y + 3; y++) for (let x = p.x - 3; x <= p.x + 3; x++) if ((x !== p.x || y !== p.y) && game.world.walkable(x, y)) around.push({ x, y });
        for (let i = around.length - 1; i > 0; i--) { const j = Math.floor(game.rng() * (i + 1)); [around[i], around[j]] = [around[j], around[i]]; }
        tiles.push(...around.slice(0, Math.max(0, (atk.count ?? 6) - 1)));
      } else tiles.push(...neighbours8(n).filter((q) => game.world.walkable(q.x, q.y)));
      s.cast = { atk, release: t + atk.windup, tiles };
      n.face(p);
      game.message(atk.interrupt ? `${atk.line} Hit him to interrupt, or get clear!` : `${atk.line} Get off the marked ground!`, 'warn');
      game.touch();
      return true;
    }
  }
  return false;
}

/** A damaging hit during an interruptible wind-up cancels it and stuns the boss. */
export function hitBoss(game: Game, n: Npc, dmg: number) {
  const cast = n.boss?.cast;
  if (!cast?.atk.interrupt || dmg <= 0) return;
  n.boss!.cast = null;
  n.boss!.stunnedUntil = game.tickCount + cast.atk.interrupt;
  n.boss!.nextSpecial = game.tickCount + cast.atk.interrupt + cast.atk.cooldown;
  game.message(`You knock ${n.def.name} off balance! He's dazed.`, 'quest');
}

/** A boss shout: over its head for a few ticks, and in chat. */
export function bossSay(game: Game, n: Npc, text: string) {
  n.say = { text, until: game.tickCount + 6 };
  game.message(`${n.def.name}: "${text}"`, 'npc');
}

/** Call in adds next to the boss. They attack at once and don't respawn. */
export function summon(game: Game, boss: Npc, id: string, count: number, from?: 'edge') {
  const free = (q: Pt) => game.world.walkable(q.x, q.y) && !game.occupied(q.x, q.y, boss);
  let spots: Pt[];
  if (from === 'edge') {
    // The far side of the boss room, farthest first and spread apart, so ranged adds shoot across it.
    const room = game.map.bossRooms?.find((r) => r.npc === boss.def.id);
    const all: Pt[] = [];
    if (room) for (let y = room.y; y < room.y + room.h; y++) for (let x = room.x; x < room.x + room.w; x++) if (free({ x, y }) && chebyshev({ x, y }, boss) >= 5) all.push({ x, y });
    all.sort((a, b) => chebyshev(b, boss) - chebyshev(a, boss));
    spots = [];
    for (const q of all) if (spots.every((o) => chebyshev(o, q) >= 3)) spots.push(q);
  } else {
    spots = [...neighbours8(boss), ...neighbours8(boss).flatMap((q) => neighbours4(q))]
      .filter((q, i, all) => all.findIndex((o) => o.x === q.x && o.y === q.y) === i && free(q));
  }
  for (let i = 0; i < count && i < spots.length; i++) {
    const add = new Npc(NPCS[id], spots[from === 'edge' ? i : i * 2 < spots.length ? i * 2 : i]);
    add.summoned = true;
    add.target = game.player;
    game.npcs.push(add);
  }
}

/** The fight is over without a winner: heal the boss, send its adds away. */
export function resetBoss(game: Game, n: Npc) {
  n.boss = null;
  n.say = null;
  if (!n.dead) n.curHp = n.maxHp;
  game.area.npcs = game.npcs.filter((m) => !m.summoned);
  game.pendingHits = game.pendingHits.filter((h) => !(h.target instanceof Npc && h.target.summoned)); // no loot from an arrow still in flight
  if (game.player.combatTarget?.summoned) game.player.combatTarget = null;
}
