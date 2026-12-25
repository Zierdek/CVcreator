// Turns the data into finished A4 pages. The preview, the PDF and printing all use the pages
// made here, so they always break in the same places.

import {
  KINDS, CONTACT_KEYS, TEXT_STYLES, PERSONAL_FIELDS, tplOf, fontsOf, accentOf, fontStack, layoutValue, blockStyle, sideOf, photoSideOf,
  isDrawn, columnOf, filled, itemBlank, sectionBlank, formatDate, splitLines,
} from './model.js';
import { SAMPLE, SILHOUETTE } from './sample.js';
import { typo, NO_BREAK } from './typo.js';
import { palette } from './color.js';
import { icon } from './icons.js';

export const MM = 96 / 25.4; // CSS pixels in a millimetre
const PAGE_H = 297;

// Measuring needs the real fonts, so wait for those a CV uses. True when any of them is new.
const ready = new Set();
export async function loadFonts(state) {
  const { body, head } = fontsOf(state);
  const names = [...new Set([body.name, head.name, ...(body.tab ? [`${body.name} Tab`] : [])])].filter((n) => !ready.has(n));
  if (!names.length) return false;
  await Promise.all(names.flatMap((n) => ['400', '700', 'italic 400', 'italic 700'].map((s) => document.fonts.load(`${s} 16px '${n}'`, '0ąż')))).catch(() => {});
  names.forEach((n) => ready.add(n));
  return true;
}

/* ---------- small DOM helpers ---------- */

function h(tag, cls, ...children) {
  const el = document.createElement(tag);
  if (cls) el.className = cls;
  el.append(...children.flat(Infinity).filter((c) => c !== null && c !== undefined && c !== false && c !== ''));
  return el;
}

// Put text into an element with Polish typography; `links` also allows breaks inside long addresses.
export function fillText(el, text, links = false) {
  const t = typo(text);
  el.textContent = '';
  if (links) {
    (t.match(/[^/@.]+[/@.]*|[/@.]+/g) || []).forEach((part, i) => el.append(...(i ? [document.createElement('wbr')] : []), part));
    return;
  }
  let at = 0;
  for (const m of t.matchAll(NO_BREAK)) {
    const from = m.index + m[1].length;
    if (from > at) el.append(t.slice(at, from));
    el.append(h('span', 'nb', m[2]));
    at = from + m[2].length;
  }
  if (at < t.length) el.append(t.slice(at));
}

// Space above sections and entries, and below a heading, in mm.
export function gapsOf(state) {
  const gap = layoutValue(state, 'gap');
  const { gaps } = tplOf(state);
  return { ...gaps, section: gap * gaps.section, entry: gap * gaps.entry };
}

/* ---------- what to draw ---------- */

/*
 * mode 'edit'   – the preview: editable, with grey example text in empty places (if ghosts is on)
 *      'export' – only what the user wrote
 *      'thumb'  – template thumbnails: example text wherever the user has none
 */
class Builder {
  constructor(state, { mode, ghosts = false, ui = {} }) {
    this.state = state;
    this.mode = mode;
    this.ghosts = mode === 'edit' && ghosts;
    this.ui = ui;
    this.tpl = tplOf(state);
    this.hasGhosts = false;
  }

  // One editable piece of text. Returns null when there is nothing to show.
  field(path, value, { ph = '', show = false, links = false } = {}) {
    if (this.mode !== 'edit') {
      if (!filled(value)) return null;
      const el = h('span', 'f');
      fillText(el, value, links);
      return el;
    }
    if (!filled(value) && !show && this.ui.focusPath !== path) return null;
    const el = h('span', 'f');
    el.dataset.path = path;
    el.dataset.ph = ph;
    el.contentEditable = PLAINTEXT ? 'plaintext-only' : 'true';
    el.tabIndex = -1; // Tab moves between blocks, Enter starts editing
    el.spellcheck = false;
    el.setAttribute('role', 'textbox');
    el.setAttribute('aria-label', ph);
    fillText(el, value, links);
    return el;
  }

  // Example text: grey in the preview, plain in thumbnails. `goto` is the field a click starts filling in.
  sample(goto, value, links = false) {
    if (!filled(value)) return null;
    const el = h('span', this.mode === 'edit' ? 'g' : 'f');
    if (this.mode === 'edit') {
      el.dataset.goto = goto;
      this.hasGhosts = true;
    }
    fillText(el, value, links);
    return el;
  }

  get samples() {
    return this.ghosts || this.mode === 'thumb';
  }

