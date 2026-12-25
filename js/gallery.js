// The template gallery: a window with large thumbnails, filters, and colours to try on.

import * as store from './store.js';
import { TEMPLATES, ACCENTS, tplById } from './model.js';
import { layoutCv, loadFonts, MM } from './render.js';
import { h } from './form.js';

const FILTERS = [
  ['Wszystkie', () => true],
  ['Proste', (t) => t.group === 'simple'],
  ['Graficzne', (t) => t.group === 'graphic'],
  ['Jedna kolumna', (t) => t.cols === 1],
  ['Dwie kolumny', (t) => t.cols === 2],
];
// a few colours to try, from the full list in the layout panel
const DOTS = ['#23395b', '#1d6b6b', '#b0492b', '#6a4c82', '#3a3f45', '#2b4a3e', '#6b2737', '#2f5f9e'];

let dialog; let grid; let count; let host; let toast;
let filter = 0;
let colors = {}; // template id: the colour its thumbnail is shown in

/** The first page of a CV in a small box. `box` needs the class "thumb". */
export async function drawThumb(box, state) {
  await loadFonts(state);
  if (!box.isConnected || !box.clientWidth) return;
  const [page] = layoutCv(state, host, { mode: 'thumb' }).sheets;
  page.setAttribute('inert', '');
  page.style.transform = `scale(${box.clientWidth / (210 * MM)})`;
  box.replaceChildren(page);
}

const inColor = (id) => {
  const st = store.get();
  return { ...st, template: id, design: { ...st.design, accent: colors[id] } };
};

function pick(id) {
  const now = store.get();
  dialog.close();
  if (now.template === id && now.design.accent === colors[id]) return;
  store.change((s) => { s.template = id; s.design.accent = colors[id]; });
  toast(`Wybrano szablon ${tplById(id).name}.`, true);
}

/* ---------- one template ---------- */

const rgb = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
const alike = (a, b) => Math.hypot(...rgb(a).map((v, i) => v - rgb(b)[i])) < 40;

function dots(t, draw) {
  const own = store.get().design.accent;
  const list = ['', ...DOTS.filter((c) => c === own || !alike(c, t.color)).slice(0, 5)]; // '' is the template's own colour
  if (own && !list.includes(own)) list.push(own);
  const nameOf = (c) => (c ? ACCENTS.find(([x]) => x === c)?.[1] || 'własny' : 'domyślny');
  const row = h('div', { className: 'dots', role: 'radiogroup', 'aria-label': `Kolor szablonu ${t.name}` });
  const mark = () => [...row.children].forEach((b, i) => {
    const on = list[i] === colors[t.id];
    b.setAttribute('aria-checked', String(on));
    b.tabIndex = on ? 0 : -1;
  });
  const choose = (i) => {
    colors[t.id] = list[i];
    mark();
    draw();
  };
  row.append(...list.map((c, i) => {
    const b = h('button', { type: 'button', className: 'swatch', role: 'radio', title: nameOf(c), 'aria-label': nameOf(c), onclick: () => choose(i) });
    b.style.setProperty('--c', c || t.color);
    return b;
  }));
  row.addEventListener('keydown', (e) => {
    const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
    if (!step) return;
    e.preventDefault();
    const i = ([...row.children].indexOf(document.activeElement) + step + list.length) % list.length;
    choose(i);
    row.children[i].focus();
  });
  mark();
  return row;
}

function card(t) {
  const current = store.get().template === t.id;
  const thumb = h('span', { className: 'thumb' });
  const draw = () => drawThumb(thumb, inColor(t.id));
  const b = h('button', { type: 'button', className: 'card', onclick: () => pick(t.id) },
    thumb, h('strong', {}, t.name, current && h('span', { className: 'tag' }, 'obecny')), h('small', {}, t.desc));
  b.dataset.tpl = t.id;
  if (current) b.setAttribute('aria-current', 'true');
  const li = h('li', {}, b, t.group === 'graphic' && dots(t, draw));
  li.draw = draw;
  return li;
}

/* ---------- the window ---------- */

const shown = () => [...grid.children].filter((li) => !li.hidden);

function setFilter(i) {
  filter = i;
  dialog.querySelectorAll('.filters button').forEach((b, n) => b.setAttribute('aria-pressed', String(n === i)));
  [...grid.children].forEach((li, n) => { li.hidden = !FILTERS[i][1](TEMPLATES[n]); });
  const n = shown().length;
  count.textContent = `${n} ${n % 10 >= 2 && n % 10 <= 4 && (n < 10 || n > 20) ? 'szablony' : 'szablonów'}`;
  grid.parentElement.scrollTop = 0;
}

// One at a time, so that the window opens at once also on a slow phone.
let drawing = 0;
async function drawAll() {
  drawing += 1;
  const mine = drawing;
  for (const li of shown()) {
    await li.draw();
    await new Promise((r) => { setTimeout(r); });
    if (mine !== drawing || !dialog.open) return;
  }
}

// Arrows walk over the thumbnails as they are laid out on the screen.
function onKey(e) {
  if (!e.target.classList.contains('card')) return;
  const list = shown().map((li) => li.firstElementChild);
  const at = list.indexOf(e.target);
  const row = list.filter((b) => b.offsetParent && Math.abs(b.getBoundingClientRect().top - list[0].getBoundingClientRect().top) < 2).length;
  const to = { ArrowRight: at + 1, ArrowLeft: at - 1, ArrowDown: at + row, ArrowUp: at - row, Home: 0, End: list.length - 1 }[e.key];
  if (to === undefined) return;
  e.preventDefault();
  if (list[to]) list[to].focus();
}

export function openGallery() {
  const { template, design } = store.get();
  colors = Object.fromEntries(TEMPLATES.map((t) => [t.id, design.accent]));
  grid.replaceChildren(...TEMPLATES.map(card));
  dialog.showModal();
  setFilter(0);
  grid.querySelector(`[data-tpl="${template}"]`).focus();
  drawAll();
}

export function initGallery(options) {
  toast = options.toast;
  host = document.getElementById('host');
  dialog = document.getElementById('gallery');
  grid = h('ul', { className: 'cards' });
  count = h('span', { className: 'dim', role: 'status' });
  dialog.append(
    h('div', { className: 'gallery-head' },
      h('h2', { id: 'gallery-title' }, 'Wybierz szablon'),
      count,
      h('button', { type: 'button', className: 'close', onclick: () => dialog.close() }, 'Zamknij'),
      h('div', { className: 'filters', role: 'group', 'aria-label': 'Pokaż szablony' },
        FILTERS.map(([name], i) => h('button', { type: 'button', onclick: () => { setFilter(i); drawAll(); } }, name)))),
    h('div', { className: 'gallery-body' }, grid));
  grid.addEventListener('keydown', onKey);
  dialog.addEventListener('click', (e) => { if (e.target === dialog) dialog.close(); }); // the dark area around it
  dialog.addEventListener('close', () => {
    drawing += 1;
    grid.replaceChildren();
    document.getElementById('change-template')?.focus();
  });
  let width = 0;
  new ResizeObserver(() => {
    if (!dialog.open || width === grid.clientWidth) return;
    width = grid.clientWidth;
    drawAll();
  }).observe(grid);
}
