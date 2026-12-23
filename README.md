# Le portfolio de Kilian Marmilliot

Un site qui montre mon parcours, et qui en est une preuve lui-même : aucun script dans le navigateur, aucun cookie, et une
vraie API derrière ses formulaires. Son accueil demande quatre fichiers.

- **Le voir** : <https://portfolio.kilianmarmilliot.workers.dev>
- **Vous dirigez une équipe ?** [Mes choix techniques, et ce qui me manque](https://portfolio.kilianmarmilliot.workers.dev/lead-tech)

## Par où commencer

| Ouvrir                                                                   | Pour voir                                                                                                   |
| ------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------- |
| [`src/offer/analysis.ts`](src/offer/analysis.ts)                         | Une annonce lue sans IA : « Vue 3 » est reconnu, « vue d'ensemble » non, et un texte piégé ne ralentit rien |
| [`src/worker/`](src/worker)                                              | Une API en couches, où les règles métier ne dépendent de rien                                               |
| [`src/site/lib/isometric.ts`](src/site/lib/isometric.ts)                 | La machine de l'accueil, calculée en trois dimensions puis projetée                                         |
| [`src/site/components/Wiring.astro`](src/site/components/Wiring.astro)   | Une carte qui se filtre et s'anime en CSS seul, et reste un vrai tableau pour un lecteur d'écran            |
| [`tests/unit/offer/analysis.test.ts`](tests/unit/offer/analysis.test.ts) | Des tests écrits avant le code, dont certains tirent leurs cas au hasard                                    |
| [`tests/e2e/privacy.spec.ts`](tests/e2e/privacy.spec.ts)                 | La preuve qu'aucun cookie n'est posé et que rien ne part vers un autre site                                 |
| [`docs/decisions.md`](docs/decisions.md)                                 | Huit décisions, ce qui les a tranchées, et ce qu'elles coûtent                                              |

## Qui a écrit quoi

Ce site est fait avec Claude, l'IA d'Anthropic. J'ai fixé les objectifs, fourni les faits, tranché les choix et vérifié le
résultat. L'IA a écrit le code, les tests et une première version des textes.

Mon code écrit à la main est ailleurs : trois ans d'Hermès, chez mon ancien employeur, et mes projets d'études.
[La page pour les lead tech](https://portfolio.kilianmarmilliot.workers.dev/lead-tech#ia) dit ce que j'ai fait avec elle,
et sans elle.

## Comment c'est fait

| Partie          | Technologie                                                                              |
| --------------- | ---------------------------------------------------------------------------------------- |
| Pages           | [Astro](https://astro.build), HTML et CSS construits à l'avance, aucun JavaScript envoyé |
| API             | [Hono](https://hono.dev) et TypeScript sur Cloudflare Workers                            |
| Base de données | Cloudflare D1 (SQL), stockée dans l'Union européenne                                     |
| Tests           | Vitest, Stryker, Playwright, axe, Lighthouse, autocannon                                 |

```text
src/
  shared/          Règles communes au site et à l'API (limites du formulaire, en-têtes de sécurité, typographie)
  offer/           Mes compétences, où je les ai apprises, et la lecture d'une annonce
  experiences/     La requête à suivre, le qubit et le réseau de neurones : calculs communs au site et à l'API
  site/            Les pages, leurs composants, et les calculs qui les dessinent (lib)
  worker/          L'API
    domain/        Règles métier, sans aucune dépendance
    application/   Ce que l'API sait faire : recevoir un message, effacer les anciens
    infrastructure/ Accès à la base et notification
    http/          Traduction entre le web et l'application
migrations/        Structure de la base de données
scripts/           Outils de la ligne de commande
tests/             unit, integration, e2e, performance, online
```

Dans l'API, les dépendances vont toujours de `http` vers `domain`, jamais l'inverse.

## Le lancer

Il faut [Node.js](https://nodejs.org) 24 ou plus récent. Ni compte, ni clé.

```sh
npm ci
npx playwright install chromium firefox webkit
npm run preview
```

Le site complet, API et base comprises, s'ouvre sur <http://localhost:8787>. Pour retoucher seulement les pages, avec
mise à jour immédiate : `npm run dev`.

## Le vérifier

`npm run verify` enchaîne tous les contrôles, en quelques minutes. Chacun peut se lancer seul :

| Ce qui est vérifié                                                                       | Commande                        |
| ---------------------------------------------------------------------------------------- | ------------------------------- |
| Règles et calculs, 100 % des lignes couvertes                                            | `npm run test:unit`             |
| API et base réelles, en local                                                            | `npm run test:integration`      |
| Qualité des tests : le code est abîmé exprès, ils doivent s'en apercevoir                | `npm run test:mutation`         |
| Parcours sur trois moteurs de navigateur, accessibilité, vie privée, sécurité, apparence | `npm run test:e2e`              |
| Notes Lighthouse et tenue en charge                                                      | `npm run test:performance`      |
| Fuite d'une adresse interne, d'un secret ou d'un nom                                     | `npm run check:confidentiality` |
| Failles connues des dépendances                                                          | `npm run check:dependencies`    |

Les captures de référence ont été prises sous Windows, et ne sont comparées que là.

## Le faire vivre

[`docs/exploitation.md`](docs/exploitation.md) dit comment changer un texte, publier une version et lire les messages.
[`docs/registre-rgpd.md`](docs/registre-rgpd.md) dit quelles données passent par le site, et combien de temps elles restent.

Le dépôt public reçoit un commit par version mise en ligne. L'historique de travail reste privé.

## Droits

Code, textes et dessins : © Kilian Marmilliot, tous droits réservés. Vous pouvez lire ce code et le lancer chez vous pour
vous faire un avis. Police [Archivo](public/licences/archivo.txt) sous licence SIL Open Font License.
