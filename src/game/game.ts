import { AUTOSAVE_TICKS, GRAVESTONE_TICKS, HOME_TP_COOLDOWN } from '../core/constants';
import { mulberry32, type Rng } from '../core/rng';
import { DIALOGUES } from '../data/dialogues';
import { bundleId, EQUIP_SLOTS, ITEMS, item, type EquipSlot } from '../data/items';
import type { MapData, MapLink, RouteStop } from '../data/maps/builder';
import { LORE, LORE_SET } from '../data/lore';
import { MAP_BUILDERS } from '../data/maps';
import { SHORTCUT_FLAG } from '../data/maps/sewers';
import { NPCS, type BossSetup, type BossType, type DropTable } from '../data/npcs';
import { BLESSING, SPELL } from '../data/magic';
import { COOKING, type CookDef, OBJECTS, type ResourceDef } from '../data/objects';
import { QUESTS } from '../data/quests';
import { RECIPE, recipesAt, recipesForPair, type Recipe } from '../data/recipes';
import { SHOPS } from '../data/shops';
import { ZERO_BONUSES, addBonuses, affinity, meleeXp, rollMagic, rollMelee, rollRanged, type Affinity, type AttackMode, type Bonuses, type Combatant, type DamageType, type Shot } from './combat';
import { AMMO_FOR, BILL_REACH, REACHES, FLAIL_PIERCE, HAMMER_STAGGER, ROD_POWER, ROD_SPEED, STAFF_PARRY, TYPE_NAMES, familyOfIcon, hitType, type WeaponFamily } from '../data/weapons';
import type { SoundCue } from './sound';
import type { ActiveDialogue, DialogueNode, DialogueOption, QuestDef, QuestEvent, QuestPlace, QuestTask } from './dialogue';
import { Npc, Player, type BestiaryEntry, type GroundItem, type Mob, type PlayerAction, type Projectile, type WorldObject } from './entities';
import { add, count, emptyInventory, freeSlots, hasRoomFor, remove, type Stack } from './inventory';
import { canStep, chebyshev, findPath, isCardinalAdjacent, neighbours4, neighbours8, type Pt } from './pathfinding';
import { SKILLS, SKILL_NAMES, combatLevel, levelForXp, xpForLevel, type Skill } from './skills';
import { slayKill } from './slaying';
import { canStartQuest } from './trees';
import { RESTOCK_TICKS, UNIQUE_RATE, chargePrice, payTotal, restock, sellable, shopBuys } from './shop';
import { World } from './world';
import { type Critter, makeCritters, tickCritters } from './critters';

export type MessageKind = 'game' | 'quest' | 'level' | 'warn' | 'npc';
export interface GameMessage { text: string; kind: MessageKind; tick: number }
/** An XP gain for the UI to show; the UI takes these off the queue as it displays them. */
export interface XpDrop { skill: Skill; amount: number }

const GROUND_ITEM_TICKS = 300;
const NPC_LEASH = 12;
/** How far away you can get before a creature gives up the chase (see `chaseRange`). */
const CHASE_RANGE = 8;
const BOSS_CHASE_RANGE = 12;
/** A struck creature calls at most this many packmates, from within this many tiles of it. */
const PACK_CALL_MAX = 2;
const PACK_CALL_RANGE = 6;
const MAX_MESSAGES = 100;
/** Sales worth at least this many coins ask for confirmation first. */
export const SELL_CONFIRM_COINS = 500;
/** Undisplayed XP drops kept at most (only reached when no UI is draining the queue, e.g. tests). */
const MAX_XP_DROPS = 50;
type HitQuality = 'weak' | 'resist';
const BOSS_TYPE_NAMES: Record<BossType, string> = {
  damage: 'damage check', technical: 'technical', gear: 'gear check', skill: 'skill check', endurance: 'endurance',
};
interface PendingHit {
  target: Npc | Player;
  dmg: number;
  at: number;
  mode: AttackMode;
  quality?: HitQuality;
  qualityType?: Affinity;
  attemptTypes?: Affinity[];
  source?: Npc;
}

/** One map's live state. Only the current map ticks; the others catch up from their timestamps on return. */
export interface Area { map: MapData; world: World; npcs: Npc[]; groundItems: GroundItem[]; critters: Critter[] }

/** How long a market stall refuses to trade after catching you stealing (2 minutes). */
export const STALL_BAN_TICKS = 200;

/** Fog of war on the world map is kept in square cells of this many tiles. */
export const FOG_CELL = 8;
/** Tiles around the player that count as seen. */
const SIGHT = 10;

/** Chance of burning food at the level it can first be cooked. */
export const BURN_START = 1 / 3;

/** Chance of burning `c` at Cooking level `lvl`: BURN_START at its level, falling to 0 at its stopBurn level. */
export function burnChance(c: CookDef, lvl: number): number {
  return lvl >= c.stopBurn ? 0 : BURN_START * (1 - (lvl - c.level) / (c.stopBurn - c.level));
}

/** How far a glyph can be thrown at a creature. */
const GLYPH_REACH = 4;

export class Game {
  readonly player = new Player(0, 0);
  /** Every map visited this session, by id. */
  private areas = new Map<string, Area>();
  private area: Area;
  /** The map the game was created with (Saltmarrow): where the player respawns. */
  readonly homeMap: string;
  /** A trip to another map, which happens on the tick `at` (the UI fades out meanwhile). */
  travel: { to: string; x: number; y: number; at: number } | null = null;
  /** Counts map changes; the UI fades back in when it changes. */
  mapSeq = 0;
  tickCount = 0;
  messages: GameMessage[] = [];
  /** Count of every message ever sent; the UI compares it to spot new ones, even once old ones scroll off. */
  messageSeq = 0;
  xpDrops: XpDrop[] = [];
  soundEvents: SoundCue[] = [];
  straightShot = false;
  dialogue: ActiveDialogue | null = null;
  bankOpen = false;
  /** Id of the open shop, or null. */
  shopOpen: string | null = null;
  /** Market stalls that caught the player stealing, by shop id: the tick their ban ends (not saved). */
  stallBans: Record<string, number> = {};
  /** What each shop holds now, by item id (created from its normal stock on first visit). */
  shopStock: Record<string, Record<string, number>> = {};
  /** Arrows and spells in flight (drawn by the renderer). */
  projectiles: Projectile[] = [];
  private pendingHits: PendingHit[] = [];
  /** A "what would you like to make?" choice for the UI to show; it clears it once shown. */
  choice: { title: string; recipes: Recipe[]; obj?: WorldObject; cook?: string[] } | null = null;
  /** The raw food last chosen at a range: Cook goes straight to it while you have some (not saved). */
  lastCook: string | null = null;
  /** Bumped whenever something the side panel shows changes. */
  uiVersion = 0;
  onSave: (() => void) | null = null;
  rng: Rng;
  /** Critters and townsfolk's chatter draw from their own numbers, so the game's stay as seeded. */
  ambientRng: Rng;
  private groundUid = 1;

  constructor(map: MapData, seed = Date.now()) {
    this.rng = mulberry32(seed);
    this.ambientRng = mulberry32(seed ^ 0x5eed);
    this.homeMap = map.id;
    this.area = this.makeArea(map);
    this.areas.set(map.id, this.area);
    const p = this.player;
    for (const s of SKILLS) p.xp[s] = 0;
    p.xp.vitality = xpForLevel(10);
    this.recalcLevels();
    p.curHp = p.maxHp;
    p.devPoints = p.levels.devotion;
    p.inventory = emptyInventory();
    this.teleport(map.playerStart.x, map.playerStart.y);
  }

  // ───────────────────────────── maps ─────────────────────────────

  get map(): MapData { return this.area.map; }
  get world(): World { return this.area.world; }
  get npcs(): Npc[] { return this.area.npcs; }
  /** The map's critters (docs/10 §4.1): scenery that moves, never saved. */
  get critters(): Critter[] { return this.area.critters; }
  get groundItems(): GroundItem[] { return this.area.groundItems; }
  set groundItems(v: GroundItem[]) { this.area.groundItems = v; }

  private makeArea(map: MapData): Area {
    const world = new World(map);
    const npcs: Npc[] = [];
    for (const s of map.spawns) {
      const def = NPCS[s.npc];
      if (!def) throw new Error(`Unknown npc ${s.npc}`);
      const n = new Npc(def, world.walkable(s.x, s.y) ? s : world.nearestFree(s.x, s.y));
      if (s.route) n.route = s.route;
      n.packId = s.packId ?? null;
      n.wanderArea = s.wanderArea ?? null;
      npcs.push(n);
    }
    return { map, world, npcs, groundItems: [], critters: makeCritters(map) };
  }

  /** A map's state, built on first visit. Null for an unknown id. */
  areaFor(id: string): Area | null {
    let a = this.areas.get(id);
    if (!a && MAP_BUILDERS[id]) { a = this.makeArea(MAP_BUILDERS[id]()); this.areas.set(id, a); }
    return a ?? null;
  }

  /** Move to another map now (no fade). The player lands on (x, y), or the nearest free tile. */
  enterMap(id: string, x: number, y: number): boolean {
    const a = this.areaFor(id);
    if (!a) return false;
    for (const n of this.npcs) if (n.target === this.player) n.target = null;
    this.cancelActions();
    this.area = a;
    this.travel = null;
    this.projectiles = [];
    this.pendingHits = [];
    let pos = a.world.walkable(x, y) ? { x, y } : a.world.nearestFree(x, y);
    if (!a.world.walkable(pos.x, pos.y)) pos = a.map.playerStart; // nowhere sensible nearby (off the map)
    this.teleport(pos.x, pos.y);
    this.syncQuestWorld();
    this.mapSeq++;
    this.touch();
    return true;
  }

  /** Start a trip to another map: it happens next tick, so the screen has time to fade out. */
  startTravel(to: string, x: number, y: number, text?: string) {
    if (this.travel) return;
    if (!this.areas.has(to) && !MAP_BUILDERS[to]) { this.message("That way doesn't lead anywhere yet.", 'warn'); return; }
    this.cancelActions();
    this.travel = { to, x, y, at: this.tickCount + 1 };
    if (text) this.message(text);
    this.touch();
  }

  /** The link of a kind on a tile of the current map, if any. */
  linkAt(x: number, y: number, kind: MapLink['kind']): MapLink | undefined {
    return this.map.links.find((l) => l.kind === kind && l.x === x && l.y === y);
  }

  // ───────────────────────────── helpers ─────────────────────────────

  message(text: string, kind: MessageKind = 'game') {
    this.messages.push({ text, kind, tick: this.tickCount });
    this.messageSeq++;
    if (this.messages.length > MAX_MESSAGES) this.messages.shift();
    if (kind === 'warn') this.sound('error');
  }

  sound(cue: SoundCue) {
    this.soundEvents.push(cue);
    if (this.soundEvents.length > 64) this.soundEvents.shift();
  }

  rngPick<T>(arr: T[]): T { return arr[Math.floor(this.rng() * arr.length)]; }
  touch() {
    this.discoverOwnedItems();
    this.uiVersion++;
  }

  private discoverOwnedItems() {
    const p = this.player;
    if (!p.inventory) return;
    for (const stack of [...p.inventory, ...p.bank]) if (stack) this.markItemSeen(stack.id);
    for (const id of Object.values(p.equipment)) if (id) {
      this.markItemSeen(id);
      if (!p.wornItems.includes(id)) p.wornItems.push(id);
    }
  }

  markItemSeen(id: string) {
    if (!ITEMS[id] || this.player.seenItems.includes(id)) return;
    this.player.seenItems.push(id);
  }

  private markItemUsed(id: string) {
    if (!ITEMS[id] || this.player.usedItems.includes(id)) return;
    this.player.usedItems.push(id);
    this.touch();
  }

  /** Record a source the player has encountered, or been told about, for the Commonplace Book. */
  recordItemSource(id: string, source: string, told = false) {
    if (!ITEMS[id]) return;
    let sources = this.player.itemSources[id];
    if (!sources) this.player.itemSources[id] = sources = [];
    if (!sources.includes(source)) sources.push(source);
    if (told && !this.player.toldItems.includes(id)) this.player.toldItems.push(id);
  }

  private recordCreatureSeen(n: Npc): BestiaryEntry | null {
    if (!n.def.combat) return null;
    let entry = this.player.bestiary[n.def.id];
    if (!entry) this.player.bestiary[n.def.id] = entry = { kills: 0, tried: [], drops: [] };
    return entry;
  }

  private recordCombatAttempt(n: Npc, types: Affinity[], quality?: HitQuality, discoveredType?: Affinity) {
    const entry = this.recordCreatureSeen(n);
    if (!entry) return;
    for (const type of types) if (!entry.tried.includes(type)) entry.tried.push(type);
    if (!quality) return;
    const key = quality === 'weak' ? 'weakness' : 'resist';
    const first = !entry[key];
    if (!entry[key]) entry[key] = discoveredType ?? types[0];
    if (first) {
      const type = discoveredType ?? types[0];
      this.message(quality === 'weak' ? `A telling ${TYPE_NAMES[type].toLowerCase()} blow!` : `It barely flinches against ${TYPE_NAMES[type].toLowerCase()}.`, quality === 'weak' ? 'quest' : 'warn');
    }
  }

  private playerHitTypes(): Affinity[] {
    const types: Affinity[] = [this.hitType];
    const also = this.attackMode === 'magic' ? SPELL[this.player.spell!].element
      : this.weaponFamily === 'sling' ? 'blunt' : undefined;
    if (also && !types.includes(also)) types.push(also);
    return types;
  }

  private discoveredAffinityType(n: Npc, quality: HitQuality): Affinity {
    const target = this.npcCombatant(n);
    const bane = this.player.equipment.weapon ? item(this.player.equipment.weapon).equip?.bane : undefined;
    if (bane && n.def.sprite === bane) target.weakness = this.hitType;
    const wanted = quality === 'weak' ? target.weakness : target.resist;
    return this.playerHitTypes().find((type) => type === wanted) ?? this.hitType;
  }

  private playerHitQuality(n: Npc): HitQuality | undefined {
    const target = this.npcCombatant(n);
    const bane = this.player.equipment.weapon ? item(this.player.equipment.weapon).equip?.bane : undefined;
    if (bane && n.def.sprite === bane) target.weakness = this.hitType;
    return affinity({ type: this.hitType, also: this.playerHitTypes()[1] }, target) ?? undefined;
  }

  private noteNpcDrops(n: Npc, drops: Stack[]) {
    const entry = this.recordCreatureSeen(n);
    if (entry) {
      entry.kills++;
      for (const drop of drops) if (!entry.drops.includes(drop.id)) entry.drops.push(drop.id);
    }
    for (const drop of drops) {
      this.markItemSeen(drop.id);
      this.recordItemSource(drop.id, `Dropped by ${n.def.name}`);
      if (ITEMS[drop.id].unique) this.player.collectionLog[drop.id] = (this.player.collectionLog[drop.id] ?? 0) + drop.qty;
    }
  }

  recalcLevels() {
    for (const s of SKILLS) this.player.levels[s] = levelForXp(this.player.xp[s]);
  }

  get combatLevel() { return combatLevel(this.player.levels); }

  addXp(skill: Skill, amount: number) {
    if (amount <= 0) return;
    const p = this.player;
    const before = p.levels[skill];
    p.xp[skill] = Math.min(200_000_000, p.xp[skill] + amount);
    p.levels[skill] = levelForXp(p.xp[skill]);
    this.xpDrops.push({ skill, amount });
    this.sound('xp');
    if (this.xpDrops.length > MAX_XP_DROPS) this.xpDrops.shift();
    if (p.levels[skill] > before) {
      this.sound('level');
      if (skill === 'vitality') p.curHp += p.levels[skill] - before;
      if (skill === 'devotion') p.devPoints += p.levels[skill] - before;
      this.message(`Congratulations, your ${SKILL_NAMES[skill]} level is now ${p.levels[skill]}!`, 'level');
    }
    this.touch();
  }

  teleport(x: number, y: number) {
    const p = this.player;
    p.x = p.px = x;
    p.y = p.py = y;
    p.path = [];
    p.action = null;
    p.activity = null;
    p.combatTarget = null;
    p.destination = null;
  }

  giveItem(id: string, qty = 1) {
    const added = add(this.player.inventory, id, qty);
    if (added < qty) this.dropGround(this.player.x, this.player.y, id, qty - added);
    this.touch();
  }

