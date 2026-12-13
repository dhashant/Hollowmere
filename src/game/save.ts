import { QUESTS } from '../data/quests';
import { SAVE_KEY, SAVE_VERSION } from '../core/constants';
import { EQUIP_SLOTS, ITEMS, type EquipSlot } from '../data/items';
import { BLESSING, SPELL } from '../data/magic';
import { OBJECTS } from '../data/objects';
import { SHOPS } from '../data/shops';
import type { Game } from './game';
import { emptyInventory, type Stack } from './inventory';
import { sellable } from './shop';
import { SKILLS, xpForLevel, type Skill } from './skills';

export interface SaveData {
  version: number;
  savedAt: number;
  tick: number;
  player: {
    name: string;
    x: number; y: number;
    hp: number;
    xp: Record<string, number>;
    inventory: (Stack | null)[];
    equipment: Partial<Record<EquipSlot, string>>;
    bank: Stack[];
    style: string;
    autoRetaliate: boolean;
    running: boolean;
    runEnergy: number;
    quests: Record<string, number>;
    trackedQuests?: string[];
    questVars: Record<string, Record<string, number>>;
    flags: Record<string, boolean>;
    appearance: Record<string, unknown>;
    ammoQty?: number;
    spell?: string | null;
    devPoints?: number;
    blessings?: string[];
    /** Item ids marked as junk (added in Phase 1). */
    junk?: string[];
    /** Favourite blessings (added in Phase 1, S2). */
    favBlessings?: string[];
  };
  /** What each shop holds, by shop id then item id (added in Phase 1). */
  shops?: Record<string, Record<string, number>>;
  gravestone?: { x: number; y: number; items: Stack[]; ticksLeft: number };
}

/** Upgrades older save formats. Add a case per version bump. */
function migrate(data: SaveData): SaveData {
  // v1 is the first format.
  return data;
}

export function serialize(g: Game): SaveData {
  const p = g.player;
  const gs = g.gravestone;
  return {
    version: SAVE_VERSION,
    savedAt: Date.now(),
    tick: g.tickCount,
    player: {
      name: p.name, x: p.x, y: p.y, hp: p.curHp, xp: { ...p.xp },
      inventory: p.inventory.map((s) => (s ? { ...s } : null)),
      equipment: { ...p.equipment }, bank: p.bank.map((s) => ({ ...s })),
      style: p.style, autoRetaliate: p.autoRetaliate, running: p.running, runEnergy: p.runEnergy,
      quests: { ...p.quests }, trackedQuests: [...p.trackedQuests], questVars: structuredClone(p.questVars), flags: { ...p.flags },
      appearance: { ...p.appearance },
      ammoQty: p.ammoQty, spell: p.spell, devPoints: p.devPoints, blessings: [...p.blessings],
      junk: [...p.junk], favBlessings: [...p.favBlessings],
    },
    shops: structuredClone(g.shopStock),
    gravestone: gs ? { x: gs.x, y: gs.y, items: gs.items ?? [], ticksLeft: (gs.expiresAt ?? 0) - g.tickCount } : undefined,
  };
}

