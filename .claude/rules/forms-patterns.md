---
paths:
  - "src/lib/schemas/**"
  - "src/components/**/*form*.tsx"
  - "src/app/**/*form*.tsx"
---

# Formulaires

## Principe

- Un schéma dans `src/lib/schemas/`, écrit avec `zod/v4` (l'import de `"zod"` est refusé par ESLint) : le
  même objet sert à React Hook Form, à l'action et à l'outil MCP.
- `useForm` avec `zodResolver`, `mode: "onTouched"`, `defaultValues` complets, envoi dans `useTransition`.
  Jamais `mode: "onBlur"` : une date ou une option choisie dans une surface flottante ne quitte pas le champ,
  l'ancienne erreur resterait sous la bonne valeur.
  Formulaire sans validation client : `<form action={…}>` avec `useActionState`, qui marche avant
  l'hydratation. Jamais `onSubmit` et `fetch("/api/…")`.
- Écran de référence : `/design-system/formulaire`.

## Champs

- `Combobox` et `DatePicker` dans `FormControl` reçoivent `ref={field.ref}`, `onBlur`, `value` et
  `onValueChange={field.onChange}` : sans `ref`, le focus ne va pas au champ en erreur.
- Une date est une chaîne ISO validée par `z.iso.date()`, jamais un `Date`.
- Longueurs bornées (`.max()`), valeurs fermées en `z.enum`. Mot de passe : 72 caractères au plus, bcrypt
  ignore la suite.

## Erreurs

- Sous le champ concerné ; l'erreur globale par `setError("root", …)` et `role="alert"`.
- Une action peut aussi **rejeter** (réseau coupé) : `try/catch`, `unstable_rethrow(error)`, puis
  `setError("root", …)`. Sinon `error.tsx` remplace la page et la saisie est perdue.
- Unicité : la vérification en cours de frappe (400 ms de délai) est un confort. La garantie est la
  contrainte `UNIQUE`, dont l'erreur `23505` devient un message sur le champ.

## Mise à jour optimiste

`useOptimistic`, appelé dans la transition, pour un geste rapide qui échoue rarement (cocher,
réordonner). L'échec fait disparaître l'élément : l'erreur s'affiche toujours. Ailleurs, un état
d'attente franc.

## Double envoi

`useTransition` désactive le bouton mais ne protège pas le serveur : une création facturable ou
irréversible suit `security-patterns.md § Idempotence`.
