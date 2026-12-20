import { OBJECTS } from '../../data/objects';
import { FORT_FLOOD_FLAG, FORT_GATE_FLAG, FORT_BANNER_FLAG } from '../../data/regions/mainland/map/hillfort';
import type { Npc, WorldObject } from '../entities';
import { chebyshev } from '../pathfinding';
import type { Game } from '../game';

/** Strength the gate winch asks for (docs/lore/04 §3.11, The Hill Fort). */
export const WINCH_STRENGTH = 25;
export const BALLISTA_BOLTS = 6;
export const BALLISTA_DAMAGE = 20;
export const BALLISTA_RANGE = 10;
export const BALLISTA_COOLDOWN = 6;

const objects = (game: Game, id: string) => [...game.world.objects.values()].filter((o) => o.def.id === id);

/** Put the fort's defences back as you left them (the flags are kept for good, the garrison is not). */
export function applyFort(game: Game) {
  const f = game.player.flags;
  if (f[FORT_GATE_FLAG]) for (const o of objects(game, 'fort_gate')) o.def = OBJECTS.fort_gate_open;
  if (f[FORT_FLOOD_FLAG]) flood(game);
  if (f[FORT_BANNER_FLAG]) for (const o of objects(game, 'fort_flagpole')) o.def = OBJECTS.fort_flagpole_up;
}

function flood(game: Game) {
  for (const o of objects(game, 'ditch_dry')) o.def = OBJECTS.ditch_water;
  for (const o of objects(game, 'fort_sluice')) o.def = OBJECTS.fort_sluice_open;
}

/** The garrison: everyone of the war-band still alive in the fort. */
const garrison = (game: Game): Npc[] => game.npcs.filter((n) => !n.dead && n.packId === 'fort:garrison');

/** Turn the winch: it raises the portcullis, and the garrison pours out. */
export function turnWinch(game: Game, o: WorldObject) {
  const p = game.player;
  if (!objects(game, 'fort_gate').length) { game.message('The portcullis is already up. The chain hangs slack.'); return; }
  if (p.levels.strength < WINCH_STRENGTH) { game.message(`The crank will not budge. It wants a strong back (Strength ${WINCH_STRENGTH}).`, 'warn'); return; }
  p.face(o);
  for (const g of objects(game, 'fort_gate')) g.def = OBJECTS.fort_gate_open;
  p.flags[FORT_GATE_FLAG] = true;
  game.message('You heave the crank round. The chain clatters and the portcullis grinds upward. A horn blows inside: the garrison is coming!', 'warn');
  for (const n of garrison(game)) n.target = p;
  game.touch();
}

/** Open the sluice: the ditch floods, and the causeway is the only way over. */
export function openSluice(game: Game, o: WorldObject) {
  if (game.player.flags[FORT_FLOOD_FLAG]) { game.message('The sluice is open already. Water runs through, green and cold.'); return; }
  game.player.face(o);
  game.player.flags[FORT_FLOOD_FLAG] = true;
  flood(game);
  game.message('You throw the lever. Water rushes along the old channel and fills the ditch. Only the causeway crosses it now.', 'quest');
  game.touch();
}

/** The ballista on its mound: a bolt at the nearest of the garrison in range, through the portcullis bars. */
export function fireBallista(game: Game, o: WorldObject) {
  const p = game.player;
  if (o.charges === undefined) o.charges = BALLISTA_BOLTS;
  if (o.charges <= 0) { game.message('The rack is empty. Six bolts is all the fort ever kept.', 'warn'); return; }
  if (o.readyAt !== undefined && game.tickCount < o.readyAt) { game.message('The ballista is still being cranked back.', 'warn'); return; }
  const aim = game.npcs
    .filter((n) => !n.dead && n.def.combat && n.packId === 'fort:garrison' && chebyshev(n, o) <= BALLISTA_RANGE && game.lineOfSight(o, n))
    .sort((a, b) => Number(b.def.id === 'goblin_archer') - Number(a.def.id === 'goblin_archer') || chebyshev(a, o) - chebyshev(b, o))[0];
  if (!aim) { game.message('Nothing in range to shoot at. It reaches the walk behind the gate.', 'warn'); return; }
  p.face(o);
  o.charges--;
  o.readyAt = game.tickCount + BALLISTA_COOLDOWN;
  const dmg = Math.min(aim.curHp, BALLISTA_DAMAGE);
  game.hit(aim, dmg);
  aim.target ??= p;
  game.alertPack(aim);
  game.message(`The ballista kicks. The bolt takes ${aim.def.name.toLowerCase()} for ${dmg}. (${o.charges} bolt${o.charges === 1 ? '' : 's'} left)`);
  if (aim.curHp <= 0) game.killNpc(aim, 'ranged');
  game.touch();
}

