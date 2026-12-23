import { defineConfig } from 'astro/config';
import { SITE } from './src/shared/site.ts';
import { fallbackColors } from './src/site/integrations/fallback-colors.ts';
import { publicFiles } from './src/site/integrations/public-files.ts';

export default defineConfig({
  site: SITE.url,
  srcDir: './src/site',
  trailingSlash: 'never',
  // Espaces entre balises traités comme en HTML : la valeur par défaut (« jsx ») collerait des mots.
  compressHTML: true,
  build: {
    format: 'file',
    // La politique de contenu interdit les styles écrits dans la page.
    inlineStylesheets: 'never',
  },
  devToolbar: { enabled: false },
  integrations: [publicFiles],
  // Une seule feuille de style : une requête à la première visite, aucune ensuite.
  vite: { build: { assetsInlineLimit: 0, cssCodeSplit: false }, plugins: [fallbackColors] },
});
