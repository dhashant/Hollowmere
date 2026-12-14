import { NPCS } from '../data/npcs';
import { SLAY_PAY_COINS, SLAY_PAY_XP, SLAY_TASK, SLAY_TASKS, SLAY_XP_PER_HP } from '../data/slaying';
import type { Npc } from './entities';
import type { Game } from './game';

/** A kill: counts towards the contract, with Slaying XP, if the creature is on it. */
export function slayKill(g: Game, n: Npc) {
  const t = g.player.slayTask;
  if (!t || t.left <= 0) return;
  const def = SLAY_TASK[t.task];
  if (!def?.npcs.includes(n.def.id)) return;
  t.left--;
  g.addXp('slaying', (NPCS[n.def.id].combat?.hp ?? 1) * SLAY_XP_PER_HP);
  if (t.left === 0) g.message(`Contract done: ${t.total} ${def.name}. Collect your pay at the board in the Gilded Goose.`, 'quest');
  else if (t.left % 5 === 0) g.message(`Contract: ${t.left} ${def.name} to go.`, 'quest');
}

/** The contract board: pay out a finished contract, give a new one, or say how the current one stands. */
export function readBoard(g: Game) {
  const p = g.player;
  const t = p.slayTask;
  if (t && t.left <= 0) {
    const def = SLAY_TASK[t.task];
    g.giveItem('coins', t.total * SLAY_PAY_COINS);
    g.addXp('slaying', t.total * SLAY_PAY_XP);
    g.message(`Pell's note is pinned to the board: "${t.total} ${def?.name ?? 'pests'}! Good work." You collect ${t.total * SLAY_PAY_COINS} coins.`, 'quest');
    p.slayTask = null;
    g.touch();
    return;
  }
  if (t) {
    const def = SLAY_TASK[t.task];
    g.message(`Your contract: ${t.left} of ${t.total} ${def?.name ?? 'pests'} left. ${def?.where ?? ''}`, 'quest');
    return;
  }
  // Never the same creatures twice running (the last contract is kept as its index + 1).
  const last = g.questVar('what_grisk_ate', 'last_task') - 1;
  const choices = SLAY_TASKS.filter((d, i) => d.level <= p.levels.slaying && i !== last);
  const def = g.rngPick(choices.length ? choices : SLAY_TASKS);
  const n = def.min + Math.floor(g.rng() * (def.max - def.min + 1));
  p.slayTask = { task: def.id, left: n, total: n };
  g.setQuestVar('what_grisk_ate', 'last_task', SLAY_TASKS.indexOf(def) + 1);
  g.message(`You take a contract from the board: ${n} ${def.name}. ${def.where}`, 'quest');
  g.touch();
}
