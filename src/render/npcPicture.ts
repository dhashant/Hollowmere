import type { CreatureKind, NpcDef } from '../data/npcs';
import { charSprite } from './characters';
import { CREATURE_KINDS, creature } from './creatures';

const urls = new Map<string, string>();

/** A picture URL of an NPC or creature, facing the viewer, as drawn on the map (for the Compendium). */
export function npcPictureUrl(def: NpcDef): string {
  let u = urls.get(def.id);
  if (!u) {
    const c = def.sprite === 'humanoid' && def.look ? charSprite(def.look, 'down', 0) : creature(def.sprite as CreatureKind, 'down', 0, 'idle');
    u = c.toDataURL();
    urls.set(def.id, u);
  }
  return u;
}

/** True when `npcPictureUrl` can draw this NPC. */
export function hasNpcPicture(def: NpcDef): boolean {
  return def.sprite === 'humanoid' ? !!def.look : (CREATURE_KINDS as string[]).includes(def.sprite);
}
