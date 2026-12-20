import type { DialogueDef, DialogueNode, DialogueOption } from '../../../../game/dialogue';
import type { Npc } from '../../../../game/entities';
import type { Game } from '../../../../game/game';
import { count } from '../../../../game/inventory';
import { canStartQuest, questNeeds } from '../../../../game/trees';
import { DRILL_RESULTS, DRILL_STRIKES, STROKES, TELLS, bandagesReset, drillAct, drillStart, giveParcel } from '../quests/quests-town';

/** Order among the auto-discovered content files (data/registry.ts). */
export const PACK_ORDER = 10;

/*
 * Dialogue for the S10 town quests (data/quests-town.ts): the new NPCs, and the quest lines added
 * to people who already had something to say (`extendDialogues`, applied by dialogues.ts).
 */

const stage = (g: Game, q: string) => g.questStage(q);
const v = (g: Game, q: string, k: string) => g.questVar(q, k);
const inBag = (g: Game, id: string) => count(g.player.inventory, id);
const done = (g: Game, q: string) => g.questStage(q) >= 100;
function advance(g: Game, id: string, st: number, msg: string) { g.setQuestStage(id, st); g.message(msg, 'quest'); }

/** The line a quest-giver says when the player can't start their quest yet: what's still missing. */
function notYet(g: Game, id: string): string {
  const miss = questNeeds(g, id).filter((n) => !n.ok).map((n) => n.text);
  return `Not yet, I think. Come back when you have: ${miss.join(', ')}.`;
}
/** Accept / not-yet options for starting a tier quest (the giver checks `canStartQuest`). */
function startOpts(id: string, yes: string, accept: string, notyet: string): DialogueOption[] {
  return [
    { text: yes, next: accept, if: (g) => canStartQuest(g, id) },
    { text: yes, next: notyet, if: (g) => !canStartQuest(g, id) },
    { text: 'Not now.', next: null },
  ];
}
const nyNode = (id: string): DialogueNode => ({ speaker: 'npc', text: (g) => notYet(g, id) });

// ─── new NPCs ───

const STROKE_TEXT: Record<number, string> = {
  0: 'Tobiah raises his hands over Wil. "First stroke?"',
  1: 'Wil\'s ears twitch. "Good. Second stroke?"',
  2: 'Wil\'s back legs are... legs. Mostly. "Last stroke?"',
};
function pickStroke(g: Game, s: string) {
  const k = v(g, 'spellbound', 'k');
  if (STROKES[k] !== s) { g.setQuestVar('spellbound', 'k', 0); g.setQuestVar('spellbound', 'newt', 1); return; }
  g.setQuestVar('spellbound', 'k', k + 1);
  g.setQuestVar('spellbound', 'newt', 0);
  if (k + 1 === STROKES.length) {
    g.completeQuest('spellbound', () => { g.takeItem('frog_wil'); g.addXp('magic', 250); });
  }
}
function strokeNode(next: string): DialogueNode {
  return {
    speaker: 'npc',
    text: (g) => {
      const k = v(g, 'spellbound', 'k');
      if (k >= STROKES.length) return 'Wave, crack, curl. Tobiah traces them in the air, there is a wet <i>pop</i>, and Wil is sitting on the floor in his scarf, very much a boy. "Never curl first," says Tobiah. "Now, about my glyphs: you may buy them, any time."';
      const newt = v(g, 'spellbound', 'newt') ? 'Tobiah traces the strokes. There is a pop, and Wil is a newt. Tobiah sighs, flicks a finger, and Wil is a frog again. "Not that. From the beginning." ' : '';
      return newt + STROKE_TEXT[k];
    },
    options: [
      ...STROKES.slice().sort().map((s): DialogueOption => ({
        text: `A ${s}.`, next, if: (g) => v(g, 'spellbound', 'k') < STROKES.length, action: (g) => pickStroke(g, s),
      })),
      { text: 'Thank you, Tobiah.', next: null, if: (g) => v(g, 'spellbound', 'k') >= STROKES.length },
      { text: 'Let me think.', next: null, if: (g) => v(g, 'spellbound', 'k') < STROKES.length },
    ],
  };
}

const TELL_TEXT: Record<string, string> = {
  still: 'The straw rustles.',
  creak: 'The rig <b>creaks</b>, winding back.',
  sag: 'The straw arm <b>sags</b> low.',
  clack: 'Something in the rig <b>clacks</b>.',
};
const RESULT_TEXT: Record<string, string> = {
  '': '',
  block: 'Thock! You catch the swing on your guard.',
  hit: 'WHUMP. The straw arm catches you square.',
  strike: 'Clean strike!',
  miss: 'You let an opening go by.',
  counter: 'You whack the padding, and the rig spins round and clouts you for it.',
  idle: 'You wait.',
};
function beatNode(next: string): DialogueNode {
  const going = (g: Game) => v(g, 'militia_drill', 'streak') < DRILL_STRIKES;
  return {
    speaker: 'npc',
    text: (g) => {
      const res = RESULT_TEXT[DRILL_RESULTS[v(g, 'militia_drill', 'res')] ?? ''];
      const streak = v(g, 'militia_drill', 'streak');
      if (!going(g)) return `${res} The rig sags, and stays sagged. It knows when it's beaten.`;
      return `${res} ${TELL_TEXT[TELLS[v(g, 'militia_drill', 'tell')]]} <small>(clean strikes in a row: ${streak}/${DRILL_STRIKES})</small>`;
    },
    options: [
      { text: 'Block.', next, if: going, action: (g) => drillAct(g, 0) },
      { text: 'Strike!', next, if: going, action: (g) => drillAct(g, 1) },
      { text: 'Wait.', next, if: going, action: (g) => drillAct(g, 2) },
      { text: 'Step back.', next: null, if: going },
      { text: 'Done!', next: null, if: (g) => !going(g) },
    ],
  };
}

