// The "Treść" tab: the same texts as in the preview, as a form.

import * as store from './store.js';
import {
  KINDS, PERSONAL_FIELDS, LANGUAGE_LEVELS, getPath, writeText, formatDate, findSection, findItem, newSection, newItem, itemBlank, sectionPeers,
} from './model.js';
import { moveSectionBy, otherColumn, select, ui, render as renderPreview } from './canvas.js';

let root;
let toast = () => {};
const open = new Set(['personal']); // opened panels, by id

export function h(tag, attrs = {}, ...children) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v === null || v === undefined || v === false) continue;
    if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (k in el && k !== 'list' && k !== 'role') el[k] = v;
    else el.setAttribute(k, v === true ? '' : v);
  }
  el.append(...children.flat(Infinity).filter((c) => c !== null && c !== undefined && c !== false));
  return el;
}
const button = (text, onclick, attrs = {}) => h('button', { type: 'button', onclick, ...attrs }, text);

/* ---------- fields ---------- */

function textField(label, path, { type = 'text', rows = 0, full = false, date = false, disabled = false, list = null, hint = '' } = {}) {
  const value = getPath(store.get(), path);
  const el = h(rows ? 'textarea' : 'input', { value: date ? formatDate(value) : value ?? '', disabled });
  if (rows) el.rows = rows;
  else el.type = type;
  if (date) {
    el.placeholder = 'MM.RRRR';
    el.inputMode = 'text';
  }
  if (list) el.setAttribute('list', list);
  el.dataset.field = path;
  el.autocomplete = 'off';
  el.addEventListener('input', () => store.change((s) => writeText(s, path, el.value), { key: `t:${path}`, source: 'form' }));
  if (date) el.addEventListener('blur', () => sync());
  if (rows) {
    grow(el);
    el.addEventListener('input', () => grow(el));
  }
  return h('label', { className: `field${full || rows ? ' full' : ''}` }, h('span', {}, label), el, hint && h('small', {}, hint));
}
const grow = (el) => requestAnimationFrame(() => {
  el.style.height = 'auto';
  el.style.height = `${el.scrollHeight + 2}px`;
});

function check(label, value, onchange) {
  return h('label', { className: 'check' }, h('input', { type: 'checkbox', checked: value, onchange: (e) => onchange(e.target.checked) }), label);
}

function panel(id, title, body, extra = null) {
  const d = h('details', { className: 'panel-box', open: open.has(id) });
  d.dataset.panel = id;
  d.addEventListener('toggle', () => {
    if (d.open) open.add(id); else open.delete(id);
    d.querySelectorAll('textarea').forEach(grow);
  });
  d.append(h('summary', {}, h('span', { className: 'panel-title' }, title), extra), h('div', { className: 'panel-body' }, body));
  return d;
}

/* ---------- personal data and photo ---------- */

function personal() {
  const { photo, showPhoto } = store.get();
  const file = h('input', { type: 'file', accept: 'image/*', className: 'visually-hidden', onchange: (e) => readPhoto(e.target.files[0]) });
  const photoRow = h('div', { className: 'photo-row full' },
    photo ? h('img', { src: photo, alt: 'Wybrane zdjęcie' }) : null,
    h('div', {},
      h('label', { className: 'button' }, photo ? 'Zmień zdjęcie' : 'Dodaj zdjęcie', file),
      photo && button('Usuń zdjęcie', () => { store.change((s) => { s.photo = ''; }); }),
      photo && check('Pokaż zdjęcie w CV', showPhoto, (v) => store.change((s) => { s.showPhoto = v; })),
      !photo && h('small', {}, 'Nieobowiązkowe.')));
  return panel('personal', 'Dane osobowe', h('div', { className: 'grid' },
    PERSONAL_FIELDS.map((f) => textField(f.label, `p.${f.k}`, f)), photoRow));
}

function readPhoto(file) {
  if (!file) return;
  const url = URL.createObjectURL(file);
  const img = new Image();
  img.onload = () => {
    const k = Math.min(1, 1000 / Math.max(img.width, img.height));
    const c = document.createElement('canvas');
    c.width = Math.round(img.width * k);
    c.height = Math.round(img.height * k);
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, c.width, c.height);
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(img, 0, 0, c.width, c.height);
    URL.revokeObjectURL(url);
    store.change((s) => { s.photo = c.toDataURL('image/jpeg', 0.88); s.showPhoto = true; });
  };
  img.onerror = () => { URL.revokeObjectURL(url); toast('Nie udało się odczytać tego pliku. Wybierz zdjęcie JPG lub PNG.'); };
  img.src = url;
}

