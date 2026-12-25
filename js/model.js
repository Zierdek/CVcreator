// Data model: templates, sections, default values, and migration of older saves.

export const VERSION = 4;

// Numbers are the template's own layout: mx/my margins (mm), size (pt), lead (line height),
// gap (mm above a section heading), sideW (mm, two-column only).
export const TEMPLATES = [
  {
    id: 'classic', name: 'Klasyczny', desc: 'Jedna kolumna, krój szeryfowy, nazwisko na środku',
    font: 'libertinus', d: { mx: 22, my: 16, size: 10.5, lead: 1.26, gap: 4.8 },
  },
  {
    id: 'modern', name: 'Nowoczesny', desc: 'Jedna kolumna, krój bezszeryfowy, daty z lewej',
    font: 'arimo', d: { mx: 18, my: 15, size: 10, lead: 1.3, gap: 4.7 },
  },
  {
    id: 'twocol', name: 'Dwie kolumny', desc: 'Kontakt, umiejętności i języki w wąskiej kolumnie',
    font: 'fira', d: { mx: 18, my: 18, size: 10, lead: 1.4, gap: 6.5, sideW: 50 },
  },
  {
    id: 'compact', name: 'Zwarty', desc: 'Dla osób z długim doświadczeniem',
    font: 'stix', d: { mx: 17, my: 14, size: 10, lead: 1.24, gap: 4 },
  },
];
export const tplById = (id) => TEMPLATES.find((t) => t.id === id) || TEMPLATES[0];

export const FONTS = [
  { id: 'libertinus', name: 'Libertinus Serif', serif: true },
  { id: 'stix', name: 'STIX Two Text', serif: true },
  { id: 'garamond', name: 'EB Garamond', serif: true },
  { id: 'arimo', name: 'Arimo' },
  { id: 'fira', name: 'Fira Sans', tab: true },
  { id: 'opensans', name: 'Open Sans' },
];
export const fontById = (id) => FONTS.find((f) => f.id === id);
export const fontStack = (f) => `'${f.name}', ${f.serif ? 'Georgia, serif' : 'Arial, sans-serif'}`;

export const ACCENTS = [
  ['#23395b', 'granatowy'],
  ['#2b4a3e', 'zielony'],
  ['#6b2737', 'bordowy'],
  ['#5a4632', 'brązowy'],
];

// Limits of the layout controls: [min, max, step, unit, label]
export const RANGES = {
  mx: [10, 32, 1, 'mm', 'Marginesy boczne'],
  my: [10, 32, 1, 'mm', 'Margines górny i dolny'],
  size: [10, 12, 0.25, 'pt', 'Wielkość tekstu'],
  lead: [1.1, 1.7, 0.01, '', 'Odstęp między wierszami'],
  gap: [2, 14, 0.1, 'mm', 'Odstęp między sekcjami'],
  sideW: [38, 75, 1, 'mm', 'Szerokość wąskiej kolumny'],
};

export const TEXT_STYLES = [
  ['name', 'Imię i nazwisko'],
  ['heading', 'Nagłówki sekcji'],
  ['title', 'Stanowiska i kierunki'],
  ['org', 'Firmy i szkoły'],
];

