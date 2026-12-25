// The preview: typing in place, selecting blocks, moving them with keys, buttons and dragging.

import * as store from './store.js';
import {
  KINDS, RANGES, findItem, findSection, getPath, setPath, writeText, splitLines, itemBlank, sectionBlank, newItem,
  layoutOf, layoutValue, blockStyle, moveSection, sectionPeers, tplOf, sideOf, photoSideOf, photoMoves, columnOf, setColumn,
} from './model.js';
import { layoutCv, gapsOf, listInline, MM } from './render.js';
import { untypo } from './typo.js';

const $ = (id) => document.getElementById(id);
const PAGE_W = 210 * MM;
const PAGE_H = 297 * MM;
const PAGE_GAP = 34;

// What is being worked on; not part of the CV.
export const ui = { selected: null, focusPath: null, fill: null, item: null, ghosts: true, zoom: 0 };

let stage; let canvas; let pages; let overlay; let host; let bar; let live;
let drawn = '';
let rendering = false;
let pointerDown = false;
let settleTimer = 0;
let scale = 1;
let note = () => {};

export const say = (text) => { live.textContent = text; };

/* ---------- drawing ---------- */

export function render({ keep = false } = {}) {
  const r = layoutCv(store.get(), host, { mode: 'edit', ghosts: ui.ghosts, ui });
  // While somebody is typing, the page is left alone unless something has to move to another page.
  if (!(keep && r.signature === drawn)) {
    const focus = readFocus();
    rendering = true;
    pages.replaceChildren(...r.sheets.map((sheet, i) => {
      const page = document.createElement('div');
      page.className = 'page';
      const label = document.createElement('div');
      label.className = 'page-label';
      label.textContent = `Strona ${i + 1} z ${r.count}`;
      page.append(sheet, label);
      return page;
    }));
    drawn = r.signature;
    fitZoom();
    if (focus) restoreFocus(focus);
    rendering = false;
  }
  showSelection();
  return r;
}

export function fitZoom() {
  const room = stage.clientWidth - (stage.clientWidth < 700 ? 20 : 88);
  scale = ui.zoom || Math.min(1.12, room / PAGE_W);
  pages.style.transform = `scale(${scale})`;
  const n = pages.childElementCount;
  canvas.style.width = `${PAGE_W * scale}px`;
  canvas.style.height = `${(n * PAGE_H + (n - 1) * PAGE_GAP + 26) * scale}px`;
  $('zoom-value').textContent = `${Math.round(scale * 100)}%`;
}
export function zoomBy(step) {
  const steps = [0.4, 0.5, 0.65, 0.8, 0.9, 1, 1.12, 1.25, 1.5, 1.75, 2];
  const next = step > 0 ? steps.find((s) => s > scale + 0.01) : steps.reverse().find((s) => s < scale - 0.01);
  if (next) ui.zoom = next;
  fitZoom();
  showSelection();
}

/* ---------- caret ---------- */

const fieldAt = (path) => pages.querySelector(`[data-path="${CSS.escape(path)}"]`);
const blockAt = (id) => pages.querySelector(`[data-block="${CSS.escape(id)}"]`);

function caret(el) {
  const sel = getSelection();
  if (!sel.rangeCount || !el.contains(sel.focusNode)) return null;
  const r = document.createRange();
  r.selectNodeContents(el);
  r.setEnd(sel.focusNode, sel.focusOffset);
  return { at: r.toString().length, collapsed: sel.isCollapsed, length: el.textContent.length };
}
function setCaret(el, at) {
  const sel = getSelection();
  const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
  let left = at;
  for (let n = walker.nextNode(); n; n = walker.nextNode()) {
    if (left <= n.length) { sel.collapse(n, left); return; }
    left -= n.length;
  }
  sel.selectAllChildren(el);
  sel.collapseToEnd();
}
function readFocus() {
  const el = document.activeElement;
  if (!el || !pages.contains(el)) return null;
  if (el.dataset.path) return { path: el.dataset.path, at: caret(el)?.at ?? 0 };
  return el.dataset.block ? { block: el.dataset.block } : null;
}
function restoreFocus(f) {
  const el = f.path ? fieldAt(f.path) : blockAt(f.block);
  if (!el) return;
  el.focus({ preventScroll: true });
  if (f.path) setCaret(el, f.at);
}

/** Put the cursor into a piece of text in the preview. */
function edit(path, at = 0) {
  const id = path.split('.')[1];
  ui.focusPath = path;
  ui.item = path.startsWith('i.') ? id : null;
  render();
  const el = fieldAt(path);
  if (!el) return;
  el.focus({ preventScroll: true });
  setCaret(el, at === 'end' ? el.textContent.length : at);
  reveal(el);
}
function reveal(el) {
  const r = el.getBoundingClientRect();
  const s = stage.getBoundingClientRect();
  if (r.top < s.top + 30 || r.bottom > s.bottom - 30) stage.scrollTop += r.top - s.top - s.height * 0.35;
  if (r.left < s.left + 10 || r.left > s.right - 60) stage.scrollLeft += r.left - s.left - 24;
}

