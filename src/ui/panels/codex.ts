import { areaAt, areaName, areaOrder, CODEX_AREAS } from '../../data/codex';
import { escapeHtml, h } from '../dom';
import { applyCodex, facetValues, loadCodexState, saveCodexState, SEARCH_FROM, type CodexEntry, type CodexShow, type CodexSort, type CodexState } from './codexModel';
import type { UI } from '../ui';

/** One facet filter a codex offers (a family, a combat style, a level band...). */
export interface CodexFacet {
  id: string;
  label: string;
  /** The "no filter" text ("All families"). */
  all: string;
  /** Display names by value; values not listed show as they are. */
  names?: Record<string, string>;
  /** The order the values are listed in. */
  order?: string[];
}

/** What a codex tab provides to the shared grid. */
export interface CodexSpec {
  /** Remembers the player's choices (`hollowmere.codex.<key>`). */
  key: string;
  /** What the entries are called, for the count and the empty text ("creatures"). */
  noun: string;
  facets: CodexFacet[];
  entries(ui: UI): CodexEntry[];
  /** The page for one entry (its heading, facts and so on). */
  detail(ui: UI, root: HTMLElement, id: string): void;
  /** True for a codex with no places in it (the quest trees): no region chooser, everything on one page. */
  regionless?: boolean;
  /** Shown instead of the grid while nothing is found yet. */
  empty?: string;
}

/** A codex's state, loaded once and then kept on the UI (so a refresh never loses it). */
export function codexState(ui: UI, key: string): CodexState {
  ui.codexStates[key] ??= loadCodexState(localStorage, key);
  return ui.codexStates[key];
}

const SORT_NAMES: Record<CodexSort, string> = { region: 'Region', level: 'Level', name: 'Name', recent: 'Recent' };
const SHOW_NAMES: Record<CodexShow, string> = { all: 'All', found: 'Found', unfound: 'Not found' };

function select(label: string, options: [string, string][], value: string, on: (v: string) => void): HTMLElement {
  const wrap = h('label', 'codex-sel');
  wrap.append(h('span', '', escapeHtml(label)));
  const el = document.createElement('select');
  el.setAttribute('aria-label', label);
  el.title = label;
  for (const [v, text] of options) {
    const o = document.createElement('option');
    o.value = v; o.textContent = text; o.selected = v === value;
    el.append(o);
  }
  el.addEventListener('change', () => on(el.value));
  wrap.append(el);
  return wrap;
}

/** The area the player is standing in. */
function hereArea(ui: UI): string {
  const p = ui.game.player;
  return areaAt(ui.game.map.id, p.x, p.y);
}

/**
 * Draws a codex: the region chooser (the page is one region at a time, starting with the one the
 * player is in), the folded filters, the count and the picture grid (or, when an entry is open,
 * its page). The choices and the open entry live on the UI, not in the DOM, so a refresh of the
 * panel (every hit taken in a fight) keeps them.
 */