// Section kinds. type decides how a section is edited and laid out.
export const KINDS = {
  contact: { type: 'contact', title: 'Kontakt', col: 'side' },
  summary: { type: 'text', title: 'Podsumowanie', col: 'main', ph: 'Kilka zdań o sobie' },
  experience: {
    type: 'entries', title: 'Doświadczenie zawodowe', col: 'main', add: 'Dodaj stanowisko', blank: 'Nowe stanowisko',
    fields: [
      { k: 'position', label: 'Stanowisko', role: 'title' },
      { k: 'company', label: 'Firma', role: 'org' },
      { k: 'location', label: 'Miejscowość', role: 'place' },
      { k: 'start', label: 'Od', role: 'date' },
      { k: 'end', label: 'Do', role: 'date' },
      { k: 'current', label: 'Nadal tu pracuję', role: 'current' },
      { k: 'description', label: 'Zakres obowiązków (każdy wiersz to osobny punkt)', role: 'desc' },
    ],
  },
  education: {
    type: 'entries', title: 'Wykształcenie', col: 'main', add: 'Dodaj szkołę', blank: 'Nowa szkoła',
    fields: [
      { k: 'field', label: 'Kierunek', role: 'title' },
      { k: 'degree', label: 'Stopień lub tytuł', role: 'title' },
      { k: 'school', label: 'Uczelnia lub szkoła', role: 'org' },
      { k: 'start', label: 'Od', role: 'date' },
      { k: 'end', label: 'Do', role: 'date' },
      { k: 'current', label: 'W trakcie', role: 'current' },
      { k: 'description', label: 'Dodatkowe informacje', role: 'desc' },
    ],
  },
  courses: {
    type: 'entries', title: 'Kursy i certyfikaty', col: 'main', add: 'Dodaj kurs', blank: 'Nowy kurs',
    fields: [
      { k: 'name', label: 'Nazwa', role: 'title' },
      { k: 'issuer', label: 'Organizator', role: 'org' },
      { k: 'date', label: 'Data', role: 'date' },
    ],
  },
  skills: {
    type: 'list', title: 'Umiejętności', col: 'side', add: 'Dodaj umiejętność', blank: 'Nowa umiejętność',
    fields: [{ k: 'name', label: 'Umiejętność' }],
  },
  languages: {
    type: 'list', title: 'Języki', col: 'side', add: 'Dodaj język', blank: 'Nowy język',
    fields: [{ k: 'name', label: 'Język' }, { k: 'level', label: 'Poziom' }],
  },
  interests: { type: 'text', title: 'Zainteresowania', col: 'side', ph: 'Zainteresowania' },
  text: { type: 'text', title: 'Nowa sekcja', col: 'main', ph: 'Treść sekcji', custom: 'Własna: tekst' },
  entries: {
    type: 'entries', title: 'Nowa sekcja', col: 'main', add: 'Dodaj wpis', blank: 'Nowy wpis', custom: 'Własna: wpisy z datami',
    fields: [
      { k: 'title', label: 'Tytuł', role: 'title' },
      { k: 'org', label: 'Organizacja', role: 'org' },
      { k: 'location', label: 'Miejscowość', role: 'place' },
      { k: 'start', label: 'Od', role: 'date' },
      { k: 'end', label: 'Do', role: 'date' },
      { k: 'current', label: 'Trwa nadal', role: 'current' },
      { k: 'description', label: 'Opis (każdy wiersz to osobny punkt)', role: 'desc' },
    ],
  },
  list: {
    type: 'list', title: 'Nowa sekcja', col: 'main', add: 'Dodaj pozycję', blank: 'Nowa pozycja', custom: 'Własna: lista',
    fields: [{ k: 'name', label: 'Pozycja' }],
  },
};

export const PERSONAL_FIELDS = [
  { k: 'firstName', label: 'Imię' },
  { k: 'lastName', label: 'Nazwisko' },
  { k: 'title', label: 'Zawód lub stanowisko', full: true },
  { k: 'phone', label: 'Telefon', type: 'tel' },
  { k: 'email', label: 'E-mail', type: 'email' },
  { k: 'location', label: 'Miejscowość' },
  { k: 'birthDate', label: 'Data urodzenia' },
  { k: 'linkedin', label: 'LinkedIn' },
  { k: 'website', label: 'Strona internetowa' },
];
export const CONTACT_KEYS = ['location', 'phone', 'email', 'linkedin', 'website', 'birthDate'];

export const LANGUAGE_LEVELS = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2', 'podstawowy', 'komunikatywny', 'biegły', 'ojczysty'];

export const DEFAULT_GDPR =
  'Wyrażam zgodę na przetwarzanie moich danych osobowych dla potrzeb niezbędnych do realizacji ' +
  'procesu rekrutacji zgodnie z Rozporządzeniem Parlamentu Europejskiego i Rady (UE) 2016/679 ' +
  'z dnia 27 kwietnia 2016 r. w sprawie ochrony osób fizycznych w związku z przetwarzaniem danych ' +
  'osobowych i w sprawie swobodnego przepływu takich danych oraz uchylenia dyrektywy 95/46/WE (RODO).';

export const uid = () => Math.random().toString(36).slice(2, 10);

