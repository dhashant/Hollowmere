import { item } from '../../data/items';
import { COOKING } from '../../data/objects';
import { count } from '../../game/inventory';
import { SKILL_NAMES, xpForLevel, type Skill } from '../../game/skills';
import { iconUrl } from '../../render/icons';
import { fmt, h } from '../dom';
import type { MenuOption } from './shared';
import type { UI } from '../ui';

/** "What would you like to make?" menu for an anvil, furnace or item-on-item recipe. */
export function showChoice(ui: UI) {
  const g = ui.game;
  const c = g.choice!;
  g.choice = null;
  const p = g.player;
  if (c.cook) {
    // which raw food to cook at a range: icon, how many you have, and the level when it's too high
    const obj = c.obj;
    const cooks: MenuOption[] = c.cook.map((raw) => {
      const cd = COOKING.find((x) => x.raw === raw)!;
      const ok = p.levels.cooking >= cd.level;
      const icon = `<img class="mi" src="${iconUrl(item(raw).icon)}" alt="">`;
      const tag = ok ? `<span class="ok">×${count(p.inventory, raw)}</span>` : `<span class="lock">Lv ${cd.level}</span>`;
      return { label: `${icon}<span class="${ok ? '' : 'dim'}">${item(raw).name}</span> ${tag}`, run: () => { if (obj) g.cook(obj, raw); } };
    });
    const r = ui.root.getBoundingClientRect();
    ui.openMenu(r.width / 2, r.height * 0.3, c.title, cooks);
    return;
  }
  const opts: MenuOption[] = c.recipes.map((r) => {
    const n = g.canMake(r);
    const lvlOk = p.levels[r.skill] >= r.level;
    const need = Object.entries(r.inputs).map(([id, q]) => `${q}× ${item(id).name}`).join(', ');
    const icon = `<img class="mi" src="${iconUrl(item(r.output).icon)}" alt="">`;
    const tag = !lvlOk ? `<span class="lock">Lv ${r.level}</span>` : n ? `<span class="ok">×${n}</span>` : `<span class="lock">${need}</span>`;
    return { label: `${icon}<span class="${lvlOk && n ? '' : 'dim'}">${r.label}</span> ${tag}`, run: () => (c.obj?.def.id === 'anvil' && g.canChooseAmount && n > 1 ? askAmount(ui, r.label, r.id, n, c.obj) : g.startMake(r.id, c.obj)) };
  });
  const r = ui.root.getBoundingClientRect();
  ui.openMenu(r.width / 2, r.height * 0.3, c.title, opts);
}

/** *Hammer Time*: how many of a recipe to make at the anvil. */
function askAmount(ui: UI, label: string, id: string, most: number, obj: NonNullable<UI['game']['choice']>['obj']) {
  const g = ui.game;
  const sizes = [1, 5, 10].filter((q) => q < most);
  const opts: MenuOption[] = [...sizes.map((q) => ({ label: `Make ${q}`, run: () => g.startMake(id, obj, q) })), { label: `Make all (${most})`, run: () => g.startMake(id, obj) }];
  const r = ui.root.getBoundingClientRect();
  ui.openMenu(r.width / 2, r.height * 0.3, `How many ${label.toLowerCase()}?`, opts);
}

export function spawnXpDrop(ui: UI, d: { skill: Skill; amount: number }) {
  const el = h('div', 'xpdrop', `<img src="${iconUrl(`skill:${d.skill}`)}" alt="">+${fmt(d.amount)}`);
  el.style.left = `${((ui.xpdrops.childElementCount % 3) - 1) * 46}px`;
  ui.xpdrops.append(el);
  setTimeout(() => el.remove(), 1600);
  ui.showXpBar(d.skill);
}

/**
 * The XP bar (top centre): the skill you just trained, its level, and how far it is to the next.
 * Combat also gives Vitality xp on the same hit; the bar sticks with the main skill.
 */
export function showXpBar(ui: UI, skill: Skill) {
  const now = performance.now();
  if (skill === 'vitality' && ui.xpBarSkill && ui.xpBarSkill !== 'vitality' && now - ui.xpBarShownAt < 250) return;
  const p = ui.game.player;
  const lvl = p.levels[skill];
  const cur = xpForLevel(lvl), nxt = xpForLevel(lvl + 1);
  const frac = lvl >= 99 ? 1 : Math.max(0, Math.min(1, (p.xp[skill] - cur) / (nxt - cur)));
  const levelled = skill === ui.xpBarSkill && lvl > ui.xpBarLevel;
  const switched = skill !== ui.xpBarSkill;
  ui.xpBarSkill = skill;
  ui.xpBarLevel = lvl;
  ui.xpBarShownAt = now;
  if (levelled) ui.xpBarUp = now;
  const up = now - ui.xpBarUp < 2500;
  const left = up ? 'Level up!' : lvl >= 99 ? 'Max level' : `${fmt(nxt - p.xp[skill])} xp to Lv ${lvl + 1}`;
  const b = ui.xpBar;
  if (switched || !b.querySelector('.xf')) {
    b.innerHTML = `<img src="${iconUrl(`skill:${skill}`)}" alt=""><div class="xb"><div class="xt"><b></b><span></span></div><div class="xr"><i class="xf"></i></div></div>`;
    b.querySelector<HTMLElement>('.xf')!.style.transition = 'none';
  }
  b.querySelector('.xt b')!.innerHTML = `${SKILL_NAMES[skill]} <small>Lv ${lvl}${up ? ' ✦' : ''}</small>`;
  b.querySelector('.xt span')!.textContent = left;
  const fill = b.querySelector<HTMLElement>('.xf')!;
  fill.style.width = `${Math.round(frac * 1000) / 10}%`;
  requestAnimationFrame(() => { fill.style.transition = ''; });
  b.classList.toggle('up', up);
  b.classList.add('show');
  clearTimeout(ui.xpBarHide);
  ui.xpBarHide = window.setTimeout(() => b.classList.remove('show', 'up'), up ? 5000 : 3500);
}

export function renderChat(ui: UI) {
  const msgs = ui.game.messages;
  ui.seenMsgSeq = ui.game.messageSeq;
  // Collapsed, show only what fits: 2 lines in the joystick strip, 3 on a phone, 7 on desktop.
  const n = ui.chat.classList.contains('expanded') ? 60 : ui.joystickOn ? 2 : ui.compact ? 3 : 7;
  ui.chat.innerHTML = msgs.slice(-n).map((m) => `<div class="m ${m.kind}">${m.text}</div>`).join('');
  ui.chat.scrollTop = ui.chat.scrollHeight;
}
