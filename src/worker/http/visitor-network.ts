/**
 * Clé de la limite de débit. Un abonné IPv6 choisit librement parmi les milliards
 * d'adresses de son bloc /64 : limiter par adresse exacte ne le limiterait pas.
 */
export function visitorNetwork(address: string): string {
  if (!address.includes(':')) return address;

  // « :: » abrège une suite de groupes nuls : on les rétablit avant de garder les quatre premiers.
  const omitted = Math.max(0, 8 - groupsOf(address).length);
  const expanded = address.replace('::', `:${'0:'.repeat(omitted)}`);
  return `${groupsOf(expanded).slice(0, 4).join(':')}::/64`;
}

function groupsOf(address: string): string[] {
  return address.split(':').filter(Boolean);
}
