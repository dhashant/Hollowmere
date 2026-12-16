import { ITEMS, item, type ToolKind } from '../data/items';
import { NPCS } from '../data/npcs';
import { COOKING, OBJECTS, type ResourceDef } from '../data/objects';
import { QUESTS } from '../data/quests';
import { RECIPES, type Recipe } from '../data/recipes';
import { SKILL_UNLOCKS, type Unlock } from '../data/unlocks';
import type { Game } from './game';
import { SKILL_NAMES, type Skill } from './skills';

/*
 * The skill guides' list of everything a skill does today, worked out from the content data so it
 * never drifts: recipes with their ingredients, tools, workstation and quest; what each gathering
 * spot yields and the tool it needs; agility shortcuts; stalls and pockets to pick. Also each
 * item's "Used in" line.
 */

export interface GuideRow {
  level: number;
  /** Icon key of what you get. */
  icon: string;
  name: string;
  /** Ingredients, tools and the place it's done, as short plain phrases. */
  needs: string[];
  /** A quest still to finish before this is open (its name), if any. */
  gate?: string;
}

const TOOL_NAME: Record<ToolKind, string> = {
  axe: 'an axe', pickaxe: 'a pickaxe', net: 'a small net', rod: 'a fishing rod', flyrod: 'a fly-fishing rod', pot: 'a lobster pot', snare: 'a hunter’s snare',
};

/** Workstations, and the quest that opens each (if any). */
const STATION: Record<NonNullable<Recipe['station']>, { name: string; quest?: string }> = {
  furnace: { name: 'at a furnace' },
  anvil: { name: 'at an anvil' },
  tanning_rack: { name: 'at a tanning rack' },
  windmill: { name: "at Bess's windmill", quest: 'flour_power' },
  candle_bench: { name: "at Corra's candle bench", quest: 'wick_and_wax' },
};

const done = (g: Game, q: string) => g.questStage(q) >= (QUESTS[q]?.completeStage ?? 100);

/** A recipe the guides may show: one needing a keepsake tool (Hesper's mould) shows only while you have it. */
function shown(g: Game, r: Recipe) {
  return !r.tool || ITEMS[r.tool]?.tradeable !== false || g.owned(r.tool) > 0;
}

/** The quest still to finish before a recipe is open (its own, or its workstation's), if any. */
function gateOf(g: Game, r: Recipe): string | undefined {
  return [r.quest, r.station && STATION[r.station].quest].find((q): q is string => !!q && !done(g, q));
}

function recipeRow(g: Game, r: Recipe): GuideRow {
  const st = r.station && STATION[r.station];
  const gateQuest = gateOf(g, r);
  // Until its quest is done, a recipe keeps its ingredients to itself: working them out can be
  // the quest's puzzle (which wax and wick burn which colour).
  const needs = gateQuest ? [] : Object.entries(r.inputs).map(([id, n]) => `${n} × ${item(id).name}`);
  if (r.tool && !gateQuest) needs.push(`${item(r.tool).name} (kept)`);
  if (st) needs.push(st.name);
  else if (!gateQuest) needs.push('use one on the other');
  if (!needs.length) needs.push('taught by a quest');
  return {
    level: r.level, icon: item(r.output).icon, name: `${r.qty > 1 ? `${r.qty} × ` : ''}${item(r.output).name}`,
    needs, gate: gateQuest ? QUESTS[gateQuest].name : undefined,
  };
}

function resourceRows(s: Skill): GuideRow[] {
  const rows = new Map<string, GuideRow>();
  for (const o of Object.values(OBJECTS)) {
    if (o.secret) continue;
    const methods: [string, ResourceDef | undefined][] = [[o.actions[0], o.resource], ...Object.entries(o.methods ?? {})];
    for (const [, res] of methods) {
      if (!res || res.skill !== s) continue;
      for (const y of res.yields) {
        if (ITEMS[y.item]?.tradeable === false) continue;
        const key = `${y.item}|${res.tool}|${res.bait ?? ''}`;
        const prev = rows.get(key);
        if (prev) { if (!prev.needs.includes(o.name)) prev.needs.push(o.name); continue; }
        const needs: string[] = [];
        if (res.tool !== 'none') needs.push(TOOL_NAME[res.tool]);
        if (res.bait) needs.push(`${item(res.bait).name} (used up)`);
        needs.push(o.name);
        rows.set(key, { level: y.level, icon: item(y.item).icon, name: item(y.item).name, needs });
      }
    }
  }
  return [...rows.values()];
}