export function renderCodex(ui: UI, root: HTMLElement, spec: CodexSpec) {
  const entries = spec.entries(ui);
  const open = ui.codexOpen?.key === spec.key ? ui.codexOpen.id : null;
  if (open) {
    const back = h('button', 'book-back', `‹ Back to ${spec.noun}`);
    back.addEventListener('click', () => { ui.codexOpen = null; ui.renderPanel(); });
    root.append(back);
    spec.detail(ui, root, open);
    return;
  }
  const st = codexState(ui, spec.key);
  const save = () => saveCodexState(localStorage, spec.key, st);
  const here = hereArea(ui);
  const body = h('div', 'codex-body');
  const redraw = () => drawBody(ui, body, spec, entries, st, here);

  const controls = h('div', 'jsec codex-controls');
  const areas = CODEX_AREAS.filter((a) => a.id === here || entries.some((e) => e.region === a.id));
  const regionOptions: [string, string][] = [
    ['here', here ? `Here: ${areaName(here)}` : 'Here'],
    ...areas.filter((a) => a.id !== here).map((a) => [a.id, a.name] as [string, string]),
    ['all', 'Everywhere'],
  ];
  // choices saved from older content (an area or value that no longer exists) must not hide everything
  if (!regionOptions.some(([v]) => v === st.region)) st.region = 'here';
  if (!spec.regionless) controls.append(select('Region', regionOptions, st.region, (v) => { st.region = v; save(); redraw(); }));
  const fold = h('div', 'codex-row');
  for (const f of spec.facets) {
    const vals = facetValues(entries, f.id, f.order);
    if (st.facets[f.id] && !vals.includes(st.facets[f.id])) delete st.facets[f.id];
    if (vals.length < 2) continue;
    fold.append(select(f.label, [['all', f.all], ...vals.map((v) => [v, f.names?.[v] ?? v] as [string, string])], st.facets[f.id] ?? 'all', (v) => { st.facets[f.id] = v; save(); redraw(); }));
  }
  fold.append(select('Sort', Object.entries({ ...SORT_NAMES, ...(spec.regionless ? { region: 'Order' } : {}) }) as [string, string][], st.sort, (v) => { st.sort = v as CodexSort; save(); redraw(); }));
  fold.append(select('Show', Object.entries(SHOW_NAMES) as [string, string][], st.show, (v) => { st.show = v as CodexShow; save(); redraw(); }));
  const active = Object.values(st.facets).filter((v) => v !== 'all').length
    + (st.show !== 'all' ? 1 : 0) + (st.sort !== 'region' ? 1 : 0) + (st.q ? 1 : 0);
  const toggle = h('button', 'codex-fold', `<span>${st.filters ? '▾' : '▸'} Filters and sorting</span><small>${active ? `${active} on` : 'none'}</small>`) as HTMLButtonElement;
  toggle.type = 'button';
  toggle.title = 'Filter, sort and search this list';
  toggle.addEventListener('click', () => { st.filters = !st.filters; save(); ui.renderPanel(); });
  controls.append(toggle);
  if (st.filters) controls.append(fold);
  if (st.filters && entries.length > SEARCH_FROM) {
    const q = document.createElement('input');
    q.type = 'search'; q.placeholder = `Search ${spec.noun}`; q.value = st.q; q.className = 'codex-search';
    q.setAttribute('aria-label', `Search ${spec.noun}`);
    q.addEventListener('input', () => { st.q = q.value; save(); redraw(); });
    controls.append(q);
  }
  root.append(controls, body);
  redraw();
}

function drawBody(ui: UI, body: HTMLElement, spec: CodexSpec, entries: CodexEntry[], st: CodexState, here: string) {
  body.innerHTML = '';
  const view = applyCodex(entries, spec.regionless ? { ...st, region: 'all' } : st, areaOrder, here);
  const where = spec.regionless || st.region === 'all' ? '' : ` in ${areaName(st.region === 'here' ? here : st.region)}`;
  const filtered = view.shown !== view.total;
  const shown = filtered ? view.shownFound : view.found, of = filtered ? view.shown : view.total;
  body.append(h('div', 'qprog', `<i style="width:${Math.round((shown / Math.max(1, of)) * 100)}%"></i><span>${shown} / ${of} ${escapeHtml(spec.noun)} found${escapeHtml(where)}</span>`));
  if (!view.found && spec.empty) body.append(h('div', 'jsec', `<p class="dim">${escapeHtml(spec.empty)}</p>`));
  if (!view.shown) { body.append(h('div', 'book-unseen', 'Nothing matches these choices.')); return; }
  for (const g of view.groups) {
    const section = h('section', 'codex-group');
    if (g.region !== 'all' && !spec.regionless) section.append(h('div', 'codex-head', `<span>${escapeHtml(areaName(g.region))}</span><small>${g.found} / ${g.total}</small>`));
    const grid = h('div', 'book-item-grid');
    for (const e of g.entries) grid.append(tile(ui, spec, e));
    section.append(grid);
    body.append(section);
  }
}

function tile(ui: UI, spec: CodexSpec, e: CodexEntry): HTMLElement {
  const img = `<img src="${e.img}" alt=""${e.seen ? '' : ' class="book-shadow"'}>`;
  if (!e.seen && !e.teased) {
    const t = h('span', 'book-item-tile book-item-unknown', img);
    t.title = e.tip;
    return t;
  }
  const t = h('button', 'book-item-tile', `${img}${e.badge ? `<small class="book-item-qty">${escapeHtml(e.badge)}</small>` : ''}`) as HTMLButtonElement;
  t.type = 'button';
  t.title = e.tip;
  t.setAttribute('aria-label', e.seen ? e.name : 'A rumoured entry');
  t.addEventListener('click', () => { ui.codexOpen = { key: spec.key, id: e.id }; ui.renderPanel(); });
  return t;
}
