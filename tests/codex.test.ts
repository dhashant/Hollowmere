import { describe, expect, it } from 'vitest';
import { CODEX_AREAS, PLANNED_SOURCES, QUEST_SOURCE, areaAt, areaOrder, itemArea, itemLevel, itemSkill, itemTier, levelBand } from '../src/data/codex';
import { ITEMS } from '../src/data/items';
import { LORE_SETS } from '../src/data/lore';
import { NPCS } from '../src/data/npcs';
import { applyCodex, cleanCodexState, defaultCodexState, loadCodexState, saveCodexState, type CodexEntry } from '../src/ui/panels/codexModel';

const e = (id: string, o: Partial<CodexEntry> = {}): CodexEntry => ({
  id, name: id, img: '', seen: true, region: 'a', facets: {}, level: 1, order: 0, foundAt: 0, tip: id, ...o,
});
const order = (r: string) => ({ a: 0, b: 1 }[r] ?? 2);

describe('codex data', () => {
  it('every combat creature declares a known region and a family', () => {
    const areas = new Set(CODEX_AREAS.map((a) => a.id));
    for (const n of Object.values(NPCS)) {
      if (!n.combat) continue;
      expect(n.region && areas.has(n.region), `${n.id} region`).toBe(true);
      expect(n.family, `${n.id} family`).toBeTruthy();
    }
  });
  it('finds the area you stand in', () => {
    expect(areaAt('saltmarrow', 10, 10)).toBe('saltmarrow');
    expect(areaAt('saltmarrow_cellar', 2, 2)).toBe('saltmarrow');
    expect(areaAt('sewers', 30, 30)).toBe('brindlewick');
    expect(areaAt('mainland', 120, 130)).toBe('brindlewick'); // Brindlewick's market: the fallback
    expect(areaAt('mainland', 150, 60)).toBe('mossgrove');
    expect(areaAt('mainland', 270, 70)).toBe('copperhill');
    expect(areaAt('rehearsal_meadow', 5, 5)).toBe('meadow');
    expect(areaAt('nowhere', 0, 0)).toBe('');
  });
  it('lists areas in pack order and bands levels', () => {
    expect(areaOrder('saltmarrow')).toBeLessThan(areaOrder('copperhill'));
    expect(areaOrder('nowhere')).toBe(CODEX_AREAS.length);
    expect([1, 5, 6, 20, 21].map(levelBand)).toEqual(['b1', 'b1', 'b2', 'b3', 'b4']);
  });
});

describe('lore in the codex', () => {
  it('gives every lore set an area and a theme', () => {
    const areas = new Set(CODEX_AREAS.map((a) => a.id));
    for (const s of LORE_SETS) {
      expect(areas.has(s.region), `${s.id} region`).toBe(true);
      expect(s.theme, `${s.id} theme`).toBeTruthy();
    }
  });
});

describe('items and bosses in the codex', () => {
  const areas = new Set(CODEX_AREAS.map((a) => a.id));
  it('files every item under a known area', () => {
    for (const d of Object.values(ITEMS)) expect(areas.has(itemArea(d)), `${d.id} -> ${itemArea(d)}`).toBe(true);
    expect(itemArea(ITEMS.spider_silk)).toBe('mossgrove'); // where spiders drop it
    expect(itemArea(ITEMS.brackenstaff)).toBe('meadow');
  });
  it('gives every boss a kind and a region, and every unique a source the Bosses codex can show', () => {
    const bosses = Object.values(NPCS).filter((n) => n.boss);
    expect(bosses.length).toBeGreaterThan(0);
    for (const b of bosses) {
      expect(b.boss!.kind, `${b.id} kind`).toBeTruthy();
      expect(areas.has(b.region ?? ''), `${b.id} region`).toBe(true);
    }
    const names = new Set([...bosses.map((b) => b.name), ...PLANNED_SOURCES, QUEST_SOURCE]);
    for (const d of Object.values(ITEMS)) if (d.unique && !d.bundleOf) expect(names.has(d.uniqueSource ?? ''), `${d.id} source ${d.uniqueSource}`).toBe(true);
  });
  it('derives tier and skill from what an item asks for', () => {
    expect(itemTier(ITEMS.logs)).toBe('none');
    expect(itemSkill(ITEMS.logs)).toBe('none');
    const gear = Object.values(ITEMS).find((d) => d.equip?.reqs && Object.keys(d.equip.reqs).length)!;
    expect(itemTier(gear)).toMatch(/^t[1-9]$/);
    expect(itemSkill(gear)).not.toBe('none');
    expect(itemLevel(gear)).toBeGreaterThan(0);
  });
});