  block(id, el) {
    if (this.mode === 'edit') {
      el.dataset.block = id;
      el.tabIndex = 0;
    }
    el.classList.add('b');
    const o = blockStyle(this.state, id);
    if (o.align) el.style.textAlign = o.align;
    if (o.indent) {
      const own = { s: '--si', i: '--ii' }[id.split('.')[0]]; // added to the padding in css/cv.css
      el.style.setProperty(own || 'padding-left', `${o.indent}mm`);
    }
    return el;
  }

  /* ----- header parts ----- */

  personalBlank() {
    return !Object.values(this.state.personal).some(filled);
  }

  name() {
    const p = this.state.personal;
    const parts = this.samples && this.personalBlank() && !String(this.ui.focusPath || '').startsWith('p.')
      ? [this.sample('p.firstName', SAMPLE.personal.firstName), this.sample('p.lastName', SAMPLE.personal.lastName)]
      : ['firstName', 'lastName'].map((k, i) => this.field(`p.${k}`, p[k], {
        ph: ['Imię', 'Nazwisko'][i],
        show: String(this.ui.focusPath || '').startsWith('p.') || !(filled(p.firstName) || filled(p.lastName)),
      }));
    const both = parts.filter(Boolean);
    if (!both.length) return null;
    const el = h('h1', 'name', join(both, ' '));
    el.dataset.tag = 'H1';
    return this.space('name', this.block('name', el));
  }

  role() {
    const p = this.state.personal;
    const text = this.samples && this.personalBlank() && this.ui.focusPath !== 'p.title'
      ? this.sample('p.title', SAMPLE.personal.title)
      : this.field('p.title', p.title, { ph: 'Zawód lub stanowisko' });
    if (!text) return null;
    return this.space('role', this.block('role', tagged(h('p', 'role', text), 'P')));
  }

  // `labels`: put the name of each detail above it
  contactItems(labels = false) {
    const p = this.state.personal;
    const none = !CONTACT_KEYS.some((k) => filled(p[k])) && !CONTACT_KEYS.some((k) => this.ui.focusPath === `p.${k}`);
    const src = none && this.samples ? SAMPLE.personal : p;
    return CONTACT_KEYS.map((k) => {
      const links = k === 'email' || k === 'linkedin' || k === 'website';
      const el = src === p ? this.field(`p.${k}`, p[k], { ph: '', links }) : this.sample(`p.${k}`, src[k], links);
      if (!el) return null;
      const value = String(src[k]).trim();
      if (this.mode === 'export' && links) {
        el.dataset.href = k === 'email' ? `mailto:${value}` : /^https?:/i.test(value) ? value : `https://${value}`;
      }
      const label = labels ? h('span', 'ci-label', PERSONAL_FIELDS.find((f) => f.k === k).label)
        : k === 'birthDate' && /^\d/.test(value) ? 'ur.\u00a0' : null;
      return h('span', 'ci', this.tpl.icons && icon(k), label, el);
    }).filter(Boolean);
  }

  contactLine() {
    const items = this.contactItems();
    if (!items.length) return null;
    const { contact } = this.tpl.fill;
    return this.space('contact', this.block('contact', tagged(h('p', `contact${filledWith(contact)}`, join(items, ' ')), 'P')));
  }

  // The initials, as a picture: the name is right next to them.
  monogram() {
    const { firstName, lastName } = this.samples && this.personalBlank() ? SAMPLE.personal : this.state.personal;
    const letters = [firstName, lastName].map((n) => [...String(n ?? '').trim()][0] || '').join('');
    if (!letters) return null;
    const el = deco(`monogram${this.mode === 'edit' && this.personalBlank() ? ' g' : ''}`);
    el.append(letters.toLocaleUpperCase('pl'));
    return el;
  }

  photo() {
    const { photo, showPhoto } = this.state;
    // thumbnails show where a photo goes, except next to a monogram
    const src = photo || (this.mode === 'thumb' && !this.tpl.monogram && SILHOUETTE);
    if (!src || !showPhoto) return null;
    const img = h('img', 'photo');
    img.src = src;
    img.alt = 'Zdjęcie';
    img.draggable = false;
    return this.space('photo', this.block('photo', h('div', 'photo-box', img)));
  }

  // the user's extra space above a part of the header
  space(id, el) {
    const { before } = blockStyle(this.state, id);
    if (before) el.style.marginTop = `max(0mm, calc(var(--${id}-gap, 0mm) + ${before}mm))`;
    return el;
  }

