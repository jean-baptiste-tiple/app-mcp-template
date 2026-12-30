# Tables Patterns — listes, tri, filtres, sélection

> Requêtes serveur (pagination, `.order()`, `.eq()`) : `api-patterns.md § Pagination` et
> `§ Search & Filter`. Ce fichier couvre le composant.

## Le composant existe

`DataTable` est au registry (`src/components/data-table.tsx`). Vérifier ses props avant d'en
écrire un autre — réimplémenter une table est un défaut HAUTE.

## Largeurs de colonnes

Un tableau sans règle de largeur répartit le vide au hasard : le nom est tronqué à côté d'une date
trois fois trop large. Chaque colonne déclare son rôle (`Column.width` de `DataTable`) :

- **`fit`** (défaut) : date, montant, état, nombre, personne. Largeur du contenu, sur une ligne, jamais
  tronquée.
- **`fill`** : nom ou libellé libre. Prend la place restante, tronquée sur une ligne avec le texte entier
  en infobulle. Une ou deux par tableau, **au moins une visible à chaque palier**, sauf si les
  colonnes `fit` y remplissent déjà la largeur.
- **`hideBelow`** : colonne secondaire absente quand le **tableau** (pas l'écran) est plus étroit que
  448, 576 ou 896 px. La colonne qui motive le geste ne se masque jamais ; sinon sa valeur passe
  sous le nom.
- Nombres et montants à droite, en `tabular-nums`, total aligné dessous (`Column.total`). Un total porte
  sur les lignes affichées, filtres compris.

**Vérifiable** sur captures à 375, 768 et 1280 : aucune colonne `fit` tronquée ou sur deux lignes,
hauteur de ligne constante, aucun défilement horizontal.

## L'état de la table vit dans l'URL

Tri, filtres, page, recherche : tous en query params, jamais en `useState`. Le lien devient
partageable et le bouton retour du navigateur fonctionne.

```tsx
// Hook défini dans state-management.md, section « URL State »
const { searchParams, setParam, isPending } = useQueryParams()
setParam("sort", "name:asc")
```

Corollaire : la table est un **Server Component** qui lit `searchParams` et fetch les données.
Seuls les champs de filtre sont des Client Components ; un en-tête de tri est un lien.

## Tri

Les valeurs de tri sont une **énumération** validée par Zod, jamais une chaîne libre : un nom
de colonne venu de l'URL et passé à `.order()` laisse énumérer le schéma
(`api-patterns.md § Search & Filter`).

```tsx
// `DataTable` rend un lien et pose `aria-sort` ; la page calcule l'URL suivante, filtres conservés
{ key: "revenue", header: "CA", sort: { href: "?impaye=1&sort=ca:asc", direction: "desc" } }
```

Premier clic : le plus grand ou le plus récent d'abord, l'ordre alphabétique pour un nom.

## Sélection multiple et actions groupées

```tsx
// La sélection est un state LOCAL (elle ne survit pas à un refresh, c'est voulu)
const [selected, setSelected] = useState<Set<string>>(new Set())
```

Règles :
- La case « tout sélectionner » ne coche que **la page courante**. Si une action peut porter
  sur l'ensemble du jeu filtré, le dire explicitement à l'utilisateur.
- Toute action groupée destructive passe par une confirmation (`feedback-patterns.md § Dialogs`)
  qui **annonce le nombre d'éléments** concernés.
- Le résultat d'une action groupée est **partiel par nature** : RLS peut refuser certaines
  lignes sans lever d'erreur. Afficher « X supprimés, Y refusés », jamais « supprimé » seul
  (`api-patterns.md § Bulk Operations`).
- Vider la sélection après l'action réussie.

## Les 3 états, toujours

- **loading** — `<Skeleton>` aux dimensions des lignes, pas un spinner centré (évite le CLS)
- **empty** — `<EmptyState>`, en distinguant « aucune donnée » de « aucun résultat pour ce filtre » (dans ce cas, proposer de réinitialiser les filtres)
- **error** — message + action de réessai, jamais un tableau vide silencieux

## Accessibilité

- `<table>` sémantique avec `<thead>`, `<th scope="col">` — pas une grille de `<div>`
- `aria-sort` sur l'en-tête trié
- Les cases de sélection ont un label accessible (`aria-label="Sélectionner la ligne X"`)
- Le tableau scrolle horizontalement dans un conteneur `overflow-x-auto` : le corps de page ne doit jamais scroller latéralement

## Règles

- **Vérifiable :** aucun `useState` pour le tri, les filtres ou la page — ils sont dans l'URL.
- **Vérifiable :** aucune pagination côté client sur un jeu de données non borné (pas de `.slice()` sur un fetch complet).
- Au-delà de ~50 colonnes-lignes visibles simultanément, virtualiser plutôt que paginer plus fin.
