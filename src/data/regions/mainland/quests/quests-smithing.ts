import type { QuestDef } from '../../../../game/dialogue';

/** Order among the auto-discovered content files (data/registry.ts). */
export const PACK_ORDER = 40;

export const SMITHING_QUESTS: Record<string, QuestDef> = {
  hammer_time: {
    id: 'hammer_time', name: 'Hammer Time', difficulty: 'Novice', renown: 1, completeStage: 100,
    start: "Ask Smith Hobb in Brindlewick if he has a rush order.",
    requirements: ['Finished Ore and Anvil'],
    rewards: ['1 Renown', 'Smithing XP', '150 coins', 'The anvil asks how many to make'],
    journal: {
      0: "Smith Hobb is behind on an order of daggers.",
      10: 'Hobb needs <b>5 bronze daggers</b> by the end of the week. I should smith them at an anvil (hammer in the pack) and bring them to him.',
      100: 'Hobb took the daggers and showed me how to set a count at the anvil: now it asks how many to make, instead of hammering until the bars run out.',
    },
    markers: {
      0: { npc: 'hobb', map: 'mainland', label: 'Talk to Hobb' },
      10: { npc: 'hobb', map: 'mainland', label: 'Bring Hobb 5 bronze daggers' },
    },
    tasks: { 10: { kind: 'bring', items: { bronze_dagger: 5 }, to: 'hobb', next: 100 } },
  },
};
