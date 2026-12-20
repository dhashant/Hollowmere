import { item } from '../../data/items';
import { NPCS } from '../../data/npcs';
import { QUESTS } from '../../data/quests';
import type { QuestDef, QuestEvent, QuestPlace } from '../dialogue';
import { Npc } from '../entities';
import { count } from '../inventory';
import { chebyshev } from '../pathfinding';
import { canStartQuest } from '../trees';
import type { Game } from '../game';

export function setQuestStage(game: Game, id: string, stage: number) {
  const p = game.player;
  const before = p.quests[id] ?? 0;
  p.quests[id] = stage;
  // Starting a quest pins it to the tracker; finishing it takes it off.
  const q = QUESTS[id];
  if (q && stage >= q.completeStage) p.trackedQuests = p.trackedQuests.filter((t) => t !== id);
  else if (before === 0 && stage > 0 && !p.trackedQuests.includes(id)) p.trackedQuests.push(id);
  game.touch();
  game.syncQuestWorld();
}

/** Pin a quest to the on-screen tracker, or unpin it. */
export function toggleTrack(game: Game, id: string) {
  const p = game.player;
  p.trackedQuests = game.isTracked(id) ? p.trackedQuests.filter((t) => t !== id) : [...p.trackedQuests, id];
  game.touch();
}

export function incQuestVar(game: Game, id: string, key: string) {
  game.player.questVars[id] ??= {};
  const v = game.player.questVars[id];
  v[key] = (v[key] ?? 0) + 1;
  return v[key];
}

export function completeQuest(game: Game, id: string, rewards: () => void) {
  const q = QUESTS[id];
  if (game.questStage(id) >= q.completeStage) return;
  game.setQuestStage(id, q.completeStage);
  rewards();
  game.sound('quest');
  game.message(`Quest complete: ${q.name}! (+${q.renown} Renown)`, 'quest');
}

/** Tell every quest about something the player did. */
export function emit(game: Game, ev: QuestEvent) {
  if (ev.type === 'make') game.sound('make');
  for (const q of Object.values(QUESTS)) q.onEvent?.(game, ev);
}

export function setQuestVar(game: Game, id: string, key: string, v: number) {
  game.player.questVars[id] ??= {};
  game.player.questVars[id][key] = v;
}

/** Ask every quest's hook in turn; true as soon as one handles it. */
export function questHook(_game: Game, fn: (q: QuestDef) => boolean | undefined): boolean {
  for (const q of Object.values(QUESTS)) if (fn(q)) return true;
  return false;
}

/**
 * Bring the current map in line with the quests: add the quest NPCs that should be here, take
 * away the ones that shouldn't, and let each quest mark the world (lit posts, a tied sheaf).
 */
export function syncQuestWorld(game: Game) {
  const id = game.map.id;
  for (const q of Object.values(QUESTS)) {
    for (const qn of q.npcs ?? []) {
      if (qn.map !== id) continue;
      const here = game.npcs.find((n) => n.questNpc && n.def.id === qn.npc);
      const want = qn.when(game);
      if (want && !here) {
        const n = new Npc(NPCS[qn.npc], game.world.walkable(qn.x, qn.y) ? { x: qn.x, y: qn.y } : game.world.nearestFree(qn.x, qn.y));
        n.questNpc = true;
        game.npcs.push(n);
      } else if (!want && here) {
        game.area.npcs = game.npcs.filter((n) => n !== here);
        if (game.dialogue?.npc === here) game.endDialogue();
        if (game.player.combatTarget === here) game.player.combatTarget = null;
      }
    }
    q.onArea?.(game);
  }
}

/** The parts of a quest's current task: what each is, how many you have and how many it needs. */
export function taskProgress(game: Game, id: string): { label: string; have: number; need: number }[] {
  const t = game.questTask(id);
  if (!t) return [];
  if (t.kind === 'visit') return t.places.map((pl) => ({ label: pl.label, have: game.questVar(id, `v_${pl.id}`) ? 1 : 0, need: 1 }));
  if (t.kind === 'talk') return t.npcs.map((n) => ({ label: NPCS[n]?.name ?? n, have: game.questVar(id, `t_${n}`) ? 1 : 0, need: 1 }));
  return Object.entries(t.items).map(([it, n]) => ({ label: item(it).name, have: Math.min(n, count(game.player.inventory, it)), need: n }));
}

/** Places a quest's visit task still wants you to go to. */
export function placesLeft(game: Game, id: string): QuestPlace[] {
  const t = game.questTask(id);
  return t?.kind === 'visit' ? t.places.filter((pl) => !game.questVar(id, `v_${pl.id}`)) : [];
}

/** NPCs a quest's talk task still wants you to talk to. */
export function talksLeft(game: Game, id: string): string[] {
  const t = game.questTask(id);
  return t?.kind === 'talk' ? t.npcs.filter((n) => !game.questVar(id, `t_${n}`)) : [];
}

