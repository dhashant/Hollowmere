import type { DialogueDef } from '../../../../game/dialogue';

/** Order among the auto-discovered content files (data/registry.ts): after Hobb's Company discount line. */
export const PACK_ORDER = 40;

/** *Hammer Time*: Hobb's rush order of daggers, and what it teaches. */
export function extendSmithingDialogues(all: Record<string, DialogueDef>) {
  const hobb = all.hobb;
  const hobbStart = hobb.start;
  hobb.start = (g, npc) => g.questStage('hammer_time') === 10 && g.canHandIn('hammer_time') ? 'ht_done' : hobbStart(g, npc);
  hobb.nodes.a.options = [
    { text: 'Any rush orders?', next: 'ht_intro', if: (g) => g.questStage('hammer_time') === 0 && g.questStage('ore_and_anvil') >= 100 },
    { text: 'Remind me about the daggers.', next: 'ht_remind', if: (g) => g.questStage('hammer_time') === 10 },
    ...(hobb.nodes.a.options ?? []),
  ];
  hobb.nodes.ht_intro = {
    speaker: 'npc', text: 'Now you mention it. The militia want five bronze daggers and my apprentice has gone to his mother’s. Smith them at the anvil and I will show you a trick that will save your thumbs.',
    options: [{ text: 'I will do it.', next: 'ht_accept' }, { text: 'Not now.', next: null }],
  };
  hobb.nodes.ht_accept = { speaker: 'npc', text: 'Five bronze daggers. Bring them here.', action: (g) => g.setQuestStage('hammer_time', 10) };
  hobb.nodes.ht_remind = { speaker: 'npc', text: 'Five bronze daggers, bar by bar, at the anvil. You will need your hammer.' };
  hobb.nodes.ht_done = {
    speaker: 'npc', text: 'Sound work. Here is the trick: when you stand at my anvil, you need not hammer till the bars run out. Name a number, and stop when you have it. Mind your thumbs.',
    action: (g) => { if (g.handIn('hammer_time')) g.completeQuest('hammer_time', () => { g.addXp('smithing', 250); g.giveItem('coins', 150); }); },
  };
}
