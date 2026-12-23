# Registre des traitements

Registre tenu au titre de l'article 30 du RGPD. Le site comporte deux traitements, et un seul conserve des données.

## Répondre aux messages du formulaire de contact

| Rubrique                  | Contenu                                                                                                                              |
| ------------------------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| Responsable du traitement | Kilian Marmilliot                                                                                                                    |
| Finalité                  | Répondre aux personnes qui écrivent                                                                                                  |
| Base légale               | Intérêt légitime (article 6.1.f) : la personne écrit d'elle-même et attend une réponse                                               |
| Personnes concernées      | Visiteurs du site qui envoient un message                                                                                            |
| Données                   | Nom, adresse e-mail, message, date d'envoi                                                                                           |
| Destinataire              | Kilian Marmilliot uniquement                                                                                                         |
| Sous-traitant             | Cloudflare, Inc. (hébergement, base de données D1)                                                                                   |
| Lieu de stockage          | Union européenne (base créée avec `--jurisdiction=eu`)                                                                               |
| Transfert hors UE         | Possible, Cloudflare étant une entreprise américaine : cadre de protection des données UE – États-Unis, clauses contractuelles types |
| Conservation              | 12 mois, puis effacement automatique chaque nuit. Cloudflare peut restaurer la base pendant 7 jours de plus                          |

L'adresse IP limite le nombre d'envois par minute. Elle n'est ni enregistrée, ni journalisée.

## Comparer une offre d'emploi

| Rubrique                  | Contenu                                                                                                                                                                              |
| ------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Responsable du traitement | Kilian Marmilliot                                                                                                                                                                    |
| Finalité                  | Montrer, parmi les outils que cite une offre, ceux qu'il a pratiqués et ceux qu'il n'a jamais utilisés                                                                               |
| Base légale               | Intérêt légitime (article 6.1.f) : le visiteur colle lui-même le texte et attend la réponse                                                                                          |
| Personnes concernées      | Celles que l'offre nomme, par exemple un recruteur                                                                                                                                   |
| Données                   | Le texte de l'offre. La page demande d'en retirer les noms et les numéros de téléphone                                                                                               |
| Destinataire              | Aucun : le calcul est automatique, et sa réponse ne va qu'au visiteur                                                                                                                |
| Sous-traitant             | Cloudflare, Inc. (exécution du calcul)                                                                                                                                               |
| Conservation              | Aucune : ni base de données, ni journal, ni cache partagé (`tests/integration/offer.test.ts` le vérifie). Seul le navigateur du visiteur garde sa page, pour le bouton « Précédent » |

Ce n'est pas une décision automatisée au sens de l'article 22 : l'analyse porte sur le parcours du responsable, pas sur
une autre personne, et ne donne aucune note.

## Ce qui ne traite aucune donnée personnelle

Les trois expériences du site (`/experiences`) :

- le dessin d'un chiffre ou le réglage d'un qubit sert au calcul de la réponse ;
- la requête à suivre lit le centre de Cloudflare qui répond, le chiffrement de la connexion et la durée d'un
  aller-retour, pour les écrire dans la page du visiteur. Elle ne lit ni l'adresse IP, ni la ville
  (`tests/unit/experiences/connection.test.ts` le vérifie).

Rien n'en est conservé, ni journalisé.

## Mesures de sécurité

- Connexion chiffrée, envois acceptés depuis ce site uniquement.
- Envois répétés freinés par adresse IP, et cinquante messages par heure au plus, tous visiteurs confondus.
- Aucune page d'administration : les messages se lisent depuis l'ordinateur du responsable, avec son compte Cloudflare.
- Les journaux techniques ne contiennent aucune donnée personnelle.
- Aucun script ni service tiers sur le site.

## Répondre à une demande

Délai : un mois au plus. Vérifier que la demande vient bien de l'adresse e-mail concernée, puis :

| Demande                   | Commande                                                |
| ------------------------- | ------------------------------------------------------- |
| Copie des données (accès) | `npm run messages -- exporter adresse@exemple.fr`       |
| Effacement ou opposition  | `npm run messages -- supprimer adresse@exemple.fr`      |
| Correction                | Répondre à la personne, puis supprimer l'ancien message |

Effacer aussi les réponses conservées dans la messagerie.

## En cas de fuite de données

1. Couper l'accès : supprimer les jetons et les sessions du compte Cloudflare, changer le mot de passe.
2. Noter les faits, leurs effets et les mesures prises.
3. Prévenir la CNIL sous 72 heures si la fuite présente un risque pour les personnes : <https://www.cnil.fr>.
4. Prévenir les personnes concernées si ce risque est élevé.
