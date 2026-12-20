import { ITEMS, item } from '../../data/items';
import { COOKING, OBJECTS, type ResourceDef } from '../../data/objects';
import { QUESTS } from '../../data/quests';
import { RECIPE, recipesAt, recipesForPair, type Recipe } from '../../data/recipes';
import type { SoundCue } from '../sound';
import type { WorldObject } from '../entities';
import { add, count, freeSlots, hasRoomFor, remove } from '../inventory';
import { SKILL_NAMES, type Skill } from '../skills';
import { burnChance } from './shared';
import type { Game } from '../game';

/** How many of a recipe the player could make right now (0 if they can't). */
export function canMake(game: Game, r: Recipe): number {
  const p = game.player;
  if (r.tool && count(p.inventory, r.tool) === 0) return 0;
  let n = Infinity;
  for (const [id, q] of Object.entries(r.inputs)) n = Math.min(n, Math.floor(count(p.inventory, id) / q));
  return n === Infinity ? 0 : n;
}

/**
 * The recipes the player knows: a quest's recipes once it's done, and recipes that need a quest
 * tool (Hesper's mould) only while they have it.
 */
export function known(game: Game, rs: Recipe[]): Recipe[] {
  return rs.filter((r) => (!r.quest || game.questStage(r.quest) >= (QUESTS[r.quest]?.completeStage ?? 100))
    && (!r.tool || ITEMS[r.tool]?.tradeable !== false || game.owned(r.tool) > 0));
}

export function openStation(game: Game, o: WorldObject) {
  const rs = game.known(recipesAt(o.def.id as Recipe['station']));
  if (o.def.id === 'anvil' && count(game.player.inventory, 'hammer') === 0) { game.message('You need a hammer to work the metal. Brann the Smith can lend you one.', 'warn'); return; }
  if (!rs.some((r) => game.craftable(r))) {
    const lowLevel = rs.find((r) => game.canMake(r) > 0);
    if (lowLevel) { game.message(`You need ${SKILL_NAMES[lowLevel.skill]} level ${Math.min(...rs.filter((r) => game.canMake(r) > 0).map((r) => r.level))} to make anything from what you have.`, 'warn'); return; }
    const need = { furnace: 'You need suitable ore and fuel to smelt a bar.', anvil: 'You need some metal bars to smith.', tanning_rack: 'You have no hides to tan.', windmill: 'You need grain to grind. Pick some in the wheat field.', candle_bench: 'You need wax and a wick. Corra sells both.' }[o.def.id];
    game.message(need ?? 'You have nothing to make here.', 'warn');
    return;
  }
  game.offerRecipes(o.def.name, rs, o);
}

/** Use one inventory item on another (knife on logs, feathers on shafts, needle on leather). */
export function useItemOnItem(game: Game, a: number, b: number) {
  const inv = game.player.inventory;
  const ia = inv[a]?.id, ib = inv[b]?.id;
  if (!ia || !ib) return;
  if (game.questHook((q) => q.onUseItem?.(game, ia, { item: ib }) || q.onUseItem?.(game, ib, { item: ia }))) return;
  const rs = game.known(recipesForPair(ia, ib));
  if (!rs.length) { game.message('Nothing interesting happens.'); return; }
  if (!rs.some((r) => game.craftable(r))) {
    const lvl = rs.filter((r) => game.canMake(r) > 0);
    game.message(lvl.length ? `You need ${SKILL_NAMES[lvl[0].skill]} level ${Math.min(...lvl.map((r) => r.level))} to make that.` : 'You are missing something to make that.', 'warn');
    return;
  }
  game.offerRecipes('What would you like to make?', rs);
}

/** Start straight away if there is only one thing to make, otherwise ask. */
export function offerRecipes(game: Game, title: string, rs: Recipe[], obj?: WorldObject) {
  // Only what you can make right now: the level, tool and materials are all in hand.
  const makeable = rs.filter((r) => game.craftable(r));
  if (makeable.length === 1 && (rs.length === 1 || obj?.def.id === 'furnace' || obj?.def.id === 'tanning_rack')) { game.startMake(makeable[0].id, obj); return; }
  game.choice = { title, recipes: makeable, obj };
  game.touch();
}

