import type { Game } from './game';
import type { AttackMode } from './combat';
import type { Npc } from './entities';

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

export interface QuestDef {
  id: string;
  name: string;
  difficulty: 'Novice' | 'Adept' | 'Veteran' | 'Master' | 'Legend';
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
   * Where to go at each stage, for the world map's quest markers: an NPC (tracked as they move)
   * or a fixed tile, on map `map` (the home map, Saltmarrow, when left out). Stage 0 is where the
   * quest starts.
   */
  markers?: Record<number, { npc?: string; x?: number; y?: number; map?: string; label: string }>;
  /** Reacts to things the player does (kills, crafting, offerings...) to advance stages. */
  onEvent?: (g: Game, ev: QuestEvent) => void;
}

export type QuestEvent =
  | { type: 'kill'; npc: string; mode: AttackMode }
  | { type: 'make'; item: string; qty: number }
  | { type: 'offer' }
  | { type: 'bless'; id: string }
  | { type: 'deposit'; item: string };
