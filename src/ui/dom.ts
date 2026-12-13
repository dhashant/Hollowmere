/*
 * Small DOM helpers shared by the UI: element creation, number formatting, HTML escaping, and
 * press handling (tap, long-press, right-click and drag) that works the same for touch and mouse.
 */

const LONG_PRESS_MS = 450;

/** Dragging an item: `icon` is the picture that follows the finger; `drop` gets where it was let go. */
export interface DragOpts { icon: string; drop: (x: number, y: number) => void }

/** True while an item is being dragged: panels hold off redrawing so the dragged slot stays put. */
let dragActive = false;
export const isDragging = () => dragActive;

/**
 * Tap / long-press / right-click on an element. Long-press and right-click both open the menu.
 * With `drag`, moving the finger (or mouse) a little way picks the item up instead.
 */
export function bindPress(el: HTMLElement, tap: (e: PointerEvent) => void, menu?: (x: number, y: number) => void, drag?: DragOpts) {
  let timer = 0, startX = 0, startY = 0, longFired = false, down = false;
  let ghost: HTMLElement | null = null;
  const endDrag = () => { ghost?.remove(); ghost = null; dragActive = false; el.classList.remove('dragging'); };
  el.addEventListener('lostpointercapture', () => { if (ghost && !down) endDrag(); });
  el.addEventListener('pointerdown', (e) => {
    if (e.button === 2) return;
    down = true; longFired = false; startX = e.clientX; startY = e.clientY;
    if (menu && e.pointerType !== 'mouse') {
      timer = window.setTimeout(() => { longFired = true; menu(startX, startY); }, LONG_PRESS_MS);
    }
  });
  el.addEventListener('pointermove', (e) => {
    if (!down) return;
    const moved = Math.hypot(e.clientX - startX, e.clientY - startY) > 10;
    if (moved) clearTimeout(timer);
    if (drag && moved && !ghost && !longFired) {
      el.setPointerCapture(e.pointerId);
      ghost = document.createElement('img');
      ghost.className = 'dragghost';
      (ghost as HTMLImageElement).src = drag.icon;
      document.body.append(ghost);
      dragActive = true;
      el.classList.add('dragging');
    }
    if (ghost) { ghost.style.left = `${e.clientX}px`; ghost.style.top = `${e.clientY}px`; }
  });
  el.addEventListener('pointerup', (e) => {
    clearTimeout(timer);
    if (!down) return;
    down = false;
    if (ghost) { endDrag(); drag!.drop(e.clientX, e.clientY); return; }
    if (!longFired && e.button !== 2) tap(e);
  });
  el.addEventListener('pointercancel', () => { clearTimeout(timer); down = false; endDrag(); });
  el.addEventListener('contextmenu', (e) => {
    e.preventDefault();
    if (menu) menu(e.clientX, e.clientY);
  });
}

/** Create an element with an optional class and inner HTML. */
export const h = (tag: string, cls = '', html = '') => {
  const el = document.createElement(tag);
  if (cls) el.className = cls;
  if (html) el.innerHTML = html;
  return el;
};

/** 12345 → "12,345". */
export const fmt = (n: number) => Math.floor(n).toLocaleString('en-US');
/** Stack sizes as shown on item slots: 99999, 100K, 10M. */
export const qtyLabel = (n: number) => (n >= 10_000_000 ? `${Math.floor(n / 1e6)}M` : n >= 100_000 ? `${Math.floor(n / 1e3)}K` : String(n));
export const stripTags = (s: string) => s.replace(/<[^>]*>/g, '');
/** Escape text typed by the player (or loaded from a save) before it goes into innerHTML. */
export const escapeHtml = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