// After focus has moved, work out what is selected and tidy up what was left behind.
function settle() {
  clearTimeout(settleTimer);
  settleTimer = setTimeout(() => {
    if (pointerDown || ui.composing) { settle(); return; }
    const el = document.activeElement;
    if (bar.contains(el) || overlay.contains(el)) return;
    const inPages = el && pages.contains(el);
    const before = JSON.stringify([ui.focusPath, ui.item, ui.fill]);
    const left = ui.focusPath;
    ui.focusPath = (inPages && el.dataset.path) || null;
    const block = inPages ? el.closest('[data-block]') : null;
    ui.selected = block ? block.dataset.block : null;
    const itemEl = inPages ? el.closest('[data-block^="i."]') : null;
    ui.item = itemEl ? itemEl.dataset.block.slice(2) : null;
    if (ui.fill) {
      const s = findSection(store.get(), ui.fill);
      if (!s || !block || !el.closest(`[data-block="s.${ui.fill}"]`)) {
        if (s && s.items && sectionBlank(s, store.get()) && s.items.length) store.quiet(() => { s.items = []; });
        ui.fill = null;
      }
    }
    if (left && left !== ui.focusPath && small() && !ui.focusPath) ui.zoom = 0;
    if (before !== JSON.stringify([ui.focusPath, ui.item, ui.fill]) || left) render();
    else showSelection();
  }, pointerDown || ui.composing ? 50 : 0);
}
const small = () => stage.clientWidth < 700;

/* ---------- typing ---------- */

function onInput(e) {
  const el = e.target.closest('[data-path]');
  if (!el) return;
  if (!el.textContent.replace(/\n/g, '') && !e.isComposing) el.replaceChildren();
  ui.composing = !!e.isComposing;
  const { path } = el.dataset;
  store.change((s) => writeText(s, path, untypo(el.textContent)), { key: `t:${path}`, source: 'canvas' });
}

const allFields = () => [...pages.querySelectorAll('[data-path], [data-goto]')];
function neighbour(el, step) {
  const list = allFields();
  return list[list.indexOf(el) + step] || null;
}
function goTo(el, at) {
  if (el.dataset.goto) { startFilling(el); return; }
  edit(el.dataset.path, at);
}

// Enter: a new bullet, paragraph or list item; in one-line fields, on to the next field.
function onEnter(el, at) {
  const { path } = el.dataset;
  const [base, line] = path.split('#');
  if (line !== undefined) {
    const k = Number(line);
    const lines = splitLines(getPath(store.get(), base));
    if (!lines[k].trim() && k === lines.length - 1 && k > 0) {
      const next = neighbour(el, 1);
      const target = next && next.dataset.path;
      store.change((s) => setPath(s, base, lines.slice(0, k).join('\n')));
      if (target) edit(target, 'end');
      return;
    }
    lines.splice(k, 1, lines[k].slice(0, at).trimEnd(), lines[k].slice(at).trimStart());
    ui.focusPath = `${base}#${k + 1}`;
    store.change((s) => setPath(s, base, lines.join('\n')));
    edit(`${base}#${k + 1}`);
    return;
  }
  const hit = path.startsWith('i.') && findItem(store.get(), path.split('.')[1]);
  if (hit && KINDS[hit.section.kind].type === 'list') {
    const it = newItem(hit.section.kind);
    const key = path.split('.')[2];
    if (key === 'name') {
      const text = String(hit.item.name);
      it.name = text.slice(at).trim();
      ui.item = it.id;
      store.change((s) => {
        const h = findItem(s, hit.item.id);
        h.item.name = text.slice(0, at).trim();
        h.section.items.splice(h.index + 1, 0, it);
      });
    } else {
      ui.item = it.id;
      store.change((s) => { const h = findItem(s, hit.item.id); h.section.items.splice(h.index + 1, 0, it); });
    }
    edit(`i.${it.id}.name`);
    return;
  }
  const next = neighbour(el, 1);
  if (next) goTo(next, 'end');
}

// Backspace at the start joins with the line above; an empty list item disappears.
function joinUp(path) {
  const [base, line] = path.split('#');
  if (line !== undefined && Number(line) > 0) {
    const k = Number(line);
    const lines = splitLines(getPath(store.get(), base));
    const at = lines[k - 1].length;
    lines.splice(k - 1, 2, lines[k - 1] + lines[k]);
    ui.focusPath = `${base}#${k - 1}`;
    store.change((s) => setPath(s, base, lines.join('\n')));
    edit(`${base}#${k - 1}`, at);
    return true;
  }
  const hit = path.startsWith('i.') && findItem(store.get(), path.split('.')[1]);
  if (hit && KINDS[hit.section.kind].type === 'list' && itemBlank(hit.item) && hit.index > 0) {
    const prev = hit.section.items[hit.index - 1];
    store.change((s) => { const h = findItem(s, hit.item.id); h.section.items.splice(h.index, 1); });
    edit(`i.${prev.id}.name`, 'end');
    return true;
  }
  return false;
}

function onPaste(e) {
  const el = e.target.closest && e.target.closest('[data-path]');
  if (!el) return;
  e.preventDefault();
  const lines = (e.clipboardData.getData('text/plain') || '').split(/\r?\n/)
    .map((l) => l.replace(/^\s*(?:[•·▪◦‣*–-]|\d+[.)])\s+/, '').trim()).filter(Boolean);
  if (!lines.length) return;
  const [base, line] = el.dataset.path.split('#');
  if (line === undefined || lines.length === 1) {
    document.execCommand('insertText', false, lines.join(' '));
    return;
  }
  const sel = getSelection().getRangeAt(0);
  const pre = document.createRange();
  pre.selectNodeContents(el);
  pre.setEnd(sel.startContainer, sel.startOffset);
  const from = pre.toString().length;
  const to = from + sel.toString().length;
  const all = splitLines(getPath(store.get(), base));
  const k = Number(line);
  const last = lines[lines.length - 1];
  const joined = [all[k].slice(0, from) + lines[0], ...lines.slice(1)];
  joined[joined.length - 1] += all[k].slice(to);
  all.splice(k, 1, ...joined);
  store.change((s) => setPath(s, base, all.join('\n')));
  edit(`${base}#${k + lines.length - 1}`, last.length);
}

