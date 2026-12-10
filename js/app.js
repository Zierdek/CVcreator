(() => {
  'use strict';

  const STORAGE_KEY = 'kreator-cv:v1';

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

  // layout: single = one column; sidebar = full-height side column; split = header on top, then two columns
  // accent: the template's own colour, used until the user picks one
  const TEMPLATES = [
    { id: 'classic', name: 'Klasyczny', desc: 'Szeryfowe nagłówki, podwójna linia, ponadczasowy', layout: 'single', accent: '#1f3a5f' },
    { id: 'modern', name: 'Nowoczesny', desc: 'Jasna kolumna boczna, wyraziste imię i nazwisko', layout: 'sidebar', accent: '#2b59c3' },
    { id: 'minimal', name: 'Minimalistyczny', desc: 'Dużo powietrza, cienkie linie, etykiety po lewej', layout: 'single', accent: '#3d4451' },
    { id: 'professional', name: 'Profesjonalny', desc: 'Dwie kolumny, panel z umiejętnościami', layout: 'split', accent: '#0f6e6e' },
    { id: 'executive', name: 'Biznesowy', desc: 'Ciemna kolumna boczna, klasyczna antykwa', layout: 'sidebar', accent: '#1f3a5f' },
    { id: 'creative', name: 'Kreatywny', desc: 'Kolorowy, skośny baner i umiejętności jako etykiety', layout: 'single', accent: '#c0583a' },
    { id: 'elegant', name: 'Elegancki', desc: 'Wyśrodkowany, szlachetna szeryfowa typografia', layout: 'single', accent: '#8b6f4e' },
    { id: 'editorial', name: 'Redakcyjny', desc: 'Jak strona magazynu: duże nazwisko, numerowane sekcje', layout: 'single', accent: '#b3362b' },
    { id: 'timeline', name: 'Oś czasu', desc: 'Daty po lewej, doświadczenie na osi czasu', layout: 'single', accent: '#0f6e6e' },
    { id: 'compact', name: 'Kompaktowy', desc: 'Gęsty układ, dużo treści na jednej stronie', layout: 'split', accent: '#2f6b4f' },
    { id: 'geo', name: 'Geometryczny', desc: 'Zdjęcie na tle koła, kolorowe narożniki', layout: 'split', summaryInSide: true, accent: '#3b5bdb' },
    { id: 'ats', name: 'Prosty (ATS)', desc: 'Sam tekst, bez zdjęcia i grafik', layout: 'single', accent: '#111111' },
  ];
  const tplById = (id) => TEMPLATES.find((t) => t.id === id) || TEMPLATES[0];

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

  const uid = () => Math.random().toString(36).slice(2, 10);

  const emptyState = () => ({
    template: 'classic',
    v: 2,
    font: 'auto',
    accent: '',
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
    template: 'modern',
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
      if (!raw) return emptyState();
      const base = emptyState();
      const saved = JSON.parse(raw);
      if (saved.template && !TEMPLATES.some((t) => t.id === saved.template)) delete saved.template;
      if (!saved.v) {
        // v1 defaults become "follow the template"
        if (saved.font === 'sans') saved.font = 'auto';
        if (saved.accent === '#2563eb') saved.accent = '';
        saved.v = 2;
      }
      return {
        ...base,
        ...saved,
        personal: { ...base.personal, ...(saved.personal || {}) },
        gdpr: { ...base.gdpr, ...(saved.gdpr || {}) },
      };
    } catch {
      return emptyState();
    }
  }

  let saveTimer = null;
  function save() {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(() => {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      } catch {
        toast('Nie udało się zapisać danych w przeglądarce (zbyt duże zdjęcie?).');
      }
    }, 250);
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

  function getPath(path) {
    return path.split('.').reduce((o, k) => (o == null ? o : o[k]), state);
  }

  function setPath(path, value) {
    const keys = path.split('.');
    const last = keys.pop();
    const target = keys.reduce((o, k) => o[k], state);
    target[last] = value;
  }

  let toastTimer = null;
  function toast(msg) {
    const el = $('#toast');
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('show'), 3200);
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

  function panel(title, body, { open = true, key = '' } = {}) {
    return `<details class="panel" ${open ? 'open' : ''} data-panel="${key}">
      <summary>${esc(title)}</summary>
      <div class="panel-body">${body}</div>
    </details>`;
  }

  function renderEditor() {
    const openPanels = new Set(
      [...document.querySelectorAll('#editor details.panel')].filter((d) => d.open).map((d) => d.dataset.panel)
    );
    const isOpen = (k, dflt) => (openPanels.size ? openPanels.has(k) : dflt);

    const p = state.personal;
    const photo = `
      <div class="photo-row full">
        <div class="photo-thumb">${state.photo ? `<img src="${state.photo}" alt="">` : '<span>Brak zdjęcia</span>'}</div>
        <div class="photo-actions">
          <label class="btn small">
            ${state.photo ? 'Zmień zdjęcie' : 'Dodaj zdjęcie'}
            <input type="file" accept="image/*" id="photo-input" hidden>
          </label>
          ${state.photo ? '<button type="button" class="btn small ghost" data-action="remove-photo">Usuń</button>' : ''}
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
                <button type="button" class="icon" data-action="up" title="Przesuń w górę" ${i === 0 ? 'disabled' : ''}>↑</button>
                <button type="button" class="icon" data-action="down" title="Przesuń w dół" ${i === items.length - 1 ? 'disabled' : ''}>↓</button>
                <button type="button" class="icon danger" data-action="remove" title="Usuń">✕</button>
              </div>
            </div>
            <div class="grid">${sec.fields.map((f) => fieldHtml(f, `${sec.key}.${i}.${f.k}`, it[f.k])).join('')}</div>
          </div>`
          )
          .join('') +
        `<button type="button" class="btn add" data-action="add" data-section="${sec.key}">+ ${esc(sec.add)}</button>`;
      return panel(`${sec.title}${items.length ? ` (${items.length})` : ''}`, body, {
        key: sec.key,
        open: isOpen(sec.key, true),
      });
    }).join('');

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
      <div class="full"><button type="button" class="btn small ghost" data-action="reset-gdpr">Przywróć domyślną treść</button></div>
    </div>`;

    $('#editor').innerHTML =
      panel('Dane osobowe', personal, { key: 'personal', open: isOpen('personal', true) }) +
      panel('Podsumowanie zawodowe', summary, { key: 'summary', open: isOpen('summary', true) }) +
      lists +
      panel('Cechy charakteru', traits, { key: 'traits', open: isOpen('traits', true) }) +
      panel('Zainteresowania', interests, { key: 'interests', open: isOpen('interests', true) }) +
      panel('Klauzula RODO', gdpr, { key: 'gdpr', open: isOpen('gdpr', false) });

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

  function entries(list, map) {
    const html = list.map(map).filter(Boolean).join('');
    return html || '';
  }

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

  function cvMarkup(tplId) {
    const tpl = tplById(tplId);
    const p = state.personal;
    const fn = p.firstName.trim() ? `<span class="fn">${esc(p.firstName.trim())}</span>` : '';
    const ln = p.lastName.trim() ? `<span class="ln">${esc(p.lastName.trim())}</span>` : '';
    const name = fn || ln ? [fn, ln].filter(Boolean).join(' ') : '<span class="fn">Imię</span> <span class="ln">i nazwisko</span>';
    const photo = state.photo && state.showPhoto ? `<img class="photo" src="${state.photo}" alt="">` : '';
    const who = `<div class="who"><h1>${name}</h1>${p.title ? `<div class="role">${esc(p.title)}</div>` : ''}</div>`;
    const contactList = contacts();
    const contactsUl = contactList ? `<ul class="contacts">${contactList}</ul>` : '';
    const gdpr = state.gdpr.enabled && state.gdpr.text.trim() ? `<footer class="gdpr">${esc(state.gdpr.text)}</footer>` : '';

    const summary = sectionBlock(tpl.summaryInSide ? 'Profil osobisty' : 'Podsumowanie', summaryHtml(), 'summary');
    const main =
      (tpl.summaryInSide ? '' : summary) +
      sectionBlock('Doświadczenie zawodowe', experienceHtml(), 'experience') +
      sectionBlock('Wykształcenie', educationHtml(), 'education') +
      sectionBlock('Kursy i certyfikaty', coursesHtml(), 'courses');
    const side =
      (tpl.summaryInSide ? summary : '') +
      sectionBlock('Umiejętności', skillsHtml(), 'skills') +
      sectionBlock('Języki obce', languagesHtml(), 'languages') +
      sectionBlock('Cechy charakteru', traitsHtml(), 'traits') +
      sectionBlock('Zainteresowania', interestsHtml(), 'interests');

    if (tpl.layout === 'sidebar') {
      return `
        <aside class="cv-side">
          ${photo}
          ${contactList ? `<section class="cv-section"><h2>Kontakt</h2>${contactsUl}</section>` : ''}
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

  function applyCv(el, tplId) {
    el.className = `cv tpl-${tplId} layout-${tplById(tplId).layout} font-${state.font}`;
    el.style.setProperty('--accent', state.accent || tplById(tplId).accent);
    el.innerHTML = cvMarkup(tplId);
  }

  function renderPreview() {
    applyCv($('#cv'), state.template);
    fitPreview();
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
      (t) => `
      <button type="button" class="tpl-card ${t.id === state.template ? 'active' : ''}" data-tpl="${t.id}">
        <div class="tpl-thumb"><article class="cv"></article></div>
        <div class="tpl-meta"><strong>${esc(t.name)}</strong><span>${esc(t.desc)}</span></div>
      </button>`
    ).join('');
    // thumbnails are rendered from the user's data, with sample content filling every empty section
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
    renderToolbar();
    renderPreview();
    save();
    $('#gallery').close();
  }

  // Scale the A4 page so it fits the width of the preview pane.
  function fitPreview() {
    const pane = $('#preview-pane');
    const scaler = $('#preview-scale');
    const cv = $('#cv');
    const available = pane.clientWidth - 48;
    const natural = cv.offsetWidth;
    if (!natural || available <= 0) return;
    const scale = Math.min(1, available / natural);
    cv.style.transform = `scale(${scale})`;
    scaler.style.height = `${cv.offsetHeight * scale}px`;
    scaler.style.width = `${natural * scale}px`;
  }

  // Stretch the CV to a whole number of A4 pages so backgrounds (e.g. the sidebar) reach the bottom of the last page.
  function padToFullPages() {
    const cv = $('#cv');
    cv.style.minHeight = '';
    const pagePx = (297 * 96) / 25.4;
    const pages = Math.max(1, Math.ceil((cv.offsetHeight - 2) / pagePx));
    cv.style.minHeight = `calc(${pages * 297}mm - 1mm)`;
  }

  // ---------- toolbar ----------

  function renderToolbar() {
    $('#btn-templates-name').textContent = tplById(state.template).name;
    $('#font').value = state.font;
    const tplAccent = tplById(state.template).accent;
    const custom = state.accent && !ACCENTS.some(([c]) => c === state.accent);
    $('#swatches').innerHTML =
      `<button type="button" class="swatch auto ${state.accent ? '' : 'active'}" style="--c:${tplAccent}" data-color="" title="Kolor szablonu" aria-label="Kolor szablonu"></button>` +
      ACCENTS.map(
        ([c, label]) =>
          `<button type="button" class="swatch ${c === state.accent ? 'active' : ''}" style="--c:${c}" data-color="${c}" title="${label}" aria-label="Kolor ${label}"></button>`
      ).join('') +
      `<label class="swatch custom ${custom ? 'active' : ''}" style="--c:${custom ? state.accent : 'transparent'}" title="Własny kolor">
        <input type="color" id="accent-custom" value="${state.accent || tplAccent}" aria-label="Własny kolor">
      </label>`;
  }

  function renderAll() {
    renderToolbar();
    renderEditor();
    syncDisabled();
    renderPreview();
  }

  function syncDisabled() {
    document.querySelectorAll('[data-path$=".current"]').forEach((cb) => {
      const end = document.querySelector(`[data-path="${cb.dataset.path.replace(/current$/, 'end')}"]`);
      if (end) end.disabled = cb.checked;
    });
  }

  function downloadPdf() {
    const p = state.personal;
    const name = [p.firstName, p.lastName].filter(Boolean).join(' ');
    const prevTitle = document.title;
    document.title = name ? `CV - ${name}` : 'CV';
    toast('W oknie drukowania wybierz „Zapisz jako PDF”.');
    // allow the toast to paint before the blocking print dialog opens
    setTimeout(() => {
      window.print();
      document.title = prevTitle;
    }, 50);
  }

  function bind() {
    const editor = $('#editor');
    editor.addEventListener('input', onEditorInput);
    editor.addEventListener('change', (e) => {
      // checkboxes and selects only fire "change" in some browsers
      if (e.target.matches('input[type="checkbox"], select')) onEditorInput(e);
    });
    editor.addEventListener('click', onEditorClick);

    $('#btn-templates').addEventListener('click', openGallery);
    $('#gallery-grid').addEventListener('click', (e) => {
      const card = e.target.closest('[data-tpl]');
      if (card) chooseTemplate(card.dataset.tpl);
    });
    $('#gallery').addEventListener('click', (e) => {
      if (e.target.id === 'gallery' || e.target.closest('[data-close]')) $('#gallery').close();
    });
    $('#font').addEventListener('change', (e) => {
      state.font = e.target.value;
      renderPreview();
      save();
    });
    $('#swatches').addEventListener('click', (e) => {
      const b = e.target.closest('button[data-color]');
      if (!b) return;
      state.accent = b.dataset.color;
      renderToolbar();
      renderPreview();
      save();
    });
    // custom colour: update the CV live while dragging, refresh the swatches when the picker closes
    $('#swatches').addEventListener('input', (e) => {
      if (e.target.id !== 'accent-custom') return;
      state.accent = e.target.value;
      renderPreview();
      save();
    });
    $('#swatches').addEventListener('change', (e) => {
      if (e.target.id === 'accent-custom') renderToolbar();
    });

    $('#btn-pdf').addEventListener('click', downloadPdf);
    $('#btn-sample').addEventListener('click', () => {
      if (hasContent() && !confirm('Zastąpić obecne dane przykładowym CV?')) return;
      state = sampleState();
      renderAll();
      save();
    });
    $('#btn-reset').addEventListener('click', () => {
      if (!confirm('Usunąć wszystkie wpisane dane?')) return;
      state = emptyState();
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

    window.addEventListener('resize', fitPreview);
    window.addEventListener('beforeprint', padToFullPages);
    window.addEventListener('afterprint', () => {
      $('#cv').style.minHeight = '';
    });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(fitPreview);
  }

  function hasContent() {
    const e = emptyState();
    return JSON.stringify({ ...state, template: e.template, font: e.font, accent: e.accent }) !== JSON.stringify(e);
  }

  bind();
  renderAll();
})();
