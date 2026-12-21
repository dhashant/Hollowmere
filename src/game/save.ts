import { QUESTS } from '../data/quests';
import { GRAVESTONE_TICKS, HOME_TP_COOLDOWN, SAVE_KEY, SAVE_VERSION } from '../core/constants';
import { EQUIP_SLOTS, ITEMS, type EquipSlot } from '../data/items';
import { LORE } from '../data/lore';
import { BLESSING, SPELL } from '../data/magic';
import { OBJECTS } from '../data/objects';
import { SHOPS } from '../data/shops';
import { SLAY_TASK } from '../data/slaying';
import type { Game } from './game';
import { emptyInventory, type Stack } from './inventory';
import { EAST_OX, MAINLAND_H, MAINLAND_LAYOUT, MAINLAND_W, OLD_EAST_FROM, TOWN_OY } from '../data/regions/mainland/map/layout';
import { sellable } from './shop';
import { SKILLS, xpForLevel, type Skill } from './skills';
import { DAMAGE_TYPES, type Affinity } from './combat';
import { PATH_IDS, SHARDS, type Path } from '../data/shards';
import { NPCS } from '../data/npcs';
import type { BestiaryEntry } from './entities';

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
    /** Faction standing and the ore box (added in Phase 1, S15). */
    standing?: Record<string, number>;
    oreBox?: Record<string, number>;
    /** Weapon-art energy (S16d); full in older saves. */
    special?: number;
    /** The Path chosen at each Shard, and the kills since a Shard set piece last dropped (S17). */
    paths?: Record<string, string>;
    shardMisses?: Record<string, number>;
    /** Lore journal pieces found (added in Phase 1, S9). */
    lore?: string[];
    /** The Slaying contract (added in Phase 1, S10). */
    slayTask?: { task: string; left: number; total: number } | null;
    appearance: Record<string, unknown>;
    ammoQty?: number;
    spell?: string | null;
    devPoints?: number;
    blessings?: string[];
    /** Item ids marked as junk (added in Phase 1). */
    junk?: string[];
    /** Favourite blessings (added in Phase 1, S2). */
    favBlessings?: string[];
    /** World-map fog per map, 4 cells to a hex digit (added in Phase 1, S7; older saves start fogged). */
    explored?: Record<string, string>;
    /** Tick from which the home teleport is ready again (S8). */
    homeTpAt?: number;
    bestiary?: Record<string, BestiaryEntry>;
    seenItems?: string[];
    toldItems?: string[];
    wornItems?: string[];
    itemSources?: Record<string, string[]>;
    usedItems?: string[];
    collectionLog?: Record<string, number>;
    bossWarnings?: string[];
  };
  /** What each shop holds, by shop id then item id (added in Phase 1). */
  shops?: Record<string, Record<string, number>>;
  /** Id of the map the player is on (added in Phase 1, S3; older saves are on Saltmarrow). */
  map?: string;
  /**
   * Version of the mainland's layout (added after S8). Saves without it are from the first,
   * 176 × 128 mainland, whose towns now stand TOWN_OY rows further south. Layout 2 saves predate
   * the River Road (S11a), which moved everything east of Gull Water EAST_OX columns east.
   */
  layout?: number;
  /** `map` was added in S3; older gravestones are on Saltmarrow. */
  gravestone?: { x: number; y: number; items: Stack[]; ticksLeft: number; map?: string };
}

/** Upgrades older save formats. Add a case per version bump. */
function migrate(data: SaveData): SaveData {
  // v1 is the first format.
  if ((data.layout ?? 1) < MAINLAND_LAYOUT) moveMainland(data);
  return data;
}

/** Mainland width and height in fog cells (8-tile cells) at layouts 1 (176 × 128) and 2 (288 × 240). */
const FOG_1 = { w: 22, h: 16 }, FOG_2 = { w: 36, h: 30 };

/** Moves a save onto the current mainland, one layout step at a time (layout 1 → 2 → 3). */
export function moveMainland(data: SaveData) {
  const from = data.layout ?? 1;
  if (from < 2) moveLayout2(data);
  if (from < 3) moveLayout3(data);
  data.layout = MAINLAND_LAYOUT;
}

