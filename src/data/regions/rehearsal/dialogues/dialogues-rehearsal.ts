import type { DialogueDef } from '../../../../game/dialogue';

/** Order among the auto-discovered content files (data/registry.ts). */
export const PACK_ORDER = 40;

export function extendRehearsalDialogues(all: Record<string, DialogueDef>) {
  all.warden_pim = {
    start: (g) => {
      const s = g.questStage('meadow_errand');
      return s >= 100 ? 'after' : s === 10 ? (g.owned('meadow_tuft') >= 3 ? 'tufts' : 'remind') : 'hello';
    },
    nodes: {
      hello: {
        speaker: 'npc', text: 'Morning! I am Pim, warden of this meadow. The hedges are trimmed, the wall is mended, and my cushions are flat as pancakes.',
        options: [
          { text: 'Can I help?', next: 'ask' },
          { text: 'Show me your stock.', next: null, action: (g) => g.openShop('rehearsal_stall') },
          { text: 'Goodbye.', next: null },
        ],
      },
      ask: {
        speaker: 'npc', text: 'Three tufts of hare fur would do it. The hares here look sweet and bite like terriers, so mind your fingers.',
        options: [
          { text: 'Three tufts. Right.', next: 'accept' },
          { text: 'Not now.', next: null },
        ],
      },
      accept: { speaker: 'npc', text: 'Splendid! Bring them straight back.', action: (g) => g.setQuestStage('meadow_errand', 10) },
      remind: {
        speaker: 'npc', text: (g) => `Three tufts, if you please. You have ${g.owned('meadow_tuft')}. The hares are out on the grass.`,
        options: [
          { text: 'Show me your stock.', next: null, action: (g) => g.openShop('rehearsal_stall') },
          { text: 'On it.', next: null },
        ],
      },
      tufts: {
        speaker: 'npc', text: 'Oh, lovely and fluffy. My cushions will be the envy of the hedgerow. Have these tonics, with my thanks.',
        action: (g) => {
          if (g.handIn('meadow_errand')) g.completeQuest('meadow_errand', () => { g.giveItem('meadow_tonic', 3); g.sound('meadow_chime'); });
        },
        next: 'ram',
      },
      ram: { speaker: 'npc', text: 'A word of warning. Something huge and shaggy lairs in the bracken, off in the far corner. I do not go there. Drink a tonic first if you do.' },
      after: {
        speaker: 'npc', text: 'Back again? Mind the bracken, and keep a tonic handy.',
        options: [
          { text: 'Show me your stock.', next: null, action: (g) => g.openShop('rehearsal_stall') },
          { text: 'Goodbye.', next: null },
        ],
      },
    },
  };
}