  header() {
    const { tpl } = this;
    const photo = tpl.photo === 'column' ? null : this.photo();
    const text = [this.name(), this.role()];
    const contact = tpl.contact === 'head' ? this.contactLine() : null;
    const el = tpl.head === 'row' ? h('header', 'cv-head', photo, h('div', 'who', text), contact)
      : h('header', 'cv-head', photo, h('div', 'who', text, contact));
    if (tpl.monogram) el.append(this.monogram() || '');
    if (photo) el.classList.add('has-photo', `photo-${photoSideOf(this.state)}`);
    if (!el.childElementCount || !el.textContent.trim() && !photo && this.mode !== 'edit') return null;
    return el;
  }

  /* ----- sections ----- */

  // a blank item is drawn only while somebody is filling it in
  shows(it, s) {
    return !itemBlank(it) || (this.mode === 'edit' && (this.ui.item === it.id || this.ui.fill === s.id));
  }

  sections(col) {
    const { state } = this;
    return state.sections.filter((s) => !s.hidden && isDrawn(state, s) && columnOf(state, s) === col);
  }

  gaps() {
    return gapsOf(this.state);
  }

  // A section as a list of units: the smallest pieces a page break may fall between.
  sectionUnits(s) {
    const type = KINDS[s.kind].type;
    const active = this.ui.fill === s.id; // the user has just clicked into the example text
    const blank = sectionBlank(s, this.state);
    if (blank && !active && !this.samples) return [];
    const ghost = blank && !active;
    const body = type === 'contact' ? this.contactUnits(s)
      : type === 'text' ? this.textUnits(s, ghost)
        : type === 'list' ? this.listUnits(s, ghost)
          : this.entryUnits(s, ghost);
    if (!body.length) return [];

    const gaps = this.gaps();
    const units = [];
    const title = this.mode === 'edit'
      ? this.field(`s.${s.id}.title`, s.title, { ph: 'Nagłówek sekcji', show: this.ui.fill === s.id })
      : this.field('', s.title);
    if (title) {
      const { tpl } = this;
      const el = tagged(h('h2', `u h2${filledWith(tpl.fill.heading)}`, title,
        tpl.rules === 'under' && deco('rule'), tpl.axis && deco('dot'), tpl.icons && badge(s.kind)), 'H2');
      const beside = tpl.heading === 'beside' && !(tpl.entry === 'split' && type === 'entries') && 'sec';
      units.push({ el, key: `h:${s.id}`, sec: s, kind: 'h2', keep: true, gap: gaps.section, beside });
      if (beside) body.forEach((u) => { u.right = 'sec'; });
      body[0].gap = beside ? 0 : gaps.below;
    } else {
      body[0].gap = gaps.section;
    }
    units.push(...body);
    if (ghost && this.mode === 'edit') units.forEach((u) => u.el.classList.add('ghost'));
    units[0].extra = (units[0].extra || 0) + (blockStyle(this.state, `s.${s.id}`).before || 0);
    units[0].lead = true;
    units.forEach((u) => { u.gap = Math.max(0, u.gap + (u.extra || 0)); });
    return units;
  }

  contactUnits(s) {
    if (this.tpl.contact === 'line') {
      const items = this.contactItems();
      const el = tagged(h('p', 'u contact', join(items, ' ')), 'P');
      return items.length ? [{ el, key: `c:${s.id}:${items.length}`, sec: s, kind: 'line', gap: 0 }] : [];
    }
    return this.contactItems(this.tpl.labels).map((ci, i) => ({
      el: tagged(h('p', 'u ln', ci), 'P'), key: `c:${s.id}:${i}`, sec: s, kind: 'line', gap: this.tpl.labels ? 2.3 : 0.7,
    }));
  }

  textUnits(s, ghost) {
    const text = ghost ? SAMPLE[s.kind] || KINDS[s.kind].ph : s.text;
    const lines = splitLines(text);
    return lines.map((t, i) => {
      const f = ghost ? this.sample(`s.${s.id}.text`, t)
        : this.field(`s.${s.id}.text#${i}`, t, { ph: KINDS[s.kind].ph, show: this.ui.fill === s.id && lines.length === 1 });
      return f && { el: tagged(h('p', 'u para', f), 'P'), key: `t:${s.id}:${i}`, sec: s, kind: 'para', gap: 1.4 };
    }).filter(Boolean);
  }