function onEditKey(e, el) {
  if (e.isComposing) return;
  const c = caret(el);
  if (e.key === 'Escape') {
    e.preventDefault();
    const block = el.closest('[data-block]');
    if (block) block.focus({ preventScroll: true });
  } else if (e.key === 'Enter') {
    e.preventDefault();
    if (!c.collapsed) document.execCommand('delete');
    onEnter(el, caret(el)?.at ?? 0);
  } else if (e.key === 'Backspace' && c?.collapsed && c.at === 0) {
    if (joinUp(el.dataset.path)) e.preventDefault();
  } else if (e.key === 'Delete' && c?.collapsed && c.at === c.length) {
    const [base, line] = el.dataset.path.split('#');
    if (line !== undefined && Number(line) < splitLines(getPath(store.get(), base)).length - 1) {
      e.preventDefault();
      joinUp(`${base}#${Number(line) + 1}`);
    }
  } else if (e.key === 'Tab') {
    const next = neighbour(el, e.shiftKey ? -1 : 1);
    if (next) {
      e.preventDefault();
      goTo(next, 'end');
    }
  } else if (e.altKey && /^Arrow/.test(e.key)) {
    e.preventDefault();
    move(ui.selected, e.key);
  } else if ((e.key === 'ArrowUp' || e.key === 'ArrowDown') && c && !e.shiftKey) {
    const up = e.key === 'ArrowUp';
    const range = getSelection().getRangeAt(0);
    const rects = range.getClientRects();
    const box = el.getBoundingClientRect();
    const line = parseFloat(getComputedStyle(el).lineHeight) * scale;
    const at = rects.length ? rects[0] : box;
    if (up ? at.top - box.top < line * 0.6 : box.bottom - at.bottom < line * 0.6) {
      const next = neighbour(el, up ? -1 : 1);
      if (next && next.dataset.path) {
        e.preventDefault();
        goTo(next, up ? 'end' : 0);
      }
    }
  }
}

/* ---------- example text ---------- */

// Clicking grey example text opens the real, empty field in its place.
function startFilling(el) {
  const target = el.dataset.goto;
  if (target.startsWith('p.')) { edit(target); return; }
  const m = /^s\.([^.:]+)(?:\.text|:(\w+))$/.exec(target);
  const s = findSection(store.get(), m[1]);
  ui.fill = s.id;
  if (!m[2]) { edit(`s.${s.id}.text#0`); return; }
  let it = s.items.find(itemBlank);
  if (!it) {
    it = newItem(s.kind);
    store.quiet(() => s.items.push(it));
  }
  const field = KINDS[s.kind].fields.find((f) => f.k === m[2]);
  edit(`i.${it.id}.${m[2]}${field && field.role === 'desc' ? '#0' : ''}`);
}

/* ---------- changing a block ---------- */

const kindOf = (id) => (id ? id.split('.')[0] : '');
const headerGap = { name: 0, role: 1, contact: 2.4 };

function limits(id) {
  const st = store.get();
  const g = gapsOf(st);
  const gap = id.startsWith('s.') ? g.section : id.startsWith('i.') ? g.entry : headerGap[id] || 0;
  const el = blockAt(id);
  const narrow = el && el.closest('.side');
  return { before: [-Math.floor(gap), 80], indent: [0, narrow ? 15 : 60] };
}
export function nudge(id, dx, dy, exact) {
  if (!id || id === 'photo' || id === 'gdpr') return;
  const lim = limits(id);
  store.change((s) => {
    const { blocks } = layoutOf(s);
    const b = { ...blocks[id] };
    const put = (key, v) => {
      const c = Math.round(Math.min(lim[key][1], Math.max(lim[key][0], v)) * 100) / 100;
      if (c) b[key] = c; else delete b[key];
    };
    if (exact) {
      if (dy !== null) put('before', dy);
      if (dx !== null) put('indent', dx);
    } else {
      if (dy) put('before', Math.round(b.before || 0) + dy);
      if (dx) put('indent', Math.round(b.indent || 0) + dx);
    }
    if (Object.keys(b).length) blocks[id] = b; else delete blocks[id];
  }, { key: `n:${id}`, source: 'layout' });
  flashGuides(id);
}

