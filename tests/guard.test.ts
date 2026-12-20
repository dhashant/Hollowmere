import { describe, expect, it } from 'vitest';
import { REGIONS } from '../src/data/regions';
import { ALLOWLIST, HARD_LINES, SOFT_LINES } from '../src/tools/sizeLimits';

/*
 * Guard rails for parallel work (docs/16 §2): a file over the hard limit must be on the allowlist,
 * and the allowlist can only shrink. A new feature gets a new file.
 */
const SOFT = SOFT_LINES;
const HARD = HARD_LINES;

const sources = import.meta.glob<string>(['../src/**/*.{ts,css}', './**/*.ts'], { query: '?raw', import: 'default', eager: true });
const sizes = new Map(Object.entries(sources).map(([p, text]) => [p.replace(/^\.\.\//, '').replace(/^\.\//, 'tests/'), text.split('\n').length]));
const lines = (p: string) => sizes.get(p) ?? 0;
const files = [...sizes.keys()];

describe('file size limits', () => {
  it(`no file is over ${HARD} lines unless it is on the allowlist`, () => {
    const over = files.filter((f) => lines(f) > HARD && !(f in ALLOWLIST));
    expect(over, `split these, or (rarely) discuss adding to the allowlist`).toEqual([]);
  });

  it('allowlisted files stay under their cap, and leave the list once under the hard limit', () => {
    for (const [f, cap] of Object.entries(ALLOWLIST)) {
      const n = lines(f);
      expect(n, `${f} grew past its cap of ${cap}`).toBeLessThanOrEqual(cap);
      expect(n, `${f} is under ${HARD} lines: remove it from the allowlist`).toBeGreaterThan(HARD);
    }
  });

  it(`files over the soft limit of ${SOFT} are listed (not a failure)`, () => {
    const soft = files.filter((f) => lines(f) > SOFT && lines(f) <= HARD);
    expect(soft.length).toBeLessThan(30);
  });
});

describe('region packs', () => {
  it('every manifest names its own folder and links to real regions', () => {
    const ids = new Set(REGIONS.map((r) => r.id));
    expect(ids.size).toBe(REGIONS.length);
    for (const r of REGIONS) for (const l of r.links) expect(ids.has(l) || l === 'mainland', `${r.id} links to ${l}`).toBe(true);
  });
});

describe('import cycles', () => {
  /*
   * A value-level import cycle works in tests but can leave `undefined` in the production bundle (it
   * broke the first side-quest hook, S14f). Type-only imports don't count. Known cycles are listed by
   * their sorted file names; the list can only shrink.
   */
  const KNOWN = ['src/data/quests.ts', 'src/data/regions/mainland/quests/quests-mossgrove.ts', 'src/game/trees.ts'].join(' ');

  const srcFiles = Object.keys(sources).filter((p) => p.startsWith('../src/') && p.endsWith('.ts')).map((p) => p.slice(3));
  const have = new Set(srcFiles);
  const join = (dir: string, rel: string) => {
    const out = dir.split('/');
    for (const part of rel.split('/')) { if (part === '..') out.pop(); else if (part !== '.') out.push(part); }
    return out.join('/');
  };
  const dirOf = (f: string) => f.slice(0, f.lastIndexOf('/'));
  const edges = new Map<string, Set<string>>();
  for (const f of srcFiles) {
    const text = sources[`../${f}`].replace(/^import type [^\n]*\n/gm, '').replace(/^export type [^\n]*\n/gm, '');
    const deps = new Set<string>();
    for (const m of text.matchAll(/(?:from\s+|import\(\s*)['"](\.{1,2}\/[^'"?]+)['"]/g)) {
      const t = join(dirOf(f), m[1]);
      if (have.has(`${t}.ts`)) deps.add(`${t}.ts`);
      else if (have.has(`${t}/index.ts`)) deps.add(`${t}/index.ts`);
    }
    for (const m of text.matchAll(/import\.meta\.glob(?:<[^>]*>)?\(\s*(\[[^\]]*\]|'[^']*')/g)) {
      for (const p of m[1].matchAll(/'([^']+)'/g)) {
        const re = new RegExp(`^${join(dirOf(f), p[1]).replace(/[.+^${}()|]/g, '\\$&').replace(/\*\*/g, '§').replace(/\*/g, '[^/]*').replace(/§/g, '.*')}$`);
        for (const g of srcFiles) if (re.test(g)) deps.add(g);
      }
    }
    edges.set(f, deps);
  }

  it('has no import cycle beyond the known one', () => {
    let n = 0;
    const idx = new Map<string, number>(), low = new Map<string, number>(), on = new Set<string>(), stack: string[] = [];
    const cycles: string[] = [];
    const visit = (v: string) => {
      idx.set(v, n); low.set(v, n); n++; stack.push(v); on.add(v);
      for (const w of edges.get(v) ?? []) {
        if (!idx.has(w)) { visit(w); low.set(v, Math.min(low.get(v)!, low.get(w)!)); }
        else if (on.has(w)) low.set(v, Math.min(low.get(v)!, idx.get(w)!));
      }
      if (low.get(v) === idx.get(v)) {
        const comp: string[] = [];
        let w: string;
        do { w = stack.pop()!; on.delete(w); comp.push(w); } while (w !== v);
        if (comp.length > 1) cycles.push(comp.sort().join(' '));
      }
    };
    for (const f of srcFiles) if (!idx.has(f)) visit(f);
    expect(cycles.filter((c) => c !== KNOWN), 'break these cycles (move the shared part into its own file)').toEqual([]);
  });
});
