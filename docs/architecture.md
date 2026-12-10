# Architecture d'ASCEND

Références de conception (documents privés du propriétaire du projet) :

- Conception architecturale : modules, dépendances, parcours, modèle de données, feuille de route.
- Design system et wireframes : tokens, thèmes, composants, écrans desktop et mobile, interactions.

## Principes appliqués dans le code

- **Une responsabilité par module.** Chaque module possède ses tables ; aucun module n'écrit dans celles d'un autre.
- **Isolation par utilisateur.** Toute table personnelle porte `user_id` et une politique RLS `user_id = auth.uid()`. Un enfant (jalon, saisie d'habitude, note) ne peut pointer que vers un parent du même utilisateur.
- **Historique préservé.** Une revue soumise et ses notes ne se modifient plus.
- **Le proxy n'est qu'une vérification optimiste.** La sécurité des données repose sur RLS, pas sur la redirection.
- **Aucune donnée simulée.** Sans données, l'interface montre un état vide ; un score n'est jamais inventé.

## Feuille de route d'implémentation

| Incrément | Contenu |
| --- | --- |
| F (ce socle) | Projet, design system, thèmes, authentification, navigation, schéma initial, CI |
| G1 | Onboarding, objectifs, actions, habitudes, dashboard réel, journal, revue du soir |
| G2 | Les cinq domaines sur le modèle commun de métriques |
| G3 | Revues semaine à année, analytique, scores explicables, Life Timeline |
| G4 | Learning Center, notifications, rapports, export et suppression des données |
| H | Coach IA (Claude) : consentement par domaine, une analyse par jour, propositions acceptées ou ignorées par l'utilisateur |
| I | Compagnon 3D, animations avancées |

## Hypothèses retenues (à confirmer)

- Interface en français ; libellés de la sidebar en anglais, comme dans le cahier.
- Polices : Space Grotesk (titres) et Inter (texte).
- Boutons pleins en `#6A55F0` : le blanc sur `#806BFF` n'atteint que 3,8:1 (WCAG AA exige 4,5:1).
- Connexion par e-mail et mot de passe ; fournisseurs externes plus tard.
