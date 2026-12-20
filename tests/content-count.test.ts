import { describe, expect, it } from 'vitest';
import { countContent } from '../src/tools/contentCount';

describe('content counter', () => {
  it('counts something for every row', () => {
    const rows = countContent();
    expect(rows.length).toBeGreaterThan(5);
    for (const r of rows) expect(r.built, r.label).toBeGreaterThan(0);
  });
});
