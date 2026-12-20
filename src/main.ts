import './ui/style.css';
import { Sound } from './audio/sound';
import { version } from '../package.json';
import { TICK_MS } from './core/constants';
import { ITEMS } from './data/items';
import { port } from './data/regions/mainland/map/layout';
import { buildSaltmarrow } from './data/maps/saltmarrow';
import { runCommand } from './game/debug';
import { Game } from './game/game';
import { apply, isSaveData, readSaveSlot, saveToStorage, serialize, writeSave, type SaveData } from './game/save';
import { charSprite, type Facing } from './render/characters';
import { runGroundBench } from './render/bench';
import { lh, lw } from './render/px';
import { CREATURE_KINDS, creature, creatureSize } from './render/sprites';
import { Renderer } from './render/renderer';
import { escapeHtml } from './ui/dom';
import { setupCanvasInput } from './ui/input';
import { startMenu } from './ui/start-menu';
import { applyTheme } from './ui/theme';
import { TABS, type Tab, UI } from './ui/ui';

/** Set just before an import reloads the page, so the next load can say the import worked. */
const IMPORTED_KEY = 'hollowmere.imported';

const canvas = document.getElementById('game') as HTMLCanvasElement;
applyTheme();
const root = document.getElementById('ui') as HTMLElement;
const sound = new Sound();

