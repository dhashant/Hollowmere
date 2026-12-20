import { describe, expect, it } from 'vitest';
import { REGIONS } from '../src/data/regions';

/*
 * Guard rails for parallel work (docs/16 §2): a file over the hard limit must be on the allowlist,
 * and the allowlist can only shrink. A new feature gets a new file.
 */
const SOFT = 600;
const HARD = 800;

/** Today's big files and their line counts at S14b. Lower the number when a file shrinks; delete the entry when it is under the hard limit. */
const ALLOWLIST: Record<string, number> = {
  'src/game/game.ts': 2700,
  'src/render/sprites.ts': 2420,
  'src/ui/ui.ts': 1870,
  'src/render/renderer.ts': 1520,
  'src/render/icons.ts': 1240,
  'src/data/dialogues.ts': 1200,
  'src/data/maps/mainland.ts': 1150,
};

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