export function newSection(kind, extra = {}) {
  const k = KINDS[kind];
  const s = { id: uid(), kind, title: k.title, hidden: false, col: k.col };
  if (k.type === 'text') s.text = '';
  if (k.type === 'entries' || k.type === 'list') s.items = [];
  return { ...s, ...extra };
}

export function newItem(kind) {
  const it = { id: uid() };
  KINDS[kind].fields.forEach((f) => { it[f.k] = f.role === 'current' ? false : ''; });
  return it;
}

const DEFAULT_ORDER = ['contact', 'summary', 'experience', 'education', 'courses', 'skills', 'languages', 'interests'];

export const defaultDesign = () => ({
  font: '',
  headFont: '',
  accent: '',
  sideLeft: false,
  photoSide: '', // '' = where the template puts it
  text: { name: {}, heading: {}, title: {}, org: {} },
});

export const emptyState = () => ({
  v: VERSION,
  template: 'classic',
  personal: Object.fromEntries(PERSONAL_FIELDS.map((f) => [f.k, ''])),
  photo: '',
  showPhoto: true,
  sections: DEFAULT_ORDER.map((k) => newSection(k)),
  gdpr: { enabled: true, text: DEFAULT_GDPR },
  design: defaultDesign(),
  layout: {}, // per template: { mx, my, size, lead, gap, sideW, blocks: { blockId: { align, before, indent } } }
});

/* ---------- reading values ---------- */

export const filled = (v) => String(v ?? '').trim() !== '';
export const itemBlank = (it) => !Object.entries(it).some(([k, v]) => k !== 'id' && k !== 'level' && typeof v === 'string' && filled(v));
export function sectionBlank(s, state) {
  const type = KINDS[s.kind].type;
  if (type === 'contact') return !CONTACT_KEYS.some((k) => filled(state.personal[k]));
  if (type === 'text') return !filled(s.text);
  return s.items.every(itemBlank);
}
export const hasContent = (state) =>
  Object.values(state.personal).some(filled) || !!state.photo || state.sections.some((s) => s.kind !== 'contact' && !sectionBlank(s, state));

export const layoutOf = (state) => state.layout[state.template] || (state.layout[state.template] = { blocks: {} });
export const layoutValue = (state, key) => {
  const own = state.layout[state.template];
  return own && typeof own[key] === 'number' ? own[key] : tplById(state.template).d[key];
};
export const blockStyle = (state, id) => state.layout[state.template]?.blocks?.[id] || {};

export const findSection = (state, id) => state.sections.find((s) => s.id === id);
export function findItem(state, id) {
  for (const section of state.sections) {
    const index = section.items ? section.items.findIndex((i) => i.id === id) : -1;
    if (index >= 0) return { section, index, item: section.items[index] };
  }
  return null;
}

/*
 * Paths name one piece of text, the same way in the form and in the preview:
 *   p.firstName   s.<section>.title   s.<section>.text   i.<item>.company   gdpr.text
 * "#2" at the end means the third line of a multi-line text.
 */
function resolve(state, path) {
  const [base, line] = path.split('#');
  const parts = base.split('.');
  const target =
    parts[0] === 'p' ? state.personal
      : parts[0] === 'gdpr' ? state.gdpr
        : parts[0] === 's' ? findSection(state, parts[1])
          : findItem(state, parts[1])?.item;
  return { target, key: parts[parts.length - 1], line: line === undefined ? null : Number(line) };
}
export const splitLines = (text) => String(text ?? '').split('\n');

export function getPath(state, path) {
  const { target, key, line } = resolve(state, path);
  if (!target) return '';
  return line === null ? target[key] : splitLines(target[key])[line] ?? '';
}
export function setPath(state, path, raw) {
  const { target, key, line } = resolve(state, path);
  if (!target) return;
  const value = typeof raw === 'string' ? raw.normalize('NFC') : raw;
  if (line === null) {
    target[key] = value;
  } else {
    const ls = splitLines(target[key]);
    while (ls.length <= line) ls.push('');
    ls[line] = value;
    target[key] = ls.join('\n');
  }
}

/* ---------- dates ---------- */

const MONTHS = ['sty', 'lut', 'mar', 'kwi', 'maj', 'cze', 'lip', 'sie', 'wrz', 'paź', 'lis', 'gru'];

