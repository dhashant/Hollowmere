import type { DialogueDef } from '../../../../game/dialogue';
import { canStartQuest, questNeeds } from '../../../../game/trees';

/** Order among the auto-discovered content files (data/registry.ts). */
export const PACK_ORDER = 20;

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
    : g.questStage('wolf_at_the_door') === 20 ? 'wolf_finish'
      : g.questStage('tracks_in_the_moss') === 20 ? 'tracks_finish' : ilsaStart(g, npc);
  ilsa.nodes.a.options = [
    { text: 'Is something wrong?', next: 'lost_intro', if: (g) => g.questStage('lost_in_the_woods') === 0 },
    { text: 'Where should I look?', next: 'lost_reminder', if: (g) => g.questStage('lost_in_the_woods') === 10 },
    { text: 'Is the lodge safe?', next: 'wolf_intro', if: (g) => g.questStage('wolf_at_the_door') === 0 && g.questStage('lost_in_the_woods') >= 100 },
    { text: 'Remind me about the wolf.', next: 'wolf_reminder', if: (g) => g.questStage('wolf_at_the_door') === 10 },
    { text: 'Can you teach me to read tracks?', next: 'tracks_intro', if: (g) => g.questStage('tracks_in_the_moss') === 0 },
    { text: 'Remind me about the signs.', next: 'tracks_reminder', if: (g) => g.questStage('tracks_in_the_moss') === 10 },
    { text: 'I lost the snare.', next: 'tracks_replace', if: (g) => g.questStage('tracks_in_the_moss') === 10 && g.owned('hunter_snare') === 0 },
    { text: 'I lost my hunter’s pouch.', next: 'pouch_replace', if: (g) => g.questStage('tracks_in_the_moss') >= 100 && g.owned('hunters_pouch') === 0 },
    { text: 'Show me your stock.', next: null, if: (g) => g.questStage('lost_in_the_woods') >= 100, action: (g) => g.openShop('ranger') },
    { text: 'Goodbye.', next: null },
  ];
  Object.assign(ilsa.nodes, {
    tracks_intro: {
      speaker: 'npc', text: 'Tracks, droppings and the way grass is eaten all tell a story. Read the signs near the camp and choose the right snare.',
      options: [
        { text: 'I will try.', next: 'tracks_accept', if: (g) => canStartQuest(g, 'tracks_in_the_moss') },
        { text: 'What should I learn first?', next: 'tracks_needs', if: (g) => !canStartQuest(g, 'tracks_in_the_moss') },
        { text: 'Not now.', next: null },
      ],
    },
    tracks_needs: { speaker: 'npc', text: (g) => `First you need: ${questNeeds(g, 'tracks_in_the_moss').filter((n) => !n.ok).map((n) => n.text).join(', ')}.` },
    tracks_accept: { speaker: 'npc', text: 'Take this reusable snare. Look carefully at all three signs before choosing how to set it.',
      action: (g) => { g.setQuestStage('tracks_in_the_moss', 10); if (!g.owned('hunter_snare')) g.giveItem('hunter_snare'); } },
    tracks_reminder: { speaker: 'npc', text: 'Read tracks, droppings and grass at the signs near the camp. Then pick the snare that fits.' },
    tracks_replace: { speaker: 'npc', text: 'Here is another. Keep it close.', action: (g) => { if (!g.owned('hunter_snare')) g.giveItem('hunter_snare'); } },
    pouch_replace: { speaker: 'npc', text: 'Here is another pouch for your notes.', action: (g) => { if (!g.owned('hunters_pouch')) g.giveItem('hunters_pouch'); } },
    tracks_finish: { speaker: 'npc', text: 'You read the signs well. Keep the snare, and this pouch for your notes and tools.',
      action: (g) => g.completeQuest('tracks_in_the_moss', () => { g.addXp('hunting', 350); g.addXp('crafting', 250); g.giveItem('hunters_pouch'); }) },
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
  all.thessaly = {
    start: (g) => g.questStage('take_whats_given') === 20 ? 'finish' : 'a',
    nodes: {
      a: {
        speaker: 'npc', text: 'The woods are generous, if we remember to leave something in return.',
        options: [
          { text: 'Will you teach me?', next: 'intro', if: (g) => g.questStage('take_whats_given') === 0 },
          { text: 'How do I give back?', next: 'reminder', if: (g) => g.questStage('take_whats_given') === 10 },
          { text: 'Goodbye.', next: null },
        ],
      },
      intro: {
        speaker: 'npc', text: 'When you gather herbs, leave a berry and its seeds in the soil. The patch can give a little more when cared for.',
        options: [
          { text: 'I will try.', next: 'accept', if: (g) => canStartQuest(g, 'take_whats_given') },
          { text: 'What should I learn first?', next: 'needs', if: (g) => !canStartQuest(g, 'take_whats_given') },
          { text: 'Not now.', next: null },
        ],
      },
      needs: { speaker: 'npc', text: (g) => `First you need: ${questNeeds(g, 'take_whats_given').filter((n) => !n.ok).map((n) => n.text).join(', ')}.` },
      accept: { speaker: 'npc', text: 'Take a redberry, then choose Give back at an herb patch. The woodland comfrey needs Foraging 15; ordinary marrowleaf will do too.',
        action: (g) => { g.setQuestStage('take_whats_given', 10); if (!g.owned('redberries')) g.giveItem('redberries'); } },
      reminder: { speaker: 'npc', text: 'Carry a redberry and choose Give back at an herb patch. Redberry bushes grow on Saltmarrow and in the countryside.' },
      finish: { speaker: 'npc', text: 'You left a seed. That is how the old song begins.',
        action: (g) => g.completeQuest('take_whats_given', () => { g.addXp('foraging', 350); g.addXp('alchemy', 250); g.addLore('lament_1'); }) },
    },
  };
  const tobiah = all.tobiah;
  const tobiahStart = tobiah.start;
  tobiah.start = (g, npc) => g.questStage('scratch_and_catch') === 20 ? 'scratch_finish' : tobiahStart(g, npc);
  tobiah.nodes.a.options?.splice(0, 0,
    { text: 'Why do the old stones hum?', next: 'scratch_intro', if: (g) => g.questStage('scratch_and_catch') === 0 && g.questStage('spellbound') >= 100 },
    { text: 'Remind me about the stone.', next: 'scratch_reminder', if: (g) => g.questStage('scratch_and_catch') === 10 });
  Object.assign(tobiah.nodes, {
    scratch_intro: {
      speaker: 'npc', text: 'A carved sign can catch a note the old stones hold. Try a gale glyph on the singing stone in Mossgrove.',
      options: [
        { text: 'I will try.', next: 'scratch_accept', if: (g) => canStartQuest(g, 'scratch_and_catch') },
        { text: 'What should I learn first?', next: 'scratch_needs', if: (g) => !canStartQuest(g, 'scratch_and_catch') },
        { text: 'Not now.', next: null },
      ],
    },
    scratch_needs: { speaker: 'npc', text: (g) => `First you need: ${questNeeds(g, 'scratch_and_catch').filter((n) => !n.ok).map((n) => n.text).join(', ')}.` },
    scratch_accept: { speaker: 'npc', text: 'Use a gale glyph on the singing stone. My shop stocks them, or carve one from slate near the woodcutters’ camp.',
      action: (g) => g.setQuestStage('scratch_and_catch', 10) },
    scratch_reminder: { speaker: 'npc', text: 'Use a gale glyph on the singing stone in Mossgrove.' },
    scratch_finish: { speaker: 'npc', text: 'An echo! Your spells will carry farther in strength while you stand close to that stone.',
      action: (g) => g.completeQuest('scratch_and_catch', () => { g.addXp('magic', 350); g.addXp('inscription', 250); g.addLore('rhymes_3'); }) },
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
