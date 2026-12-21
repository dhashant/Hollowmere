import { guideEntries } from '../../game/guide';
import { PATH_IDS, PATHS, SHARDS, affinity } from '../../data/shards';
import { SKILLS, SKILL_HOWTO, SKILL_LAYOUT, SKILL_NAMES, xpForLevel, type Skill } from '../../game/skills';
import { iconUrl } from '../../render/icons';
import { fmt, h } from '../dom';
import type { UI } from '../ui';

export function renderSkills(ui: UI, root: HTMLElement) {
  const p = ui.game.player;
  const grid = h('div', 'skills');
  let total = 0;
  for (const s of SKILLS) total += p.levels[s];
  for (const row of SKILL_LAYOUT) {
    for (const { skill: s, feeds } of row) {
      const lvl = p.levels[s];
      const cur = xpForLevel(lvl), nxt = xpForLevel(lvl + 1);
      const frac = lvl >= 99 ? 1 : (p.xp[s] - cur) / (nxt - cur);
      const el = h('div', `skill${ui.skillInfo === s ? ' sel' : ''}${feeds ? ' feeds' : ''}`,
        `<div class="top"><img src="${iconUrl(`skill:${s}`)}" alt="${SKILL_NAMES[s]}"><b>${lvl}</b></div><div class="bar"><i style="width:${Math.round(frac * 100)}%"></i></div>`);
      el.title = `${SKILL_NAMES[s]} · ${fmt(p.xp[s])} xp${lvl < 99 ? ` · ${fmt(nxt - p.xp[s])} to level ${lvl + 1}` : ''} (tap for the guide)`;
      el.addEventListener('click', () => ui.openGuide(s));
      grid.append(el);
    }
  }
  grid.append(h('div', 'skill total', `<span>Total level</span><b>${total}</b>`));
  const paths = ui.game.player.paths;
  if (Object.keys(paths).length) {
    // Affinity (docs/07 §1): how many Shards went to each Path, with what each Shard's choice gives.
    const star = h('div', 'skill total', PATH_IDS.map((id) => `<span>${PATHS[id].glyph} ${PATHS[id].name} <b>${affinity(paths, id)}</b></span>`).join(''));
    star.title = `Your Paths · ${Object.entries(paths).map(([n, path]) => `${SHARDS[+n].name}: ${PATHS[path].name} (${SHARDS[+n].passiveText[path]})`).join(' · ')}`;
    grid.append(star);
  }
  ui.panelHead(root, 'Skills', 'tab:skills', `Combat <b>${ui.game.combatLevel}</b>`);
  root.append(grid);
}

export function openGuide(ui: UI, s: Skill) {
  ui.closeJournal();
  ui.skillInfo = s;
  ui.guide.classList.remove('hidden');
  ui.renderGuide();
  ui.renderPanel();
}

export function closeGuide(ui: UI) {
  if (!ui.skillInfo) return;
  ui.skillInfo = null;
  ui.guide.classList.add('hidden');
  ui.renderPanel();
}

export function renderGuide(ui: UI) {
  const s = ui.skillInfo;
  if (!s) return;
  const p = ui.game.player;
  const lvl = p.levels[s];
  const cur = xpForLevel(lvl), nxt = xpForLevel(lvl + 1);
  const frac = lvl >= 99 ? 1 : (p.xp[s] - cur) / (nxt - cur);
  const g = ui.guide;
  const scroll = g.querySelector('.jbody')?.scrollTop ?? 0;
  g.innerHTML = '';
  const head = h('header', '',
    `<div class="ghead"><img src="${iconUrl(`skill:${s}`)}" alt=""><div><div class="jt">${SKILL_NAMES[s]}</div>` +
    `<div class="jm">Level ${lvl} · ${fmt(p.xp[s])} xp${lvl < 99 ? ` · ${fmt(nxt - p.xp[s])} to level ${lvl + 1}` : ' · Maxed!'}</div></div></div>`);
  const close = h('button', 'x', '✕');
  close.addEventListener('click', () => ui.closeGuide());
  head.append(close);
  g.append(head);
  g.append(h('div', 'qprog gbar', `<i style="width:${Math.round(frac * 100)}%"></i><span>Level ${lvl}${lvl < 99 ? ` → ${lvl + 1}` : ''}</span>`));
  const body = h('div', 'jbody');
  body.append(h('div', 'jsec', `<h4>How to train</h4><p>${SKILL_HOWTO[s]}</p>`));
  // One list: each unlock, with what it takes (ingredients, tools, place) written under it.
  const entries = guideEntries(ui.game, s);
  const next = entries.find((e) => e.level > lvl);
  const sec = h('div', 'jsec', `<h4>Unlocks${next ? ` <span class="nexthint">· next at level ${next.level}</span>` : ''}</h4>`);
  const list = h('ul', 'unlocks');
  for (const e of entries) {
    const got = lvl >= e.level && !e.gate;
    const cls = got ? 'got' : e === next ? 'next' : 'locked';
    const icon = e.icon ? `<img src="${iconUrl(e.icon)}" alt="">` : '<i class="noicon"></i>';
    const planned = e.unlock && !e.details.length;
    const where = e.gate ? `<span class="tag">After ${e.gate}</span>`
      : got || !planned ? '' : e.unlock?.here ? '<span class="tag here">Saltmarrow</span>' : '<span class="tag">Mainland</span>';
    const details = e.details.map((d) => `<small>${d.name ? `<b>${d.name}:</b> ` : ''}${d.needs.join(' · ')}</small>`).join('');
    list.append(h('li', cls, `<span class="lv">${got ? '✓' : e.level}</span>${icon}<span class="ut">${e.text}${details}</span>${where}`));
  }
  sec.append(list);
  body.append(sec);
  g.append(body);
  body.scrollTop = scroll;
}
