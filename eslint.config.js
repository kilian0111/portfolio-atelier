import js from '@eslint/js';
import astro from 'eslint-plugin-astro';
import { defineConfig } from 'eslint/config';
import globals from 'globals';
import tseslint from 'typescript-eslint';

export default defineConfig(
  {
    ignores: [
      'dist/',
      '.astro/',
      '.wrangler/',
      'coverage/',
      'reports/',
      'test-results/',
      'playwright-report/',
      '.stryker-tmp/',
      'worker-configuration.d.ts',
    ],
  },
  js.configs.recommended,
  ...astro.configs.recommended,
  {
    files: ['**/*.ts'],
    extends: [...tseslint.configs.strictTypeChecked, ...tseslint.configs.stylisticTypeChecked],
    languageOptions: {
      parserOptions: { projectService: true, tsconfigRootDir: import.meta.dirname },
    },
    rules: {
      '@typescript-eslint/restrict-template-expressions': ['error', { allowNumber: true }],
      // TypeScript impose déjà les crochets pour les clés qui ne sont pas déclarées.
      '@typescript-eslint/dot-notation': ['error', { allowIndexSignaturePropertyAccess: true }],
      complexity: ['error', 8],
      'max-depth': ['error', 3],
      'max-lines-per-function': ['error', { max: 60, skipBlankLines: true, skipComments: true }],
    },
  },
  {
    // Un fichier de test enchaîne des cas : la longueur de la fonction « describe » n'y a pas de sens.
    files: ['tests/**/*.ts'],
    rules: {
      'max-lines-per-function': 'off',
      // Retirer les balises ainsi en laisse passer certaines : CodeQL l'a signalé deux fois.
      'no-restricted-syntax': [
        'error',
        {
          selector: "CallExpression[callee.property.name=/^replace/] > Literal[regex.pattern='<[^>]+>']",
          message: 'Pour lire le texte entre les balises : « visibleText », dans tests/support.',
        },
      ],
    },
  },
  {
    files: ['**/*.js', '**/*.mjs'],
    languageOptions: { globals: globals.node },
  },
);
