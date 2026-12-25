// The current CV, its undo history, and saving in this browser.

import { VERSION, migrate, emptyState } from './model.js';

const KEY = 'kreator-cv:v1';
const BACKUP = 'kreator-cv:przed-zmiana-v'; // + version of the older save
const LIMIT = 100;

const listeners = [];
let state;
let past = [];
let future = [];
let lastKey = null;
let lastTime = 0;
let timer = 0;

export const get = () => state;
export const subscribe = (fn) => listeners.push(fn);
const tell = (what) => listeners.forEach((fn) => fn(what));

// The photo is large and rarely changes, so snapshots share it instead of copying it.
const snapshot = () => {
  const { photo, ...rest } = state;
  return { json: JSON.stringify(rest), photo };
};
const restore = (s) => ({ ...JSON.parse(s.json), photo: s.photo });

export function load() {
  let raw = null;
  let saved = null;
  try {
    raw = localStorage.getItem(KEY);
    saved = JSON.parse(raw);
  } catch { /* unreadable or blocked storage: start empty */ }
  state = migrate(saved);
  if (saved && !(saved.v >= VERSION)) {
    // keep the old save untouched next to the converted one
    try { localStorage.setItem(BACKUP + (saved.v || 1), raw); } catch { /* full storage */ }
    save();
  }
}

export function save() {
  clearTimeout(timer);
  timer = 0;
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
    tell({ type: 'saved' });
  } catch {
    tell({ type: 'save-failed' });
  }
}

/**
 * Change the CV. `key` joins quick successive changes (typing in one field, dragging a slider)
 * into one undo step; `source` tells listeners who made the change.
 */
export function change(fn, { key = null, source = '' } = {}) {
  const before = snapshot();
  fn(state);
  const after = snapshot();
  if (after.json === before.json && after.photo === before.photo) return false;
  const now = Date.now();
  if (!key || key !== lastKey || now - lastTime > 1200) {
    past.push(before);
    if (past.length > LIMIT) past.shift();
  }
  lastKey = key;
  lastTime = now;
  future = [];
  clearTimeout(timer);
  timer = setTimeout(save, 250);
  tell({ type: 'change', source, key });
  return true;
}

// For changes that are not worth an undo step, such as opening an empty field.
export function quiet(fn) {
  fn(state);
  clearTimeout(timer);
  timer = setTimeout(save, 250);
  tell({ type: 'change', source: 'quiet' });
}

function step(from, to) {
  if (!from.length) return false;
  to.push(snapshot());
  state = restore(from.pop());
  lastKey = null;
  save();
  tell({ type: 'change', source: 'history' });
  return true;
}
export const undo = () => step(past, future);
export const redo = () => step(future, past);
export const canUndo = () => past.length > 0;
export const canRedo = () => future.length > 0;

export const clear = () => change((s) => {
  const { template } = s;
  Object.assign(s, emptyState(), { template });
});

window.addEventListener('pagehide', () => { if (timer) save(); });
document.addEventListener('visibilitychange', () => { if (document.hidden && timer) save(); });
