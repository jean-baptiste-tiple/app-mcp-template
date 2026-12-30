---
paths:
  - "src/lib/actions/**"
  - "src/lib/services/**"
  - "src/app/api/**"
---

# Actions, services et routes

## Pattern Server Action standard

Une mutation de l'interface est une Server Action, un adaptateur fin autour d'un service. Dans l'ordre :

1. auth (`getUser()`, sinon `redirect("/login")`), même si le proxy ou la page l'a déjà vérifiée ;
2. validation (`schema.safeParse`, jamais `.parse`) ;
3. appel du service de `src/lib/services/`, qui porte la règle métier ;
4. revalidation du cache ;
5. retour `{ data }` ou `{ error }`.

Les Route Handlers servent aux webhooks, aux crons et aux autres applications. Aucune protection de Next
ne les couvre : signature ou clé vérifiée en première instruction, sur le corps brut (`request.text()`).

## Type de retour standard

`ActionResult<T> = { data: T; error?: never } | { data?: never; error: string }`.

**`redirect()` et `notFound()` sont des exceptions** : un `catch` générique les avale, la session est
créée et l'utilisateur reste sur le formulaire. Les appeler après le `try/catch`, ou commencer le `catch`
par `unstable_rethrow(error)`.

## Error Handling

Le message rendu au client est une constante du fichier, ou `handleSupabaseError(error)`
(`src/lib/supabase/errors.ts`). `error.message`, `details` et `hint` contiennent des noms de
tables : ils se journalisent côté serveur, ils ne se rendent jamais.

## Pagination

- Côté serveur, par `.range()` et `count: "exact"`. Au-delà de 50 000 lignes, `count: "estimated"` : le
  compte exact relit toute la table à chaque page.
- `max_rows` de `supabase/config.toml` tronque une page trop grande sans erreur.
- Curseur (défilement infini) : **toujours composé**, `(created_at, id)`, avec son index. Un curseur sur
  `created_at` seul saute les lignes insérées au même instant.

## Search & Filter

- Aucune valeur de l'URL n'arrive à `.order()`, `.eq()`, `.select()` ou `.ilike()` sans schéma Zod. Le tri
  est un `z.enum` : un nom de colonne libre laisse énumérer la base.
- `%`, `_` et `\` s'échappent avant `.ilike()` : `` q.replace(/[%_\\]/g, "\\$&") ``.

## Cache

- Les requêtes authentifiées ne sont pas mises en cache, c'est voulu. Une donnée en cache est publique par
  définition : pas de `cookies()` ni de client serveur dans `unstable_cache`, un client anonyme et une
  policy lisible par `anon`.
- `revalidatePath` après une mutation qui change une page ; des tags par entité dès qu'une donnée s'affiche sur
  plusieurs : `` updateTag(`project:${id}`) `` dans une Server Action, `revalidateTag(tag, "max")` ailleurs.

## Bulk Operations

Un `DELETE` ou un `UPDATE` refusé par la RLS ne lève aucune erreur : il touche zéro ligne. L'opération
finit par `.select("id")`, compare les lignes rendues à celles demandées, et le résultat dit « 8
supprimés, 2 refusés ».