// Stored as YYYY-MM or YYYY; anything that is not a date is kept as typed.
export function parseDate(text) {
  const t = String(text ?? '').trim();
  let m;
  if ((m = /^(\d{1,2})\s*[./-]\s*(\d{4})$/.exec(t)) && +m[1] >= 1 && +m[1] <= 12) return `${m[2]}-${m[1].padStart(2, '0')}`;
  if ((m = /^(\d{4})\s*[./-]\s*(\d{1,2})$/.exec(t)) && +m[2] >= 1 && +m[2] <= 12) return `${m[1]}-${m[2].padStart(2, '0')}`;
  if ((m = /^(\p{L}{3,})\.?\s+(\d{4})$/u.exec(t))) {
    const i = MONTHS.indexOf(m[1].toLowerCase().slice(0, 3).replace('paz', 'paź'));
    const maj = m[1].toLowerCase() === 'maja' ? 4 : i;
    if (maj >= 0) return `${m[2]}-${String(maj + 1).padStart(2, '0')}`;
  }
  return t;
}
export function formatDate(v) {
  const m = /^(\d{4})-(\d{2})$/.exec(v || '');
  return m ? `${m[2]}.${m[1]}` : String(v ?? '');
}
// Write what somebody typed: dates are recognised, "obecnie" means the entry is still going on.
export function writeText(state, path, text) {
  const key = path.split('.').pop();
  const hit = /^i\./.test(path) && findItem(state, path.split('.')[1]);
  const field = hit && KINDS[hit.section.kind].fields.find((f) => f.k === key);
  if (!field || field.role !== 'date') {
    setPath(state, path, text);
    return;
  }
  const t = String(text).trim();
  if (key === 'end' && 'current' in hit.item) {
    hit.item.current = isNowWord(t);
    hit.item.end = hit.item.current ? '' : parseDate(t);
  } else {
    hit.item[key] = parseDate(t);
  }
}
export const isNowWord = (t) => /^(obecnie|nadal|teraz|dziś|dzisiaj|do dziś|do teraz|w trakcie)$/i.test(String(t).trim());

/* ---------- layout ---------- */

// Default order, columns, spacing, fonts and alignment. Texts, section names and hidden sections stay.
export function resetLayout(state) {
  const rank = (s) => (DEFAULT_ORDER.indexOf(s.kind) + 100) % 100;
  state.sections = state.sections.map((s, i) => [s, i]).sort((a, b) => rank(a[0]) - rank(b[0]) || a[1] - b[1]).map(([s]) => s);
  state.sections.forEach((s) => { s.col = KINDS[s.kind].col; delete s.format; });
  state.design = defaultDesign();
  state.layout = {};
}

export function moveSection(state, id, toIndex, col) {
  const from = state.sections.findIndex((s) => s.id === id);
  if (from < 0) return;
  const [s] = state.sections.splice(from, 1);
  if (col) s.col = col;
  state.sections.splice(toIndex > from ? toIndex - 1 : toIndex, 0, s);
}

// Sections in the same visible sequence as this one, for moving it up and down.
export function sectionPeers(state, section) {
  const twocol = state.template === 'twocol';
  return state.sections.filter((s) => (twocol ? s.col === section.col : s.kind !== 'contact'));
}

/* ---------- older saves ---------- */

const OLD_TEMPLATES = {
  classic: 'classic', elegant: 'classic', editorial: 'classic',
  minimal: 'modern', timeline: 'modern', creative: 'modern', ats: 'modern',
  modern: 'twocol', professional: 'twocol', executive: 'twocol', geo: 'twocol', compact: 'twocol',
};
const OLD_SERIFS = { 'EB Garamond': 'garamond', 'Cormorant Garamond': 'garamond', 'Source Serif 4': 'libertinus', Lora: 'libertinus',
  Merriweather: 'stix', 'Playfair Display': 'libertinus', Fraunces: 'libertinus', 'DM Serif Display': 'libertinus' };
const OLD_SANS = { 'Open Sans': 'opensans', Lato: 'opensans', 'Source Sans 3': 'opensans', 'IBM Plex Sans': 'fira', Barlow: 'fira' };

