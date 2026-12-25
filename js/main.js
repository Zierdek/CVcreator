import * as store from './store.js';
import { fontById, tplById, hasContent } from './model.js';
import { layoutCv } from './render.js';
import { makePdf } from './pdf.js';
import { ui, initCanvas, render as renderPreview, zoomBy, fitZoom, say } from './canvas.js';
import * as form from './form.js';
import * as design from './design.js';

const $ = (id) => document.getElementById(id);

/* ---------- messages ---------- */

let toastTimer = 0;
function toast(text, undoable = false) {
  const el = $('toast');
  el.firstElementChild.textContent = text;
  el.lastElementChild.hidden = !undoable;
  el.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { el.hidden = true; }, 7000);
}
$('toast').lastElementChild.addEventListener('click', () => { store.undo(); $('toast').hidden = true; });

/* ---------- fonts ---------- */

// Measuring needs the real fonts, so wait for those the CV uses.
const ready = new Set();
async function fontsFor(state) {
  const body = fontById(state.design.font) || fontById(tplById(state.template).font);
  const head = fontById(state.design.headFont) || body;
  const names = [...new Set([body.name, head.name, ...(body.tab ? [`${body.name} Tab`] : [])])].filter((n) => !ready.has(n));
  if (!names.length) return false;
  await Promise.all(names.flatMap((n) => ['400', '700', 'italic 400', 'italic 700'].map((s) => document.fonts.load(`${s} 16px '${n}'`, '0ąż')))).catch(() => {});
  names.forEach((n) => ready.add(n));
  return true;
}

/* ---------- drawing ---------- */

let infoTimer = 0;
const PAGES = (n) => `${n} ${n === 1 ? 'strona' : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 10 || n % 100 > 20) ? 'strony' : 'stron'}`;
function showInfo() {
  clearTimeout(infoTimer);
  infoTimer = setTimeout(() => {
    const st = store.get();
    const empty = !hasContent(st);
    const r = layoutCv(st, $('host'), { mode: 'export' });
    $('page-info').textContent = empty ? 'CV jest jeszcze puste' : `PDF: ${PAGES(r.count)}`;
    const fit = $('fit');
    fit.hidden = empty || r.count < 2 || r.lastFill > 0.3;
    fit.textContent = r.count === 2 ? 'Zmieść na jednej stronie' : `Zmieść na ${r.count - 1} stronach`;
  }, 150);
}

function draw(what = { source: '' }) {
  const st = store.get();
  fontsFor(st).then((fresh) => { if (fresh) { renderPreview(); design.render(); showInfo(); } });
  if (!ui.composing) renderPreview({ keep: what.source === 'canvas' });
  if (what.source === 'canvas') form.sync();
  else if (what.source === 'form') form.sync();
  else if (what.source !== 'layout' && what.source !== 'slider') form.render();
  if (what.source !== 'slider' && what.source !== 'canvas' && what.source !== 'form') design.render();
  $('undo').disabled = !store.canUndo();
  $('redo').disabled = !store.canRedo();
  $('ghost-toggle').hidden = !$('pages').querySelector('.g') && ui.ghosts;
  showInfo();
}

/* ---------- views ---------- */

