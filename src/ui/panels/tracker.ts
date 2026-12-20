import { QUESTS } from '../../data/quests';
import { iconUrl } from '../../render/icons';
import { h } from '../dom';
import { TRACKER_KEY } from './shared';
import type { UI } from '../ui';

export function questState(ui: UI, id: string): 0 | 1 | 2 {
  const q = QUESTS[id];
  const s = ui.game.questStage(id);
  return s === 0 ? 0 : s >= q.completeStage ? 2 : 1;
}

/** A small Track / Tracking toggle that pins a quest to the on-screen tracker (`compact`: a round + / ✓ for list cards). */
export function trackButton(ui: UI, id: string, compact = false) {
  const on = ui.game.isTracked(id);
  const b = h('button', `track${on ? ' on' : ''}${compact ? ' round' : ''}`, compact ? (on ? '✓' : '+') : on ? '✓ Tracking' : '+ Track');
  b.title = on ? 'Stop showing this quest on screen' : 'Show this quest on screen';
  b.addEventListener('click', (e) => { e.stopPropagation(); ui.game.toggleTrack(id); });
  return b;
}

/** The step to show for a quest: its latest journal entry, or how to start it. */
export function questStep(ui: UI, id: string): string {
  const q = QUESTS[id];
  const stage = ui.game.questStage(id);
  if (stage === 0) return q.start;
  const k = Object.keys(q.journal).map(Number).filter((n) => n > 0 && n <= stage).sort((a, b) => b - a)[0];
  return k === undefined ? q.start : q.journal[k];
}

/** The tracker's short objective: the stage's marker labels (with running counts), else the journal's first sentence. */
export function questObjective(ui: UI, id: string): string {
  const g = ui.game, q = QUESTS[id], stage = g.questStage(id);
  const pick = <T,>(rec?: Record<number, T>) => {
    const k = rec && Object.keys(rec).map(Number).filter((n) => n <= stage).sort((a, b) => b - a)[0];
    return k === undefined || !rec ? undefined : rec[k];
  };
  const own = pick(q.objective);
  if (own) return own;
  const ms = [pick(q.markers) ?? []].flat().filter((m) => !m.done?.(g)).slice(0, 3);
  if (ms.length) return ms.map((m) => (m.count ? `${m.label} (${Math.min(g.questVar(id, m.count.key), m.count.need)}/${m.count.need})` : m.label)).join('<br>');
  return ui.questStep(id).split(/(?<=[.!?])\s/)[0];
}

/** One line of progress for a quest's current task ("Grain 3/6", "Places 5/8"), or ''. */
export function taskLine(ui: UI, id: string): string {
  const t = ui.game.questTask(id);
  if (!t) return '';
  const parts = ui.game.taskProgress(id);
  if (t.kind === 'bring') return parts.map((p) => `${p.have >= p.need ? '✓ ' : ''}${p.label} ${p.have}/${p.need}`).join(' · ');
  const done = parts.filter((p) => p.have >= p.need).length;
  return `${t.kind === 'visit' ? 'Places' : 'Talked to'} ${done}/${parts.length}`;
}

/** On-screen tracker (top left): the pinned quests and what to do next in each. */
export function renderTracker(ui: UI) {
  const g = ui.game;
  const ids = g.player.trackedQuests.filter((id) => QUESTS[id]);
  const key = `${ui.trackerFolded}|${ids.map((id) => `${id}:${g.questStage(id)}:${ui.taskLine(id)}:${ui.questObjective(id)}`).join(',')}`;
  if (key === ui.trackerKey) return;
  ui.trackerKey = key;
  const t = ui.tracker;
  t.classList.toggle('hidden', ids.length === 0);
  t.classList.toggle('folded', ui.trackerFolded);
  t.innerHTML = '';
  const head = h('div', 'th', `<img src="${iconUrl('tab:quests')}" alt=""><span>Quests</span><i>${ids.length}</i><b>${ui.trackerFolded ? '▸' : '▾'}</b>`);
  head.title = ui.trackerFolded ? 'Show tracked quests' : 'Hide tracked quests';
  head.addEventListener('click', () => {
    ui.trackerFolded = !ui.trackerFolded;
    localStorage.setItem(TRACKER_KEY, ui.trackerFolded ? '1' : '0');
    ui.renderTracker();
  });
  t.append(head);
  if (ui.trackerFolded) return;
  for (const id of ids) {
    const prog = ui.taskLine(id);
    const row = h('div', 'tq', `<div class="tn">${QUESTS[id].name}</div>${prog ? `<div class="tp">${prog}</div>` : ''}<div class="ts">${ui.questObjective(id)}</div>`);
    row.title = 'Open the journal';
    row.addEventListener('click', () => ui.openJournal(id));
    t.append(row);
  }
}