export function migrate(saved) {
  if (!saved || typeof saved !== 'object') return emptyState();
  return normalize(saved.v >= 4 ? saved : fromV3(saved));
}

// v1–v3: fixed sections at the top level, one of twelve templates, skill ratings.
function fromV3(old) {
  const st = emptyState();
  const style = old.style || {};
  const oldFont = (n) => (n ? OLD_SERIFS[n] || OLD_SANS[n] || 'arimo' : '');
  st.template = OLD_TEMPLATES[old.template] || 'classic';
  st.personal = { ...st.personal, ...(old.personal || {}) };
  st.photo = old.photo || '';
  st.showPhoto = old.showPhoto !== false;
  st.gdpr = { ...st.gdpr, ...(old.gdpr || {}) };
  // v1/v2 had a single serif/sans switch
  if (old.font === 'serif') st.design.font = 'libertinus';
  st.design.font = oldFont(style.bodyFont) || st.design.font;
  st.design.headFont = oldFont(style.headFont) === st.design.font ? '' : oldFont(style.headFont);
  st.design.photoSide = style.photoSide === 'left' || style.photoSide === 'right' ? style.photoSide : '';
  // the side column stays on the side it was on
  st.design.sideLeft = st.template === 'twocol' && (style.side || (old.template === 'professional' ? 'right' : 'left')) === 'left';
  for (const key of ['name', 'heading', 'title']) {
    const o = (style.text && style.text[key]) || {};
    const t = st.design.text[key];
    if (o.weight) t.b = o.weight >= 600;
    if (typeof o.italic === 'boolean') t.i = o.italic;
    if (o.upper) t.u = true;
  }

  const byKind = Object.fromEntries(st.sections.map((s) => [s.kind, s]));
  byKind.summary.text = old.summary || '';
  byKind.interests.text = old.interests || '';
  for (const k of ['experience', 'education', 'courses', 'skills', 'languages']) {
    byKind[k].items = (Array.isArray(old[k]) ? old[k] : []).map((it) => ({ ...newItem(k), ...it, id: it.id || uid() }));
  }
  if (filled(old.traits)) {
    const items = old.traits.split(/[,\n]/).map((t) => t.trim()).filter(Boolean).map((name) => ({ ...newItem('list'), name }));
    byKind.traits = newSection('list', { title: 'Cechy charakteru', col: 'side', items });
  }
  const order = style.order;
  if (order && Array.isArray(order.main) && Array.isArray(order.side)) {
    order.side.forEach((k) => { if (byKind[k]) byKind[k].col = 'side'; });
    order.main.forEach((k) => { if (byKind[k]) byKind[k].col = 'main'; });
    const wanted = ['contact', ...order.main, ...order.side];
    st.sections = Object.keys(byKind)
      .sort((a, b) => (wanted.indexOf(a) + 100) % 100 - ((wanted.indexOf(b) + 100) % 100))
      .map((k) => byKind[k]);
  } else if (byKind.traits) {
    st.sections.splice(st.sections.length - 1, 0, byKind.traits);
  }
  return st;
}

// Fill in anything missing, so the rest of the app can trust the shape of the data.
function normalize(s) {
  const base = emptyState();
  const st = { ...base, ...s, v: VERSION };
  st.template = tplById(s.template).id;
  st.personal = { ...base.personal, ...(s.personal || {}) };
  st.gdpr = { ...base.gdpr, ...(s.gdpr || {}) };
  st.design = { ...base.design, ...(s.design || {}) };
  st.design.text = { ...base.design.text, ...((s.design || {}).text || {}) };
  if (!fontById(st.design.font)) st.design.font = '';
  if (!fontById(st.design.headFont)) st.design.headFont = '';
  st.layout = s.layout && typeof s.layout === 'object' ? s.layout : {};
  Object.values(st.layout).forEach((l) => { l.blocks = l.blocks || {}; });
  st.sections = (Array.isArray(s.sections) ? s.sections : base.sections)
    .filter((x) => x && KINDS[x.kind])
    .map((x) => ({ ...newSection(x.kind), ...x, id: x.id || uid() }));
  if (!st.sections.some((x) => x.kind === 'contact')) st.sections.unshift(newSection('contact'));
  return st;
}