function show(view) {
  document.body.dataset.view = view;
  $('content').hidden = view === 'design';
  $('design').hidden = view !== 'design';
  document.querySelectorAll('.tabs [role="tab"]').forEach((t) => {
    const on = t.dataset.view === view || (view === 'preview' && t.dataset.view === 'content');
    t.setAttribute('aria-selected', String(on));
    t.tabIndex = on ? 0 : -1;
  });
  document.querySelectorAll('.mobile-nav button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.view === view)));
  if (view === 'design') design.render();
  fitZoom();
}
document.querySelectorAll('button[data-view]').forEach((b) => b.addEventListener('click', () => show(b.dataset.view)));
document.querySelector('.tabs').addEventListener('keydown', (e) => {
  if (!/^Arrow(Left|Right)$/.test(e.key)) return;
  const next = document.body.dataset.view === 'design' ? 'content' : 'design';
  show(next);
  $(`tab-${next}`).focus();
});

/* ---------- PDF ---------- */

const fileName = (p) => `CV ${[p.firstName, p.lastName].filter(Boolean).join(' ')}`.trim().replace(/[\\/:*?"<>|]+/g, ' ');

async function exportPdf() {
  const st = store.get();
  if (!hasContent(st)) {
    toast('CV jest puste. Szare przykłady nie trafiają do PDF, wpisz najpierw swoje dane.');
    return;
  }
  const btn = $('pdf');
  btn.disabled = true;
  try {
    await fontsFor(st);
    const { sheets } = layoutCv(st, $('host'), { mode: 'export' });
    $('export').replaceChildren(...sheets);
    const { blob, missing } = await makePdf(sheets.map((s) => s.firstElementChild), { title: fileName(st.personal) });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `${fileName(st.personal)}.pdf`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 60000);
    if (missing.length) toast(`Tych znaków nie ma w wybranym kroju i nie trafiły do PDF: ${missing.slice(0, 12).join(' ')}`);
    else toast('Zapisano PDF.');
  } catch (err) {
    console.error(err);
    toast('Nie udało się utworzyć pliku. W oknie drukowania wybierz „Zapisz jako PDF”.');
    window.print();
  } finally {
    $('export').replaceChildren();
    btn.disabled = false;
  }
}

// Ctrl+P prints the same pages as the PDF.
window.addEventListener('beforeprint', () => {
  $('print').replaceChildren(...layoutCv(store.get(), $('host'), { mode: 'export' }).sheets);
});
window.addEventListener('afterprint', () => $('print').replaceChildren());

/* ---------- buttons and keys ---------- */

const undo = () => { if (store.undo()) say('Cofnięto'); };
const redo = () => { if (store.redo()) say('Ponowiono'); };
$('undo').addEventListener('click', undo);
$('redo').addEventListener('click', redo);
$('pdf').addEventListener('click', exportPdf);
$('clear').addEventListener('click', () => {
  if (store.clear()) toast('Usunięto wszystkie dane.', true);
});
$('zoom-in').addEventListener('click', () => zoomBy(1));
$('zoom-out').addEventListener('click', () => zoomBy(-1));
$('zoom-value').addEventListener('click', () => { ui.zoom = 0; renderPreview(); });
const fit = () => { if (!design.fitPages()) toast('Samymi odstępami się nie da. Skróć tekst albo wybierz szablon Zwarty.'); };
$('fit').addEventListener('click', fit);
$('design').addEventListener('click', (e) => { if (e.target.id === 'fit-design') fit(); });

const GHOSTS = 'kreator-cv:przyklady';
try { ui.ghosts = localStorage.getItem(GHOSTS) !== 'nie'; } catch { /* no storage */ }
$('ghosts').checked = ui.ghosts;
$('ghosts').addEventListener('change', (e) => {
  ui.ghosts = e.target.checked;
  try { localStorage.setItem(GHOSTS, ui.ghosts ? 'tak' : 'nie'); } catch { /* no storage */ }
  draw({ source: 'layout' });
});

document.addEventListener('keydown', (e) => {
  if (!(e.ctrlKey || e.metaKey) || e.altKey) return;
  const k = e.key.toLowerCase();
  if (k === 'z') { e.preventDefault(); if (e.shiftKey) redo(); else undo(); }
  if (k === 'y') { e.preventDefault(); redo(); }
}, true);
document.addEventListener('beforeinput', (e) => {
  // undo from a phone keyboard or the browser menu
  if (e.inputType === 'historyUndo') { e.preventDefault(); undo(); }
  if (e.inputType === 'historyRedo') { e.preventDefault(); redo(); }
}, true);

/* ---------- start ---------- */

store.load();
store.subscribe((what) => {
  if (what.type === 'saved') $('status').textContent = 'Zapisano w tej przeglądarce';
  else if (what.type === 'save-failed') $('status').textContent = 'Nie udało się zapisać: brak miejsca w przeglądarce';
  else draw(what);
});
initCanvas({ toast });
form.initForm($('content'), { toast });
design.initDesign($('design'), { toast });
show('content');
fontsFor(store.get()).then(() => draw());
