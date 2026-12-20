import { LORE_SET, LORE_SETS } from '../../data/lore';
import { CHAPTERS, TREES } from '../../data/trees';
import { tierState } from '../../game/trees';
import { SKILL_NAMES } from '../../game/skills';
import { iconUrl } from '../../render/icons';
import { escapeHtml, h } from '../dom';
import type { CodexSpec } from './codex';
import type { CodexEntry } from './codexModel';
import { lorePieces, tierList, treeRows } from './journal';

/** The lore sets as a grid: a set shows in colour once its first piece is found; its page holds the pieces. */
export const LORE_CODEX: CodexSpec = {
  key: 'lore',
  noun: 'lore sets',
  empty: 'Nothing yet. Old letters, rhymes and pages you find are kept here.',
  facets: [{ id: 'theme', label: 'Theme', all: 'All themes', names: { letters: 'Letters', verse: 'Verse', war: 'War', delving: 'Delving', wells: 'Wells' }, order: ['letters', 'verse', 'war', 'delving', 'wells'] }],
  entries(ui) {
    const lore = ui.game.player.lore;
    return LORE_SETS.map((set, order): CodexEntry => {
      const have = lore.filter((id) => id.startsWith(`${set.id}_`)).length;
      const first = lore.findIndex((id) => id.startsWith(`${set.id}_`));
      return {
        id: set.id, name: set.name, img: iconUrl('letter'), seen: have > 0, region: set.region, level: 0, order,
        facets: { theme: set.theme }, foundAt: first + 1, badge: have > 0 ? `${have}/${set.size}` : undefined,
        tip: have > 0 ? `${set.name}: ${have} of ${set.size} found` : 'Old writings you have not found yet',
      };
    });
  },
  detail(ui, root, id) {
    if (!Object.hasOwn(LORE_SET, id)) { ui.codexOpen = null; return; }
    const set = LORE_SET[id];
    const have = ui.game.player.lore.filter((p) => p.startsWith(`${id}_`)).length;
    const page = h('article', 'book-item-page');
    page.append(h('div', 'book-item-page-head', `<img src="${iconUrl('letter')}" alt=""><span><b>${escapeHtml(set.name)}</b><small>${have} of ${set.size} found</small></span>`));
    page.append(...lorePieces(ui, id));
    root.append(page);
  },
};

/** The quest trees (and the story) as a grid: each page lists its tiers. Trees you have not opened yet are silhouettes. */
export const TREE_CODEX: CodexSpec = {
  key: 'trees',
  noun: 'trees',
  regionless: true,
  facets: [{ id: 'skill', label: 'Skill', all: 'All skills', names: { ...SKILL_NAMES, story: 'The Story' } }],
  entries(ui) {
    const g = ui.game;
    const story = CHAPTERS.map((c) => ui.chapterState(c.n));
    const rows: { id: string; name: string; icon: string; skill: string; states: string[] }[] = [
      { id: 'story', name: 'The Story', icon: 'tab:quests', skill: 'story', states: story },
      ...TREES.map((t) => ({ id: t.id, name: t.name, icon: `skill:${t.skills[0]}`, skill: t.skills[0], states: t.tiers.map((tier) => tierState(g, t, tier)) })),
    ];
    return rows.map((r, order): CodexEntry => {
      const done = r.states.filter((s) => s === 'done').length;
      const seen = r.states.some((s) => s === 'done' || s === 'active' || s === 'open');
      return {
        id: r.id, name: r.name, img: iconUrl(r.icon), seen, region: '', level: done, order, facets: { skill: r.skill }, foundAt: 0,
        badge: seen ? `${done}/${r.states.length}` : undefined,
        tip: seen ? `${r.name}: ${done} of ${r.states.length} done` : 'A trail you have not found the start of yet',
      };
    });
  },
  detail(ui, root, id) {
    const t = treeRows(ui, id);
    if (!t) { ui.codexOpen = null; return; }
    const icon = id === 'story' ? 'tab:quests' : `skill:${t.skill}`;
    const page = h('article', 'book-item-page');
    page.append(h('div', 'book-item-page-head', `<img src="${iconUrl(icon)}" alt=""><span><b>${escapeHtml(t.title)}</b><small>${escapeHtml(t.meta)}</small></span>`));
    page.append(tierList(ui, t.rows));
    root.append(page);
  },
};
