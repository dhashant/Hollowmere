import type { QuestDef } from '../../../../game/dialogue';
import { EAST_OX } from '../map/layout';

/** Order among the auto-discovered content files (data/registry.ts). */
export const PACK_ORDER = 30;

export const COPPERHILL_QUESTS: Record<string, QuestDef> = {
  copper_seam: {
    id: 'copper_seam', name: 'The Copper Seam', difficulty: 'Novice', renown: 1, completeStage: 100,
    start: 'Ask Granna Tump in Copperhill about reading a seam.',
    requirements: [], rewards: ['1 Renown', 'Mining and Smithing XP', 'Miner’s hand-lamp'],
    journal: {
      0: 'Granna Tump reads seams in Copperhill.',
      10: 'Granna asked me to inspect and listen to the copper seam near the forge, then answer it as she taught.',
      20: 'The seam answered. I should tell Granna.',
      100: 'Granna taught me to read a seam and gave me a miner’s hand-lamp.',
    },
    markers: {
      0: { npc: 'granna', map: 'mainland', label: 'Talk to Granna' },
      10: { x: EAST_OX + 238, y: 80, map: 'mainland', label: 'Read the copper seam' },
      20: { npc: 'granna', map: 'mainland', label: 'Return to Granna' },
    },
    onObject: (g, o, option) => {
      if (o.def.id !== 'copper_seam') return false;
      const stage = g.questStage('copper_seam');
      if (stage < 10) { g.message('Granna Tump could teach you how to read this seam.'); return true; }
      if (stage >= 20) { g.message('The seam is quiet now.'); return true; }
      if (option === 'Inspect') {
        g.setQuestVar('copper_seam', 'seen', 1);
        g.message('A thin copper line bends beneath the rock.'); return true;
      }
      if (option === 'Listen') {
        g.setQuestVar('copper_seam', 'heard', 1);
        g.message('A faint pair of taps answers from within.'); return true;
      }
      if (option === 'Tap once') { g.message('One tap fades without an answer.'); return true; }
      if (option === 'Tap twice') {
        if (!g.questVar('copper_seam', 'seen') || !g.questVar('copper_seam', 'heard')) {
          g.message('Inspect the seam and listen before answering.', 'warn'); return true;
        }
        g.setQuestStage('copper_seam', 20);
        g.message('Two soft taps answer. Tell Granna.', 'quest'); return true;
      }
      return false;
    },
  },
};
