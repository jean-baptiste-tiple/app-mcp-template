---
paths:
  - "src/components/**/*{dialog,confirm,delete,toast,sonner}*.tsx"
  - "src/app/**/*{dialog,confirm,delete,actions}*.tsx"
---

# Retours à l'utilisateur

## Quand utiliser quoi

| Situation | Réponse |
|-----------|---------|
| Action réussie ou échouée | Toast (`sonner`) : 5 s, 8 s pour une erreur, trois au plus |
| Champ invalide | Message sous le champ, jamais un toast |
| Information qui dure | `Alert` dans la page |
| Section qui n'a pas pu charger | `Alert` à sa place avec « Réessayer », le reste de la page reste ; page entière : `error.tsx` |
| Geste irréversible | `AlertDialog` |
| Rien à afficher | `EmptyState` (`src/components/empty-state.tsx`), le refaire est un défaut HAUTE |
| Chargement | Squelette de la forme du contenu ; bouton désactivé avec `aria-busy` pour une action |

## Dialogs de confirmation

- Pour une suppression, un envoi d'email ou tout geste irréversible. Pas pour enregistrer, naviguer ou un
  geste qui se défait.
- Le titre nomme l'objet (« Supprimer Garage Morel ? »), le texte liste ce qui disparaît avec lui, le bouton
  reprend le verbe. Annuler à gauche, destructif à droite.
- Une longue liste de ce qui sera supprimé va dans `DialogBody` : titre et boutons restent à l'écran
  (`ui-patterns.md § Surfaces flottantes`).
