import { item } from '../data/items';
import type { MeleeStyle } from './combat';
import { MAP_BUILDERS } from '../data/maps';
import type { Npc } from './entities';
import { Game } from './game';
import { chebyshev, findPath, type Pt } from './pathfinding';
import { xpForLevel, type Skill } from './skills';

/*
 * The fight simulator (docs/08 S8, docs/03 §1.1): plays a boss fight headless, many times over with
 * different seeds, with a bot standing in for the player.
 *
 * - The **skilled** bot plays the mechanics: it steps off telegraphed tiles, hits an interruptible
 *   wind-up (and steps out of reach if the hit doesn't land), kills adds first and eats in good time.
 * - The **careless** bot just hits the boss and eats when low. It ignores telegraphs and adds.
 *
 * Every boss must be beatable by the skilled bot in the tier below what it drops (at least 95% of
 * runs) and must beat the careless bot in the tier it drops (most runs): technique over gear.
 * Loadouts name the weapon and style, so the type of hit (S12a) is part of the setup.
 */

export type SimBot = 'skilled' | 'careless';

export interface SimLoadout {
  levels: Partial<Record<Skill, number>>;
  gear: string[];
  food: { id: string; qty: number };
  /** The fighting style, which picks the weapon's type of hit (a sword's Thrust uses the point, its Downright the edge). */
  style?: MeleeStyle;
}

export interface SimFight {
  map: string;
  boss: string;
  /** Where the player starts, a few tiles from the boss. */
  start: Pt;
  loadout: SimLoadout;
  bot: SimBot;
  seed: number;
  maxTicks?: number;
}

export interface SimResult {
  won: boolean;
  ticks: number;
  hpLeft: number;
  foodLeft: number;
  /** Specials that landed on the player, and wind-ups the player broke. */
  specialsTaken: number;
  interrupts: number;
}

/** Eat at or below this share of max HP. */
const EAT_AT = 0.5;

export function simulateFight(f: SimFight): SimResult {
  const g = new Game(MAP_BUILDERS[f.map](), f.seed);
  const p = g.player;
  for (const [s, lvl] of Object.entries(f.loadout.levels) as [Skill, number][]) p.xp[s] = xpForLevel(lvl);
  g.recalcLevels();
  p.curHp = p.maxHp;
  p.inventory.fill(null);
  for (const id of f.loadout.gear) { g.giveItem(id); g.equip(p.inventory.findIndex((s) => s?.id === id)); }
  if (f.loadout.style) p.style = f.loadout.style;
  for (let i = 0; i < f.loadout.food.qty; i++) g.giveItem(f.loadout.food.id);
  g.teleport(f.start.x, f.start.y);
  const boss = g.npcs.find((n) => n.def.id === f.boss)!;
  const maxTicks = f.maxTicks ?? 2500;
  let specialsTaken = 0, interrupts = 0, seenSeq = g.messageSeq;
  const foodLeft = () => p.inventory.filter((s) => s && item(s.id).food).length;

  for (let t = 0; t < maxTicks; t++) {
    const cast = boss.boss?.cast ?? null;
    act(g, f.bot, boss);
    g.tick();
    // Read what happened from the chat, as a player would.
    const n = Math.min(g.messages.length, g.messageSeq - seenSeq);
    const fresh = n > 0 ? g.messages.slice(-n) : [];
    seenSeq = g.messageSeq;
    for (const m of fresh) {
      if (m.text.startsWith('You knock')) interrupts++;
      if (m.text === 'Oh dear, you are dead!') return { won: false, ticks: t + 1, hpLeft: 0, foodLeft: foodLeft(), specialsTaken, interrupts };
    }
    if (cast && !boss.boss?.cast && p.lastCombatTick === g.tickCount && cast.release === g.tickCount && cast.tiles.some((q) => q.x === p.x && q.y === p.y)) specialsTaken++;
    if (boss.dead) return { won: true, ticks: t + 1, hpLeft: p.curHp, foodLeft: foodLeft(), specialsTaken, interrupts };
  }
  return { won: false, ticks: maxTicks, hpLeft: p.curHp, foodLeft: foodLeft(), specialsTaken, interrupts };
}

/** The bot's move for the coming tick. */
function act(g: Game, bot: SimBot, boss: Npc) {
  const p = g.player;
  const t = g.tickCount + 1; // the tick about to run
  const cast = boss.boss?.cast;
  const foodSlot = p.inventory.findIndex((s) => s && item(s.id).food);
  const marked = (q: Pt) => !!cast?.tiles.some((c) => c.x === q.x && c.y === q.y);

  if (bot === 'skilled') {
    // Eat with room to spare for a special landing on top of an ordinary hit.
    if (foodSlot >= 0 && p.curHp <= p.maxHp * EAT_AT && t >= p.eatCooldownUntil && !(cast && marked(p))) g.eat(foodSlot);
    if (cast && marked(p)) {
      // An interruptible wind-up: keep swinging until the tick it lands, then step out of reach
      // (the player moves before the boss acts, so a step on that tick is in time: tick dodging).
      if (cast.atk.interrupt && t < cast.release) { if (p.combatTarget !== boss) g.startCombat(boss); return; }
      const safe = safeTile(g, p, (q) => marked(q));
      if (safe && !(p.path.length && p.destination?.x === safe.x && p.destination?.y === safe.y)) g.walkTo(safe.x, safe.y);
      return;
    }
    if (cast && !marked(p)) {
      // Clear of the telegraph: keep swinging if the target is in reach, but don't walk back into it.
      const foe = p.combatTarget;
      if (foe && !foe.dead && g.inAttackRange(foe)) return;
      if (p.path.length || p.combatTarget === boss) { p.combatTarget = null; p.path = []; }
      return;
    }
    const adds = g.npcs.filter((n) => n.summoned && !n.dead && n.curHp > 0);
    if (adds.length) {
      const near = adds.reduce((a, b) => (chebyshev(a, p) <= chebyshev(b, p) ? a : b));
      if (p.combatTarget !== near) g.startCombat(near);
      return;
    }
    if (p.combatTarget !== boss && !boss.dead) g.startCombat(boss);
    return;
  }

  // Careless: hit the boss, eat when low, nothing else.
  if (foodSlot >= 0 && p.curHp <= p.maxHp * EAT_AT && t >= p.eatCooldownUntil) g.eat(foodSlot);
  if (p.combatTarget !== boss && !boss.dead) g.startCombat(boss);
}

/** The nearest reachable tile that isn't marked or occupied, within a few steps. */
function safeTile(g: Game, from: Pt, marked: (q: Pt) => boolean): Pt | null {
  let best: Pt | null = null, bestLen = Infinity;
  for (let dy = -3; dy <= 3; dy++) for (let dx = -3; dx <= 3; dx++) {
    const q = { x: from.x + dx, y: from.y + dy };
    if (marked(q) || !g.world.walkable(q.x, q.y) || g.npcs.some((n) => !n.dead && n.x === q.x && n.y === q.y)) continue;
    const path = findPath(g.world.walkable, from, [q], { maxNodes: 200 });
    if (path && path.length < bestLen) { best = q; bestLen = path.length; }
  }
  return best;
}

/** Run a fight over `runs` seeds: wins, and the share won. */
export function simulateMany(f: Omit<SimFight, 'seed'>, runs: number, seed0 = 1): { wins: number; rate: number; results: SimResult[] } {
  const results: SimResult[] = [];
  for (let i = 0; i < runs; i++) results.push(simulateFight({ ...f, seed: seed0 + i * 7919 }));
  const wins = results.filter((r) => r.won).length;
  return { wins, rate: wins / runs, results };
}
