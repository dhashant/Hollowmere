import { describe, expect, it } from 'vitest';
import { buildSaltmarrow } from '../src/data/maps/saltmarrow';
import { QUESTS } from '../src/data/quests';
import { Game } from '../src/game/game';
import { count } from '../src/game/inventory';
import { apply, isSaveData } from '../src/game/save';
import { canStartQuest } from '../src/game/trees';
import { buildPlaytestSave, NEW_QUESTS, S13_S14_QUESTS } from '../src/tools/playtestSave';

const data = buildPlaytestSave();

describe('the playtest save', () => {
  const load = () => { const g = new Game(buildSaltmarrow(), 1); apply(g, JSON.parse(JSON.stringify(data))); return g; };

  it('is a valid save that loads in Brindlewick', () => {
    expect(isSaveData(JSON.parse(JSON.stringify(data)))).toBe(true);
    const g = load();
    expect(g.map.id).toBe('mainland');
    const cord = g.npcs.find((n) => n.def.id === 'cord')!;
    expect(Math.abs(cord.x - g.player.x) + Math.abs(cord.y - g.player.y)).toBeLessThan(8);
    expect(g.player.curHp).toBe(g.player.maxHp);
  });

  it('has finished everything built by the end of S12 and none of what came after', () => {
    const g = load();
    for (const q of Object.values(QUESTS)) {
      if (NEW_QUESTS.includes(q.id) || S13_S14_QUESTS.includes(q.id)) expect(g.questStage(q.id), q.id).toBe(0);
      else expect(g.questStage(q.id), q.id).toBe(q.completeStage);
    }
  });

  it('can start the next quests, in the order they were built', () => {
    const g = load();
    for (const id of ['woodcutters_camp', 'lost_in_the_woods', 'copper_seam', 'old_forms', 'warchiefs_toll']) expect(canStartQuest(g, id), id).toBe(true);
  });

  it('wears the steel set with a falchion and shield, and banks the spares and uniques', () => {
    const g = load();
    const w = g.player.equipment;
    expect([w.weapon, w.shield, w.head, w.body, w.legs]).toEqual(['iron_falchion', 'wooden_shield', 'steel_helm', 'steel_platebody', 'steel_platelegs']);
    const banked = (id: string) => g.player.bank.find((s) => s.id === id)?.qty ?? 0;
    expect(banked('grisk_fork')).toBe(1);
    expect(banked('grisk_crown')).toBe(1);
    expect(count(g.player.inventory, 'herring')).toBe(18);
    expect(count(g.player.inventory, 'knife')).toBe(1);
    expect(count(g.player.inventory, 'fishing_rod')).toBe(1);
    expect(banked('bronze_bar')).toBe(20);
    expect(count(g.player.inventory, 'bronze_pickaxe')).toBe(1);
  });
});