const SYMPTOMS: Record<string, string> = {
  hale: "Hale is white as milk, and his hands are cold. Bright red blood pulses out between his fingers, in spurts.",
  rook: 'A long cut down Rook\'s shin oozes dark blood, slow and steady. He is swearing a great deal, which Wynne says is a good sign.',
  bryn: "Bryn is flat on his back with no blood on him at all. A branch caught him in the chest, and he can't get his breath lying down.",
};
const TREATED: Record<string, string> = {
  hale: 'Hale\'s arm is bound tight. The bleeding has stopped.',
  rook: "Rook's shin is bandaged. He has started complaining about the bandage, which is a better sign still.",
  bryn: 'Bryn is sitting up against the log, breathing easier.',
};
function bandagesFail(g: Game, what: string) {
  g.message(what, 'warn');
  g.message('Wynne arrives at a run, and between you, you get him right again. "Again, and think this time," she says. "I won\'t always be this close."', 'quest');
  bandagesReset(g);
}
function treat(g: Game, who: string, how: 'bandage' | 'sit') {
  if (stage(g, 'bandages') !== 10) return;
  if (how === 'sit') {
    if (who === 'bryn') { g.setQuestVar('bandages', 'bryn', 1); g.message('You prop Bryn up against the log. He gulps air, and colour creeps back into his lips.'); }
    else g.message("Sitting him up doesn't slow the bleeding.");
  } else {
    if (!inBag(g, 'bandage')) return;
    g.takeItem('bandage');
    if (who === 'bryn') { bandagesFail(g, "Bryn has no wound to bind. Wrapped tight round the chest, he can breathe even less; his lips go blue."); return; }
    if (who === 'rook' && !v(g, 'bandages', 'hale')) { bandagesFail(g, "While you wrap Rook's shin, Hale slumps sideways, grey and still. He was bleeding faster."); return; }
    g.setQuestVar('bandages', who, 1);
    g.message(`You bind ${who === 'hale' ? "Hale's arm" : "Rook's shin"} tight.`);
  }
  if (['hale', 'rook', 'bryn'].every((k) => v(g, 'bandages', k))) advance(g, 'bandages', 20, 'All three woodcutters are seen to. Tell Wynne.');
}
const patientNode = (who: string): DialogueNode => ({
  speaker: 'npc',
  text: (g) => (v(g, 'bandages', who) ? TREATED[who] : SYMPTOMS[who]),
  options: [
    { text: 'Bandage him.', next: null, if: (g) => !v(g, 'bandages', who) && inBag(g, 'bandage') > 0, action: (g) => treat(g, who, 'bandage') },
    { text: 'Sit him up.', next: null, if: (g) => !v(g, 'bandages', who), action: (g) => treat(g, who, 'sit') },
    { text: 'Leave him for now.', next: null },
  ],
});

const CLUES: Record<string, string> = {
  baker_keeper: 'The cutpurse? Always at <b>noon</b>, when the chapel bell rings and everyone looks up. I lost a whole morning\'s takings and felt nothing.',
  silk_keeper: 'I felt it! A tug at my apron, and a <b>hand no bigger than a child\'s</b>. When I turned round there was only the usual crowd.',
  spice_keeper: 'I saw someone dart off towards <b>the well</b>, quick as a cat. Never saw a face.',
  gems_keeper: 'Whoever it is <b>hums</b> while they work. Badly. Off-key, right behind me, and then my purse was gone.',
};

const DECOYS: [string, string][] = [
  ['hemlock', 'Drop that! Smell it: mice. That\'s <b>hemlock</b>, and it would kill a horse. Lacy, yes, but it doesn\'t grow by the well, and it isn\'t sweet.'],
  ['foxglove', "<b>Foxglove</b>. Pretty, isn't it? It would stop your heart. Bells, yes. But where are its feet?"],
  ['chamomile', 'Smell it: apples. <b>Chamomile</b>, lovely for tea. But sweet, not bitter. Try again.'],
];
const decoyHeld = (g: Game) => DECOYS.find(([id]) => inBag(g, id) > 0);

