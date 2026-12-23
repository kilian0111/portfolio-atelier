/** La carte « Où j'ai appris quoi » : un fil par outil, de l'étape où je l'ai appris à la dernière où il a servi. */
import { PLACES } from '../../offer/places.ts';
import { findSkill } from '../../offer/skills.ts';
import type { Level, Skill } from '../../offer/topic.ts';
import { PART_NAMES } from './machine.ts';

type Path = NonNullable<Skill['path']>;

export interface Cell {
  /** Ce que l'outil m'a servi à faire à cette étape. */
  readonly level?: Level;
  readonly wire?: 'start' | 'through' | 'end';
}

export interface Row {
  readonly name: string;
  readonly page?: string;
  readonly cells: readonly Cell[];
}

/** Les parties de la carte : celles de la machine, puis la méthode. */
const GROUPS: Readonly<Record<string, readonly string[]>> = {
  [PART_NAMES.interface]: [
    ...['html-css', 'bootstrap', 'android', 'vue', 'javascript', 'pwa'],
    ...['nuxt', 'react', 'sass', 'accessibilite'],
  ],
  [PART_NAMES.api]: [
    ...['python', 'csharp', 'php', 'java', 'spring', 'hibernate', 'rest'],
    ...['typescript', 'node', 'nestjs', 'koa', 'express', 'symfony', 'websocket', 'swagger'],
  ],
  [PART_NAMES.donnees]: ['sql', 'sql-server', 'postgresql', 'mongodb', 'oracle', 'redis', 'neo4j'],
  [PART_NAMES.livraison]: ['git', 'linux', 'docker', 'ansible', 'cicd', 'prometheus', 'charge', 'terraform'],
  [PART_NAMES.reseau]: [
    ...['virtualisation', 'reseau', 'pare-feu', 'windows-server'],
    ...['supervision', 'sauvegardes', 'security', 'rgpd'],
  ],
  Méthode: ['unit-tests', 'code-review', 'agile', 'uml', 'tdd', 'e2e', 'ia'],
};

const MAP = '/competences';

export function layOutWire(path: Path): Cell[] {
  const levels = PLACES.map(({ id }) => path[id]);
  const first = levels.findIndex(Boolean);
  const last = levels.findLastIndex(Boolean);
  return levels.map((level, index) => {
    const wire = first < last ? wireAt(index, first, last) : undefined;
    return { ...(level && { level }), ...(wire && { wire }) };
  });
}

function wireAt(index: number, first: number, last: number): Cell['wire'] {
  if (index < first || index > last) return undefined;
  if (index === first) return 'start';
  return index === last ? 'end' : 'through';
}

const arrival = ({ cells }: Row) => cells.findIndex(({ level }) => level);
const departure = ({ cells }: Row) => cells.findLastIndex(({ level }) => level);

/** Les premiers appris en haut ; à égalité, celui qui a servi le plus longtemps. */
const byArrival = (a: Row, b: Row) => arrival(a) - arrival(b) || departure(b) - departure(a);

function toRow(id: string): Row {
  const { name, page, path = {} } = findSkill(id);
  return { name, ...(page && page !== MAP && { page }), cells: layOutWire(path) };
}

export const WIRING = Object.entries(GROUPS).map(([title, ids]) => ({
  title,
  rows: ids.map(toRow).toSorted(byArrival),
}));

const rows = WIRING.flatMap((group) => group.rows);

export const TOOL_COUNT = rows.length;

/** Les étapes, et combien d'outils y ont servi. */
export const STAGES = PLACES.map((place, index) => ({
  ...place,
  tools: rows.filter(({ cells }) => cells[index]?.level).length,
}));
