import type { BossAttack, Look, NpcDef } from '../data/npcs';
import type { RouteStop } from '../data/maps/builder';
import type { ObjectDef, ResourceDef } from '../data/objects';
import type { EquipSlot } from '../data/items';
import type { Affinity, MeleeStyle } from './combat';
import { type Path, shardPassive } from '../data/shards';
import type { Inventory, Stack } from './inventory';
import type { Pt } from './pathfinding';
import type { Skill } from './skills';

export type Facing = 'down' | 'up' | 'left' | 'right';

export interface Splat { dmg: number; tick: number; offset: number; quality?: 'weak' | 'resist' }
export interface TileArea { x: number; y: number; w: number; h: number }
export interface BestiaryEntry {
  kills: number;
  tried: Affinity[];
  drops: string[];
  weakness?: Affinity;
  resist?: Affinity;
}

export abstract class Mob {
  /** Previous tile, used for smooth interpolation between ticks. */
  px: number;
  py: number;
  facing: Facing = 'down';
  splats: Splat[] = [];
  lastCombatTick = -999;
  attackCooldown = 0;
  /** Set on the tick a mob swings, for the attack lunge animation. */
  lastAttackTick = -999;
  /** A line shown over the head until tick `until` (boss shouts). */
  say: { text: string; until: number } | null = null;

  constructor(public x: number, public y: number) {
    this.px = x;
    this.py = y;
  }

  abstract get hp(): number;
  abstract get maxHp(): number;

  stepTo(nx: number, ny: number) {
    const dx = nx - this.x, dy = ny - this.y;
    if (Math.abs(dx) >= Math.abs(dy) && dx !== 0) this.facing = dx > 0 ? 'right' : 'left';
    else if (dy !== 0) this.facing = dy > 0 ? 'down' : 'up';
    this.x = nx;
    this.y = ny;
  }

  face(t: Pt) {
    const dx = t.x - this.x, dy = t.y - this.y;
    if (Math.abs(dx) >= Math.abs(dy) && dx !== 0) this.facing = dx > 0 ? 'right' : 'left';
    else if (dy !== 0) this.facing = dy > 0 ? 'down' : 'up';
  }
}

export class Npc extends Mob {
  curHp: number;
  dead = false;
  respawnAt = 0;
  target: Player | null = null;
  talkingUntil = 0;
  /** Poisoned by a Rotwood arrow: ticks of poison left (a hit point lost every third). */
  poisoned = 0;
  /** Called in by a boss: removed when it dies, never respawns. */
  summoned = false;
  /** A boss's fight state while it is engaged (null when idle). */
  boss: BossState | null = null;
  /** Held still (a binding glyph) until this tick. */
  heldUntil = 0;
  /** A warhammer stagger delays ordinary attacks and movement until this tick. */
  staggeredUntil = 0;
  /** Spawned by a quest (QuestDef.npcs): removed again when the quest no longer wants it. */
  questNpc = false;
  /** A routine (docs/10 §4.3): the stops, the one it's headed for, and when it moves on from there. */
  route: RouteStop[] | null = null;
  /** Optional movement bounds supplied by this map spawn. */
  wanderArea: TileArea | null = null;
  /** Creatures with the same pack id help each other into combat. */
  packId: string | null = null;
  leg = 0;
  waitUntil = 0;
  /** The way to the next stop, worked out when it sets off (and again if it's pushed off it). */
  walk: Pt[] = [];
  /** Set off along `walk` toward the stop (so an empty `walk` means it got as near as it can). */
  onWay = false;
  /** What it carries on this leg, drawn in its arms. */
  carry: RouteStop['carry'] = undefined;
  /** No chatter before this tick. */
  chatAt = 0;
  readonly uid: number;
  private static nextUid = 1;

  constructor(public def: NpcDef, public spawn: Pt) {
    super(spawn.x, spawn.y);
    this.curHp = def.combat?.hp ?? 1;
    this.uid = Npc.nextUid++;
    if (def.face) this.facing = def.face;
  }
  get hp() { return this.curHp; }
  get maxHp() { return this.def.combat?.hp ?? 1; }
}

export interface WorldObject {
  x: number;
  y: number;
  def: ObjectDef;
  /** The object this tile reverts to after depletion. */
  base: ObjectDef;
  restoreAt: number;
  /** Gravestone contents. */
  items?: Stack[];
  expiresAt?: number;
  /** The tick an alarm gong last rang. */
  rungAt?: number;
  /** A ballista's bolts left, and the tick it can fire again. */
  charges?: number;
  readyAt?: number;
}

export interface GroundItem { x: number; y: number; id: string; qty: number; expiresAt: number; uid: number }

export type PlayerAction =
  | { type: 'object'; obj: WorldObject; option: string }
  | { type: 'npc'; npc: Npc; option: 'Attack' | 'Talk-to' | 'Pickpocket' | 'Trade' }
  | { type: 'pickup'; gi: GroundItem }
  | { type: 'use-on-object'; itemId: string; obj: WorldObject }
  | { type: 'use-on-npc'; itemId: string; npc: Npc };

export type Activity =
  | { type: 'gather'; obj: WorldObject; res: ResourceDef; timer: number; giveBack?: boolean }
  | { type: 'cook'; obj: WorldObject; raw: string; timer: number }
  | { type: 'offer'; timer: number; at: string }
  | { type: 'make'; recipe: string; obj?: WorldObject; timer: number; /** Crafts still to do, when an amount was chosen (else until the materials run out). */ left?: number };