/** The fog cells of a save's mainland, as a grid `w` cells wide (null without any). */
function fogCells(data: SaveData, w: number, h: number): Uint8Array | null {
  const hex = data.player.explored?.mainland;
  if (typeof hex !== 'string') return null;
  const all = unpackExplored({ mainland: hex }).mainland;
  if (!all) return null;
  const cells = new Uint8Array(w * h);
  cells.set(all.subarray(0, w * h));
  return cells;
}
function setFog(data: SaveData, cells: Uint8Array) {
  data.player.explored = { ...data.player.explored, mainland: packExplored({ mainland: cells }).mainland };
}

/**
 * Layout 1 → 2: from the first mainland onto the bigger one. The player and a mainland gravestone
 * shift TOWN_OY rows south, and the fog cells shift with them.
 */
function moveLayout2(data: SaveData) {
  const sp = data.player;
  if (data.map === 'mainland' && typeof sp.y === 'number') sp.y += TOWN_OY;
  if (data.gravestone?.map === 'mainland' && typeof data.gravestone.y === 'number') data.gravestone.y += TOWN_OY;
  const old = fogCells(data, FOG_1.w, FOG_1.h);
  if (!old) return;
  const dy = TOWN_OY / 8, cells = new Uint8Array(FOG_2.w * FOG_2.h);
  for (let cy = 0; cy < FOG_1.h; cy++) for (let cx = 0; cx < FOG_1.w; cx++) if (old[cy * FOG_1.w + cx]) cells[(cy + dy) * FOG_2.w + cx] = 1;
  setFog(data, cells);
}

/**
 * Layout 2 → 3 (S11a): the land beyond Gull Water moved EAST_OX columns east, so the River Road
 * country fits between the towns. Anyone (and any gravestone) east of Gull Water moves with it;
 * Gullwind stays put. Fog east of the inlet moves EAST_OX / 8 cells; the cell column holding the
 * inlet is kept on both sides. Lamp Roads' lit-lamp bits make room for the two new lamps.
 */
function moveLayout3(data: SaveData) {
  const sp = data.player;
  if (data.map === 'mainland' && typeof sp.x === 'number' && sp.x >= OLD_EAST_FROM) sp.x += EAST_OX;
  const gs = data.gravestone;
  if (gs?.map === 'mainland' && typeof gs.x === 'number' && gs.x >= OLD_EAST_FROM) gs.x += EAST_OX;
  const lamps = sp.questVars?.lamp_roads?.lamps;
  if (typeof lamps === 'number') sp.questVars.lamp_roads.lamps = (lamps & 0b1111) | ((lamps >> 4) << 6);
  const old = fogCells(data, FOG_2.w, FOG_2.h);
  if (!old) return;
  const w = Math.ceil(MAINLAND_W / 8), dx = EAST_OX / 8, split = Math.floor(OLD_EAST_FROM / 8);
  const cells = new Uint8Array(w * Math.ceil(MAINLAND_H / 8));
  for (let cy = 0; cy < FOG_2.h; cy++) for (let cx = 0; cx < FOG_2.w; cx++) {
    if (!old[cy * FOG_2.w + cx]) continue;
    if (cx <= split) cells[cy * w + cx] = 1;
    if (cx >= split) cells[cy * w + cx + dx] = 1;
  }
  setFog(data, cells);
}

