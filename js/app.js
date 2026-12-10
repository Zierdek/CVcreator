(() => {
  'use strict';

  const STORAGE_KEY = 'kreator-cv:v1';
  const VERSION = 3;

  const ACCENTS = [
    ['#1f3a5f', 'granatowy'],
    ['#2b59c3', 'niebieski'],
    ['#0f6e6e', 'morski'],
    ['#2f6b4f', 'butelkowa zieleń'],
    ['#8a2a3b', 'bordowy'],
    ['#c0583a', 'terakota'],
    ['#6a4c93', 'śliwkowy'],
    ['#3d4451', 'grafitowy'],
  ];

  // Typefaces the CV can use; spec is the family parameter of the Google Fonts css2 API.
  const FONTS = [
    ['Inter', 'sans', 'Inter:ital,wght@0,300..800;1,300..800'],
    ['Manrope', 'sans', 'Manrope:wght@300..800'],
    ['DM Sans', 'sans', 'DM+Sans:ital,wght@0,300..800;1,300..800'],
    ['IBM Plex Sans', 'sans', 'IBM+Plex+Sans:ital,wght@0,300;0,400;0,500;0,600;0,700;1,300;1,400;1,500;1,600;1,700'],
    ['Source Sans 3', 'sans', 'Source+Sans+3:ital,wght@0,300..800;1,300..800'],
    ['Work Sans', 'sans', 'Work+Sans:ital,wght@0,300..800;1,300..800'],
    ['Lato', 'sans', 'Lato:ital,wght@0,300;0,400;0,700;1,300;1,400;1,700'],
    ['Montserrat', 'sans', 'Montserrat:ital,wght@0,300..800;1,300..800'],
    ['Poppins', 'sans', 'Poppins:ital,wght@0,300;0,400;0,500;0,600;0,700;0,800;1,300;1,400;1,500;1,600;1,700;1,800'],
    ['Barlow', 'sans', 'Barlow:ital,wght@0,300;0,400;0,500;0,600;0,700;0,800;1,300;1,400;1,500;1,600;1,700;1,800'],
    ['Source Serif 4', 'serif', 'Source+Serif+4:ital,wght@0,300..800;1,300..800'],
    ['Lora', 'serif', 'Lora:ital,wght@0,400..700;1,400..700'],
    ['Merriweather', 'serif', 'Merriweather:ital,wght@0,300;0,400;0,700;1,300;1,400;1,700'],
    ['EB Garamond', 'serif', 'EB+Garamond:ital,wght@0,400..800;1,400..800'],
    ['Cormorant Garamond', 'serif', 'Cormorant+Garamond:ital,wght@0,300..700;1,300..700'],
    ['Playfair Display', 'serif', 'Playfair+Display:ital,wght@0,400..800;1,400..800'],
    ['Fraunces', 'serif', 'Fraunces:ital,wght@0,300..800;1,300..800'],
    ['DM Serif Display', 'serif', 'DM+Serif+Display:ital@0;1'],
  ].map(([name, kind, spec]) => ({
    name,
    kind,
    spec,
    stack: `'${name}', ${kind === 'serif' ? 'Georgia, serif' : 'Arial, sans-serif'}`,
  }));
  const fontByName = (name) => FONTS.find((f) => f.name === name);

  // layout: single = one column; sidebar = full-height side column; split = header on top, then two columns
  // accent: the template's own colour; fonts: [headings, text]
  // side / photo / align: the template's default placement; a missing key means the option does not apply
  const TEMPLATES = [
    { id: 'classic', name: 'Klasyczny', desc: 'Szeryfowe nagłówki, podwójna linia, ponadczasowy', layout: 'single', accent: '#1f3a5f', fonts: ['Source Serif 4', 'Source Sans 3'], photo: 'right', align: 'left' },
    { id: 'modern', name: 'Nowoczesny', desc: 'Jasna kolumna boczna, wyraziste imię i nazwisko', layout: 'sidebar', accent: '#2b59c3', fonts: ['Manrope', 'Manrope'], side: 'left' },
    { id: 'minimal', name: 'Minimalistyczny', desc: 'Dużo powietrza, cienkie linie, etykiety po lewej', layout: 'single', accent: '#3d4451', fonts: ['Inter', 'Inter'], photo: 'right', align: 'left' },
    { id: 'professional', name: 'Profesjonalny', desc: 'Dwie kolumny, panel z umiejętnościami', layout: 'split', accent: '#0f6e6e', fonts: ['IBM Plex Sans', 'IBM Plex Sans'], side: 'right', photo: 'left', align: 'left' },
    { id: 'executive', name: 'Biznesowy', desc: 'Ciemna kolumna boczna, klasyczna antykwa', layout: 'sidebar', accent: '#1f3a5f', fonts: ['Playfair Display', 'Source Sans 3'], side: 'left' },
    { id: 'creative', name: 'Kreatywny', desc: 'Kolorowy, skośny baner i umiejętności jako etykiety', layout: 'single', accent: '#c0583a', fonts: ['Poppins', 'Poppins'], photo: 'left', align: 'left' },
    { id: 'elegant', name: 'Elegancki', desc: 'Wyśrodkowany, szlachetna szeryfowa typografia', layout: 'single', accent: '#8b6f4e', fonts: ['Cormorant Garamond', 'Montserrat'], photo: 'left', align: 'center' },
    { id: 'editorial', name: 'Redakcyjny', desc: 'Jak strona magazynu: duże nazwisko, numerowane sekcje', layout: 'single', accent: '#b3362b', fonts: ['DM Serif Display', 'DM Sans'], photo: 'right', align: 'left' },
    { id: 'timeline', name: 'Oś czasu', desc: 'Daty po lewej, doświadczenie na osi czasu', layout: 'single', accent: '#0f6e6e', fonts: ['DM Sans', 'DM Sans'], photo: 'left', align: 'left' },
    { id: 'compact', name: 'Kompaktowy', desc: 'Gęsty układ, dużo treści na jednej stronie', layout: 'split', accent: '#2f6b4f', fonts: ['Barlow', 'Barlow'], side: 'left', photo: 'left' },
    { id: 'geo', name: 'Geometryczny', desc: 'Zdjęcie na tle koła, kolorowe narożniki', layout: 'split', accent: '#3b5bdb', fonts: ['DM Sans', 'DM Sans'], side: 'left', summaryInSide: true, summaryTitle: 'Profil osobisty' },
    { id: 'ats', name: 'Prosty (ATS)', desc: 'Sam tekst, bez zdjęcia i grafik', layout: 'single', accent: '#111111', fonts: ['Source Sans 3', 'Source Sans 3'], align: 'left', noPhoto: true },
  ];
  const tplById = (id) => TEMPLATES.find((t) => t.id === id) || TEMPLATES[0];

  // Text the user can restyle in the "Wygląd" tab: weight, italics and (where it makes sense) capitals.
  const TEXT_TARGETS = [
    { key: 'name', label: 'Imię i nazwisko', sel: 'h1 .fn, h1 .ln', upper: true },
    { key: 'role', label: 'Tytuł zawodowy', sel: '.role', upper: true },
    { key: 'heading', label: 'Nagłówki sekcji', sel: '.cv-section h2', upper: true },
    { key: 'title', label: 'Stanowiska i szkoły', sel: '.entry h3', upper: false },
  ];
  const WEIGHTS = [
    [300, 'Lekka'],
    [400, 'Normalna'],
    [700, 'Gruba'],
  ];

  const SECTION_TITLES = {
    summary: 'Podsumowanie',
    experience: 'Doświadczenie zawodowe',
    education: 'Wykształcenie',
    courses: 'Kursy i certyfikaty',
    skills: 'Umiejętności',
    languages: 'Języki obce',
    traits: 'Cechy charakteru',
    interests: 'Zainteresowania',
  };
  const MAIN_KEYS = ['summary', 'experience', 'education', 'courses'];
  const SIDE_KEYS = ['skills', 'languages', 'traits', 'interests'];
  const sectionTitle = (tpl, key) => (key === 'summary' && tpl.summaryTitle) || SECTION_TITLES[key];

  const LANGUAGE_LEVELS = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2', 'podstawowy', 'komunikatywny', 'biegły', 'ojczysty'];

  const DEFAULT_GDPR =
    'Wyrażam zgodę na przetwarzanie moich danych osobowych dla potrzeb niezbędnych do realizacji ' +
    'procesu rekrutacji zgodnie z Rozporządzeniem Parlamentu Europejskiego i Rady (UE) 2016/679 ' +
    'z dnia 27 kwietnia 2016 r. w sprawie ochrony osób fizycznych w związku z przetwarzaniem danych ' +
    'osobowych i w sprawie swobodnego przepływu takich danych oraz uchylenia dyrektywy 95/46/WE (RODO).';

  // Repeatable sections: the form and the data model are both driven by this schema.
  const LIST_SECTIONS = [
    {
      key: 'experience',
      title: 'Doświadczenie zawodowe',
      add: 'Dodaj stanowisko',
      itemTitle: (it) => [it.position, it.company].filter(Boolean).join(' · ') || 'Nowe stanowisko',
      fields: [
        { k: 'position', label: 'Stanowisko' },
        { k: 'company', label: 'Firma' },
        { k: 'location', label: 'Miejscowość' },
        { k: 'start', label: 'Od', type: 'month' },
        { k: 'end', label: 'Do', type: 'month' },
        { k: 'current', label: 'Pracuję tu obecnie', type: 'checkbox' },
        { k: 'description', label: 'Obowiązki i osiągnięcia (każda linia to osobny punkt)', type: 'textarea', full: true },
      ],
    },
    {
      key: 'education',
      title: 'Wykształcenie',
      add: 'Dodaj szkołę',
      itemTitle: (it) => [it.school, it.field].filter(Boolean).join(' · ') || 'Nowa szkoła',
      fields: [
        { k: 'school', label: 'Uczelnia / szkoła', full: true },
        { k: 'field', label: 'Kierunek' },
        { k: 'degree', label: 'Stopień / tytuł' },
        { k: 'start', label: 'Od', type: 'month' },
        { k: 'end', label: 'Do', type: 'month' },
        { k: 'current', label: 'W trakcie', type: 'checkbox' },
        { k: 'description', label: 'Dodatkowe informacje', type: 'textarea', full: true },
      ],
    },
    {
      key: 'skills',
      title: 'Umiejętności',
      add: 'Dodaj umiejętność',
      compact: true,
      itemTitle: (it) => it.name || 'Nowa umiejętność',
      fields: [
        { k: 'name', label: 'Umiejętność' },
        { k: 'level', label: 'Poziom', type: 'level' },
      ],
    },
    {
      key: 'languages',
      title: 'Języki obce',
      add: 'Dodaj język',
      compact: true,
      itemTitle: (it) => it.name || 'Nowy język',
      fields: [
        { k: 'name', label: 'Język' },
        { k: 'level', label: 'Poziom', type: 'select', options: LANGUAGE_LEVELS },
      ],
    },
    {
      key: 'courses',
      title: 'Kursy i certyfikaty',
      add: 'Dodaj kurs',
      itemTitle: (it) => it.name || 'Nowy kurs',
      fields: [
        { k: 'name', label: 'Nazwa', full: true },
        { k: 'issuer', label: 'Organizator' },
        { k: 'date', label: 'Data', type: 'month' },
      ],
    },
  ];

  const PERSONAL_FIELDS = [
    { k: 'firstName', label: 'Imię' },
    { k: 'lastName', label: 'Nazwisko' },
    { k: 'title', label: 'Stanowisko / tytuł zawodowy', full: true },
    { k: 'email', label: 'E-mail', type: 'email' },
    { k: 'phone', label: 'Telefon', type: 'tel' },
    { k: 'location', label: 'Miejscowość' },
    { k: 'birthDate', label: 'Data urodzenia (opcjonalnie)' },
    { k: 'linkedin', label: 'LinkedIn' },
    { k: 'website', label: 'Strona / portfolio' },
  ];

  const CONTENT_KEYS = ['personal', 'photo', 'summary', 'experience', 'education', 'skills', 'languages', 'courses', 'traits', 'interests'];

  const uid = () => Math.random().toString(36).slice(2, 10);

  // Design choices on top of the template. Empty / missing values mean "as the template has it".
  const defaultStyle = () => ({
    headFont: '',
    bodyFont: '',
    text: Object.fromEntries(TEXT_TARGETS.map((t) => [t.key, {}])),
    side: '',
    align: '',
    photoSide: '',
    photoShape: '',
    order: null,
  });

  const emptyState = () => ({
    v: VERSION,
    template: 'classic',
    accent: '',
    style: defaultStyle(),
    personal: Object.fromEntries(PERSONAL_FIELDS.map((f) => [f.k, ''])),
    photo: '',
    showPhoto: true,
    summary: '',
    experience: [],
    education: [],
    skills: [],
    languages: [],
    courses: [],
    traits: '',
    interests: '',
    gdpr: { enabled: true, text: DEFAULT_GDPR },
  });

  const sampleState = () => ({
    ...emptyState(),
    personal: {
      firstName: 'Anna',
      lastName: 'Kowalska',
      title: 'Specjalistka ds. marketingu internetowego',
      email: 'anna.kowalska@example.com',
      phone: '+48 600 100 200',
      location: 'Kraków',
      birthDate: '',
      linkedin: 'linkedin.com/in/anna-kowalska',
      website: '',
    },
    summary:
      'Specjalistka ds. marketingu z 6-letnim doświadczeniem w prowadzeniu kampanii online dla marek ' +
      'e-commerce. Łączę analityczne podejście z kreatywnością: planuję strategie, mierzę wyniki ' +
      'i optymalizuję budżety reklamowe.',
    experience: [
      {
        id: uid(), position: 'Starsza specjalistka ds. marketingu', company: 'Sklep Przykładowy Sp. z o.o.',
        location: 'Kraków', start: '2021-03', end: '', current: true,
        description:
          'Prowadzenie kampanii Google Ads i Meta Ads z miesięcznym budżetem 120 tys. zł\n' +
          'Zwiększenie przychodu z kanałów płatnych o 38% r/r',
      },
      {
        id: uid(), position: 'Specjalistka ds. social media', company: 'Agencja Kreatywna Studio',
        location: 'Katowice', start: '2018-07', end: '2021-02', current: false,
        description:
          'Tworzenie strategii komunikacji dla 10 klientów z branży FMCG\n' +
          'Przygotowywanie miesięcznych raportów efektywności',
      },
    ],
    education: [
      {
        id: uid(), school: 'Uniwersytet Ekonomiczny w Krakowie', field: 'Marketing i komunikacja rynkowa',
        degree: 'magister', start: '2016-10', end: '2018-06', current: false, description: '',
      },
    ],
    skills: [
      { id: uid(), name: 'Google Ads', level: 5 },
      { id: uid(), name: 'Google Analytics 4', level: 4 },
      { id: uid(), name: 'Meta Ads', level: 4 },
      { id: uid(), name: 'Copywriting', level: 3 },
    ],
    languages: [
      { id: uid(), name: 'angielski', level: 'C1' },
      { id: uid(), name: 'niemiecki', level: 'B1' },
    ],
    courses: [
      { id: uid(), name: 'Certyfikat Google Ads – sieć wyszukiwania', issuer: 'Google', date: '2023-05' },
    ],
    traits: 'komunikatywność, sumienność, kreatywność',
    interests: 'fotografia, wspinaczka, podróże rowerowe',
  });

  // ---------- state & persistence ----------

  let state = load();

  function load() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? migrate(JSON.parse(raw)) : emptyState();
    } catch {
      return emptyState();
    }
  }

  function migrate(saved) {
    const base = emptyState();
    if (saved.template && !TEMPLATES.some((t) => t.id === saved.template)) delete saved.template;
    if (!saved.v) {
      // v1 defaults become "follow the template"
      if (saved.font === 'sans') saved.font = 'auto';
      if (saved.accent === '#2563eb') saved.accent = '';
    }
    if (!saved.v || saved.v < 3) {
      // v2 had one font switch for the whole CV
      const font = { sans: 'Inter', serif: 'Lora' }[saved.font] || '';
      saved.style = { headFont: font, bodyFont: font };
      delete saved.font;
    }
    return {
      ...base,
      ...saved,
      v: VERSION,
      personal: { ...base.personal, ...(saved.personal || {}) },
      gdpr: { ...base.gdpr, ...(saved.gdpr || {}) },
      style: normalizeStyle(saved.style),
    };
  }

  function normalizeStyle(s) {
    const src = s && typeof s === 'object' ? s : {};
    const out = { ...defaultStyle(), ...src, text: {} };
    TEXT_TARGETS.forEach((t) => {
      out.text[t.key] = { ...((src.text && src.text[t.key]) || {}) };
    });
    if (!fontByName(out.headFont)) out.headFont = '';
    if (!fontByName(out.bodyFont)) out.bodyFont = '';
    return out;
  }

  let saveTimer = null;
  function save() {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(saveNow, 250);
  }

  function saveNow() {
    clearTimeout(saveTimer);
    saveTimer = null;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      toast('Nie udało się zapisać danych w przeglądarce (zbyt duże zdjęcie?).');
    }
  }

  // ---------- helpers ----------

  const $ = (sel, root = document) => root.querySelector(sel);

  function esc(s) {
    return String(s ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function fmtMonth(v) {
    if (!v) return '';
    const m = /^(\d{4})-(\d{2})$/.exec(v);
    return m ? `${m[2]}.${m[1]}` : v;
  }

  function period(it) {
    const start = fmtMonth(it.start);
    const end = it.current ? 'obecnie' : fmtMonth(it.end);
    if (start && end) return `${start} – ${end}`;
    return start || end;
  }

  function lines(text) {
    return String(text || '')
      .split('\n')
      .map((l) => l.replace(/^\s*[-•*]\s*/, '').trim())
      .filter(Boolean);
  }

  function setPath(path, value) {
    const keys = path.split('.');
    const last = keys.pop();
    const target = keys.reduce((o, k) => o[k], state);
    target[last] = value;
  }

  const pad2 = (n) => String(n).padStart(2, '0');

  function plural(n, one, few, many) {
    if (n === 1) return one;
    const d = n % 10;
    const dd = n % 100;
    return d >= 2 && d <= 4 && (dd < 12 || dd > 14) ? few : many;
  }

  let toastTimer = null;
  function toast(msg) {
    const el = $('#toast');
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('show'), 3200);
  }

  // ---------- fonts ----------

  // Stylesheets are requested once per family; the font files themselves only download when used.
  const requestedFonts = new Set();
  function ensureFonts(names) {
    const todo = [...new Set(names)].filter((n) => n && fontByName(n) && !requestedFonts.has(n));
    if (!todo.length) return;
    todo.forEach((n) => requestedFonts.add(n));
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href =
      'https://fonts.googleapis.com/css2?' + todo.map((n) => `family=${fontByName(n).spec}`).join('&') + '&display=swap';
    document.head.appendChild(link);
  }

  // ---------- editor (form) ----------

  function fieldHtml(f, path, value) {
    const id = 'f-' + path.replace(/\./g, '-');
    const cls = 'field' + (f.full || f.type === 'textarea' ? ' full' : '') + (f.type === 'checkbox' ? ' check' : '');
    if (f.type === 'checkbox') {
      return `<label class="${cls}"><input type="checkbox" data-path="${path}" ${value ? 'checked' : ''}> <span>${esc(f.label)}</span></label>`;
    }
    let input;
    if (f.type === 'textarea') {
      input = `<textarea id="${id}" data-path="${path}" rows="${f.rows || 4}">${esc(value)}</textarea>`;
    } else if (f.type === 'select') {
      input = `<select id="${id}" data-path="${path}">${['', ...f.options]
        .map((o) => `<option value="${esc(o)}" ${o === value ? 'selected' : ''}>${o ? esc(o) : '—'}</option>`)
        .join('')}</select>`;
    } else if (f.type === 'level') {
      const v = Number(value) || 0;
      input = `<select id="${id}" data-path="${path}" data-type="number">${[0, 1, 2, 3, 4, 5]
        .map((n) => `<option value="${n}" ${n === v ? 'selected' : ''}>${n ? '●'.repeat(n) + '○'.repeat(5 - n) : 'bez oceny'}</option>`)
        .join('')}</select>`;
    } else {
      const type = f.type || 'text';
      const extra = type === 'month' ? ' placeholder="RRRR-MM"' : '';
      input = `<input id="${id}" type="${type}" data-path="${path}" value="${esc(value)}"${extra}>`;
    }
    return `<div class="${cls}"><label for="${id}">${esc(f.label)}</label>${input}</div>`;
  }

  function sectionHead(n, title, extra = '') {
    return `<span class="num">${pad2(n)}</span><span class="ttl">${esc(title)}</span>${extra}`;
  }

  function renderEditor() {
    const openPanels = new Set(
      [...document.querySelectorAll('#editor details.panel')].filter((d) => d.open).map((d) => d.dataset.panel)
    );
    const isOpen = (k, dflt) => (openPanels.size ? openPanels.has(k) : dflt);
    let n = 0;
    const panel = (key, title, body, { open = true, count = 0 } = {}) => `
      <details class="panel" ${isOpen(key, open) ? 'open' : ''} data-panel="${key}">
        <summary>${sectionHead(++n, title, count ? `<span class="count">${count}</span>` : '')}<span class="pm" aria-hidden="true"></span></summary>
        <div class="panel-body">${body}</div>
      </details>`;

    const p = state.personal;
    const photo = `
      <div class="photo-row full">
        <div class="photo-thumb">${state.photo ? `<img src="${state.photo}" alt="">` : '<span>brak<br>zdjęcia</span>'}</div>
        <div class="photo-actions">
          <label class="btn small">
            ${state.photo ? 'Zmień zdjęcie' : 'Dodaj zdjęcie'}
            <input type="file" accept="image/*" id="photo-input" hidden>
          </label>
          ${state.photo ? '<button type="button" class="link-btn" data-action="remove-photo">Usuń</button>' : ''}
          <label class="check inline"><input type="checkbox" data-path="showPhoto" ${state.showPhoto ? 'checked' : ''}> <span>Pokaż w CV</span></label>
        </div>
      </div>`;
    const personal =
      `<div class="grid">${photo}${PERSONAL_FIELDS.map((f) => fieldHtml(f, `personal.${f.k}`, p[f.k])).join('')}</div>`;

    const summary = `<div class="grid">${fieldHtml(
      { k: 'summary', label: 'Kilka zdań o sobie: kim jesteś, co potrafisz, czego szukasz', type: 'textarea', rows: 5 },
      'summary',
      state.summary
    )}</div>`;

    const lists = LIST_SECTIONS.map((sec) => {
      const items = state[sec.key];
      const body =
        items
          .map(
            (it, i) => `
          <div class="item ${sec.compact ? 'compact' : ''}" data-section="${sec.key}" data-index="${i}">
            <div class="item-head">
              <strong>${esc(sec.itemTitle(it))}</strong>
              <div class="item-actions">
                <button type="button" class="icon" data-action="up" title="Przesuń w górę" aria-label="Przesuń w górę" ${i === 0 ? 'disabled' : ''}>↑</button>
                <button type="button" class="icon" data-action="down" title="Przesuń w dół" aria-label="Przesuń w dół" ${i === items.length - 1 ? 'disabled' : ''}>↓</button>
                <button type="button" class="icon danger" data-action="remove" title="Usuń" aria-label="Usuń">✕</button>
              </div>
            </div>
            <div class="grid">${sec.fields.map((f) => fieldHtml(f, `${sec.key}.${i}.${f.k}`, it[f.k])).join('')}</div>
          </div>`
          )
          .join('') +
        `<button type="button" class="add-link" data-action="add" data-section="${sec.key}">+ ${esc(sec.add)}</button>`;
      return [sec.key, sec.title, body, { count: items.length }];
    });

    const traits = `<div class="grid">${fieldHtml(
      { label: 'Cechy charakteru (oddziel przecinkami)', type: 'textarea', rows: 2 },
      'traits',
      state.traits
    )}</div>`;

    const interests = `<div class="grid">${fieldHtml(
      { label: 'Zainteresowania (oddziel przecinkami)', type: 'textarea', rows: 2 },
      'interests',
      state.interests
    )}</div>`;

    const gdpr = `<div class="grid">
      <label class="field check full"><input type="checkbox" data-path="gdpr.enabled" ${state.gdpr.enabled ? 'checked' : ''}> <span>Dołącz klauzulę na dole CV</span></label>
      ${fieldHtml({ label: 'Treść klauzuli', type: 'textarea', rows: 5 }, 'gdpr.text', state.gdpr.text)}
      <div class="full"><button type="button" class="link-btn" data-action="reset-gdpr">Przywróć domyślną treść</button></div>
    </div>`;

    // panels are numbered in the order they are rendered here
    $('#editor').innerHTML = [
      ['personal', 'Dane osobowe', personal],
      ['summary', 'Podsumowanie zawodowe', summary],
      ...lists,
      ['traits', 'Cechy charakteru', traits],
      ['interests', 'Zainteresowania', interests],
      ['gdpr', 'Klauzula RODO', gdpr, { open: false }],
    ]
      .map((args) => panel(...args))
      .join('');

    $('#photo-input').addEventListener('change', onPhoto);
  }

  function newItem(sectionKey) {
    const sec = LIST_SECTIONS.find((s) => s.key === sectionKey);
    const it = { id: uid() };
    sec.fields.forEach((f) => {
      it[f.k] = f.type === 'checkbox' ? false : f.type === 'level' ? 0 : '';
    });
    return it;
  }

  function onEditorInput(e) {
    const el = e.target;
    const path = el.dataset.path;
    if (!path) return;
    let value = el.type === 'checkbox' ? el.checked : el.value;
    if (el.dataset.type === 'number') value = Number(value);
    setPath(path, value);

    // "current" disables the end date field
    if (path.endsWith('.current')) {
      const endInput = document.querySelector(`[data-path="${path.replace(/current$/, 'end')}"]`);
      if (endInput) endInput.disabled = value;
    }
    // keep the item header in sync with its fields
    const item = el.closest('.item');
    if (item) {
      const sec = LIST_SECTIONS.find((s) => s.key === item.dataset.section);
      item.querySelector('.item-head strong').textContent = sec.itemTitle(state[sec.key][item.dataset.index]);
    }
    renderPreview();
    save();
  }

  function onEditorClick(e) {
    const btn = e.target.closest('[data-action]');
    if (!btn) return;
    const action = btn.dataset.action;
    const item = btn.closest('.item');
    const sectionKey = btn.dataset.section || item?.dataset.section;
    const list = sectionKey ? state[sectionKey] : null;
    const i = item ? Number(item.dataset.index) : -1;

    switch (action) {
      case 'add':
        list.push(newItem(sectionKey));
        break;
      case 'remove':
        list.splice(i, 1);
        break;
      case 'up':
        if (i > 0) [list[i - 1], list[i]] = [list[i], list[i - 1]];
        break;
      case 'down':
        if (i < list.length - 1) [list[i + 1], list[i]] = [list[i], list[i + 1]];
        break;
      case 'remove-photo':
        state.photo = '';
        break;
      case 'reset-gdpr':
        state.gdpr.text = DEFAULT_GDPR;
        break;
      default:
        return;
    }
    renderAll();
    save();

    if (action === 'add') {
      const items = document.querySelectorAll(`.item[data-section="${sectionKey}"]`);
      const last = items[items.length - 1];
      last?.querySelector('input, textarea, select')?.focus();
    }
  }

  function onPhoto(e) {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      toast('Wybierz plik graficzny (JPG, PNG, WebP).');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        // crop to a centered square and downscale so it fits comfortably in localStorage
        const size = Math.min(img.width, img.height);
        const out = Math.min(480, size);
        const canvas = document.createElement('canvas');
        canvas.width = canvas.height = out;
        const ctx = canvas.getContext('2d');
        ctx.fillStyle = '#fff';
        ctx.fillRect(0, 0, out, out);
        ctx.drawImage(img, (img.width - size) / 2, (img.height - size) / 2, size, size, 0, 0, out, out);
        state.photo = canvas.toDataURL('image/jpeg', 0.86);
        state.showPhoto = true;
        renderAll();
        save();
      };
      img.onerror = () => toast('Nie udało się wczytać tego zdjęcia.');
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  }

  // ---------- CV preview ----------

  const ICONS = {
    email: '<svg viewBox="0 0 24 24"><path d="M3 5h18v14H3z" fill="none" stroke="currentColor" stroke-width="2"/><path d="m3 6 9 7 9-7" fill="none" stroke="currentColor" stroke-width="2"/></svg>',
    phone: '<svg viewBox="0 0 24 24"><path d="M5 3h4l2 5-2.5 1.5a11 11 0 0 0 6 6L16 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 5a2 2 0 0 1 2-2z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg>',
    location: '<svg viewBox="0 0 24 24"><path d="M12 22s7-6.5 7-12a7 7 0 0 0-14 0c0 5.5 7 12 7 12z" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="12" cy="10" r="2.5" fill="none" stroke="currentColor" stroke-width="2"/></svg>',
    birthDate: '<svg viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="16" rx="2" fill="none" stroke="currentColor" stroke-width="2"/><path d="M3 10h18M8 3v4M16 3v4" stroke="currentColor" stroke-width="2"/></svg>',
    linkedin: '<svg viewBox="0 0 24 24"><rect x="3" y="3" width="18" height="18" rx="3" fill="none" stroke="currentColor" stroke-width="2"/><path d="M8 10v7M8 7v.01M12 17v-4a2 2 0 0 1 4 0v4M12 10v7" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
    website: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="2"/><path d="M3 12h18M12 3c3 3.5 3 14.5 0 18M12 3c-3 3.5-3 14.5 0 18" fill="none" stroke="currentColor" stroke-width="2"/></svg>',
  };

  function contacts() {
    const p = state.personal;
    return ['email', 'phone', 'location', 'birthDate', 'linkedin', 'website']
      .filter((k) => p[k] && p[k].trim())
      .map((k) => `<li class="c-${k}"><span class="ico">${ICONS[k]}</span><span>${esc(p[k])}</span></li>`)
      .join('');
  }

  function sectionBlock(title, inner, cls = '') {
    if (!inner) return '';
    return `<section class="cv-section ${cls}"><h2>${esc(title)}</h2><div class="sec-body">${inner}</div></section>`;
  }

  function bullets(text) {
    const ls = lines(text);
    if (!ls.length) return '';
    if (ls.length === 1) return `<p class="desc">${esc(ls[0])}</p>`;
    return `<ul class="desc">${ls.map((l) => `<li>${esc(l)}</li>`).join('')}</ul>`;
  }

  const entries = (list, map) => list.map(map).filter(Boolean).join('');

  function experienceHtml() {
    return entries(state.experience, (it) => {
      if (!it.position && !it.company && !it.description) return '';
      const sub =
        (it.company ? `<span class="org">${esc(it.company)}</span>` : '') +
        (it.location ? `<span class="place">${esc(it.location)}</span>` : '');
      return `<div class="entry">
        <div class="entry-head"><h3>${esc(it.position)}</h3><span class="when">${esc(period(it))}</span></div>
        ${sub ? `<div class="sub">${sub}</div>` : ''}
        ${bullets(it.description)}
      </div>`;
    });
  }

  function educationHtml() {
    return entries(state.education, (it) => {
      if (!it.school && !it.field) return '';
      const head = [it.field, it.degree].filter(Boolean).map(esc).join(', ');
      return `<div class="entry">
        <div class="entry-head"><h3>${head || esc(it.school)}</h3><span class="when">${esc(period(it))}</span></div>
        ${head && it.school ? `<div class="sub"><span class="org">${esc(it.school)}</span></div>` : ''}
        ${bullets(it.description)}
      </div>`;
    });
  }

  function coursesHtml() {
    return entries(state.courses, (it) => {
      if (!it.name) return '';
      return `<div class="entry small">
        <div class="entry-head"><h3>${esc(it.name)}</h3><span class="when">${esc(fmtMonth(it.date))}</span></div>
        ${it.issuer ? `<div class="sub"><span class="org">${esc(it.issuer)}</span></div>` : ''}
      </div>`;
    });
  }

  function skillsHtml() {
    const items = state.skills.filter((s) => s.name && s.name.trim());
    if (!items.length) return '';
    return `<ul class="skills">${items
      .map(
        (s) => `<li><span class="skill-name">${esc(s.name)}</span>${
          s.level
            ? `<span class="dots" aria-label="poziom ${s.level} z 5">${[1, 2, 3, 4, 5]
                .map((n) => `<i class="${n <= s.level ? 'on' : ''}"></i>`)
                .join('')}</span>`
            : ''
        }</li>`
      )
      .join('')}</ul>`;
  }

  function languagesHtml() {
    const items = state.languages.filter((l) => l.name && l.name.trim());
    if (!items.length) return '';
    return `<ul class="langs">${items
      .map((l) => `<li><span>${esc(l.name)}</span>${l.level ? `<span class="lvl">${esc(l.level)}</span>` : ''}</li>`)
      .join('')}</ul>`;
  }

  function traitsHtml() {
    const items = String(state.traits || '')
      .split(/[,\n]/)
      .map((t) => t.trim())
      .filter(Boolean);
    return items.length ? `<ul class="traits">${items.map((t) => `<li>${esc(t)}</li>`).join('')}</ul>` : '';
  }

  function interestsHtml() {
    const t = state.interests.trim();
    return t ? `<p>${esc(t)}</p>` : '';
  }

  function summaryHtml() {
    const ls = lines(state.summary);
    return ls.length ? ls.map((l) => `<p>${esc(l)}</p>`).join('') : '';
  }

  const SECTION_HTML = {
    summary: summaryHtml,
    experience: experienceHtml,
    education: educationHtml,
    courses: coursesHtml,
    skills: skillsHtml,
    languages: languagesHtml,
    traits: traitsHtml,
    interests: interestsHtml,
  };

  function defaultOrder(tpl) {
    return tpl.summaryInSide
      ? { main: MAIN_KEYS.slice(1), side: ['summary', ...SIDE_KEYS] }
      : { main: [...MAIN_KEYS], side: [...SIDE_KEYS] };
  }

  // The user's section order, repaired if sections were added or renamed since it was saved.
  function sectionOrder(tpl, style = state.style) {
    const dflt = defaultOrder(tpl);
    const saved = style.order;
    if (!saved) return dflt;
    const seen = new Set();
    const clean = (list) =>
      (Array.isArray(list) ? list : []).filter((k) => SECTION_TITLES[k] && !seen.has(k) && seen.add(k));
    const o = { main: clean(saved.main), side: clean(saved.side) };
    ['main', 'side'].forEach((g) => dflt[g].forEach((k) => seen.has(k) || o[g].push(k)));
    return o;
  }

  function cvMarkup(tpl, style) {
    const p = state.personal;
    const fn = p.firstName.trim() ? `<span class="fn">${esc(p.firstName.trim())}</span>` : '';
    const ln = p.lastName.trim() ? `<span class="ln">${esc(p.lastName.trim())}</span>` : '';
    const name = fn || ln ? [fn, ln].filter(Boolean).join(' ') : '<span class="fn">Imię</span> <span class="ln">i nazwisko</span>';
    const photo = state.photo && state.showPhoto ? `<img class="photo" src="${state.photo}" alt="">` : '';
    const who = `<div class="who"><h1>${name}</h1>${p.title ? `<div class="role">${esc(p.title)}</div>` : ''}</div>`;
    const contactList = contacts();
    const contactsUl = contactList ? `<ul class="contacts">${contactList}</ul>` : '';
    const gdpr = state.gdpr.enabled && state.gdpr.text.trim() ? `<footer class="gdpr">${esc(state.gdpr.text)}</footer>` : '';

    const order = sectionOrder(tpl, style);
    const blocks = (keys) => keys.map((k) => sectionBlock(sectionTitle(tpl, k), SECTION_HTML[k](), k)).join('');
    const main = blocks(order.main);
    const side = blocks(order.side);

    if (tpl.layout === 'sidebar') {
      return `
        <aside class="cv-side">
          ${photo}
          ${contactList ? `<section class="cv-section contact"><h2>Kontakt</h2>${contactsUl}</section>` : ''}
          ${side}
        </aside>
        <div class="cv-main">
          <header class="cv-header">${who}</header>
          ${main}
          ${gdpr}
        </div>`;
    }
    const top = `<div class="cv-top"><header class="cv-header">${photo}${who}</header>${contactsUl}</div>`;
    if (tpl.layout === 'split') {
      return `
        ${top}
        <div class="cv-split">
          <div class="cv-main">${main}</div>
          <aside class="cv-side">${side}</aside>
        </div>
        ${gdpr}`;
    }
    return `
      ${top}
      <div class="cv-body">
        ${main}
        <div class="cv-cols">${side}</div>
      </div>
      ${gdpr}`;
  }

  const TEXT_ATTRS = TEXT_TARGETS.flatMap((t) => ['w', 'i', 'u'].map((x) => `data-${t.key}-${x}`));

  // Render the CV into `el`. With plain: true the user's design choices are left out (used to read template defaults).
  function applyCv(el, tplId, { plain = false } = {}) {
    const tpl = tplById(tplId);
    const st = plain ? defaultStyle() : state.style;

    const cls = ['cv', `tpl-${tpl.id}`, `layout-${tpl.layout}`];
    if (tpl.side) cls.push(`side-${st.side || tpl.side}`);
    const align = tpl.align ? st.align || tpl.align : '';
    if (align && align !== tpl.align) cls.push(`align-${align}`);
    if (tpl.photo && align !== 'center' && st.photoSide && st.photoSide !== tpl.photo) cls.push(`photo-${st.photoSide}`);
    el.className = cls.join(' ');

    const css = el.style;
    css.setProperty('--accent', state.accent || tpl.accent);
    const head = fontByName(st.headFont);
    const body = fontByName(st.bodyFont);
    if (head) css.setProperty('--f-head', head.stack);
    else css.removeProperty('--f-head');
    if (body) css.setProperty('--f-body', body.stack);
    else css.removeProperty('--f-body');

    TEXT_ATTRS.forEach((a) => el.removeAttribute(a));
    TEXT_TARGETS.forEach((t) => {
      const o = st.text[t.key] || {};
      if (o.weight) {
        el.setAttribute(`data-${t.key}-w`, '');
        css.setProperty(`--o-${t.key}-w`, o.weight);
      } else {
        css.removeProperty(`--o-${t.key}-w`);
      }
      if (typeof o.italic === 'boolean') el.setAttribute(`data-${t.key}-i`, o.italic ? '1' : '0');
      if (t.upper && typeof o.upper === 'boolean') el.setAttribute(`data-${t.key}-u`, o.upper ? '1' : '0');
    });
    if (st.photoShape && !tpl.noPhoto) el.setAttribute('data-photo-shape', st.photoShape);
    else el.removeAttribute('data-photo-shape');

    if (!plain) ensureFonts([...tpl.fonts, st.headFont, st.bodyFont]);
    el.innerHTML = cvMarkup(tpl, st);
  }

  function renderPreview() {
    applyCv($('#cv'), state.template);
    fitPreview();
  }

  // ---------- template defaults (read from an off-screen render) ----------

  const weightBucket = (w) => (w <= 350 ? 300 : w < 600 ? 400 : 700);
  const shapeOf = (r) => (r.endsWith('%') && parseFloat(r) >= 50 ? 'circle' : parseFloat(r) === 0 ? 'square' : 'rounded');

  const defaultsCache = {};
  function templateDefaults(tplId) {
    if (defaultsCache[tplId]) return defaultsCache[tplId];
    const host = $('#probe');
    host.innerHTML = '<article class="cv"></article>';
    const el = host.firstElementChild;
    const real = state;
    state = galleryState();
    try {
      applyCv(el, tplId, { plain: true });
    } finally {
      state = real;
    }
    // one value if every matching element agrees, otherwise 'mixed'
    const agree = (nodes, read) => {
      const vals = [...new Set(nodes.map((n) => read(getComputedStyle(n))))];
      return vals.length === 1 ? vals[0] : 'mixed';
    };
    const text = {};
    TEXT_TARGETS.forEach((t) => {
      const nodes = [...el.querySelectorAll(t.sel)];
      text[t.key] = {
        weight: agree(nodes, (c) => weightBucket(Number(c.fontWeight))),
        italic: agree(nodes, (c) => c.fontStyle === 'italic'),
        upper: agree(nodes, (c) => c.textTransform === 'uppercase'),
      };
    });
    const photo = el.querySelector('.photo');
    const res = { text, photoShape: photo ? shapeOf(getComputedStyle(photo).borderTopLeftRadius) : 'circle' };
    host.innerHTML = '';
    defaultsCache[tplId] = res;
    return res;
  }

  // ---------- design tab ----------

  function swatchesHtml() {
    const tplAccent = tplById(state.template).accent;
    const custom = state.accent && !ACCENTS.some(([c]) => c === state.accent);
    return (
      `<div class="swatches">` +
      `<button type="button" class="swatch auto ${state.accent ? '' : 'active'}" style="--c:${tplAccent}" data-color="" title="Kolor szablonu" aria-label="Kolor szablonu"></button>` +
      ACCENTS.map(
        ([c, label]) =>
          `<button type="button" class="swatch ${c === state.accent ? 'active' : ''}" style="--c:${c}" data-color="${c}" title="${label}" aria-label="Kolor ${label}"></button>`
      ).join('') +
      `<label class="swatch custom ${custom ? 'active' : ''}" style="--c:${custom ? state.accent : 'transparent'}" title="Własny kolor">
        <input type="color" id="accent-custom" value="${state.accent || tplAccent}" aria-label="Własny kolor">
      </label></div>`
    );
  }

  function fontPicker(slot, label) {
    const tpl = tplById(state.template);
    const tplFont = tpl.fonts[slot === 'head' ? 0 : 1];
    const chosen = state.style[slot + 'Font'];
    const shown = chosen || tplFont;
    const face = (name) => `font-family:${esc(fontByName(name).stack)}`;
    const option = (value, name, note = '') =>
      `<button type="button" class="font-opt" role="option" aria-selected="${value === chosen}" data-font-slot="${slot}" data-font="${esc(value)}">
        <span class="font-face" style="${face(name)}">${esc(name)}</span>${note ? `<span class="font-note">${note}</span>` : ''}
      </button>`;
    const group = (kind, title) =>
      `<div class="font-group">${title}</div>` +
      FONTS.filter((f) => f.kind === kind)
        .map((f) => option(f.name, f.name))
        .join('');
    return `<details class="font-pick" data-slot="${slot}">
      <summary aria-label="${esc(label)}: ${esc(shown)}">
        <span class="font-face" style="${face(shown)}">${esc(shown)}</span>
        ${chosen ? '' : '<span class="font-note">z szablonu</span>'}
      </summary>
      <div class="font-list" role="listbox" aria-label="${esc(label)}">
        ${option('', tplFont, 'z szablonu')}
        ${group('sans', 'Bezszeryfowe')}
        ${group('serif', 'Szeryfowe')}
      </div>
    </details>`;
  }

  function choiceRow(label, opt, current, choices, { disabled = false, note = '' } = {}) {
    return `<div class="d-row">
      <span class="d-label">${esc(label)}</span>
      <div class="d-ctrl">
        <div class="seg" role="group" aria-label="${esc(label)}">${choices
          .map(
            ([v, l]) =>
              `<button type="button" data-opt="${opt}" data-value="${v}" aria-pressed="${v === current}" ${disabled ? 'disabled' : ''}>${l}</button>`
          )
          .join('')}</div>
        ${note ? `<span class="d-hint">${note}</span>` : ''}
      </div>
    </div>`;
  }

  function renderDesign() {
    const pane = $('#design');
    if (pane.hidden) return;
    const tpl = tplById(state.template);
    const st = state.style;
    const def = templateDefaults(tpl.id);
    let n = 0;
    const sec = (title, body, extra = '') =>
      `<section class="d-sec"><h3 class="sec-title">${sectionHead(++n, title)}</h3>${extra}${body}</section>`;

    const template = `<div class="d-tpl">
        <div><strong>${esc(tpl.name)}</strong><span>${esc(tpl.desc)}</span></div>
        <button type="button" class="btn small" data-design="open-gallery">Zmień szablon</button>
      </div>`;

    const fonts =
      `<div class="d-row"><span class="d-label">Nagłówki</span><div class="d-ctrl">${fontPicker('head', 'Czcionka nagłówków')}</div></div>` +
      `<div class="d-row"><span class="d-label">Tekst</span><div class="d-ctrl">${fontPicker('body', 'Czcionka tekstu')}</div></div>`;

    const pressed = (v) => (v === 'mixed' ? 'mixed' : String(v === true));
    const textRows = TEXT_TARGETS.map((t) => {
      const d = def.text[t.key];
      const o = st.text[t.key] || {};
      const w = o.weight || d.weight;
      const it = typeof o.italic === 'boolean' ? o.italic : d.italic;
      const up = typeof o.upper === 'boolean' ? o.upper : d.upper;
      return `<div class="d-row">
        <span class="d-label">${esc(t.label)}</span>
        <div class="d-ctrl">
          <div class="seg" role="group" aria-label="Grubość: ${esc(t.label)}">${WEIGHTS.map(
            ([v, l]) =>
              `<button type="button" data-text="${t.key}" data-prop="weight" data-value="${v}" aria-pressed="${w === v}" style="font-weight:${v}">${l}</button>`
          ).join('')}</div>
          <button type="button" class="tog tog-i" data-text="${t.key}" data-prop="italic" aria-pressed="${pressed(it)}" title="Kursywa" aria-label="Kursywa: ${esc(t.label)}">I</button>
          ${
            t.upper
              ? `<button type="button" class="tog tog-u" data-text="${t.key}" data-prop="upper" aria-pressed="${pressed(up)}" title="Wielkie litery" aria-label="Wielkie litery: ${esc(t.label)}">AA</button>`
              : ''
          }
        </div>
      </div>`;
    }).join('');

    const layoutRows = [];
    if (tpl.side) {
      layoutRows.push(choiceRow('Kolumna boczna', 'side', st.side || tpl.side, [['left', 'Po lewej'], ['right', 'Po prawej']]));
    }
    const align = st.align || tpl.align;
    if (tpl.align) {
      layoutRows.push(choiceRow('Nagłówek', 'align', align, [['left', 'Do lewej'], ['center', 'Wyśrodkowany']]));
    }
    if (tpl.photo) {
      layoutRows.push(
        choiceRow('Zdjęcie', 'photoSide', align === 'center' ? '' : st.photoSide || tpl.photo, [['left', 'Po lewej'], ['right', 'Po prawej']], {
          disabled: align === 'center',
          note: align === 'center' ? 'nad imieniem' : '',
        })
      );
    }
    if (!tpl.noPhoto) {
      layoutRows.push(
        choiceRow('Kształt zdjęcia', 'photoShape', st.photoShape || def.photoShape, [['circle', 'Koło'], ['rounded', 'Zaokrąglone'], ['square', 'Kwadrat']])
      );
    }

    const order = sectionOrder(tpl);
    const names = tpl.layout === 'single' ? ['Główna część', 'Na dole strony'] : ['Kolumna główna', 'Kolumna boczna'];
    const orderGroup = (g, idx) => {
      const list = order[g];
      const other = names[1 - idx];
      const rows = list.length
        ? list
            .map(
              (k, i) => `<li>
            <span>${esc(sectionTitle(tpl, k))}</span>
            <span class="order-actions">
              <button type="button" class="icon" data-order="up" data-key="${k}" ${i === 0 ? 'disabled' : ''} title="Wyżej" aria-label="${esc(sectionTitle(tpl, k))}: wyżej">↑</button>
              <button type="button" class="icon" data-order="down" data-key="${k}" ${i === list.length - 1 ? 'disabled' : ''} title="Niżej" aria-label="${esc(sectionTitle(tpl, k))}: niżej">↓</button>
              <button type="button" class="icon" data-order="move" data-key="${k}" title="Przenieś: ${esc(other)}" aria-label="${esc(sectionTitle(tpl, k))}: przenieś do „${esc(other)}”">⇄</button>
            </span>
          </li>`
            )
            .join('')
        : '<li class="empty">pusto</li>';
      return `<div class="order-group"><div class="order-head">${names[idx]}</div><ol class="order-list">${rows}</ol></div>`;
    };
    const orderNote =
      tpl.layout === 'sidebar' ? '<p class="d-note">Zdjęcie i kontakt zostają na górze kolumny bocznej.</p>' : '';

    const customised = state.accent || JSON.stringify(st) !== JSON.stringify(defaultStyle());

    pane.innerHTML =
      sec('Szablon', template) +
      sec('Kolor', swatchesHtml()) +
      sec('Czcionki', fonts) +
      sec('Styl tekstu', textRows) +
      (layoutRows.length ? sec('Układ', layoutRows.join('')) : '') +
      sec('Kolejność sekcji', `<div class="order">${orderGroup('main', 0)}${orderGroup('side', 1)}</div>`, orderNote) +
      `<div class="d-foot"><button type="button" class="link-btn" data-design="reset" ${customised ? '' : 'disabled'}>Przywróć ustawienia szablonu</button></div>`;
  }

  function onDesignClick(e) {
    const b = e.target.closest('button');
    if (!b || b.disabled) return;
    const tpl = tplById(state.template);
    const st = state.style;
    const d = b.dataset;

    if (d.design === 'open-gallery') {
      openGallery();
      return;
    }
    if (d.design === 'reset') {
      state.style = defaultStyle();
      state.accent = '';
    } else if ('color' in d) {
      state.accent = d.color;
    } else if (d.fontSlot) {
      st[d.fontSlot + 'Font'] = d.font;
    } else if (d.text) {
      // store a choice only while it differs from the template, so switching templates keeps their character
      const def = templateDefaults(tpl.id).text[d.text];
      const o = st.text[d.text];
      if (d.prop === 'weight') {
        const v = Number(d.value);
        if (v === def.weight) delete o.weight;
        else o.weight = v;
      } else {
        const cur = typeof o[d.prop] === 'boolean' ? o[d.prop] : def[d.prop];
        const next = cur !== true;
        if (next === def[d.prop]) delete o[d.prop];
        else o[d.prop] = next;
      }
    } else if (d.opt) {
      const dflt = {
        side: tpl.side,
        align: tpl.align,
        photoSide: tpl.photo,
        photoShape: templateDefaults(tpl.id).photoShape,
      }[d.opt];
      st[d.opt] = d.value === dflt ? '' : d.value;
    } else if (d.order) {
      const o = sectionOrder(tpl);
      const g = o.main.includes(d.key) ? 'main' : 'side';
      const list = o[g];
      const i = list.indexOf(d.key);
      if (d.order === 'up' && i > 0) [list[i - 1], list[i]] = [list[i], list[i - 1]];
      else if (d.order === 'down' && i < list.length - 1) [list[i + 1], list[i]] = [list[i], list[i + 1]];
      else if (d.order === 'move') {
        list.splice(i, 1);
        o[g === 'main' ? 'side' : 'main'].push(d.key);
      }
      st.order = JSON.stringify(o) === JSON.stringify(defaultOrder(tpl)) ? null : o;
    } else {
      return;
    }
    const focusKey = focusSignature(b);
    renderDesign();
    renderPreview();
    save();
    restoreFocus(focusKey);
  }

  // keep keyboard focus on the "same" button after the panel is re-rendered
  function focusSignature(b) {
    if (b.dataset.fontSlot) return `[data-slot="${b.dataset.fontSlot}"] summary`;
    const attrs = ['data-design', 'data-color', 'data-text', 'data-prop', 'data-value', 'data-opt', 'data-order', 'data-key'];
    return attrs
      .filter((a) => b.hasAttribute(a) && !(a === 'data-value' && b.hasAttribute('data-order')))
      .map((a) => `[${a}="${CSS.escape(b.getAttribute(a))}"]`)
      .join('');
  }

  function restoreFocus(sel) {
    if (!sel) return;
    const el = $(`#design ${sel}`);
    if (el && !el.disabled) el.focus({ preventScroll: true });
  }

  function showTab(name) {
    const design = name === 'design';
    $('#tab-content').setAttribute('aria-selected', String(!design));
    $('#tab-design').setAttribute('aria-selected', String(design));
    $('#editor').hidden = design;
    $('#design').hidden = !design;
    if (design) {
      ensureFonts(FONTS.map((f) => f.name));
      renderDesign();
    }
    $('.editor').scrollTop = 0;
  }

  // ---------- template gallery ----------

  const PLACEHOLDER_PHOTO =
    'data:image/svg+xml,' +
    encodeURIComponent(
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1">' +
        '<stop offset="0" stop-color="#eef0f4"/><stop offset="1" stop-color="#d6dbe3"/></linearGradient></defs>' +
        '<rect width="100" height="100" fill="url(#g)"/><circle cx="50" cy="40" r="17" fill="#b3bbc7"/>' +
        '<path d="M16 100c2-21 16-33 34-33s32 12 34 33z" fill="#b3bbc7"/></svg>'
    );

  const filled = (v) => String(v ?? '').trim() !== '';
  const listFilled = (list) =>
    list.some((it) => Object.entries(it).some(([k, v]) => k !== 'id' && typeof v === 'string' && filled(v)));

  // The user's data with sample content in every empty section.
  function galleryState() {
    const sample = sampleState();
    const r = state;
    const pick = (key) => (listFilled(r[key]) ? r[key] : sample[key]);
    const anyPersonal = Object.values(r.personal).some(filled);
    return {
      ...r,
      personal: anyPersonal ? r.personal : sample.personal,
      photo: r.photo || PLACEHOLDER_PHOTO,
      showPhoto: r.photo ? r.showPhoto : true,
      summary: filled(r.summary) ? r.summary : sample.summary,
      experience: pick('experience'),
      education: pick('education'),
      skills: pick('skills'),
      languages: pick('languages'),
      courses: pick('courses'),
      traits: filled(r.traits) ? r.traits : sample.traits,
      interests: filled(r.interests) ? r.interests : sample.interests,
    };
  }

  function openGallery() {
    const grid = $('#gallery-grid');
    grid.innerHTML = TEMPLATES.map(
      (t, i) => `
      <button type="button" class="tpl-card ${t.id === state.template ? 'active' : ''}" data-tpl="${t.id}">
        <div class="tpl-thumb"><article class="cv"></article></div>
        <div class="tpl-meta"><span class="tpl-num">${pad2(i + 1)}</span><strong>${esc(t.name)}</strong><span class="tpl-desc">${esc(t.desc)}</span></div>
      </button>`
    ).join('');
    const real = state;
    state = galleryState();
    try {
      grid.querySelectorAll('.tpl-card').forEach((card) => applyCv(card.querySelector('.cv'), card.dataset.tpl));
    } finally {
      state = real;
    }
    $('#gallery').showModal();
    grid.querySelector('.tpl-card.active')?.focus();
  }

  function chooseTemplate(id) {
    state.template = id;
    renderDesign();
    renderPreview();
    save();
    $('#gallery').close();
  }

  // Scale the A4 page so it fits the width of the preview pane.
  function fitPreview() {
    const pane = $('#preview-pane');
    const scaler = $('#preview-scale');
    const cv = $('#cv');
    const available = pane.clientWidth - 64;
    const natural = cv.offsetWidth;
    if (!natural || available <= 0) return;
    const scale = Math.min(1, available / natural);
    cv.style.transform = `scale(${scale})`;
    scaler.style.height = `${cv.offsetHeight * scale}px`;
    scaler.style.width = `${natural * scale}px`;
    updatePageInfo();
  }

  const PAGE_PX = (297 * 96) / 25.4;
  const pageCount = () => Math.max(1, Math.ceil(($('#cv').offsetHeight - 2) / PAGE_PX));

  function updatePageInfo() {
    const n = pageCount();
    $('#page-info').textContent = `A4 · ${n} ${plural(n, 'strona', 'strony', 'stron')}`;
  }

  // Stretch the CV to a whole number of A4 pages so backgrounds (e.g. the sidebar) reach the bottom of the last page.
  function padToFullPages() {
    const cv = $('#cv');
    cv.style.minHeight = '';
    cv.style.minHeight = `calc(${pageCount() * 297}mm - 1mm)`;
  }

  function renderAll() {
    renderEditor();
    renderDesign();
    syncDisabled();
    renderPreview();
  }

  function syncDisabled() {
    document.querySelectorAll('[data-path$=".current"]').forEach((cb) => {
      const end = document.querySelector(`[data-path="${cb.dataset.path.replace(/current$/, 'end')}"]`);
      if (end) end.disabled = cb.checked;
    });
  }

  async function downloadPdf() {
    const p = state.personal;
    const name = [p.firstName, p.lastName].filter(Boolean).join(' ');
    const prevTitle = document.title;
    document.title = name ? `CV - ${name}` : 'CV';
    toast('W oknie drukowania wybierz „Zapisz jako PDF”.');
    if (document.fonts && document.fonts.ready) await document.fonts.ready;
    // allow the toast to paint before the blocking print dialog opens
    setTimeout(() => {
      window.print();
      document.title = prevTitle;
    }, 50);
  }

  const keepDesign = (next) => ({ ...next, template: state.template, accent: state.accent, style: state.style });

  function bind() {
    const editor = $('#editor');
    editor.addEventListener('input', onEditorInput);
    editor.addEventListener('change', (e) => {
      // checkboxes and selects only fire "change" in some browsers
      if (e.target.matches('input[type="checkbox"], select')) onEditorInput(e);
    });
    editor.addEventListener('click', onEditorClick);

    const design = $('#design');
    design.addEventListener('click', onDesignClick);
    // custom colour: update the CV live while dragging, refresh the swatches when the picker closes
    design.addEventListener('input', (e) => {
      if (e.target.id !== 'accent-custom') return;
      state.accent = e.target.value;
      renderPreview();
      save();
    });
    design.addEventListener('change', (e) => {
      if (e.target.id === 'accent-custom') renderDesign();
    });

    // font pickers: one open at a time, closed by a click elsewhere or Escape
    document.addEventListener('click', (e) => {
      document.querySelectorAll('.font-pick[open]').forEach((d) => {
        if (!d.contains(e.target)) d.open = false;
      });
    });
    document.addEventListener('keydown', (e) => {
      if (e.key !== 'Escape') return;
      const open = $('.font-pick[open]');
      if (open) {
        open.open = false;
        open.querySelector('summary').focus();
      }
    });

    document.querySelectorAll('.editor-tabs [role="tab"]').forEach((b) =>
      b.addEventListener('click', () => showTab(b.dataset.tab))
    );

    $('#btn-templates').addEventListener('click', openGallery);
    $('#gallery-grid').addEventListener('click', (e) => {
      const card = e.target.closest('[data-tpl]');
      if (card) chooseTemplate(card.dataset.tpl);
    });
    $('#gallery').addEventListener('click', (e) => {
      if (e.target.id === 'gallery' || e.target.closest('[data-close]')) $('#gallery').close();
    });

    $('#btn-pdf').addEventListener('click', downloadPdf);
    $('#btn-sample').addEventListener('click', () => {
      if (hasContent() && !confirm('Zastąpić obecne dane przykładowym CV?')) return;
      state = keepDesign(sampleState());
      renderAll();
      save();
    });
    $('#btn-reset').addEventListener('click', () => {
      if (!confirm('Usunąć wszystkie wpisane dane? Ustawienia wyglądu zostaną.')) return;
      state = keepDesign(emptyState());
      renderAll();
      save();
    });

    document.querySelectorAll('.mobile-tabs button').forEach((b) =>
      b.addEventListener('click', () => {
        document.querySelectorAll('.mobile-tabs button').forEach((x) => x.classList.toggle('active', x === b));
        $('.layout').dataset.view = b.dataset.view;
        fitPreview();
      })
    );

    // don't lose the last keystrokes when the tab is closed or reloaded
    window.addEventListener('pagehide', () => {
      if (saveTimer) saveNow();
    });
    window.addEventListener('resize', fitPreview);
    window.addEventListener('beforeprint', padToFullPages);
    window.addEventListener('afterprint', () => {
      $('#cv').style.minHeight = '';
    });
    // web fonts change the length of the text: re-measure when they arrive
    if (document.fonts) {
      document.fonts.addEventListener('loadingdone', fitPreview);
      document.fonts.ready.then(fitPreview);
    }
  }

  function hasContent() {
    const e = emptyState();
    return CONTENT_KEYS.some((k) => JSON.stringify(state[k]) !== JSON.stringify(e[k]));
  }

  bind();
  renderAll();
})();