/** *Hammer Time* is done: the anvil asks how many to make. */
export const canChooseAmount = (game: Game) => game.questStage('hammer_time') >= (QUESTS.hammer_time?.completeStage ?? 100);

export function startMake(game: Game, id: string, obj?: WorldObject, amount?: number) {
  const r = RECIPE[id];
  const p = game.player;
  game.choice = null;
  if (p.levels[r.skill] < r.level) { game.message(`You need ${SKILL_NAMES[r.skill]} level ${r.level} to make that.`, 'warn'); return; }
  if (r.tool && count(p.inventory, r.tool) === 0) { game.message(`You need a ${item(r.tool).name.toLowerCase()} to make that.`, 'warn'); return; }
  if (game.canMake(r) === 0) {
    const list = Object.entries(r.inputs).map(([i, q]) => `${q > 1 ? `${q} ` : ''}${item(i).name.toLowerCase()}`).join(' and ');
    game.message(`You need ${list} to make that.`, 'warn');
    return;
  }
  p.activity = { type: 'make', recipe: id, obj, timer: 1, left: amount };
  game.touch();
}

export function bestTool(game: Game, kind: ResourceDef['tool']): number {
  const p = game.player;
  if (kind === 'none') return 1;
  let best = 0;
  const consider = (id?: string) => { const t = id ? ITEMS[id]?.tool : undefined; if (t?.kind === kind) best = Math.max(best, t.power); };
  for (const s of p.inventory) consider(s?.id);
  consider(p.equipment.weapon);
  return best;
}

export function startGather(game: Game, o: WorldObject, r: ResourceDef) {
  const p = game.player;
  const lowest = Math.min(...r.yields.map((y) => y.level));
  if (p.levels[r.skill] < lowest) {
    game.message(`You need a ${SKILL_NAMES[r.skill]} level of ${lowest} to do that.`, 'warn');
    return;
  }
  if (!game.bestTool(r.tool)) {
    const names = { axe: 'an axe', pickaxe: 'a pickaxe', net: 'a fishing net', rod: 'a fishing rod', flyrod: 'a fly rod', pot: 'a lobster pot', snare: 'a hunter’s snare', none: '' };
    game.message(`You need ${names[r.tool]} to do that.`, 'warn');
    return;
  }
  if (r.tool !== 'none') {
    const tools = [...p.inventory.map((s) => s?.id), ...Object.values(p.equipment)];
    const usedTool = tools.find((id) => id && ITEMS[id]?.tool?.kind === r.tool);
    if (usedTool) {
      game.markItemUsed(usedTool);
      game.recordItemSource(usedTool, `Used for ${SKILL_NAMES[r.skill]}`);
    }
  }
  if (r.bait) game.markItemUsed(r.bait);
  if (r.bait && count(p.inventory, r.bait) === 0) { game.message(`You don't have any ${item(r.bait).name.toLowerCase()}.`, 'warn'); return; }
  if (freeSlots(p.inventory) === 0 && count(p.inventory, 'ore_box') === 0) { game.message('Your inventory is too full.', 'warn'); return; }
  game.message(r.verb);
  p.activity = { type: 'gather', obj: o, res: r, timer: r.interval };
}

export function startCook(game: Game, o: WorldObject, raw: string) {
  game.player.activity = { type: 'cook', obj: o, raw, timer: 1 };
}

/** Cook one kind of raw food on a range, and remember it as the range's next choice. */
export function cook(game: Game, o: WorldObject, raw: string) {
  game.choice = null;
  game.lastCook = raw;
  const c = COOKING.find((x) => x.raw === raw);
  if (c && game.player.levels.cooking < c.level) { game.message(`You need a Cooking level of ${c.level} to cook that.`, 'warn'); return; }
  game.startCook(o, raw);
}

/**
 * What the player is busy doing, for the progress bar over their head: the skill, a short label,
 * and where they are in the current attempt (`period` ticks long, `timer` ticks to go).
 */