/* ---------- sections ---------- */

function sectionPanel(s) {
  const st = store.get();
  const def = KINDS[s.kind];
  const peers = sectionPeers(st, s);
  const at = peers.indexOf(s);
  const twocol = st.template === 'twocol';
  const body = [];
  body.push(textField('Nagłówek', `s.${s.id}.title`, { full: true }));
  if (def.type === 'text') body.push(textField('Treść', `s.${s.id}.text`, { rows: 3 }));
  if (def.type === 'contact') body.push(h('p', { className: 'note' }, 'Dane kontaktowe wpisz w części Dane osobowe.'));
  if (def.type === 'list') body.push(listItems(s));
  if (def.type === 'entries') body.push(entryItems(s));
  if (def.add) {
    body.push(button(def.add, () => addItem(s.id), { className: 'add' }));
  }
  body.push(h('div', { className: 'section-tools' },
    button('Wyżej', () => { moveSectionBy(s.id, -1); }, { disabled: at <= 0, 'aria-label': `Przenieś wyżej: ${s.title}` }),
    button('Niżej', () => { moveSectionBy(s.id, 1); }, { disabled: at < 0 || at === peers.length - 1, 'aria-label': `Przenieś niżej: ${s.title}` }),
    twocol && button(s.col === 'side' ? 'Do szerokiej kolumny' : 'Do wąskiej kolumny', () => otherColumn(s)),
    button(s.hidden ? 'Pokaż w CV' : 'Ukryj w CV', () => store.change((x) => { const t = findSection(x, s.id); t.hidden = !t.hidden; })),
    (def.custom) && button('Usuń sekcję', () => {
      store.change((x) => { x.sections = x.sections.filter((t) => t.id !== s.id); });
      toast(`Usunięto sekcję „${s.title}”.`, true);
    })));
  const box = panel(`s.${s.id}`, s.title || 'Bez nagłówka', h('div', { className: 'stack' }, body), s.hidden && h('span', { className: 'dim' }, 'ukryta'));
  if (s.hidden) box.classList.add('is-hidden');
  return box;
}

function addItem(sectionId) {
  const it = newItem(findSection(store.get(), sectionId).kind);
  open.add(`i.${it.id}`);
  ui.item = it.id; // shows the empty fields in the preview as well
  store.change((s) => findSection(s, sectionId).items.push(it));
  root.querySelector(`[data-field^="i.${it.id}."]`)?.focus();
}
const removeItem = (id) => {
  store.change((s) => { const hit = findItem(s, id); hit.section.items.splice(hit.index, 1); });
  toast('Usunięto pozycję.', true);
};
const shiftItem = (id, step) => store.change((s) => {
  const { section, index } = findItem(s, id);
  section.items.splice(index + step, 0, ...section.items.splice(index, 1));
});
const itemTools = (it, i, n, name) => [
  button('↑', () => shiftItem(it.id, -1), { disabled: i === 0, 'aria-label': `Przenieś wyżej: ${name}` }),
  button('↓', () => shiftItem(it.id, 1), { disabled: i === n - 1, 'aria-label': `Przenieś niżej: ${name}` }),
  button('Usuń', () => removeItem(it.id), { 'aria-label': `Usuń: ${name}` }),
];

function listItems(s) {
  const def = KINDS[s.kind];
  return h('div', { className: 'rows' }, s.items.map((it, i) => {
    const row = h('div', { className: 'row' }, def.fields.map((f) => textField(f.label, `i.${it.id}.${f.k}`, { list: f.k === 'level' ? 'levels' : null })),
      h('div', { className: 'row-tools' }, itemTools(it, i, s.items.length, it.name || def.blank)));
    if (def.fields.length > 1) row.classList.add('two');
    row.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && !itemBlank(it)) { e.preventDefault(); addItem(s.id); }
    });
    return row;
  }));
}

function entryItems(s) {
  const def = KINDS[s.kind];
  return h('div', { className: 'entries' }, s.items.map((it, i) => {
    const name = it[def.fields[0].k] || def.blank;
    const org = it[def.fields.find((f) => f.role === 'org').k];
    const fields = def.fields.map((f) => {
      const path = `i.${it.id}.${f.k}`;
      if (f.role === 'current') {
        return h('div', { className: 'full' }, check(f.label, it.current, (v) => {
          store.change((x) => { const t = findItem(x, it.id).item; t.current = v; if (v) t.end = ''; });
        }));
      }
      if (f.role === 'desc') return textField(f.label, path, { rows: 3 });
      if (f.role === 'date') return textField(f.label, path, { date: true, disabled: f.k === 'end' && it.current });
      return textField(f.label, path);
    });
    return panel(`i.${it.id}`, name, [h('div', { className: 'grid' }, fields), h('div', { className: 'section-tools' }, itemTools(it, i, s.items.length, name))],
      org && h('span', { className: 'dim' }, org));
  }));
}

