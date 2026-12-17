import type { Game } from './game';
import type { AttackMode } from './combat';
import type { Npc, WorldObject } from './entities';
import type { Label } from '../data/trees';

export interface DialogueOption {
  text: string | ((g: Game) => string);
  next: string | null; // null ends the conversation
  if?: (g: Game) => boolean;
  /** Runs when chosen, after the conversation moves on (or ends). `npc` is who you were talking to. */
  action?: (g: Game, npc: Npc) => void;
}

export interface DialogueNode {
  speaker: 'npc' | 'player';
  text: string | ((g: Game) => string);
  next?: string;
  options?: DialogueOption[];
  /** Runs when the node is shown. */
  action?: (g: Game) => void;
}

export interface DialogueDef {
  /** Chooses the opening node from game state (quest stage, flags...). */
  start: (g: Game, npc: Npc) => string;
  nodes: Record<string, DialogueNode>;
}

export interface ActiveDialogue {
  def: DialogueDef;
  npc: Npc;
  nodeId: string;
}

/** One place a quest sends you (see `QuestDef.markers`). */
export interface QuestMarker {
  npc?: string; x?: number; y?: number; map?: string; label: string;
  done?: (g: Game) => boolean;
  /** Shows a running count after the label in the tracker: quest var `key` out of `need`. */
  count?: { key: string; need: number };
}

export interface QuestDef {
  id: string;
  name: string;
  /** The tier's label on the difficulty ladder (data/trees.ts `LADDER`); side quests pick one. */
  difficulty: Label;
  renown: number;
  /** Where/how the quest begins, shown before it's started. */
  start: string;
  requirements: string[];
  /** Reward summary shown in the journal. */
  rewards: string[];
  /** Journal text per stage. Stage 0 = not started; reached stages show as a step log. */
  journal: Record<number, string>;
  completeStage: number;
  /**
   * Where to go at each stage, for the map's quest markers: an NPC (tracked as they move) or a fixed
   * tile, on map `map` (the home map, Saltmarrow, when left out). Stage 0 is where the quest starts.
   * A stage with several things to do lists one marker each; `done` hides a marker once its part is
   * finished, before the stage moves on.
   */
  markers?: Record<number, QuestMarker | QuestMarker[]>;
  /** A short tracker line for a stage, when its marker label doesn't read as one (else the labels, else the journal's first sentence). */
  objective?: Record<number, string>;
  /**
   * Quest helpers: the task to finish at a stage, worked out by the game (visits and talks) or handed
   * in through dialogue (`g.handIn`). The tracker and journal show its progress.
   */
  tasks?: Record<number, QuestTask>;
  /** Reacts to things the player does (kills, crafting, offerings...) to advance stages. */
  onEvent?: (g: Game, ev: QuestEvent) => void;
  /**
   * Hooks for quest objects and items (called for every quest, started or not; return true when
   * handled): using an object, using an item on an object, NPC or other item, and an item's own
   * action (`ItemDef.use`, such as Hum).
   */
  onObject?: (g: Game, o: WorldObject, option: string) => boolean;
  onUseItem?: (g: Game, itemId: string, on: { obj?: WorldObject; npc?: Npc; item?: string }) => boolean;
  onItem?: (g: Game, itemId: string, slot: number) => boolean;
  /** Called every tick while the quest is in progress (fuses, timers). */
  onTick?: (g: Game) => void;
  /** NPCs that come and go with the quest: present on their map only while `when` holds. */
  npcs?: QuestNpc[];
  /** Marks on the world (lit posts, a tied sheaf): applied on entering a map and on every stage change. */
  onArea?: (g: Game) => void;
}

export interface QuestNpc { npc: string; map: string; x: number; y: number; when: (g: Game) => boolean }

export type QuestEvent =
  | { type: 'kill'; npc: string; mode: AttackMode }
  | { type: 'make'; item: string; qty: number }
  | { type: 'offer'; at: string }
  | { type: 'give_back'; item: string }
  | { type: 'bless'; id: string }
  | { type: 'deposit'; item: string }
  /** Caught stealing from a stall (`shop` is the stall's shop). */
  | { type: 'caught'; shop: string }
  /** A pickpocket attempt on `npc`. */
  | { type: 'steal'; npc: string; ok: boolean }
  /** Something gathered (picked, mined, caught). */
  | { type: 'gather'; item: string };

/** A place to walk to: within `r` tiles (default 3) of (x, y) on map `map` (the home map if left out). */
export interface QuestPlace { id: string; x: number; y: number; map?: string; r?: number; label: string }

/**
 * What a stage asks for. `next` is the stage it moves to when done, with `done` as the chat message.
 * - visit: walk near every place (any order)
 * - talk: talk to every NPC listed (any order); the stage moves on when the last talk ends
 * - bring: have these items in the bag, then hand them to `to` in dialogue (`g.handIn`)
 *   (a final hand-in has `next` = the last stage, and the dialogue calls `completeQuest`)
 */
export type QuestTask =
  | { kind: 'visit'; places: QuestPlace[]; next: number; done: string }
  | { kind: 'talk'; npcs: string[]; next: number; done: string }
  | { kind: 'bring'; items: Record<string, number>; to: string; next: number; done?: string };