  listUnits(s, ghost) {
    const src = ghost ? SAMPLE[s.kind] || [{ name: KINDS[s.kind].ph || 'Pozycja listy' }] : s.items;
    const items = src.filter((it) => ghost || this.shows(it, s));
    const cell = (it, key, label) => (ghost ? this.sample(`s.${s.id}:${key}`, it[key])
      : this.field(`i.${it.id}.${key}`, it[key], { ph: label, show: key === 'name' }));
    const inline = listInline(this.state, s, items);
    const parts = items.map((it) => {
      const name = cell(it, 'name', KINDS[s.kind].fields[0].label);
      if (!name) return null;
      const level = 'level' in it || s.kind === 'languages' ? cell(it, 'level', 'Poziom') : null;
      const el = h('span', 'li-text', name, level && (inline ? '\u00a0(' : '\u00a0– '), level, level && inline ? ')' : null);
      return { it, el };
    }).filter(Boolean);
    if (inline) {
      if (!parts.length) return [];
      const sep = items.some((it) => /[,;:]/.test(it.name)) ? '; ' : ', ';
      const el = tagged(h('p', 'u run', join(parts.map((p) => p.el), sep)), 'P');
      return [{ el, key: `l:${s.id}:run${parts.length}`, sec: s, kind: 'para', gap: 1 }];
    }
    return parts.map(({ it, el }, i) => ({
      el: tagged(h('p', 'u ln', el), 'P'), key: `l:${it.id || i}`, sec: s, item: ghost ? null : it, kind: 'line', gap: this.gaps().line,
    }));
  }

  entryUnits(s, ghost) {
    const def = KINDS[s.kind];
    const src = ghost ? SAMPLE[s.kind] || [{ title: 'Tytuł wpisu', org: 'Organizacja', start: '2020-01', end: '2021-06', description: 'Opis' }] : s.items;
    const gaps = this.gaps();
    const units = [];
    src.forEach((it) => {
      if (!ghost && !this.shows(it, s)) return;
      const by = (role) => def.fields.filter((f) => f.role === role);
      // empty fields are offered only in a new entry and in the one being edited
      const missing = !ghost && this.mode === 'edit' && (itemBlank(it) || this.ui.item === it.id);
      const cell = (f, show = missing) => (ghost ? this.sample(`s.${s.id}:${f.k}`, it[f.k])
        : this.field(`i.${it.id}.${f.k}`, it[f.k], { ph: f.label, show }));
      const title = join(by('title').map((f) => cell(f)).filter(Boolean), ', ');
      const org = by('org').map((f) => cell(f)).filter(Boolean);
      const place = by('place').map((f) => cell(f)).filter(Boolean);
      const when = this.when(s, it, by, ghost, missing);
      const first = units.length;
      const split = this.tpl.entry === 'split';
      const sub = split && (org.length || place.length) ? tagged(h('p', 'u sub', this.where(org, place)), 'P') : null;
      units.push({
        el: split ? this.splitHead(title, when) : this.entryHead(title, org, place, when, def.named),
        key: `e:${it.id || first}`, sec: s, item: ghost ? null : it, kind: 'head', gap: gaps.entry, start: true, beside: split && 'item', keep: !!sub,
      });
      if (sub) units.push({ el: sub, key: `o:${it.id || first}`, sec: s, item: ghost ? null : it, kind: 'sub', gap: 0, right: 'item' });

      const desc = by('desc')[0];
      const lines = desc ? splitLines(it[desc.k]) : [];
      const drawn = lines.map((t, i) => {
        const f = ghost ? this.sample(`s.${s.id}:${desc.k}`, t)
          : this.field(`i.${it.id}.${desc.k}#${i}`, t, { ph: 'Opis', show: missing });
        return f && { f, i };
      }).filter(Boolean);
      const bullets = drawn.length > 1;
      drawn.forEach(({ f, i }, n) => units.push({
        el: bullets ? tagged(h('li', 'u li', h('span', 'bul', this.tpl.bullet), f), 'LI') : tagged(h('p', 'u para desc', f), 'P'),
        key: `d:${it.id || first}:${i}${bullets ? 'b' : ''}`,
        sec: s,
        item: ghost ? null : it,
        ghostItem: first,
        kind: 'desc',
        n,
        of: drawn.length,
        ul: bullets,
        right: split && 'item',
        gap: n ? gaps.bullet : split && !sub ? 0 : gaps.desc,
      }));
      if (drawn.length) units.slice(first, first + (sub ? 2 : 1)).forEach((u) => { u.keep = true; });
      if (!ghost) units[first].extra = blockStyle(this.state, `i.${it.id}`).before || 0;
      for (let k = first; k < units.length; k += 1) units[k].group = `${s.id}:${it.id || first}`;
    });
    return units;
  }

  when(s, it, by, ghost, missing) {
    const [a, b] = by('date');
    const cell = (f, value) => (ghost ? this.sample(`s.${s.id}:${f.k}`, value)
      : this.field(`i.${it.id}.${f.k}`, value, { ph: f.label, show: missing }));
    const from = cell(a, formatDate(it[a.k]));
    let to = null;
    if (b) to = cell(b, it.current ? 'obecnie' : formatDate(it[b.k]));
    if (!from && !to) return null;
    return h('span', 'when', from, from && to ? '\u00a0– ' : null, to);
  }

