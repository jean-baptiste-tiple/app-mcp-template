---
paths:
  - "src/hooks/**"
  - "src/components/**/*provider*.tsx"
  - "src/components/**/*filter*.tsx"
  - "src/app/**/*filter*.tsx"
---

# État

| Donnée | Où elle vit |
|--------|-------------|
| Vient du serveur | Server Component, jamais recopiée dans un état client |
| Filtre, tri, page, recherche, onglet | URL |
| Ouvert, sélectionné, saisie en cours | `useState`, au plus près |
| Partagée par des composants éloignés | un contexte par sujet, sans lecture de données |

Ce qui se calcule se calcule : pas d'état dérivé, pas d'effet pour le tenir à jour.

## État dans l'URL

`useQueryParams` (`src/hooks/use-query-params.ts`) porte les règles, le réutiliser :

- les champs lisent `params`, jamais `useSearchParams()` directement : tant que le serveur n'a pas
  répondu, l'ancienne URL ferait effacer le premier filtre par le second ;
- `replace`, jamais `push`, sur une frappe : le bouton retour resterait inutilisable ;
- le composant est rendu sous `<Suspense>`, sinon toute la page bascule côté client.

**Vérifiable :** un test enchaîne deux filtres avant la réponse du serveur et retrouve les deux dans l'URL.

## Mémoïsation

`useMemo` et `useCallback` seulement sur un calcul mesuré comme lent, ou une fonction passée à un
composant mémoïsé ou à un effet.
