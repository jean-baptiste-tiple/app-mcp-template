---
paths:
  - "src/app/layout.tsx"
  - "src/app/**/{sitemap,robots}.ts"
  - "src/app/**/opengraph-image.*"
  - "src/app/**/llms.txt/**"
  - "src/app/*marketing*/**"
  - "src/app/(auth)/**"
---

# Pages publiques

Rien ici ne concerne une page derrière la connexion.

## Règles SEO

- `title` et `description` propres à chaque page, gabarit `"%s | <Produit>"` et `metadataBase` dans le
  layout racine, `alternates.canonical` par page. Une seule forme d'adresse, la même dans le sitemap et le
  JSON-LD.
- `noindex` sur connexion, inscription et mot de passe oublié. **Aucune preview indexable** : `robots.ts`
  dépend de `process.env.VERCEL_ENV`, ou l'hébergeur pose `X-Robots-Tag: noindex`.
- Adresse renommée : `permanent: true` dans `redirects()` de `next.config.ts`.
- `sitemap.ts` et `llms.txt` viennent de la même fonction : deux listes tenues à la main divergent.

## Être cité par une IA

- En tête de page, une ou deux phrases factuelles qui se comprennent seules, visibles et rendues côté
  serveur. Une FAQ en HTML et en JSON-LD `FAQPage`. Produits, lieux et personnes nommés, pas de pronom.
- `llms.txt` : pages publiques avec leur description, et des cas d'usage concrets (« facturation récurrente
  en SaaS B2B »), pas un slogan.

## Agentic readiness

- `robots.ts` n'exclut aucun robot d'IA. Un blocage est une décision, donc un ADR.
- Un chemin inexistant répond **404** ; un `redirect()` vers l'accueil répond 200 et fait indexer du vide.
- Après mise en ligne : `npx is-agentic <domaine> --json`, aucun point `essential`. Le rapport est rafraîchi
  toutes les 6 h : lire `scanned_at`. Ne pas construire une API pour un point de score.