  where(org, place) {
    return join([...org.map((o) => h('span', 'org', o)), ...place], ', ');
  }

  // title and dates of an entry whose other half stands to the right of them
  splitHead(title, when) {
    return tagged(h('div', 'u head', title.length ? h('h3', 'title', title) : null, when), 'P');
  }

  entryHead(title, org, place, when, named) {
    const { tpl } = this;
    if (tpl.first === 'org') {
      // the first line has the style of companies and the second that of job titles, whatever stands there
      const both = [this.where(org, place), title];
      const [a, b] = named || !both[0].length ? [h('span', 'org', title), join([...org, ...place], ', ')] : both;
      return tagged(h('div', 'u head', h('div', 'what', h('div', 'sub', a), when), b.length ? h('h3', 'title then', b) : null), 'P');
    }
    const t = title.length ? h('h3', 'title', title) : null;
    const where = this.where(org, place);
    const dot = tpl.axis && deco('dot');
    if (tpl.entry === 'line') {
      const line = h('div', 'what', t, t && where.length ? ', ' : null, where);
      return tagged(h('div', 'u head', line, when, dot), 'P');
    }
    const sub = where.length ? h('div', 'sub', where) : null;
    if (tpl.dates === 'margin' || tpl.dates === 'above') return tagged(h('div', 'u head', when, t, sub, dot), 'P');
    return tagged(h('div', 'u head', h('div', 'what', t || h('span', '', ''), when), sub, dot), 'P');
  }

  flows() {
    const flow = (col) => this.sections(col).flatMap((s) => this.sectionUnits(s));
    const main = flow('main');
    const head = this.header();
    const { fill } = this.tpl;
    if (head && fill.head) head.classList.add(`fill-${fill.head}`, `on-${fill.head}`);
    if (head && !this.tpl.over) {
      const unit = { el: h('div', 'u', head), key: 'header', kind: 'header', keep: true, gap: 0 };
      main.unshift(unit);
    }
    const side = this.tpl.cols === 2 ? flow('side') : [];
    const photo = this.tpl.photo === 'column' && this.photo();
    if (photo) {
      side.unshift({ el: h('div', 'u', photo), key: 'photo', kind: 'header', keep: true, gap: 0 });
      if (head) head.classList.add('photo-below');
    }
    return { top: this.tpl.over ? head : null, main, side };
  }

  gdpr() {
    const { enabled, text } = this.state.gdpr;
    if (!enabled || !(filled(text) || this.ui.focusPath === 'gdpr.text')) return null;
    return this.block('gdpr', tagged(h('p', 'gdpr', this.field('gdpr.text', text, { ph: 'Treść klauzuli', show: true })), 'P'));
  }
}

const PLAINTEXT = (() => {
  if (typeof document === 'undefined') return false;
  const el = document.createElement('div');
  try { el.contentEditable = 'plaintext-only'; } catch { return false; }
  return el.contentEditable === 'plaintext-only';
})();

function tagged(el, tag) {
  el.dataset.tag = tag;
  return el;
}

const filledWith = (color) => (color ? ` fill-${color} on-${color}` : '');

function join(parts, sep) {
  return parts.flatMap((p, i) => (i ? [sep, p] : [p]));
}

// Short items read better as one sentence, longer ones as separate lines.
export function listInline(state, s, items) {
  if (s.format) return s.format === 'inline';
  if (columnOf(state, s) === 'side') return false;
  if (s.kind === 'languages') return true;
  return tplOf(state).lists === 'inline' || items.length > 3 && items.every((it) => String(it.name).length <= 26);
}

/* ---------- pages ---------- */

