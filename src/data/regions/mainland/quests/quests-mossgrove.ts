import type { QuestDef } from '../../../../game/dialogue';
import { canStartQuest, questNeeds } from '../../../../game/trees';
import { EAST_OX } from '../map/layout';
import { count } from '../../../../game/inventory';

/** Order among the auto-discovered content files (data/registry.ts). */
export const PACK_ORDER = 20;

export const WEEPING_OAK = { x: EAST_OX + 97, y: 58 };
export const APPRENTICE = { x: EAST_OX + 100, y: 32 };

export const MOSSGROVE_QUESTS: Record<string, QuestDef> = {
  tracks_in_the_moss: {
    id: 'tracks_in_the_moss', name: 'Tracks in the Moss', difficulty: 'Novice', renown: 1, completeStage: 100,
    start: 'Ask Ranger Ilsa about reading woodland signs.',
    requirements: [], rewards: ['1 Renown', 'Hunting and Crafting XP', 'Reusable snares', 'Hunter’s pouch'],
    journal: {
      0: 'Ranger Ilsa knows how to read woodland signs.',
      10: 'Ilsa asked me to read tracks, droppings and bent grass near the woodcutters’ camp, then set the right snare.',
      20: 'The right snare worked. I should tell Ilsa.',
      100: 'Ilsa taught me to make reusable snares and gave me a hunter’s pouch.',
    },
    markers: {
      0: { npc: 'ranger_ilsa', map: 'mainland', label: 'Talk to Ilsa' },
      10: { x: EAST_OX + 76, y: 64, map: 'mainland', label: 'Read the signs and set a snare' },
      20: { npc: 'ranger_ilsa', map: 'mainland', label: 'Return to Ilsa' },
    },
    onObject: (g, o, option) => {
      if (o.def.id !== 'animal_tracks' || option === 'Follow') return false;
      const st = g.questStage('tracks_in_the_moss');
      if (st < 10) { g.message('Ilsa at the lodge could teach you to read these signs.'); return true; }
      const clues: Record<string, [string, string]> = {
        'Read tracks': ['tracks', 'Long hind prints land ahead of small foreprints.'],
        'Read droppings': ['droppings', 'Small, round pellets lie among the moss.'],
        'Read grass': ['grass', 'The grass has been neatly nibbled low to the ground.'],
      };
      const clue = clues[option];
      if (clue) { g.setQuestVar('tracks_in_the_moss', clue[0], 1); g.message(clue[1]); return true; }
      if (option === 'Set bird snare') { g.message('Those signs do not belong to a bird. Try another snare.'); return true; }
      if (option === 'Set hare snare' && st === 10 && !['tracks', 'droppings', 'grass'].every((k) => g.questVar('tracks_in_the_moss', k))) {
        g.message('Read all three signs before choosing a snare.', 'warn'); return true;
      }
      return false;
    },
    onEvent: (g, ev) => {
      if (ev.type === 'gather' && ev.item === 'hare_pelt' && g.questStage('tracks_in_the_moss') === 10) {
        g.setQuestStage('tracks_in_the_moss', 20);
        g.message('The snare worked. Tell Ilsa what the signs showed.', 'quest');
      }
    },
  },
  take_whats_given: {
    id: 'take_whats_given', name: "Take What's Given", difficulty: 'Novice', renown: 1, completeStage: 100,
    start: 'Talk to Thessaly near the Elder Stump.',
    requirements: [], rewards: ['1 Renown', 'Foraging and Alchemy XP', 'Giving forage', 'A song fragment'],
    journal: {
      0: 'A woodland healer tends the plants near the Elder Stump.',
      10: 'Thessaly asked me to gather from an herb patch while leaving a redberry’s seeds behind.',
      20: 'I left seeds while gathering. I should return to Thessaly.',
      100: 'Thessaly showed me the Give and shared a fragment of an old song.',
    },
    markers: {
      0: { npc: 'thessaly', map: 'mainland', label: 'Talk to Thessaly' },
      10: { x: EAST_OX + 104, y: 51, map: 'mainland', label: 'Give back at the healer’s herb patch' },
      20: { npc: 'thessaly', map: 'mainland', label: 'Return to Thessaly' },
    },
    onEvent: (g, ev) => {
      if (ev.type === 'give_back' && g.questStage('take_whats_given') === 10) {
        g.setQuestStage('take_whats_given', 20);
        g.message('You leave the seeds and gather the herbs. Return to Thessaly.', 'quest');
      }
    },
  },
  scratch_and_catch: {
    id: 'scratch_and_catch', name: 'Scratch and Catch', difficulty: 'Novice', renown: 1, completeStage: 100,
    start: 'Ask Tobiah about the standing stone in Mossgrove.',
    requirements: [], rewards: ['1 Renown', 'Magic and Inscription XP', 'Stone echo'],
    journal: {
      0: 'Tobiah may know why the old standing stones hum.',
      10: 'Tobiah asked me to use a gale glyph on the singing stone in Mossgrove.',
      20: 'The stone answered the glyph. I should tell Tobiah.',
      100: 'Tobiah explained the echo. Spells are stronger near the singing stone.',
    },
    markers: {
      0: { npc: 'tobiah', map: 'mainland', label: 'Talk to Tobiah' },
      10: { x: EAST_OX + 107, y: 34, map: 'mainland', label: 'Try a glyph at the stone' },
      20: { npc: 'tobiah', map: 'mainland', label: 'Return to Tobiah' },
    },
    onObject: (g, o) => {
      if (o.def.id !== 'singing_stone') return false;
      g.message('A thin note sounds in the cleft, as if the stone is answering the wind.');
      return true;
    },
    onUseItem: (g, id, on) => {
      if (id !== 'gale_glyph' || on.obj?.def.id !== 'singing_stone') return false;
      if (g.questStage('scratch_and_catch') !== 10) { g.message('The stone hums softly; the glyph stays quiet.'); return true; }
      if (!count(g.player.inventory, id)) { g.message('You no longer have a gale glyph.', 'warn'); return true; }
      g.takeItem(id);
      g.setQuestStage('scratch_and_catch', 20);
      g.message('The carved sign catches the stone’s note. Tell Tobiah.', 'quest');
      return true;
    },
  },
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