function move(id, key) {
  const st = store.get();
  if (kindOf(id) === 'i') {
    const { section, index, item } = findItem(st, id.slice(2));
    const to = index + (key === 'ArrowUp' ? -1 : key === 'ArrowDown' ? 1 : 0);
    if (to === index || to < 0 || to >= section.items.length) return;
    store.change((s) => { const { items } = findSection(s, section.id); items.splice(to, 0, ...items.splice(index, 1)); });
    say(`Pozycja ${to + 1} z ${section.items.length}`);
    afterMove(`i.${item.id}`);
  } else if (kindOf(id) === 's') {
    const s0 = findSection(st, id.slice(2));
    if (key === 'ArrowLeft' || key === 'ArrowRight') { otherColumn(s0); return; }
    moveSectionBy(s0.id, key === 'ArrowUp' ? -1 : 1);
    afterMove(id);
  }
}
export function moveSectionBy(id, step) {
  const st = store.get();
  const s0 = findSection(st, id);
  const peers = sectionPeers(st, s0);
  const next = peers[peers.indexOf(s0) + step];
  if (!next) return;
  store.change((s) => {
    const at = s.sections.findIndex((x) => x.id === next.id);
    moveSection(s, id, step > 0 ? at + 1 : at);
  });
  say(`${s0.title}: miejsce ${peers.indexOf(s0) + step + 1} z ${peers.length}`);
}
export function columnName(st, col) {
  if (!tplOf(st).equal) return `do ${col === 'side' ? 'wąskiej' : 'szerokiej'} kolumny`;
  return `do ${(col === 'side') === (sideOf(st) === 'left') ? 'lewej' : 'prawej'} kolumny`;
}
export function otherColumn(s0) {
  const st = store.get();
  if (tplOf(st).cols !== 2) return;
  const to = columnOf(st, s0) === 'side' ? 'main' : 'side';
  store.change((s) => setColumn(s, findSection(s, s0.id), to));
  say(`${s0.title}: przeniesiono ${columnName(st, to)}`);
  afterMove(`s.${s0.id}`);
}
function afterMove(id) {
  const el = blockAt(id);
  if (el) reveal(el);
}

export function select(id, focus = true) {
  ui.selected = id;
  const el = id && blockAt(id);
  if (el && focus) el.focus({ preventScroll: true });
  if (el) reveal(el);
  showSelection();
}

function removeBlock(id) {
  const st = store.get();
  if (kindOf(id) === 'i') {
    const { section } = findItem(st, id.slice(2));
    store.change((s) => { const h = findItem(s, id.slice(2)); h.section.items.splice(h.index, 1); });
    note('Usunięto wpis.', true);
    select(`s.${section.id}`);
  } else if (kindOf(id) === 's') {
    const s0 = findSection(st, id.slice(2));
    store.change((s) => { findSection(s, s0.id).hidden = true; });
    note(`Ukryto sekcję „${s0.title}”. Włączysz ją w zakładce Treść.`, true);
    select(null);
  } else if (id === 'photo') {
    store.change((s) => { s.showPhoto = false; });
    note('Ukryto zdjęcie.', true);
    select(null);
  } else if (id === 'gdpr') {
    store.change((s) => { s.gdpr.enabled = false; });
    note('Ukryto klauzulę RODO.', true);
    select(null);
  }
}

const LABELS = { name: 'Imię i nazwisko', role: 'Zawód', contact: 'Kontakt', photo: 'Zdjęcie', gdpr: 'Klauzula RODO' };
function labelOf(id) {
  const st = store.get();
  if (kindOf(id) === 's') return `Sekcja: ${findSection(st, id.slice(2))?.title || 'bez nazwy'}`;
  if (kindOf(id) === 'i') {
    const hit = findItem(st, id.slice(2));
    if (!hit) return '';
    const f = KINDS[hit.section.kind].fields[0].k;
    return hit.item[f] || KINDS[hit.section.kind].blank;
  }
  return LABELS[id] || '';
}

const ACTIONS = {
  left: (id) => align(id, 'left'),
  center: (id) => align(id, 'center'),
  right: (id) => align(id, 'right'),
  more: (id) => nudge(id, 0, 1),
  less: (id) => nudge(id, 0, -1),
  in: (id) => nudge(id, 1, 0),
  out: (id) => nudge(id, -1, 0),
  up: (id) => move(id, 'ArrowUp'),
  down: (id) => move(id, 'ArrowDown'),
  column: (id) => move(id, 'ArrowRight'),
  section: (id) => select(`s.${findItem(store.get(), id.slice(2)).section.id}`),
  format: (id) => store.change((s) => {
    const x = findSection(s, id.slice(2));
    x.format = listInline(s, x, x.items) ? 'lines' : 'inline';
  }),
  remove: removeBlock,
  reset: (id) => store.change((s) => { delete layoutOf(s).blocks[id]; }, { source: 'layout' }),
};
function align(id, value) {
  if (id === 'photo') {
    store.change((s) => { s.design.photoSide = value; }, { source: 'layout' });
    return;
  }
  store.change((s) => {
    const { blocks } = layoutOf(s);
    blocks[id] = { ...blocks[id], align: value };
  }, { source: 'layout' });
}

/* ---------- selection frame, handles, toolbar ---------- */

const el = (tag, cls, attrs = {}) => {
  const x = document.createElement(tag);
  x.className = cls;
  Object.entries(attrs).forEach(([k, v]) => x.setAttribute(k, v));
  return x;
};
let gripS; let gripI; let spaceH; let indentH; let dropline; let guideV; let guideH; let measure; let dividers = [];
let hover = null;

const inCanvas = (r) => {
  const c = canvas.getBoundingClientRect();
  return { left: r.left - c.left, top: r.top - c.top, right: r.right - c.left, bottom: r.bottom - c.top, width: r.width, height: r.height };
};
const place = (x, left, top, extra = {}) => {
  x.hidden = false;
  x.style.left = `${left}px`;
  x.style.top = `${top}px`;
  Object.entries(extra).forEach(([k, v]) => { x.style[k] = typeof v === 'number' ? `${v}px` : v; });
};
const exists = (id) => {
  const k = kindOf(id);
  if (k === 's') return !!findSection(store.get(), id.slice(2));
  if (k === 'i') return !!findItem(store.get(), id.slice(2));
  return !!id;
};

