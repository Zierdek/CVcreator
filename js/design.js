// The "Układ" tab: template, typeface, spacing, and putting the layout back.

import * as store from './store.js';
import {
  FONTS, ACCENTS, RANGES, TEXT_STYLES, fontById, tplOf, sideOf, photoSideOf, photoMoves, layoutOf, layoutValue, resetLayout, fontStack,
} from './model.js';
import { layoutCv } from './render.js';
import { drawThumb, openGallery } from './gallery.js';
import { h } from './form.js';

let root; let host; let toast;
let thumbTimer = 0;

const num = (v, unit) => `${String(Math.round(v * 100) / 100).replace('.', ',')}${unit ? ` ${unit}` : ''}`;
const group = (title, ...body) => h('fieldset', { className: 'design-group' }, h('legend', {}, title), body);

// The template in use; the others are in the gallery.
function template(tpl) {
  return h('div', { className: 'current' },
    h('span', { className: 'thumb' }),
    h('div', {},
      h('strong', {}, tpl.name),
      h('small', {}, tpl.desc),
      h('button', { type: 'button', id: 'change-template', 'aria-haspopup': 'dialog', onclick: openGallery }, 'Zmień szablon')));
}

function thumb() {
  clearTimeout(thumbTimer);
  if (root.hidden) return;
  thumbTimer = setTimeout(() => drawThumb(root.querySelector('.thumb'), store.get()), 60);
}

function slider(key) {
  const [min, max, step, unit, label] = RANGES[key];
  const out = h('output', {}, num(layoutValue(store.get(), key), unit));
  const input = h('input', { type: 'range', min, max, step, value: layoutValue(store.get(), key), 'aria-label': label });
  input.dataset.range = key;
  input.setAttribute('aria-valuetext', out.textContent);
  input.addEventListener('input', () => {
    store.change((s) => { layoutOf(s)[key] = Number(input.value); }, { key: `r:${key}`, source: 'slider' });
    out.textContent = num(Number(input.value), unit);
    input.setAttribute('aria-valuetext', out.textContent);
  });
  return h('label', { className: 'slider' }, h('span', {}, label), out, input);
}

function choice(label, options, value, onpick) {
  return h('div', { className: 'choice', role: 'group', 'aria-label': label }, h('span', {}, label), h('span', { className: 'group' },
    options.map(([v, text]) => h('button', { type: 'button', 'aria-pressed': String(v === value), 'aria-label': `${label}: ${text}`, onclick: () => onpick(v) }, text))));
}

function fontSelect(label, key, emptyLabel) {
  const now = store.get().design[key];
  const option = (f) => h('option', { value: f.id, selected: now === f.id, style: `font-family: ${fontStack(f)}` }, f.name);
  return h('label', { className: 'field full' }, h('span', {}, label),
    h('select', { onchange: (e) => store.change((s) => { s.design[key] = e.target.value; }) },
      h('option', { value: '', selected: !now }, emptyLabel),
      h('optgroup', { label: 'Szeryfowe' }, FONTS.filter((f) => f.serif).map(option)),
      h('optgroup', { label: 'Bezszeryfowe' }, FONTS.filter((f) => !f.serif).map(option))));
}

const colorLabel = (tpl) => (tpl.group === 'graphic' ? 'Kolor szablonu' : 'Kolor nagłówków');
function accents(tpl) {
  const now = store.get().design.accent;
  const own = now && !ACCENTS.some(([c]) => c === now);
  const pick = h('input', { type: 'color', value: now || tpl.color || '#000000', 'aria-label': 'Własny kolor' });
  pick.addEventListener('input', () => store.change((s) => { s.design.accent = pick.value; }, { key: 'accent', source: 'slider' }));
  pick.addEventListener('change', render); // the buttons follow once the colour window is closed
  return h('div', { className: 'accents', role: 'group', 'aria-label': colorLabel(tpl) },
    [['', tpl.color ? 'domyślny' : 'czarny'], ...ACCENTS].map(([c, name]) => h('button', {
      type: 'button', className: 'accent', 'aria-pressed': String(c === now), onclick: () => store.change((s) => { s.design.accent = c; }),
    }, h('i', { style: `background:${c || tpl.color || '#000'}` }), name)),
    h('label', { className: `button accent own${own ? ' on' : ''}` }, pick, 'własny'));
}

