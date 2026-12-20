import { ITEMS, item } from '../../data/items';
import { LORE, LORE_SET } from '../../data/lore';
import { SPELL } from '../../data/magic';
import { affinity, type Affinity } from '../combat';
import { TYPE_NAMES } from '../../data/weapons';
import type { Npc, BestiaryEntry } from '../entities';
import type { Stack } from '../inventory';
import type { HitQuality } from './shared';
import type { Game } from '../game';

export function discoverOwnedItems(game: Game) {
  const p = game.player;
  if (!p.inventory) return;
  for (const stack of [...p.inventory, ...p.bank]) if (stack) game.markItemSeen(stack.id);
  for (const id of Object.values(p.equipment)) if (id) {
    game.markItemSeen(id);
    if (!p.wornItems.includes(id)) p.wornItems.push(id);
  }
}

export function markItemSeen(game: Game, id: string) {
  if (!ITEMS[id] || game.player.seenItems.includes(id)) return;
  game.player.seenItems.push(id);
}

export function markItemUsed(game: Game, id: string) {
  if (!ITEMS[id] || game.player.usedItems.includes(id)) return;
  game.player.usedItems.push(id);
  game.touch();
}

/** Record a source the player has encountered, or been told about, for the Commonplace Book. */
export function recordItemSource(game: Game, id: string, source: string, told = false) {
  if (!ITEMS[id]) return;
  let sources = game.player.itemSources[id];
  if (!sources) game.player.itemSources[id] = sources = [];
  if (!sources.includes(source)) sources.push(source);
  if (told && !game.player.toldItems.includes(id)) game.player.toldItems.push(id);
}

export function recordCreatureSeen(game: Game, n: Npc): BestiaryEntry | null {
  if (!n.def.combat) return null;
  let entry = game.player.bestiary[n.def.id];
  if (!entry) game.player.bestiary[n.def.id] = entry = { kills: 0, tried: [], drops: [] };
  return entry;
}

export function recordCombatAttempt(game: Game, n: Npc, types: Affinity[], quality?: HitQuality, discoveredType?: Affinity) {
  const entry = game.recordCreatureSeen(n);
  if (!entry) return;
  for (const type of types) if (!entry.tried.includes(type)) entry.tried.push(type);
  if (!quality) return;
  const key = quality === 'weak' ? 'weakness' : 'resist';
  const first = !entry[key];
  if (!entry[key]) entry[key] = discoveredType ?? types[0];
  if (first) {
    const type = discoveredType ?? types[0];
    game.message(quality === 'weak' ? `A telling ${TYPE_NAMES[type].toLowerCase()} blow!` : `It barely flinches against ${TYPE_NAMES[type].toLowerCase()}.`, quality === 'weak' ? 'quest' : 'warn');
  }
}

export function playerHitTypes(game: Game): Affinity[] {
  const types: Affinity[] = [game.hitType];
  const also = game.attackMode === 'magic' ? SPELL[game.player.spell!].element
    : game.weaponFamily === 'sling' ? 'blunt' : undefined;
  if (also && !types.includes(also)) types.push(also);
  return types;
}

export function discoveredAffinityType(game: Game, n: Npc, quality: HitQuality): Affinity {
  const target = game.npcCombatant(n);
  const bane = game.player.equipment.weapon ? item(game.player.equipment.weapon).equip?.bane : undefined;
  if (bane && n.def.sprite === bane) target.weakness = game.hitType;
  const wanted = quality === 'weak' ? target.weakness : target.resist;
  return game.playerHitTypes().find((type) => type === wanted) ?? game.hitType;
}

export function playerHitQuality(game: Game, n: Npc): HitQuality | undefined {
  const target = game.npcCombatant(n);
  const bane = game.player.equipment.weapon ? item(game.player.equipment.weapon).equip?.bane : undefined;
  if (bane && n.def.sprite === bane) target.weakness = game.hitType;
  return affinity({ type: game.hitType, also: game.playerHitTypes()[1] }, target) ?? undefined;
}

export function noteNpcDrops(game: Game, n: Npc, drops: Stack[]) {
  const entry = game.recordCreatureSeen(n);
  if (entry) {
    entry.kills++;
    for (const drop of drops) if (!entry.drops.includes(drop.id)) entry.drops.push(drop.id);
  }
  for (const drop of drops) {
    game.markItemSeen(drop.id);
    game.recordItemSource(drop.id, `Dropped by ${n.def.name}`);
    if (ITEMS[drop.id].unique) game.player.collectionLog[drop.id] = (game.player.collectionLog[drop.id] ?? 0) + drop.qty;
  }
}

/** Add an old-text piece to the lore journal (once). */
export function addLore(game: Game, id: string) {
  const p = game.player;
  if (!Object.hasOwn(LORE, id) || p.lore.includes(id)) return;
  const piece = LORE[id];
  p.lore.push(id);
  const set = LORE_SET[piece.set];
  const have = p.lore.filter((l) => LORE[l]?.set === set.id).length;
  game.message(`Added to your lore journal (Quests tab, Lore): <b>${set.name}</b>, ${have} of ${set.size}.`, 'quest');
  game.touch();
}