function showSelection() {
  const st = store.get();
  if (ui.selected && (!exists(ui.selected) || !blockAt(ui.selected))) ui.selected = null;
  const id = ui.selected;
  pages.querySelectorAll('.selected').forEach((x) => x.classList.remove('selected'));
  if (id) pages.querySelectorAll(`[data-block="${CSS.escape(id)}"]`).forEach((x) => x.classList.add('selected'));

  // grips for reordering, in the page margin
  if (hover && !pages.contains(hover)) hover = blockAt(hover.dataset.block);
  const about = hover || (id && blockAt(id));
  const itemEl = about && about.closest('[data-block^="i."]');
  const secEl = about && about.closest('[data-block^="s."]');
  gripS.hidden = true;
  gripI.hidden = true;
  const lineH = 16;
  const away = (x) => (tplOf(st).axis && x.closest('.main') ? 21 : 26); // between the line and the text
  if (secEl) {
    const first = blockAt(secEl.dataset.block);
    const r = inCanvas((first.querySelector('.h2') || first).getBoundingClientRect());
    const mark = first.querySelector('.h2 .badge'); // the grip goes left of an icon
    const left = mark ? inCanvas(mark.getBoundingClientRect()).left : r.left;
    place(gripS, left - away(first), r.top + r.height / 2 - lineH / 2 - 3);
    gripS.dataset.id = secEl.dataset.block;
  }
  if (itemEl && itemEl.closest('.sec')?.querySelectorAll('[data-block^="i."]').length > 1) {
    const first = blockAt(itemEl.dataset.block);
    const r = inCanvas(first.getBoundingClientRect());
    const dates = first.classList.contains('line-item') ? 0 : tplOf(st).dateCol * layoutValue(st, 'size') * (96 / 72) * scale;
    place(gripI, r.left - away(first) - dates, r.top - 1);
    gripI.dataset.id = itemEl.dataset.block;
  }

  // handles for the space above and the indent
  const movable = id && id !== 'photo' && id !== 'gdpr';
  spaceH.hidden = true;
  indentH.hidden = true;
  if (movable && !small()) {
    const r = inCanvas(blockAt(id).getBoundingClientRect());
    const indent = parseFloat(getComputedStyle(blockAt(id)).paddingLeft) * scale;
    place(spaceH, r.left + r.width / 2 - 18, r.top - 7);
    place(indentH, r.left + indent - 9, r.top + Math.min(r.height, 60) / 2 - 12);
  }
  showDividers(st);
  showBar(st, id);
}

function showDividers(st) {
  const sheets = tplOf(st).cols === 2 && !tplOf(st).equal ? [...pages.querySelectorAll('.sheet')] : [];
  while (dividers.length > sheets.length) dividers.pop().remove();
  while (dividers.length < sheets.length) {
    const d = el('div', 'divider', { role: 'separator', 'aria-orientation': 'vertical', 'aria-label': 'Szerokość wąskiej kolumny', title: 'Przeciągnij, aby zmienić szerokość kolumn' });
    d.tabIndex = dividers.length ? -1 : 0;
    overlay.append(d);
    dividers.push(d);
  }
  const w = layoutValue(st, 'sideW');
  const drawn = tplOf(st).axis && sideOf(st) === 'left'; // the template has a line in the same place
  sheets.forEach((s, i) => {
    dividers[i].classList.toggle('quiet', drawn);
    const a = s.querySelector('.main').getBoundingClientRect();
    const b = s.querySelector('.side').getBoundingClientRect();
    const mid = a.left < b.left ? (a.right + b.left) / 2 : (b.right + a.left) / 2;
    const r = inCanvas({ left: mid, top: a.top, right: mid, bottom: a.bottom, width: 0, height: a.height });
    place(dividers[i], r.left - 6, r.top, { height: r.height });
    dividers[i].setAttribute('aria-valuenow', w);
    dividers[i].setAttribute('aria-valuemin', RANGES.sideW[0]);
    dividers[i].setAttribute('aria-valuemax', RANGES.sideW[1]);
    dividers[i].setAttribute('aria-valuetext', `${w} mm`);
  });
}
export function setSideWidth(mm) {
  const [min, max] = RANGES.sideW;
  store.change((s) => { layoutOf(s).sideW = Math.min(max, Math.max(min, Math.round(mm))); }, { key: 'sideW', source: 'layout' });
}

function showBar(st, id) {
  bar.classList.toggle('empty', !id);
  const btn = (act) => bar.querySelector(`[data-act="${act}"]`);
  bar.querySelectorAll('button').forEach((b) => { b.disabled = !id; });
  $('bar-label').textContent = id ? labelOf(id) : 'Kliknij tekst, aby go zmienić';
  const o = id ? blockStyle(st, id) : {};
  $('bar-before').textContent = `${fmt(o.before || 0)} mm`;
  $('bar-indent').textContent = `${fmt(o.indent || 0)} mm`;
  const k = kindOf(id);
  const show = (act, on) => { btn(act).hidden = !on; };
  const section = k === 's' ? findSection(st, id.slice(2)) : null;
  show('section', k === 'i');
  show('column', !!section && tplOf(st).cols === 2);
  show('format', !!section && KINDS[section.kind].type === 'list');
  show('up', k === 's' || k === 'i');
  show('down', k === 's' || k === 'i');
  show('remove', !!id && !['name', 'role', 'contact'].includes(id));
  show('center', id !== 'photo');
  ['left', 'right'].forEach((side) => show(side, id !== 'photo' || photoMoves(tplOf(st))));
  show('reset', !!id && Object.keys(o).length > 0);
  bar.querySelectorAll('.steps').forEach((x) => { x.hidden = !id || id === 'photo' || id === 'gdpr'; });
  btn('remove').textContent = k === 'i' ? 'Usuń' : 'Ukryj';
  if (section && KINDS[section.kind].type === 'list') {
    btn('format').textContent = listInline(st, section, section.items) ? 'W osobnych wierszach' : 'W jednym ciągu';
  }
  if (!id) return;
  const elNow = blockAt(id);
  const now = id === 'photo' ? photoSideOf(st) : getComputedStyle(elNow).textAlign.replace('start', 'left');
  ['left', 'center', 'right'].forEach((a) => btn(a).setAttribute('aria-pressed', String(a === now)));
  if (section) {
    const peers = sectionPeers(st, section).filter((x) => !x.hidden);
    btn('up').disabled = peers[0] === section;
    btn('down').disabled = peers[peers.length - 1] === section;
  } else if (k === 'i') {
    const { section: sec, index } = findItem(st, id.slice(2));
    btn('up').disabled = index === 0;
    btn('down').disabled = index === sec.items.length - 1;
  }
}
const fmt = (n) => `${n > 0 ? '+' : ''}${String(Math.round(n * 10) / 10).replace('.', ',').replace('-', '−')}`;