  takeItem(id: string, qty = 1) { remove(this.player.inventory, id, qty); this.touch(); }

  /** The camp sawyer turns one log into one plank, using the slot freed by the log. */
  sawPlank() {
    if (count(this.player.inventory, 'logs') < 1) { this.message('Bring a log to be sawn.', 'warn'); return; }
    if (count(this.player.inventory, 'coins') < 5) { this.message('Sawing a plank costs 5 coins.', 'warn'); return; }
    this.takeItem('logs');
    this.takeItem('coins', 5);
    this.markItemUsed('logs');
    this.giveItem('plank');
    this.recordItemSource('plank', 'Sawn at the woodcutters’ camp');
    this.message('The sawyer turns your log into a plank.');
  }

  /** How many the player owns anywhere: bag, bank and worn (including the ammo stack). */
  owned(id: string): number {
    const p = this.player;
    const worn = Object.entries(p.equipment).reduce((n, [slot, e]) => n + (e === id ? (slot === 'ammo' ? p.ammoQty : 1) : 0), 0);
    return count(p.inventory, id) + (p.bank.find((b) => b.id === id)?.qty ?? 0) + worn;
  }

  /** True if the player still owns both starter gathering tools somewhere (teachers only replace lost ones). */
  hasAnyTool() {
    return ['bronze_axe', 'small_net'].every((t) => this.owned(t) > 0);
  }

  dropGround(x: number, y: number, id: string, qty: number) {
    const ex = item(id).stackable ? this.groundItems.find((g) => g.x === x && g.y === y && g.id === id) : undefined;
    if (ex) { ex.qty += qty; ex.expiresAt = this.tickCount + GROUND_ITEM_TICKS; return; }
    if (item(id).stackable) {
      this.groundItems.push({ x, y, id, qty, expiresAt: this.tickCount + GROUND_ITEM_TICKS, uid: this.groundUid++ });
    } else {
      for (let i = 0; i < qty; i++) this.groundItems.push({ x, y, id, qty: 1, expiresAt: this.tickCount + GROUND_ITEM_TICKS, uid: this.groundUid++ });
    }
  }

  // ───────────────────────────── quests ─────────────────────────────

  questStage(id: string) { return this.player.quests[id] ?? 0; }
  setQuestStage(id: string, stage: number) {
    const p = this.player;
    const before = p.quests[id] ?? 0;
    p.quests[id] = stage;
    // Starting a quest pins it to the tracker; finishing it takes it off.
    const q = QUESTS[id];
    if (q && stage >= q.completeStage) p.trackedQuests = p.trackedQuests.filter((t) => t !== id);
    else if (before === 0 && stage > 0 && !p.trackedQuests.includes(id)) p.trackedQuests.push(id);
    this.touch();
    this.syncQuestWorld();
  }

  isTracked(id: string) { return this.player.trackedQuests.includes(id); }

  /** Pin a quest to the on-screen tracker, or unpin it. */
  toggleTrack(id: string) {
    const p = this.player;
    p.trackedQuests = this.isTracked(id) ? p.trackedQuests.filter((t) => t !== id) : [...p.trackedQuests, id];
    this.touch();
  }
  questVar(id: string, key: string) { return this.player.questVars[id]?.[key] ?? 0; }
  incQuestVar(id: string, key: string) {
    this.player.questVars[id] ??= {};
    const v = this.player.questVars[id];
    v[key] = (v[key] ?? 0) + 1;
    return v[key];
  }
  completeQuest(id: string, rewards: () => void) {
    const q = QUESTS[id];
    if (this.questStage(id) >= q.completeStage) return;
    this.setQuestStage(id, q.completeStage);
    rewards();
    this.sound('quest');
    this.message(`Quest complete: ${q.name}! (+${q.renown} Renown)`, 'quest');
  }
  /** Tell every quest about something the player did. */
  emit(ev: QuestEvent) {
    if (ev.type === 'make') this.sound('make');
    for (const q of Object.values(QUESTS)) q.onEvent?.(this, ev);
  }
  setQuestVar(id: string, key: string, v: number) {
    this.player.questVars[id] ??= {};
    this.player.questVars[id][key] = v;
  }

  /** Ask every quest's hook in turn; true as soon as one handles it. */
  private questHook(fn: (q: QuestDef) => boolean | undefined): boolean {
    for (const q of Object.values(QUESTS)) if (fn(q)) return true;
    return false;
  }

  /** An item's own action from the bag menu (`ItemDef.use`: Hum, Read...). */
  useItem(slot: number) {
    const s = this.player.inventory[slot];
    if (!s) return;
    if (!this.questHook((q) => q.onItem?.(this, s.id, slot))) this.message('Nothing interesting happens.');
  }

  /**
   * Bring the current map in line with the quests: add the quest NPCs that should be here, take
   * away the ones that shouldn't, and let each quest mark the world (lit posts, a tied sheaf).
   */
  syncQuestWorld() {
    const id = this.map.id;
    for (const q of Object.values(QUESTS)) {
      for (const qn of q.npcs ?? []) {
        if (qn.map !== id) continue;
        const here = this.npcs.find((n) => n.questNpc && n.def.id === qn.npc);
        const want = qn.when(this);
        if (want && !here) {
          const n = new Npc(NPCS[qn.npc], this.world.walkable(qn.x, qn.y) ? { x: qn.x, y: qn.y } : this.world.nearestFree(qn.x, qn.y));
          n.questNpc = true;
          this.npcs.push(n);
        } else if (!want && here) {
          this.area.npcs = this.npcs.filter((n) => n !== here);
          if (this.dialogue?.npc === here) this.endDialogue();
          if (this.player.combatTarget === here) this.player.combatTarget = null;
        }
      }
      q.onArea?.(this);
    }
  }

  /** The object of a kind on a tile of the current map, if any. */
  objAt(x: number, y: number): WorldObject | undefined { return this.world.objectAt(x, y) ?? undefined; }

  // ─── quest helpers: visit, talk and bring tasks (docs/08 system 8) ───

  /** The task at a quest's current stage, if it has one. */
  questTask(id: string): QuestTask | undefined { return QUESTS[id]?.tasks?.[this.questStage(id)]; }

  /** The parts of a quest's current task: what each is, how many you have and how many it needs. */
  taskProgress(id: string): { label: string; have: number; need: number }[] {
    const t = this.questTask(id);
    if (!t) return [];
    if (t.kind === 'visit') return t.places.map((pl) => ({ label: pl.label, have: this.questVar(id, `v_${pl.id}`) ? 1 : 0, need: 1 }));
    if (t.kind === 'talk') return t.npcs.map((n) => ({ label: NPCS[n]?.name ?? n, have: this.questVar(id, `t_${n}`) ? 1 : 0, need: 1 }));
    return Object.entries(t.items).map(([it, n]) => ({ label: item(it).name, have: Math.min(n, count(this.player.inventory, it)), need: n }));
  }

  /** Places a quest's visit task still wants you to go to. */
  placesLeft(id: string): QuestPlace[] {
    const t = this.questTask(id);
    return t?.kind === 'visit' ? t.places.filter((pl) => !this.questVar(id, `v_${pl.id}`)) : [];
  }

  /** NPCs a quest's talk task still wants you to talk to. */
  talksLeft(id: string): string[] {
    const t = this.questTask(id);
    return t?.kind === 'talk' ? t.npcs.filter((n) => !this.questVar(id, `t_${n}`)) : [];
  }

  /** Quests started and not finished. */
  private activeQuests() {
    return Object.values(QUESTS).filter((q) => { const s = this.questStage(q.id); return s > 0 && s < q.completeStage; });
  }

  /** Visit tasks: tick off any place the player has come near. */
  private checkVisits() {
    const p = this.player;
    for (const q of this.activeQuests()) {
      const t = this.questTask(q.id);
      if (t?.kind !== 'visit') continue;
      for (const pl of this.placesLeft(q.id)) {
        if ((pl.map ?? this.homeMap) !== this.map.id || chebyshev(p, pl) > (pl.r ?? 3)) continue;
        this.setQuestVar(q.id, `v_${pl.id}`, 1);
        const left = this.placesLeft(q.id).length;
        if (left === 0) { this.setQuestStage(q.id, t.next); this.message(t.done, 'quest'); break; }
        this.message(`${pl.label}: visited (${t.places.length - left}/${t.places.length}).`, 'quest');
        this.touch();
      }
    }
  }

  /** Quests whose talk task moved on during the current conversation (reported when it ends). */
  private talkedFor = new Set<string>();

  /** Talk tasks: note who the player is talking to. The stage moves on when the conversation ends. */
  private noteTalk(npcId: string) {
    for (const q of this.activeQuests()) {
      const t = this.questTask(q.id);
      if (t?.kind !== 'talk' || !t.npcs.includes(npcId) || this.questVar(q.id, `t_${npcId}`)) continue;
      this.setQuestVar(q.id, `t_${npcId}`, 1);
      this.talkedFor.add(q.id);
    }
  }

  private finishTalks() {
    for (const id of this.talkedFor) {
      const t = this.questTask(id);
      if (t?.kind !== 'talk') continue;
      const n = t.npcs.filter((npc) => this.questVar(id, `t_${npc}`)).length;
      if (n >= t.npcs.length) { this.setQuestStage(id, t.next); this.message(t.done, 'quest'); }
      else this.message(`${QUESTS[id].name}: talked to ${n}/${t.npcs.length}.`, 'quest');
    }
    this.talkedFor.clear();
  }

  /** Whether the items for a quest's bring task are all in the bag. */
  canHandIn(id: string) {
    const t = this.questTask(id);
    return t?.kind === 'bring' && Object.entries(t.items).every(([it, n]) => count(this.player.inventory, it) >= n);
  }

  /**
   * Hand over a bring task's items and move the quest on. Returns false if something is missing.
   * A final hand-in (`next` is the quest's last stage) leaves the stage alone: the dialogue then
   * calls `completeQuest`, which gives the rewards.
   */
  handIn(id: string): boolean {
    const t = this.questTask(id);
    if (t?.kind !== 'bring' || !this.canHandIn(id)) return false;
    for (const [it, n] of Object.entries(t.items)) { this.markItemUsed(it); this.takeItem(it, n); }
    if (t.next < QUESTS[id].completeStage) this.setQuestStage(id, t.next);
    if (t.done) this.message(t.done, 'quest');
    return true;
  }

  /**
   * Map markers: where to go next in each tracked quest, and where each quest you could start now
   * begins (`start`, drawn as a lighter badge). Untracked quests and finished parts show nothing.
   */
  questMarkers(): { quest: string; x: number; y: number; label: string; start?: boolean }[] {
    const out: { quest: string; x: number; y: number; label: string; start?: boolean }[] = [];
    for (const q of Object.values(QUESTS)) {
      const st = this.questStage(q.id);
      if (st >= q.completeStage) continue;
      if (st > 0 ? !this.isTracked(q.id) : !canStartQuest(this, q.id)) continue;
      // Visit and talk tasks mark every place or person still to go to, instead of the stage's marker.
      const places = this.placesLeft(q.id), people = this.talksLeft(q.id);
      if (places.length || people.length) {
        for (const pl of places) if ((pl.map ?? this.homeMap) === this.map.id) out.push({ quest: q.id, x: pl.x, y: pl.y, label: pl.label });
        for (const id of people) {
          const n = this.npcs.find((n) => n.def.id === id && !n.dead);
          if (n) out.push({ quest: q.id, x: n.x, y: n.y, label: `Talk to ${n.def.name}` });
        }
        continue;
      }
      if (!q.markers) continue;
      const key = Object.keys(q.markers).map(Number).filter((k) => k <= st).sort((a, b) => b - a)[0];
      const ms = key === undefined ? [] : [q.markers[key]].flat();
      for (const m of ms) {
        if ((m.map ?? this.homeMap) !== this.map.id || m.done?.(this)) continue;
        let { x, y } = m;
        if (m.npc) { const n = this.npcs.find((n) => n.def.id === m.npc && !n.dead); if (n) { x = n.x; y = n.y; } }
        if (x !== undefined && y !== undefined) out.push({ quest: q.id, x, y, label: m.label, start: st === 0 });
      }
    }
    // Two quests can send you to the same person for the same reason (a talk task and a quest start): show one marker.
    return out.filter((m, i) => out.findIndex((o) => o.x === m.x && o.y === m.y && o.label === m.label) === i);
  }

  // ─── exploration (the world map's fog) ───

  /** Mark the fog cells around the player as seen, on maps with fog. */
  private explore() {
    const m = this.map, p = this.player;
    if (!m.fog) return;
    const cw = Math.ceil(m.width / FOG_CELL), ch = Math.ceil(m.height / FOG_CELL);
    let cells = p.explored[m.id];
    if (cells?.length !== cw * ch) { // first visit, or a save packed to a whole number of hex digits
      const fresh = new Uint8Array(cw * ch);
      if (cells) fresh.set(cells.subarray(0, fresh.length));
      cells = p.explored[m.id] = fresh;
    }
    const cx0 = Math.max(0, Math.floor((p.x - SIGHT) / FOG_CELL)), cx1 = Math.min(cw - 1, Math.floor((p.x + SIGHT) / FOG_CELL));
    const cy0 = Math.max(0, Math.floor((p.y - SIGHT) / FOG_CELL)), cy1 = Math.min(ch - 1, Math.floor((p.y + SIGHT) / FOG_CELL));
    for (let cy = cy0; cy <= cy1; cy++) for (let cx = cx0; cx <= cx1; cx++) cells[cy * cw + cx] = 1;
  }

  /** Whether the whole of a map is charted (no fog): maps without fog, or charted by Fen. */
  charted(mapId = this.map.id) {
    return !this.areaFor(mapId)?.map.fog || !!this.player.flags[`charted_${mapId}`];
  }

  /** Whether the player has seen this tile of the current map (for the world map's fog). */
  seen(x: number, y: number) {
    if (this.charted()) return true;
    const cells = this.player.explored[this.map.id];
    const cw = Math.ceil(this.map.width / FOG_CELL);
    return !!cells?.[Math.floor(y / FOG_CELL) * cw + Math.floor(x / FOG_CELL)];
  }

  get renown() {
    return Object.values(QUESTS).reduce((n, q) => n + (this.questStage(q.id) >= q.completeStage ? q.renown : 0), 0);
  }

  // ───────────────────────────── equipment ─────────────────────────────

  get bonuses(): Bonuses {
    let b = ZERO_BONUSES;
    for (const slot of EQUIP_SLOTS) {
      const id = this.player.equipment[slot];
      if (id) b = addBonuses(b, item(id).equip?.bonuses ?? {});
    }
    return b;
  }

  /** The worn weapon's family (docs/03 §1.3): how it fights. No weapon is a fist. */
  get weaponFamily(): WeaponFamily {
    const w = this.player.equipment.weapon;
    return familyOfIcon(w ? item(w).icon : undefined);
  }

  get attackSpeed(): number {
    if (this.player.spell) return this.weaponFamily === 'wand' ? ROD_SPEED : 5;
    const w = this.player.equipment.weapon;
    return (w && item(w).equip?.speed) || 4;
  }

  /** Tiles away the player can attack from: bows and spells reach, a bill two tiles in a line, other melee one. */
  get attackRange(): number {
    if (this.player.spell) return 8;
    if (REACHES(this.weaponFamily)) return BILL_REACH;
    const w = this.player.equipment.weapon;
    return (w && item(w).equip?.range) || 1;
  }

  get attackMode(): AttackMode {
    if (this.player.spell) return 'magic';
    const f = this.weaponFamily;
    return f === 'bow' || f === 'longbow' || f === 'crossbow' || f === 'sling' ? 'ranged' : 'melee';
  }

  /** The type of hit the player deals now: the weapon's style for melee, ranged or magic otherwise. */
  get hitType(): DamageType {
    const mode = this.attackMode;
    return mode === 'melee' ? hitType(this.weaponFamily, this.player.style) : mode;
  }

