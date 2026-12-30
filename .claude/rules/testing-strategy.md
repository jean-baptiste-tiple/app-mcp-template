---
paths:
  - "tests/**"
  - "vitest.config.mts"
  - "playwright.config.ts"
---

# Tests

- **Unit** (`tests/unit/`) : services, actions, schémas, hooks, utils. **Intégration**
  (`tests/integration/`) : un composant rendu, rempli, envoyé. **E2E** (`tests/e2e/`) : les parcours
  critiques, un fichier par fonctionnalité.
- Jamais à côté du code : sous `src/`, un test charge les règles des composants et perd l'exemption de
  longueur d'ESLint.
- On simule les frontières (base, API, horloge), jamais le code testé. Un test tient seul et attend un état
  (`findBy`, `waitFor`), pas une durée.
- `describe` nomme l'unité, `it` décrit un comportement, en anglais. Requêtes par rôle et nom accessibles.
- Ne se testent pas : les composants Shadcn d'origine, une classe CSS, une capture de tout un écran.

## E2E

- Trois projets, `chromium`, `mobile` et `dark` : chaque spec tourne dans les trois.
- `smoke.spec.ts` (débordement à 375, axe) et `overlays.spec.ts` (surfaces avec un contenu long, écran bas)
  parcourent des listes : **une route du parcours principal ou une surface nouvelle s'y ajoute**.
- Sur une base locale ou de staging, jamais celle de production, avec un jeu de données rejouable.
- Avant chaque mise en production, pas à chaque push.
