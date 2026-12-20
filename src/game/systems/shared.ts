import type { MapData } from '../../data/maps/builder';
import type { BossType } from '../../data/npcs';
import type { CookDef } from '../../data/objects';
import type { Affinity, AttackMode } from '../combat';
import type { Npc, Player, GroundItem } from '../entities';
import type { Skill } from '../skills';
import type { World } from '../world';
import type { Critter } from '../critters';


export type MessageKind = 'game' | 'quest' | 'level' | 'warn' | 'npc';
export interface GameMessage { text: string; kind: MessageKind; tick: number }
/** An XP gain for the UI to show; the UI takes these off the queue as it displays them. */
export interface XpDrop { skill: Skill; amount: number }

export const GROUND_ITEM_TICKS = 300;
export const NPC_LEASH = 12;
/** How far away you can get before a creature gives up the chase (see `chaseRange`). */
export const CHASE_RANGE = 8;
export const BOSS_CHASE_RANGE = 12;
/** A struck creature calls at most this many packmates, from within this many tiles of it. */
export const PACK_CALL_MAX = 2;
export const PACK_CALL_RANGE = 6;
export const MAX_MESSAGES = 100;
/** Sales worth at least this many coins ask for confirmation first. */
export const SELL_CONFIRM_COINS = 500;
/** Undisplayed XP drops kept at most (only reached when no UI is draining the queue, e.g. tests). */
export const MAX_XP_DROPS = 50;
export type HitQuality = 'weak' | 'resist';
export const BOSS_TYPE_NAMES: Record<BossType, string> = {
  damage: 'damage check', technical: 'technical', gear: 'gear check', skill: 'skill check', endurance: 'endurance',
};
export interface PendingHit {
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
export const SIGHT = 10;

/** Chance of burning food at the level it can first be cooked. */
export const BURN_START = 1 / 3;

/** Chance of burning `c` at Cooking level `lvl`: BURN_START at its level, falling to 0 at its stopBurn level. */
export function burnChance(c: CookDef, lvl: number): number {
  return lvl >= c.stopBurn ? 0 : BURN_START * (1 - (lvl - c.level) / (c.stopBurn - c.level));
}

/** How far a glyph can be thrown at a creature. */
export const GLYPH_REACH = 4;
