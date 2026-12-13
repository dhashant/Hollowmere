import { describe, expect, it } from 'vitest';
import { mulberry32 } from '../src/core/rng';
import { hitChance, maxHit, meleeXp, rollMelee } from '../src/game/combat';
import { add, count, emptyInventory, freeSlots, remove } from '../src/game/inventory';
import { findPath } from '../src/game/pathfinding';
import { combatLevel, levelForXp, xpForLevel, SKILLS } from '../src/game/skills';

describe('xp curve', () => {
  it('is monotonic and hits the design targets', () => {
    for (let l = 2; l <= 99; l++) expect(xpForLevel(l)).toBeGreaterThan(xpForLevel(l - 1));
    expect(xpForLevel(1)).toBe(0);
    expect(xpForLevel(10)).toBeGreaterThan(800);
    expect(xpForLevel(10)).toBeLessThan(1500);
    expect(xpForLevel(99)).toBeGreaterThan(2_500_000);
    expect(xpForLevel(99)).toBeLessThan(3_200_000);
  });
  it('round-trips level <-> xp', () => {
    for (let l = 1; l <= 99; l++) {
      expect(levelForXp(xpForLevel(l))).toBe(l);
      if (l > 1) expect(levelForXp(xpForLevel(l) - 1)).toBe(l - 1);
    }
    expect(levelForXp(1e9)).toBe(99);
  });
  it('combat level ranges from 3 to 126', () => {
    const lv = Object.fromEntries(SKILLS.map((s) => [s, 1])) as Record<(typeof SKILLS)[number], number>;
    lv.vitality = 10;
    expect(combatLevel(lv)).toBe(3);
    const max = Object.fromEntries(SKILLS.map((s) => [s, 99])) as typeof lv;
    expect(combatLevel(max)).toBe(126);
  });
});

describe('combat math', () => {
  it('hit chance is within (0,1) and favours the stronger roll', () => {
    expect(hitChance(1000, 100)).toBeGreaterThan(0.9);
    expect(hitChance(100, 1000)).toBeLessThan(0.1);
    expect(hitChance(500, 500)).toBeCloseTo(0.5, 1);
  });
  it('max hit grows with strength', () => {
    expect(maxHit(9, 0)).toBe(1);
    expect(maxHit(107, 100)).toBeGreaterThan(maxHit(50, 100));
  });
  it('rolls never exceed max hit', () => {
    const rng = mulberry32(1);
    const a = { atkLevel: 40, strLevel: 40, defLevel: 1, bonuses: { atk: 20, str: 20, def: 0 }, style: 'aggressive' as const };
    const d = { atkLevel: 1, strLevel: 1, defLevel: 1, bonuses: { atk: 0, str: 0, def: 0 } };
    const max = maxHit(40 + 3 + 8, 20);
    for (let i = 0; i < 2000; i++) expect(rollMelee(a, d, rng)).toBeLessThanOrEqual(max);
  });
  it('awards xp to the style skill', () => {
    expect(meleeXp('aggressive', 5)).toMatchObject({ strength: 20 });
    expect(meleeXp('defensive', 2)).toMatchObject({ defence: 8 });
  });
});

describe('inventory', () => {
  it('stacks stackables and fills slots for others', () => {
    const inv = emptyInventory();
    add(inv, 'coins', 50);
    add(inv, 'coins', 25);
    expect(count(inv, 'coins')).toBe(75);
    expect(freeSlots(inv)).toBe(27);
    expect(add(inv, 'logs', 30)).toBe(27);
    expect(freeSlots(inv)).toBe(0);
    expect(remove(inv, 'logs', 5)).toBe(5);
    expect(freeSlots(inv)).toBe(5);
  });
});

describe('pathfinding', () => {
  const grid = [
    '.....',
    '.###.',
    '.#...',
    '.#.#.',
    '...#.',
  ];
  const walk = (x: number, y: number) => grid[y]?.[x] === '.';
  it('finds a path around walls', () => {
    const p = findPath(walk, { x: 2, y: 2 }, [{ x: 0, y: 4 }]);
    expect(p).not.toBeNull();
    expect(p![p!.length - 1]).toEqual({ x: 0, y: 4 });
    for (const s of p!) expect(walk(s.x, s.y)).toBe(true);
  });
  it('does not cut corners diagonally', () => {
    const p = findPath(walk, { x: 0, y: 0 }, [{ x: 2, y: 2 }])!;
    let prev = { x: 0, y: 0 };
    for (const s of p) {
      if (s.x !== prev.x && s.y !== prev.y) expect(walk(s.x, prev.y) && walk(prev.x, s.y)).toBe(true);
      prev = s;
    }
  });
  it('returns null when unreachable, or the closest point with fallback', () => {
    const blocked = (x: number, y: number) => x < 3 && y < 3 && !(x === 1 && y === 1);
    expect(findPath(blocked, { x: 0, y: 0 }, [{ x: 1, y: 1 }])).toBeNull();
    const fb = findPath(blocked, { x: 0, y: 0 }, [{ x: 1, y: 1 }], { closestFallback: true, target: { x: 1, y: 1 } });
    expect(fb?.length).toBeGreaterThan(0);
  });
});

describe('UI text helpers', () => {
  it('formats numbers and stack sizes', async () => {
    const { fmt, qtyLabel } = await import('../src/ui/dom');
    expect(fmt(1234567.9)).toBe('1,234,567');
    expect(qtyLabel(99_999)).toBe('99999');
    expect(qtyLabel(100_000)).toBe('100K');
    expect(qtyLabel(12_500_000)).toBe('12M');
  });

  it('escapes HTML and strips tags', async () => {
    const { escapeHtml, stripTags } = await import('../src/ui/dom');
    expect(escapeHtml('<img src=x onerror="a()">&\'')).toBe('&#60;img src=x onerror=&#34;a()&#34;&#62;&#38;&#39;');
    expect(stripTags('You get <b>logs</b>.')).toBe('You get logs.');
  });
});
