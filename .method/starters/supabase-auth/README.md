# Starter : Supabase + Auth

Ce starter ajoute Supabase (base de données, auth, realtime) au projet.
Il est activé automatiquement par `/plan` quand le projet nécessite une base de données ou de l'authentification.

## Ce que ce starter installe

### Dépendances
```bash
pnpm add @supabase/supabase-js @supabase/ssr
```

### Fichiers copiés

| Source (starter) | Destination | Description |
|-----------------|-------------|-------------|
| `supabase-migrations.yml` | `.github/workflows/supabase-migrations.yml` | CI auto-deploy des migrations sur push |
| `supabase-server.ts` | `src/lib/supabase/server.ts` | Client Supabase côté serveur |
| `supabase-client.ts` | `src/lib/supabase/client.ts` | Client Supabase côté navigateur |
| `supabase-errors.ts` | `src/lib/supabase/errors.ts` | `handleSupabaseError` : code d'erreur Supabase traduit en message montrable |
| `proxy.ts` | `src/proxy.ts` | Proxy auth (Next 16, ex-`middleware.ts`, runtime nodejs) : refresh de session + protection des routes, `/api` et `/.well-known` publics (le MCP répond 401 lui-même), retour sur la page demandée via `/login?redirect=` |
| `auth-actions.ts` | `src/lib/actions/auth.ts` | Server Actions : `loginAction`, `signupAction`, `forgotPasswordAction`, `resetPasswordAction`, `logoutAction` |
| `schemas-auth.ts` | `src/lib/schemas/auth.ts` | Schémas Zod partagés : formulaires et actions valident avec le même `safeParse` |
| `auth-callback-route.ts` | `src/app/auth/callback/route.ts` | Route callback OAuth/email verification — `next` validé par `redirectPathSchema` : chemin du site seulement (sinon redirection ouverte) |
| `auth-layout.tsx` | `src/app/(auth)/layout.tsx` | Layout centré pour pages auth |
| `login-page.tsx` | `src/app/(auth)/login/page.tsx` | Page de connexion |
| `signup-page.tsx` | `src/app/(auth)/signup/page.tsx` | Page d'inscription |
| `forgot-password-page.tsx` | `src/app/(auth)/forgot-password/page.tsx` | Page mot de passe oublié |
| `reset-password-page.tsx` | `src/app/(auth)/reset-password/page.tsx` | Page reset mot de passe |
| `oauth-consent-page.tsx` | `src/app/(auth)/oauth/consent/page.tsx` | Consentement OAuth 2.1 du canal MCP : Supabase y envoie la personne avant de délivrer un code à l'assistant |
| `oauth-consent-actions.ts` | `src/lib/actions/oauth-consent.ts` | `decideConsentAction` : Autoriser / Refuser, retour vers l'assistant (http(s) seulement) |
| `auth-routing-test.ts` | `tests/unit/auth-routing.test.ts` | Garde de retour après connexion, routes publiques du proxy, POST du consentement |
| `supabase-config.toml` | `supabase/config.toml` | Config Supabase locale |
| `seed.sql` | `supabase/seed.sql` | Données de seed (template) |
| `ui-shots-recette.mjs` | `scripts/ui-shots-recette.mjs` | Captures d'écrans connectés (`pnpm ui:shots:recette`) : session ouverte sur un compte de recette par un lien généré avec la clé service (aucun email), vérifié par `verifyOtp` de `@supabase/ssr`, cookies posés sur le navigateur ; sans lui, `ui:shots` ne capture que `/login` |

### Scripts package.json mis à jour
```json
"db:types": "npx supabase gen types typescript --project-id \"$SUPABASE_PROJECT_ID\" > src/types/database.ts",
"db:migrate": "npx supabase migration new",
"db:push": "npx supabase db push --remote",
"db:reset": "npx supabase db reset",
"ui:shots:recette": "node scripts/long-run.mjs ui:shots -- \"node --env-file-if-exists=.env.local scripts/ui-shots-recette.mjs\""
```

### Variables d'environnement (.env.local)
```
NEXT_PUBLIC_SUPABASE_URL=https://[project-ref].supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=[anon-key]
NEXT_PUBLIC_SITE_URL=http://localhost:3000
```

Pour `pnpm ui:shots:recette` (lues dans `.env.local` par `node --env-file-if-exists`, ou dans
l'environnement) : `SUPABASE_SERVICE_ROLE_KEY` (secret, jamais préfixé `NEXT_PUBLIC_`),
`UI_SHOTS_EMAIL` (obligatoire, sans défaut : email d'un compte de recette existant, avec le rôle
dont les écrans sont à capturer), `UI_SHOTS_NEXT` (page qui vérifie la session, défaut `/` : un
renvoi vers `/login` fait échouer le script) et `UI_SHOTS_BASE_URL` (défaut `http://localhost:3000`).
Usage : `pnpm ui:shots:recette <route> [--ouvre "Bouton"] [--onglets "Onglet A,Onglet B"]` ; le
script reprend le moteur de `scripts/ui-shots-capture.mjs`.

### Canal MCP (OAuth 2.1)
Au tableau de bord Supabase (Authentication → OAuth Server) : activer le serveur OAuth et
l'enregistrement dynamique, Authorization Path = `/oauth/consent`. Suite de l'activation :
`src/mcp/README.md`, section auth. Self-hosted : `deployment-scaleway.md`.

### Secrets GitHub (pour CI migrations)
- `SUPABASE_PROJECT_ID` — Settings > General > Reference ID
- `SUPABASE_ACCESS_TOKEN` — supabase.com/dashboard/account/tokens
- `SUPABASE_DB_PASSWORD` — mot de passe DB du projet

### Pages protégées
Un layout n'est **jamais** une frontière d'autorisation (`nextjs-patterns.md § Un layout n'est JAMAIS une frontière d'autorisation`) :
le middleware redirige pour l'UX, et **chaque `page.tsx`** protégée (ou sa couche d'accès aux
données) ainsi que chaque Server Action revérifient `supabase.auth.getUser()`.

### Règles ajoutées (CLAUDE.md)
Quand ce starter est activé, les règles Supabase s'appliquent :
- Supabase côté serveur uniquement pour les mutations
- RLS activé sur toute table
- Migrations versionnées
- Auth vérifiée dans chaque Server Action
