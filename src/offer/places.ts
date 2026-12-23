/** Les étapes où j'ai appris, puis pratiqué, dans l'ordre où j'y suis entré. */
export const PLACES = [
  { id: 'bts', name: 'BTS SIO', when: '2019 – 2021', job: false },
  { id: 'entreprise', name: 'Com & Company', when: '2020 – 2024', job: true },
  { id: 'iut', name: 'IUT Lyon 1', when: '2021 – 2022', job: false },
  { id: 'ynov', name: 'Ynov', when: '2022 – 2024', job: false },
  { id: 'lycee', name: 'Lycée', when: '2024 – 2026', job: true },
  { id: 'creations', name: 'Mes créations', when: '2026', job: false },
] as const;

export type PlaceId = (typeof PLACES)[number]['id'];
