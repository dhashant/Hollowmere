import type { DialogueDef } from '../../../../game/dialogue';
import { COMPANY_DISCOUNT_FLAG, KOBOLD_TRADE_FLAG, WARRENS_OPEN_FLAG } from '../../../../game/systems/delving';
import { canStartQuest, questNeeds } from '../../../../game/trees';

/** Order among the auto-discovered content files (data/registry.ts). */
export const PACK_ORDER = 30;

/** The branches of *The Company Way* (docs/07 §3): var `side` 1 = Delving Company, 2 = Burrowen. */
export function extendCopperhillDialogues(all: Record<string, DialogueDef>) {
  all.duggan = {
    start: (g) => g.questStage('company_way') === 20 ? 'report' : g.questStage('company_way') >= 100 ? 'after' : 'a',
    nodes: {
      a: {
        speaker: 'npc', text: 'Foreman Duggan, Delving Company. We hold the charter for every working in these hills, the Old Quarry included.',
        options: [
          { text: 'Is there work for the Company?', next: 'intro', if: (g) => g.questStage('company_way') === 0 },
          { text: 'Remind me what you need.', next: 'remind', if: (g) => g.questStage('company_way') === 10 },
          { text: 'Goodbye.', next: null },
        ],
      },
      intro: {
        speaker: 'npc', text: 'The quarry has been shut since the roof came down, and the kobolds have the run of it. Now there is a way in. Go down, find what is marked on the walls, and tell me what we are dealing with.',
        options: [
          { text: 'I will take a look.', next: 'accept', if: (g) => canStartQuest(g, 'company_way') },
          { text: 'What should I learn first?', next: 'needs', if: (g) => !canStartQuest(g, 'company_way') },
          { text: 'Not now.', next: null },
        ],
      },
      needs: { speaker: 'npc', text: (g) => `Not yet. You need: ${questNeeds(g, 'company_way').filter((n) => !n.ok).map((n) => n.text).join(', ')}.` },
      accept: { speaker: 'npc', text: 'The cracked floors in the galleries will drop you into the depths. Mind your head.', action: (g) => g.setQuestStage('company_way', 10) },
      remind: { speaker: 'npc', text: 'Down in the depths, in the west run, there is a carved stone. Read it and come back.' },
      report: {
        speaker: 'npc', text: 'Well? What is down there?',
        options: [
          { text: 'An old Burrowen hall. The ore is the Company’s to take.', next: 'company' },
          { text: 'I need to think about it.', next: null },
        ],
      },
      company: {
        speaker: 'npc', text: 'A clan hall, is it? The charter says ore, not ancestors. Good. The Company will clear the kobolds and timber it properly. Take this ore box, and tell Smith Hobb the Company sent you: he will see you right on his prices. The Kobold Warrens beyond the quarry are fair game now, too.',
        action: (g) => g.completeQuest('company_way', () => {
          g.setQuestVar('company_way', 'side', 1);
          g.addXp('mining', 600); g.addXp('smithing', 450);
          g.giveItem('ore_box');
          g.player.flags[COMPANY_DISCOUNT_FLAG] = true;
          g.player.flags[WARRENS_OPEN_FLAG] = true;
          g.addStanding('delving_company', 150);
          g.addStanding('burrowen', -100);
        }),
      },
      after: {
        speaker: 'npc', text: (g) => g.questVar('company_way', 'side') === 1
          ? 'The Company looks after its own. Hobb knows your name, and the way to the Warrens is open when you want it.'
          : 'You sided with the Burrowen, then. The Company will remember. Mind you keep to your own side of the quarry.',
      },
    },
  };

  all.snik = {
    start: () => 'a',
    nodes: {
      a: {
        speaker: 'npc', text: 'Snik, envoy of the quarry folk. Good rocks, fair prices, no knives. The Burrowen vouch for you, so we vouch too.',
        options: [
          { text: 'Let us trade.', next: null, action: (g) => g.openShop('kobold_trade') },
          { text: 'Goodbye.', next: null },
        ],
      },
    },
  };

  const granna = all.granna;
  const grannaStart = granna.start;
  granna.start = (g, npc) => g.questStage('company_way') === 20 ? 'cw_report' : grannaStart(g, npc);
  granna.nodes.cw_report = {
    speaker: 'npc', text: 'You have been down to the old hall. I can tell by the dust. Well? Who do you stand with?',
    options: [
      { text: 'The hall is Burrowen. I will not hand it to the Company.', next: 'cw_burrowen' },
      { text: 'I need to think about it.', next: null },
    ],
  };
  granna.nodes.cw_burrowen = {
    speaker: 'npc', text: 'Then the Burrowen owe you. Take this ore box, it was my mother’s. And there is a kobold called Snik who has been wanting someone to speak for them. He will trade with you at the quarry mouth. The Company will not like it.',
    action: (g) => g.completeQuest('company_way', () => {
      g.setQuestVar('company_way', 'side', 2);
      g.addXp('mining', 600); g.addXp('smithing', 450);
      g.giveItem('ore_box');
      g.player.flags[KOBOLD_TRADE_FLAG] = true;
      g.addStanding('burrowen', 150);
      g.addStanding('delving_company', -100);
    }),
  };

  const hobb = all.hobb;
  const hobbNode = hobb.nodes.a;
  hobbNode.text = (g) => `${typeof hobbNode.text === 'function' ? hobbNode.text(g) : hobbNode.text}${g.player.flags[COMPANY_DISCOUNT_FLAG] ? ' And for a Company man, fifteen off the lot.' : ''}`;
}