// Wrap units in their section, entry and list elements.
function group(builder, units, into, atPageTop) {
  const { tpl } = builder;
  let sec = null; let secEl = null; let item = null; let itemEl = null; let ul = null;
  units.forEach((part, i) => {
    const u = part.unit;
    let gap = i === 0 && atPageTop ? (part.first ? part.unit.before : 0) : u.gap;
    if (part.from) gap = 0;
    const give = (el) => { if (gap) el.style.marginTop = `${gap}mm`; gap = 0; };
    if (u.sec !== sec) {
      sec = u.sec; item = null; itemEl = null; ul = null; secEl = null;
      if (sec) {
        secEl = builder.block(`s.${sec.id}`, h('section', `sec${u.beside === 'sec' || u.right === 'sec' ? ' beside' : ''}`));
        give(secEl);
        if (tpl.rules === 'above') secEl.append(deco('rule'));
        into.append(secEl);
      }
    }
    let parent = secEl || into;
    if (u.right === 'sec') {
      parent = secEl.querySelector('.sec-body') || h('div', 'sec-body');
      secEl.append(parent);
    }
    const split = u.beside === 'item' || u.right === 'item';
    const owner = u.item || (split && u.group);
    if (owner) {
      if (owner !== item) {
        item = owner; ul = null;
        itemEl = h('div', u.kind === 'line' ? 'item line-item' : split ? 'item split' : 'item');
        if (u.item) builder.block(`i.${u.item.id}`, itemEl);
        give(itemEl);
        parent.append(itemEl);
      }
      parent = itemEl;
      if (u.right === 'item') {
        parent = itemEl.querySelector('.item-body') || h('div', 'item-body');
        itemEl.append(parent);
      }
    } else {
      item = null;
    }
    if (u.ul) {
      if (!ul || ul.group !== u.group || ul.parentElement !== parent) {
        ul = h('ul', '');
        ul.group = u.group;
        give(ul);
        parent.append(ul);
      }
      parent = ul;
    } else {
      ul = null;
    }
    const el = part.el || u.el;
    el.style.marginTop = gap ? `${gap}mm` : '';
    parent.append(el);
  });
}

// Decoration: no text, no clicks, and an Artifact in the PDF.
function deco(cls) {
  const el = h('i', `deco ${cls}`);
  el.setAttribute('aria-hidden', 'true');
  return el;
}
function badge(name) {
  const el = deco('badge fill-accent on-accent');
  el.append(icon(name));
  return el;
}

const userBefore = (state, u) => {
  if (!u.sec) return 0;
  return (u.lead ? blockStyle(state, `s.${u.sec.id}`).before || 0 : 0) + (u.start && u.item ? blockStyle(state, `i.${u.item.id}`).before || 0 : 0);
};

// How bad a page break before this unit would be; null = never.
function breakCost(units, j) {
  const u = units[j];
  if (units[j - 1].keep) return null;
  if (u.kind === 'h2' || u.lead) return 0;
  if (u.kind === 'head') return 0.02;
  if (u.kind === 'desc') return u.n >= 2 && u.of - u.n >= 2 ? 0.14 : 0.32;
  if (u.kind === 'line') return 0.3;
  return 0.2;
}

/*
 * Height of a column while units are added to it. A section can have padding or a border (u.top,
 * u.bottom), and pays for both on every page it appears on. A unit beside others (u.beside) takes
 * no room of its own, but its section ('sec') or entry ('item') is at least as tall as it is.
 */
class Column {
  constructor() {
    this.y = 0; // where the next unit goes
    this.end = 0; // height if nothing more is added, with the open section closed
    this.sec = null;
    this.floor = { sec: 0, item: 0 }; // where the units beside the others end
  }

  // where a unit would start with this gap above it
  start(u, gap) {
    if (u.sec !== this.sec || !u.sec) return this.end + gap + (u.top || 0);
    return (u.start ? Math.max(this.y, this.floor.item) : this.y) + gap;
  }

  add(u, gap, height) {
    const start = this.start(u, gap);
    const { floor } = this;
    this.floor = { sec: u.sec === this.sec ? floor.sec : 0, item: u.sec === this.sec && !u.start ? floor.item : 0 };
    this.sec = u.sec;
    if (u.beside) this.floor[u.beside] = start + height;
    this.y = u.beside ? start : start + height;
    this.end = Math.max(this.y, this.floor.sec, this.floor.item) + (u.bottom || 0);
    return this;
  }

  copy() {
    return Object.assign(new Column(), this);
  }
}

/*
 * Fill pages one by one. On each page every allowed break is scored by the space it would leave
 * empty plus the cost above, and the best one wins; so an entry moves to the next page whole
 * unless that would leave a large gap, and a heading always stays with what follows it.
 */
