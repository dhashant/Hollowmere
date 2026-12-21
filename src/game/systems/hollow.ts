import { OBJECTS } from '../../data/objects';
import type { WorldObject } from '../entities';
import type { Game } from '../game';

/** The roots on Gnarlroot Hollow's mouth are cut for good (chapter 5, *Thornheart*). */
export const HOLLOW_OPEN_FLAG = 'hollow_open';
/** The chapter that opens the Hollow. */
export const THORNHEART_QUEST = 'thornheart';
/** What cutting the roots is worth (Woodcutting XP). */
const CUT_XP = 25;

const mouths = (game: Game) => [...game.world.objects.values()].filter((o) => o.def.id === 'hollow_entrance' || o.def.id === 'hollow_entrance_part');

/** Put the mouth back as you left it: open once the roots have been cut. */
export function applyHollow(game: Game) {
  if (!game.player.flags[HOLLOW_OPEN_FLAG]) return;
  open(game);
}

function open(game: Game) {
  for (const o of mouths(game)) o.def = OBJECTS[o.def.id === 'hollow_entrance' ? 'hollow_mouth' : 'hollow_mouth_part'];
}

/** Cut the roots from the Hollow's mouth. They want the chapter begun, and an axe. */
export function cutHollowRoots(game: Game, o: WorldObject) {
  const p = game.player;
  if (game.questStage(THORNHEART_QUEST) < 10) {
    game.message('The roots are drawn tight across the mouth, and they do not give. Whatever has closed the Hollow, somebody must know why. The Delving Company’s tapping may have something to do with it.', 'warn');
    return;
  }
  if (!game.bestTool('axe')) { game.message('The roots are as thick as a wrist. You need an axe to cut through.', 'warn'); return; }
  p.face(o);
  p.lastActionTick = game.tickCount;
  p.flags[HOLLOW_OPEN_FLAG] = true;
  open(game);
  game.addXp('woodcutting', CUT_XP);
  if (game.questStage(THORNHEART_QUEST) === 10) game.setQuestStage(THORNHEART_QUEST, 20);
  game.message('You hack the roots back from the mouth of the hill. They bleed green sap and do not grow back. Warm air breathes out, humming. Old Gnarl is in there.', 'quest');
  game.touch();
}
