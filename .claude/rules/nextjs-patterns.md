---
paths:
  - "src/app/**/*.{ts,tsx}"
  - "next.config.ts"
---

# Next.js 16

PPR et `use cache` ne sont pas activés : les activer est un ADR.

## Pages

- `params` et `searchParams` sont des promesses. **`searchParams` est une saisie utilisateur** : il passe
  par un schéma Zod, et une colonne de tri est un `z.enum`, jamais une chaîne libre.
- Filtres, tri, page et recherche vivent dans l'URL (`state-management.md § État dans l'URL`).
- Lectures indépendantes en `Promise.all`. Une section lente se met sous `<Suspense>` avec un squelette de
  sa forme ; la page entière a son `loading.tsx`.
- L'image principale du premier écran porte `preload` (`priority` est déprécié depuis Next 16), et elle seule. `next/image` et `next/font` partout, avec
  `width` et `height`, ou `fill` et `sizes`.
- Page publique (accueil, tarifs, connexion) : lire `.claude/rules/seo-patterns.md`, qui ne se charge seule que
  sous `(marketing)` et `(auth)`. Une page derrière la connexion n'a besoin que d'un `title`.

## Un layout n'est JAMAIS une frontière d'autorisation

Un layout n'est pas rejoué quand on navigue entre ses pages : un `redirect("/login")` qui n'existe que
là laisse une session expirée lire des données. Le proxy seul ne suffit pas non plus : il a déjà été contourné
(CVE-2025-29927). L'accès se contrôle à trois endroits :

1. `src/proxy.ts`, pour la redirection seulement ;
2. chaque `page.tsx`, ou la fonction qui lit les données ;
3. chaque Server Action.

**Vérifiable :** un `redirect("/login")` dans un `layout.tsx` sans équivalent dans ses pages est un
défaut HAUTE.

## Routes

- Un groupe `(nom)` n'apparaît pas dans l'URL : `(dashboard)/clients/page.tsx` est `/clients`, et aucun
  lien ni `redirect()` ne vise `/dashboard`.
- Deux `page.tsx` ne résolvent jamais le même chemin une fois les groupes retirés : Next en choisit un
  sans rien dire. `check:framework` le contrôle.
- `error.tsx` et `global-error.tsx` sont des Client Components. Chacun dit quoi faire (`reset`).
- Une ressource absente appelle `notFound()`, qui répond 404. Jamais un `redirect()` vers l'accueil.
- `error` d'une lecture se traite avant `data` : un `data ?? []` seul transforme une panne en liste vide.