/* ---------- guides ---------- */

let guideTimer = 0;
// Lines that show what the block now lines up with.
function showGuides(id) {
  guideV.hidden = true;
  guideH.hidden = true;
  const me = blockAt(id);
  if (!me) return;
  const textLeft = (x) => x.getBoundingClientRect().left + parseFloat(getComputedStyle(x).paddingLeft) * scale;
  const others = [...me.closest('.sheet').querySelectorAll('[data-block]')].filter((x) => x.dataset.block !== id && !x.contains(me) && !me.contains(x));
  const left = textLeft(me);
  const top = me.getBoundingClientRect().top;
  const page = inCanvas(me.closest('.sheet').getBoundingClientRect());
  const same = others.find((x) => Math.abs(textLeft(x) - left) < 0.7);
  if (same) place(guideV, inCanvas({ left }).left, page.top, { height: page.height });
  const level = others.find((x) => x.closest('.col') !== me.closest('.col') && Math.abs(x.getBoundingClientRect().top - top) < 0.7);
  if (level) place(guideH, page.left, inCanvas({ top }).top, { width: page.width });
}
function flashGuides(id) {
  showGuides(id);
  clearTimeout(guideTimer);
  guideTimer = setTimeout(hideGuides, 900);
}
function hideGuides() {
  guideV.hidden = true;
  guideH.hidden = true;
  measure.hidden = true;
}

/* ---------- dragging ---------- */

// Pointer drag with scrolling near the edges of the view.
function drag(handle, { start, moved, done, scroll = false }) {
  handle.addEventListener('pointerdown', (e) => {
    if (e.button) return;
    e.preventDefault();
    handle.setPointerCapture(e.pointerId);
    const ctx = start(e);
    let last = e;
    let active = false;
    let raf = 0;
    const scroll0 = [stage.scrollLeft, stage.scrollTop];
    const loop = () => {
      const s = stage.getBoundingClientRect();
      const d = !scroll ? 0 : last.clientY < s.top + 50 ? last.clientY - s.top - 50 : last.clientY > s.bottom - 50 ? last.clientY - s.bottom + 50 : 0;
      if (d) {
        stage.scrollTop += d / 4;
        step();
      }
      raf = requestAnimationFrame(loop);
    };
    const step = () => moved(ctx, {
      x: last.clientX, y: last.clientY,
      dx: last.clientX - e.clientX + stage.scrollLeft - scroll0[0],
      dy: last.clientY - e.clientY + stage.scrollTop - scroll0[1],
    });
    const onMove = (m) => {
      last = m;
      if (!active && Math.hypot(m.clientX - e.clientX, m.clientY - e.clientY) < 4) return;
      if (!active) { active = true; document.body.classList.add('dragging'); loop(); }
      step();
    };
    const end = (m) => {
      cancelAnimationFrame(raf);
      document.body.classList.remove('dragging');
      handle.removeEventListener('pointermove', onMove);
      handle.removeEventListener('pointerup', end);
      handle.removeEventListener('pointercancel', end);
      window.removeEventListener('keydown', esc, true);
      done(ctx, active && m.type === 'pointerup');
    };
    const esc = (k) => { if (k.key === 'Escape') { k.stopPropagation(); end({ type: 'cancel' }); } };
    handle.addEventListener('pointermove', onMove);
    handle.addEventListener('pointerup', end);
    handle.addEventListener('pointercancel', end);
    window.addEventListener('keydown', esc, true);
  });
}

