import { describe, expect, it } from 'vitest';
import { changeSign, compareGear } from '../src/game/gear';
import type { Skill } from '../src/game/skills';

const levels = new Proxy({} as Record<Skill, number>, { get: () => 1 });
const pick = (c: ReturnType<typeof compareGear>, key: string) => c!.changes.find((s) => s.key === key);

describe('gear comparison', () => {
  it('compares a weapon with the one in hand', () => {
    const c = compareGear({ weapon: 'bronze_sword' }, levels, 'iron_sword')!;
    expect(c.replaces).toEqual(['bronze_sword']);
    expect(pick(c, 'atk')).toMatchObject({ from: 6, to: 10 });
    expect(pick(c, 'str')).toMatchObject({ from: 5, to: 9 });
    expect(c.missing).toEqual([{ skill: 'attack', level: 10 }]);
    expect(changeSign(pick(c, 'atk')!)).toBe(1);
  });

  it('against an empty slot every bonus is a gain', () => {
    const c = compareGear({}, levels, 'bronze_platebody')!;
    expect(c.replaces).toEqual([]);
    expect(pick(c, 'def')).toMatchObject({ from: 0, to: 10 });
  });

  it('a bow counts the shield it would take off; a shield counts the bow', () => {
    const bow = compareGear({ weapon: 'bronze_sword', shield: 'wooden_shield' }, levels, 'shortbow')!;
    expect(bow.replaces).toEqual(['bronze_sword', 'wooden_shield']);
    expect(pick(bow, 'def')).toMatchObject({ from: 4, to: 0 });
    expect(changeSign(pick(bow, 'def')!)).toBe(-1);
    expect(pick(bow, 'range')).toMatchObject({ from: 1, to: 7 });
    const shield = compareGear({ weapon: 'shortbow' }, levels, 'wooden_shield')!;
    expect(shield.replaces).toEqual(['shortbow']);
  });

  it('a slower weapon is marked worse (lower delay is better)', () => {
    const c = compareGear({ weapon: 'bronze_sword' }, levels, 'bronze_pickaxe')!;
    const speed = pick(c, 'speed')!;
    expect(speed).toMatchObject({ from: 4, to: 5, lowerIsBetter: true });
    expect(changeSign(speed)).toBe(-1);
  });

  it('things that cannot be worn have no comparison', () => {
    expect(compareGear({}, levels, 'logs')).toBeNull();
  });
});