export const TOWN_DIALOGUES: Record<string, DialogueDef> = {
  ness: {
    start: (g) => (stage(g, 'lamp_roads') === 10 && inBag(g, 'sealed_parcel') ? 'deliver' : 'a'),
    nodes: {
      a: {
        speaker: 'npc', text: "Ness. I lit every lamp on the old coast road for forty years, and I still sleep in this lighthouse, dark as it is. Somebody should keep it company.",
        options: [
          { text: 'Why is it dark?', next: 'dark' },
          { text: 'Goodbye.', next: null },
        ],
      },
      dark: { speaker: 'npc', text: "It went out the night of the storm, and no oil will light it. The Order says it's a matter of faith. I say it's a matter of the right flame, and nobody's found it.", next: 'a' },
      deliver: {
        speaker: 'npc', text: "Fen's parcel, and the seal's still whole! You came the old road, didn't you? I can see it in your cheeks. Here, let me show you how a lamplighter breathes on the run: in on two steps, out on three. You'll never be short of wind again.",
        action: (g) => g.completeQuest('lamp_roads', () => { g.takeItem('sealed_parcel'); g.addXp('agility', 300); }),
      },
    },
  },
  kip: {
    start: () => 'a',
    nodes: {
      a: { speaker: 'npc', text: (g) => g.rngPick([
        "You lit the posts? I'd have been on the rocks without them. I could see the green from right out past the point.",
        'Mam says the old signals were before her time. Before her mam\'s, even. How did you know them?',
        "Did you see the lighthouse, out there in the fog? Just for a moment? Tell me you saw it too.",
      ]) },
    },
  },
  wil: {
    start: () => 'a',
    nodes: {
      a: { speaker: 'npc', text: (g) => g.rngPick([
        "I'm never starting with a curl again. Never. I still want to eat flies sometimes.",
        'Master Tobiah says every wizard gets turned into something once. He was a teapot for a week.',
        'Thank you for catching me. Sorry about all the hopping.',
      ]) },
    },
  },
  frog: {
    start: () => 'a',
    nodes: { a: { speaker: 'npc', text: 'Ribbit. (The frog looks at you, then down at its own feet, with enormous sadness.)' } },
  },
  tam: {
    start: () => 'a',
    nodes: {
      a: { speaker: 'npc', text: (g) => (done(g, 'cords_warning')
        ? "Sergeant Cord says I run messages for him now. Real ones. I get a badge!"
        : "Hm hm hmmm. (Tam is humming, badly.) What? I'm not doing anything. I'm just standing by the well.") },
    },
  },
  mabb: {
    start: () => 'a',
    nodes: { a: { speaker: 'npc', text: "La la laaa! Oh, hello. Can't stop long: choir practice is at noon, every day, and Brother Aldous gets ever so cross if I'm late." } },
  },
  jory: {
    start: () => 'a',
    nodes: { a: { speaker: 'npc', text: "Mind your head. I mean, mind mine. Everybody minds mine; I've hit it on every beam in Brindlewick. My hands? Big as shovels, Mam says. Why?" } },
  },
  drill_rig: {
    start: (g) => (stage(g, 'militia_drill') === 10 ? 'intro' : 'idle'),
    nodes: {
      idle: { speaker: 'npc', text: 'The Straw Sergeant creaks on its rig. Sergeant Cord decides who spars with it.' },
      intro: {
        speaker: 'npc', text: 'The Straw Sergeant waits on its rig. Three clean strikes in a row. Creak: it swings now. Sag: it\'s open now. Clack: it swings on the beat after.',
        options: [
          { text: 'Begin.', next: 'beatA', action: (g) => drillStart(g) },
          { text: 'Step back.', next: null },
        ],
      },
      beatA: beatNode('beatB'),
      beatB: beatNode('beatA'),
    },
  },
  patient: {
    start: (g, npc) => (stage(g, 'bandages') === 10 ? npc.def.id : 'later'),
    nodes: {
      hale: patientNode('hale'),
      rook: patientNode('rook'),
      bryn: patientNode('bryn'),
      later: { speaker: 'npc', text: "Wynne's on her way. Thanks for stopping." },
    },
  },
};

// ─── quest lines for people who were already here ───

interface Extension {
  /** Picks the opening node; `base` is what the NPC's own dialogue would open with. */
  start?: (g: Game, npc: Npc, base: string) => string;
  nodes?: Record<string, DialogueNode>;
  /** Options added to existing nodes, before their last option (usually Goodbye). */
  inject?: { node: string; options: DialogueOption[] }[];
}

