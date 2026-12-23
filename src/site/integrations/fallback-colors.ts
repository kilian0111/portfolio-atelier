import type { AstroUserConfig } from 'astro';
import { withFallbackColors } from '../lib/fallback-colors.ts';

type VitePlugin = NonNullable<NonNullable<AstroUserConfig['vite']>['plugins']>[number];

/** Complète la feuille de style commune pour les navigateurs qui ignorent « light-dark() ». */
export const fallbackColors: VitePlugin = {
  name: 'fallback-colors',
  enforce: 'pre',
  transform: {
    filter: { id: /\/styles\/global\.css$/ },
    handler: withFallbackColors,
  },
};