function paginate(units, capacity) {
  const pages = [];
  let i = 0;
  let done = 0; // lines of units[i] already placed
  while (i < units.length) {
    const cap = capacity(pages.length);
    const col = new Column();
    let best = null;
    let over = false;
    const offer = (cost, unit, line, end = col.end) => {
      if (cost === null || end > cap + 0.5) return;
      const score = (cap - end) / cap + cost;
      if (!best || score <= best.score) best = { score, unit, line };
    };
    let j = i;
    for (; j < units.length; j += 1) {
      const u = units[j];
      const gap = j === i ? (pages.length ? 0 : u.before * MM) : u.gap * MM;
      const height = u.h - (j === i ? done * u.lineH : 0);
      if (j > i) offer(breakCost(units, j), j, 0);
      if (col.copy().add(u, gap, height).end > cap + 0.5) {
        over = true;
        const left = Math.round(height / u.lineH);
        const room = Math.min(Math.floor((cap - col.start(u, gap) - (u.bottom || 0) + 0.5) / u.lineH), left - 2);
        if (u.splits && left >= 5 && room >= 2) {
          offer(0.16, j, (j === i ? done : 0) + room, col.copy().add(u, gap, room * u.lineH).end);
        }
        break;
      }
      col.add(u, gap, height);
    }
    if (!over) best = { unit: units.length, line: 0 };
    if (!best) {
      // one piece taller than the page: cut it between lines, or as a last resort leave it whole
      if (j === i) {
        const room = Math.max(1, Math.floor((cap - (units[i].top || 0) - (units[i].bottom || 0)) / units[i].lineH));
        const total = Math.round(units[i].h / units[i].lineH);
        best = units[i].splits && done + room < total ? { unit: i, line: done + room } : { unit: i + 1, line: 0 };
      } else {
        best = { unit: j, line: 0 };
      }
    }
    const page = [];
    for (let k = i; k < best.unit || (k === best.unit && best.line); k += 1) {
      const from = k === i ? done : 0;
      const to = k === best.unit ? best.line : 0;
      page.push({ unit: units[k], from, to });
      if (k === best.unit) break;
    }
    pages.push(page);
    i = best.unit;
    done = best.line;
  }
  return pages;
}

// The part of a paragraph that falls on this page: the whole paragraph behind a window of N lines.
function cutLines(part) {
  const { unit: u, from, to } = part;
  if (!from && !to) return u.el;
  const total = Math.round(u.h / u.lineH);
  const inner = u.el.cloneNode(true);
  inner.style.marginTop = `${-from * u.lineH}px`;
  inner.classList.remove('u');
  const clip = h('div', 'u clip', inner);
  clip.style.height = `${((to || total) - from) * u.lineH}px`;
  if (u.ul) return h('li', 'u', clip);
  return clip;
}

function cvRoot(state) {
  const tpl = tplOf(state);
  const { design } = state;
  // the traits are classes too, so templates can share their CSS
  const el = h('div', `cv tpl-${tpl.id} cols-${tpl.cols} side-${sideOf(state)} head-${tpl.head} entry-${tpl.entry} dates-${tpl.dates} heading-${tpl.heading} gdpr-${tpl.gdpr} rules-${tpl.rules || 'none'}${['over', 'icons'].map((k) => (tpl[k] ? ` ${k}` : '')).join('')}`);
  const { body, head } = fontsOf(state);
  const css = {
    '--f': fontStack(body),
    '--fd': body.tab ? `'${body.name} Tab', ${fontStack(body)}` : fontStack(body),
    '--fh': fontStack(head),
    '--mx': `${layoutValue(state, 'mx')}mm`,
    '--my': `${layoutValue(state, 'my')}mm`,
    '--size': `${layoutValue(state, 'size')}pt`,
    '--lead': layoutValue(state, 'lead'),
    '--gap': `${layoutValue(state, 'gap')}mm`,
  };
  Object.entries(palette(accentOf(state))).forEach(([k, v]) => { css[`--${k}`] = v; });
  if (tpl.cols === 2) css['--side'] = tpl.equal ? 'calc(105mm - var(--mx) - var(--pad))' : `${layoutValue(state, 'sideW')}mm`;
  if (tpl.dateCol) css['--dates'] = `calc(${tpl.dateCol} * var(--size))`;
  Object.entries(css).forEach(([k, v]) => el.style.setProperty(k, v));
  TEXT_STYLES.forEach(([key]) => {
    const o = { ...tpl.styles[key], ...design.text[key] };
    if (typeof o.b === 'boolean') el.classList.add(`${key}-${o.b ? 'b' : 'nb'}`);
    if (typeof o.i === 'boolean') el.classList.add(`${key}-${o.i ? 'i' : 'ni'}`);
    if (o.u) el.classList.add(`${key}-u`);
  });
  el.lang = 'pl';
  return el;
}

function sheet(tpl, top = null, page = 0) {
  const { fill } = tpl;
  const main = h('div', 'col main', tpl.rules === 'between' && deco('rule between'));
  const side = tpl.cols === 2 ? h('div', `col side${fill.side ? ` on-${fill.side}` : ''}`) : null;
  const body = h('div', `body${fill.page ? ` on-${fill.page}` : ''}`, top && h('div', 'top', top), main, side);
  // coloured areas go under the text, on every page
  const under = [fill.page && deco(`bg-page fill-${fill.page}`), fill.side && deco(`bg-side fill-${fill.side}`),
    page > 0 && fill.head && deco(`bg-top fill-${fill.head}`), // what is left of a coloured header on the next pages
    tpl.axis && deco('bg-axis')];
  return { el: h('div', 'sheet', under.filter(Boolean), body), body, main, side };
}

