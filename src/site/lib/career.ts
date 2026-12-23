/** Parcours et compétences, partagés par l'accueil et le CV. */
import type { PlaceId } from '../../offer/places.ts';
import { skillNames } from '../../offer/skills.ts';
import type { Level } from '../../offer/topic.ts';

export interface Step {
  readonly when: string;
  readonly what: string;
  readonly where: string;
  /** La même étape, sur la carte des compétences. */
  readonly place?: PlaceId;
  /** Ce que cette étape a ajouté à ce que je sais faire. */
  readonly added?: readonly string[];
  /** Une phrase de plus, quand l'étape a une histoire. */
  readonly note?: string;
}

export interface Job extends Step {
  /** Ce que j'y ai fait, pour le CV. */
  readonly points: readonly string[];
}

const SCHOOL = 'Lycée Ella Fitzgerald, Saint-Romain-en-Gal';

export const TEACHER: Step = {
  when: 'Depuis septembre 2026',
  what: 'Enseignant en BTS SIO et en STMG',
  where: SCHOOL,
};

export const INFRASTRUCTURE: Job = {
  when: '2024 – 2026',
  what: 'Enseignant en BTS SIO, chargé de l’infrastructure',
  where: SCHOOL,
  place: 'lycee',
  added: skillNames(
    'virtualisation',
    'reseau',
    'pare-feu',
    'windows-server',
    'terraform',
    'supervision',
    'rgpd',
  ),
  points: [
    'Six serveurs Proxmox en deux grappes, près de 1 800 réseaux isolés, environ 70 postes, sauvegardes et supervision.',
    'Un métier appris en l’exerçant : réseau, pare-feu, annuaire, certificats, Terraform.',
    'Cours de réseau, de développement, de cybersécurité et de protection des données.',
  ],
};

export const DEVELOPER: Job = {
  when: '2020 – 2024',
  what: 'Développeur web full-stack',
  where: 'Com & Company, groupe Valority, Lyon',
  place: 'entreprise',
  note: 'Un stage fin 2020, un CDD à l’été 2021, puis trois ans d’alternance.',
  added: skillNames(
    'java',
    'spring',
    'hibernate',
    'sql-server',
    'javascript',
    'vue',
    'unit-tests',
    'code-review',
  ),
  points: [
    'Hermès, le logiciel de suivi des clients du groupe : API en Java et Spring, base SQL Server, écrans en Vue.js, dans une équipe de cinq. En un an, 118 tickets terminés, tous relus.',
    'Réécriture d’écrans JavaScript en composants Vue.js, puis passage de Vue 2 à Vue 3.',
    'Conception, seul, d’un système de rappels prévu pour 700 personnes connectées : une requête par minute vers la base, quand le cahier des charges en permettait quinze.',
    'Répartition automatique des contacts entre les agences, diaporamas mensuels, envois sécurisés aux partenaires.',
  ],
};

const CONTEST: Step = {
  when: '2026',
  what: 'CAPET Informatique, sécurité et management des systèmes d’information',
  where: 'Reçu premier au classement national, option réseaux',
  note: 'En 2024, j’avais été refusé à l’oral d’un autre concours.',
};

const MASTER: Step = {
  when: '2022 – 2024',
  what: 'Mastère Expert Développement Web, bac +5',
  where: 'Ynov, Lyon, en alternance',
  place: 'ynov',
  added: skillNames(
    ...['typescript', 'nestjs', 'nuxt', 'react', 'postgresql', 'websocket', 'docker', 'cicd', 'prometheus'],
  ),
};

const DEGREES: readonly Step[] = [
  {
    when: '2021 – 2022',
    what: 'Licence professionnelle DevOps',
    where: 'IUT Lyon 1, en alternance',
    place: 'iut',
  },
  { when: '2019 – 2021', what: 'BTS SIO, option développement', where: SCHOOL, place: 'bts' },
  { when: '2019', what: 'Bac STI2D, mention Très bien', where: 'Lycée Galilée, Vienne' },
];

export const STUDIES: readonly Step[] = [CONTEST, MASTER, ...DEGREES];

/** Tout le parcours, du plus récent au plus ancien. */
export const CAREER: readonly Step[] = [TEACHER, CONTEST, INFRASTRUCTURE, DEVELOPER, MASTER, ...DEGREES];

/** Les compétences du CV, du mieux au moins connu. Ce qui est absent est dit dans l'analyse d'offre. */
export const SKILL_SHEET: readonly { level: Level; title: string; skills: readonly string[] }[] = [
  {
    level: 'work',
    title: 'Pratiqué au travail',
    skills: skillNames(
      ...['java', 'spring', 'hibernate', 'vue', 'javascript', 'html-css', 'bootstrap', 'rest', 'sql-server'],
      ...[
        'unit-tests',
        'git',
        'gitlab',
        'jira',
        'agile',
        'linux',
        'virtualisation',
        'reseau',
        'pare-feu',
        'terraform',
        'rgpd',
      ],
    ),
  },
  {
    level: 'project',
    title: 'Pratiqué en projet',
    skills: skillNames(
      ...[
        'typescript',
        'react',
        'nuxt',
        'node',
        'nestjs',
        'postgresql',
        'mongodb',
        'websocket',
        'docker',
        'cicd',
        'prometheus',
      ],
      ...['charge', 'e2e', 'tdd', 'accessibilite', 'cloudflare', 'ia'],
    ),
  },
  {
    level: 'tried',
    title: 'Essayé',
    skills: skillNames(
      ...['spring-boot', 'express', 'symfony', 'php', 'python', 'csharp', 'android', 'ionic', 'tailwind'],
      ...['mysql', 'oracle', 'redis', 'neo4j', 'ansible', 'maven'],
    ),
  },
];
