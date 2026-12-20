import { LORE, LORE_SET } from '../../data/lore';
import { QUESTS } from '../../data/quests';
import { CHAPTERS, LADDER, TREE } from '../../data/trees';
import { chapterNeeds, questNeeds, questPlaceLine, tierName, tierNeeds, tierState, type TierState } from '../../game/trees';
import { SKILL_NAMES } from '../../game/skills';
import { h } from '../dom';
import { stars } from './shared';
import type { UI } from '../ui';

export function openJournal(ui: UI, id: string) {
  ui.closeGuide();
  ui.journalQuest = id;
  ui.journal.classList.remove('hidden');
  ui.renderJournal();
  ui.renderPanel();
}

export function closeJournal(ui: UI) {
  if (!ui.journalQuest) return;
  ui.journalQuest = null;
  ui.journal.classList.add('hidden');
  ui.renderPanel();
}

/** The journal's header: a title, a meta line, an optional Track button and the close button. */
export function journalHead(ui: UI, title: string, meta: string, track?: string) {
  const head = h('header', '', `<div><div class="jt">${title}</div><div class="jm">${meta}</div></div>`);
  const close = h('button', 'x', '✕');
  close.addEventListener('click', () => ui.closeJournal());
  if (track) head.append(ui.trackButton(track));
  head.append(close);
  return head;
}

/** Needs as a checklist: ✓ met, ○ not yet. */
export function needList(_ui: UI, needs: { text: string; ok: boolean }[]) {
  return `<ul class="tasks needs">${needs.map((n) => `<li class="${n.ok ? 'ok' : ''}"><i>${n.ok ? '✓' : '○'}</i>${n.text}</li>`).join('')}</ul>`;
}

export interface TierRow { name: string; sub: string; state: TierState; needs: { text: string; ok: boolean }[]; quest?: string }

const TIER_STATE: Record<TierState, [string, string]> = {
  done: ['✓', 'Done'], active: ['▶', 'In progress'], open: ['○', 'Ready to start'], locked: ['·', 'Locked'], unbuilt: ['…', 'Not in the world yet'],
};

/** A tree's (or the story's) title, meta line and one row per tier (chapter). `null` if there is no such tree. */
export function treeRows(ui: UI, key: string): { title: string; meta: string; skill: string; rows: TierRow[] } | null {
  const g = ui.game;
  const rows: TierRow[] = [];
  let title: string, meta: string, skill = 'story';
  if (key === 'story') {
    title = 'The Story';
    meta = `${CHAPTERS.length} chapters`;
    for (const c of CHAPTERS) {
      const built = !!(c.quest && QUESTS[c.quest]);
      rows.push({ name: built ? QUESTS[c.quest!].name : '???', sub: `Chapter ${c.n} · ${stars(c.label)} ${c.label}`, state: ui.chapterState(c.n), needs: chapterNeeds(g, c.n), quest: built ? c.quest : undefined });
    }
  } else {
    if (!Object.hasOwn(TREE, key)) return null;
    const t = TREE[key];
    title = t.name;
    skill = t.skills[0];
    meta = t.skills.map((sk) => SKILL_NAMES[sk]).join(' · ');
    for (const tier of t.tiers) {
      const built = !!(tier.quest && QUESTS[tier.quest]);
      const label = LADDER[tier.tier - 1];
      rows.push({ name: built ? QUESTS[tier.quest!].name : '???', sub: `${tierName(tier.tier)} · ${stars(label)} ${label}`, state: tierState(g, t, tier), needs: tierNeeds(g, t, tier), quest: built ? tier.quest : undefined });
    }
  }
  return { title, skill, meta: `${meta} · ${rows.filter((r) => r.state === 'done').length}/${rows.length} done`, rows };
}

/** The tier rows as a list; a built quest's row opens its journal. */
export function tierList(ui: UI, rows: TierRow[]): HTMLElement {
  const ol = h('ol', 'steps tiers');
  for (const r of rows) {
    const [mk, word] = TIER_STATE[r.state];
    const li = h('li', `t-${r.state}${r.quest ? ' link' : ''}`,
      `<span class="mk">${mk}</span><span><b>${r.name}</b> <small>${r.sub} · ${word}</small>${r.state === 'locked' ? ui.needList(r.needs) : ''}</span>`);
    if (r.quest) { const qid = r.quest; li.title = 'Open the quest journal'; li.addEventListener('click', () => ui.openJournal(qid)); }
    ol.append(li);
  }
  return ol;
}

