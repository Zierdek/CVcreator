// Example content. It is only ever drawn as grey placeholder text in the preview
// and in the template thumbnails; the export never receives it.

// Stands for a photo in the thumbnails, nowhere else.
export const SILHOUETTE = `data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="300" height="360" viewBox="0 0 300 360">'
  + '<path fill="#d9dbdd" d="M0 0h300v360H0z"/><path fill="#a9adb2" d="M18 360c4-84 58-122 132-122s128 38 132 122z"/><ellipse cx="150" cy="140" rx="62" ry="74" fill="#a9adb2"/></svg>')}`;

export const SAMPLE = {
  personal: {
    firstName: 'Joanna',
    lastName: 'Wrona',
    title: 'Samodzielna księgowa',
    phone: '+48 600 100 200',
    email: 'joanna.wrona@example.com',
    location: 'Bydgoszcz',
    birthDate: '',
    linkedin: '',
    website: '',
  },
  summary:
    'W księgowości pracuję od 2015 roku: najpierw w hurtowni i biurze rachunkowym, od pięciu lat ' +
    'w firmie produkcyjnej. Samodzielnie zamykam miesiąc i rozliczam VAT. Szukam pracy w Bydgoszczy lub okolicy.',
  experience: [
    {
      position: 'Samodzielna księgowa',
      company: 'Meblarnia Osielsko sp. z o.o.',
      location: 'Osielsko',
      start: '2021-04',
      end: '',
      current: true,
      description: [
        'Prowadzę pełną księgowość spółki zatrudniającej 110 osób, od dekretacji faktur po zamknięcie miesiąca.',
        'Rozliczam VAT, w tym WDT i import usług, i wysyłam JPK_V7.',
        'Przygotowuję zestawienia do sprawozdania finansowego i odpowiadam na pytania biegłego rewidenta.',
        'W 2022 roku przeniosłam rozrachunki z arkuszy do Comarch ERP Optima. Zamknięcie miesiąca zajmuje teraz sześć dni roboczych, wcześniej dziesięć.',
      ].join('\n'),
    },
    {
      position: 'Księgowa',
      company: 'Biuro Rachunkowe Saldo',
      location: 'Bydgoszcz',
      start: '2017-09',
      end: '2021-03',
      current: false,
      description: [
        'Obsługiwałam 23 firmy: głównie księgi przychodów i rozchodów oraz ryczałt, do tego trzy spółki na pełnej księgowości.',
        'Sporządzałam deklaracje VAT, PIT i ZUS, wyjaśniałam sprawy w urzędzie skarbowym.',
      ].join('\n'),
    },
    {
      position: 'Młodsza księgowa',
      company: 'Hurtownia Elektryczna Elmat',
      location: 'Toruń',
      start: '2015-07',
      end: '2017-08',
      current: false,
      description: 'Wprowadzałam faktury kosztowe (około 400 miesięcznie), uzgadniałam salda z dostawcami i pilnowałam terminów płatności.',
    },
  ],
  education: [
    {
      field: 'Finanse i rachunkowość',
      degree: 'studia magisterskie',
      school: 'Uniwersytet Mikołaja Kopernika w Toruniu',
      start: '2013-10',
      end: '2015-06',
      current: false,
      description: '',
    },
    {
      field: 'Ekonomia',
      degree: 'licencjat',
      school: 'Uniwersytet Kazimierza Wielkiego w Bydgoszczy',
      start: '2010-10',
      end: '2013-07',
      current: false,
      description: '',
    },
  ],
  courses: [
    { name: 'VAT w transakcjach zagranicznych', issuer: 'szkolenie dwudniowe', date: '2022-11' },
    { name: 'Kurs „Samodzielny księgowy”', issuer: 'Stowarzyszenie Księgowych w Polsce', date: '2018-05' },
  ],
  skills: [
    { name: 'Comarch ERP Optima, Symfonia, Płatnik' },
    { name: 'Excel: tabele przestawne, wyszukiwanie, proste makra' },
    { name: 'KSeF, JPK, e-Deklaracje' },
    { name: 'Prawo jazdy kat. B' },
  ],
  languages: [
    { name: 'angielski', level: 'B2' },
    { name: 'niemiecki', level: 'A2' },
  ],
  interests: 'Spływy kajakowe, ogródek działkowy, reportaże.',
};
