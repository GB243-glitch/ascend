# ASCEND

Personal Evolution Intelligence. *Elevate your life. Build your future.*

Plateforme de développement personnel sur cinq domaines de vie : physique, intellectuel, relationnel, spirituel et financier.

## État

Socle de la V1 (phase F de la feuille de route) :

- Next.js 16 (App Router, Cache Components), React 19, TypeScript, Tailwind CSS 4.
- Design system v0.1 traduit en tokens CSS, thèmes sombre et clair, préférence système respectée.
- Authentification Supabase par e-mail et mot de passe, session rafraîchie par `src/proxy.ts`.
- Navigation desktop (sidebar) et mobile (barre inférieure), dashboard avec états vides.
- Schéma Supabase initial (socle, objectifs, habitudes, journal, revues) avec Row Level Security.

Les écrans des modules arrivent par incréments (G1 à G4, puis IA et 3D) : voir `docs/architecture.md`.

## Démarrer

```bash
npm install
cp .env.example .env.local   # puis renseigner l'URL et la clé publique Supabase
npm run dev
```

Sans variables Supabase, l'application démarre et affiche un avertissement sur la page de connexion.

### Base de données

Projet Supabase : `ascend` (réf. `zemvzbitncvnueacynen`, région eu-west-1). Les migrations de `supabase/migrations/` y sont appliquées. Pour un nouvel environnement : `supabase db push`, ou l'éditeur SQL dans l'ordre des fichiers.

## Vérifications

| Commande | Rôle |
| --- | --- |
| `npm run lint` | ESLint |
| `npm run typecheck` | Types des routes puis TypeScript |
| `npm test` | Tests unitaires et de composants (Vitest) |
| `npm run build` | Build de production |
| `DATABASE_URL=… npm run test:db` | Migrations et tests RLS sur un PostgreSQL vide |

La CI GitHub Actions exécute tout cela à chaque pull request.

## Structure

```
src/app/(auth)        connexion et inscription
src/app/(app)         application connectée : dashboard, domaines, revues, réglages
src/components/ui     composants du design system
src/components/layout sidebar, barre mobile, sélecteur de thème
src/lib               navigation, thème, Supabase, authentification
supabase/migrations   schéma SQL et politiques RLS
supabase/tests        tests des migrations et de l'isolation des données
```
