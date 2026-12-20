import type { QuestDef } from '../../../../game/dialogue';

/** Order among the auto-discovered content files (data/registry.ts). */
export const PACK_ORDER = 40;


export const REHEARSAL_QUESTS: Record<string, QuestDef> = {
  meadow_errand: {
    id: 'meadow_errand', name: 'A Warden’s Errand', difficulty: 'Novice', renown: 1, completeStage: 100,
    start: 'Talk to Warden Pim by the gate hut in the Testing Meadow.',
    requirements: [], rewards: ['1 Renown', '3 meadow tonics'],
    journal: {
      0: 'Warden Pim keeps the meadow by the gate hut.',
      10: 'Warden Pim wants three tufts of hare fur for his hut cushions. The meadow hares carry plenty, and bite to keep them.',
      100: 'Pim thanked me with three meadow tonics, and muttered something about a ram that lairs in the bracken.',
    },
    markers: {
      0: { npc: 'warden_pim', map: 'rehearsal_meadow', label: 'Talk to Warden Pim' },
      10: { npc: 'warden_pim', map: 'rehearsal_meadow', label: 'Bring Pim meadow tufts' },
    },
    objective: { 10: 'Bring Warden Pim 3 meadow tufts from the hares.' },
    tasks: {
      10: { kind: 'bring', items: { meadow_tuft: 3 }, to: 'warden_pim', next: 100 },
    },
  },
};