let stopPreview = () => {};
function startGame(slot: number, saved: SaveData | null, mode: 'new' | 'load' | 'import'): string | null {
  const game = new Game(buildSaltmarrow());
  if (saved) {
    try {
      apply(game, saved);
      game.message(mode === 'import' || sessionStorage.getItem(IMPORTED_KEY) !== null ? 'Save imported. Welcome back to Hollowmere.' : 'Welcome back to Hollowmere.');
      sessionStorage.removeItem(IMPORTED_KEY);
    } catch (err) {
      console.error('Save could not be loaded', err);
      return 'This save could not be loaded. It has not been changed.';
    }
  } else {
    game.message('You wake on a cold beach. Wreckage is scattered across the sand...', 'quest');
    game.message('Tap the shipwreck to search it. Long-press (or right-click) anything for more options.');
  }
  if (mode !== 'load' && !saveToStorage(game, slot)) return 'Could not write this slot. Check your storage; no game was started.';
  stopPreview();

  // Dev helper: ?bankfill=1 puts one of (nearly) everything in the bank, for testing the bank screen.
  if (new URLSearchParams(location.search).get('bankfill') === '1') {
    for (const id of Object.keys(ITEMS).slice(0, 48)) game.player.bank.push({ id, qty: ITEMS[id].stackable ? 50 + id.length * 37 : 1 + (id.length % 7) });
  }

  // Dev helper: ?cmd=tele 31 21;give bronze_sword runs console commands at startup.
  const devCmds = new URLSearchParams(location.search).get('cmd');
  // Replies echo the command back, and chat lines are HTML, so escape them: a crafted link must not inject markup.
  if (devCmds) for (const c of devCmds.split(';')) game.message(escapeHtml(runCommand(game, c)), 'warn');

  const autoSave = () => { if (!saveToStorage(game, slot)) game.message('Could not save: storage is full or unavailable.', 'warn'); };
  const save = () => { if (saveToStorage(game, slot)) game.message('Game saved.'); else game.message('Could not save: storage is full or unavailable.', 'warn'); };
  game.onSave = autoSave;

  const renderer = new Renderer(canvas, game);
  // Dev helper: ?bench=1 measures ground rendering (try it with ?cmd=goto testfield) and prints the result.
  if (new URLSearchParams(location.search).get('bench') === '1') {
    const r = runGroundBench(renderer, game);
    console.log('ground bench', JSON.stringify(r));
    document.body.dataset.bench = JSON.stringify(r);
    game.message(escapeHtml(`Bench ${r.map} ${r.canvas}: load ${r.loadMs} ms · ${r.frames} frames avg ${r.avgMs} p95 ${r.p95Ms} max ${r.maxMs} ms · slow ${r.slowFrames} · stalls ${r.stalls}`), 'warn');
    game.message(escapeHtml(`Chunks ${r.chunksCached}/${r.chunksTotal} cached, ${r.painted} painted at ${r.msPerChunk} ms (longest frame slice ${r.maxWorkMs} ms) · images ${r.totalMB} MB (chunks ${r.chunkMB}, map ${r.mapMB})`), 'warn');
  }
  const ui = new UI(root, game, renderer, {
    sound,
    save,
    exportSave: () => {
      const blob = new Blob([JSON.stringify(serialize(game), null, 1)], { type: 'application/json' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = `hollowmere-save-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    },
    importSave: async (file) => {
      try {
        const data: unknown = JSON.parse(await file.text());
        if (!isSaveData(data)) throw new Error('not a save file');
        const test = new Game(buildSaltmarrow());
        apply(test, structuredClone(data));
        if (!confirm(`Replace the save in slot ${slot + 1} with this backup?`)) return;
        sessionStorage.setItem(IMPORTED_KEY, String(slot));
        // Stop saving first: the reload hides the page, and saving then would write the game in
        // memory straight over the file just imported.
        game.onSave = null;
        if (!writeSave(data, slot)) { sessionStorage.removeItem(IMPORTED_KEY); game.onSave = autoSave; throw new Error('storage full or unavailable'); }
        location.reload();
      } catch (err) {
        console.error('Save import failed', err);
        game.message('Could not import that save. Check the file and available storage.', 'warn');
      }
    },
    menu: () => {
      if (!saveToStorage(game, slot)) { game.message('Could not save: storage is full or unavailable.', 'warn'); return; }
      game.onSave = null;
      location.reload();
    },
  });

  const params = new URLSearchParams(location.search);
  if (params.get('qview')) ui.setQuestView(params.get('qview')!);
  const devTab = params.get('tab');
  if (devTab && (TABS as readonly string[]).includes(devTab)) ui.selectTab(devTab as Tab, true);
  if (params.get('codex')) ui.openCodex(params.get('codex')!);
  if (params.has('touch')) ui.setJoystick(params.get('touch') === '1');
  if (params.get('journal')) ui.openJournal(params.get('journal')!);
  if (params.get('zoom')) renderer.setZoom(+params.get('zoom')!);
  if (params.get('map') === '1') ui.toggleWorldMap(true);
  if (params.get('mapzoom')) renderer.worldMapReset(Math.max(1, +params.get('mapzoom')! || 1));
  if (params.get('inspect')) ui.inspectItem(params.get('inspect')!);
  if (params.get('lamp') === '1') ui.openFirstLamp();
  if (params.get('guide')) ui.openGuide(params.get('guide') as Parameters<typeof ui.openGuide>[0]);
  // Dev helper: ?sprites=1 lays out the player's walk frames (still, step 1, step 2) in each direction.
  if (params.get('sprites') === '1') {
    const S = 8;
    const sheet = document.createElement('canvas');
    const dirs: Facing[] = ['down', 'up', 'left', 'right'];
    sheet.width = 3 * 20 * S; sheet.height = dirs.length * 24 * S;
    sheet.style.cssText = 'position:fixed;inset:0;z-index:99;background:#cfe0b8;image-rendering:pixelated;width:100vw;height:100vh;object-fit:contain';
    const ctx = sheet.getContext('2d')!;
    ctx.imageSmoothingEnabled = false;
    dirs.forEach((d, r) => {
      for (const f of [0, 1, 2] as const) {
        const img = charSprite(game.player.appearance, d, f);
        ctx.drawImage(img, (f * 20 + 2) * S, (r * 24 + 1) * S, 16 * S, 21 * S);
      }
    });
    document.body.append(sheet);
  }
  // Dev helper: ?sprites=creatures lays out every creature (or `&kinds=dog,horse`), standing then stepping, beside the player for scale.
  // `&poses=raise,slam` shows those poses instead (a boss's attack animations), each in both frames.
  if (params.get('sprites') === 'creatures' && params.get('poses')) {
    const poses = params.get('poses')!.split(','), kind = (params.get('kinds') ?? 'rat_king').split(',')[0] as (typeof CREATURE_KINDS)[number];
    const [w, h] = creatureSize(kind), S = 4, cw = w + 4, rh = h + 6;
    const sheet = document.createElement('canvas');
    sheet.width = (16 + poses.length * cw) * S; sheet.height = rh * 2 * S;
    sheet.style.cssText = 'position:fixed;inset:0;z-index:99;background:#cfe0b8;image-rendering:pixelated;width:100vw;height:100vh;object-fit:contain';
    const ctx = sheet.getContext('2d')!;
    ctx.imageSmoothingEnabled = false;
    for (const f of [0, 1] as const) {
      const y0 = (f + 1) * rh - 3;
      ctx.drawImage(charSprite(game.player.appearance, 'right', 0), 0, (y0 - 21) * S, 16 * S, 21 * S);
      poses.forEach((pose, i) => { ctx.drawImage(creature(kind, 'right', f, pose), (16 + i * cw) * S, (y0 - h) * S, w * S, h * S); });
    }
    document.body.append(sheet);
  } else if (params.get('sprites') === 'creatures') {
    const only = params.get('kinds')?.split(',');
    const kinds = CREATURE_KINDS.filter((k) => !only || only.includes(k)), cols = Math.min(4, kinds.length);
    const big = kinds.map((k) => creatureSize(k)), cw = Math.max(...big.map(([w]) => w)) + 4, rh = Math.max(24, ...big.map(([, h]) => h + 4));
    const S = 5, colW = 18 + cw * 2;
    const sheet = document.createElement('canvas');
    sheet.width = cols * colW * S; sheet.height = Math.ceil(kinds.length / cols) * rh * S;
    sheet.style.cssText = 'position:fixed;inset:0;z-index:99;background:#cfe0b8;image-rendering:pixelated;width:100vw;height:100vh;object-fit:contain';
    const ctx = sheet.getContext('2d')!;
    ctx.imageSmoothingEnabled = false;
    kinds.forEach((k, i) => {
      const x0 = (i % cols) * colW, y0 = Math.floor(i / cols) * rh + rh - 2;
      ctx.drawImage(charSprite(game.player.appearance, 'right', 0), (x0 + 1) * S, (y0 - 21) * S, 16 * S, 21 * S);
      for (const f of [0, 1] as const) {
        const img = creature(k, 'right', f);
        ctx.drawImage(img, (x0 + 18 + f * cw) * S, (y0 - lh(img)) * S, lw(img) * S, lh(img) * S);
      }
    });
    document.body.append(sheet);
  }

  let acc = 0;
  let last = performance.now();
  const progress = () => Math.min(1, acc / TICK_MS);
  setupCanvasInput(canvas, game, renderer, ui, progress);

  function frame(now: number) {
    acc += now - last;
    last = now;
    if (acc > TICK_MS * 5) acc = TICK_MS; // came back from a pause: don't fast-forward
    while (acc >= TICK_MS) {
      game.tick();
      acc -= TICK_MS;
    }
    const t = progress();
    renderer.render(now, t);
    for (const cue of game.soundEvents.splice(0)) sound.play(cue);
    ui.update(now, t);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);

  window.addEventListener('resize', () => renderer.resize());
  // iOS kills background tabs without warning: save whenever we're hidden.
  document.addEventListener('visibilitychange', () => { if (document.hidden) game.onSave?.(); });
  window.addEventListener('pagehide', () => game.onSave?.());
  // Block pinch-zoom / double-tap zoom on iOS Safari.
  document.addEventListener('gesturestart', (e) => e.preventDefault());
  document.addEventListener('dblclick', (e) => e.preventDefault());

  // Handy for debugging in the browser console.
  (window as unknown as { game: Game }).game = game;
  return null;
}

const params = new URLSearchParams(location.search);
if ('serviceWorker' in navigator && import.meta.env.PROD) {
  navigator.serviceWorker.register('./sw.js').catch((err) => console.warn('SW registration failed', err));
}
const imported = sessionStorage.getItem(IMPORTED_KEY);
const debugKeys = ['cmd', 'bankfill', 'bench', 'qview', 'tab', 'touch', 'journal', 'zoom', 'map', 'mapzoom', 'inspect', 'lamp', 'guide', 'sprites', 'codex'];
const debug = debugKeys.some((key) => params.has(key));
const initialSlot = imported !== null && /^[0-2]$/.test(imported) ? Number(imported) : 0;
const initial = readSaveSlot(initialSlot);
let started = false;
if ((imported !== null || debug) && (initial.status === 'saved' || initial.status === 'empty')) {
  const problem = startGame(initialSlot, initial.status === 'saved' ? initial.data : null, initial.status === 'saved' ? 'load' : 'new');
  if (problem) console.error(problem);
  else started = true;
}
if (!started) {
  startMenu(root, version, startGame);
  const preview = new Game(buildSaltmarrow());
  preview.teleport(31, 21);
  const backdrop = new Renderer(canvas, preview);
  const harbour = port(25, 65);
  const scenes = [
    { map: 'saltmarrow', x: 31, y: 21 },
    { map: 'saltmarrow', x: 13, y: 34 },
    { map: 'mainland', ...harbour },
    { map: 'sewers', x: 37, y: 31 },
  ];
  let running = true;
  let scene = 0;
  let next = performance.now() + 10000;
  stopPreview = () => { running = false; };
  const show = (now: number) => {
    if (!running) return;
    if (now >= next) {
      scene = (scene + 1) % scenes.length;
      const view = scenes[scene];
      preview.enterMap(view.map, view.x, view.y);
      next = now + 10000;
    }
    backdrop.render(now, 1);
    requestAnimationFrame(show);
  };
  requestAnimationFrame(show);
}