export function activityStatus(game: Game): { skill: Skill; label: string; period: number; timer: number } | null {
  const act = game.player.activity;
  if (!act) return null;
  switch (act.type) {
    case 'gather': {
      const r = act.res;
      const verbs: Partial<Record<Skill, string>> = { woodcutting: 'Chopping', mining: 'Mining', fishing: 'Fishing', foraging: 'Foraging' };
      return { skill: r.skill, label: verbs[r.skill] ?? SKILL_NAMES[r.skill], period: r.interval, timer: act.timer };
    }
    case 'cook': return { skill: 'cooking', label: 'Cooking', period: 4, timer: act.timer };
    case 'offer': return { skill: 'devotion', label: 'Offering', period: 2, timer: act.timer };
    case 'make': {
      const r = RECIPE[act.recipe];
      return { skill: r.skill, label: item(r.output).name, period: r.ticks, timer: act.timer };
    }
  }
}

export function processActivity(game: Game) {
  const p = game.player;
  const act = p.activity!;
  if (act.type === 'gather') {
    const o = act.obj;
    const r = act.res;
    if (o.def !== o.base) { p.activity = null; return; }
    if (r.tool !== 'none' && !game.bestTool(r.tool)) { game.message('You no longer have the tool for this.', 'warn'); p.activity = null; return; }
    if (act.giveBack && !count(p.inventory, 'redberries')) { game.message('You need another redberry to give back.', 'warn'); p.activity = null; return; }
    if (act.giveBack && freeSlots(p.inventory) === 0) { game.message('Your inventory is too full.', 'warn'); p.activity = null; return; }
    if (r.bait && count(p.inventory, r.bait) === 0) { game.message(`You have run out of ${item(r.bait).name.toLowerCase()}.`, 'warn'); p.activity = null; return; }
    p.face(o);
    if (--act.timer > 0) return;
    act.timer = r.interval;
    p.lastActionTick = game.tickCount;
    const lvl = p.levels[r.skill];
    const options = r.yields.filter((y) => y.level <= lvl);
    // Try the best yield first, falling back to easier ones.
    for (const y of options) {
      const t = Math.min(1, (lvl - y.level) / Math.max(1, 99 - y.level));
      const chance = (r.successLow + (r.successHigh - r.successLow) * t) * (0.9 + 0.1 * game.bestTool(r.tool));
      if (game.rng() < chance) {
        // a full pack (and no room in the ore box) ends the work: nothing is lost, nothing is paid for
        if (!game.stowOre(y.item) && add(p.inventory, y.item, 1) === 0) {
          game.message('Your inventory is too full.', 'warn'); p.activity = null; return;
        }
        if (r.bait) remove(p.inventory, r.bait, 1);
        if (act.giveBack) remove(p.inventory, 'redberries', 1);
        if (act.giveBack) {
          add(p.inventory, y.item, 1);
          game.emit({ type: 'give_back', item: y.item });
        }
        const cue: Partial<Record<Skill, SoundCue>> = { woodcutting: 'chop', mining: 'mine', fishing: 'fish', foraging: 'forage', hunting: 'forage' };
        game.sound(cue[r.skill] ?? 'gather');
        game.recordItemSource(y.item, `Gathered at ${o.base.name}`);
        const bonus = r.skill === 'hunting' && count(p.inventory, 'hunters_pouch') ? 1.25
          : r.skill === 'mining' && count(p.inventory, 'miners_lamp') ? 1.1 : 1;
        game.addXp(r.skill, y.xp * bonus);
        game.message(`You get some ${item(y.item).name.toLowerCase()}.`);
        game.emit({ type: 'gather', item: y.item });
        if (game.rng() < r.depleteChance && r.depletedAs) {
          o.def = OBJECTS[r.depletedAs];
          o.restoreAt = game.tickCount + r.respawnTicks;
          p.activity = null;
        }
        break;
      }
    }
    if (p.activity && freeSlots(p.inventory) === 0) {
      game.message('Your inventory is too full to hold any more.', 'warn');
      p.activity = null;
    }
    return;
  }
  if (act.type === 'cook') {
    p.face(act.obj);
    if (--act.timer > 0) return;
    act.timer = 4;
    p.lastActionTick = game.tickCount;
    const c = COOKING.find((c) => c.raw === act.raw)!;
    if (count(p.inventory, c.raw) === 0) { p.activity = null; return; }
    if (p.levels.cooking < c.level) { game.message(`You need Cooking level ${c.level}.`, 'warn'); p.activity = null; return; }
    remove(p.inventory, c.raw, 1);
    game.markItemUsed(c.raw);
    const lvl = p.levels.cooking;
    if (game.rng() < burnChance(c, lvl)) {
      add(p.inventory, 'burnt_food', 1);
      game.message(`You accidentally burn the ${item(c.cooked).name.toLowerCase()}.`);
    } else {
      add(p.inventory, c.cooked, 1);
      game.recordItemSource(c.cooked, `Cooked at ${act.obj.def.name}`);
      game.addXp('cooking', c.xp);
      game.message(`You cook the ${item(c.cooked).name.toLowerCase()}.`);
      game.emit({ type: 'make', item: c.cooked, qty: 1 });
    }
    game.touch();
    if (count(p.inventory, c.raw) === 0) p.activity = null;
    return;
  }
  if (act.type === 'offer') {
    if (--act.timer > 0) return;
    act.timer = 2;
    p.lastActionTick = game.tickCount;
    if (count(p.inventory, 'bones') === 0) { p.activity = null; return; }
    remove(p.inventory, 'bones', 1);
    const xp = item('bones').offerXp ?? 0;
    game.addXp('devotion', act.at === 'altar' && game.questStage('elder_stump') >= 100 ? xp * 1.5 : xp);
    game.sound('offer');
    game.message('The Lantern accepts your offering.');
    game.emit({ type: 'offer', at: act.at });
    game.touch();
    return;
  }
  if (act.type === 'make') {
    if (act.obj) p.face(act.obj);
    if (--act.timer > 0) return;
    const r = RECIPE[act.recipe];
    act.timer = r.ticks;
    p.lastActionTick = game.tickCount;
    const n = Math.min(game.canMake(r), r.batch ?? 1, act.left ?? Infinity);
    if (n <= 0) { p.activity = null; return; }
    if (act.left !== undefined) act.left -= n;
    const made = r.qty * n;
    // the ingredients come out first, so their slots count as room for what's made
    const after = p.inventory.map((s) => (s ? { ...s } : null));
    for (const [id, q] of Object.entries(r.inputs)) remove(after, id, q * n);
    if (!hasRoomFor(after, r.output, made) && freeSlots(after) === 0) {
      game.message('Your inventory is too full.', 'warn'); p.activity = null; return;
    }
    for (const [id, q] of Object.entries(r.inputs)) remove(p.inventory, id, q * n);
    for (const id of Object.keys(r.inputs)) game.markItemUsed(id);
    if (r.tool) game.markItemUsed(r.tool);
    if (r.failure && p.levels[r.skill] < r.failure.below && game.rng() < r.failure.chance) {
      game.message(`You fail to make ${r.label.toLowerCase()}.`, 'warn');
      if (game.canMake(r) === 0 || act.left === 0) p.activity = null;
      game.touch();
      return;
    }
    game.giveItem(r.output, made);
    game.recordItemSource(r.output, `Made by ${SKILL_NAMES[r.skill]}`);
    game.addXp(r.skill, r.xp * n);
    game.message(r.verb);
    game.emit({ type: 'make', item: r.output, qty: made });
    if (game.canMake(r) === 0 || act.left === 0) p.activity = null;
    game.touch();
  }
}

export function useItemOnObject(game: Game, itemId: string, o: WorldObject) {
  if (game.questHook((q) => q.onUseItem?.(game, itemId, { obj: o }))) return;
  // The mill is Bess's until Flour Power gets it turning (a hammer on it fixes the brake).
  if (o.def.id === 'windmill' && game.questStage('flour_power') < 30) { game.objectOption(o, 'Grind'); return; }
  if (o.def.id === 'range' && COOKING.some((c) => c.raw === itemId)) { game.cook(o, itemId); return; }
  if ((o.def.id === 'shrine' || o.def.id === 'altar') && itemId === 'bones') { game.player.activity = { type: 'offer', timer: 0, at: o.def.id }; return; }
  const station = o.def.id as Recipe['station'];
  const rs = game.known(recipesAt(station)).filter((r) => itemId in r.inputs || r.tool === itemId);
  if (rs.length) { game.offerRecipes(o.def.name, rs, o); return; }
  game.message('Nothing interesting happens.');
}