/** An arrow or spell in flight; it lands (and the hit splat appears) one tick after it was fired. */
export interface Projectile { fx: number; fy: number; tx: number; ty: number; kind: 'arrow' | 'stone' | 'spell'; color: string; tick: number }

export class Player extends Mob {
  name = 'Adventurer';
  xp = {} as Record<Skill, number>;
  levels = {} as Record<Skill, number>;
  curHp = 10;
  inventory!: Inventory;
  equipment: Partial<Record<EquipSlot, string>> = {};
  bank: Stack[] = [];
  style: MeleeStyle = 'accurate';
  /** How many of the item in the ammo slot are equipped (the slot only stores the id). */
  ammoQty = 0;
  /** Spell cast instead of melee/ranged attacks, or null. */
  spell: string | null = null;
  devPoints = 1;
  /** Fractional point drain carried between ticks. */
  devDrain = 0;
  blessings: string[] = [];
  autoRetaliate = true;
  running = false;
  runEnergy = 100;
  path: Pt[] = [];
  /** The tile the player clicked, for the click marker. */
  destination: Pt | null = null;
  action: PlayerAction | null = null;
  activity: Activity | null = null;
  /** Tick of the last skilling attempt (a swing of the axe, a hammer blow), for the swing animation. */
  lastActionTick = -999;
  combatTarget: Npc | null = null;
  eatCooldownUntil = 0;
  stunnedUntil = 0;
  /** Direction held on the joystick / keyboard, or null. */
  /** Joystick / keys direction. `slideY`: when the diagonal is blocked, slide along y first. */
  heldDir: { dx: number; dy: number; slideY?: boolean } | null = null;
  /** A direction pressed and let go between two ticks: still worth one step on the next tick. */
  tapDir: { dx: number; dy: number; slideY?: boolean } | null = null;
  /** Whether the held direction has moved (or turned) the player yet. */
  heldUsed = false;
  quests: Record<string, number> = {};
  /** Quests pinned to the on-screen tracker, in the order they were pinned. */
  trackedQuests: string[] = [];
  questVars: Record<string, Record<string, number>> = {};
  flags: Record<string, boolean> = {};
  /** Standing with factions and peoples, −1000 to +1000 (docs/07 §2). */
  standing: Record<string, number> = {};
  /** Weapon-art energy, 0 to 100: a Downright Blow costs 50, and it fills 10 every 30 seconds (docs/03). */
  special = 100;
  /** The Path chosen at each Shard recovered (data/shards.ts), by Shard number. */
  paths: Record<number, Path> = {};
  /** Kills of each Shard boss since a set piece last dropped: after enough, the next one is certain. */
  shardMisses: Record<number, number> = {};
  /** Ore kept in the ore box, by item id. */
  oreBox: Record<string, number> = {};
  /** Lore journal: ids of the old-text pieces found (data/lore.ts). */
  lore: string[] = [];
  /** World-map fog: per map id, one byte per FOG_CELL square, 1 once seen. */
  explored: Record<string, Uint8Array> = {};
  /** Item ids marked as junk: shops offer to sell all of them in one tap. */
  junk: string[] = [];
  /** Blessings the Devotion tab and orb switch on and off together. */
  favBlessings: string[] = [];
  /** The tick from which Lantern's Return (the home teleport) can be cast again. */
  homeTpAt = 0;
  /** The current Slaying contract (data/slaying.ts): which creatures, and how many are left. */
  slayTask: { task: string; left: number; total: number } | null = null;
  /** Learned creature facts, keyed by NPC id. Unknown entries are never shown in the book. */
  bestiary: Record<string, BestiaryEntry> = {};
  /** Items held or examined, and item/source knowledge learned from people or play. */
  seenItems: string[] = [];
  toldItems: string[] = [];
  wornItems: string[] = [];
  itemSources: Record<string, string[]> = {};
  usedItems: string[] = [];
  /** Unique drops collected, retained after the item is spent or sold. */
  collectionLog: Record<string, number> = {};
  bossWarnings: string[] = [];
  appearance: Look = { skin: '#f8d6b8', hair: '#4a3426', hairStyle: 'spiky', eyes: '#3a2a1e', shirt: '#c8503a', legs: '#4a5a78', boots: '#5a3a24' };

  get hp() { return this.curHp; }
  get maxHp() { return Math.max(1, Math.round((this.levels.vitality ?? 10) * (1 - shardPassive(this.paths).maxHp))); }
}

/** A boss mid-fight: its phase, the special it is winding up, and when it may start the next. */
export interface BossState {
  phase: number;
  /** The special being wound up: it strikes `tiles` on tick `release`. */
  cast: { atk: BossAttack; release: number; tiles: Pt[] } | null;
  nextSpecial: number;
  /** Which special of the phase's list comes next. */
  turn: number;
  stunnedUntil: number;
  /** The last special to land, for its strike pose and impact (renderer only). */
  struck?: { atk: BossAttack; tick: number; tiles: Pt[] };
  /** When it last called in adds, for its calling pose. */
  calledAt?: number;
  /** When the saplings last healed it, so the chat line is said once a wave. */
  regrewAt?: number;
}
