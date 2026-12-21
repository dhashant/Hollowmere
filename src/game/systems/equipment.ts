import { HOME_TP_COOLDOWN } from '../../core/constants';
import { foodHeal } from './shards';
import { item, type EquipSlot } from '../../data/items';
import { BLESSING, SPELL } from '../../data/magic';
import { QUESTS } from '../../data/quests';
import { add, count, hasRoomFor } from '../inventory';
import { SKILLS, SKILL_NAMES, type Skill } from '../skills';
import type { Game } from '../game';

export function equip(game: Game, slotIndex: number) {
  const p = game.player;
  const s = p.inventory[slotIndex];
  if (!s) return;
  const def = item(s.id);
  if (!def.equip) return;
  for (const [skill, lvl] of Object.entries(def.equip.reqs ?? {}) as [Skill, number][]) {
    if (p.levels[skill] < lvl) {
      game.message(`You need ${SKILL_NAMES[skill]} level ${lvl} to wear that.`, 'warn');
      return;
    }
  }
  const slot = def.equip.slot;
  const prev = p.equipment[slot];
  if (slot === 'ammo') {
    // Ammo is a stack: top up the same arrows, or swap the old stack back into the bag.
    p.inventory[slotIndex] = null;
    if (prev && prev !== s.id) add(p.inventory, prev, p.ammoQty);
    p.ammoQty = (prev === s.id ? p.ammoQty : 0) + s.qty;
    p.equipment.ammo = s.id;
    game.touch();
    return;
  }
  // Two-handed weapons (bows) and shields don't go together: wielding one takes the other off.
  const clash: EquipSlot | null =
    slot === 'weapon' && def.equip.twoHanded && p.equipment.shield ? 'shield'
    : slot === 'shield' && p.equipment.weapon && item(p.equipment.weapon).equip?.twoHanded ? 'weapon'
    : null;
  const clashId = clash ? p.equipment[clash]! : null;
  if (clashId) {
    // it needs a bag slot of its own, unless the item being equipped frees one and nothing else goes back
    const free = p.inventory.filter((x) => !x).length + (prev ? 0 : 1);
    if (free < 1) { game.message("You don't have enough inventory space to take that off.", 'warn'); return; }
  }
  p.inventory[slotIndex] = prev ? { id: prev, qty: 1 } : null;
  p.equipment[slot] = s.id;
  if (clash && clashId) {
    delete p.equipment[clash];
    add(p.inventory, clashId, 1);
    game.message(clash === 'shield' ? 'You need both hands for that, so you take off your shield.' : 'You put away your bow to hold the shield.');
  }
  if (slot === 'weapon' && p.spell) {
    // Picking up a bow or sword means you want to use it: stop casting.
    if (def.equip.range || def.equip.bonuses.str) { p.spell = null; game.message('You stop casting spells.'); }
  }
  game.touch();
}

export function unequip(game: Game, slot: EquipSlot) {
  const p = game.player;
  const id = p.equipment[slot];
  if (!id) return;
  const qty = slot === 'ammo' ? p.ammoQty : 1;
  if (!hasRoomFor(p.inventory, id, qty)) { game.message("You don't have enough inventory space.", 'warn'); return; }
  delete p.equipment[slot];
  if (slot === 'ammo') p.ammoQty = 0;
  add(p.inventory, id, qty);
  game.touch();
}

export function setSpell(game: Game, id: string | null) {
  const p = game.player;
  if (id && p.levels.magic < SPELL[id].level) { game.message(`You need Magic level ${SPELL[id].level} to cast ${SPELL[id].name}.`, 'warn'); return; }
  p.spell = p.spell === id ? null : id;
  game.message(p.spell ? `You will now cast ${SPELL[p.spell].name} when you attack.` : 'You will now fight with your weapon.');
  game.touch();
}

export function toggleBlessing(game: Game, id: string) {
  const p = game.player;
  const b = BLESSING[id];
  if (!b) { game.message('That blessing is not known.', 'warn'); return; }
  if (p.blessings.includes(id)) { p.blessings = p.blessings.filter((x) => x !== id); game.touch(); return; }
  if (b.quest && game.questStage(b.quest) < QUESTS[b.quest].completeStage) { game.message(`Complete ${QUESTS[b.quest].name} to use ${b.name}.`, 'warn'); return; }
  if (p.levels.devotion < b.level) { game.message(`You need Devotion level ${b.level} for ${b.name}.`, 'warn'); return; }
  if (p.devPoints <= 0) { game.message('You have no Devotion points left. Pray at a shrine to restore them.', 'warn'); return; }
  // One blessing per stat: a new attack/strength/defence boost replaces an older one of the same kind.
  p.blessings = p.blessings.filter((x) => !['atk', 'str', 'def', 'regen'].some((k) => k in b && k in BLESSING[x]));
  p.blessings.push(id);
  game.emit({ type: 'bless', id });
  game.touch();
}

/**
 * Lantern's Return (docs/08 system 7): home to where you respawn (Brindlewick's chapel once you've
 * been there), free, once every 20 minutes. Not in the middle of a fight.
 */
