/** L'analyse d'une offre, en HTML. Écrit ici pour servir à la page construite d'avance comme au serveur. */
import { escapeHtml } from '../shared/html.ts';
import type { Piece } from './analysis.ts';
import { ANSWERS } from './answers.ts';
import { SKILLS } from './skills.ts';
import { LEVELS, type Level, type Topic } from './topic.ts';

const TITLES: Readonly<Record<Level | 'answer', string>> = {
  work: 'Pratiqué au travail',
  project: 'Pratiqué en projet',
  tried: 'Essayé',
  absent: 'Absent de mon CV',
  answer: 'Le poste',
};

const levelOf = new Map<string, Level>(SKILLS.map(({ id, level }) => [id, level]));

/** Le texte de l'offre, où chaque mot reconnu est entouré. */
export function renderOffer(pieces: readonly Piece[]): string {
  return pieces
    .map(({ text, topic }) => {
      const safe = escapeHtml(text);
      return topic ? `<mark class="${levelOf.get(topic) ?? 'answer'}">${safe}</mark>` : safe;
    })
    .join('');
}

/** Ce que je réponds à chaque mot reconnu, du mieux connu au jamais vu. */
export function renderAnswers(cited: ReadonlySet<string>): string {
  const skills = LEVELS.map((level) =>
    renderGroup(
      level,
      SKILLS.filter((skill) => skill.level === level && cited.has(skill.id)),
    ),
  );
  const answers = renderGroup(
    'answer',
    ANSWERS.filter(({ id }) => cited.has(id)),
  );
  return [...skills, answers].join('');
}

function renderGroup(kind: Level | 'answer', topics: readonly (Topic & { page?: string })[]): string {
  if (topics.length === 0) return '';
  const id = `niveau-${kind}`;
  return `<section class="${kind}" aria-labelledby="${id}"><h3 id="${id}">${TITLES[kind]}</h3><dl>${topics
    .map(renderTopic)
    .join('')}</dl></section>`;
}

function renderTopic({ name, text, page }: Topic & { page?: string }): string {
  const safeName = escapeHtml(name);
  const term = page ? `<a href="${page}">${safeName}</a>` : safeName;
  return `<div><dt>${term}</dt><dd>${escapeHtml(text)}</dd></div>`;
}
