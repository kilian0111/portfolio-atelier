import type { Part } from './machine.ts';

/** Études de cas, dans l'ordre où elles s'enchaînent, et les pièces de la machine dont elles parlent. */
export const CASE_STUDIES = {
  hermes: { title: 'Hermès', parts: ['interface', 'api', 'donnees'] },
  scrolly: { title: 'Scrolly', parts: ['api', 'donnees', 'livraison', 'reseau'] },
  'infrastructure-lycee': { title: 'L’infrastructure d’un lycée', parts: ['reseau'] },
  eclair: { title: 'Éclair', parts: ['interface', 'api', 'donnees', 'livraison'] },
  'ce-site': { title: 'Ce site', parts: ['interface', 'api', 'donnees', 'livraison'] },
  'tele-association': { title: 'La télé qui se couche', parts: [] },
} as const satisfies Record<string, { title: string; parts: readonly Part[] }>;

export type CaseStudyId = keyof typeof CASE_STUDIES;

const IDS = Object.keys(CASE_STUDIES) as [CaseStudyId, ...CaseStudyId[]];

export function nextCaseStudy(id: CaseStudyId) {
  const next = IDS[IDS.indexOf(id) + 1] ?? IDS[0];
  return { id: next, ...CASE_STUDIES[next] };
}
