/** Ce que Cloudflare sait de la connexion. Rien de ce qui désigne le visiteur n'est lu : ni adresse, ni ville. */
import { readKeyExchange, type KeyExchange } from '../qubit/key-exchange.ts';

export interface Connection {
  /** Code d'aéroport du centre qui a répondu. */
  readonly center?: string;
  readonly protocol?: string;
  readonly encryption?: string;
  /** Durée d'un aller-retour entre le visiteur et ce centre, en millisecondes. */
  readonly roundTrip?: number;
  readonly keyExchange?: KeyExchange;
}

/** Chaque information peut manquer, selon le navigateur, le réseau ou l'endroit où tourne le serveur. */
export function readConnection(cf: unknown): Connection {
  const known = listProperties(cf);
  const center = readWord(known['colo'], /^[A-Z]{3}$/);
  const protocol = readWord(known['httpProtocol'], /^HTTP\/\d(?:\.\d)?$/);
  const version = readWord(known['tlsVersion'], /^TLSv\d(?:\.\d)?$/);
  // La seconde sert en HTTP/3 : Cloudflare envoie les deux, et laisse l'autre à zéro.
  const roundTrip = readDuration(known['clientTcpRtt']) ?? readDuration(known['clientQuicRtt']);
  const keyExchange = readKeyExchange(known['tlsClientKeyExchangeGroup']);
  return {
    ...(center && { center }),
    ...(protocol && { protocol }),
    ...(version && { encryption: version.replace('TLSv', 'TLS ') }),
    ...(roundTrip && { roundTrip }),
    ...(keyExchange && { keyExchange }),
  };
}

function listProperties(value: unknown): Partial<Record<string, unknown>> {
  return typeof value === 'object' ? { ...value } : {};
}

function readWord(value: unknown, shape: RegExp): string | undefined {
  return typeof value === 'string' && shape.test(value) ? value : undefined;
}

/** Zéro veut dire « pas mesuré ». */
function readDuration(value: unknown): number | undefined {
  return typeof value === 'number' && Number.isFinite(value) && value > 0 ? value : undefined;
}