/** Player names are shown in the UI: keep letters, digits, spaces, apostrophes and hyphens only. */
export function cleanName(raw: unknown): string {
  const s = typeof raw === 'string' ? raw.replace(/[^\p{L}\p{N} '-]/gu, '').trim().slice(0, 20) : '';
  return s || 'Adventurer';
}

const num = (v: unknown, fallback: number, min: number, max: number) =>
  typeof v === 'number' && Number.isFinite(v) ? Math.min(max, Math.max(min, v)) : fallback;

/** A quick shape check for data that claims to be a save (imported files, localStorage). */
export function isSaveData(d: unknown): d is SaveData {
  const p = (d as SaveData | null)?.player;
  return !!p && typeof p === 'object' && typeof p.xp === 'object' && Array.isArray(p.inventory) && Array.isArray(p.bank);
}

const validStack = (s: Stack | null): Stack | null => (s && ITEMS[s.id] && s.qty > 0 ? { id: s.id, qty: Math.floor(s.qty) } : null);

/** Shop stock from a save: known shops and items only, whole non-negative counts. Missing shops refill from normal stock. */
function cleanShops(raw: unknown): Record<string, Record<string, number>> {
  const out: Record<string, Record<string, number>> = {};
  if (!raw || typeof raw !== 'object') return out;
  for (const [shopId, held] of Object.entries(raw as Record<string, unknown>)) {
    if (!SHOPS[shopId] || !held || typeof held !== 'object') continue;
    const clean: Record<string, number> = {};
    for (const [id, n] of Object.entries(held as Record<string, unknown>)) {
      if (ITEMS[id] && typeof n === 'number' && Number.isFinite(n)) clean[id] = Math.min(1_000_000, Math.max(0, Math.floor(n)));
    }
    // Lines added to a shop since the save was written start at normal stock.
    for (const s of SHOPS[shopId].stock) if (!(s.item in clean)) clean[s.item] = s.qty;
    out[shopId] = clean;
  }
  return out;
}

export function apply(g: Game, raw: SaveData) {
  const data = migrate(raw);
  const p = g.player;
  const sp = data.player;
  g.tickCount = num(data.tick, 0, 0, Number.MAX_SAFE_INTEGER);
  p.name = cleanName(sp.name);
  for (const s of SKILLS) p.xp[s as Skill] = num(sp.xp[s], 0, 0, 200_000_000);
  if (!sp.xp.vitality) p.xp.vitality = xpForLevel(10);
  g.recalcLevels();
  p.inventory = emptyInventory();
  sp.inventory.slice(0, p.inventory.length).forEach((s, i) => {
    p.inventory[i] = validStack(s);
  });
  p.equipment = {};
  for (const slot of EQUIP_SLOTS) { const id = sp.equipment[slot]; if (id && ITEMS[id]) p.equipment[slot] = id; }
  p.ammoQty = p.equipment.ammo ? Math.max(1, Math.floor(sp.ammoQty ?? 1)) : 0;
  p.spell = sp.spell && SPELL[sp.spell] ? sp.spell : null;
  p.devPoints = Math.min(p.levels.devotion, Math.max(0, sp.devPoints ?? p.levels.devotion));
  p.blessings = (sp.blessings ?? []).filter((b) => BLESSING[b]);
  p.favBlessings = [...new Set(Array.isArray(sp.favBlessings) ? sp.favBlessings : [])].filter((b) => typeof b === 'string' && BLESSING[b]);
  p.junk = [...new Set(Array.isArray(sp.junk) ? sp.junk : [])].filter((id) => typeof id === 'string' && ITEMS[id] && sellable(ITEMS[id]));
  g.shopStock = cleanShops(data.shops);
  p.bank = sp.bank.map(validStack).filter((s): s is Stack => !!s);
  p.style = (['accurate', 'aggressive', 'defensive'].includes(sp.style) ? sp.style : 'accurate') as typeof p.style;
  p.autoRetaliate = sp.autoRetaliate !== false;
  p.running = sp.running === true;
  p.runEnergy = num(sp.runEnergy, 100, 0, 100);
  p.quests = { ...sp.quests };
  // Saves from before the tracker pin every quest in progress.
  p.trackedQuests = (sp.trackedQuests ?? Object.keys(p.quests).filter((id) => QUESTS[id] && p.quests[id] > 0 && p.quests[id] < QUESTS[id].completeStage))
    .filter((id) => QUESTS[id]);
  p.questVars = structuredClone(sp.questVars ?? {});
  p.flags = { ...sp.flags };
  // Only a look the player chose is restored (there is no character creator yet), so older saves
  // pick up art-style changes to the default look.
  if (sp.appearance && sp.appearance.custom === true && typeof sp.appearance.hairStyle === 'string') Object.assign(p.appearance, sp.appearance);
  const pos = g.world.walkable(sp.x, sp.y) ? { x: sp.x, y: sp.y } : g.map.respawn;
  g.teleport(pos.x, pos.y);
  p.curHp = num(sp.hp, p.maxHp, 1, p.maxHp);
  if (data.gravestone && data.gravestone.ticksLeft > 0) {
    const gs = data.gravestone;
    const at = g.world.nearestFree(gs.x, gs.y);
    const def = OBJECTS.gravestone;
    g.world.objects.set(g.world.key(at.x, at.y), {
      x: at.x, y: at.y, def, base: def, restoreAt: 0,
      items: gs.items.map(validStack).filter((s): s is Stack => !!s), expiresAt: g.tickCount + gs.ticksLeft,
    });
  }
  g.touch();
}

/** Write save data to a slot. Returns false if storage is full or unavailable. */
export function writeSave(data: SaveData, slot = 0): boolean {
  try {
    localStorage.setItem(`${SAVE_KEY}.${slot}`, JSON.stringify(data));
    return true;
  } catch {
    return false;
  }
}

export function saveToStorage(g: Game, slot = 0) {
  return writeSave(serialize(g), slot);
}

export function loadFromStorage(slot = 0): SaveData | null {
  try {
    const raw = localStorage.getItem(`${SAVE_KEY}.${slot}`);
    const data: unknown = raw ? JSON.parse(raw) : null;
    return isSaveData(data) ? data : null;
  } catch {
    return null;
  }
}

export function clearStorage(slot = 0) {
  localStorage.removeItem(`${SAVE_KEY}.${slot}`);
}
