import { cleanName, isSaveData, readSaveSlot, type SaveData } from '../game/save';
import { joystickEnabled, saveJoystick } from './options';

type StartMode = 'new' | 'load' | 'import';
type StartGame = (slot: number, data: SaveData | null, mode: StartMode) => string | null;

/** The menu owns no game state: selecting a slot is the only way to start the simulation. */
export function startMenu(root: HTMLElement, version: string, start: StartGame) {
  const menu = document.createElement('main');
  menu.id = 'start-menu';
  menu.innerHTML = `<div class="start-shade"></div><section class="start-card box" aria-label="Main menu">
    <header><span class="start-kicker">A story waiting to be told</span><h1>Hollowmere</h1></header>
    <div class="start-content"></div><p class="start-error" role="alert"></p>
    </section><small class="start-version"></small>`;
  root.append(menu);
  const content = menu.querySelector('.start-content') as HTMLElement;
  const error = menu.querySelector('.start-error') as HTMLElement;
  (menu.querySelector('.start-version') as HTMLElement).textContent = `v${version}`;

  const button = (label: string, action: () => void, className = '') => {
    const b = document.createElement('button');
    b.className = className;
    b.textContent = label;
    b.addEventListener('click', action);
    return b;
  };
  const reset = () => { content.replaceChildren(); error.textContent = ''; };
  const begin = (slot: number, data: SaveData | null, mode: StartMode) => {
    const problem = start(slot, data, mode);
    if (problem) error.textContent = problem;
    else menu.remove();
  };
  const home = () => {
    reset();
    content.append(
      button('New game', () => slots('new'), 'start-primary'),
      button('Load game', () => slots('load')),
      button('Options', options),
    );
  };
  const slots = (mode: StartMode) => {
    reset();
    const heading = document.createElement('h2');
    heading.textContent = mode === 'new' ? 'Choose a slot for your new game' : mode === 'import' ? 'Import into a slot' : 'Choose a save';
    content.append(heading);
    const list = document.createElement('div');
    list.className = 'start-slots';
    for (let slot = 0; slot < 3; slot++) {
      const state = readSaveSlot(slot);
      const b = button('', () => {
        const current = readSaveSlot(slot);
        if (current.status === 'unavailable') { error.textContent = 'Storage is unavailable. No save was changed.'; return; }
        if (mode === 'load') {
          if (current.status === 'saved') begin(slot, current.data, mode);
          else error.textContent = 'This slot no longer has a readable save.';
          return;
        }
        if (mode === 'new') {
          if (current.status !== 'empty' && !confirm(`Replace the save in slot ${slot + 1}? This cannot be undone.`)) return;
          begin(slot, null, mode);
          return;
        }
        const file = document.createElement('input');
        file.type = 'file';
        file.style.display = 'none';
        document.body.append(file);
        file.addEventListener('change', async () => {
          if (!file.files?.[0]) return;
          file.remove();
          try {
            const data: unknown = JSON.parse(await file.files[0].text());
            if (!isSaveData(data)) throw new Error('Invalid save data');
            const latest = readSaveSlot(slot);
            if (latest.status === 'unavailable') { error.textContent = 'Storage is unavailable. No save was changed.'; return; }
            if (latest.status !== 'empty' && !confirm(`Replace the save in slot ${slot + 1}? This cannot be undone.`)) return;
            begin(slot, data, mode);
          } catch (err) {
            console.error('Save import failed', err);
            error.textContent = 'Could not read that save file. Your existing saves were not changed.';
          }
        });
        file.click();
      }, 'start-slot');
      const title = document.createElement('strong');
      title.textContent = `Slot ${slot + 1}`;
      const detail = document.createElement('span');
      detail.textContent = state.status === 'saved' ? cleanName(state.data.player.name)
        : state.status === 'empty' ? 'Empty' : state.status === 'invalid' ? 'Damaged save' : 'Storage unavailable';
      b.append(title, detail);
      if (state.status === 'saved') {
        const info = document.createElement('small');
        const map = typeof state.data.map === 'string' ? state.data.map.replace(/_/g, ' ') : 'Saltmarrow';
        const date = new Date(state.data.savedAt);
        info.textContent = `${map}${Number.isFinite(date.getTime()) ? ` · ${date.toLocaleDateString()}` : ''}`;
        b.title = info.textContent;
        b.append(info);
      }
      b.disabled = state.status === 'unavailable' || (mode === 'load' && state.status !== 'saved');
      list.append(b);
    }
    content.append(list);
    const actions = document.createElement('div');
    actions.className = 'start-actions';
    actions.append(button('Back', home));
    if (mode === 'load') actions.append(button('Import backup', () => slots('import')));
    content.append(actions);
  };
  const options = () => {
    reset();
    const heading = document.createElement('h2');
    heading.textContent = 'Options';
    const joystick = button('', () => {
      saveJoystick(!joystickEnabled());
      update();
    });
    const update = () => { joystick.textContent = `Joystick & action button: ${joystickEnabled() ? 'On' : 'Off'}`; };
    update();
    const hint = document.createElement('p');
    hint.className = 'start-hint';
    hint.textContent = 'Zoom and more settings are available in game.';
    content.append(heading, joystick, hint, button('Back', home));
  };
  home();
}