// Where a dragged section or entry would land.
function dropTarget(id, x, y) {
  const st = store.get();
  const span = (bid) => {
    const parts = [...pages.querySelectorAll(`[data-block="${CSS.escape(bid)}"]`)].map((p) => p.getBoundingClientRect());
    return parts.length ? { left: parts[0].left, right: parts[0].right, top: parts[0].top, bottom: parts[parts.length - 1].bottom } : null;
  };
  let list; let col = null; let home = null;
  if (kindOf(id) === 'i') {
    list = findItem(st, id.slice(2)).section.items.map((i) => `i.${i.id}`);
  } else {
    if (tplOf(st).cols === 2) {
      const sheet = [...pages.querySelectorAll('.sheet')].reduce((best, s) => (s.getBoundingClientRect().top <= y || !best ? s : best), null);
      const side = sheet.querySelector('.side').getBoundingClientRect();
      const main = sheet.querySelector('.main').getBoundingClientRect();
      const mid = side.left > main.left ? (main.right + side.left) / 2 : (side.right + main.left) / 2;
      col = (x > mid) === (side.left > main.left) ? 'side' : 'main';
      home = pages.querySelector(col === 'side' ? '.side' : '.main').getBoundingClientRect();
    }
    list = st.sections.filter((s) => !col || columnOf(st, s) === col).map((s) => `s.${s.id}`);
  }
  const spots = list.map((bid) => ({ bid, r: span(bid) })).filter((s) => s.r);
  const others = spots.filter((s) => s.bid !== id);
  const next = others.find((s) => y < (s.r.top + s.r.bottom) / 2);
  if (next) {
    return { col, before: next.bid, line: { left: next.r.left, right: next.r.right, top: next.r.top - 4 * scale } };
  }
  const end = others[others.length - 1];
  if (end) return { col, after: end.bid, line: { left: end.r.left, right: end.r.right, top: end.r.bottom + 4 * scale } };
  return home && { col, line: { left: home.left, right: home.right, top: home.top + 2 } };
}

function dropAt(id, t) {
  if (!t) return;
  store.change((s) => {
    if (kindOf(id) === 'i') {
      const { section, index } = findItem(s, id.slice(2));
      const [it] = section.items.splice(index, 1);
      const at = section.items.findIndex((i) => `i.${i.id}` === (t.before || t.after));
      section.items.splice(t.before ? at : at + 1, 0, it);
      return;
    }
    const ref = t.before || t.after;
    const at = ref ? s.sections.findIndex((x) => `s.${x.id}` === ref) : s.sections.length;
    moveSection(s, id.slice(2), t.before || !ref ? at : at + 1, t.col);
  });
}

function setUpDragging() {
  [gripS, gripI].forEach((grip) => {
    drag(grip, {
      scroll: true,
      start: () => {
        ui.selected = grip.dataset.id;
        blockAt(grip.dataset.id)?.focus({ preventScroll: true });
        showSelection();
        return { id: grip.dataset.id };
      },
      moved: (ctx, m) => {
        ctx.target = dropTarget(ctx.id, m.x, m.y);
        pages.querySelectorAll(`[data-block="${CSS.escape(ctx.id)}"]`).forEach((x) => x.classList.add('lifted'));
        if (!ctx.target) { dropline.hidden = true; return; }
        const r = inCanvas({ ...ctx.target.line, bottom: 0, width: 0, height: 0 });
        place(dropline, r.left, r.top - 1, { width: r.right - r.left });
      },
      done: (ctx, ok) => {
        dropline.hidden = true;
        pages.querySelectorAll('.lifted').forEach((x) => x.classList.remove('lifted'));
        if (ok) dropAt(ctx.id, ctx.target);
        select(ctx.id);
      },
    });
  });

  const spacing = (axis) => ({
    start: () => {
      const id = ui.selected;
      const o = blockStyle(store.get(), id);
      const me = blockAt(id).getBoundingClientRect();
      const col = blockAt(id).closest('.col');
      // places worth snapping to: tops of blocks in the other column, indents of other blocks
      const tops = [...pages.querySelectorAll('[data-block]')].filter((x) => x.closest('.col') !== col && x.closest('.sheet') === blockAt(id).closest('.sheet'))
        .map((x) => (x.getBoundingClientRect().top - me.top) / scale / MM + (o.before || 0));
      const { blocks } = layoutOf(store.get());
      const indents = Object.entries(blocks).filter(([k, b]) => k !== id && b.indent).map(([, b]) => b.indent);
      return { id, before: o.before || 0, indent: o.indent || 0, tops, indents };
    },
    moved: (ctx, m) => {
      const raw = (axis === 'y' ? m.dy : m.dx) / scale / MM + (axis === 'y' ? ctx.before : ctx.indent);
      const snap = (axis === 'y' ? ctx.tops : ctx.indents).find((t) => Math.abs(t - raw) < 0.9);
      const v = snap === undefined ? Math.round(raw) : snap;
      nudge(ctx.id, axis === 'x' ? v : null, axis === 'y' ? v : null, true);
      clearTimeout(guideTimer);
      const me = inCanvas(blockAt(ctx.id).getBoundingClientRect());
      const now = blockStyle(store.get(), ctx.id);
      measure.textContent = `${fmt((axis === 'y' ? now.before : now.indent) || 0)} mm`;
      place(measure, me.left + me.width / 2 + 24, me.top - 11);
    },
    done: () => hideGuides(),
  });
  drag(spaceH, spacing('y'));
  drag(indentH, spacing('x'));

  overlay.addEventListener('pointerdown', (e) => {
    const d = e.target.closest('.divider');
    if (!d) return;
    e.preventDefault();
    d.focus({ preventScroll: true });
    d.setPointerCapture(e.pointerId);
    const w0 = layoutValue(store.get(), 'sideW');
    const sign = sideOf(store.get()) === 'left' ? 1 : -1;
    const onMove = (m) => {
      setSideWidth(w0 + (sign * (m.clientX - e.clientX)) / scale / MM);
      const r = inCanvas(d.getBoundingClientRect());
      measure.textContent = `${layoutValue(store.get(), 'sideW')} mm`;
      place(measure, r.left + 12, m.clientY - canvas.getBoundingClientRect().top - 10);
    };
    const end = () => { d.removeEventListener('pointermove', onMove); hideGuides(); };
    d.addEventListener('pointermove', onMove);
    d.addEventListener('pointerup', end, { once: true });
    d.addEventListener('pointercancel', end, { once: true });
  });
  overlay.addEventListener('keydown', (e) => {
    if (!e.target.closest('.divider') || !/^Arrow(Left|Right)$/.test(e.key)) return;
    e.preventDefault();
    const dir = (e.key === 'ArrowRight' ? 1 : -1) * (sideOf(store.get()) === 'left' ? 1 : -1);
    setSideWidth(layoutValue(store.get(), 'sideW') + dir * (e.shiftKey ? 5 : 1));
  });
}