/** Quests started and not finished. */
export function activeQuests(game: Game) {
  return Object.values(QUESTS).filter((q) => { const s = game.questStage(q.id); return s > 0 && s < q.completeStage; });
}

/** Visit tasks: tick off any place the player has come near. */
export function checkVisits(game: Game) {
  const p = game.player;
  for (const q of game.activeQuests()) {
    const t = game.questTask(q.id);
    if (t?.kind !== 'visit') continue;
    for (const pl of game.placesLeft(q.id)) {
      if ((pl.map ?? game.homeMap) !== game.map.id || chebyshev(p, pl) > (pl.r ?? 3)) continue;
      game.setQuestVar(q.id, `v_${pl.id}`, 1);
      const left = game.placesLeft(q.id).length;
      if (left === 0) { game.setQuestStage(q.id, t.next); game.message(t.done, 'quest'); break; }
      game.message(`${pl.label}: visited (${t.places.length - left}/${t.places.length}).`, 'quest');
      game.touch();
    }
  }
}

/** Talk tasks: note who the player is talking to. The stage moves on when the conversation ends. */
export function noteTalk(game: Game, npcId: string) {
  for (const q of game.activeQuests()) {
    const t = game.questTask(q.id);
    if (t?.kind !== 'talk' || !t.npcs.includes(npcId) || game.questVar(q.id, `t_${npcId}`)) continue;
    game.setQuestVar(q.id, `t_${npcId}`, 1);
    game.talkedFor.add(q.id);
  }
}

export function finishTalks(game: Game) {
  for (const id of game.talkedFor) {
    const t = game.questTask(id);
    if (t?.kind !== 'talk') continue;
    const n = t.npcs.filter((npc) => game.questVar(id, `t_${npc}`)).length;
    if (n >= t.npcs.length) { game.setQuestStage(id, t.next); game.message(t.done, 'quest'); }
    else game.message(`${QUESTS[id].name}: talked to ${n}/${t.npcs.length}.`, 'quest');
  }
  game.talkedFor.clear();
}

/** Whether the items for a quest's bring task are all in the bag. */
export function canHandIn(game: Game, id: string) {
  const t = game.questTask(id);
  return t?.kind === 'bring' && Object.entries(t.items).every(([it, n]) => count(game.player.inventory, it) >= n);
}

/**
 * Hand over a bring task's items and move the quest on. Returns false if something is missing.
 * A final hand-in (`next` is the quest's last stage) leaves the stage alone: the dialogue then
 * calls `completeQuest`, which gives the rewards.
 */
export function handIn(game: Game, id: string): boolean {
  const t = game.questTask(id);
  if (t?.kind !== 'bring' || !game.canHandIn(id)) return false;
  for (const [it, n] of Object.entries(t.items)) { game.markItemUsed(it); game.takeItem(it, n); }
  if (t.next < QUESTS[id].completeStage) game.setQuestStage(id, t.next);
  if (t.done) game.message(t.done, 'quest');
  return true;
}

/**
 * Map markers: where to go next in each tracked quest, and where each quest you could start now
 * begins (`start`, drawn as a lighter badge). Untracked quests and finished parts show nothing.
 */
export function questMarkers(game: Game): { quest: string; x: number; y: number; label: string; start?: boolean }[] {
  const out: { quest: string; x: number; y: number; label: string; start?: boolean }[] = [];
  for (const q of Object.values(QUESTS)) {
    const st = game.questStage(q.id);
    if (st >= q.completeStage) continue;
    if (st > 0 ? !game.isTracked(q.id) : !canStartQuest(game, q.id)) continue;
    // Visit and talk tasks mark every place or person still to go to, instead of the stage's marker.
    const places = game.placesLeft(q.id), people = game.talksLeft(q.id);
    if (places.length || people.length) {
      for (const pl of places) if ((pl.map ?? game.homeMap) === game.map.id) out.push({ quest: q.id, x: pl.x, y: pl.y, label: pl.label });
      for (const id of people) {
        const n = game.npcs.find((n) => n.def.id === id && !n.dead);
        if (n) out.push({ quest: q.id, x: n.x, y: n.y, label: `Talk to ${n.def.name}` });
      }
      continue;
    }
    if (!q.markers) continue;
    const key = Object.keys(q.markers).map(Number).filter((k) => k <= st).sort((a, b) => b - a)[0];
    const ms = key === undefined ? [] : [q.markers[key]].flat();
    for (const m of ms) {
      if ((m.map ?? game.homeMap) !== game.map.id || m.done?.(game)) continue;
      let { x, y } = m;
      if (m.npc) { const n = game.npcs.find((n) => n.def.id === m.npc && !n.dead); if (n) { x = n.x; y = n.y; } }
      if (x !== undefined && y !== undefined) out.push({ quest: q.id, x, y, label: m.label, start: st === 0 });
    }
  }
  // Two quests can send you to the same person for the same reason (a talk task and a quest start): show one marker.
  return out.filter((m, i) => out.findIndex((o) => o.x === m.x && o.y === m.y && o.label === m.label) === i);
}
