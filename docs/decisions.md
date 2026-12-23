# Huit décisions, et leur prix

Chaque choix de ce projet en a écarté un autre. Voici ce qui a tranché, et ce qu'il en coûte.

## 1. Aucun script dans le navigateur

**Le besoin.** Demander le moins possible au navigateur des visiteurs, et ne rien y laisser.

**Le choix.** Du HTML et du CSS. Les schémas se manipulent avec des boutons radio et `:has()`, les mouvements suivent le
défilement avec `animation-timeline`, les expériences sont des formulaires que le serveur complète.

**Le prix.** Chaque réponse recharge la page. Et les plus beaux mouvements demandent un navigateur récent : les autres
montrent directement le résultat (`tests/e2e/old-browsers.spec.ts`).

## 2. Des pages construites à l'avance, un serveur qui dort

**Le besoin.** Un site gratuit à héberger, rapide partout, avec une vraie API.

**Le choix.** Astro construit les pages. Cloudflare les sert sans exécuter de code, et ne réveille le programme que pour
les formulaires (`run_worker_first`, dans `wrangler.jsonc`).

**Le prix.** Dix millisecondes de calcul par requête, pas une de plus. Le réseau de neurones et l'analyse d'offre ont été
écrits pour y tenir.

## 3. Une annonce lue sans IA

**Le besoin.** Dire à un recruteur, honnêtement, ce que j'ai pratiqué parmi ce qu'il demande.

**Le choix.** Une liste de sujets et une recherche de mots. Le même texte donne toujours la même réponse, l'annonce ne
part chez aucun tiers, et chaque réponse a été écrite et vérifiée.

**Le prix.** Un outil absent de la liste n'est pas reconnu. Il faut la tenir à jour à la main.

## 4. Pas de page d'administration

**Le besoin.** Lire les messages reçus.

**Le choix.** Une commande dans mon terminal. Il n'y a donc ni page de connexion, ni mot de passe à deviner.

**Le prix.** Je ne lis pas mes messages depuis un téléphone.

## 5. Des règles métier qui ne dépendent de rien

**Le besoin.** Pouvoir changer d'hébergeur, de base ou de cadriciel sans réécrire ce que fait l'API.

**Le choix.** `domain` ne connaît ni le web, ni la base. `http` et `infrastructure` traduisent.

**Le prix.** Plus de fichiers que n'en demande une si petite API.

## 6. Abîmer le code pour tester les tests

**Le besoin.** Savoir si les tests servent, surtout quand une IA les écrit.

**Le choix.** Stryker casse le code, une ligne après l'autre, et relance les tests. Sous 90 % de défauts repérés, la
publication s'arrête.

**Le prix.** Du temps, et des tests plus précis à écrire.

## 7. Pas de passage animé entre deux pages dans Safari

**Le besoin.** D'une page à l'autre, la machine de l'accueil devient celle de l'étude de cas.

**Le choix.** Sauf dans Safari : dans les tests, son moteur plante parfois quand deux passages se suivent de près. Un
effet ne vaut pas une page perdue.

**Le prix.** Ses visiteurs changent de page sans transition. À revoir quand le moteur sera corrigé.

## 8. Vérifier aussi le site publié

**Le besoin.** Les tests locaux passaient, et pourtant la page « Suivez une requête » ne connaissait pas la durée d'un
aller-retour en HTTP/3. Les tests répétaient la même supposition que le code : une seule durée à la fois. Cloudflare en
envoie deux, et laisse à zéro celle qui ne sert pas.

**Le choix.** Après chaque mise en ligne, une autre série de tests interroge le vrai site (`tests/online`).

**Le prix.** Un défaut peut rester en ligne quelques minutes. La version précédente se remet en une commande.
