import { canStartQuest } from '../../../../game/trees';
import type { DialogueDef } from '../../../../game/dialogue';
import type { Game } from '../../../../game/game';
import { count } from '../../../../game/inventory';
import { MILITIA_WARREN_FLAG, WARREN_TRADE_FLAG } from '../quests/quests-warren';

const hasHorn = (g: Game) => count(g.player.inventory, 'skarg_horn') > 0;

/** Order among the auto-discovered content files (data/registry.ts). */
export const PACK_ORDER = 50;

/** *Warchief's Toll*: Cord's offer, Nikk's, and the choice of who gets Skarg's horn. */
export function extendWarrenDialogues(all: Record<string, DialogueDef>) {
  const cord = all.cord;
  const cordStart = cord.start;
  cord.start = (g, npc) => g.questStage('warchiefs_toll') === 40 && hasHorn(g) ? 'wt_horn' : cordStart(g, npc);
  cord.nodes.a.options = [
    { text: 'Anything I can do about the goblins?', next: 'wt_intro', if: (g) => g.questStage('warchiefs_toll') === 0 && canStartQuest(g, 'warchiefs_toll') },
    { text: 'About the north road toll…', next: 'wt_remind', if: (g) => { const s = g.questStage('warchiefs_toll'); return s >= 10 && s < 100; } },
    ...(cord.nodes.a.options ?? []),
  ];
  cord.nodes.wt_intro = {
    speaker: 'npc', text: "Goblins on the north road. They've started taking a toll: a coin a cart, or a cart. Drive off five of them near the Warren mouth and we'll learn where the orders come from. Don't go in deep, not yet.",
    options: [{ text: "I'll see to it.", next: 'wt_accept' }, { text: 'Not now.', next: null }],
  };
  cord.nodes.wt_accept = { speaker: 'npc', text: 'Mind the archers. And the gongs, if you go in.', action: (g) => g.setQuestStage('warchiefs_toll', 10) };
  cord.nodes.wt_remind = {
    speaker: 'npc', text: (g) => ({
      10: 'Five goblins off the road, near the Warren mouth. Then we will know more.',
      20: 'You found a name? Then find the one who wrote it, outside the cave.',
      30: 'The chief is in his hall at the far end. If you can beat him, bring me what makes the war-band follow.',
      40: 'You have the horn? Then the choice is yours. Me or the deserter.',
    } as Record<number, string>)[g.questStage('warchiefs_toll')] ?? 'The road is quiet. Thank you.',
  };
  cord.nodes.wt_horn = {
    speaker: 'npc', text: "Skarg's horn. So the toll ends here. Give it to me and the militia ends the war-band: no deserter's bargain, no goblin on the throne. I'll see the cleaver comes to you, since you earned it.",
    options: [
      { text: 'Take it, Sergeant.', next: 'wt_cord_done' },
      { text: 'Let me think.', next: null },
    ],
  };
  cord.nodes.wt_cord_done = {
    speaker: 'npc', text: "Done. The road will be ours by spring. Take this: it hung in the Warchief's hall, and it's yours.",
    action: (g) => g.completeQuest('warchiefs_toll', () => {
      g.setQuestVar('warchiefs_toll', 'side', 1);
      g.takeItem('skarg_horn');
      g.giveItem('skarg_cleaver');
      g.addXp('attack', 700); g.addXp('strength', 700);
      g.addStanding('militia', 150);
      g.player.flags[MILITIA_WARREN_FLAG] = true;
    }),
  };

  all.nikk = {
    start: (g) => g.questStage('warchiefs_toll') === 40 && hasHorn(g) ? 'horn' : g.questStage('warchiefs_toll') === 20 ? 'meet' : g.player.flags[WARREN_TRADE_FLAG] ? 'post' : 'wait',
    nodes: {
      meet: {
        speaker: 'npc', text: "Quiet. You are the one who has been thinning the road crews. I wrote the name so someone would come. Skarg takes the toll and takes the rest, and I am done being his errand-goblin. He keeps a horn: whoever holds it, the war-band follows. Beat him in his hall and bring it here.",
        options: [{ text: 'I will, and then we talk.', next: 'meet_ok' }, { text: 'Why should I trust you?', next: 'trust' }],
      },
      trust: { speaker: 'npc', text: "You shouldn't. But ask the sergeant what he does with goblins once he has what he wants.", next: 'meet' },
      meet_ok: { speaker: 'npc', text: 'The hall is at the far end of the Warren. Mind the gongs. They hear everything.', action: (g) => g.setQuestStage('warchiefs_toll', 30) },
      wait: {
        speaker: 'npc', text: 'The hall is at the far end of the Warren. Skarg first. Then the horn.',
      },
      horn: {
        speaker: 'npc', text: "That is it. The horn. Give it to me and I will blow it myself: the war-band stands down, the road is open, and there is a post here for anyone who wants to trade. Nobody burns. The sergeant will not like it.",
        options: [
          { text: 'Take it, Nikk.', next: 'horn_done' },
          { text: 'Let me think.', next: null },
        ],
      },
      horn_done: {
        speaker: 'npc', text: "Then the Warren has a new chief, and he asks for coin, not carts. Take this: I made it from the end of his cleaver. Trade with me any time.",
        action: (g) => g.completeQuest('warchiefs_toll', () => {
          g.setQuestVar('warchiefs_toll', 'side', 2);
          g.takeItem('skarg_horn');
          g.giveItem('nikks_shiv');
          g.addXp('attack', 700); g.addXp('strength', 700);
          g.addStanding('warren', 150);
          g.addStanding('militia', -100);
          g.player.flags[WARREN_TRADE_FLAG] = true;
        }),
      },
      post: {
        speaker: 'npc', text: 'Chief Nikk, at your service. Bones at three times the rate, good food, and no tolls for friends.',
        options: [
          { text: "Let's trade.", next: null, action: (g) => g.openShop('warren_trade') },
          { text: 'Goodbye.', next: null },
        ],
      },
    },
  };
}
