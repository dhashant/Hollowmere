import { PATHS, SHARDS, type Path } from '../../../shards';
import type { DialogueDef } from '../../../../game/dialogue';
import { choosePath } from '../../../../game/systems/shards';
import { canStartQuest, questNeeds } from '../../../../game/trees';
import { GROVE_FELLED_FLAG, HOLLIN_DEADFALL_FLAG } from '../quests/quests-gnarlroot';

/** Order among the auto-discovered content files (data/registry.ts). */
export const PACK_ORDER = 70;

/** *Thornheart* (main chapter 5): Granna sends you to the Hollow, then asks what you will do with the Shard. And *The Sleeping Grove*, with Merrit. */
export function extendGnarlrootDialogues(all: Record<string, DialogueDef>) {
  const granna = all.granna;
  const grannaStart = granna.start;
  granna.start = (g, npc) => g.questStage('thornheart') === 30 && g.owned('shard_one') ? 'th_finish' : grannaStart(g, npc);
  granna.nodes.a.options = [
    { text: 'You said a Shard is near…', next: 'th_intro', if: (g) => g.questStage('thornheart') === 0 && g.questStage('tap_twice') >= 100 },
    { text: 'Remind me about the Hollow.', next: 'th_remind', if: (g) => { const s = g.questStage('thornheart'); return s >= 10 && s < 100; } },
    ...(granna.nodes.a.options ?? []),
  ];
  granna.nodes.th_intro = {
    speaker: 'npc', text: (g) => canStartQuest(g, 'thornheart')
      ? 'The rock has stopped tapping here. It has gone north, to Mossgrove, where an old hollow in the hill has been grown shut with roots. Roots do not close a hollow unless they are guarding something. A Shard, I think. Cut your way in, and be ready: a thing that has drunk the Song raw is not a thing to wave a stick at.'
      : `Not yet. You are not ready for what has drunk the Song raw. First you need: ${questNeeds(g, 'thornheart').filter((n) => !n.ok).map((n) => n.text).join(', ')}.`,
    options: [
      { text: 'I will cut my way in.', next: 'th_accept', if: (g) => canStartQuest(g, 'thornheart') },
      { text: 'Not now.', next: null },
    ],
  };
  granna.nodes.th_accept = { speaker: 'npc', text: 'Take an axe for the roots. And food. A lot of food.', action: (g) => g.setQuestStage('thornheart', 10) };
  granna.nodes.th_remind = {
    speaker: 'npc', text: (g) => ({
      10: 'Gnarlroot Hollow, in Mossgrove. Cut the roots from its mouth with an axe.',
      20: 'He is in the great hall at the far end. Keep off the ground when it shudders, and put out what he wakes: it feeds him. A tinderbox will finish a sapling at a touch.',
      30: 'You have the Shard? Bring it to me, and we will talk about what is to be done with it.',
    } as Record<number, string>)[g.questStage('thornheart')] ?? 'Mind the roots.',
  };
  granna.nodes.th_finish = {
    speaker: 'npc', text: 'So it was a Shard. Hold it up. Hear it? That is the Choir, or a piece of it, and it has been ringing in the dark for a hundred years. It will not stay quiet in your pack. There are three things a person can do with such a thing, and the choice does not unmake itself. You may Draw on it, and take its strength into yourself. You may Seal it, and bind it in iron so it harms no one. Or you may Mend: give the song back to the green a little at a time.',
    options: [
      ...(['draw', 'seal', 'mend'] as Path[]).map((path) => ({ text: `${PATHS[path].glyph} ${PATHS[path].name}: ${PATHS[path].theme} (${SHARDS[1].passiveText[path]})`, next: `th_${path}` })),
      { text: 'I need to think.', next: null },
    ],
  };
  const done = (path: Path) => (g: Parameters<NonNullable<DialogueDef['nodes'][string]['action']>>[0]) => g.completeQuest('thornheart', () => {
    g.takeItem('shard_one');
    choosePath(g, 1, path);
    for (const s of ['attack', 'strength', 'defence', 'ranged', 'magic'] as const) g.addXp(s, 900);
    g.addXp('woodcutting', 500);
  });
  granna.nodes.th_draw = { speaker: 'npc', text: 'Then take it. It will cost you, and you will be stronger for it. Do not say I did not warn you. The Hollow’s oaks will give you their strongest, hot and quick, for it.', action: done('draw') };
  granna.nodes.th_seal = { speaker: 'npc', text: 'Then bind it. It will be heavy, and it will keep you steady. A hard choice for a hard time. What Old Gnarl yields from now will be as sealed as your word.', action: done('seal') };
  granna.nodes.th_mend = { speaker: 'npc', text: 'Then give it back, a breath at a time. It is the slow way, and I think the kindest. What Old Gnarl yields from now will carry a little of that green.', action: done('mend') };

  // The Sleeping Grove, with Merrit at the camp.
  const sawyer = all.camp_sawyer;
  const sawyerStart = sawyer.start;
  sawyer.start = (g, npc) => g.questStage('sleeping_grove') === 20 ? 'sg_decide' : sawyerStart(g, npc);
  sawyer.nodes.a.options = [
    { text: 'Any more timber work?', next: 'sg_intro', if: (g) => g.questStage('sleeping_grove') === 0 && g.questStage('woodcutters_camp') >= 100 },
    { text: 'About those east oaks…', next: 'sg_remind', if: (g) => g.questStage('sleeping_grove') === 10 },
    ...(sawyer.nodes.a.options ?? []),
  ];
  sawyer.nodes.sg_intro = {
    speaker: 'npc', text: (g) => canStartQuest(g, 'sleeping_grove')
      ? 'There is a stand of old oaks east of the weeping one. Prime timber, broad as carts, and not a one of them has dropped a branch in my time. Go and look them over. Tell me if they would fell clean.'
      : `Not yet. First you need: ${questNeeds(g, 'sleeping_grove').filter((n) => !n.ok).map((n) => n.text).join(', ')}.`,
    options: [{ text: "I'll go and see.", next: 'sg_accept', if: (g) => canStartQuest(g, 'sleeping_grove') }, { text: 'Not now.', next: null }],
  };
  sawyer.nodes.sg_accept = { speaker: 'npc', text: 'East of the weeping oak. You cannot miss them. They are the big ones.', action: (g) => g.setQuestStage('sleeping_grove', 10) };
  sawyer.nodes.sg_remind = { speaker: 'npc', text: 'The old oaks east of the weeping one. Look them over, and tell me what you think.' };
  sawyer.nodes.sg_decide = {
    speaker: 'npc', text: 'Well? Thessaly has been at me all morning about those oaks. She says they are sleeping people. I have a winter to get through and not a stick of seasoned timber. Your word will do. What shall it be?',
    options: [
      { text: 'Leave them. They are not wood.', next: 'sg_spare' },
      { text: 'Fell them. The camp needs the timber.', next: 'sg_fell' },
      { text: 'Let me think.', next: null },
    ],
  };
  sawyer.nodes.sg_spare = {
    speaker: 'npc', text: 'Hm. Then we will make do. Thessaly will want to thank you. She said the Hollin keep their dead branches fallen at the edge of the grove for friends. Take what you want of the deadfall, and an extra hand: I will give you what I would have paid the crew.',
    action: (g) => g.completeQuest('sleeping_grove', () => {
      g.player.flags[HOLLIN_DEADFALL_FLAG] = true;
      g.setQuestVar('sleeping_grove', 'side', 1);
      g.addStanding('hollin', 150);
      g.addXp('woodcutting', 400); g.addXp('fletching', 400);
      g.message('The Hollin will not forget it. You may gather deadfall at the Sleeping Grove, without an axe.', 'quest');
    }),
  };
  sawyer.nodes.sg_fell = {
    speaker: 'npc', text: 'Good. The crew will be glad, and I will not pretend I am sorry. Your share: a month’s pay and the best of the cut.',
    action: (g) => g.completeQuest('sleeping_grove', () => {
      g.player.flags[GROVE_FELLED_FLAG] = true;
      g.setQuestVar('sleeping_grove', 'side', 2);
      g.addStanding('hollin', -150);
      g.addXp('woodcutting', 800); g.addXp('fletching', 600);
      g.giveItem('coins', 500);
      g.message('The oaks come down with a long, low sound like a breath let go.', 'quest');
    }),
  };
}
