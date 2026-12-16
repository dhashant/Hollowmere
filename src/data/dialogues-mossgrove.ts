import type { DialogueDef } from '../game/dialogue';
import { canStartQuest, questNeeds } from '../game/trees';

export function extendMossgroveDialogues(all: Record<string, DialogueDef>) {
  const aldous = all.aldous;
  const aldousStart = aldous.start;
  aldous.start = (g, npc) => g.questStage('elder_stump') === 10 ? 'elder_stump_report' : aldousStart(g, npc);
  aldous.nodes.elder_stump_report = {
    speaker: 'npc', text: 'You heard humming in the old wood? Return and listen carefully. Do not force an answer.',
    action: (g) => g.setQuestStage('elder_stump', 20),
  };
  const ilsa = all.ranger_ilsa;
  const ilsaStart = ilsa.start;
  ilsa.start = (g, npc) => g.questStage('lost_in_the_woods') === 20 ? 'lost_finish'
    : g.questStage('wolf_at_the_door') === 20 ? 'wolf_finish' : ilsaStart(g, npc);
  ilsa.nodes.a.options = [
    { text: 'Is something wrong?', next: 'lost_intro', if: (g) => g.questStage('lost_in_the_woods') === 0 },
    { text: 'Where should I look?', next: 'lost_reminder', if: (g) => g.questStage('lost_in_the_woods') === 10 },
    { text: 'Is the lodge safe?', next: 'wolf_intro', if: (g) => g.questStage('wolf_at_the_door') === 0 && g.questStage('lost_in_the_woods') >= 100 },
    { text: 'Remind me about the wolf.', next: 'wolf_reminder', if: (g) => g.questStage('wolf_at_the_door') === 10 },
    { text: 'Show me your stock.', next: null, if: (g) => g.questStage('lost_in_the_woods') >= 100, action: (g) => g.openShop('ranger') },
    { text: 'Goodbye.', next: null },
  ];
  Object.assign(ilsa.nodes, {
    lost_intro: {
      speaker: 'npc', text: 'My apprentice went east to read the signs on the woodland path and has not returned. Would you look for them?',
      options: [
        { text: "I'll look.", next: 'lost_accept', if: (g) => canStartQuest(g, 'lost_in_the_woods') },
        { text: 'What should I learn first?', next: 'lost_needs', if: (g) => !canStartQuest(g, 'lost_in_the_woods') },
        { text: 'Not now.', next: null },
      ],
    },
    lost_needs: {
      speaker: 'npc', text: (g) => `First you need: ${questNeeds(g, 'lost_in_the_woods').filter((n) => !n.ok).map((n) => n.text).join(', ')}.`,
    },
    lost_accept: { speaker: 'npc', text: 'Follow the woodland path east from my lodge. Mind the wolves.', action: (g) => g.setQuestStage('lost_in_the_woods', 10) },
    lost_reminder: { speaker: 'npc', text: 'Follow the path east from my lodge and look for my apprentice.' },
    lost_finish: {
      speaker: 'npc', text: 'Safe? Good. I shall have words about leaving a note. Thank you; you are welcome to trade here.',
      action: (g) => g.completeQuest('lost_in_the_woods', () => g.addXp('ranged', 350)),
    },
    wolf_intro: {
      speaker: 'npc', text: 'A bold alpha wolf has come close to the lodge. I can teach you a Straight Shot: draw two arrows for one stronger strike.',
      options: [
        { text: "I'm ready.", next: 'wolf_accept', if: (g) => canStartQuest(g, 'wolf_at_the_door') },
        { text: 'What should I learn first?', next: 'wolf_needs', if: (g) => !canStartQuest(g, 'wolf_at_the_door') },
        { text: 'Not now.', next: null },
      ],
    },
    wolf_needs: {
      speaker: 'npc', text: (g) => `First you need: ${questNeeds(g, 'wolf_at_the_door').filter((n) => !n.ok).map((n) => n.text).join(', ')}.`,
    },
    wolf_accept: {
      speaker: 'npc', text: 'Ready a Straight Shot in your equipment panel. It uses two arrows and hits harder. The wolf is by the path.',
      action: (g) => g.setQuestStage('wolf_at_the_door', 10),
    },
    wolf_reminder: { speaker: 'npc', text: 'The alpha wolf is by the path. Ready a Straight Shot in the equipment panel; it uses two arrows.' },
    wolf_finish: {
      speaker: 'npc', text: 'The lodge can breathe again. These boots should serve you on the woodland paths.',
      action: (g) => g.completeQuest('wolf_at_the_door', () => { g.addXp('ranged', 900); g.giveItem('ranger_boots'); }),
    },
  } satisfies DialogueDef['nodes']);
  all.ranger_apprentice = {
    start: () => 'found',
    nodes: {
      found: {
        speaker: 'npc', text: 'Ilsa sent you? I followed the path farther than I meant to. I know the way back now; please tell her I am safe.',
        action: (g) => { if (g.questStage('lost_in_the_woods') === 10) g.setQuestStage('lost_in_the_woods', 20); },
      },
    },
  };
  const sawyer = all.camp_sawyer;
  const start = sawyer.start;
  sawyer.start = (g, npc) => {
    const stage = g.questStage('woodcutters_camp');
    return stage === 10 || stage === 20 ? 'camp_reminder' : stage === 30 ? 'camp_finish' : start(g, npc);
  };
  sawyer.nodes.a.options?.splice(0, 0, {
    text: 'Is there work at the camp?', next: 'camp_intro', if: (g) => g.questStage('woodcutters_camp') === 0,
  });
  Object.assign(sawyer.nodes, {
    camp_intro: {
      speaker: 'npc', text: 'An oak east of camp has begun to weep sap. Take a careful look, then show me you know your way around a bow.',
      options: [
        { text: "I'll have a look.", next: 'camp_accept', if: (g) => canStartQuest(g, 'woodcutters_camp') },
        { text: "What do I need to learn first?", next: 'camp_needs', if: (g) => !canStartQuest(g, 'woodcutters_camp') },
        { text: 'Not now.', next: null },
      ],
    },
    camp_needs: {
      speaker: 'npc', text: (g) => `First you need: ${questNeeds(g, 'woodcutters_camp').filter((n) => !n.ok).map((n) => n.text).join(', ')}.`,
    },
    camp_accept: { speaker: 'npc', text: 'The oak stands east of camp. Look at its bark, then make a shortbow and bring me word.', action: (g) => g.setQuestStage('woodcutters_camp', 10) },
    camp_reminder: { speaker: 'npc', text: (g) => g.questStage('woodcutters_camp') === 10 ? 'Look at the oak east of camp first.' : 'Make a shortbow with a knife and a log, then come back.' },
    camp_finish: {
      speaker: 'npc', text: 'Sap, not rot? That is a relief. And a sound bow, too. Take this axe; you have earned it.',
      action: (g) => g.completeQuest('woodcutters_camp', () => { g.addXp('woodcutting', 350); g.addXp('fletching', 250); g.giveItem('iron_axe'); }),
    },
  } satisfies DialogueDef['nodes']);
}