export function homeTeleport(game: Game) {
  const p = game.player, t = game.tickCount;
  if (game.travel || p.curHp <= 0) return;
  const wait = game.homeTpWait;
  if (wait > 0) {
    const m = Math.ceil((wait * 0.6) / 60);
    game.message(`The Lantern's light is still gathering. Lantern's Return is ready in ${m} minute${m === 1 ? '' : 's'}.`, 'warn');
    return;
  }
  if (t - p.lastCombatTick < 10) { game.message("You can't find the calm for it in the middle of a fight.", 'warn'); return; }
  const home = game.areaFor(game.respawnMap)!;
  p.homeTpAt = t + HOME_TP_COOLDOWN;
  game.startTravel(home.map.id, home.map.respawn.x, home.map.respawn.y, 'You close your marked hand around a light only you can see. The world folds away...');
}

/** How many times the player's glyphs (in the bag) let them cast a spell. */
export function castsLeft(game: Game, id: string): number {
  const inv = game.player.inventory;
  return Math.min(...Object.entries(SPELL[id].glyphs).map(([g, q]) => Math.floor(count(inv, g) / q)));
}

/** Add or remove a blessing from the favourites that `quickBless` toggles together. */
export function toggleFavourite(game: Game, id: string) {
  const p = game.player;
  if (!BLESSING[id]) return;
  p.favBlessings = p.favBlessings.includes(id) ? p.favBlessings.filter((x) => x !== id) : [...p.favBlessings, id];
  game.message(p.favBlessings.includes(id) ? `${BLESSING[id].name} added to your favourites.` : `${BLESSING[id].name} removed from your favourites.`);
  game.touch();
}

/** Favourites on or off in one go: off if any are active, otherwise on (those your level allows). */
export function quickBless(game: Game) {
  const p = game.player;
  if (!p.favBlessings.length) { game.message('Long-press a blessing in the Devotion tab to make it a favourite.'); return; }
  if (p.favBlessings.some((id) => p.blessings.includes(id))) {
    p.blessings = p.blessings.filter((id) => !p.favBlessings.includes(id));
    game.touch();
    return;
  }
  const usable = p.favBlessings.filter((id) => {
    const b = BLESSING[id];
    return p.levels.devotion >= b.level && (!b.quest || game.questStage(b.quest) >= QUESTS[b.quest].completeStage);
  });
  if (!usable.length) { game.message('None of your favourite blessings are unlocked yet.', 'warn'); return; }
  if (p.devPoints <= 0) { game.message('You have no Devotion points left. Pray at a shrine to restore them.', 'warn'); return; }
  for (const id of usable) game.toggleBlessing(id);
}

/** A level with active blessings applied: +5% means at least +1, so they help from level 1. */
export function blessed(game: Game, level: number, stat: 'atk' | 'str' | 'def'): number {
  const mult = game.player.blessings.reduce((m, id) => m * (BLESSING[id][stat] ?? 1), 1);
  return mult > 1 ? level + Math.max(1, Math.floor(level * (mult - 1))) : level;
}

export function eat(game: Game, slotIndex: number) {
  const p = game.player;
  const s = p.inventory[slotIndex];
  if (!s || !item(s.id).food) return;
  if (game.tickCount < p.eatCooldownUntil) return;
  const { heals, becomes } = item(s.id).food!;
  p.inventory[slotIndex] = becomes ? { id: becomes, qty: 1 } : null;
  const before = p.curHp;
  p.curHp = Math.min(p.maxHp, p.curHp + foodHeal(game, heals));
  p.eatCooldownUntil = game.tickCount + 3;
  p.attackCooldown = Math.max(p.attackCooldown, 3);
  const verb = item(s.id).food!.verb ? 'apply' : 'eat';
  game.message(`You ${verb} the ${item(s.id).name.toLowerCase()}.${p.curHp > before ? ` It heals ${p.curHp - before} hitpoints.` : ''}`);
  game.touch();
}

/** The XP a lamp would give in a skill: `perLevel` × the skill's level, at least `min`. */
export function lampXp(game: Game, itemId: string, skill: Skill): number {
  const l = item(itemId).lamp;
  return l ? Math.max(l.min, l.perLevel * game.player.levels[skill]) : 0;
}

/** Rub an XP lamp: it's used up and its XP goes to the chosen skill. */
export function rubLamp(game: Game, slotIndex: number, skill: Skill) {
  const s = game.player.inventory[slotIndex];
  if (!s || !item(s.id).lamp || !SKILLS.includes(skill)) return;
  const xp = game.lampXp(s.id, skill);
  game.player.inventory[slotIndex] = s.qty > 1 ? { id: s.id, qty: s.qty - 1 } : null;
  game.message(`The lamp flares, and you remember something you never learned: ${xp.toLocaleString('en-GB')} ${SKILL_NAMES[skill]} XP.`, 'level');
  game.addXp(skill, xp);
  game.touch();
}
