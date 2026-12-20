import { DIALOGUES } from '../../data/dialogues';
import type { BossSetup, BossType } from '../../data/npcs';
import type { ActiveDialogue, DialogueOption } from '../dialogue';
import type { Npc } from '../entities';
import { SKILL_NAMES, type Skill } from '../skills';
import type { Critter } from '../critters';
import { BOSS_TYPE_NAMES } from './shared';
import type { Game } from '../game';

export function examineCritter(game: Game, c: Critter) {
  game.message(c.def.examine);
}

export function examineNpc(game: Game, n: Npc) {
  const lvl = n.def.combat ? ` (level ${n.def.combat.level})` : '';
  game.message(`${n.def.examine}${lvl}`);
  if (n.def.combat?.hint) {
    game.message(n.def.combat.hint);
    const entry = game.recordCreatureSeen(n);
    if (entry && n.def.combat.weakness) entry.weakness = n.def.combat.weakness;
    if (entry && n.def.combat.resist) entry.resist = n.def.combat.resist;
  }
  if (n.def.boss) game.message(game.bossGuidance(n.def.boss.type, n.def.boss.secondaryType, n.def.boss.setup));
  game.touch();
}

export function bossGuidance(_game: Game, type: BossType, secondary?: BossType, setup?: BossSetup): string {
  const kinds = [BOSS_TYPE_NAMES[type], ...(secondary ? [BOSS_TYPE_NAMES[secondary]] : [])].join(' · ');
  if (!setup) return `Fight type: ${kinds}.`;
  const levels = Object.entries(setup.levels).map(([skill, level]) => `${SKILL_NAMES[skill as Skill]} ${level}`).join(', ');
  return `Fight type: ${kinds}. Simulator setup: ${levels} and food worth ${setup.foodHeals} total healing.`;
}

export function startDialogue(game: Game, npc: Npc) {
  const def = npc.def.dialogue ? DIALOGUES[npc.def.dialogue] : undefined;
  if (!def) { game.message(`${npc.def.name} doesn't seem interested in talking.`); return; }
  npc.talkingUntil = game.tickCount + 9999;
  npc.face(game.player);
  game.player.face(npc);
  game.showNode({ def, npc, nodeId: def.start(game, npc) });
  game.noteTalk(npc.def.id);
}

export function showNode(game: Game, d: ActiveDialogue) {
  game.dialogue = d;
  d.def.nodes[d.nodeId].action?.(game);
  game.touch();
}

export function dialogueText(game: Game): string {
  const n = game.dialogueNode;
  if (!n) return '';
  return typeof n.text === 'function' ? n.text(game) : n.text;
}

/** The options the player can pick now, with their text worked out. */
export function dialogueOptions(game: Game): (DialogueOption & { text: string })[] {
  return (game.dialogueNode?.options ?? []).filter((o) => !o.if || o.if(game))
    .map((o) => ({ ...o, text: typeof o.text === 'function' ? o.text(game) : o.text }));
}

/** Continue (no options) or choose an option index. */
export function advanceDialogue(game: Game, optionIndex?: number) {
  const d = game.dialogue;
  if (!d) return;
  const node = d.def.nodes[d.nodeId];
  let next: string | null | undefined = node.next;
  let chosen: DialogueOption | undefined;
  if (node.options) {
    if (optionIndex === undefined) return;
    chosen = game.dialogueOptions()[optionIndex];
    next = chosen?.next;
  }
  if (next) game.showNode({ ...d, nodeId: next });
  else game.endDialogue();
  chosen?.action?.(game, d.npc);
}

export function endDialogue(game: Game) {
  if (game.dialogue) game.dialogue.npc.talkingUntil = game.tickCount + 3;
  game.dialogue = null;
  game.finishTalks();
  game.touch();
}
