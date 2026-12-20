import { item } from '../../data/items';
import { BLESSING, BLESSINGS, SPELL, SPELLS } from '../../data/magic';
import { QUESTS } from '../../data/quests';
import { FAMILY_NAMES, FAMILY_NOTE, TYPE_NAMES, stylesOf } from '../../data/weapons';
import { iconUrl } from '../../render/icons';
import { bindPress, fmt, h } from '../dom';
import type { UI } from '../ui';

/** The fighting style (which skill hits train) and auto retaliate, under the worn gear. */
export function renderCombatStyle(ui: UI, root: HTMLElement) {
  const g = ui.game;
  const p = g.player;
  const w = p.equipment.weapon ? item(p.equipment.weapon).name : 'Unarmed';
  const fam = g.weaponFamily;
  const ammo = fam === 'sling' ? 'stones' : fam === 'crossbow' ? 'bolts' : 'arrows';
  const label = g.attackMode === 'magic' && p.spell ? `${SPELL[p.spell].name} <span class="small">· ${TYPE_NAMES[SPELL[p.spell].element]}</span>`
    : g.attackMode === 'ranged' ? `${w} <span class="small">· ${fmt(p.ammoQty)} ${ammo}</span>`
    : FAMILY_NAMES[fam].length > 8 ? TYPE_NAMES[g.hitType] // a long name (quarterstaff) won't fit beside Retaliate; the weapon shows in the grid
    : `${TYPE_NAMES[g.hitType]} <span class="small">· ${FAMILY_NAMES[fam]}</span>`;
  const style = h('div', 'jsec style', `<h4><span>${label}</span></h4>`);
  style.title = `${FAMILY_NOTE[fam]} ${{ melee: 'Your style picks the hit and the skill it trains.', ranged: 'Shooting trains Ranged.', magic: 'Casting trains Magic (change it in the Magic tab).' }[g.attackMode]}`;
  const styles = g.attackMode === 'melee' ? stylesOf(fam) : null;
  if (styles) {
    const trains = { accurate: 'Attack', aggressive: 'Strength', defensive: 'Defence' };
    const row = h('div', 'pills c3');
    for (const s of styles) {
      const b = h('button', p.style === s.style ? 'on' : '', s.name);
      b.title = `${TYPE_NAMES[s.type]} · trains ${trains[s.style]}`;
      b.addEventListener('click', () => { p.style = s.style; g.touch(); });
      row.append(b);
    }
    style.append(row);
  }
  if (g.questStage('wolf_at_the_door') >= 10 && (fam === 'bow' || fam === 'longbow')) {
    const shot = h('button', `toggle${g.straightShot ? ' on' : ''}`, `<span>Straight Shot</span><i>${g.straightShot ? 'Ready' : 'Off'}</i>`);
    shot.title = 'Next shot deals 25% more damage and uses two arrows.';
    shot.addEventListener('click', () => g.toggleStraightShot());
    style.append(shot);
  }
  if (g.questStage('old_forms') >= 100 && g.attackMode === 'melee') {
    const blow = h('button', `toggle${g.specialArmed ? ' on' : ''}`, `<span>Downright Blow</span><i>${g.specialArmed ? 'Set' : `${Math.floor(p.special)}%`}</i>`);
    blow.title = 'A committed strike: 50% sharper and 25% harder. Costs 50% wind; it comes back 10% every 30 seconds.';
    blow.addEventListener('click', () => g.toggleSpecial());
    style.append(blow);
  }
  // a small switch on the heading line, so the bonuses below fit the panel without scrolling
  const ar = h('button', `toggle mini${p.autoRetaliate ? ' on' : ''}`, `<span>Retaliate</span><i>${p.autoRetaliate ? '✓' : '–'}</i>`);
  ar.title = 'Auto retaliate: fight back automatically when attacked';
  ar.addEventListener('click', () => { p.autoRetaliate = !p.autoRetaliate; g.touch(); });
  style.querySelector('h4')!.append(ar);
  root.append(style);
}

/** A grid tile for a spell or blessing: icon, name and a small line; faded with its level when locked. */
export function abilityTile(_ui: UI, icon: string, name: string, line: string, opts: { on: boolean; locked: boolean; level: number; fav?: boolean }) {
  const t = h('button', `ability${opts.on ? ' on' : ''}${opts.locked ? ' locked' : ''}`,
    `<img src="${iconUrl(icon)}" alt=""><b>${name}</b><small>${opts.locked ? `Level ${opts.level}` : line}</small>${opts.fav ? '<i class="fav">★</i>' : ''}`);
  return t;
}