// What the template does by itself, so the buttons show the real state.
const DEFAULT_STYLE = (tpl, key) => ({ b: key !== 'org', i: false, u: false, ...tpl.styles[key] });
function textStyles() {
  const st = store.get();
  return h('div', { className: 'text-styles' }, TEXT_STYLES.map(([key, label]) => {
    const own = st.design.text[key] || {};
    const def = DEFAULT_STYLE(tplOf(st), key);
    const toggle = (k, text, title) => {
      const on = typeof own[k] === 'boolean' ? own[k] : def[k];
      return h('button', {
        type: 'button', className: `style-${k}`, 'aria-pressed': String(on), 'aria-label': `${label}: ${title}`, title,
        onclick: () => store.change((s) => { s.design.text[key] = { ...s.design.text[key], [k]: !on }; }),
      }, text);
    };
    return h('div', { className: 'text-style' }, h('span', {}, label), h('span', { className: 'group' },
      toggle('b', 'B', 'pogrubienie'), toggle('i', 'I', 'kursywa'), toggle('u', 'AA', 'wielkie litery')));
  }));
}

export function render() {
  const st = store.get();
  const tpl = tplOf(st);
  const scroll = root.scrollTop;
  const active = root.contains(document.activeElement) ? document.activeElement : null;
  const mark = active && (active.dataset.range ? `[data-range="${active.dataset.range}"]` 
    : active.getAttribute('aria-label') ? `[aria-label="${CSS.escape(active.getAttribute('aria-label'))}"]` : null);
  const index = active ? [...root.querySelectorAll('button, select, input')].indexOf(active) : -1;
  const old = root.querySelector('.thumb')?.firstChild; // stays until the new one is drawn
  root.replaceChildren(
    group('Szablon', template(tpl)),
    group('Krój pisma',
      fontSelect('Tekst', 'font', `Domyślny (${fontById(tpl.font).name})`),
      fontSelect('Nazwisko i nagłówki', 'headFont', tpl.headFont ? `Domyślny (${fontById(tpl.headFont).name})` : 'Taki sam jak tekst'),
      textStyles()),
    group(colorLabel(tpl), accents(tpl)),
    group('Odstępy',
      ['size', 'lead', 'gap', 'mx', 'my'].map(slider),
      h('button', { type: 'button', id: 'fit-design' }, 'Zmieść na mniejszej liczbie stron')),
    group('Rozmieszczenie',
      tpl.cols === 2 && !tpl.equal && [slider('sideW'), choice('Wąska kolumna', [['left', 'z lewej'], ['right', 'z prawej']], sideOf(st), (v) => store.change((s) => { s.design.side = v; }))],
      st.photo && photoMoves(tpl) && choice('Zdjęcie', [['left', 'z lewej'], ['right', 'z prawej']], photoSideOf(st),
        (v) => store.change((s) => { s.design.photoSide = v; })),
      h('p', { className: 'note' }, 'Sekcje i wpisy przeciągniesz w podglądzie za uchwyt na marginesie. Zaznaczony element przesuwają strzałki, a Alt + strzałki zmieniają kolejność.'),
      h('button', {
        type: 'button',
        onclick: () => { store.change(resetLayout); toast('Przywrócono domyślny układ. Teksty zostały bez zmian.', true); },
      }, 'Przywróć domyślny układ')),
  );
  if (old) root.querySelector('.thumb').append(old);
  root.scrollTop = scroll;
  const again = (mark && root.querySelector(mark)) || (index >= 0 && root.querySelectorAll('button, select, input')[index]);
  if (again) again.focus({ preventScroll: true });
  thumb();
}

// Tighten spacing a little at a time, never below comfortable reading, until one page is saved.
export function fitPages() {
  const st = store.get();
  const count = () => layoutCv(st, host, { mode: 'export' }).count;
  const start = count();
  if (start < 2) return true;
  const floor = { gap: 3, lead: tplOf(st).minLead, my: 12, mx: 14, size: 10 };
  const from = Object.fromEntries(Object.keys(floor).map((k) => [k, layoutValue(st, k)]));
  let found = null;
  const saved = st.layout[st.template];
  for (let i = 1; i <= 20 && !found; i += 1) {
    const next = Object.fromEntries(Object.keys(floor).map((k) => {
      const v = Math.min(from[k], from[k] + (floor[k] - from[k]) * (i / 20));
      const step = RANGES[k][2];
      return [k, Math.round(Math.round(v / step) * step * 100) / 100];
    }));
    st.layout[st.template] = { blocks: {}, ...saved, ...next };
    if (count() < start) found = next;
  }
  if (saved) st.layout[st.template] = saved; else delete st.layout[st.template];
  if (!found) return false;
  store.change((s) => Object.assign(layoutOf(s), found));
  return true;
}

export function initDesign(el, options) {
  root = el;
  host = document.getElementById('host');
  toast = options.toast;
  new ResizeObserver(thumb).observe(root);
}
