/** Ce qu'un lead tech veut savoir avant de me rencontrer : mes choix, et ce qui me manque. */
import { findSkill } from '../../offer/skills.ts';
import type { Level, Skill } from '../../offer/topic.ts';
import { PREVIOUS_SITE, THIS_SITE } from './weight.ts';

/** Des outils de ce niveau, et d'aucun autre : une erreur arrête la construction du site. */
export function skillsAt(level: Level, ...ids: readonly string[]): Skill[] {
  return ids.map((id) => {
    const skill = findSkill(id);
    if (skill.level !== level) throw new Error(`Rien de tel au niveau « ${level} » : ${id}`);
    return skill;
  });
}

const namesAt = (...args: Parameters<typeof skillsAt>) =>
  skillsAt(...args)
    .map(({ name }) => name)
    .join(', ');

export const SUMMARY = {
  'Au travail': namesAt('work', 'java', 'spring', 'vue', 'sql-server'),
  'En projet': namesAt('project', 'typescript', 'nestjs', 'react', 'docker'),
  'Jamais utilisé': namesAt('absent', 'spring-boot', 'angular', 'kubernetes'),
  Disponible: 'Sous un à trois mois, en région lyonnaise',
} as const;

/** Ce que les annonces demandent souvent, et que je n'ai jamais utilisé. */
export const GAPS = skillsAt(
  'absent',
  ...['spring-boot', 'angular', 'kubernetes', 'cloud', 'gitlab-ci', 'graphql', 'kafka', 'microservices'],
);

interface Way {
  readonly name: string;
  readonly why: string;
}

/** Un choix technique : ce qu'il fallait, les voies écartées, celle que j'ai prise, et ce qu'elle a coûté. */
export interface Decision {
  readonly title: string;
  readonly project: string;
  readonly href: string;
  readonly need: string;
  readonly rejected: readonly Way[];
  readonly chosen: Way;
  readonly price: string;
}

const megabytes = (PREVIOUS_SITE.kilobytes / 1000).toLocaleString('fr', { maximumFractionDigits: 1 });

export const DECISIONS: readonly Decision[] = [
  {
    title: 'Prévenir 700 personnes à l’heure dite',
    project: 'Hermès, 2022',
    href: '/projets/hermes#techniques',
    need: 'Un conseiller doit être alerté même s’il a fermé l’application, sans noyer la base de requêtes.',
    rejected: [
      {
        name: 'Interroger le serveur chaque minute',
        why: 'Jusqu’à 700 requêtes par minute, pour 15 permises.',
      },
      { name: 'Server-Sent Events', why: 'Une connexion ouverte par personne, et rien sans onglet.' },
      { name: 'WebSocket', why: 'Sobre, mais muet dès que l’onglet est fermé.' },
    ],
    chosen: { name: 'Push API', why: 'La seule des quatre qui prévient onglet fermé.' },
    price: 'Le message passe par un tiers, donc il voyage chiffré. Et rien sur iPhone, en 2022.',
  },
  {
    title: 'Héberger chez soi sans ouvrir sa porte',
    project: 'Scrolly, 2024',
    href: '/projets/scrolly#trajet',
    need: 'Notre application tournait sur mon propre serveur. Il fallait la montrer à Internet, pas lui.',
    rejected: [
      {
        name: 'Exposer mon serveur',
        why: 'Rien à louer, mais tout ce qu’il héberge devient une cible.',
      },
    ],
    chosen: {
      name: 'Louer un petit relais',
      why: 'La seule machine visible, et elle ne fait que transmettre.',
    },
    price: 'Une machine de plus à surveiller, et un détour pour chaque requête.',
  },
  {
    title: 'Faire jouer toute une classe en direct',
    project: 'Éclair, 2026',
    href: '/projets/eclair#classe',
    need: 'Tous les élèves répondent en même temps, et le jeu ne doit pas dépendre d’Internet.',
    rejected: [
      {
        name: 'Un service en ligne',
        why: 'Rien à installer, mais tout s’arrête avec la connexion, et les réponses partent chez un tiers.',
      },
    ],
    chosen: { name: 'Un petit serveur dans la salle', why: 'Le jeu continue, et rien n’en sort.' },
    price: 'Un serveur à installer et à tenir à jour. Et il reste à l’essayer dans une vraie classe.',
  },
  {
    title: 'Animer sans rien faire exécuter',
    project: 'Ce site, 2026',
    href: '/projets/ce-site#poids',
    need: 'Demander le moins possible au navigateur des visiteurs. L’objectif est de moi ; Claude a proposé, j’ai validé.',
    rejected: [
      {
        name: 'Une application JavaScript',
        why: 'Des écrans qui changent sans recharger, mais du code à télécharger et à exécuter.',
      },
    ],
    chosen: {
      name: 'Du HTML et du CSS',
      why: `${THIS_SITE.kilobytes} Ko pour l’accueil, contre ${megabytes} Mo pour mon ancien portfolio.`,
    },
    price: 'Chaque réponse recharge la page, et certains mouvements demandent un navigateur récent.',
  },
];
