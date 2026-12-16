import type { QuestDef } from '../game/dialogue';
import { canStartQuest, questNeeds } from '../game/trees';
import { EAST_OX } from './maps/layout';

export const WEEPING_OAK = { x: EAST_OX + 97, y: 58 };
export const APPRENTICE = { x: EAST_OX + 100, y: 32 };

export const MOSSGROVE_QUESTS: Record<string, QuestDef> = {
  elder_stump: {
    id: 'elder_stump', name: 'The Elder Stump', difficulty: 'Adept', renown: 2,
    completeStage: 100, start: 'Listen at the Elder Stump in Mossgrove.',
    requirements: [], rewards: ['2 Renown', 'Devotion XP', 'Chapel altar offering bonus', 'Protect Item blessing'],
    journal: {
      0: 'An ancient stump stands among the trees of Mossgrove.',
      10: 'The Elder Stump seemed to hum. Brother Aldous should hear what happened.',
      20: 'Aldous asked me to return to the stump and listen again.',
      100: 'The Elder Stump answered once more. Aldous’s chapel altar can now offer more experience, and I can learn Protect Item.',
    },
    markers: {
      0: { x: EAST_OX + 99, y: 55, map: 'mainland', label: 'Listen at the Elder Stump' },
      10: { npc: 'aldous', map: 'mainland', label: 'Talk to Aldous' },
      20: { x: EAST_OX + 99, y: 55, map: 'mainland', label: 'Return to the Elder Stump' },
    },
    onObject: (g, o) => {
      if (o.def.id !== 'elder_stump' && o.def.id !== 'elder_stump_part') return false;
      const stage = g.questStage('elder_stump');
      if (stage === 0) {
        if (!canStartQuest(g, 'elder_stump')) {
          const needs = questNeeds(g, 'elder_stump').filter((n) => !n.ok).map((n) => n.text).join(', ');
          g.message(`The ancient stump is quiet. First you need: ${needs}.`);
          return true;
        }
        g.setQuestStage('elder_stump', 10);
        g.message('The old wood seems to hum beneath your hand. Tell Brother Aldous.', 'quest');
      } else if (stage === 20) {
        g.message('The old voice answers, soft as a leaf turning. The woods are listening.', 'quest');
        g.completeQuest('elder_stump', () => g.addXp('devotion', 500));
      } else g.message(stage === 10 ? 'The stump is quiet. Tell Brother Aldous what you heard.' : 'The old wood is quiet.');
      return true;
    },
  },
  wolf_at_the_door: {
    id: 'wolf_at_the_door', name: 'Wolf at the Door', difficulty: 'Adept', renown: 2,
    completeStage: 100, start: "Talk to Ranger Ilsa at her Mossgrove lodge.",
    requirements: [], rewards: ['2 Renown', 'Ranged XP', 'Ranger boots', 'The Straight Shot'],
    journal: {
      0: 'Ranger Ilsa watches the woodland around her lodge.',
      10: 'A bold alpha wolf is threatening the lodge. Ilsa has taught me the Straight Shot; I should face it near the path.',
      20: 'The alpha wolf has been driven off. I should report back to Ilsa.',
      100: 'The lodge is safe again. Ilsa gave me a ranger’s boots and taught me the Straight Shot.',
    },
    markers: {
      0: { npc: 'ranger_ilsa', map: 'mainland', label: 'Talk to Ilsa' },
      10: { x: EAST_OX + 96, y: 32, map: 'mainland', label: 'Face the alpha wolf' },
      20: { npc: 'ranger_ilsa', map: 'mainland', label: 'Tell Ilsa' },
    },
    npcs: [{ npc: 'alpha_wolf', map: 'mainland', x: EAST_OX + 96, y: 32, when: (g) => g.questStage('wolf_at_the_door') === 10 }],
    onEvent: (g, ev) => {
      if (ev.type !== 'kill' || ev.npc !== 'alpha_wolf' || g.questStage('wolf_at_the_door') !== 10) return;
      g.setQuestStage('wolf_at_the_door', 20);
      g.message('The alpha wolf is beaten. Tell Ilsa.', 'quest');
    },
  },
  lost_in_the_woods: {
    id: 'lost_in_the_woods', name: 'Lost in the Woods', difficulty: 'Novice', renown: 1,
    completeStage: 100, start: "Talk to Ranger Ilsa at her Mossgrove lodge.",
    requirements: [], rewards: ['1 Renown', 'Ranged XP', "Access to Ilsa's shop"],
    journal: {
      0: 'Ranger Ilsa keeps a lodge in northern Mossgrove.',
      10: 'Ilsa is looking for her apprentice, who went east along the woodland path.',
      20: 'I found Ilsa’s apprentice. I should tell Ilsa they are safe.',
      100: 'Ilsa’s apprentice found the way home, and Ilsa offered to trade with me.',
    },
    markers: {
      0: { npc: 'ranger_ilsa', map: 'mainland', label: 'Talk to Ilsa' },
      10: { ...APPRENTICE, map: 'mainland', label: 'Find the apprentice' },
      20: { npc: 'ranger_ilsa', map: 'mainland', label: 'Tell Ilsa' },
    },
    npcs: [{ npc: 'ranger_apprentice', map: 'mainland', ...APPRENTICE, when: (g) => g.questStage('lost_in_the_woods') === 10 }],
  },
  woodcutters_camp: {
    id: 'woodcutters_camp', name: "The Woodcutters' Camp", difficulty: 'Novice', renown: 1,
    completeStage: 100,
    start: "Talk to Merrit at the Mossgrove woodcutters' camp.",
    requirements: [],
    rewards: ['1 Renown', 'Woodcutting and Fletching XP', 'Iron axe'],
    journal: {
      0: 'Merrit keeps the saw at the woodcutters’ camp in Mossgrove.',
      10: 'Merrit asked me to look at an unusual oak east of the camp.',
      20: 'The oak bears clear beads of sap. Merrit asked me to make a shortbow before returning.',
      30: 'I made a shortbow. I should tell Merrit what I found at the oak.',
      100: 'Merrit listened to my account of the oak and gave me an iron axe.',
    },
    markers: {
      0: { npc: 'camp_sawyer', map: 'mainland', label: 'Talk to Merrit' },
      10: { ...WEEPING_OAK, map: 'mainland', label: 'Inspect the oak' },
      20: { npc: 'camp_sawyer', map: 'mainland', label: 'Make a shortbow' },
      30: { npc: 'camp_sawyer', map: 'mainland', label: 'Return to Merrit' },
    },
    onObject: (g, o) => {
      if (o.def.id !== 'weeping_oak' || g.questStage('woodcutters_camp') !== 10) return false;
      g.setQuestStage('woodcutters_camp', 20);
      g.message('Clear sap beads on the bark. The wood is alive and sound. Make a shortbow, then tell Merrit.', 'quest');
      return true;
    },
    onEvent: (g, ev) => {
      if (ev.type !== 'make' || ev.item !== 'shortbow' || g.questStage('woodcutters_camp') !== 20) return;
      g.setQuestStage('woodcutters_camp', 30);
      g.message('Your shortbow is ready. Return to Merrit.', 'quest');
    },
  },
};