/** Everything a skill can do in the game today, lowest level first. */
export function skillRows(g: Game, s: Skill): GuideRow[] {
  const rows: GuideRow[] = [];
  for (const r of RECIPES) if (r.skill === s && shown(g, r)) rows.push(recipeRow(g, r));
  if (s === 'cooking') {
    for (const c of COOKING) rows.push({ level: c.level, icon: item(c.cooked).icon, name: item(c.cooked).name, needs: [item(c.raw).name, 'on a cooking range'] });
  }
  rows.push(...resourceRows(s));
  if (s === 'agility') {
    for (const o of Object.values(OBJECTS)) if (o.agility) rows.push({ level: o.agility.level, icon: 'skill:agility', name: o.name, needs: [o.actions[0]] });
  }
  if (s === 'thieving') {
    for (const o of Object.values(OBJECTS)) if (o.stall) rows.push({ level: o.stall.level, icon: 'coins', name: o.name, needs: ['Steal-from'] });
    for (const n of Object.values(NPCS)) if (n.thieving) rows.push({ level: n.thieving.level, icon: 'coins', name: n.name, needs: ['Pickpocket'] });
  }
  // the same thing twice (two stalls of a kind, an NPC on two maps) shows once
  const seen = new Set<string>();
  return rows.filter((r) => {
    const k = `${r.level}|${r.name}|${r.needs.join()}`;
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  })
    .sort((a, b) => a.level - b.level || a.name.localeCompare(b.name));
}

/** One line of a skill guide: an unlock, with the details of what's in the game for it today. */
export interface GuideEntry {
  level: number;
  icon?: string;
  text: string;
  /** What it takes, one line per thing made or gathered (named when there are several). */
  details: { name?: string; needs: string[] }[];
  /** A quest still to finish first, if any. */
  gate?: string;
  /** From the hand-written unlocks: still to come where the game has no content for it yet. */
  unlock?: Unlock;
}

const base = (name: string) => name.toLowerCase().replace(/^(raw|cooked|\d+ ×) /, '').replace(/s$/, '');

/**
 * The skill guide's one list: each hand-written unlock, with the rows from the data that belong to
 * it (same level, and the unlock names the thing) written under it. Rows no unlock names get a
 * line of their own at their level.
 */
export function guideEntries(g: Game, s: Skill): GuideEntry[] {
  const unlocks = SKILL_UNLOCKS[s];
  const entries: GuideEntry[] = unlocks.map((u) => ({ level: u.level, icon: u.icon, text: u.text, details: [], unlock: u }));
  for (const r of skillRows(g, s)) {
    const name = base(r.name);
    const same = entries.filter((e) => e.unlock && e.level === r.level);
    const home = same.find((e) => base(e.text) === name) ?? same.find((e) => e.text.toLowerCase().includes(name));
    if (home) {
      home.details.push({ name: r.name, needs: r.needs });
      home.gate ??= r.gate;
      home.icon ??= r.icon;
    } else entries.push({ level: r.level, icon: r.icon, text: r.name, details: [{ needs: r.needs }], gate: r.gate });
  }
  // one detail line under an unlock needs no name of its own
  for (const e of entries) if (e.details.length === 1) delete e.details[0].name;
  return entries.sort((a, b) => a.level - b.level);
}

/** What an item goes into: recipes that use it up or need it as a tool, and cooking. */
export function usedIn(g: Game, id: string): string[] {
  const out: string[] = [];
  for (const r of RECIPES) {
    if (!(id in r.inputs) && r.tool !== id) continue;
    if (!shown(g, r) || gateOf(g, r)) continue;
    const line = `${item(r.output).name} (${SKILL_NAMES[r.skill]} ${r.level})`;
    if (!out.includes(line)) out.push(line);
  }
  for (const c of COOKING) if (c.raw === id) out.push(`${item(c.cooked).name} (Cooking ${c.level})`);
  const tool = ITEMS[id]?.tool?.kind;
  if (tool) for (const o of Object.values(OBJECTS)) {
    const resources = [o.resource, ...Object.values(o.methods ?? {})];
    if (resources.some((r) => r?.tool === tool)) {
      const skill = resources.find((r) => r?.tool === tool)!.skill;
      const line = `${o.name} (${SKILL_NAMES[skill]})`;
      if (!out.includes(line)) out.push(line);
    }
  }
  for (const q of Object.values(QUESTS)) for (const [stage, task] of Object.entries(q.tasks ?? {})) {
    if (task.kind !== 'bring' || !(id in task.items)) continue;
    if (g.questStage(q.id) >= Number(stage)) {
      const line = `${q.name} quest`;
      if (!out.includes(line)) out.push(line);
    }
  }
  return out;
}
