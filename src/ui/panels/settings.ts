import { h } from '../dom';
import type { UI } from '../ui';

/**
 * The backup picker lives on the page, not in the panel: the panel is rebuilt as the game runs, and a
 * phone's file picker takes seconds, so an input inside it could be gone before the file came back.
 * It takes any file (a phone's Files app greys out a backup it does not know as JSON).
 */
let picker: HTMLInputElement | null = null;
let onPicked: ((file: File) => void) | null = null;
function pickBackup(handler: (file: File) => void) {
  onPicked = handler;
  if (!picker) {
    picker = document.createElement('input');
    picker.type = 'file';
    picker.style.display = 'none';
    picker.addEventListener('change', () => {
      const f = picker?.files?.[0];
      if (f) onPicked?.(f);
      if (picker) picker.value = '';
    });
    document.body.append(picker);
  }
  picker.click();
}

export function renderSettings(ui: UI, root: HTMLElement) {
  ui.panelHead(root, 'Settings', 'tab:settings');
  const button = (label: string, fn: () => void, cls = '') => { const b = h('button', cls, label); b.addEventListener('click', fn); return b; };

  const game = h('div', 'jsec', '<h4>Game</h4>');
  const saves = h('div', 'pills c3');
  saves.append(button('Save', () => ui.cb.save()), button('Export', () => ui.cb.exportSave()), button('Import', () => pickBackup((f) => ui.cb.importSave(f))));
  const [saveB, exportB, importB] = [...saves.children] as HTMLElement[];
  saveB.title = 'The game also saves by itself every minute';
  exportB.title = 'Download a backup file';
  importB.title = 'Load a backup file';
  game.append(saves);
  root.append(game);

  const ctl = h('div', 'jsec', '<h4>Controls</h4>');
  ctl.append(button(`<span>Joystick &amp; action button</span><i>${ui.joystickOn ? 'On' : 'Off'}</i>`, () => { ui.setJoystick(!ui.joystickOn); ui.renderPanel(); }, `toggle${ui.joystickOn ? ' on' : ''}`));
  const zoom = h('div', 'pills');
  zoom.append(button('Zoom out', () => ui.renderer.setZoom(-1)), button('Zoom in', () => ui.renderer.setZoom(1)));
  ctl.append(zoom);
  ctl.title = 'Joystick / WASD / arrows: move · Action button / E: use what you face · Tap: walk or do the default action · Long-press / right-click: all options · F1–F6: tabs · `: console';
  root.append(ctl);

  const sound = h('div', 'jsec', '<h4>Sound</h4>');
  const audio = ui.cb.sound;
  sound.append(button(`<span>Mute</span><i>${audio.settings.muted ? 'On' : 'Off'}</i>`, () => {
    audio.save({ ...audio.settings, muted: !audio.settings.muted });
    ui.renderPanel();
  }, `toggle${audio.settings.muted ? ' on' : ''}`));
  for (const [key, name] of [['effects', 'Effects'], ['music', 'Music'], ['ambience', 'Ambience']] as const) {
    const label = h('label', 'sound-volume');
    label.textContent = `${name} `;
    if (key !== 'effects') label.title = 'Reserved for future music and ambience.';
    const input = h('input') as HTMLInputElement;
    input.type = 'range'; input.min = '0'; input.max = '100'; input.value = String(Math.round(audio.settings[key] * 100));
    input.setAttribute('aria-label', `${name} volume`);
    input.title = key === 'effects' ? 'Sound effects volume' : `${name} volume (coming later)`;
    input.addEventListener('input', () => audio.save({ ...audio.settings, [key]: Number(input.value) / 100 }));
    label.append(input);
    sound.append(label);
  }
  root.append(sound);

  const more = h('div', 'jsec', '<h4>More</h4>');
  more.title = 'iPhone: Safari → Share → Add to Home Screen to play full-screen and offline';
  const row = h('div', 'pills');
  row.append(button('Dev console', () => ui.toggleConsole()), button('Main menu', () => ui.cb.menu()));
  more.append(row);
  root.append(more);
}