const EXTENSIONS: Record<string, Extension> = {
  corra: {
    start: (g, _n, base) => {
      const s = stage(g, 'wick_and_wax');
      return s === 10 || s === 20 ? 'ww_remind' : s === 30 ? 'ww_finish' : base;
    },
    inject: [{ node: 'a', options: [{ text: 'Clearing out the loft?', next: 'ww_intro', if: (g) => stage(g, 'wick_and_wax') === 0 }] }],
    nodes: {
      ww_intro: {
        speaker: 'npc', text: "Forty years of rope up there. And look what was under it: a letter, from a woman called Hesper. She set coloured candles in the harbour windows to bring the boats home, a code. The old iron posts on the harbour must be hers. I'd love to know if it still works.",
        options: startOpts('wick_and_wax', "Let's find out.", 'ww_accept', 'ww_ny'),
      },
      ww_ny: nyNode('wick_and_wax'),
      ww_accept: {
        speaker: 'npc', text: "Here: tallow, beeswax, plain wicks and salted ones. Use the bench in the corner. I've never worked out what the salt does. Find out for me. And keep the letter.",
        action: (g) => {
          g.setQuestStage('wick_and_wax', 10);
          for (const id of ['tallow', 'beeswax', 'wick', 'salted_wick']) g.giveItem(id, 2);
          g.giveItem('hesper_letter');
          g.addLore('hesper_1');
        },
      },
      ww_remind: {
        speaker: 'npc', text: (g) => (stage(g, 'wick_and_wax') === 10
          ? "Wax and a wick at the bench. The letter wants red, white and green. If you run short, I sell more."
          : "The posts are the old iron boxes on the harbour: one on the point above the rocks, one on the quay, one by the fishing pier. Set them the way Hesper's letter reads."),
        action: (g) => { if (!g.owned('hesper_letter')) { g.giveItem('hesper_letter'); g.message('Corra hands you Hesper\'s letter again. Read it from your bag.'); } },
      },
      ww_finish: {
        speaker: 'npc', text: "I saw it from my window! The fog, the green light, young Kip's boat feeling its way in. And the lighthouse. Tell me you saw the lighthouse. The bench is yours, any time you like.",
        action: (g) => g.completeQuest('wick_and_wax', () => g.addXp('crafting', 250)),
      },
    },
  },
  nell: {
    inject: [{ node: 'a', options: [{ text: 'Is any boat still out?', next: 'ww_boat', if: (g) => stage(g, 'wick_and_wax') >= 10 && stage(g, 'wick_and_wax') < 30 }] }],
    nodes: {
      ww_boat: { speaker: 'npc', text: "Only young Kip's. He went out after herring before dawn, and he isn't back. He ties up at the fishing pier, when he ties up at all.", next: 'a' },
    },
  },
  tobiah: {
    start: (g, _n, base) => {
      const s = stage(g, 'spellbound');
      if (s === 10) return 'sb_r10';
      if (s === 20) return 'sb_wil';
      if (s === 30) return 'sb_menu';
      const w = stage(g, 'what_grisk_ate');
      if (w === 10) return 'wga_10';
      if (w === 15 || w === 20) return 'wga_r';
      if (w === 30) return 'wga_finish';
      return base;
    },
    inject: [{ node: 'a', options: [
      { text: 'You look worried.', next: 'sb_intro', if: (g) => stage(g, 'spellbound') === 0 },
      { text: "Let's trade glyphs.", next: null, if: (g) => done(g, 'spellbound'), action: (g) => g.openShop('glyphs') },
    ] }],
    nodes: {
      sb_intro: {
        speaker: 'npc', text: "My apprentice, Wil. He tried a glyph he'd no business trying, and now he's a frog. He's out behind the tower somewhere, sulking, and he won't let me near him. Would you catch him for me?",
        options: startOpts('spellbound', "I'll catch him.", 'sb_accept', 'sb_ny'),
      },
      sb_ny: nyNode('spellbound'),
      sb_accept: {
        speaker: 'npc', text: "Bless you. Take these stone glyphs. Stone holds: get close and use one on him, and he'll keep still long enough to be picked up. He's quick, mind. Corner him.",
        action: (g) => { g.setQuestStage('spellbound', 10); g.giveItem('stone_glyph', 3); },
      },
      sb_r10: {
        speaker: 'npc', text: 'Close up, a stone glyph, and he holds still. He\'s behind the tower, by the water. Corner him; he hops away from anyone coming.',
        action: (g) => { if (!inBag(g, 'stone_glyph')) g.giveItem('stone_glyph', 3); },
      },
      sb_wil: {
        speaker: 'npc', text: "Wil! Oh, you silly boy. Now, I can't undo it blind: I need the strokes he used, in the right order. His slate's in his corner, scorched where it went wrong. And my primer's here. Read both, then tell me.",
        action: (g) => g.setQuestStage('spellbound', 30),
      },
      sb_menu: {
        speaker: 'npc', text: 'Well? Wil\'s slate, and my primer. Then tell me the strokes.',
        options: [
          { text: 'Read the primer.', next: 'primer' },
          { text: 'I know the strokes.', next: 'strokeA', if: (g) => v(g, 'spellbound', 'slate') > 0, action: (g) => { g.setQuestVar('spellbound', 'k', 0); g.setQuestVar('spellbound', 'newt', 0); } },
          { text: 'Goodbye.', next: null },
        ],
      },
      primer: { speaker: 'npc', text: "Tobiah's primer, chapter one, in very large letters: <i>Wave before crack, for water softens what stone holds. Crack before curl, for fire needs a way in. Never begin with a curl. That is how you get frogs.</i>", next: 'sb_menu' },
      strokeA: strokeNode('strokeB'),
      strokeB: strokeNode('strokeA'),
      wga_10: {
        speaker: 'npc', text: "Grisk's crown! The chip of glass in it sings. Not out loud: hum to it, and it hums back, louder the nearer it is to its kin. Where there's one chip, there's more. Have you the crown?",
        options: [
          { text: 'I have it here.', next: 'wga_crown', if: (g) => g.owned('grisk_crown') > 0 },
          { text: "I didn't get the crown.", next: 'wga_nocrown', if: (g) => g.owned('grisk_crown') === 0 },
        ],
      },
      wga_crown: {
        speaker: 'npc', text: 'Hold still... there. The chip; keep the crown. Now hum to it, and follow the answer. Warmer, colder, like the children\'s game.',
        action: (g) => { g.giveItem('humming_chip'); advance(g, 'what_grisk_ate', 20, "Tobiah prises the chip from the crown. Hum to it (in your bag) to find two more slivers."); },
      },
      wga_nocrown: {
        speaker: 'npc', text: "No? The chip may have come loose when he fell. Look about his throne, down in the sewers.",
        action: (g) => g.setQuestStage('what_grisk_ate', 15),
      },
      wga_r: {
        speaker: 'npc', text: (g) => (stage(g, 'what_grisk_ate') === 15 ? "Grisk's throne, in the sewers. The chip may have fallen among the junk." : 'Hum to the chip and listen. Warmer, colder. Two more slivers, I\'d wager.'),
        action: (g) => { if (stage(g, 'what_grisk_ate') === 20 && g.owned('humming_chip') === 0) g.giveItem('humming_chip'); },
      },
      wga_finish: {
        speaker: 'npc', text: "Two slivers, and they hum a skipping rhyme? Of course they do. Rats ate this glass, and grew bold on it. There'll be more bold ones. Someone should keep count. I'll write to Pell: he can pin up a board.",
        action: (g) => g.completeQuest('what_grisk_ate', () => { g.takeItem('glass_sliver', 2); g.addXp('slaying', 500); g.giveItem('coins', 200); }),
      },
    },
  },
  wynne: {
    start: (g, _n, base) => {
      if (base !== 'a') return base;
      if (stage(g, 'weeds_and_wonders') === 10) return decoyHeld(g) ? 'wnw_decoy' : g.canHandIn('weeds_and_wonders') ? 'wnw_herbs' : 'wnw_riddles';
      if (stage(g, 'bandages') === 10) return 'bd_r10';
      if (stage(g, 'bandages') === 20) return 'bd_finish';
      return base;
    },
    inject: [{ node: 'a', options: [
      { text: 'Will you teach me the herbs?', next: 'wnw_intro', if: (g) => stage(g, 'weeds_and_wonders') === 0 },
      { text: 'Need a hand with anything?', next: 'bd_intro', if: (g) => stage(g, 'bandages') === 0 },
    ] }],
    nodes: {
      wnw_intro: {
        speaker: 'npc', text: "Teach you? I'll test you. I don't hold with names; names are how folk end up eating hemlock. Here are three riddles. Bring me one of each herb they describe, and use your nose.",
        options: startOpts('weeds_and_wonders', "I'm ready.", 'wnw_accept', 'wnw_ny'),
      },
      wnw_ny: nyNode('weeds_and_wonders'),
      wnw_accept: { speaker: 'npc', text: "<i>Lace that grows by the well and tastes of the sweetshop. Bitter little daisies, leaning on the dead. Soft as a lamb's ear, ringing purple bells, with its feet in the river.</i> Off you go.", action: (g) => g.setQuestStage('weeds_and_wonders', 10) },
      wnw_riddles: { speaker: 'npc', text: "<i>Lace by the well that tastes of the sweetshop. Bitter daisies leaning on the dead. Lamb's-ear leaves and purple bells with their feet in the river.</i> Smell before you pick." },
      wnw_decoy: {
        speaker: 'npc', text: (g) => DECOYS[v(g, 'weeds_and_wonders', 'decoy') - 1]?.[1] ?? 'Hm.',
        action: (g) => {
          const held = decoyHeld(g);
          if (held) g.setQuestVar('weeds_and_wonders', 'decoy', DECOYS.indexOf(held) + 1);
          for (const [id] of DECOYS) g.takeItem(id, inBag(g, id));
        },
      },
      wnw_herbs: {
        speaker: 'npc', text: "Aniseed, bitter, and soft as a lamb. Sweet cicely, feverfew and comfrey. Well! You've a nose on you after all.",
        action: (g) => { if (g.handIn('weeds_and_wonders')) g.completeQuest('weeds_and_wonders', () => g.addXp('foraging', 300)); },
      },
      bd_intro: {
        speaker: 'npc', text: "A hand? Oh, you've no idea. Listen: a tree came down on the woodcutters this morning, by the old log north of the Goose. I'm still packing my bag. Take these and go ahead of me. Look before you bind!",
        options: startOpts('bandages', "I'll go.", 'bd_accept', 'bd_ny'),
      },
      bd_ny: nyNode('bandages'),
      bd_accept: { speaker: 'npc', text: 'Two bandages, all I have rolled. The fastest bleeding first, and a bandage isn\'t the answer to everything. Go!', action: (g) => { g.setQuestStage('bandages', 10); bandagesReset(g); } },
      bd_r10: {
        speaker: 'npc', text: "Look before you bind! The fastest bleeding first, and a bandage isn't the answer to everything. They're by the fallen log, north of the Goose.",
        action: (g) => { if (!inBag(g, 'bandage') && !(v(g, 'bandages', 'hale') && v(g, 'bandages', 'rook'))) g.giveItem('bandage'); },
      },
      bd_finish: {
        speaker: 'npc', text: "Hale's arm first, Rook's shin second, and Bryn sat up so he could breathe. Just what I'd have done. Here: let me show you how to roll your own. A knife on clean linen, and a comfrey leaf in it heals better still.",
        action: (g) => g.completeQuest('bandages', () => { g.addXp('vitality', 250); g.giveItem('lamp_novice'); }),
      },
    },
  },
  cord: {
    start: (g, _n, base) => {
      const c = stage(g, 'cords_warning');
      if (c === 5) return 'cw_caught';
      if (c === 10) return 'cw_r10';
      if (c === 20) return 'cw_accuse';
      if (c === 30) return 'cw_r30';
      if (c === 40) return 'cw_pouch';
      const m = stage(g, 'militia_drill');
      if (m === 10) return 'md_r10';
      if (m === 20) return 'md_finish';
      return base;
    },
    inject: [{ node: 'a', options: [
      { text: 'Need any help?', next: 'cw_intro', if: (g) => stage(g, 'cords_warning') === 0 },
      { text: 'Can I train with the militia?', next: 'md_intro', if: (g) => stage(g, 'militia_drill') === 0 },
    ] }],
    nodes: {
      cw_caught: {
        speaker: 'npc', text: "You. Hand in a market stall. I could put you in the stocks. Or you could be useful. Purses go missing at that market, and the stallkeepers blame anyone with pockets. Find me the real cutpurse, and we'll talk about the stall later. Ask the stallkeepers. Mabb, Jory and young Tam are always hanging about there.",
        action: (g) => g.setQuestStage('cords_warning', 10),
      },
      cw_intro: {
        speaker: 'npc', text: "Help? Purses go missing at the market, and the stallkeepers blame anyone with pockets. You've an honest face. Mostly. Find me the real cutpurse.",
        options: startOpts('cords_warning', "I'll find them.", 'cw_accept', 'cw_ny'),
      },
      cw_ny: nyNode('cords_warning'),
      cw_accept: { speaker: 'npc', text: 'Ask the four stallkeepers what they\'ve seen. Mabb, Jory and young Tam are always hanging about the square; one of them, I\'d guess.', action: (g) => g.setQuestStage('cords_warning', 10) },
      cw_r10: { speaker: 'npc', text: "Ask all four stallkeepers what they've seen. Then come and tell me who." },
      cw_accuse: {
        speaker: 'npc', text: "Well? Who's been cutting purses?",
        options: [
          { text: 'Mabb.', next: 'cw_mabb' },
          { text: 'Jory.', next: 'cw_jory' },
          { text: 'Tam.', next: 'cw_tam' },
          { text: "I'm not sure yet.", next: null },
        ],
      },
      cw_mabb: { speaker: 'npc', text: "Mabb? She's in the chapel choir at noon, every day, loud enough to crack the bell. Brother Aldous would swear to it. Think again.", next: 'cw_accuse' },
      cw_jory: { speaker: 'npc', text: "Jory? He's got hands like shovels, and he can't pass a stall without knocking it over. Not him. Think again.", next: 'cw_accuse' },
      cw_tam: {
        speaker: 'npc', text: "Tam. Small hands, hums off-key, off to the well like a cat. Aye. I was afraid of that. I need proof, though: lift Tam's pouch, quietly. If Tam catches you at it, I've got nothing.",
        action: (g) => g.setQuestStage('cords_warning', 30),
      },
      cw_r30: { speaker: 'npc', text: "Tam's pouch. Quietly. Tam's usually by the well." },
      cw_pouch: {
        speaker: 'npc', text: "Let's see. Crumbs, a pebble, a beetle, and... this. Green glass, stamped with a hand. So somebody's running the children. That's not Tam's fault. I'll see the kid's fed, and given honest work. Keep the token. And now, about that stall of yours...",
        options: [
          { text: "I'll take the stocks.", next: null, if: (g) => v(g, 'cords_warning', 'caught') > 0, action: (g) => cordsDone(g, 'stocks') },
          { text: "I'll run errands for you instead.", next: null, if: (g) => v(g, 'cords_warning', 'caught') > 0, action: (g) => cordsDone(g, 'runner') },
          { text: 'I never touched a stall.', next: null, if: (g) => !v(g, 'cords_warning', 'caught'), action: (g) => cordsDone(g, 'none') },
        ],
      },
      md_intro: {
        speaker: 'npc', text: "Train? Land three clean strikes in a row on the Straw Sergeant, beside the post, and I'll call you militia. It hits back. Listen to it: a creak means it swings now, a sag means it's open now, and a clack means it swings on the beat after. Never hit straw that isn't open.",
        options: startOpts('militia_drill', "I'm ready.", 'md_accept', 'md_ny'),
      },
      md_ny: nyNode('militia_drill'),
      md_accept: { speaker: 'npc', text: 'Off you go, then. Talk to the rig to start.', action: (g) => g.setQuestStage('militia_drill', 10) },
      md_r10: { speaker: 'npc', text: 'Three clean strikes in a row. Creak, it swings now. Sag, it\'s open now. Clack, it swings on the beat after. A hit, and you start again.' },
      md_finish: {
        speaker: 'npc', text: "Three clean! I saw. Here: a militia jerkin, Brindlewick red. I had it let out at the shoulders. Wear it well.",
        action: (g) => g.completeQuest('militia_drill', () => {
          g.giveItem('militia_jerkin'); g.giveItem('lamp_novice');
          for (const s of ['attack', 'strength', 'defence'] as const) g.addXp(s, 200);
        }),
      },
    },
  },
  stallkeeper: {
    start: (g, npc, base) => (stage(g, 'cords_warning') === 10 && CLUES[npc.def.id] ? 'cw_clue' : base),
    nodes: { cw_clue: { speaker: 'npc', text: (g) => CLUES[g.dialogue?.npc.def.id ?? ''] ?? 'Keep your hands where I can see them.' } },
  },
  bess: {
    start: (g, _n, base) => {
      const s = stage(g, 'harvest_give');
      return s === 10 || s === 20 || s === 30 ? 'hg_r' : s === 40 ? 'hg_finish' : base;
    },
    inject: [{ node: 'after', options: [{ text: 'Is it nearly harvest?', next: 'hg_intro', if: (g) => stage(g, 'harvest_give') === 0 }] }],
    nodes: {
      hg_intro: {
        speaker: 'npc', text: "Nearly Harvest Give! A sheaf left standing in every field, tied in red, for luck. My granny's rhyme says how. Would you do it for my field this year? My back won't bend that far any more.",
        options: startOpts('harvest_give', "I'll do it.", 'hg_accept', 'hg_ny'),
      },
      hg_ny: nyNode('harvest_give'),
      hg_accept: { speaker: 'npc', text: "Bless you, love. Here's the rhyme. Granny sang it, and hers before her, and nobody ever asked why.", action: (g) => { g.setQuestStage('harvest_give', 10); g.giveItem('give_rhyme'); g.addLore('rhymes_1'); } },
      hg_r: {
        speaker: 'npc', text: (g) => [
          '', "Find the sheaf that bows to town, and tie it red. The silk stall sells ribbon.",
          "Odo's cutting my field this year, and he's no patience for rhymes. Talk to him, love.",
          'Now say the words, at the sheaf. Out loud, mind. The field\'s a bit deaf.',
        ][stage(g, 'harvest_give') / 10],
        action: (g) => { if (!g.owned('give_rhyme')) { g.giveItem('give_rhyme'); g.message('Bess writes the rhyme out for you again.'); } },
      },
      hg_finish: {
        speaker: 'npc', text: "The field bowed? To you? Oh, Granny would have cried. Here: the first sheaf of the year, and look at it, gold as late sun. The field will remember you now.",
        action: (g) => g.completeQuest('harvest_give', () => { g.addXp('farming', 500); g.giveItem('golden_grain'); }),
      },
    },
  },
  odo: {
    start: (g, _n, base) => (stage(g, 'harvest_give') === 20 && base !== 'blight' ? 'hg_odo' : base),
    nodes: {
      hg_odo: {
        speaker: 'npc', text: "Leave a sheaf standing? In Bess's field? That's good grain for the mill, that is. I'm cutting the lot.",
        options: [
          { text: "It's tradition.", next: 'hg_o1' },
          { text: 'The field will remember.', next: 'hg_o2' },
          { text: 'Your father would have left it.', next: 'hg_o3' },
          { text: 'Never mind.', next: null },
        ],
      },
      hg_o1: { speaker: 'npc', text: "Tradition doesn't feed hens.", next: 'hg_odo' },
      hg_o2: { speaker: 'npc', text: "Fields don't remember. Fields don't do anything but grow weeds and want weeding.", next: 'hg_odo' },
      hg_o3: {
        speaker: 'npc', text: "...He would. He always did, every year, tied up with Mam's red ribbon. Said it was only manners. I'd forgotten that. ...Fine. I'll cut round it.",
        action: (g) => advance(g, 'harvest_give', 30, 'Odo will leave the sheaf. Now say the words at it.'),
      },
    },
  },
  fen: {
    start: (g, _n, base) => (stage(g, 'lamp_roads') === 10 ? (g.owned('sealed_parcel') ? 'lr_r' : 'lr_again') : base),
    inject: [{ node: 'after', options: [{ text: 'Need anything carried?', next: 'lr_intro', if: (g) => stage(g, 'lamp_roads') === 0 }] }],
    nodes: {
      lr_intro: {
        speaker: 'npc', text: "As it happens! A parcel for Ness, at the Gullwind lighthouse. She seals with a candle stub, lamplighter's habit, and it's already lit: if it burns out first, she won't take it. The main road's the long way round. The old lamp road runs straight there along the north of the outskirts, if you can get over Gull Water where its bridge fell. And Ness's seals drink from any lamp they pass, so light the old lamps as you go.",
        options: startOpts('lamp_roads', "I'll run it.", 'lr_accept', 'lr_ny'),
      },
      lr_ny: nyNode('lamp_roads'),
      lr_accept: { speaker: 'npc', text: 'Here. Run!', action: (g) => { g.setQuestStage('lamp_roads', 10); giveParcel(g); } },
      lr_again: { speaker: 'npc', text: "Spoiled? Never mind, I have another. Run this time, and take the old road.", action: (g) => giveParcel(g) },
      lr_r: { speaker: 'npc', text: 'Why are you still here? Run! The stub won\'t wait.' },
    },
  },
  aldous: {
    start: (g, _n, base) => {
      const s = stage(g, 'hespers_candle');
      if (base !== 'a') return base;
      return s === 10 ? 'hc_r10' : s === 20 ? 'hc_r20' : s === 30 ? 'hc_finish' : base;
    },
    inject: [{ node: 'a', options: [{ text: 'I lit the Gullwind harbour posts.', next: 'hc_intro', if: (g) => stage(g, 'hespers_candle') === 0 && done(g, 'wick_and_wax') }] }],
    nodes: {
      hc_intro: {
        speaker: 'npc', text: "So it was you! The Order has kept two things of Hesper's for longer than anyone remembers: another of her letters, and her candle mould. I think she would want you to have them.",
        options: startOpts('hespers_candle', 'I would be honoured.', 'hc_accept', 'hc_ny'),
      },
      hc_ny: nyNode('hespers_candle'),
      hc_accept: {
        speaker: 'npc', text: 'Her letter tells you how she made it. Corra\'s bench will do for the making. I should love to see it lit.',
        action: (g) => { g.setQuestStage('hespers_candle', 10); g.giveItem('hesper_mould'); g.giveItem('hesper_letter_2'); g.addLore('hesper_2'); },
      },
      hc_r10: { speaker: 'npc', text: "Hesper's letter says how. Fill the mould at Corra's bench.", action: (g) => { if (g.owned('hesper_mould') === 0) g.giveItem('hesper_mould'); if (!g.owned('hesper_letter_2')) g.giveItem('hesper_letter_2'); } },
      hc_r20: { speaker: 'npc', text: 'A given flame, she says, never a struck one. Think what in this chapel is given, not struck.' },
      hc_finish: {
        speaker: 'npc', text: "Gold. In all the Order's records I have never read of a gold flame. Except... the old paintings of the Gullwind lamp. Keep it lit, and keep it close.",
        action: (g) => g.completeQuest('hespers_candle', () => { g.addXp('devotion', 400); g.giveItem('lamp_novice'); }),
      },
    },
  },
  pell: {
    start: (g, _n, base) => (stage(g, 'what_grisk_ate') === 10 ? 'wga_p10' : base),
    inject: [{ node: 'after', options: [{ text: 'A small one? Shiny?', next: 'wga_intro', if: (g) => stage(g, 'what_grisk_ate') === 0 }] }],
    nodes: {
      wga_intro: {
        speaker: 'npc', text: "Never mind my squeaking. That hedge wizard from Gullwind, Tobiah, came in asking about Grisk's crown. Said the glass in it was singing. Singing! Go and see him, would you? He drank three teas and paid for none.",
        options: startOpts('what_grisk_ate', "I'll go and see him.", 'wga_accept', 'wga_ny'),
      },
      wga_ny: nyNode('what_grisk_ate'),
      wga_accept: { speaker: 'npc', text: 'His crooked tower, north of the Gullwind road. Tell him he owes me for three teas.', action: (g) => g.setQuestStage('what_grisk_ate', 10) },
      wga_p10: { speaker: 'npc', text: "Tobiah, in Gullwind. The crooked tower. And remind him about the teas." },
    },
  },
};

