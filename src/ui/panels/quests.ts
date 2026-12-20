import { LORE, LORE_SETS } from '../../data/lore';
import { QUESTS } from '../../data/quests';
import { CHAPTERS, TREES } from '../../data/trees';
import { chapterNeeds, questPlaceLine, tierState, type TierState } from '../../game/trees';
import { SKILL_NAMES } from '../../game/skills';
import { iconUrl } from '../../render/icons';
import { h } from '../dom';
import { HIDE_DONE_KEY, QUEST_VIEW_KEY, stars } from './shared';
import type { UI } from '../ui';

export function renderQuests(ui: UI, root: HTMLElement) {
  const g = ui.game;
  ui.panelHead(root, 'Quests', 'tab:quests', `✦ <b>${g.renown}</b> Renown`);
  const views = h('div', 'pills c3 qviews');
  for (const [v, label, tip] of [['list', 'Quests', 'Every quest'], ['trees', 'Trees', 'The quest trees and the story'], ['lore', 'Lore', 'Old texts you have found']] as const) {
    const b = h('button', ui.questView === v ? 'on' : '', label);
    b.title = tip;
    b.addEventListener('click', () => { ui.questView = v; localStorage.setItem(QUEST_VIEW_KEY, v); ui.renderPanel(); });
    views.append(b);
  }
  root.append(views);
  if (ui.questView === 'trees') ui.renderTreeList(root);
  else if (ui.questView === 'lore') ui.renderLoreList(root);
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

/** One row per tree (and one for the story): its icon, a pip per tier and how many are done. */
export function renderTreeList(ui: UI, root: HTMLElement) {
  const g = ui.game;
  const list = h('div', 'qlist tlist');
  const row = (key: string, icon: string, name: string, states: TierState[], tip: string) => {
    const n = states.filter((s) => s === 'done').length;
    const el = h('div', `qcard trow${ui.journalQuest === key ? ' sel' : ''}`,
      `<img src="${iconUrl(icon)}" alt=""><div class="qt"><div class="qn">${name}</div><div class="pips">${states.map((s) => `<i class="${s}"></i>`).join('')}</div></div><b>${n}/${states.length}</b>`);
    el.title = `${tip} (tap for the tiers)`;
    el.addEventListener('click', () => ui.openJournal(key));
    list.append(el);
  };
  row('tree:story', 'tab:quests', 'The Story', CHAPTERS.map((c) => ui.chapterState(c.n)), 'The main story');
  for (const t of TREES) row(`tree:${t.id}`, `skill:${t.skills[0]}`, t.name, t.tiers.map((tier) => tierState(g, t, tier)), t.skills.map((sk) => SKILL_NAMES[sk]).join(' · '));
  root.append(list);
}

export function chapterState(ui: UI, n: number): TierState {
  const q = CHAPTERS[n - 1].quest;
  if (q && QUESTS[q]) { const st = ui.questState(q); if (st) return st === 2 ? 'done' : 'active'; }
  if (!chapterNeeds(ui.game, n).every((x) => x.ok)) return 'locked';
  return q && QUESTS[q] ? 'open' : 'unbuilt';
}

export function renderLoreList(ui: UI, root: HTMLElement) {
  const found = ui.game.player.lore;
  const sets = LORE_SETS.filter((set) => found.some((id) => LORE[id]?.set === set.id));
  if (!sets.length) { root.append(h('div', 'jsec', '<p class="dim">Nothing yet. Old letters, rhymes and pages you find are kept here.</p>')); return; }
  const list = h('div', 'qlist');
  for (const set of sets) {
    const have = found.filter((id) => LORE[id]?.set === set.id).length;
    const card = h('div', `qcard q-${have >= set.size ? 2 : 1}${ui.journalQuest === `lore:${set.id}` ? ' sel' : ''}`,
      `<span class="qi">❧</span><div class="qt"><div class="qn">${set.name}</div><div class="qm">${have} of ${set.size} found</div></div>`);
    card.title = 'Tap to read';
    card.addEventListener('click', () => ui.openJournal(`lore:${set.id}`));
    list.append(card);
  }
  root.append(list);
}
