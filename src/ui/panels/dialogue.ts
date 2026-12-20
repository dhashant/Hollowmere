import { portraitUrl } from '../../render/characters';
import { playerGear } from '../../render/renderer';
import { escapeHtml, h, stripTags } from '../dom';
import { TYPE_CPS } from './shared';
import type { UI } from '../ui';

export function renderDialogue(ui: UI) {
  const g = ui.game;
  const d = g.dialogue;
  ui.dialogue.classList.toggle('hidden', !d);
  ui.root.classList.toggle('talking', !!d);
  if (!d) { ui.typeEl = null; return; }
  const node = g.dialogueNode!;
  const isNpc = node.speaker === 'npc';
  const who = isNpc ? d.npc.def.name : escapeHtml(g.player.name);
  const look = isNpc ? d.npc.def.look : g.player.appearance;
  const face = look ? `<div class="face"><img src="${portraitUrl(look, isNpc ? {} : playerGear(g))}" alt=""></div>` : '';
  ui.dialogue.className = `box ${isNpc ? 'npc' : 'player'}`;
  ui.dialogue.innerHTML = `${face}<div class="speech"><div class="who">${who}</div><div class="txt"></div></div>`;
  ui.typeEl = ui.dialogue.querySelector('.txt');
  ui.typeFull = stripTags(g.dialogueText());
  ui.typeShown = 0;
  const speech = ui.dialogue.querySelector('.speech')!;
  const opts = g.dialogueOptions();
  if (opts.length) {
    const box = h('div', 'opts');
    opts.forEach((o, i) => {
      const b = h('button', '', `${i + 1}. ${o.text}`);
      b.addEventListener('pointerup', (e) => { e.stopPropagation(); g.advanceDialogue(i); });
      box.append(b);
    });
    speech.append(box);
  } else {
    speech.append(h('div', 'cont', '▼'));
  }
}

export function tickTypewriter(ui: UI, dt: number) {
  if (!ui.typeEl) return;
  if (ui.typeShown < ui.typeFull.length) ui.typeShown = Math.min(ui.typeFull.length, ui.typeShown + dt * TYPE_CPS);
  const n = Math.floor(ui.typeShown);
  if (ui.typeEl.dataset.n !== String(n)) {
    ui.typeEl.dataset.n = String(n);
    // The untyped rest is laid out but invisible, so lines wrap the same from the first letter
    // to the last and nothing jumps around while typing.
    const shown = document.createElement('span');
    shown.textContent = ui.typeFull.slice(0, n);
    const rest = document.createElement('span');
    rest.className = 'ghost';
    rest.textContent = ui.typeFull.slice(n);
    ui.typeEl.replaceChildren(shown, rest);
    ui.dialogue.classList.toggle('typing', n < ui.typeFull.length);
  }
}
