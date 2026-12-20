import type { QuestDef } from '../../../../game/dialogue';
import { KOBOLD_TRADE_FLAG } from '../../../../game/systems/delving';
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
  tap_twice: {
    id: 'tap_twice', name: 'Tap Twice', difficulty: 'Adept', renown: 3, completeStage: 100,
    start: 'Ask Granna Tump in Copperhill about the Old Quarry.',
    requirements: [], rewards: ['3 Renown', 'Mining and Smithing XP', 'A page of the Delving Charter'],
    journal: {
      0: 'Granna Tump has been uneasy since the Old Quarry opened.',
      10: 'Granna says the rock is tapping back, from beyond the sealed Deepforge gate. I should go down the Old Quarry Depths, past the fallen rubble, <b>listen</b> at the gate and <b>tap twice</b>.',
      20: 'Something under the gate answered my taps, three, then a hum. Fresh <b>Company stakes</b> stand in the hall: someone has been surveying beyond the gate. I should look at them.',
      30: 'The Company has surveyed below the Deepforge gate, further than its charter says. I should tell <b>Granna</b>.',
      100: 'Granna told me what the Burrowen remember: the Deep sings, and the song once broke into seven pieces. The Company must not dig where it is listening.',
    },
    markers: {
      0: { npc: 'granna', map: 'mainland', label: 'Talk to Granna' },
      10: { x: 33, y: 30, map: 'quarry_depths', label: 'Listen at the gate' },
      20: { x: 30, y: 29, map: 'quarry_depths', label: 'Inspect the survey post' },
      30: { npc: 'granna', map: 'mainland', label: 'Tell Granna' },
    },
    onObject: (g, o, option) => {
      const stage = g.questStage('tap_twice');
      if (o.def.id === 'survey_post') {
        if (stage === 20 && option === 'Inspect') {
          g.setQuestStage('tap_twice', 30);
          g.addLore('charter_1');
          g.message('The tag reads: "Cut to 140 fathoms. Company business." That is forty past what the charter allows. A page of the charter is pinned beneath it.', 'quest');
        } else g.message(stage > 20 ? 'Company stakes, cut to a depth the charter does not allow.' : 'A fresh Company survey stake.');
        return true;
      }
      if (o.def.id !== 'deepforge_gate' && o.def.id !== 'deepforge_gate_part') return false;
      if (stage < 10) { g.message('Cold iron. You hear nothing, and it is not for you to tap yet.'); return true; }
      if (option === 'Listen') {
        if (stage === 10) g.setQuestVar('tap_twice', 'heard', 1);
        g.message(stage === 10 ? 'Behind the iron: a slow tapping, patient as a clock. It is answering a rhythm someone else began.' : 'The tapping goes on, patient and low.');
        return true;
      }
      if (option === 'Tap twice') {
        if (stage !== 10) { g.message('Two taps. The rock taps back, softly, as if it already knows you.'); return true; }
        if (!g.questVar('tap_twice', 'heard')) { g.message('Listen first. The old custom is to hear before you answer.', 'warn'); return true; }
        g.setQuestStage('tap_twice', 20);
        g.message('You tap twice. Three taps answer, then a long, low hum that you feel in your teeth. Look for what else is down here.', 'quest');
        return true;
      }
      return false;
    },
  },
  company_way: {
    id: 'company_way', name: 'The Company Way', difficulty: 'Adept', renown: 2, completeStage: 100,
    start: 'Ask Foreman Duggan of the Delving Company in Copperhill if there is work.',
    requirements: [], rewards: ['2 Renown', 'Mining and Smithing XP', 'Ore box', 'Your side: a Hobb discount and the Kobold Warrens, or kobold trade'],
    journal: {
      0: 'Foreman Duggan of the Delving Company may have work in Copperhill.',
      10: 'Duggan wants to know what the old marks in the Old Quarry Depths say. I should read the carved stone in the west run, below the quarry.',
      20: 'The stone is a Burrowen clan-marker: the quarry was a clan hall before it was a working. <b>Duggan</b> of the Company and <b>Granna Tump</b> of the Burrowen both want to hear. I must choose whom to tell.',
      100: 'I made my choice about the Old Quarry Depths. It shows in who will trade with me.',
    },
    markers: {
      0: { npc: 'duggan', map: 'mainland', label: 'Talk to Duggan' },
      10: { x: 3, y: 18, map: 'quarry_depths', label: 'Read the carved stone' },
      20: [{ npc: 'duggan', map: 'mainland', label: 'Tell Duggan' }, { npc: 'granna', map: 'mainland', label: 'Tell Granna' }],
    },
    onObject: (g, o, option) => {
      if (o.def.id !== 'clan_stone') return false;
      const stage = g.questStage('company_way');
      if (stage === 10 && option === 'Read') {
        g.setQuestStage('company_way', 20);
        g.message('The marks are a clan-count and a hearth-glyph: the Burrowen cut them. This was no mine at first, but a hall, and the kobolds have kept a lamp lit before it. Tell Duggan or Granna.', 'quest');
        return true;
      }
      g.message(stage >= 20 ? 'A Burrowen clan-count and a hearth-glyph. Someone has kept a lamp lit here.' : 'Clan marks, scratched deep. You cannot read them yet.');
      return true;
    },
    npcs: [{ npc: 'snik', map: 'mainland', x: EAST_OX + 261, y: 71, when: (g) => !!g.player.flags[KOBOLD_TRADE_FLAG] }],
  },
};