describe('codex view', () => {
  const all = [
    e('rat', { region: 'b', level: 3, order: 1, facets: { family: 'vermin' }, foundAt: 2 }),
    e('wolf', { region: 'a', level: 12, order: 0, facets: { family: 'beast' }, foundAt: 1 }),
    e('hare', { region: 'a', level: 2, order: 1, facets: { family: 'beast' }, seen: false }),
  ];
  it('shows the area you are in by default, one page per area', () => {
    const v = applyCodex(all, defaultCodexState(), order, 'a');
    expect(v.groups.map((g) => [g.region, g.entries.map((x) => x.id)])).toEqual([['all', ['wolf', 'hare']]]); // one page, no region headings
    expect(applyCodex(all, { ...defaultCodexState(), region: 'b' }, order, 'a').groups[0].entries.map((x) => x.id)).toEqual(['rat']);
    expect(applyCodex(all, defaultCodexState(), order, 'nowhere').shown).toBe(0);
  });
  it('groups by region in order, with every region shown', () => {
    const v = applyCodex(all, { ...defaultCodexState(), region: 'all' }, order);
    expect(v.groups.map((g) => [g.region, g.entries.map((x) => x.id), g.found, g.total])).toEqual([['a', ['wolf', 'hare'], 1, 2], ['b', ['rat'], 1, 1]]);
    expect([v.found, v.total]).toEqual([2, 3]);
  });
  it('filters by region, facet and found; searches only what is found', () => {
    const st = { ...defaultCodexState(), region: 'all' };
    st.facets = { family: 'beast' };
    expect(applyCodex(all, st, order).shown).toBe(2);
    st.show = 'unfound';
    expect(applyCodex(all, st, order).groups[0].entries.map((x) => x.id)).toEqual(['hare']);
    const s2 = { ...defaultCodexState(), region: 'all' };
    s2.q = 'har';
    expect(applyCodex(all, s2, order).shown).toBe(0); // an unmet creature's name is not searchable
    s2.q = 'WOL';
    expect(applyCodex(all, s2, order).shown).toBe(1);
    const s3 = { ...defaultCodexState(), region: 'b' };
    expect(applyCodex(all, s3, order).groups.flatMap((g) => g.entries.map((x) => x.id))).toEqual(['rat']);
  });
  it('sorts by level, name and recently found, as one list', () => {
    const ids = (sort: 'level' | 'name' | 'recent') => applyCodex(all, { ...defaultCodexState(), region: 'all', sort }, order).groups.flatMap((g) => g.entries.map((x) => x.id));
    expect(ids('level')).toEqual(['hare', 'rat', 'wolf']);
    expect(ids('name')).toEqual(['rat', 'wolf', 'hare']);
    expect(ids('recent')).toEqual(['rat', 'wolf', 'hare']);
  });
});

describe('codex state', () => {
  it('survives a refresh: it is saved, reloaded and cleaned', () => {
    const mem = new Map<string, string>();
    const store = { getItem: (k: string) => mem.get(k) ?? null, setItem: (k: string, v: string) => { mem.set(k, v); } };
    const st = defaultCodexState();
    Object.assign(st, { region: 'b', sort: 'level', show: 'found', q: 'rat', filters: true });
    st.facets.family = 'vermin';
    saveCodexState(store, 'bestiary', st);
    expect(loadCodexState(store, 'bestiary')).toEqual(st);
    expect(cleanCodexState({ sort: 'bogus', show: 7, filters: 'yes', facets: { x: 3, y: 'z' } })).toEqual({ ...defaultCodexState(), facets: { y: 'z' } });
    mem.set('hollowmere.codex.bad', '{not json');
    expect(loadCodexState(store, 'bad')).toEqual(defaultCodexState());
  });
});