/** Lay the CV out. `host` is an off-screen element used for measuring. */
export function layoutCv(state, host, options) {
  const b = new Builder(state, options);
  const { top, main, side } = b.flows();
  const gdpr = b.gdpr();

  // 1. measure everything on one endless page
  const probe = cvRoot(state);
  const long = sheet(b.tpl, top);
  long.el.classList.add('endless');
  probe.append(long.el);
  const whole = (u) => ({ unit: u, from: 0, to: 0 });
  group(b, main.map(whole), long.main, false);
  if (long.side) group(b, side.map(whole), long.side, false);
  const gdprIn = (s) => (b.tpl.gdpr === 'main' ? s.main : s.body);
  if (gdpr) gdprIn(long).append(gdpr);
  host.replaceChildren(probe);
  // all dates share one column, as wide as the widest of them
  const dates = Math.max(0, ...[...probe.querySelectorAll('.main .when')].map((x) => x.getBoundingClientRect().width));
  const setDates = (root) => root.style.setProperty('--when', `${Math.ceil(dates * 10) / 10}px`);
  setDates(probe);
  [...main, ...side].forEach((u) => {
    u.h = u.el.getBoundingClientRect().height;
    u.lineH = parseFloat(getComputedStyle(u.el).lineHeight) || u.h;
    u.splits = (u.kind === 'para' || u.kind === 'desc') && u.h > u.lineH * 4.5;
    if (u.splits) u.lineH = u.h / Math.round(u.h / u.lineH); // browsers round it, which adds up in long texts
    u.before = Math.max(0, userBefore(state, u));
    if (!u.sec) return;
    const box = getComputedStyle(u.el.closest('.sec'));
    u.top = parseFloat(box.paddingTop) + parseFloat(box.borderTopWidth);
    u.bottom = parseFloat(box.paddingBottom) + parseFloat(box.borderBottomWidth);
  });
  // a header above both columns takes its height from both, on the first page only
  const headH = top ? long.main.getBoundingClientRect().top - long.body.getBoundingClientRect().top + parseFloat(getComputedStyle(long.main).paddingTop) : 0;

  // 2. break into pages, keeping room for the RODO clause at the bottom of the last one
  const full = (PAGE_H - 2 * layoutValue(state, 'my')) * MM;
  const reserve = gdpr ? gdpr.getBoundingClientRect().height + 5 * MM : 0;
  const used = (flow, p) => (flow[p] || []).reduce((col, part, i) => {
    const u = part.unit;
    return col.add(u, (i ? u.gap : p ? 0 : u.before) * MM, part.from || part.to ? ((part.to || Math.round(u.h / u.lineH)) - part.from) * u.lineH : u.h);
  }, new Column()).end;
  const room = (p) => full - (p ? 0 : headH);
  const reserves = [reserve, b.tpl.gdpr === 'main' ? 0 : reserve]; // main and side column
  let flows = [main, side].map((units) => paginate(units, room));
  let count = Math.max(1, ...flows.map((f) => f.length));
  if (flows.some((f, i) => reserves[i] && used(f, count - 1) + reserves[i] > room(count - 1) + 0.5)) {
    const last = count - 1;
    flows = [main, side].map((units, i) => paginate(units, (p) => room(p) - (p >= last ? reserves[i] : 0)));
    count = Math.max(1, ...flows.map((f) => f.length));
  }

  // 3. build the pages
  const sheets = [];
  for (let p = 0; p < count; p += 1) {
    const root = cvRoot(state);
    setDates(root);
    const s = sheet(b.tpl, p ? null : top, p);
    s.el.dataset.page = p;
    [[flows[0], s.main], [flows[1], s.side]].forEach(([flow, col]) => {
      const parts = (flow[p] || []).map((part) => ({ ...part, el: cutLines(part), first: p === 0 }));
      if (col) group(b, parts, col, true);
    });
    if (gdpr && p === count - 1) gdprIn(s).append(gdpr);
    root.append(s.el);
    sheets.push(root);
  }
  host.replaceChildren();
  const describe = (f) => f.map((page) => page.map((x) => `${x.unit.key}/${x.from}-${x.to}`).join(' ')).join(' | ');
  const lastFill = (Math.max(...flows.map((f) => used(f, count - 1))) + full - room(count - 1)) / full;
  return { sheets, count, lastFill, hasGhosts: b.hasGhosts, signature: `${describe(flows[0])} || ${describe(flows[1])}` };
}