export function renderMagic(ui: UI, root: HTMLElement) {
  const g = ui.game;
  const p = g.player;
  ui.panelHead(root, 'Magic', 'skill:magic', `Magic <b>${p.levels.magic}</b>`);
  const grid = h('div', 'abilities');
  for (const sp of SPELLS) {
    const locked = p.levels.magic < sp.level;
    const casts = g.castsLeft(sp.id);
    const cost = Object.entries(sp.glyphs).map(([id, q]) => `<img src="${iconUrl(item(id).icon)}" alt="">${q > 1 ? q : ''}`).join('');
    const tile = ui.abilityTile(`spell:${sp.id}`, sp.name, `${cost}<span class="casts${casts ? '' : ' none'}">×${fmt(casts)}</span>`, { on: p.spell === sp.id, locked, level: sp.level });
    tile.title = `${sp.name}: max hit ${sp.maxHit} · ${casts} cast${casts === 1 ? '' : 's'} left · tap to cast it with every attack, again to stop`;
    bindPress(tile, () => g.setSpell(sp.id), (x, y) => ui.openMenu(x, y, sp.name, [
      { label: `${p.spell === sp.id ? 'Stop casting' : 'Cast'} <span class="itm">${sp.name}</span>`, run: () => g.setSpell(sp.id) },
      { label: `Examine <span class="itm">${sp.name}</span>`, run: () => g.message(`${sp.name}: level ${sp.level}, max hit ${sp.maxHit}. Uses ${Object.entries(sp.glyphs).map(([id, q]) => `${q} ${item(id).name.toLowerCase()}`).join(' and ')} per cast.`) },
    ]));
    grid.append(tile);
  }
  // Teleports (docs/08 system 7): Lantern's Return, home on a 20-minute cooldown
  const wait = g.homeTpWait;
  const mins = Math.ceil((wait * 0.6) / 60);
  const home = ui.abilityTile('spell:home', "Lantern's Return", wait ? `${mins} min` : 'Ready', { on: false, locked: false, level: 1 });
  home.classList.toggle('cooling', wait > 0);
  home.title = `Lantern's Return: home to ${g.respawnMap === 'mainland' ? "Brindlewick's chapel" : 'Saltmarrow'} · free · once every 20 minutes · not during a fight`;
  bindPress(home, () => g.homeTeleport(), (x, y) => ui.openMenu(x, y, "Lantern's Return", [
    { label: "Cast <span class=\"itm\">Lantern's Return</span>", run: () => g.homeTeleport() },
  ]));
  grid.append(home);
  root.append(grid);
}

export function renderDevotion(ui: UI, root: HTMLElement) {
  const g = ui.game;
  const p = g.player;
  const max = Math.max(1, p.levels.devotion);
  ui.panelHead(root, 'Devotion', 'skill:devotion', `Devotion <b>${p.levels.devotion}</b>`);
  const drain = g.blessingDrain;
  const bar = h('div', 'devbar',
    `<div class="bar"><div class="fill" style="width:${Math.round((p.devPoints / max) * 100)}%"></div><span>${p.devPoints} / ${p.levels.devotion}</span></div>`);
  bar.title = `${drain ? `Losing 1 point every ${fmt(Math.round((0.6 / drain) * 10) / 10)} s. ` : ''}Pray at a shrine to restore points.`;
  root.append(bar);

  const grid = h('div', 'abilities');
  for (const b of BLESSINGS) {
    const locked = p.levels.devotion < b.level || !!(b.quest && g.questStage(b.quest) < QUESTS[b.quest].completeStage);
    const fav = p.favBlessings.includes(b.id);
    const tile = ui.abilityTile(`bless:${b.id}`, b.name, '', { on: p.blessings.includes(b.id), locked, level: b.level, fav });
    tile.title = `${b.name}: ${b.desc}${b.quest && g.questStage(b.quest) < QUESTS[b.quest].completeStage ? ' · complete the associated quest' : ''} · 1 point every ${fmt(Math.round((0.6 / b.drain) * 10) / 10)} s · long-press to favourite`;
    bindPress(tile, () => g.toggleBlessing(b.id), (x, y) => ui.openMenu(x, y, b.name, [
      { label: `${p.blessings.includes(b.id) ? 'Deactivate' : 'Activate'} <span class="itm">${b.name}</span>`, run: () => g.toggleBlessing(b.id) },
      { label: `${fav ? 'Remove from' : 'Add to'} favourites`, run: () => g.toggleFavourite(b.id) },
    ]));
    grid.append(tile);
  }
  root.append(grid);
  const favOn = p.favBlessings.some((id) => p.blessings.includes(id));
  const quick = h('button', `toggle${favOn ? ' on' : ''}`, `<span>★ Favourites</span><i>${favOn ? 'On' : 'Off'}</i>`);
  quick.title = `${p.favBlessings.length ? p.favBlessings.map((id) => BLESSING[id].name).join(', ') : 'No favourites yet: long-press a blessing'}. Also: long-press the Devotion orb.`;
  quick.addEventListener('click', () => g.quickBless());
  root.append(quick);
}
