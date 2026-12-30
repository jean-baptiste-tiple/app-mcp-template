---
paths:
  - "src/components/**/*.tsx"
  - "src/app/**/*.tsx"
  - "widgets/**/*.tsx"
  - "src/app/globals.css"
---

# Accessibilité (WCAG 2.2 AA)

Axe tourne sur les pages réelles, en clair et en sombre (`pnpm test:e2e`). Ce fichier porte ce qu'il ne
voit pas.

## Clavier et focus

- Interactif = `<button>` ou `<a>`. Un `onClick` sur un `div` ou un `span` est un défaut.
- `outline-none` seulement avec `focus-visible:ring-*` sur le même élément. Aucune règle de focus globale.
- Après une suppression, le focus va à l'élément suivant ou au titre de la liste ; à la fermeture d'un
  dialogue ouvert par état ou depuis un menu, `useReturnFocus`.

## Formulaires

- Label lié (`htmlFor` et `id`), erreur liée (`aria-describedby`) et annoncée (`role="alert"`), groupe de
  champs en `fieldset` et `legend`. `Form` de Shadcn le fait : ne pas le refaire à la main.

## Images

- `alt` descriptif, vide si l'image est décorative. Icône seule : `aria-label` sur le bouton et
  `aria-hidden` sur l'icône ; icône à côté d'un texte : `aria-hidden`.

## Changements annoncés

- Résultat d'une action hors du focus : `role="status"`. Échec : `role="alert"`. Contenu replié :
  `aria-expanded` et `aria-controls`.

## Couleurs & Contraste

- La couleur seule ne porte jamais une information : icône ou texte avec elle.
- 4,5:1 pour un texte, 3:1 pour une bordure ou une icône utile. La mesure porte sur la paire réellement
  affichée (`text-muted-foreground` sur `bg-card`), dans les deux thèmes : relancer `pnpm test:e2e` après
  tout changement de couleur dans `src/app/globals.css`. 4,4:1 ne se voit pas à l'œil.
