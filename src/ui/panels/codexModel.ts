/**
 * The Compendium's shared grid, as plain data and functions (no DOM): an entry, the player's
 * choices for one codex (kept per codex and remembered), and how those choices filter, sort and
 * group the entries. `codex.ts` draws the result.
 */

export interface CodexEntry {
  id: string;
  name: string;
  /** Picture URL. */
  img: string;
  /** Met, found or read: drawn in colour and openable. Others are silhouettes with no name. */
  seen: boolean;
  /** Only rumoured: drawn as a silhouette, but it can be opened for its teaser page. */
  teased?: boolean;
  /** An area id (`CODEX_AREAS`). */
  region: string;
  /** The facet values this entry has, by facet id (a family, a combat style, a level band...). */
  facets: Record<string, string>;
  level: number;
  /** Where it falls in the codex's own order (region order is applied on top). */
  order: number;
  /** When it was first found: a counter that grows (0 if never). */
  foundAt: number;
  /** A small chip on the tile (a level, a count). */
  badge?: string;
  tip: string;
}

export type CodexSort = 'region' | 'level' | 'name' | 'recent';
export type CodexShow = 'all' | 'found' | 'unfound';

export interface CodexState {
  /** An area id, 'here' (the area you are in: the default) or 'all'. */
  region: string;
  facets: Record<string, string>;
  sort: CodexSort;
  show: CodexShow;
  q: string;
  /** The controls (filters, sort, search) are unfolded. */
  filters: boolean;
}

/** A grid with more entries than this gets a search box. */
export const SEARCH_FROM = 50;

export const defaultCodexState = (): CodexState => ({ region: 'here', facets: {}, sort: 'region', show: 'all', q: '', filters: false });

const SORTS: CodexSort[] = ['region', 'level', 'name', 'recent'];
const SHOWS: CodexShow[] = ['all', 'found', 'unfound'];

/** A saved state, cleaned: anything unexpected falls back to the default. */
export function cleanCodexState(raw: unknown): CodexState {
  const d = defaultCodexState();
  if (!raw || typeof raw !== 'object') return d;
  const r = raw as Partial<Record<keyof CodexState, unknown>>;
  if (typeof r.region === 'string') d.region = r.region;
  if (r.facets && typeof r.facets === 'object') for (const [k, v] of Object.entries(r.facets)) if (typeof v === 'string') d.facets[k] = v;
  if (SORTS.includes(r.sort as CodexSort)) d.sort = r.sort as CodexSort;
  if (SHOWS.includes(r.show as CodexShow)) d.show = r.show as CodexShow;
  if (typeof r.q === 'string') d.q = r.q.slice(0, 40);
  if (typeof r.filters === 'boolean') d.filters = r.filters;
  return d;
}

export interface CodexGroup { region: string; entries: CodexEntry[]; found: number; total: number }

export interface CodexView {
  groups: CodexGroup[];
  /** Entries passing the filters, and how many of those are found. */
  shown: number;
  shownFound: number;
  /** All entries in the codex, and how many are found. */
  total: number;
  found: number;
}

/**
 * Applies the player's choices: filter, sort, then group by region (only when every region is
 * shown and the sort is by region; otherwise one group). `here` is the area the player is in.
 */
export function applyCodex(entries: CodexEntry[], st: CodexState, regionOrder: (id: string) => number, here = ''): CodexView {
  const q = st.q.trim().toLowerCase();
  const region = st.region === 'here' ? here : st.region;
  const pass = entries.filter((e) => {
    if (region !== 'all' && e.region !== region) return false;
    for (const [f, v] of Object.entries(st.facets)) if (v !== 'all' && e.facets[f] !== v) return false;
    if (st.show === 'found' && !e.seen) return false;
    if (st.show === 'unfound' && e.seen) return false;
    if (q && !(e.seen && e.name.toLowerCase().includes(q))) return false;
    return true;
  });
  const byName = (a: CodexEntry, b: CodexEntry) => a.name.localeCompare(b.name);
  const cmp: Record<CodexSort, (a: CodexEntry, b: CodexEntry) => number> = {
    region: (a, b) => regionOrder(a.region) - regionOrder(b.region) || a.order - b.order || a.level - b.level || byName(a, b),
    level: (a, b) => a.level - b.level || a.order - b.order || byName(a, b),
    name: (a, b) => (a.seen === b.seen ? byName(a, b) : a.seen ? -1 : 1) || a.order - b.order, // unmet ones, which have no name, go last
    recent: (a, b) => b.foundAt - a.foundAt || a.order - b.order,
  };
  pass.sort(cmp[st.sort]);
  const groups: CodexGroup[] = [];
  const grouped = st.sort === 'region' && region === 'all';
  for (const e of pass) {
    const key = grouped ? e.region : 'all';
    let g = groups.find((x) => x.region === key);
    if (!g) {
      g = { region: key, entries: [], found: 0, total: 0 };
      groups.push(g);
    }
    g.entries.push(e);
    g.total++;
    if (e.seen) g.found++;
  }
  return { groups, shown: pass.length, shownFound: pass.filter((e) => e.seen).length, total: entries.length, found: entries.filter((e) => e.seen).length };
}

/** The distinct values of a facet across the entries, in the order given by `order` (then alphabetical). */
export function facetValues(entries: CodexEntry[], facet: string, order?: string[]): string[] {
  const vals = [...new Set(entries.map((e) => e.facets[facet]).filter((v): v is string => !!v))];
  return vals.sort((a, b) => (order ? order.indexOf(a) - order.indexOf(b) : 0) || a.localeCompare(b));
}

/** Reads and writes a codex's state. `store` is localStorage (or a stand-in in tests). */
export interface StateStore { getItem(k: string): string | null; setItem(k: string, v: string): void }
const KEY = (codex: string) => `hollowmere.codex.${codex}`;

export function loadCodexState(store: StateStore, codex: string): CodexState {
  try { return cleanCodexState(JSON.parse(store.getItem(KEY(codex)) ?? 'null')); } catch { return defaultCodexState(); }
}

export function saveCodexState(store: StateStore, codex: string, st: CodexState) {
  try { store.setItem(KEY(codex), JSON.stringify(st)); } catch { /* storage full or blocked: the choice just isn't remembered */ }
}
