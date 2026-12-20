import type { DialogueDef } from '../../../../game/dialogue';
import { canStartQuest } from '../../../../game/trees';

/** Order among the auto-discovered content files (data/registry.ts). */
export const PACK_ORDER = 60;

/** The Glass War Schools T2 and T3 (S16d): Cord teaches the old forms, then sends you to the hill fort. */
export function extendGlassWarDialogues(all: Record<string, DialogueDef>) {
  const cord = all.cord;
  const cordStart = cord.start;
  cord.start = (g, npc) => g.questStage('old_forms') === 20 ? 'of_letter' : g.questStage('hill_fort') === 20 ? 'hf_done' : cordStart(g, npc);
  cord.nodes.a.options = [
    { text: 'Where does the militia drill come from?', next: 'of_intro', if: (g) => g.questStage('old_forms') === 0 && canStartQuest(g, 'old_forms') },
    { text: 'About the old forms…', next: 'of_remind', if: (g) => g.questStage('old_forms') === 10 },
    { text: 'What about the old hill fort?', next: 'hf_intro', if: (g) => g.questStage('hill_fort') === 0 && canStartQuest(g, 'hill_fort') },
    { text: 'About the hill fort…', next: 'hf_remind', if: (g) => g.questStage('hill_fort') === 10 },
    ...(cord.nodes.a.options ?? []),
  ];

  // The Old Forms
  cord.nodes.of_intro = {
    speaker: 'npc', text: "Older than the militia, older than the town. A fighting school from the Glass Wars, and what I drill into recruits is its crumbs. A soldier of it fell near the Warren mouth, they say, with his papers. I'd go myself, but I've a gate to keep. Search his chest, if the goblins left it.",
    options: [{ text: "I'll look.", next: 'of_accept' }, { text: 'Not now.', next: null }],
  };
  cord.nodes.of_accept = { speaker: 'npc', text: 'Mind the post inside. Goblins and a gong.', action: (g) => g.setQuestStage('old_forms', 10) };
  cord.nodes.of_remind = { speaker: 'npc', text: "His chest is in the first chamber of the Warren, by the mouth. Goblins keep the post, so go carefully." };
  cord.nodes.of_letter = {
    speaker: 'npc', text: "A sergeant's letter. Three forms: Downright, Guardant, Wheel. Hm. Let me test you, then. A man charges straight at you, head down. What form?",
    options: [
      { text: 'Downright: one blow, and mean it.', next: 'of_q2' },
      { text: 'Guardant: stand and let the blade ride.', next: 'of_wrong' },
      { text: 'Wheel: turn with him.', next: 'of_wrong' },
    ],
  };
  cord.nodes.of_wrong = { speaker: 'npc', text: "No. Read the letter again: each form answers one thing.", next: 'of_letter' };
  cord.nodes.of_q2 = {
    speaker: 'npc', text: 'Good. A blade swings at your head from above.',
    options: [
      { text: 'Wheel: turn away.', next: 'of_wrong' },
      { text: 'Guardant: stand and let the blade ride.', next: 'of_q3' },
      { text: 'Downright: strike first.', next: 'of_wrong' },
    ],
  };
  cord.nodes.of_q3 = {
    speaker: 'npc', text: 'Better. Three come at you, from three sides.',
    options: [
      { text: 'Guardant: hold the middle.', next: 'of_wrong' },
      { text: 'Downright: take the first and hope.', next: 'of_wrong' },
      { text: 'Wheel: never stand still among them.', next: 'of_done' },
    ],
  };
  cord.nodes.of_done = {
    speaker: 'npc', text: 'There. Now the Downright Blow is yours to set. One committed strike, and it takes the wind out of you for a while. Use it when it counts. And keep that letter: there are more like it, in the forts.',
    action: (g) => g.completeQuest('old_forms', () => { g.addXp('attack', 600); g.addXp('strength', 450); g.touch(); }),
  };

  // The Hill Fort
  cord.nodes.hf_intro = {
    speaker: 'npc', text: "The old fort east of the north road: a Glass War hill fort, ditch, gate and all. Skarg's war-band has put a garrison in it. The old defences work, if you do. The winch needs a strong back, the sluice floods the ditch, and there's a ballista on the mound, if the bolts are still dry. Take the yard and raise the militia's banner on the keep.",
    options: [{ text: "I'll retake it.", next: 'hf_accept' }, { text: 'Not now.', next: null }],
  };
  cord.nodes.hf_accept = { speaker: 'npc', text: 'The track is east of the Warren mouth. And think before you open the gate: what comes out comes out fast.', action: (g) => g.setQuestStage('hill_fort', 10) };
  cord.nodes.hf_remind = { speaker: 'npc', text: "Take the yard, then raise the banner on the keep's flagpole. Winch, sluice and ballista: use them." };
  cord.nodes.hf_done = {
    speaker: 'npc', text: "The banner's up. I saw it from the tower. Good work. Keep the papers: someone ought to remember what they cost.",
    action: (g) => g.completeQuest('hill_fort', () => { g.addXp('attack', 700); g.addXp('strength', 800); g.addXp('defence', 600); g.addStanding('militia', 100); }),
  };
}