/** A tree's tiers (or the story's chapters) in the journal window. */
export function renderTreeJournal(ui: UI, key: string) {
  const t = treeRows(ui, key);
  if (!t) { ui.closeJournal(); return; }
  const j = ui.journal;
  j.innerHTML = '';
  j.append(ui.journalHead(t.title, t.meta));
  const body = h('div', 'jbody');
  const sec = h('div', 'jsec');
  sec.append(tierList(ui, t.rows));
  body.append(sec);
  j.append(body);
}

/** A lore set's pieces, in order, with gaps for the missing ones. */
export function lorePieces(ui: UI, setId: string): HTMLElement[] {
  const set = LORE_SET[setId];
  const found = ui.game.player.lore.map((id) => LORE[id]).filter((pc) => pc?.set === setId);
  const out: HTMLElement[] = [];
  for (let n = 1; n <= set.size; n++) {
    const pc = found.find((x) => x.n === n);
    out.push(pc ? h('div', 'jsec lore', `<h4>${n}. ${pc.title}</h4>${pc.text}`) : h('div', 'jsec lore miss', `<h4>${n}. Missing</h4>`));
  }
  return out;
}

/** A lore set in the journal window. */
export function renderLoreJournal(ui: UI, setId: string) {
  if (!Object.hasOwn(LORE_SET, setId)) { ui.closeJournal(); return; }
  const set = LORE_SET[setId];
  const found = ui.game.player.lore.map((id) => LORE[id]).filter((pc) => pc?.set === setId);
  const j = ui.journal;
  j.innerHTML = '';
  j.append(ui.journalHead(set.name, `${found.length} of ${set.size} found`));
  const body = h('div', 'jbody');
  body.append(...lorePieces(ui, setId));
  j.append(body);
}

export function renderJournal(ui: UI) {
  const id = ui.journalQuest;
  if (!id) return;
  if (id.startsWith('tree:')) { ui.renderTreeJournal(id.slice(5)); return; }
  if (id.startsWith('lore:')) { ui.renderLoreJournal(id.slice(5)); return; }
  if (!Object.hasOwn(QUESTS, id)) { ui.closeJournal(); return; }
  const q = QUESTS[id];
  const g = ui.game;
  const stage = g.questStage(id);
  const st = ui.questState(id);
  const j = ui.journal;
  j.innerHTML = '';
  j.append(ui.journalHead(q.name, `${stars(q.difficulty)} ${q.difficulty} · ${questPlaceLine(id)} · ${q.renown} Renown`, st !== 2 ? id : undefined));
  const body = h('div', 'jbody');
  if (st === 0) {
    body.append(h('div', 'jsec', `<h4>How to start</h4><p>${q.start}</p>`));
    // The tree and story needs (met or not), then any other requirements the quest lists.
    const needs = questNeeds(g, id).filter((n) => n.text);
    const extra = q.requirements.filter((r) => !needs.some((n) => n.text === r));
    if (needs.length || extra.length) body.append(h('div', 'jsec', `<h4>Requirements</h4>${needs.length ? ui.needList(needs) : ''}${extra.length ? `<ul>${extra.map((r) => `<li>${r}</li>`).join('')}</ul>` : ''}`));
    else body.append(h('div', 'jsec', '<h4>Requirements</h4><p class="dim">None</p>'));
  } else {
    const steps = Object.keys(q.journal).map(Number).filter((k) => k > 0 && k <= stage).sort((a, b) => a - b);
    const log = h('div', 'jsec', '<h4>Journal</h4>');
    const ol = h('ol', 'steps');
    const parts = g.taskProgress(id);
    steps.forEach((k, i) => {
      const current = i === steps.length - 1 && st !== 2;
      const li = h('li', current ? 'cur' : 'done', `<span class="mk">${current ? '▶' : '✓'}</span><span>${q.journal[k]}</span>`);
      if (current && parts.length) {
        // The task's checklist under the current step.
        const ul = h('ul', 'tasks', parts.map((p) => `<li class="${p.have >= p.need ? 'ok' : ''}"><i>${p.have >= p.need ? '✓' : '○'}</i>${p.label}${p.need > 1 ? ` <b>${p.have}/${p.need}</b>` : ''}</li>`).join(''));
        li.lastElementChild!.append(ul);
      }
      ol.append(li);
    });
    log.append(ol);
    body.append(log);
    if (st === 2) body.append(h('div', 'jdone', '★ QUEST COMPLETE ★'));
  }
  body.append(h('div', 'jsec', `<h4>${st === 2 ? 'Rewards received' : 'Rewards'}</h4><ul class="rw">${q.rewards.map((r) => `<li>${r}</li>`).join('')}</ul>`));
  j.append(body);
}