function cordsDone(g: Game, choice: 'stocks' | 'runner' | 'none') {
  g.completeQuest('cords_warning', () => {
    g.takeItem('tams_pouch');
    g.giveItem('glass_token');
    g.addXp('thieving', 300);
    g.giveItem('lamp_novice');
    if (choice === 'stocks') { g.message("You spend an afternoon in the stocks. The baker's boy throws a bun at you. You eat it."); g.giveItem('bread'); }
    if (choice === 'runner') { g.message('You run errands for Cord until sundown. He pays fairly, and says you have quick feet.'); g.giveItem('coins', 60); }
  });
}

/** Add the new NPCs and the quest lines to the dialogue table. */
export function extendDialogues(all: Record<string, DialogueDef>) {
  Object.assign(all, TOWN_DIALOGUES);
  for (const [id, ext] of Object.entries(EXTENSIONS)) {
    const d = all[id];
    if (!d) throw new Error(`No dialogue to extend: ${id}`);
    Object.assign(d.nodes, ext.nodes);
    const base = d.start, pick = ext.start;
    if (pick) d.start = (g, npc) => pick(g, npc, base(g, npc));
    for (const inj of ext.inject ?? []) {
      const n = d.nodes[inj.node];
      if (n.options) n.options.splice(n.options.length - 1, 0, ...inj.options);
      else n.options = [...inj.options, { text: 'Goodbye.', next: null }];
    }
  }
}