export function serialize(g: Game): SaveData {
  const p = g.player;
  const gs = g.gravestoneAt;
  return {
    version: SAVE_VERSION,
    layout: MAINLAND_LAYOUT,
    savedAt: Date.now(),
    tick: g.tickCount,
    map: g.map.id,
    player: {
      name: p.name, x: p.x, y: p.y, hp: p.curHp, xp: { ...p.xp },
      inventory: p.inventory.map((s) => (s ? { ...s } : null)),
      equipment: { ...p.equipment }, bank: p.bank.map((s) => ({ ...s })),
      style: p.style, autoRetaliate: p.autoRetaliate, running: p.running, runEnergy: p.runEnergy,
      quests: { ...p.quests }, trackedQuests: [...p.trackedQuests], questVars: structuredClone(p.questVars), flags: { ...p.flags }, standing: { ...p.standing }, special: p.special, paths: { ...p.paths }, shardMisses: { ...p.shardMisses }, oreBox: { ...p.oreBox }, lore: [...p.lore], explored: packExplored(p.explored),
      appearance: { ...p.appearance },
      ammoQty: p.ammoQty, spell: p.spell, devPoints: p.devPoints, blessings: [...p.blessings],
      junk: [...p.junk], favBlessings: [...p.favBlessings], homeTpAt: p.homeTpAt, slayTask: p.slayTask ? { ...p.slayTask } : null,
      bestiary: structuredClone(p.bestiary), seenItems: [...p.seenItems], toldItems: [...p.toldItems], wornItems: [...p.wornItems],
      itemSources: structuredClone(p.itemSources), usedItems: [...p.usedItems], collectionLog: { ...p.collectionLog }, bossWarnings: [...p.bossWarnings],
    },
    shops: structuredClone(g.shopStock),
    gravestone: gs ? { x: gs.obj.x, y: gs.obj.y, items: gs.obj.items ?? [], ticksLeft: (gs.obj.expiresAt ?? 0) - g.tickCount, map: gs.area.map.id } : undefined,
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

function cleanIds(raw: unknown): string[] {
  return Array.isArray(raw) ? [...new Set(raw.filter((id): id is string => typeof id === 'string' && !!ITEMS[id]))] : [];
}

function cleanBestiary(raw: unknown): Record<string, BestiaryEntry> {
  const out: Record<string, BestiaryEntry> = {};
  if (!raw || typeof raw !== 'object') return out;
  for (const [id, value] of Object.entries(raw as Record<string, unknown>)) {
    if (!NPCS[id]?.combat || !value || typeof value !== 'object') continue;
    const entry = value as Partial<BestiaryEntry>;
    const isAffinity = (v: unknown): v is Affinity =>
      typeof v === 'string' && ([...DAMAGE_TYPES, 'gale', 'tide', 'stone', 'ember'] as string[]).includes(v);
    out[id] = {
      kills: num(entry.kills, 0, 0, 1_000_000),
      tried: Array.isArray(entry.tried) ? [...new Set(entry.tried.filter(isAffinity))] : [],
      drops: cleanIds(entry.drops),
      ...(isAffinity(entry.weakness) ? { weakness: entry.weakness } : {}),
      ...(isAffinity(entry.resist) ? { resist: entry.resist } : {}),
    };
  }
  return out;
}

function cleanItemSources(raw: unknown): Record<string, string[]> {
  const out: Record<string, string[]> = {};
  if (!raw || typeof raw !== 'object') return out;
  for (const [id, value] of Object.entries(raw as Record<string, unknown>)) {
    if (!ITEMS[id] || !Array.isArray(value)) continue;
    out[id] = [...new Set(value.filter((source): source is string => typeof source === 'string').map((source) => source.slice(0, 120)))].slice(0, 20);
  }
  return out;
}

function cleanCollectionLog(raw: unknown): Record<string, number> {
  const out: Record<string, number> = {};
  if (!raw || typeof raw !== 'object') return out;
  for (const [id, value] of Object.entries(raw as Record<string, unknown>)) {
    if (ITEMS[id]?.unique && typeof value === 'number' && Number.isFinite(value)) out[id] = Math.min(1_000_000, Math.max(0, Math.floor(value)));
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
  p.standing = { ...sp.standing };
  p.oreBox = { ...sp.oreBox };
  p.paths = {};
  for (const [k, v] of Object.entries(sp.paths ?? {})) if (SHARDS[+k] && (PATH_IDS as string[]).includes(v)) p.paths[+k] = v as Path;
  p.shardMisses = {};
  for (const [k, v] of Object.entries(sp.shardMisses ?? {})) if (SHARDS[+k] && Number.isFinite(v) && v >= 0) p.shardMisses[+k] = Math.floor(v);
  p.special = typeof sp.special === 'number' ? Math.max(0, Math.min(100, sp.special)) : 100;
  p.lore = Array.isArray(sp.lore) ? sp.lore.filter((id, i, a) => typeof id === 'string' && Object.hasOwn(LORE, id) && a.indexOf(id) === i) : [];
  p.explored = unpackExplored(sp.explored);
  const st = sp.slayTask;
  p.slayTask = st && typeof st.task === 'string' && Object.hasOwn(SLAY_TASK, st.task)
    ? { task: st.task, total: num(st.total, 1, 1, 999), left: Math.min(num(st.total, 1, 1, 999), num(st.left, 0, 0, 999)) } : null;
  p.homeTpAt = num(sp.homeTpAt, 0, 0, g.tickCount + HOME_TP_COOLDOWN);
  p.bestiary = cleanBestiary(sp.bestiary);
  p.seenItems = cleanIds(sp.seenItems);
  p.toldItems = cleanIds(sp.toldItems);
  p.wornItems = cleanIds(sp.wornItems);
  p.itemSources = cleanItemSources(sp.itemSources);
  p.usedItems = cleanIds(sp.usedItems);
  p.collectionLog = cleanCollectionLog(sp.collectionLog);
  p.bossWarnings = Array.isArray(sp.bossWarnings) ? [...new Set(sp.bossWarnings.filter((id): id is string => typeof id === 'string' && !!NPCS[id]?.boss))] : [];
  // Only a look the player chose is restored (there is no character creator yet), so older saves
  // pick up art-style changes to the default look.
  if (sp.appearance && sp.appearance.custom === true && typeof sp.appearance.hairStyle === 'string') Object.assign(p.appearance, sp.appearance);
  // The map the player was on: unknown ids (and saves from before S3) mean the home map.
  const mapId = typeof data.map === 'string' && g.areaFor(data.map) ? data.map : g.homeMap;
  const here = g.areaFor(mapId)!;
  const x = num(sp.x, -1, -1, 100_000), y = num(sp.y, -1, -1, 100_000);
  if (here.world.walkable(x, y)) g.enterMap(mapId, x, y);
  else if (here.world.objectAt(x, y)?.def.blocks || (mapId === 'mainland' && ['w', 'h', '#'].includes(here.world.tile(x, y)))) {
    const near = here.world.nearestFree(x, y);
    if (here.world.walkable(near.x, near.y)) g.enterMap(mapId, near.x, near.y);
    else { const home = g.areaFor(g.homeMap)!; g.enterMap(g.homeMap, home.map.respawn.x, home.map.respawn.y); }
  }
  else { const home = g.areaFor(g.homeMap)!; g.enterMap(g.homeMap, home.map.respawn.x, home.map.respawn.y); }
  p.curHp = num(sp.hp, p.maxHp, 1, p.maxHp);
  if (data.gravestone && data.gravestone.ticksLeft > 0) {
    const gs = data.gravestone;
    const area = (typeof gs.map === 'string' && g.areaFor(gs.map)) || g.areaFor(g.homeMap)!;
    const at = area.world.nearestFree(num(gs.x, 0, 0, area.world.width - 1), num(gs.y, 0, 0, area.world.height - 1));
    const def = OBJECTS.gravestone;
    area.world.objects.set(area.world.key(at.x, at.y), {
      x: at.x, y: at.y, def, base: def, restoreAt: 0,
      items: (Array.isArray(gs.items) ? gs.items : []).map(validStack).filter((s): s is Stack => !!s), expiresAt: g.tickCount + num(gs.ticksLeft, 1, 1, GRAVESTONE_TICKS),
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

export type SaveSlot = { status: 'empty' | 'invalid' | 'unavailable' } | { status: 'saved'; data: SaveData };

/** Distinguish an empty slot from a damaged save or inaccessible storage before replacing it. */
export function readSaveSlot(slot = 0): SaveSlot {
  let raw: string | null;
  try {
    raw = localStorage.getItem(`${SAVE_KEY}.${slot}`);
  } catch {
    return { status: 'unavailable' };
  }
  if (raw === null) return { status: 'empty' };
  try {
    const data: unknown = JSON.parse(raw);
    return isSaveData(data) ? { status: 'saved', data } : { status: 'invalid' };
  } catch {
    return { status: 'invalid' };
  }
}

/** Fog cells (0 or 1 each) as hex, 4 cells to a digit. */
export function packExplored(ex: Record<string, Uint8Array>): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [id, cells] of Object.entries(ex)) {
    let hex = '';
    for (let i = 0; i < cells.length; i += 4) hex += ((cells[i] ? 1 : 0) | (cells[i + 1] ? 2 : 0) | (cells[i + 2] ? 4 : 0) | (cells[i + 3] ? 8 : 0)).toString(16);
    out[id] = hex;
  }
  return out;
}

/** Reads packed fog back, ignoring anything malformed. The game resizes a map's cells if they don't fit. */
export function unpackExplored(raw: unknown): Record<string, Uint8Array> {
  const out: Record<string, Uint8Array> = {};
  if (!raw || typeof raw !== 'object') return out;
  for (const [id, hex] of Object.entries(raw as Record<string, unknown>)) {
    if (typeof hex !== 'string' || !/^[0-9a-f]{0,8192}$/.test(hex)) continue;
    const cells = new Uint8Array(hex.length * 4);
    for (let i = 0; i < hex.length; i++) { const v = parseInt(hex[i], 16); for (let b = 0; b < 4; b++) cells[i * 4 + b] = (v >> b) & 1; }
    out[id] = cells;
  }
  return out;
}
