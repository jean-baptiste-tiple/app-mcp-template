---
paths:
  - ".github/workflows/**"
  - ".github/dependabot.yml"
  - "vercel.json"
  - ".env.example"
  - "supabase/config.toml"
---

# Déploiement

Supabase Cloud et Vercel par défaut. Supabase hébergé par nos soins : ADR, puis
`.method/conventions/deployment-scaleway.md`.

## Environnements

**Preview, staging et tests e2e ont leur propre base, jamais celle de production** : une PR ou un test y
écrirait dans les vraies données. Chez l'hébergeur, les variables de base et la clé service se renseignent par
environnement, et « Preview » pointe sur la base de staging.

## Migrations en production

1. `supabase db reset` en local ;
2. `supabase db push --remote` en staging, puis vérifier (CLI v3 : sans `--remote`, la cible est la pile
   locale) ;
3. la même commande sur la production.

Retour arrière : le bloc `-- ROLLBACK:` de la migration (`database-patterns.md § Migrations`), essayé en
staging. Code : `vercel rollback`.

## Avant une mise en production

- `pnpm test:e2e` vert, `pnpm audit --prod` sans vulnérabilité `high` ni `critical`.
- Variables renseignées chez l'hébergeur, jamais dans un fichier.
- `/api/health` lit la base et répond 503 si elle ne répond pas, sans rien dire de l'infrastructure.

## Contrôles post-déploiement

Sur l'URL de production, ces points dépendent de l'hébergeur :

1. `curl -s -o /dev/null -w "%{http_code}" <domaine>/chemin-inexistant` rend `404`.
2. `curl -sI <preview> | grep -i x-robots-tag` rend `noindex` (`seo-patterns.md § Règles SEO`).
3. Un fichier de `/_next/static/` est servi compressé et `immutable`.
4. Site public : `seo-patterns.md § Agentic readiness`.

## Dependabot

`.github/dependabot.yml`, écosystèmes `npm` (couvre pnpm) et `github-actions`. Règles contrôlées par
`pnpm check:framework` :

- **Majeures npm ignorées** (celles des actions GitHub se mergent si la CI est verte). Une majeure est une décision : une ligne de `tech-stack.md` avec sa raison, un ADR
  si un invariant bouge, puis une mise à jour à la main.
- **Tout pin exact ou tilde de `package.json` a son entrée `ignore` sur les mineures.** Les correctifs
  restent proposés.
- **Une PR groupée par semaine**, après 7 jours de recul (`cooldown`). Les mises à jour de sécurité ne
  suivent ni le délai ni le groupe.

À la main :

- **Le gate d'une PR Dependabot est la CI**, `pnpm verify` local n'est pas exigé. Un check échoue : corriger
  sur `main` (pin, entrée `ignore`), pas dans la PR.
- **Transitive vulnérable** : `pnpm update <paquet>` dans les plages déclarées, puis `pnpm audit`. Corrigée
  seulement hors des plages : c'est une majeure de `tech-stack.md`, pas un `override`. Jamais
  `pnpm audit --fix`, qui écrit un `minimumReleaseAgeExclude` et installe une version de moins de 24 h.
- **`ERR_PNPM_MINIMUM_RELEASE_AGE_VIOLATION`** : une transitive a moins de 24 h. Ne pas merger, ne rien
  exclure ; après 24 h, relancer le build **du même commit**. `@dependabot recreate` retomberait sur les
  versions du jour. *(website-tiple, 2026-11-24.)*
- Alertes activées par `gh api -X PUT` : le compte reste à zéro quelques minutes, ce n'est pas une preuve.
- **Projet dérivé** : garder le fichier, ajouter une entrée `ignore` à chaque pin.