function gdprPanel() {
  const { gdpr } = store.get();
  return panel('gdpr', 'Klauzula RODO', h('div', { className: 'stack' },
    check('Dodaj na dole ostatniej strony', gdpr.enabled, (v) => store.change((s) => { s.gdpr.enabled = v; })),
    gdpr.enabled && textField('Treść klauzuli', 'gdpr.text', { rows: 4 })));
}

function addSection() {
  const kinds = Object.entries(KINDS).filter(([, k]) => k.custom);
  return h('div', { className: 'add-section' }, h('span', {}, 'Dodaj sekcję'),
    kinds.map(([kind, k]) => button(k.custom.replace('Własna: ', ''), () => {
      const s = newSection(kind);
      open.add(`s.${s.id}`);
      store.change((x) => x.sections.push(s));
      const field = root.querySelector(`[data-field="s.${s.id}.title"]`);
      if (field) { field.focus(); field.select(); }
      if (store.get().template !== 'twocol') select(`s.${s.id}`, false);
    })));
}

/* ---------- drawing ---------- */

export function render() {
  const st = store.get();
  const scroll = root.scrollTop;
  const active = document.activeElement;
  const focus = root.contains(active) ? { field: active.dataset.field, label: active.getAttribute('aria-label'), text: active.textContent, at: active.selectionStart } : null;
  const sections = st.sections.filter((s) => st.template === 'twocol' || s.kind !== 'contact');
  root.replaceChildren(personal(), ...sections.map(sectionPanel), addSection(), gdprPanel(),
    h('datalist', { id: 'levels' }, LANGUAGE_LEVELS.map((l) => h('option', { value: l }))));
  root.scrollTop = scroll;
  if (focus) {
    const same = focus.field ? root.querySelector(`[data-field="${CSS.escape(focus.field)}"]`)
      : [...root.querySelectorAll('button')].find((b) => !b.disabled && (focus.label ? b.getAttribute('aria-label') === focus.label : b.textContent === focus.text));
    if (same) {
      same.focus({ preventScroll: true });
      if (focus.at !== undefined && focus.at !== null && same.setSelectionRange) try { same.setSelectionRange(focus.at, focus.at); } catch { /* not a text field */ }
    }
  }
}

// Bring the fields up to date without rebuilding the form (the user may be typing in the preview).
export function sync() {
  const st = store.get();
  let rebuild = false;
  root.querySelectorAll('[data-field]').forEach((el) => {
    if (el === document.activeElement) return;
    const path = el.dataset.field;
    const [kind, id] = path.split('.');
    if ((kind === 'i' && !findItem(st, id)) || (kind === 's' && !findSection(st, id))) { rebuild = true; return; }
    let v = getPath(st, path);
    if (el.placeholder === 'MM.RRRR') {
      v = formatDate(v);
      const { item } = findItem(st, id);
      if (path.endsWith('.end') && el.disabled !== !!item.current) rebuild = true;
    }
    if (el.value !== String(v ?? '')) {
      el.value = v ?? '';
      if (el.tagName === 'TEXTAREA') grow(el);
    }
  });
  const shown = root.querySelectorAll('details[data-panel^="i."], .row').length;
  const real = st.sections.reduce((n, s) => n + (s.items ? s.items.length : 0), 0);
  if (rebuild || shown !== real) { render(); return; }
  root.querySelectorAll('details[data-panel]').forEach((d) => {
    const [kind, id] = d.dataset.panel.split('.');
    const title = d.querySelector('.panel-title');
    if (kind === 's') title.textContent = findSection(st, id)?.title || 'Bez nagłówka';
    if (kind === 'i') {
      const hit = findItem(st, id);
      const def = KINDS[hit.section.kind];
      title.textContent = hit.item[def.fields[0].k] || def.blank;
    }
  });
}

export function initForm(el, { toast: t }) {
  root = el;
  toast = t;
  root.addEventListener('focusin', (e) => {
    // show in the preview the entry whose fields are being edited
    const m = /^i\.([^.]+)/.exec(e.target.dataset.field || '');
    const item = m ? m[1] : null;
    if (item !== ui.item) { ui.item = item; renderPreview(); }
  });
}
