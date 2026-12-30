---
paths:
  - "src/components/**/*table*.tsx"
  - "src/components/**/*list*.tsx"
  - "src/app/**/page.tsx"
---

# Tableaux et listes

`DataTable` (`src/components/data-table.tsx`) existe : en écrire un autre est un défaut HAUTE. Écran de
référence : `/design-system/liste`.

## Largeurs de colonnes

Un tableau sans règle de largeur répartit le vide au hasard : le nom est tronqué à côté d'une date
trois fois trop large. Chaque colonne déclare son rôle (`Column.width`) :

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

## Tri, filtres, page

- Tout est dans l'URL : la table est un Server Component, seuls les champs de filtre sont clients. Un
  en-tête de tri est un lien (`Column.sort`), filtres conservés, et porte `aria-sort`.
- Premier clic : le plus grand ou le plus récent d'abord ; l'ordre alphabétique pour un nom.
- Jamais de `.slice()` sur une lecture complète d'un jeu non borné : la page se demande au serveur
  (`api-patterns.md § Pagination`).

## Sélection et actions groupées

- `DataTable` n'a pas de sélection : chaque case ajoutée porte `aria-label="Sélectionner <nom de la ligne>"`.
- « Tout sélectionner » coche la page courante. Une action sur tout le jeu filtré le dit.
- La confirmation annonce le nombre d'éléments. Le résultat est partiel par nature, il se dit
  (`api-patterns.md § Bulk Operations`), et la sélection se vide après.

## États

Squelette aux dimensions des lignes. Vide : distinguer « aucune donnée » de « aucun résultat pour ce
filtre », qui propose de réinitialiser. Erreur : message et nouvel essai, jamais un tableau vide.
