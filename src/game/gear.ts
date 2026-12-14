import { type EquipSlot, item } from '../data/items';
import { DAMAGE_TYPES, type Bonuses } from './combat';
import { BILL_REACH, REACHES, TYPE_NAMES, familyOfIcon } from '../data/weapons';
import type { Skill } from './skills';

/*
 * Comparing an item with what the player is wearing, for the inventory, bank and shop: which items it
 * would replace (a bow also takes off the shield), how each stat changes, and any level it needs.
 */

export interface StatChange { key: string; label: string; from: number; to: number; /** True when a lower number is better (attack delay). */ lowerIsBetter?: boolean }
export interface GearComparison { slot: EquipSlot; replaces: string[]; changes: StatChange[]; missing: { skill: Skill; level: number }[] }

const STATS: [Exclude<keyof Bonuses, 'defT'>, string][] = [['atk', 'Attack'], ['str', 'Strength'], ['def', 'Defence'], ['rng', 'Ranged'], ['rngStr', 'Arrow power'], ['mag', 'Magic']];
const UNARMED_SPEED = 4;

/** How wearing `id` would change things, or null if it can't be worn. */
export function compareGear(equipment: Partial<Record<EquipSlot, string>>, levels: Record<Skill, number>, id: string): GearComparison | null {
  const eq = item(id).equip;
  if (!eq) return null;
  const replaces: string[] = [];
  const cur = equipment[eq.slot];
  if (cur && cur !== id) replaces.push(cur);
  // Two hands: a bow takes off the shield; a shield takes off a bow.
  if (eq.slot === 'weapon' && eq.twoHanded && equipment.shield) replaces.push(equipment.shield);
  if (eq.slot === 'shield' && equipment.weapon && item(equipment.weapon).equip?.twoHanded) replaces.push(equipment.weapon);

  const sum = (ids: string[], k: Exclude<keyof Bonuses, 'defT'>) => ids.reduce((n, i) => n + (item(i).equip?.bonuses[k] ?? 0), 0);
  const changes: StatChange[] = [];
  for (const [k, label] of STATS) {
    const from = sum(replaces, k), to = eq.bonuses[k] ?? 0;
    if (from || to) changes.push({ key: k, label, from, to });
  }
  // Defence against one type, where it moves differently from plain Defence (plate against a blunt blow).
  const defFrom = sum(replaces, 'def'), defTo = eq.bonuses.def ?? 0;
  for (const t of DAMAGE_TYPES) {
    const from = defFrom + replaces.reduce((n, i) => n + (item(i).equip?.bonuses.defT?.[t] ?? 0), 0);
    const to = defTo + (eq.bonuses.defT?.[t] ?? 0);
    if (to - from !== defTo - defFrom) changes.push({ key: `def_${t}`, label: `Defence vs ${TYPE_NAMES[t].toLowerCase()}`, from, to });
  }
  if (eq.slot === 'weapon') {
    const oldWeapon = equipment.weapon && equipment.weapon !== id ? item(equipment.weapon).equip : undefined;
    const from = oldWeapon?.speed ?? UNARMED_SPEED, to = eq.speed ?? UNARMED_SPEED;
    if (from !== to) changes.push({ key: 'speed', label: 'Attack delay', from, to, lowerIsBetter: true });
    const reach = (wid: string | undefined) => (!wid ? 1 : REACHES(familyOfIcon(item(wid).icon)) ? BILL_REACH : item(wid).equip?.range ?? 1);
    const rFrom = reach(equipment.weapon && equipment.weapon !== id ? equipment.weapon : undefined), rTo = reach(id);
    if (rFrom !== rTo) changes.push({ key: 'range', label: 'Range', from: rFrom, to: rTo });
  }
  const missing = (Object.entries(eq.reqs ?? {}) as [Skill, number][]).filter(([s, lvl]) => levels[s] < lvl).map(([skill, level]) => ({ skill, level }));
  return { slot: eq.slot, replaces, changes, missing };
}

/** +1 better, -1 worse, 0 the same. */
export function changeSign(c: StatChange): -1 | 0 | 1 {
  const d = c.to - c.from;
  if (!d) return 0;
  return (d > 0) !== !!c.lowerIsBetter ? 1 : -1;
}