/* ---------- start ---------- */

export function initCanvas({ toast }) {
  note = toast;
  stage = $('stage'); canvas = $('canvas'); pages = $('pages'); overlay = $('overlay'); host = $('host'); bar = $('blockbar'); live = $('live');
  gripS = el('button', 'grip', { type: 'button', tabindex: -1, title: 'Przeciągnij sekcję (Alt + strzałki)', 'aria-label': 'Przeciągnij sekcję' });
  gripI = el('button', 'grip', { type: 'button', tabindex: -1, title: 'Przeciągnij wpis (Alt + strzałki)', 'aria-label': 'Przeciągnij wpis' });
  spaceH = el('div', 'handle-y', { title: 'Odstęp powyżej (strzałki góra i dół)' });
  indentH = el('div', 'handle-x', { title: 'Wcięcie (strzałki w lewo i w prawo)' });
  dropline = el('div', 'dropline');
  guideV = el('div', 'guide guide-v');
  guideH = el('div', 'guide guide-h');
  measure = el('div', 'measure');
  overlay.append(gripS, gripI, spaceH, indentH, dropline, guideV, guideH, measure);
  [...overlay.children].forEach((x) => { x.hidden = true; });

  pages.addEventListener('input', onInput);
  pages.addEventListener('compositionstart', () => { ui.composing = true; });
  pages.addEventListener('compositionend', (e) => {
    ui.composing = false;
    onInput({ target: e.target, isComposing: false });
    render({ keep: true });
  });
  pages.addEventListener('paste', onPaste);
  ['dragstart', 'drop', 'dragover'].forEach((t) => pages.addEventListener(t, (e) => e.preventDefault()));
  pages.addEventListener('focusin', () => { if (!rendering) settle(); });
  pages.addEventListener('focusout', () => { if (!rendering) settle(); });
  document.addEventListener('pointerdown', () => { pointerDown = true; }, true);
  ['pointerup', 'pointercancel'].forEach((t) => document.addEventListener(t, () => { pointerDown = false; }, true));

  pages.addEventListener('mousedown', (e) => {
    if (e.target.closest('.g')) e.preventDefault(); // handled on click
  });
  pages.addEventListener('click', (e) => {
    const ghost = e.target.closest('.g');
    if (small() && !ui.zoom && scale < 0.8 && e.target.closest('.g, [data-path]')) {
      // on a phone, come closer so the text can be read while typing
      const keep = readFocus();
      ui.zoom = 1;
      fitZoom();
      if (keep) { const f = keep.path && fieldAt(keep.path); if (f) reveal(f); }
    }
    if (ghost) startFilling(ghost);
  });
  pages.addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.metaKey) return;
    const field = e.target.closest('[data-path]');
    if (field) { onEditKey(e, field); return; }
    const id = e.target.dataset.block;
    if (!id) return;
    const n = e.shiftKey ? 5 : 1;
    if (e.altKey && /^Arrow/.test(e.key)) move(id, e.key);
    else if (e.key === 'ArrowUp') nudge(id, 0, -n);
    else if (e.key === 'ArrowDown') nudge(id, 0, n);
    else if (e.key === 'ArrowLeft') nudge(id, -n, 0);
    else if (e.key === 'ArrowRight') nudge(id, n, 0);
    else if (e.key === 'Enter' || e.key === 'F2') {
      const f = e.target.querySelector('[data-path], [data-goto]');
      if (f) goTo(f, 'end');
    } else if (e.key === 'Escape') {
      const parent = e.target.parentElement.closest('[data-block]');
      if (parent) select(parent.dataset.block);
      else e.target.blur();
    } else if (e.key === 'Delete') removeBlock(id);
    else return;
    e.preventDefault();
  });
  pages.addEventListener('pointerover', (e) => {
    if (e.pointerType === 'touch' || document.body.classList.contains('dragging')) return;
    const b = e.target.closest('[data-block^="s."], [data-block^="i."]');
    if (b !== hover) { hover = b; showSelection(); }
  });
  canvas.addEventListener('pointerleave', () => { if (hover) { hover = null; showSelection(); } });
  stage.addEventListener('pointerdown', (e) => {
    if (e.target === stage || e.target === canvas || e.target.classList.contains('page')) document.activeElement?.blur?.();
  });

  bar.addEventListener('click', (e) => {
    const b = e.target.closest('[data-act]');
    if (!b || !ui.selected) return;
    const id = ui.selected;
    ACTIONS[b.dataset.act](id);
    if (exists(id) && !['remove', 'section'].includes(b.dataset.act)) {
      ui.selected = id;
      showSelection();
      if (b.hidden || b.disabled) select(id); // the button went away: keep the keyboard focus on the block
    }
  });
  bar.addEventListener('focusout', settle);
  new ResizeObserver(() => { fitZoom(); showSelection(); }).observe(stage);
  setUpDragging();
}