  equip(slotIndex: number) {
    const p = this.player;
    const s = p.inventory[slotIndex];
    if (!s) return;
    const def = item(s.id);
    if (!def.equip) return;
    for (const [skill, lvl] of Object.entries(def.equip.reqs ?? {}) as [Skill, number][]) {
      if (p.levels[skill] < lvl) {
        this.message(`You need ${SKILL_NAMES[skill]} level ${lvl} to wear that.`, 'warn');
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
      this.touch();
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
      if (free < 1) { this.message("You don't have enough inventory space to take that off.", 'warn'); return; }
    }
    p.inventory[slotIndex] = prev ? { id: prev, qty: 1 } : null;
    p.equipment[slot] = s.id;
    if (clash && clashId) {
      delete p.equipment[clash];
      add(p.inventory, clashId, 1);
      this.message(clash === 'shield' ? 'You need both hands for that, so you take off your shield.' : 'You put away your bow to hold the shield.');
    }
    if (slot === 'weapon' && p.spell) {
      // Picking up a bow or sword means you want to use it: stop casting.
      if (def.equip.range || def.equip.bonuses.str) { p.spell = null; this.message('You stop casting spells.'); }
    }
    this.touch();
  }

  unequip(slot: EquipSlot) {
    const p = this.player;
    const id = p.equipment[slot];
    if (!id) return;
    const qty = slot === 'ammo' ? p.ammoQty : 1;
    if (!hasRoomFor(p.inventory, id, qty)) { this.message("You don't have enough inventory space.", 'warn'); return; }
    delete p.equipment[slot];
    if (slot === 'ammo') p.ammoQty = 0;
    add(p.inventory, id, qty);
    this.touch();
  }

  setSpell(id: string | null) {
    const p = this.player;
    if (id && p.levels.magic < SPELL[id].level) { this.message(`You need Magic level ${SPELL[id].level} to cast ${SPELL[id].name}.`, 'warn'); return; }
    p.spell = p.spell === id ? null : id;
    this.message(p.spell ? `You will now cast ${SPELL[p.spell].name} when you attack.` : 'You will now fight with your weapon.');
    this.touch();
  }

  toggleBlessing(id: string) {
    const p = this.player;
    const b = BLESSING[id];
    if (!b) { this.message('That blessing is not known.', 'warn'); return; }
    if (p.blessings.includes(id)) { p.blessings = p.blessings.filter((x) => x !== id); this.touch(); return; }
    if (b.quest && this.questStage(b.quest) < QUESTS[b.quest].completeStage) { this.message(`Complete ${QUESTS[b.quest].name} to use ${b.name}.`, 'warn'); return; }
    if (p.levels.devotion < b.level) { this.message(`You need Devotion level ${b.level} for ${b.name}.`, 'warn'); return; }
    if (p.devPoints <= 0) { this.message('You have no Devotion points left. Pray at a shrine to restore them.', 'warn'); return; }
    // One blessing per stat: a new attack/strength/defence boost replaces an older one of the same kind.
    p.blessings = p.blessings.filter((x) => !['atk', 'str', 'def', 'regen'].some((k) => k in b && k in BLESSING[x]));
    p.blessings.push(id);
    this.emit({ type: 'bless', id });
    this.touch();
  }

  /** Ticks until Lantern's Return can be cast again (0 = ready). */
  get homeTpWait(): number { return Math.max(0, this.player.homeTpAt - this.tickCount); }

  /**
   * Lantern's Return (docs/08 system 7): home to where you respawn (Brindlewick's chapel once you've
   * been there), free, once every 20 minutes. Not in the middle of a fight.
   */
  homeTeleport() {
    const p = this.player, t = this.tickCount;
    if (this.travel || p.curHp <= 0) return;
    const wait = this.homeTpWait;
    if (wait > 0) {
      const m = Math.ceil((wait * 0.6) / 60);
      this.message(`The Lantern's light is still gathering. Lantern's Return is ready in ${m} minute${m === 1 ? '' : 's'}.`, 'warn');
      return;
    }
    if (t - p.lastCombatTick < 10) { this.message("You can't find the calm for it in the middle of a fight.", 'warn'); return; }
    const home = this.areaFor(this.respawnMap)!;
    p.homeTpAt = t + HOME_TP_COOLDOWN;
    this.startTravel(home.map.id, home.map.respawn.x, home.map.respawn.y, 'You close your marked hand around a light only you can see. The world folds away...');
  }

  /** How many times the player's glyphs (in the bag) let them cast a spell. */
  castsLeft(id: string): number {
    const inv = this.player.inventory;
    return Math.min(...Object.entries(SPELL[id].glyphs).map(([g, q]) => Math.floor(count(inv, g) / q)));
  }

  /** Devotion points drained per tick by the active blessings. */
  get blessingDrain(): number {
    return this.player.blessings.reduce((s, id) => s + BLESSING[id].drain, 0);
  }

  /** Add or remove a blessing from the favourites that `quickBless` toggles together. */
  toggleFavourite(id: string) {
    const p = this.player;
    if (!BLESSING[id]) return;
    p.favBlessings = p.favBlessings.includes(id) ? p.favBlessings.filter((x) => x !== id) : [...p.favBlessings, id];
    this.message(p.favBlessings.includes(id) ? `${BLESSING[id].name} added to your favourites.` : `${BLESSING[id].name} removed from your favourites.`);
    this.touch();
  }

  /** Favourites on or off in one go: off if any are active, otherwise on (those your level allows). */
  quickBless() {
    const p = this.player;
    if (!p.favBlessings.length) { this.message('Long-press a blessing in the Devotion tab to make it a favourite.'); return; }
    if (p.favBlessings.some((id) => p.blessings.includes(id))) {
      p.blessings = p.blessings.filter((id) => !p.favBlessings.includes(id));
      this.touch();
      return;
    }
    const usable = p.favBlessings.filter((id) => {
      const b = BLESSING[id];
      return p.levels.devotion >= b.level && (!b.quest || this.questStage(b.quest) >= QUESTS[b.quest].completeStage);
    });
    if (!usable.length) { this.message('None of your favourite blessings are unlocked yet.', 'warn'); return; }
    if (p.devPoints <= 0) { this.message('You have no Devotion points left. Pray at a shrine to restore them.', 'warn'); return; }
    for (const id of usable) this.toggleBlessing(id);
  }

  /** A level with active blessings applied: +5% means at least +1, so they help from level 1. */
  blessed(level: number, stat: 'atk' | 'str' | 'def'): number {
    const mult = this.player.blessings.reduce((m, id) => m * (BLESSING[id][stat] ?? 1), 1);
    return mult > 1 ? level + Math.max(1, Math.floor(level * (mult - 1))) : level;
  }

  // ───────────────────────────── inventory actions ─────────────────────────────

  eat(slotIndex: number) {
    const p = this.player;
    const s = p.inventory[slotIndex];
    if (!s || !item(s.id).food) return;
    if (this.tickCount < p.eatCooldownUntil) return;
    const { heals, becomes } = item(s.id).food!;
    p.inventory[slotIndex] = becomes ? { id: becomes, qty: 1 } : null;
    const before = p.curHp;
    p.curHp = Math.min(p.maxHp, p.curHp + heals);
    p.eatCooldownUntil = this.tickCount + 3;
    p.attackCooldown = Math.max(p.attackCooldown, 3);
    const verb = item(s.id).food!.verb ? 'apply' : 'eat';
    this.message(`You ${verb} the ${item(s.id).name.toLowerCase()}.${p.curHp > before ? ` It heals ${p.curHp - before} hitpoints.` : ''}`);
    this.touch();
  }

  /** The XP a lamp would give in a skill: `perLevel` × the skill's level, at least `min`. */
  lampXp(itemId: string, skill: Skill): number {
    const l = item(itemId).lamp;
    return l ? Math.max(l.min, l.perLevel * this.player.levels[skill]) : 0;
  }

  /** Rub an XP lamp: it's used up and its XP goes to the chosen skill. */
  rubLamp(slotIndex: number, skill: Skill) {
    const s = this.player.inventory[slotIndex];
    if (!s || !item(s.id).lamp || !SKILLS.includes(skill)) return;
    const xp = this.lampXp(s.id, skill);
    this.player.inventory[slotIndex] = s.qty > 1 ? { id: s.id, qty: s.qty - 1 } : null;
    this.message(`The lamp flares, and you remember something you never learned: ${xp.toLocaleString('en-GB')} ${SKILL_NAMES[skill]} XP.`, 'level');
    this.addXp(skill, xp);
    this.touch();
  }

  /** Add an old-text piece to the lore journal (once). */
  addLore(id: string) {
    const p = this.player;
    if (!Object.hasOwn(LORE, id) || p.lore.includes(id)) return;
    const piece = LORE[id];
    p.lore.push(id);
    const set = LORE_SET[piece.set];
    const have = p.lore.filter((l) => LORE[l]?.set === set.id).length;
    this.message(`Added to your lore journal (Quests tab, Lore): <b>${set.name}</b>, ${have} of ${set.size}.`, 'quest');
    this.touch();
  }

  drop(slotIndex: number) {
    const p = this.player;
    const s = p.inventory[slotIndex];
    if (!s) return;
    p.inventory[slotIndex] = null;
    this.dropGround(p.x, p.y, s.id, s.qty);
    this.touch();
  }

  /** Drop every item marked as junk from the bag. Returns how many were dropped. */
  dropJunk(): number {
    const p = this.player;
    let n = 0;
    p.inventory.forEach((s, i) => { if (s && this.isJunk(s.id)) { n += s.qty; this.drop(i); } });
    if (n) this.message(`You drop ${n} junk item${n === 1 ? '' : 's'}.`);
    return n;
  }

  examineItem(id: string) {
    const d = item(id);
    this.markItemSeen(id);
    const note = id === 'coins' ? ''
      : !sellable(d) ? "can't be sold"
      : d.unique ? `worth ${d.value} coins · shops pay ${Math.floor(d.value * UNIQUE_RATE)}`
      : `worth ${d.value} coins · shops pay ${Math.max(d.value ? 1 : 0, Math.floor(d.value * 0.4))}–${Math.max(d.value ? 1 : 0, Math.floor(d.value * 0.6))}`;
    this.message(`${d.examine}${note ? ` <span style="opacity:.75">(${note})</span>` : ''}`);
    this.touch();
  }

  /** Drag-and-drop in the inventory: swap two slots (either may be empty). */
  swapInventory(a: number, b: number) {
    const inv = this.player.inventory;
    if (a === b || a < 0 || b < 0 || a >= inv.length || b >= inv.length) return;
    [inv[a], inv[b]] = [inv[b], inv[a]];
    this.touch();
  }

  /** Drag-and-drop in the bank: move an item to a new position, shifting the others along. */
  moveBankItem(from: number, to: number) {
    const bank = this.player.bank;
    if (from === to || from < 0 || from >= bank.length) return;
    const [s] = bank.splice(from, 1);
    bank.splice(Math.max(0, Math.min(bank.length, to)), 0, s);
    this.touch();
  }

  // ───────────────────────────── bank ─────────────────────────────

  deposit(slotIndex: number, all = true) {
    const p = this.player;
    const s = p.inventory[slotIndex];
    if (!s) return;
    const qty = all ? count(p.inventory, s.id) : (item(s.id).stackable ? s.qty : 1);
    remove(p.inventory, s.id, qty);
    const id = item(s.id).bundleOf ?? s.id; // a bundle is untied in the bank
    const b = p.bank.find((x) => x.id === id);
    if (b) b.qty += qty; else p.bank.push({ id, qty });
    this.emit({ type: 'deposit', item: id });
    this.touch();
  }

  depositAll() {
    this.player.inventory.forEach((s, i) => { if (s) this.deposit(i); });
  }

  /** Bank everything you're wearing. */
  depositEquipment() {
    const p = this.player;
    for (const slot of EQUIP_SLOTS) {
      const id = p.equipment[slot];
      if (!id) continue;
      const qty = slot === 'ammo' ? p.ammoQty : 1;
      delete p.equipment[slot];
      const b = p.bank.find((x) => x.id === id);
      if (b) b.qty += qty; else p.bank.push({ id, qty });
    }
    p.ammoQty = 0;
    this.touch();
  }

  /** Take up to `qty` of a bank slot. With `bundle`, items that don't stack come out as one bundle. */
  withdraw(bankIndex: number, qty: number, bundle = false) {
    const p = this.player;
    const b = p.bank[bankIndex];
    if (!b) return;
    const bid = bundleId(b.id);
    if (bundle && ITEMS[bid]) {
      if (!hasRoomFor(p.inventory, bid)) { this.message("You don't have enough inventory space.", 'warn'); return; }
      const n = add(p.inventory, bid, Math.min(qty, b.qty));
      b.qty -= n;
      if (b.qty <= 0) p.bank.splice(bankIndex, 1);
      this.touch();
      return;
    }
    let want = Math.min(qty, b.qty);
    if (!item(b.id).stackable) want = Math.min(want, freeSlots(p.inventory));
    if (want <= 0 || !hasRoomFor(p.inventory, b.id)) { this.message("You don't have enough inventory space.", 'warn'); return; }
    const added = add(p.inventory, b.id, want);
    b.qty -= added;
    if (b.qty <= 0) p.bank.splice(bankIndex, 1);
    this.touch();
  }

  // ───────────────────────────── shops ─────────────────────────────

  /** A shop's normal stock as a lookup. */
  shopBase(id: string): Record<string, number> {
    return Object.fromEntries((SHOPS[id]?.stock ?? []).map((s) => [s.item, s.qty]));
  }

  /** What a shop holds now (filled from its normal stock the first time it's asked for). */
  shopHeld(id: string): Record<string, number> {
    this.shopStock[id] ??= this.shopBase(id);
    return this.shopStock[id];
  }

  /** The shop's shelf, normal stock first and then anything the player sold it. */
  shopShelf(id: string): { id: string; qty: number; price: number }[] {
    const shop = SHOPS[id];
    const held = this.shopHeld(id), base = this.shopBase(id);
    const ids = [...shop.stock.map((s) => s.item), ...Object.keys(held).filter((k) => !(k in base))];
    return ids.map((i) => ({ id: i, qty: held[i] ?? 0, price: chargePrice(shop, item(i), held[i] ?? 0, base[i] ?? 0) }));
  }

  openShop(id: string) {
    if (!SHOPS[id]) return;
    if (id === 'glyphs' && this.questStage('spellbound') < 100) { this.message('Tobiah: "Glyphs? Not while my apprentice is a frog."'); return; }
    if (id === 'ranger' && this.questStage('lost_in_the_woods') < 100) { this.message('Ilsa: "Please help me find my apprentice first."'); return; }
    if ((this.stallBans[id] ?? 0) > this.tickCount) {
      if (this.dialogue) this.endDialogue();
      this.message(`${SHOPS[id].name}: "Not to you, thief! Come back when I've forgotten your face."`, 'warn');
      return;
    }
    if (this.dialogue) this.endDialogue(); // also frees the NPC to wander again
    this.bankOpen = false;
    this.shopOpen = id;
    this.shopHeld(id);
    for (const stock of this.shopShelf(id)) this.recordItemSource(stock.id, `Sold at ${SHOPS[id].name}`, true);
    this.touch();
  }

  openBank() {
    if (this.dialogue) this.endDialogue();
    this.shopOpen = null;
    this.bankOpen = true;
    this.touch();
  }

  closeShop() { this.shopOpen = null; this.touch(); }

  /** What the open shop would pay for `qty` of an item from the bag right now (0 if it won't buy it). */
  sellQuote(itemId: string, qty: number): number {
    const shop = this.shopOpen ? SHOPS[this.shopOpen] : undefined;
    if (!shop) return 0;
    qty = Math.min(qty, count(this.player.inventory, itemId)); // never price more than the bag holds (or Infinity)
    const d = item(itemId), sid = d.bundleOf ?? itemId; // a bundle is priced as the item, against the same stock
    return payTotal(shop, d, qty, this.shopHeld(shop.id)[sid] ?? 0, this.shopBase(shop.id)[sid] ?? 0);
  }

  /** Buy up to `qty` from the open shop, one at a time while coins, stock and bag space last. */
  buy(itemId: string, qty: number): number {
    const shop = this.shopOpen ? SHOPS[this.shopOpen] : undefined;
    if (!shop) return 0;
    const p = this.player, d = item(itemId);
    const held = this.shopHeld(shop.id), base = this.shopBase(shop.id)[itemId] ?? 0;
    let bought = 0, spent = 0;
    let stop = '';
    while (bought < qty) {
      if ((held[itemId] ?? 0) <= 0) { stop = 'The shop has run out of that.'; break; }
      const price = chargePrice(shop, d, held[itemId], base);
      if (count(p.inventory, 'coins') < price) { stop = "You don't have enough coins."; break; }
      if (!hasRoomFor(p.inventory, itemId)) { stop = "You don't have enough inventory space."; break; }
      remove(p.inventory, 'coins', price);
      add(p.inventory, itemId, 1);
      held[itemId]--;
      bought++;
      spent += price;
    }
    if (bought) {
      this.sound('coins');
      this.recordItemSource(itemId, `Bought from ${shop.name}`);
      this.message(`You buy ${bought > 1 ? `${bought} × ` : ''}${d.name.toLowerCase()} for ${spent} coins.`);
    }
    if (stop && bought < qty) this.message(stop, 'warn');
    this.touch();
    return bought;
  }

  /** Sell up to `qty` of an item from the bag to the open shop. Returns coins earned. */
  sell(itemId: string, qty: number): number {
    const shop = this.shopOpen ? SHOPS[this.shopOpen] : undefined;
    if (!shop) return 0;
    const p = this.player, d = item(itemId);
    if (!sellable(d)) { this.message(`You can't sell the ${d.name.toLowerCase()}.`, 'warn'); return 0; }
    if (!shopBuys(shop, d)) { this.message(`${shop.name} doesn't buy that.`, 'warn'); return 0; }
    const n = Math.min(qty, count(p.inventory, itemId));
    if (n <= 0) return 0;
    const sid = d.bundleOf ?? itemId; // a bundle sells as the item, into the same stock
    const held = this.shopHeld(shop.id), base = this.shopBase(shop.id)[sid] ?? 0;
    const coins = payTotal(shop, d, n, held[sid] ?? 0, base);
    remove(p.inventory, itemId, n);
    if (coins > 0 && !hasRoomFor(p.inventory, 'coins')) {
      add(p.inventory, itemId, n); // nowhere to put the coins: undo
      this.message("You don't have room for the coins.", 'warn');
      return 0;
    }
    if (coins > 0) add(p.inventory, 'coins', coins);
    if (coins > 0) this.sound('coins');
    held[sid] = (held[sid] ?? 0) + n;
    this.message(`You sell ${n > 1 ? `${n} × ` : ''}${d.name.toLowerCase()} for ${coins} coin${coins === 1 ? '' : 's'}.`);
    this.touch();
    return coins;
  }

  /** Junk in the bag that the open shop will take, and what it would pay for all of it. */
  junkQuote(): { items: number; coins: number } {
    const shop = this.shopOpen ? SHOPS[this.shopOpen] : undefined;
    if (!shop) return { items: 0, coins: 0 };
    let items = 0, coins = 0;
    for (const id of this.player.junk) {
      const n = count(this.player.inventory, id);
      if (!n || !shopBuys(shop, item(id))) continue;
      items += n;
      coins += this.sellQuote(id, n);
    }
    return { items, coins };
  }

  /** Sell every item marked as junk that the open shop buys. */
  sellJunk(): number {
    const shop = this.shopOpen ? SHOPS[this.shopOpen] : undefined;
    if (!shop) return 0;
    let total = 0;
    for (const id of this.player.junk) {
      const n = count(this.player.inventory, id);
      if (n && shopBuys(shop, item(id))) total += this.sell(id, n);
    }
    if (!total) this.message('You have no junk this shop will buy.');
    return total;
  }

  isJunk(id: string) { return this.player.junk.includes(id); }

  toggleJunk(id: string) {
    const p = this.player;
    if (!sellable(item(id))) { this.message("That can't be sold, so it can't be junk.", 'warn'); return; }
    p.junk = this.isJunk(id) ? p.junk.filter((j) => j !== id) : [...p.junk, id];
    this.message(this.isJunk(id) ? `${item(id).name} marked as junk: sell it all at any shop with "Sell junk".` : `${item(id).name} is no longer junk.`);
    this.touch();
  }

  /** Using an item on a shopkeeper sells all of it in the bag, unless it's worth a lot (then the shop opens to confirm). */
  private useItemOnNpc(itemId: string, n: Npc) {
    if (this.questHook((q) => q.onUseItem?.(this, itemId, { npc: n }))) return;
    const shopId = n.def.shop;
    if (!shopId) { this.message('Nothing interesting happens.'); return; }
    this.openShop(shopId);
    const qty = count(this.player.inventory, itemId);
    if (!qty) return;
    if (this.sellQuote(itemId, qty) >= SELL_CONFIRM_COINS) {
      this.message('That is worth a lot. Sell it from the shop screen to confirm.', 'warn');
      return;
    }
    this.sell(itemId, qty);
  }

  // ───────────────────────────── input → intents ─────────────────────────────

  /** Walk to a tile (clears any current action). */
  walkTo(x: number, y: number) {
    if (this.travel) return;
    const p = this.player;
    this.cancelActions();
    const path = findPath(this.world.walkable, p, [{ x, y }], { closestFallback: true, target: { x, y } });
    p.path = path ?? [];
    p.destination = { x, y };
  }

  interact(action: PlayerAction) {
    if (this.travel) return;
    this.cancelActions();
    this.player.action = action;
    this.player.destination = null;
  }

  /**
   * What the action button would do right now: the nearest interactable thing, preferring the
   * tile the player is facing. Ground items under the player come first.
   */
  contextAction(): { label: string; action: PlayerAction } | null {
    const p = this.player;
    const under = this.groundItems.find((g) => g.x === p.x && g.y === p.y);
    if (under) return { label: 'Take', action: { type: 'pickup', gi: under } };
    const f = { down: [0, 1], up: [0, -1], left: [-1, 0], right: [1, 0] }[p.facing];
    const tiles = [{ x: p.x + f[0], y: p.y + f[1] }, ...neighbours8(p)];
    for (const t of tiles) {
      const n = this.npcs.find((m) => !m.dead && m.x === t.x && m.y === t.y);
      if (n) {
        if (n.def.combat) return { label: 'Attack', action: { type: 'npc', npc: n, option: 'Attack' } };
        if (n.def.dialogue) return { label: 'Talk', action: { type: 'npc', npc: n, option: 'Talk-to' } };
      }
      const o = this.world.objectAt(t.x, t.y);
      if (o?.def.actions.length) return { label: o.def.actions[0].split(' ')[0], action: { type: 'object', obj: o, option: o.def.actions[0] } };
      const gi = this.groundItems.find((g) => g.x === t.x && g.y === t.y);
      if (gi) return { label: 'Take', action: { type: 'pickup', gi } };
    }
    return null;
  }

  cancelActions() {
    const p = this.player;
    p.action = null;
    p.activity = null;
    p.combatTarget = null;
    p.path = [];
    if (this.dialogue) this.dialogue.npc.talkingUntil = this.tickCount + 3; // free the NPC to wander again
    this.dialogue = null;
    this.finishTalks();
    this.bankOpen = false;
    this.shopOpen = null;
    this.choice = null;
  }

  examineObject(o: WorldObject) { this.message(o.def.examine); }
  examineCritter(c: Critter) {
    this.message(c.def.examine);
  }

  examineNpc(n: Npc) {
    const lvl = n.def.combat ? ` (level ${n.def.combat.level})` : '';
    this.message(`${n.def.examine}${lvl}`);
    if (n.def.combat?.hint) {
      this.message(n.def.combat.hint);
      const entry = this.recordCreatureSeen(n);
      if (entry && n.def.combat.weakness) entry.weakness = n.def.combat.weakness;
      if (entry && n.def.combat.resist) entry.resist = n.def.combat.resist;
    }
    if (n.def.boss) this.message(this.bossGuidance(n.def.boss.type, n.def.boss.secondaryType, n.def.boss.setup));
    this.touch();
  }

  private bossGuidance(type: BossType, secondary?: BossType, setup?: BossSetup): string {
    const kinds = [BOSS_TYPE_NAMES[type], ...(secondary ? [BOSS_TYPE_NAMES[secondary]] : [])].join(' · ');
    if (!setup) return `Fight type: ${kinds}.`;
    const levels = Object.entries(setup.levels).map(([skill, level]) => `${SKILL_NAMES[skill as Skill]} ${level}`).join(', ');
    return `Fight type: ${kinds}. Simulator setup: ${levels} and food worth ${setup.foodHeals} total healing.`;
  }

  // ───────────────────────────── dialogue ─────────────────────────────

  startDialogue(npc: Npc) {
    const def = npc.def.dialogue ? DIALOGUES[npc.def.dialogue] : undefined;
    if (!def) { this.message(`${npc.def.name} doesn't seem interested in talking.`); return; }
    npc.talkingUntil = this.tickCount + 9999;
    npc.face(this.player);
    this.player.face(npc);
    this.showNode({ def, npc, nodeId: def.start(this, npc) });
    this.noteTalk(npc.def.id);
  }

  private showNode(d: ActiveDialogue) {
    this.dialogue = d;
    d.def.nodes[d.nodeId].action?.(this);
    this.touch();
  }

  get dialogueNode(): DialogueNode | null {
    return this.dialogue ? this.dialogue.def.nodes[this.dialogue.nodeId] : null;
  }

  dialogueText(): string {
    const n = this.dialogueNode;
    if (!n) return '';
    return typeof n.text === 'function' ? n.text(this) : n.text;
  }

  /** The options the player can pick now, with their text worked out. */
  dialogueOptions(): (DialogueOption & { text: string })[] {
    return (this.dialogueNode?.options ?? []).filter((o) => !o.if || o.if(this))
      .map((o) => ({ ...o, text: typeof o.text === 'function' ? o.text(this) : o.text }));
  }

  /** Continue (no options) or choose an option index. */
  advanceDialogue(optionIndex?: number) {
    const d = this.dialogue;
    if (!d) return;
    const node = d.def.nodes[d.nodeId];
    let next: string | null | undefined = node.next;
    let chosen: DialogueOption | undefined;
    if (node.options) {
      if (optionIndex === undefined) return;
      chosen = this.dialogueOptions()[optionIndex];
      next = chosen?.next;
    }
    if (next) this.showNode({ ...d, nodeId: next });
    else this.endDialogue();
    chosen?.action?.(this, d.npc);
  }

  endDialogue() {
    if (this.dialogue) this.dialogue.npc.talkingUntil = this.tickCount + 3;
    this.dialogue = null;
    this.finishTalks();
    this.touch();
  }

  // ───────────────────────────── tick ─────────────────────────────

  tick() {
    this.tickCount++;
    if (this.travel && this.tickCount >= this.travel.at) { const tr = this.travel; this.enterMap(tr.to, tr.x, tr.y); }
    const p = this.player;
    p.px = p.x; p.py = p.y;
    for (const n of this.npcs) { n.px = n.x; n.py = n.y; }

    this.landProjectiles();
    if (!this.travel) {
      this.processPlayer();
      this.checkBossRoomWarning();
      this.checkHomeArea();
      this.explore();
      this.checkVisits();
      const step = this.linkAt(p.x, p.y, 'step');
      if (step) this.startTravel(step.to, step.tx, step.ty, step.text);
    }

    for (const n of this.npcs) this.processNpc(n);
    tickCritters(this.critters, this.world, p, this.tickCount, this.ambientRng);
    this.chatter();
    this.processTimers();
    for (const q of this.activeQuests()) q.onTick?.(this);
    this.projectiles = this.projectiles.filter((pr) => pr.tick >= this.tickCount - 1);

    if (this.tickCount % AUTOSAVE_TICKS === 0) this.onSave?.();
  }

  private checkBossRoomWarning() {
    const room = this.map.bossRooms?.find((r) =>
      this.player.x >= r.x && this.player.x < r.x + r.w && this.player.y >= r.y && this.player.y < r.y + r.h);
    if (!room || this.player.bossWarnings.includes(room.npc)) return;
    const boss = NPCS[room.npc]?.boss;
    const setup = boss?.setup;
    if (!boss || !setup) return;
    const lowStats = Object.entries(setup.levels)
      .filter(([skill, level]) => this.player.levels[skill as Skill] < Math.floor(level * 0.8))
      .map(([skill]) => SKILL_NAMES[skill as Skill]);
    const carriedHealing = this.player.inventory.reduce((sum, stack) => {
      const food = stack ? ITEMS[stack.id]?.food : undefined;
      return sum + (stack && food ? food.heals * stack.qty : 0);
    }, 0);
    if (!lowStats.length && carriedHealing >= Math.floor(setup.foodHeals * 0.8)) return;
    this.player.bossWarnings.push(room.npc);
    const gaps = [
      ...(lowStats.length ? [`your ${lowStats.join(', ')} level${lowStats.length === 1 ? '' : 's'}`] : []),
      ...(carriedHealing < Math.floor(setup.foodHeals * 0.8) ? ['your carried food'] : []),
    ];
    this.message(`Ahead lies ${NPCS[room.npc].name}. You are below the simulator's suggested setup for ${gaps.join(' and ')}. Suggested: ${this.bossGuidance(boss.type, boss.secondaryType, setup)}`, 'warn');
    this.touch();
  }

  private processTimers() {
    const t = this.tickCount;
    const p = this.player;
    // Refresh the Magic tab's teleport countdown each minute, and when it is ready.
    if (p.homeTpAt >= t && (p.homeTpAt - t) % 100 === 0) this.touch();
    // Regen: 1 HP per 100 ticks (60 s), or twice as fast with Rapid Recovery.
    const regen = p.blessings.some((id) => BLESSING[id].regen) ? 50 : 100;
    if (t % regen === 0 && p.curHp < p.maxHp) { p.curHp++; this.touch(); }
    // Active blessings drain Devotion points.
    if (p.blessings.length) {
      p.devDrain += this.blessingDrain;
      while (p.devDrain >= 1 && p.devPoints > 0) { p.devDrain -= 1; p.devPoints--; this.touch(); }
      if (p.devPoints <= 0) {
        p.devPoints = 0;
        p.blessings = [];
        p.devDrain = 0;
        this.message('You have run out of Devotion points. Pray at a shrine to restore them.', 'warn');
        this.touch();
      }
    }
    if (p.attackCooldown > 0) p.attackCooldown--;
    if (t % RESTOCK_TICKS === 0) for (const [id, held] of Object.entries(this.shopStock)) restock(held, this.shopBase(id));
    // Depleted objects respawn; gravestones expire (on every map, so a gravestone left behind still crumbles on time).
    for (const a of this.areas.values()) {
      for (const o of a.world.objects.values()) {
        if (o.restoreAt && t >= o.restoreAt) { o.def = o.base; o.restoreAt = 0; }
        if (o.expiresAt && t >= o.expiresAt) {
          a.world.objects.delete(a.world.key(o.x, o.y));
          this.message('Your gravestone has crumbled. Its contents are lost.', 'warn');
        }
      }
    }
    this.groundItems = this.groundItems.filter((g) => g.expiresAt > t);
    for (const n of this.npcs) {
      // Respawn when due, but not on top of the player or another NPC (it waits a tick instead).
      if (n.dead && t >= n.respawnAt && !this.occupied(n.spawn.x, n.spawn.y, n)) {
        n.dead = false;
        n.curHp = n.maxHp;
        n.x = n.px = n.spawn.x;
        n.y = n.py = n.spawn.y;
        n.target = null;
      }
      if (n.attackCooldown > 0) n.attackCooldown--;
    }
    // Ambient chance a fishing spot moves? (Phase 1)
  }

  // ───────────────────────────── player ─────────────────────────────

  /**
   * Where the player will stand after the next tick, if they are moving: the same steps
   * `processPlayer` would take (a held or tapped direction, or the path; two at a run), without
   * taking them. Null when standing still or stunned. Shown as the "moving to" tile in boss fights.
   */
  nextTile(): Pt | null {
    const p = this.player;
    if (this.tickCount + 1 < p.stunnedUntil) return null;
    const run = p.running && p.runEnergy > 0;
    const dir = p.heldDir ?? (p.tapDir && !p.action && !p.path.length ? p.tapDir : null);
    let x = p.x, y = p.y;
    if (dir) {
      for (let i = 0; i < (run ? 2 : 1); i++) {
        const tries = !(dir.dx && dir.dy) ? [[dir.dx, dir.dy]]
          : dir.slideY ? [[dir.dx, dir.dy], [0, dir.dy], [dir.dx, 0]] : [[dir.dx, dir.dy], [dir.dx, 0], [0, dir.dy]];
        const ok = tries.find(([dx, dy]) => canStep(this.world.walkable, x, y, dx, dy));
        if (!ok) break;
        x += ok[0]; y += ok[1];
      }
    } else {
      const steps = run && p.path.length > 1 ? 2 : 1;
      for (let i = 0; i < steps && i < p.path.length; i++) {
        const next = p.path[i];
        if (!canStep(this.world.walkable, x, y, next.x - x, next.y - y)) break;
        x = next.x; y = next.y;
      }
    }
    return x === p.x && y === p.y ? null : { x, y };
  }

  private moveAlongPath() {
    const p = this.player;
    const steps = p.running && p.runEnergy > 0 && p.path.length > 1 ? 2 : 1;
    let moved = 0;
    for (let i = 0; i < steps && p.path.length; i++) {
      const next = p.path[0];
      if (!canStep(this.world.walkable, p.x, p.y, next.x - p.x, next.y - p.y)) { p.path = []; break; }
      p.path.shift();
      p.stepTo(next.x, next.y);
      moved++;
    }
    if (moved === 2) p.runEnergy = Math.max(0, p.runEnergy - 0.8);
    if (p.runEnergy <= 0 && p.running) { p.running = false; this.touch(); }
    if (!p.path.length) p.destination = null;
    return moved > 0;
  }

  /**
   * Joystick / keyboard: start, change or release a held direction. A quick flick (pressed and let
   * go before the next tick) still takes its one step, unless `flick` is false (the stick was
   * dropped, not let go: the app went to the background, or the stick hid).
   */
  setHeldDirection(dir: { dx: number; dy: number; slideY?: boolean } | null, flick = true) {
    const p = this.player;
    if (dir && !p.heldDir) this.cancelActions();
    p.tapDir = flick && !dir && p.heldDir && !p.heldUsed ? p.heldDir : null;
    if (dir && (!p.heldDir || dir.dx !== p.heldDir.dx || dir.dy !== p.heldDir.dy)) p.heldUsed = false;
    p.heldDir = dir;
    if (dir) p.destination = null;
  }

  /** Step toward the held direction, sliding along walls when a diagonal is blocked. */
  private moveHeld(d: { dx: number; dy: number; slideY?: boolean }) {
    const p = this.player;
    p.heldUsed = true;
    const steps = p.running && p.runEnergy > 0 ? 2 : 1;
    let moved = 0;
    for (let i = 0; i < steps; i++) {
      const tries = !(d.dx && d.dy) ? [[d.dx, d.dy]]
        : d.slideY ? [[d.dx, d.dy], [0, d.dy], [d.dx, 0]] : [[d.dx, d.dy], [d.dx, 0], [0, d.dy]];
      const ok = tries.find(([dx, dy]) => canStep(this.world.walkable, p.x, p.y, dx, dy));
      if (!ok) { p.face({ x: p.x + d.dx, y: p.y + d.dy }); break; }
      p.stepTo(p.x + ok[0], p.y + ok[1]);
      moved++;
    }
    if (moved === 2) p.runEnergy = Math.max(0, p.runEnergy - 0.8);
    if (p.runEnergy <= 0 && p.running) { p.running = false; this.touch(); }
  }

  private processPlayer() {
    const p = this.player;
    const runningNow = p.running && (p.path.length > 1 || !!p.heldDir);
    // Lamp Roads: Ness's lamplighter breathing, run energy comes back half as fast again.
    if (!runningNow) p.runEnergy = Math.min(100, p.runEnergy + (this.questStage('lamp_roads') >= 100 ? 0.525 : 0.35));
    if (this.tickCount < p.stunnedUntil) return;

    if (p.heldDir) { this.moveHeld(p.heldDir); return; }
    if (p.tapDir) {
      const d = p.tapDir;
      p.tapDir = null;
      if (!p.action && !p.path.length) { this.moveHeld(d); return; }
    }

    const a = p.action;
    if (a) {
      if ((a.type === 'npc' || a.type === 'use-on-npc') && a.npc.dead) { p.action = null; }
      else {
        const reached = this.reached(a);
        if (!reached) {
          this.pathToward(a);
          this.moveAlongPath();
        }
        if (reached || this.reached(a)) {
          p.path = [];
          p.action = null;
          this.performAction(a);
        }
      }
    } else if (p.path.length) {
      this.moveAlongPath();
    }

    if (p.combatTarget) this.processPlayerCombat();
    if (p.activity) this.processActivity();
  }

  private actionTarget(a: PlayerAction): Pt {
    if (a.type === 'npc' || a.type === 'use-on-npc') return a.npc;
    if (a.type === 'pickup') return a.gi;
    return a.obj;
  }

  private reached(a: PlayerAction): boolean {
    const p = this.player;
    if (a.type === 'pickup') return p.x === a.gi.x && p.y === a.gi.y;
    if (a.type === 'npc' && a.option === 'Attack') return this.inAttackRange(a.npc);
    // A glyph is thrown, so it works from a few tiles off (a frog that hops away can still be caught).
    if (a.type === 'use-on-npc' && a.itemId.endsWith('_glyph')) return chebyshev(p, a.npc) <= GLYPH_REACH && this.lineOfSight(p, a.npc);
    // Objects and conversations work from any of the 8 surrounding tiles.
    return chebyshev(p, this.actionTarget(a)) === 1;
  }

  private pathToward(a: PlayerAction) {
    const p = this.player;
    const t = this.actionTarget(a);
    let goals: Pt[];
    if (a.type === 'pickup') goals = [t];
    else if (a.type === 'npc' && a.option === 'Attack') goals = neighbours4(t).filter((g) => this.world.walkable(g.x, g.y));
    else goals = neighbours8(t).filter((g) => this.world.walkable(g.x, g.y));
    const last = p.path[p.path.length - 1];
    if (last && goals.some((g) => g.x === last.x && g.y === last.y)) return; // existing path still good
    p.path = findPath(this.world.walkable, p, goals, { target: t }) ?? [];
    if (!p.path.length && !this.reached(a)) {
      this.message("I can't reach that.", 'warn');
      p.action = null;
    }
  }

  private performAction(a: PlayerAction) {
    const p = this.player;
    if (a.type === 'pickup') {
      if (!this.groundItems.includes(a.gi)) return;
      if (!hasRoomFor(p.inventory, a.gi.id, a.gi.qty)) { this.message("You don't have enough inventory space.", 'warn'); return; }
      add(p.inventory, a.gi.id, a.gi.qty);
      this.groundItems = this.groundItems.filter((g) => g !== a.gi);
      this.touch();
      return;
    }
    if (a.type === 'use-on-npc') {
      p.face(a.npc);
      this.useItemOnNpc(a.itemId, a.npc);
      return;
    }
    if (a.type === 'npc') {
      p.face(a.npc);
      if (a.option === 'Talk-to') this.startDialogue(a.npc);
      else if (a.option === 'Pickpocket') this.pickpocket(a.npc);
      else if (a.option === 'Trade') this.openShop(a.npc.def.shop ?? '');
      else this.startCombat(a.npc);
      return;
    }
    p.face(a.obj);
    if (a.type === 'use-on-object') { this.useItemOnObject(a.itemId, a.obj); return; }
    this.objectOption(a.obj, a.option);
  }

  /** Thieving from a market stall; getting caught bans you from trading there for a while. */
  private stealFromStall(o: WorldObject) {
    const st = o.def.stall!;
    const p = this.player;
    if (p.levels.thieving < st.level) { this.message(`You need Thieving level ${st.level} to steal from this stall.`, 'warn'); return; }
    if (freeSlots(p.inventory) === 0) { this.message('Your inventory is too full.', 'warn'); return; }
    p.face(o);
    p.lastActionTick = this.tickCount;
    const chance = Math.min(0.95, 0.6 + (p.levels.thieving - st.level) * 0.01);
    if (this.rng() < chance) {
      for (const d of this.rollDrops(st.loot)) this.giveItem(d.id, d.qty);
      this.addXp('thieving', st.xp);
      this.message(`You swipe something from the ${o.def.name.toLowerCase()}.`);
    } else {
      // After Cord's Warning, Cord puts in a word for his informant: bans last half as long.
      this.stallBans[st.shop] = this.tickCount + (this.questStage('cords_warning') >= 100 ? STALL_BAN_TICKS / 2 : STALL_BAN_TICKS);
      p.stunnedUntil = this.tickCount + 3;
      this.message(`${SHOPS[st.shop]?.name ?? o.def.name}: "Thief! Away from my stall!" They won't trade with you for a while.`, 'warn');
      this.emit({ type: 'caught', shop: st.shop });
    }
    this.touch();
  }

  private pickpocket(n: Npc) {
    const t = n.def.thieving;
    const p = this.player;
    if (!t) { this.message("You can't steal from that."); return; }
    if (p.levels.thieving < t.level) { this.message(`You need Thieving level ${t.level} to pickpocket them.`, 'warn'); return; }
    if (!hasRoomFor(p.inventory, 'coins')) { this.message('Your inventory is too full.', 'warn'); return; }
    // 60% at the required level, rising to 95%.
    const chance = Math.min(0.95, 0.6 + (p.levels.thieving - t.level) * 0.01);
    if (this.rng() < chance) {
      for (const d of this.rollDrops(t.loot)) {
        this.recordItemSource(d.id, `Taken from ${n.def.name}`);
        this.giveItem(d.id, d.qty);
      }
      this.addXp('thieving', t.xp);
      this.message(`You pick the ${n.def.name.toLowerCase()}'s pocket.`);
      this.emit({ type: 'steal', npc: n.def.id, ok: true });
    } else {
      this.message(`${n.def.name}: "Hey! Hands off!" You've been stunned.`, 'warn');
      n.face(p);
      n.talkingUntil = this.tickCount + 2;
      p.stunnedUntil = this.tickCount + t.stunTicks;
      this.hit(p, Math.min(p.curHp - 1, t.damage));
      p.lastCombatTick = this.tickCount;
      this.touch();
      this.emit({ type: 'steal', npc: n.def.id, ok: false });
    }
  }

  private crossAgility(o: WorldObject) {
    const p = this.player;
    const ag = o.def.agility!;
    if (p.levels.agility < ag.level) { this.message(`You need Agility level ${ag.level} to cross here.`, 'warn'); return; }
    // Land on the far side: mirror the player's position through the obstacle.
    // From a diagonal, land straight across along either axis if the mirrored tile is no good.
    const dx = o.x - p.x, dy = o.y - p.y;
    const land = [{ x: o.x + dx, y: o.y + dy }, { x: o.x + dx, y: o.y }, { x: o.x, y: o.y + dy }]
      .find((t) => (t.x !== o.x || t.y !== o.y) && this.world.walkable(t.x, t.y));
    if (!land) { this.message('You need to approach it straight on.', 'warn'); return; }
    const tx = land.x, ty = land.y;
    p.stepTo(tx, ty); // px/py still hold the start tile, so the hop animates across
    this.addXp('agility', ag.xp);
    this.message(ag.text ?? 'You hop nimbly across the stones.');
  }

  private objectOption(o: WorldObject, option: string) {
    const p = this.player;
    if (o.def.agility) { this.crossAgility(o); return; }
    const link = this.linkAt(o.x, o.y, 'object');
    if (link) {
      if ((o.def.id === 'sewer_grate' || o.def.id === 'sewer_ladder') && !p.flags[SHORTCUT_FLAG]) {
        this.message(o.def.id === 'sewer_grate' ? 'The grate is bolted shut. The militia keep the key.' : 'The grate at the top is bolted shut from above.', 'warn');
        return;
      }
      this.startTravel(link.to, link.tx, link.ty, link.text);
      return;
    }
    if (this.questHook((q) => q.onObject?.(this, o, option))) return;
    if (option === 'Give back' && o.def.resource?.skill === 'foraging') {
      if (this.questStage('take_whats_given') < 10) { this.message('A woodland healer may know how to give back to the patch.', 'warn'); return; }
      if (!count(p.inventory, 'redberries')) { this.message('Bring a redberry to leave its seeds.', 'warn'); return; }
      this.startGather(o, o.def.resource);
      if (p.activity?.type === 'gather' && p.activity.obj === o) p.activity.giveBack = true;
      return;
    }
    if (o.def.stall) {
      if (option === 'Steal-from') this.stealFromStall(o);
      else this.openShop(o.def.stall.shop);
      return;
    }
    const res = o.def.methods?.[option] ?? o.def.resource;
    if (res) { this.startGather(o, res); return; }
    switch (o.def.id) {
      case 'range': {
        // "Cook:<raw>" from the range's long-press menu cooks that food
        if (option.startsWith('Cook:')) { this.cook(o, option.slice(5)); return; }
        const stock = COOKING.filter((c) => count(p.inventory, c.raw) > 0);
        if (!stock.length) { this.message('You have nothing to cook.'); return; }
        const have = stock.filter((c) => p.levels.cooking >= c.level);
        if (!have.length) { this.message(`You need Cooking level ${Math.min(...stock.map((c) => c.level))} to cook what you have.`, 'warn'); return; }
        // one kind: cook it; several: the last one chosen if you still have it, else ask
        const last = have.find((c) => c.raw === this.lastCook);
        if (have.length === 1 || last) { this.cook(o, (last ?? have[0]).raw); return; }
        this.choice = { title: 'What would you like to cook?', recipes: [], obj: o, cook: have.map((c) => c.raw) };
        this.touch();
        return;
      }
      case 'snagged_pot': {
        const st = this.questStage('tall_tales');
        if (st === 30 || (st === 40 && this.owned('brannicks_pot') === 0)) {
          if (freeSlots(p.inventory) === 0) { this.message('You need a free space in your pack.', 'warn'); return; }
          this.giveItem('brannicks_pot');
          if (st === 30) this.setQuestStage('tall_tales', 40);
          this.message('You haul up the rope. A battered lobster pot! No sign of any giant lobster.', 'quest');
        } else this.message('Just rope and weed, snagged on the stones.');
        return;
      }
      case 'valve': { // the Sewers: one wheel lifts every sluice gate on the map
        const gates = [...this.world.objects.values()].filter((g) => g.def.id === 'sluice');
        if (!gates.length) { this.message('The wheel spins freely. The gates are already up.'); return; }
        for (const g of gates) g.def = OBJECTS.sluice_open;
        p.face(o);
        this.message('You heave the wheel round. Somewhere a chain rattles, and the sluice gates grind upward.');
        return;
      }
      case 'signpost':
      case 'signpost_gate':
      case 'milestone':
        this.message(o.def.examine);
        return;
      case 'windmill': { // Flour Power: hammer the seized brake free, then the millstones are yours
        const st = this.questStage('flour_power');
        if (st === 10) {
          if (count(p.inventory, 'hammer') === 0) { this.message('The brake is rusted fast. A few good knocks with a hammer might free it.', 'warn'); return; }
          p.face(o);
          p.lastActionTick = this.tickCount;
          this.setQuestStage('flour_power', 20);
          this.message('You climb the ladder and hammer the seized brake. With a groan, the sails begin to turn! Tell Bess.', 'quest');
          return;
        }
        if (st < 30) { this.message(st === 0 ? "The sails are jammed and the door's locked. Miller Bess will know what's wrong." : 'Bess wants grain for the bakery before anyone else uses the millstones.'); return; }
        this.openStation(o);
        return;
      }
      case 'blighted_wheat': { // The Lantern's Call: a sample of the grey rot for Aldous
        const st = this.questStage('lanterns_call');
        if (st === 20 || (st === 30 && this.owned('blight_sample') === 0)) {
          if (freeSlots(p.inventory) === 0) { this.message('You need a free space in your pack.', 'warn'); return; }
          this.giveItem('blight_sample');
          if (st === 20) this.setQuestStage('lanterns_call', 30);
          this.message('You pull up a grey stalk. The root crumbles like wet bark. Brother Aldous should see this.', 'quest');
        } else this.message('Grey, rotten wheat. It smells of wet bark, not of wheat at all.');
        return;
      }
      case 'bank_booth':
        this.openBank();
        return;
      case 'shrine':
      case 'altar':
        if (option === 'Pray' || count(p.inventory, 'bones') === 0) { this.pray(o.def.id); return; }
        p.activity = { type: 'offer', timer: 0, at: o.def.id };
        return;
      case 'furnace':
      case 'anvil':
      case 'tanning_rack':
      case 'candle_bench':
        this.openStation(o);
        return;
      case 'wreck':
        if (p.flags.wreck_searched) { this.message('You find nothing else of use in the wreck.'); return; }
        p.flags.wreck_searched = true;
        this.giveItem('leather_boots');
        this.giveItem('coins', 12);
        this.message('You find a pair of leather boots and a few soggy coins. Maybe someone at the lighthouse up north can help.', 'quest');
        return;
      case 'gravestone': {
        const items = o.items ?? [];
        const left: Stack[] = [];
        for (const s of items) {
          const n = add(p.inventory, s.id, s.qty);
          if (n < s.qty) left.push({ id: s.id, qty: s.qty - n });
        }
        if (left.length) { o.items = left; this.message('You could not carry everything. The rest remains in the gravestone.', 'warn'); }
        else { this.world.objects.delete(this.world.key(o.x, o.y)); this.message('You retrieve your belongings.'); }
        this.touch();
        return;
      }
    }
    this.message(`Nothing interesting happens. (${option})`);
  }

  private useItemOnObject(itemId: string, o: WorldObject) {
    if (this.questHook((q) => q.onUseItem?.(this, itemId, { obj: o }))) return;
    // The mill is Bess's until Flour Power gets it turning (a hammer on it fixes the brake).
    if (o.def.id === 'windmill' && this.questStage('flour_power') < 30) { this.objectOption(o, 'Grind'); return; }
    if (o.def.id === 'range' && COOKING.some((c) => c.raw === itemId)) { this.cook(o, itemId); return; }
    if ((o.def.id === 'shrine' || o.def.id === 'altar') && itemId === 'bones') { this.player.activity = { type: 'offer', timer: 0, at: o.def.id }; return; }
    const station = o.def.id as Recipe['station'];
    const rs = this.known(recipesAt(station)).filter((r) => itemId in r.inputs || r.tool === itemId);
    if (rs.length) { this.offerRecipes(o.def.name, rs, o); return; }
    this.message('Nothing interesting happens.');
  }

  /** Pray at a shrine or altar. After *The Lantern's Call*, the chapel altar also heals you fully. */
  private pray(at = 'shrine') {
    const p = this.player;
    const heal = at === 'altar' && this.questStage('lanterns_call') >= 100 && p.curHp < p.maxHp;
    if (p.devPoints >= p.levels.devotion && !heal) { this.message('Your Devotion points are already full.'); return; }
    p.devPoints = p.levels.devotion;
    p.devDrain = 0;
    if (heal) p.curHp = p.maxHp;
    this.message(heal ? 'You kneel at the altar. The Lantern restores your Devotion and heals your wounds.' : `You kneel at the ${at}. Your Devotion points are restored.`);
    this.touch();
  }

  // ─── making things ───

  /** How many of a recipe the player could make right now (0 if they can't). */
  canMake(r: Recipe): number {
    const p = this.player;
    if (r.tool && count(p.inventory, r.tool) === 0) return 0;
    let n = Infinity;
    for (const [id, q] of Object.entries(r.inputs)) n = Math.min(n, Math.floor(count(p.inventory, id) / q));
    return n === Infinity ? 0 : n;
  }

  /** Can the player make this now: the level, the tool and the materials all in hand? */
  craftable(r: Recipe): boolean { return this.player.levels[r.skill] >= r.level && this.canMake(r) > 0; }

  /**
   * The recipes the player knows: a quest's recipes once it's done, and recipes that need a quest
   * tool (Hesper's mould) only while they have it.
   */
  private known(rs: Recipe[]): Recipe[] {
    return rs.filter((r) => (!r.quest || this.questStage(r.quest) >= (QUESTS[r.quest]?.completeStage ?? 100))
      && (!r.tool || ITEMS[r.tool]?.tradeable !== false || this.owned(r.tool) > 0));
  }

  private openStation(o: WorldObject) {
    const rs = this.known(recipesAt(o.def.id as Recipe['station']));
    if (o.def.id === 'anvil' && count(this.player.inventory, 'hammer') === 0) { this.message('You need a hammer to work the metal. Brann the Smith can lend you one.', 'warn'); return; }
    if (!rs.some((r) => this.craftable(r))) {
      const lowLevel = rs.find((r) => this.canMake(r) > 0);
      if (lowLevel) { this.message(`You need ${SKILL_NAMES[lowLevel.skill]} level ${Math.min(...rs.filter((r) => this.canMake(r) > 0).map((r) => r.level))} to make anything from what you have.`, 'warn'); return; }
      const need = { furnace: 'You need suitable ore and fuel to smelt a bar.', anvil: 'You need some metal bars to smith.', tanning_rack: 'You have no hides to tan.', windmill: 'You need grain to grind. Pick some in the wheat field.', candle_bench: 'You need wax and a wick. Corra sells both.' }[o.def.id];
      this.message(need ?? 'You have nothing to make here.', 'warn');
      return;
    }
    this.offerRecipes(o.def.name, rs, o);
  }

  /** Use one inventory item on another (knife on logs, feathers on shafts, needle on leather). */
  useItemOnItem(a: number, b: number) {
    const inv = this.player.inventory;
    const ia = inv[a]?.id, ib = inv[b]?.id;
    if (!ia || !ib) return;
    if (this.questHook((q) => q.onUseItem?.(this, ia, { item: ib }) || q.onUseItem?.(this, ib, { item: ia }))) return;
    const rs = this.known(recipesForPair(ia, ib));
    if (!rs.length) { this.message('Nothing interesting happens.'); return; }
    if (!rs.some((r) => this.craftable(r))) {
      const lvl = rs.filter((r) => this.canMake(r) > 0);
      this.message(lvl.length ? `You need ${SKILL_NAMES[lvl[0].skill]} level ${Math.min(...lvl.map((r) => r.level))} to make that.` : 'You are missing something to make that.', 'warn');
      return;
    }
    this.offerRecipes('What would you like to make?', rs);
  }

  /** Start straight away if there is only one thing to make, otherwise ask. */
  private offerRecipes(title: string, rs: Recipe[], obj?: WorldObject) {
    // Only what you can make right now: the level, tool and materials are all in hand.
    const makeable = rs.filter((r) => this.craftable(r));
    if (makeable.length === 1 && (rs.length === 1 || obj?.def.id === 'furnace' || obj?.def.id === 'tanning_rack')) { this.startMake(makeable[0].id, obj); return; }
    this.choice = { title, recipes: makeable, obj };
    this.touch();
  }

  startMake(id: string, obj?: WorldObject) {
    const r = RECIPE[id];
    const p = this.player;
    this.choice = null;
    if (p.levels[r.skill] < r.level) { this.message(`You need ${SKILL_NAMES[r.skill]} level ${r.level} to make that.`, 'warn'); return; }
    if (r.tool && count(p.inventory, r.tool) === 0) { this.message(`You need a ${item(r.tool).name.toLowerCase()} to make that.`, 'warn'); return; }
    if (this.canMake(r) === 0) {
      const list = Object.entries(r.inputs).map(([i, q]) => `${q > 1 ? `${q} ` : ''}${item(i).name.toLowerCase()}`).join(' and ');
      this.message(`You need ${list} to make that.`, 'warn');
      return;
    }
    p.activity = { type: 'make', recipe: id, obj, timer: 1 };
    this.touch();
  }

  // ─── skilling ───

  private bestTool(kind: ResourceDef['tool']): number {
    const p = this.player;
    if (kind === 'none') return 1;
    let best = 0;
    const consider = (id?: string) => { const t = id ? ITEMS[id]?.tool : undefined; if (t?.kind === kind) best = Math.max(best, t.power); };
    for (const s of p.inventory) consider(s?.id);
    consider(p.equipment.weapon);
    return best;
  }

  private startGather(o: WorldObject, r: ResourceDef) {
    const p = this.player;
    const lowest = Math.min(...r.yields.map((y) => y.level));
    if (p.levels[r.skill] < lowest) {
      this.message(`You need a ${SKILL_NAMES[r.skill]} level of ${lowest} to do that.`, 'warn');
      return;
    }
    if (!this.bestTool(r.tool)) {
      const names = { axe: 'an axe', pickaxe: 'a pickaxe', net: 'a fishing net', rod: 'a fishing rod', flyrod: 'a fly rod', pot: 'a lobster pot', snare: 'a hunter’s snare', none: '' };
      this.message(`You need ${names[r.tool]} to do that.`, 'warn');
      return;
    }
    if (r.tool !== 'none') {
      const tools = [...p.inventory.map((s) => s?.id), ...Object.values(p.equipment)];
      const usedTool = tools.find((id) => id && ITEMS[id]?.tool?.kind === r.tool);
      if (usedTool) {
        this.markItemUsed(usedTool);
        this.recordItemSource(usedTool, `Used for ${SKILL_NAMES[r.skill]}`);
      }
    }
    if (r.bait) this.markItemUsed(r.bait);
    if (r.bait && count(p.inventory, r.bait) === 0) { this.message(`You don't have any ${item(r.bait).name.toLowerCase()}.`, 'warn'); return; }
    if (freeSlots(p.inventory) === 0) { this.message('Your inventory is too full.', 'warn'); return; }
    this.message(r.verb);
    p.activity = { type: 'gather', obj: o, res: r, timer: r.interval };
  }

  private startCook(o: WorldObject, raw: string) {
    this.player.activity = { type: 'cook', obj: o, raw, timer: 1 };
  }

  /** Cook one kind of raw food on a range, and remember it as the range's next choice. */
  cook(o: WorldObject, raw: string) {
    this.choice = null;
    this.lastCook = raw;
    const c = COOKING.find((x) => x.raw === raw);
    if (c && this.player.levels.cooking < c.level) { this.message(`You need a Cooking level of ${c.level} to cook that.`, 'warn'); return; }
    this.startCook(o, raw);
  }

  /**
   * What the player is busy doing, for the progress bar over their head: the skill, a short label,
   * and where they are in the current attempt (`period` ticks long, `timer` ticks to go).
   */
  activityStatus(): { skill: Skill; label: string; period: number; timer: number } | null {
    const act = this.player.activity;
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

  private processActivity() {
    const p = this.player;
    const act = p.activity!;
    if (act.type === 'gather') {
      const o = act.obj;
      const r = act.res;
      if (o.def !== o.base) { p.activity = null; return; }
      if (r.tool !== 'none' && !this.bestTool(r.tool)) { this.message('You no longer have the tool for this.', 'warn'); p.activity = null; return; }
      if (act.giveBack && !count(p.inventory, 'redberries')) { this.message('You need another redberry to give back.', 'warn'); p.activity = null; return; }
      if (act.giveBack && freeSlots(p.inventory) === 0) { this.message('Your inventory is too full.', 'warn'); p.activity = null; return; }
      if (r.bait && count(p.inventory, r.bait) === 0) { this.message(`You have run out of ${item(r.bait).name.toLowerCase()}.`, 'warn'); p.activity = null; return; }
      p.face(o);
      if (--act.timer > 0) return;
      act.timer = r.interval;
      p.lastActionTick = this.tickCount;
      const lvl = p.levels[r.skill];
      const options = r.yields.filter((y) => y.level <= lvl);
      // Try the best yield first, falling back to easier ones.
      for (const y of options) {
        const t = Math.min(1, (lvl - y.level) / Math.max(1, 99 - y.level));
        const chance = (r.successLow + (r.successHigh - r.successLow) * t) * (0.9 + 0.1 * this.bestTool(r.tool));
        if (this.rng() < chance) {
          if (r.bait) remove(p.inventory, r.bait, 1);
          if (act.giveBack) remove(p.inventory, 'redberries', 1);
          add(p.inventory, y.item, 1);
          if (act.giveBack) {
            add(p.inventory, y.item, 1);
            this.emit({ type: 'give_back', item: y.item });
          }
          const cue: Partial<Record<Skill, SoundCue>> = { woodcutting: 'chop', mining: 'mine', fishing: 'fish', foraging: 'forage', hunting: 'forage' };
          this.sound(cue[r.skill] ?? 'gather');
          this.recordItemSource(y.item, `Gathered at ${o.base.name}`);
          const bonus = r.skill === 'hunting' && count(p.inventory, 'hunters_pouch') ? 1.25
            : r.skill === 'mining' && count(p.inventory, 'miners_lamp') ? 1.1 : 1;
          this.addXp(r.skill, y.xp * bonus);
          this.message(`You get some ${item(y.item).name.toLowerCase()}.`);
          this.emit({ type: 'gather', item: y.item });
          if (this.rng() < r.depleteChance && r.depletedAs) {
            o.def = OBJECTS[r.depletedAs];
            o.restoreAt = this.tickCount + r.respawnTicks;
            p.activity = null;
          }
          break;
        }
      }
      if (p.activity && freeSlots(p.inventory) === 0) {
        this.message('Your inventory is too full to hold any more.', 'warn');
        p.activity = null;
      }
      return;
    }
    if (act.type === 'cook') {
      p.face(act.obj);
      if (--act.timer > 0) return;
      act.timer = 4;
      p.lastActionTick = this.tickCount;
      const c = COOKING.find((c) => c.raw === act.raw)!;
      if (count(p.inventory, c.raw) === 0) { p.activity = null; return; }
      if (p.levels.cooking < c.level) { this.message(`You need Cooking level ${c.level}.`, 'warn'); p.activity = null; return; }
      remove(p.inventory, c.raw, 1);
      this.markItemUsed(c.raw);
      const lvl = p.levels.cooking;
      if (this.rng() < burnChance(c, lvl)) {
        add(p.inventory, 'burnt_food', 1);
        this.message(`You accidentally burn the ${item(c.cooked).name.toLowerCase()}.`);
      } else {
        add(p.inventory, c.cooked, 1);
        this.recordItemSource(c.cooked, `Cooked at ${act.obj.def.name}`);
        this.addXp('cooking', c.xp);
        this.message(`You cook the ${item(c.cooked).name.toLowerCase()}.`);
        this.emit({ type: 'make', item: c.cooked, qty: 1 });
      }
      this.touch();
      if (count(p.inventory, c.raw) === 0) p.activity = null;
      return;
    }
    if (act.type === 'offer') {
      if (--act.timer > 0) return;
      act.timer = 2;
      p.lastActionTick = this.tickCount;
      if (count(p.inventory, 'bones') === 0) { p.activity = null; return; }
      remove(p.inventory, 'bones', 1);
      const xp = item('bones').offerXp ?? 0;
      this.addXp('devotion', act.at === 'altar' && this.questStage('elder_stump') >= 100 ? xp * 1.5 : xp);
      this.sound('offer');
      this.message('The Lantern accepts your offering.');
      this.emit({ type: 'offer', at: act.at });
      this.touch();
      return;
    }
    if (act.type === 'make') {
      if (act.obj) p.face(act.obj);
      if (--act.timer > 0) return;
      const r = RECIPE[act.recipe];
      act.timer = r.ticks;
      p.lastActionTick = this.tickCount;
      const n = Math.min(this.canMake(r), r.batch ?? 1);
      if (n <= 0) { p.activity = null; return; }
      const made = r.qty * n;
      // the ingredients come out first, so their slots count as room for what's made
      const after = p.inventory.map((s) => (s ? { ...s } : null));
      for (const [id, q] of Object.entries(r.inputs)) remove(after, id, q * n);
      if (!hasRoomFor(after, r.output, made) && freeSlots(after) === 0) {
        this.message('Your inventory is too full.', 'warn'); p.activity = null; return;
      }
      for (const [id, q] of Object.entries(r.inputs)) remove(p.inventory, id, q * n);
      for (const id of Object.keys(r.inputs)) this.markItemUsed(id);
      if (r.tool) this.markItemUsed(r.tool);
      if (r.failure && p.levels[r.skill] < r.failure.below && this.rng() < r.failure.chance) {
        this.message(`You fail to make ${r.label.toLowerCase()}.`, 'warn');
        if (this.canMake(r) === 0) p.activity = null;
        this.touch();
        return;
      }
      this.giveItem(r.output, made);
      this.recordItemSource(r.output, `Made by ${SKILL_NAMES[r.skill]}`);
      this.addXp(r.skill, r.xp * n);
      this.message(r.verb);
      this.emit({ type: 'make', item: r.output, qty: made });
      if (this.canMake(r) === 0) p.activity = null;
      this.touch();
    }
  }

  // ─── combat ───

  private playerCombatant(): Combatant {
    const p = this.player;
    return {
      atkLevel: this.blessed(p.levels.attack, 'atk'),
      strLevel: this.blessed(p.levels.strength, 'str'),
      defLevel: this.blessed(p.levels.defence, 'def'),
      bonuses: this.bonuses, style: p.style,
      type: this.attackMode === 'melee' ? this.hitType : 'blunt',
      pierce: this.weaponFamily === 'flail' ? FLAIL_PIERCE : 0,
    };
  }

  /** A creature's side of a fight: its type of hit, and what it's weak to or resists. */
  /** Whether worn gear makes this creature take the player for its own (Grisk's crown and rats). */
  kin(n: Npc) {
    return Object.values(this.player.equipment).some((id) => id && item(id).equip?.kinship === n.def.sprite);
  }

  npcCombatant(n: Npc): Combatant {
    const c = n.def.combat!;
    return { atkLevel: c.atk, strLevel: c.str, defLevel: c.def, bonuses: c.bonuses, type: c.type, weakness: c.weakness, resist: c.resist };
  }

  startCombat(n: Npc) {
    if (!n.def.combat || n.dead) return;
    const p = this.player;
    p.combatTarget = n;
    p.activity = null;
  }

  /** Clear flight path for arrows and spells: walls stop them, water and open ground don't. */
  private lineOfSight(a: Pt, b: Pt): boolean {
    const n = Math.max(Math.abs(b.x - a.x), Math.abs(b.y - a.y));
    for (let i = 1; i < n; i++) {
      const x = Math.round(a.x + ((b.x - a.x) * i) / n), y = Math.round(a.y + ((b.y - a.y) * i) / n);
      const t = this.world.tile(x, y);
      if (t === '#' || t === 'x') return false;
    }
    return true;
  }

  inAttackRange(n: Npc): boolean {
    const r = this.attackRange;
    if (r <= 1 || this.attackMode === 'melee') {
      if (isCardinalAdjacent(this.player, n)) return true;
      // A bill reaches two tiles in a straight line, over a tile nothing stands on.
      if (r < 2) return false;
      const p = this.player, dx = n.x - p.x, dy = n.y - p.y;
      if (!((dx === 0 && Math.abs(dy) === 2) || (dy === 0 && Math.abs(dx) === 2))) return false;
      const mx = p.x + Math.sign(dx), my = p.y + Math.sign(dy);
      return this.world.walkable(mx, my) && !this.npcs.some((o) => !o.dead && o !== n && o.x === mx && o.y === my);
    }
    const d = chebyshev(this.player, n);
    return d >= 1 && d <= r && this.lineOfSight(this.player, n);
  }

  private processPlayerCombat() {
    const p = this.player;
    const n = p.combatTarget!;
    this.recordCreatureSeen(n);
    if (n.dead || n.curHp <= 0) { if (n.dead) p.combatTarget = null; return; }
    if (!this.inAttackRange(n)) {
      // Chase the target until it's in reach.
      const goals = neighbours4(n).filter((g) => this.world.walkable(g.x, g.y));
      p.path = findPath(this.world.walkable, p, goals, { target: n }) ?? [];
      if (!p.path.length) { p.combatTarget = null; this.message("I can't reach that.", 'warn'); return; }
      this.moveAlongPath();
      if (!this.inAttackRange(n)) return;
    }
    p.path = [];
    p.face(n);
    if (p.attackCooldown > 0) return;
    const mode = this.attackMode;
    const quality = this.playerHitQuality(n);
    if (mode === 'magic') { if (!this.castAt(n, quality)) return; }
    else if (mode === 'ranged') { if (!this.shootAt(n, quality)) return; }
    else {
      // A bane weapon (a boss unique) finds the weak spot of one kind of creature.
      const target = this.npcCombatant(n);
      const bane = p.equipment.weapon ? item(p.equipment.weapon).equip?.bane : undefined;
      if (bane && n.def.sprite === bane) target.weakness = this.hitType;
      const dmg = Math.min(n.curHp, rollMelee(this.playerCombatant(), target, this.rng));
      this.hit(n, dmg, quality);
      if (dmg > 0) this.recordCombatAttempt(n, this.playerHitTypes(), quality, quality ? this.discoveredAffinityType(n, quality) : undefined);
      this.hitBoss(n, dmg);
      if (dmg > 0 && n.curHp > 0 && this.weaponFamily === 'warhammer' && this.rng() < HAMMER_STAGGER) {
        n.staggeredUntil = Math.max(n.staggeredUntil, this.tickCount + 2);
        this.message(`${n.def.name} staggers under the blow.`);
      }
      const xp = meleeXp(p.style, dmg);
      for (const [s, v] of Object.entries(xp) as [Skill, number][]) this.addXp(s, v);
    }
    this.sound(mode === 'melee' ? 'swing' : mode === 'ranged' ? 'shot' : 'magic');
    p.attackCooldown = this.attackSpeed;
    p.lastAttackTick = this.tickCount;
    p.lastCombatTick = n.lastCombatTick = this.tickCount;
    if (!n.target) n.target = p;
    this.alertPack(n);
    if (mode === 'melee' && n.curHp <= 0) this.killNpc(n, 'melee');
  }

  /** Fire one arrow. It lands next tick; about half the arrows can be picked up again. */
  toggleStraightShot() {
    if (this.questStage('wolf_at_the_door') < 10) { this.message('You have not learned the Straight Shot yet.', 'warn'); return; }
    if (this.weaponFamily !== 'bow' && this.weaponFamily !== 'longbow') { this.message('The Straight Shot needs a bow.', 'warn'); return; }
    this.straightShot = !this.straightShot;
    this.message(this.straightShot ? 'Your next arrow will be a Straight Shot.' : 'You put the Straight Shot aside.');
    this.touch();
  }

  private shootAt(n: Npc, quality?: HitQuality): boolean {
    const p = this.player;
    const ammo = p.equipment.ammo;
    const sling = this.weaponFamily === 'sling';
    const crossbow = this.weaponFamily === 'crossbow';
    const weapon = sling ? 'sling' : crossbow ? 'crossbow' : 'bow';
    const what = sling ? 'sling stones' : crossbow ? 'bolts' : 'arrows';
    const fits = AMMO_FOR[this.weaponFamily];
    if (!ammo || p.ammoQty <= 0 || !item(ammo).equip?.bonuses.rngStr || (fits && !fits(ammo))) {
      this.message(ammo && fits && !fits(ammo)
        ? `Your ${weapon} can't fire ${item(ammo).name.toLowerCase()}. Equip ${what} instead.`
        : `You have no ${what} in your ammo slot. Equip some to use your ${weapon}.`, 'warn');
      p.combatTarget = null;
      return false;
    }
    const straight = this.straightShot && (this.weaponFamily === 'bow' || this.weaponFamily === 'longbow');
    if (straight && p.ammoQty < 2) {
      this.straightShot = false;
      this.message('A Straight Shot needs two arrows. Equip more arrows and try again.', 'warn');
      p.combatTarget = null;
      this.touch();
      return false;
    }
    this.straightShot = false;
    p.ammoQty -= straight ? 2 : 1;
    if (p.ammoQty <= 0) { delete p.equipment.ammo; this.message(`That was your last ${sling ? 'stone' : crossbow ? 'bolt' : 'arrow'}!`, 'warn'); }
    // A sling stone is a ranged hit that also counts as blunt for weaknesses.
    const shot: Shot = sling ? { type: 'ranged', also: 'blunt' } : { type: 'ranged' };
    const rolled = rollRanged(p.levels.ranged, this.bonuses, this.npcCombatant(n), this.rng, shot);
    const dmg = Math.min(n.curHp, straight ? Math.ceil(rolled * 1.25) : rolled);
    this.launch(n, dmg, 'ranged', sling ? 'stone' : 'arrow', sling ? '#a8a49a' : '#c8a878', quality);
    if (this.rng() < 0.5) this.dropGround(n.x, n.y, ammo, 1);
    this.addXp('ranged', dmg * 4);
    this.addXp('vitality', Math.round(dmg * 1.33 * 10) / 10);
    this.touch();
    return true;
  }

  /** Cast the selected spell, using up its glyphs. */
  private castAt(n: Npc, quality?: HitQuality): boolean {
    const p = this.player;
    const sp = SPELL[p.spell!];
    for (const [g, q] of Object.entries(sp.glyphs)) {
      if (count(p.inventory, g) < q) {
        this.message(`You don't have enough ${item(g).name.toLowerCase()}s to cast ${sp.name}.`, 'warn');
        p.combatTarget = null;
        return false;
      }
    }
    for (const [g, q] of Object.entries(sp.glyphs)) remove(p.inventory, g, q);
    const roll = rollMagic(p.levels.magic, this.bonuses, sp.maxHit, this.npcCombatant(n), this.rng, sp.element, this.weaponFamily === 'wand' ? ROD_POWER : 1);
    const echo = this.questStage('scratch_and_catch') >= 100 && this.map.id === 'mainland'
      && [...this.world.objects.values()].some((o) => o.def.id === 'singing_stone' && chebyshev(p, o) <= 5);
    const dmg = Math.min(n.curHp, Math.max(0, echo ? Math.ceil(roll * 1.15) : roll));
    this.launch(n, dmg, 'magic', 'spell', sp.color, quality);
    this.addXp('magic', sp.xp + dmg * 2);
    if (dmg > 0) this.addXp('vitality', Math.round(dmg * 1.33 * 10) / 10);
    this.touch();
    return true;
  }

  private launch(n: Npc, dmg: number, mode: AttackMode, kind: Projectile['kind'], color: string, quality?: HitQuality) {
    const p = this.player;
    // Reserve the damage now so a second shot can't overkill, but show it when the shot lands.
    n.curHp -= dmg;
    const attemptTypes = this.playerHitTypes();
    this.pendingHits.push({
      target: n, dmg, at: this.tickCount + 1, mode, quality,
      qualityType: quality ? this.discoveredAffinityType(n, quality) : undefined,
      attemptTypes,
    });
    this.projectiles.push({ fx: p.x, fy: p.y, tx: n.x, ty: n.y, kind, color, tick: this.tickCount });
  }

  private launchAtPlayer(n: Npc, dmg: number, mode: AttackMode, kind: Projectile['kind'], color: string) {
    this.pendingHits.push({ target: this.player, source: n, dmg, at: this.tickCount + 1, mode });
    this.projectiles.push({ fx: n.x, fy: n.y, tx: this.player.x, ty: this.player.y, kind, color, tick: this.tickCount });
  }

  private landProjectiles() {
    const due = this.pendingHits.filter((h) => h.at <= this.tickCount);
    if (!due.length) return;
    this.pendingHits = this.pendingHits.filter((h) => h.at > this.tickCount);
    for (const h of due) {
      if (h.target instanceof Npc) {
        const n = h.target;
        if (n.dead) continue;
        this.hit(n, h.dmg, h.quality, true);
        n.lastCombatTick = this.tickCount;
        if (h.dmg > 0) this.recordCombatAttempt(n, h.attemptTypes ?? [], h.quality, h.qualityType);
        this.hitBoss(n, h.dmg);
        if (n.curHp <= 0) this.killNpc(n, h.mode);
      } else {
        const p = h.target;
        if (p.curHp <= 0 || !h.source) continue;
        this.hit(p, Math.min(p.curHp, h.dmg));
        p.lastCombatTick = h.source.lastCombatTick = this.tickCount;
        this.touch();
        if (p.curHp <= 0) this.playerDeath();
      }
    }
  }

  private hit(m: Mob, dmg: number, quality?: HitQuality, reserved = false) {
    this.sound(dmg > 0 ? 'hit' : 'miss');
    if (!reserved) {
      if (m instanceof Npc) m.curHp -= dmg; else this.player.curHp -= dmg;
    }
    const offset = m.splats.filter((s) => this.tickCount - s.tick < 2).length;
    m.splats.push({ dmg, tick: this.tickCount, offset, quality });
    if (m.splats.length > 6) m.splats.shift();
  }

  private killNpc(n: Npc, mode: AttackMode) {
    const c = n.def.combat!;
    n.dead = true; // before resetBoss, which heals only a living boss
    if (n.def.boss) { this.message(`${n.def.name}: "${n.def.boss.defeat}"`, 'npc'); this.resetBoss(n); }
    if (n.summoned || n.questNpc) this.area.npcs = this.npcs.filter((m) => m !== n);
    n.target = null;
    n.respawnAt = this.tickCount + c.respawnTicks;
    if (this.player.combatTarget === n) this.player.combatTarget = null;
    this.pendingHits = this.pendingHits.filter((h) => h.target !== n);
    const drops = this.rollDrops(c.drops);
    this.sound(drops.some((d) => ITEMS[d.id].unique) ? 'rare' : 'defeat');
    this.noteNpcDrops(n, drops);
    for (const d of drops) this.dropGround(n.x, n.y, d.id, d.qty);
    this.emit({ type: 'kill', npc: n.def.id, mode });
    slayKill(this, n);
  }

  rollDrops(t: DropTable): Stack[] {
    const out: Stack[] = [];
    const qty = (min = 1, max = min) => min + Math.floor(this.rng() * (max - min + 1));
    for (const d of t.always ?? []) out.push({ id: d.item, qty: qty(d.min, d.max) });
    if (t.main?.length) {
      const total = t.main.reduce((s, e) => s + e.weight, 0);
      let r = this.rng() * total;
      for (const e of t.main) {
        r -= e.weight;
        if (r < 0) { if (e.drop) out.push({ id: e.drop.item, qty: qty(e.drop.min, e.drop.max) }); break; }
      }
    }
    for (const e of t.rare ?? []) if (this.rng() < 1 / e.chance) out.push({ id: e.drop.item, qty: qty(e.drop.min, e.drop.max) });
    return out;
  }

  // ─── NPC AI ───

  private occupied(x: number, y: number, self: Npc) {
    if (this.player.x === x && this.player.y === y) return true;
    return this.npcs.some((o) => o !== self && !o.dead && o.x === x && o.y === y);
  }

  private npcStep(n: Npc, toward: Pt) {
    let best: Pt | null = null;
    let bestD = Math.abs(n.x - toward.x) + Math.abs(n.y - toward.y);
    for (const g of neighbours4(n)) {
      if (!this.world.walkable(g.x, g.y) || this.occupied(g.x, g.y, n) || !this.withinWanderArea(n, g.x, g.y)) continue;
      const d = Math.abs(g.x - toward.x) + Math.abs(g.y - toward.y);
      if (d < bestD) { bestD = d; best = g; }
    }
    if (best) n.stepTo(best.x, best.y);
  }

  private withinWanderArea(n: Npc, x: number, y: number) {
    const a = n.wanderArea;
    return !a || (x >= a.x && y >= a.y && x < a.x + a.w && y < a.y + a.h);
  }

  private alertPack(n: Npc) {
    if (!n.packId) return;
    // Only the nearest couple of packmates close by answer the call, so a field of rats isn't one big fight.
    const near = this.npcs
      .filter((a) => a !== n && !a.dead && !a.target && a.packId === n.packId && chebyshev(a, n) <= PACK_CALL_RANGE && this.lineOfSight(a, this.player))
      .sort((a, b) => chebyshev(a, n) - chebyshev(b, n));
    for (const ally of near.slice(0, PACK_CALL_MAX)) ally.target = this.player;
  }

  /**
   * A townsperson's routine (docs/10 §4.3): walk to the next stop, stay a while milling about it,
   * then set off for the one after. The way is worked out once a leg, and again if they're pushed
   * off it. Uses the ambient random numbers, so the game's own are untouched.
   */
  private followRoute(n: Npc, route: RouteStop[]) {
    const stop = route[n.leg];
    if (n.waitUntil) {
      if (this.tickCount >= n.waitUntil) {
        n.leg = (n.leg + 1) % route.length;
        n.waitUntil = 0;
        n.walk = [];
        n.carry = route[n.leg].carry;
      } else if (this.ambientRng() < 0.06) { // milling about: a step to a free tile beside the stop
        const g = neighbours4(n)[Math.floor(this.ambientRng() * 4)];
        if (chebyshev(g, stop) <= 1 && this.world.walkable(g.x, g.y) && !this.occupied(g.x, g.y, n)) n.stepTo(g.x, g.y);
      }
      return;
    }
    const arrive = () => { n.waitUntil = this.tickCount + stop.wait; n.carry = undefined; n.walk = []; n.onWay = false; }; // and put it down
    if (n.x === stop.x && n.y === stop.y) { arrive(); return; }
    const next = n.walk[0];
    if (!next) {
      // A way runs out short of its stop only when the stop is taken or out of reach: stay here this round.
      if (n.onWay) { n.onWay = false; arrive(); return; }
      n.walk = findPath(this.world.walkable, n, [stop], { maxNodes: 12000, closestFallback: true }) ?? [];
      n.onWay = true;
      return;
    }
    if (chebyshev(next, n) !== 1) { n.walk = []; n.onWay = false; return; } // pushed off the way: find it again next tick
    if (this.occupied(next.x, next.y, n)) {
      // Someone's in the way. At the stop itself, this will do; otherwise now and then look for a
      // short way round them (a small search, so a crowd never costs much).
      if (next.x === stop.x && next.y === stop.y) { arrive(); return; }
      if (this.ambientRng() < 0.35) {
        const free = (x: number, y: number) => this.world.walkable(x, y) && !this.occupied(x, y, n);
        const round = findPath(free, n, [n.walk[Math.min(4, n.walk.length - 1)]], { maxNodes: 300 });
        if (round) n.walk = [...round, ...n.walk.slice(Math.min(4, n.walk.length - 1) + 1)];
      }
      return;
    }
    n.walk.shift();
    n.stepTo(next.x, next.y);
  }

  /**
   * Now and then a townsperson near the player says one of their lines in a bubble (docs/10 §4.3).
   * One bubble at a time, so the street never becomes a wall of text.
   */
  private chatter() {
    const p = this.player, t = this.tickCount;
    if (this.npcs.some((n) => n.say && t < n.say.until)) return;
    for (const n of this.npcs) {
      const lines = n.def.chatter;
      if (!lines || n.dead || n.talkingUntil > t || t < n.chatAt || chebyshev(n, p) > 7) continue;
      if (this.ambientRng() >= 0.02) continue;
      n.say = { text: lines[Math.floor(this.ambientRng() * lines.length)], until: t + 5 };
      n.chatAt = t + 60 + Math.floor(this.ambientRng() * 80);
      return;
    }
  }

  private processNpc(n: Npc) {
    // curHp can reach 0 a tick before death: an arrow or spell has reserved the killing blow but not landed yet.
    if (n.dead || n.curHp <= 0) return;
    const c = n.def.combat;
    const p = this.player;
    if (n.talkingUntil > this.tickCount) return;

    if (n.boss && !n.target) this.resetBoss(n); // the player left or fell: the fight starts over

    if (c && n.target) {
      this.recordCreatureSeen(n);
      const chase = c.chaseRange ?? (n.def.boss ? BOSS_CHASE_RANGE : CHASE_RANGE);
      if (chebyshev(n, n.spawn) > NPC_LEASH || chebyshev(n, p) > chase || p.curHp <= 0) { n.target = null; if (n.boss) this.resetBoss(n); return; }
      if (n.def.boss && this.bossTick(n)) return;
      if (n.staggeredUntil > this.tickCount) return;
      const mode = c.mode ?? 'melee';
      const range = mode === 'melee' ? 1 : Math.max(1, c.range ?? 5);
      const distance = chebyshev(n, p);
      const canAttack = mode === 'melee'
        ? isCardinalAdjacent(n, p)
        : distance > 0 && distance <= range && this.lineOfSight(n, p);
      if (!canAttack) {
        this.npcStep(n, p);
        return;
      }
      n.face(p);
      if (n.attackCooldown > 0) return;
      n.attackCooldown = c.speed;
      n.lastAttackTick = this.tickCount;
      p.lastCombatTick = n.lastCombatTick = this.tickCount;
      if (mode === 'ranged') {
        const dmg = rollRanged(c.atk, c.bonuses, this.playerCombatant(), this.rng);
        this.launchAtPlayer(n, dmg, mode, 'arrow', '#c8a878');
      } else if (mode === 'magic') {
        const colors: Record<string, string> = { gale: '#d8f0ff', tide: '#5ab0f0', stone: '#b8a888', ember: '#f08a3a' };
        const dmg = Math.max(0, rollMagic(c.atk, c.bonuses, c.maxHit ?? c.str, this.playerCombatant(), this.rng, c.element));
        this.launchAtPlayer(n, dmg, mode, 'spell', colors[c.element ?? ''] ?? '#d8c8f0');
      } else {
        let dmg = Math.min(p.curHp, rollMelee(this.npcCombatant(n), this.playerCombatant(), this.rng));
        // A quarterstaff turns aside one melee hit in five: it lands at half.
        if (dmg > 0 && this.weaponFamily === 'quarterstaff' && this.rng() < STAFF_PARRY) dmg = Math.floor(dmg / 2);
        this.hit(p, dmg);
        if (p.curHp <= 0) this.playerDeath();
      }
      this.touch();
      if (!p.combatTarget && !p.action && !p.path.length && p.autoRetaliate) p.combatTarget = n;
      return;
    }

    if (c?.aggressive && chebyshev(n, p) <= (c.aggroRange ?? 3) && (n.def.boss || this.combatLevel <= c.level * 2 + 1) && p.curHp > 0 && !(!n.def.boss && this.kin(n))) {
      n.target = p;
      this.alertPack(n);
      return;
    }

    if (n.heldUntil > this.tickCount) return; // bound by a glyph
    // A creature that won't be caught: hop to the free tile furthest from the player, most ticks.
    if (n.def.flee && chebyshev(n, p) <= n.def.flee) {
      if (this.rng() < 0.7) {
        const far = neighbours4(n).filter((q) => this.world.walkable(q.x, q.y) && !this.occupied(q.x, q.y, n) && this.withinWanderArea(n, q.x, q.y) && chebyshev(q, n.spawn) <= (n.def.wander ?? 0))
          .sort((a, b) => chebyshev(b, p) - chebyshev(a, p))[0];
        if (far && chebyshev(far, p) > chebyshev(n, p)) n.stepTo(far.x, far.y);
      }
      return;
    }
    if (n.route) { this.followRoute(n, n.route); return; }
    // Idle: drift back toward spawn if far, otherwise wander.
    const wander = n.def.wander ?? 0;
    if (chebyshev(n, n.spawn) > wander + 1 || !this.withinWanderArea(n, n.x, n.y)) { this.npcStep(n, n.spawn); return; }
    if (wander > 0 && this.rng() < 0.12) {
      const dirs = neighbours4(n);
      const g = dirs[Math.floor(this.rng() * 4)];
      if (chebyshev(g, n.spawn) <= wander && this.world.walkable(g.x, g.y) && !this.occupied(g.x, g.y, n) && this.withinWanderArea(n, g.x, g.y)) n.stepTo(g.x, g.y);
    }
  }

  // ─── bosses (docs/08 system 6) ───

  /**
   * A boss's turn: phase changes, then its telegraphed specials. Returns true while it is busy
   * (winding up, striking or stunned), which skips its ordinary attack and movement.
   */
  private bossTick(n: Npc): boolean {
    const b = n.def.boss!, t = this.tickCount, p = this.player;
    if (!n.boss) { n.boss = { phase: 0, cast: null, nextSpecial: t + 5, turn: 0, stunnedUntil: 0 }; this.bossSay(n, b.intro); }
    const s = n.boss;
    while (s.phase + 1 < b.phases.length && n.curHp / n.maxHp <= b.phases[s.phase + 1].below) {
      const ph = b.phases[++s.phase];
      s.turn = 0;
      if (ph.line) this.bossSay(n, ph.line);
      if (ph.summon) { this.summon(n, ph.summon.npc, ph.summon.count); s.calledAt = t; }
    }
    if (t < s.stunnedUntil) return true;
    if (s.cast) {
      if (t < s.cast.release) return true;
      const { atk, tiles } = s.cast;
      s.cast = null;
      s.struck = { atk, tick: t, tiles };
      s.nextSpecial = t + atk.cooldown;
      n.lastAttackTick = t;
      n.attackCooldown = Math.max(n.attackCooldown, 2);
      // Judged on where the player stands after their move this tick (they move before the boss
      // acts): a step off on the landing tick itself dodges (tick dodging), a step onto a marked
      // tile on that tick is hit. The telegraph fills a tick early so that last tick is the
      // window, and the boss fight marks the player's true and next tiles (docs/12 §1.4).
      if (tiles.some((q) => q.x === p.x && q.y === p.y)) {
        // A share of max HP: Defence and armour don't soften it, so dodging matters at any tier.
        this.hit(p, Math.min(p.curHp, Math.ceil(atk.share * p.maxHp)));
        p.lastCombatTick = t;
        this.touch();
        if (p.curHp <= 0) this.playerDeath();
      }
      return true;
    }
    const ph = b.phases[s.phase];
    if (t >= s.nextSpecial && ph.attacks.length) {
      const atk = b.attacks.find((a) => a.id === ph.attacks[s.turn % ph.attacks.length])!;
      if (chebyshev(n, p) <= (atk.shape === 'area' ? 4 : 1)) {
        s.turn++;
        const tiles: Pt[] = [];
        if (atk.shape === 'area') {
          const r = atk.r ?? 1;
          for (let y = p.y - r; y <= p.y + r; y++) for (let x = p.x - r; x <= p.x + r; x++) if (this.world.walkable(x, y)) tiles.push({ x, y });
        } else tiles.push(...neighbours8(n).filter((q) => this.world.walkable(q.x, q.y)));
        s.cast = { atk, release: t + atk.windup, tiles };
        n.face(p);
        this.message(atk.interrupt ? `${atk.line} Hit him to interrupt, or get clear!` : `${atk.line} Get off the marked ground!`, 'warn');
        this.touch();
        return true;
      }
    }
    return false;
  }

  /** A damaging hit during an interruptible wind-up cancels it and stuns the boss. */
  private hitBoss(n: Npc, dmg: number) {
    const cast = n.boss?.cast;
    if (!cast?.atk.interrupt || dmg <= 0) return;
    n.boss!.cast = null;
    n.boss!.stunnedUntil = this.tickCount + cast.atk.interrupt;
    n.boss!.nextSpecial = this.tickCount + cast.atk.interrupt + cast.atk.cooldown;
    this.message(`You knock ${n.def.name} off balance! He's dazed.`, 'quest');
  }

  /** A boss shout: over its head for a few ticks, and in chat. */
  private bossSay(n: Npc, text: string) {
    n.say = { text, until: this.tickCount + 6 };
    this.message(`${n.def.name}: "${text}"`, 'npc');
  }

  /** Call in adds next to the boss. They attack at once and don't respawn. */
  private summon(boss: Npc, id: string, count: number) {
    const spots = [...neighbours8(boss), ...neighbours8(boss).flatMap((q) => neighbours4(q))]
      .filter((q, i, all) => all.findIndex((o) => o.x === q.x && o.y === q.y) === i && this.world.walkable(q.x, q.y) && !this.occupied(q.x, q.y, boss));
    for (let i = 0; i < count && i < spots.length; i++) {
      const add = new Npc(NPCS[id], spots[i * 2 < spots.length ? i * 2 : i]);
      add.summoned = true;
      add.target = this.player;
      this.npcs.push(add);
    }
  }

  /** The fight is over without a winner: heal the boss, send its adds away. */
  private resetBoss(n: Npc) {
    n.boss = null;
    n.say = null;
    if (!n.dead) n.curHp = n.maxHp;
    this.area.npcs = this.npcs.filter((m) => !m.summoned);
    this.pendingHits = this.pendingHits.filter((h) => !(h.target instanceof Npc && h.target.summoned)); // no loot from an arrow still in flight
    if (this.player.combatTarget?.summoned) this.player.combatTarget = null;
  }

  // ─── death ───

  private playerDeath() {
    const p = this.player;
    this.message('Oh dear, you are dead!', 'warn');
    this.sound('defeat');
    const keepCount = p.blessings.includes('protect_item') && this.questStage('elder_stump') >= 100 ? 4 : 3;
    // Gather everything; keep the most valuable stacks (by unit value).
    const all: Stack[] = [];
    for (const s of p.inventory) if (s) all.push({ ...s });
    for (const slot of EQUIP_SLOTS) { const id = p.equipment[slot]; if (id) all.push({ id, qty: slot === 'ammo' ? p.ammoQty : 1 }); }
    p.ammoQty = 0;
    p.blessings = [];
    p.devPoints = p.levels.devotion;
    this.pendingHits = [];
    all.sort((a, b) => item(b.id).value - item(a.id).value);
    const kept = all.slice(0, keepCount);
    const lost = all.slice(keepCount);

    p.inventory = emptyInventory();
    p.equipment = {};
    for (const s of kept) add(p.inventory, s.id, s.qty);

    // Replace any old gravestone, on whichever map it was left.
    const old = this.gravestoneAt;
    if (old) { old.area.world.objects.delete(old.area.world.key(old.obj.x, old.obj.y)); this.message('Your previous gravestone has crumbled.', 'warn'); }
    if (lost.length) {
      const pos = this.world.nearestFree(p.x, p.y);
      const def = OBJECTS.gravestone;
      this.world.objects.set(this.world.key(pos.x, pos.y), {
        x: pos.x, y: pos.y, def, base: def, restoreAt: 0, items: lost, expiresAt: this.tickCount + GRAVESTONE_TICKS,
      });
      this.message('Your items are in a gravestone where you died. It will last 20 minutes.', 'warn');
    }
    for (const n of this.npcs) if (n.target === p) n.target = null;
    p.curHp = p.maxHp;
    p.splats = [];
    // Respawn at home: Brindlewick's chapel once you've reached it, Saltmarrow before that.
    const home = this.areaFor(this.respawnMap)!;
    if (home === this.area) this.teleport(home.map.respawn.x, home.map.respawn.y);
    else this.enterMap(home.map.id, home.map.respawn.x, home.map.respawn.y);
    this.touch();
  }

  /** The map the player respawns on: one whose home area they have reached (Brindlewick), else the home map. */
  get respawnMap(): string {
    return this.player.flags.home_mainland ? 'mainland' : this.homeMap;
  }

  /** Reaching a map's home area makes it where you respawn. */
  private checkHomeArea() {
    const a = this.map.homeArea, p = this.player, flag = `home_${this.map.id}`;
    if (!a || p.flags[flag] || p.x < a.x || p.y < a.y || p.x >= a.x + a.w || p.y >= a.y + a.h) return;
    p.flags[flag] = true;
    this.message(`Welcome to ${a.name}. From now on, if you fall, you'll wake at its chapel.`, 'quest');
  }

  /** Coins Gravedigger Moss charges to fetch your gravestone: 5% of what's in it, at least 10. */
  gravestoneFee(): number {
    const gs = this.gravestoneAt;
    if (!gs?.obj.items) return 0;
    const value = gs.obj.items.reduce((n, s) => n + item(s.id).value * s.qty, 0);
    return Math.max(10, Math.ceil(value * 0.05));
  }

  /**
   * Have your gravestone's contents brought to your bank, for gravestoneFee() coins from your bag,
   * then your bank. Returns false (with a message) if there's nothing to fetch or you can't pay.
   */
  fetchGravestone(): boolean {
    const gs = this.gravestoneAt;
    if (!gs?.obj.items) { this.message("You don't have a gravestone anywhere."); return false; }
    const fee = this.gravestoneFee();
    const p = this.player;
    const bag = count(p.inventory, 'coins');
    const banked = p.bank.find((b) => b.id === 'coins');
    if (bag + (banked?.qty ?? 0) < fee) { this.message(`You need ${fee} coins for that.`, 'warn'); return false; }
    const fromBag = Math.min(bag, fee);
    remove(p.inventory, 'coins', fromBag);
    if (fee > fromBag && banked) banked.qty -= fee - fromBag;
    p.bank = p.bank.filter((b) => b.qty > 0);
    for (const s of gs.obj.items) {
      const b = p.bank.find((x) => x.id === s.id);
      if (b) b.qty += s.qty; else p.bank.push({ id: s.id, qty: s.qty });
    }
    gs.area.world.objects.delete(gs.area.world.key(gs.obj.x, gs.obj.y));
    this.message(`Moss sends a lad for your things. They're in your bank now. (${fee} coins)`, 'quest');
    this.touch();
    return true;
  }

  /** The player's gravestone and the map it's on, wherever it is. */
  get gravestoneAt(): { area: Area; obj: WorldObject } | undefined {
    for (const area of this.areas.values()) for (const obj of area.world.objects.values()) if (obj.def.id === 'gravestone') return { area, obj };
    return undefined;
  }

  /** The gravestone on the current map, if there is one (for the map markers). */
  get gravestone(): WorldObject | undefined {
    const gs = this.gravestoneAt;
    return gs?.area === this.area ? gs.obj : undefined;
  }
}
