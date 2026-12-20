import { QUESTS } from '../../data/quests';
import { CHAPTERS } from '../../data/trees';
import { chapterNeeds, questPlaceLine, type TierState } from '../../game/trees';
import { h } from '../dom';
import { renderCodex } from './codex';
import { LORE_CODEX, TREE_CODEX } from './codexQuests';
import { HIDE_DONE_KEY, QUEST_VIEW_KEY, stars } from './shared';
import type { UI } from '../ui';

export function renderQuests(ui: UI, root: HTMLElement) {
  const g = ui.game;
  ui.panelHead(root, 'Quests', 'tab:quests', `✦ <b>${g.renown}</b> Renown`);
  const views = h('div', 'pills c3 qviews');
  for (const [v, label, tip] of [['list', 'Quests', 'Every quest'], ['trees', 'Trees', 'The quest trees and the story'], ['lore', 'Lore', 'Old texts you have found']] as const) {
    const b = h('button', ui.questView === v ? 'on' : '', label);
    b.title = tip;
    b.addEventListener('click', () => { ui.questView = v; ui.codexOpen = null; localStorage.setItem(QUEST_VIEW_KEY, v); ui.renderPanel(); });
    views.append(b);
  }
  root.append(views);
  if (ui.questView === 'trees') renderCodex(ui, root, TREE_CODEX);
  else if (ui.questView === 'lore') renderCodex(ui, root, LORE_CODEX);
  else ui.renderQuestList(root);
}

export function renderQuestList(ui: UI, root: HTMLElement) {
  const all = Object.values(QUESTS);
  const done = all.filter((q) => ui.questState(q.id) === 2).length;
  root.append(h('div', 'qprog', `<i style="width:${Math.round((done / all.length) * 100)}%"></i><span>${done} / ${all.length} complete</span>`));
  const hide = ui.hideDoneQuests;
  const toggle = h('button', `toggle${hide ? ' on' : ''}`, `<span>Hide done</span><i>${hide ? 'On' : 'Off'}</i>`);
  toggle.addEventListener('click', () => {
    ui.hideDoneQuests = !hide;
    localStorage.setItem(HIDE_DONE_KEY, ui.hideDoneQuests ? '1' : '0');
    ui.renderPanel();
  });
  root.append(toggle);
  const list = h('div', 'qlist');
  for (const q of all) {
    const st = ui.questState(q.id);
    if (hide && st === 2 && ui.journalQuest !== q.id) continue;
    const icon = ['○', '◐', '●'][st];
    const label = ['Not started', 'In progress', 'Complete'][st];
    const card = h('div', `qcard q-${st}${ui.journalQuest === q.id ? ' sel' : ''}`,
      `<span class="qi">${icon}</span><div class="qt"><div class="qn">${q.name}</div><div class="qm">${stars(q.difficulty)} · ${questPlaceLine(q.id)}</div></div>`);
    card.title = `${label} · ${q.difficulty} (tap for the journal)`;
    card.addEventListener('click', () => ui.openJournal(q.id));
    if (st !== 2) card.append(ui.trackButton(q.id, true));
    list.append(card);
  }
  root.append(list);
}

export function chapterState(ui: UI, n: number): TierState {
  const q = CHAPTERS[n - 1].quest;
  if (q && QUESTS[q]) { const st = ui.questState(q); if (st) return st === 2 ? 'done' : 'active'; }
  if (!chapterNeeds(ui.game, n).every((x) => x.ok)) return 'locked';
  return q && QUESTS[q] ? 'open' : 'unbuilt';
}
