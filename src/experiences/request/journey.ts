/** Le trajet d'une requête, raconté et dessiné avec ses propres mesures. */
import { lengthOf, type Span } from '../../shared/timeline.ts';
import { CENTERS } from './centers.ts';
import type { Connection } from './connection.ts';

/** La version du site qui a répondu. */
export interface Release {
  readonly id: string;
  readonly publishedAt: Date;
}

export interface DatabaseAnswer {
  /** L'heure donnée par la base. */
  readonly clock: string;
  /** Temps passé à attendre sa réponse, en millisecondes. */
  readonly elapsed: number;
  /** Temps que la base a passé à calculer. */
  readonly computing: number;
}

export interface Journey {
  readonly connection: Connection;
  readonly release: Release | undefined;
  /** Temps passé à attendre la page, prise parmi les fichiers du site. */
  readonly page: number;
  /** Rien si la base n'a pas répondu. */
  readonly database: DatabaseAnswer | undefined;
}

/** Les étages dont le récit change à chaque requête. */
export type Stage = 'network' | 'release' | 'database' | 'page';

/** Durée de l'animation de la frise : la feuille de style de la page dit la même. */
export const REPLAY_SECONDS = 2.5;

export function describeJourney({
  connection,
  release,
  page,
  database,
}: Journey): Readonly<Record<Stage, string>> {
  return {
    network: describeNetwork(connection),
    release: describeRelease(release),
    database: describeDatabase(database),
    page: `La page était prête en ${duration(page)}. Le serveur y a écrit ces mesures avant de vous l'envoyer. Votre navigateur l'affiche sans exécuter un seul script.`,
  };
}

/** Les deux demandes partent ensemble : la réponse n'attend que la plus lente. */
export function timeJourney({ connection, page, database }: Journey): Span[] {
  const oneWay = (connection.roundTrip ?? 0) / 2;
  const span = (name: string, start: number, length: number): Span => ({
    name,
    start,
    duration: length,
    text: length < 1 ? '< 1 ms' : duration(length),
  });
  const travels = connection.roundTrip !== undefined;
  const waiting = Math.max(page, database?.elapsed ?? 0);
  return [
    ...(travels ? [span('Aller', 0, oneWay)] : []),
    ...(database ? [span('Heure de la base', oneWay, database.elapsed)] : []),
    span('Page', oneWay, page),
    ...(travels ? [span('Retour', oneWay + waiting, oneWay)] : []),
  ];
}

export function describeReplay(journey: Journey): string {
  const total = lengthOf(timeJourney(journey));
  return `Rejoué au ralenti : ici, une seconde vaut ${duration(total / REPLAY_SECONDS)}.`;
}

function describeNetwork({ center, protocol, encryption, roundTrip, keyExchange }: Connection): string {
  const arrival = [
    `Votre requête est arrivée ${nameCenter(center)}`,
    ...(protocol ? [`en ${protocol}`] : []),
    ...(encryption ? [`chiffrée en ${encryption}`] : []),
  ].join(', ');
  const distance =
    roundTrip === undefined
      ? "La durée d'un aller-retour n'est pas connue cette fois-ci."
      : `Un aller-retour entre vous et ce centre prend ${duration(roundTrip)}.`;
  const key = keyExchange?.resists
    ? ' La clé de chiffrement résisterait même à un ordinateur quantique.'
    : '';
  return `${arrival}. ${distance}${key}`;
}

function nameCenter(center: string | undefined): string {
  if (!center) return 'chez Cloudflare';
  const city = CENTERS[center];
  return city ? `à ${city}, dans un centre de Cloudflare` : `dans un centre de Cloudflare (${center})`;
}

function describeRelease(release: Release | undefined): string {
  if (!release) return 'La dernière version publiée du site vous répond.';
  const [shortId] = release.id.split('-');
  const date = release.publishedAt
    .toLocaleDateString('fr-FR', { dateStyle: 'long', timeZone: 'Europe/Paris' })
    .replace(/^1 /, '1er ');
  return `La version ${shortId} du site vous répond. Elle est en ligne depuis le ${date}.`;
}

function describeDatabase(answer: DatabaseAnswer | undefined): string {
  if (!answer)
    return "La base n'a pas répondu cette fois-ci. La page arrive quand même : une panne ne doit pas tout arrêter.";
  const computing =
    answer.computing < 0.01
      ? 'moins de 0,01'
      : answer.computing.toLocaleString('fr-FR', { maximumFractionDigits: 2 });
  return `La base a donné l'heure : ${answer.clock}, en temps universel. Aller et retour, ${duration(answer.elapsed)}. Le calcul SQL, lui, a pris ${computing} ms.`;
}

function duration(milliseconds: number): string {
  if (milliseconds < 1) return 'moins de 1 ms';
  return `${milliseconds.toLocaleString('fr-FR', { maximumFractionDigits: 1 })} ms`;
}
