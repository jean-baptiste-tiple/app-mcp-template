---
paths:
  - "src/**"
  - "widgets/**"
  - "supabase/**"
  - "scripts/**"
  - "tests/**"
---

# Code

ESLint et TypeScript appliquent déjà : 300 lignes par fichier, 150 par fonction, 4 paramètres, 3 niveaux
d'imbrication, ordre des imports, ni `any`, ni `enum`, ni `catch` vide. Rien de cela ne se revérifie à
la main.

## Où placer un fichier

| Dossier | Contenu |
|---------|---------|
| `src/app/(groupe)/` | Routes. `api/` : webhook, cron ou appel d'une autre application, jamais une mutation de l'interface |
| `src/components/ui/` | Shadcn, avec les ajouts du projet listés dans `component-registry.md` |
| `src/components/`, `src/components/<domaine>/` | Composants partagés, composants d'un domaine |
| `src/hooks/` | Hooks |
| `src/lib/services/` | Capacités métier : une fonction, appelée par tous les canaux |
| `src/lib/actions/`, `src/lib/schemas/` | Server Actions et schémas Zod, un fichier par domaine |
| `src/lib/utils/` | Fonctions pures |
| `src/types/` | `database.ts` généré, `index.ts` pour les types métier |
| `tests/unit/`, `tests/integration/`, `tests/e2e/` | Tests, jamais à côté du code |

Fichiers en kebab-case, Server Actions suffixées `Action`, schémas suffixés `Schema`.

## Réutiliser

- **Avant de créer un composant, un hook ou un util, lire `.method/conventions/component-registry.md`**,
  et y inscrire celui qu'on ajoute s'il est réutilisable.
- Un schéma Zod par entité, le même pour le formulaire, l'action et l'outil MCP. Son type vient de
  `z.infer`, jamais d'une seconde déclaration.
- Une surface nouvelle (fichier, prop, option, dépendance) porte ce qui casse sans elle aujourd'hui
  (`CLAUDE.md § Justifier une surface nouvelle`).

## Dates et montants

- L'affichage passe par `src/lib/utils/format.ts`, jamais par un `toLocaleString` local.
- Instant : `timestamptz` en UTC. Date sans heure (« 2026-12-02 ») : `timeZone: "UTC"` au formatage, sinon
  un fuseau négatif affiche la veille.
- Argent : centimes entiers, jamais un nombre à virgule. `formatCurrency` sur une facture ou une somme à
  réclamer, `formatWholeCurrency` sur un cumul ou une colonne de tableau.

## Consolider avant d'ajouter

Dès l'échelle Standard, avant la première ligne : regarder ce que la fonctionnalité fait à la zone
qu'elle touche. **Un seuil franchi devient une question à l'utilisateur**, jamais une note « refacto
écarté ».

| Seuil | Se constate par |
|-------|-----------------|
| La fonctionnalité écrirait une autre version d'un calcul, d'une règle métier, d'une requête, d'un format ou d'un composant qui existe déjà | recherche sur le concept, citée |
| Un composant ou une fonction partagée reçoit sa 3e option qui change son rendu ou son comportement | sa signature |
| Un 3e cas particulier sur le même type, statut ou rôle, dans une même fonction | ses `if` / `switch` |
| Un fichier dépasserait la limite de longueur | `max-lines` échouerait (`pnpm lint`) |
| Une table reçoit une 3e colonne qui ne vaut que pour une partie de ses lignes | la migration |
| La fonctionnalité contourne un comportement existant au lieu de le changer | la condition ou le commentaire qui contourne |
| La zone est déjà notée dans `docs/consolidations.md` | recherche des fichiers touchés dans ce document |

- **La question** (`AskUserQuestion`, avec celle des maquettes s'il y en a) : *ajouter tel quel*,
  *consolider d'abord*, *repenser* (une autre approche du problème, nommée). Chaque option dit en mots
  simples ce que l'utilisateur y gagne, ce que ça coûte maintenant et ce que ça coûtera ensuite. La
  recommandée en premier.
- **La consolidation est un commit à part, avant la fonctionnalité** : aucun changement visible, tests
  identiques avant et après, limitée à la zone touchée. Si elle échoue, elle s'annule seule.
- **Refusée**, elle s'ajoute à `docs/consolidations.md` (créé au premier refus : date, fichiers, constat,
  seuil) et se repose au prochain passage sur la zone. Faite, sa ligne s'efface.
- **Aucun seuil** : l'écrire avec les recherches faites. Pas de question.
- **Personne pour répondre** (session sans utilisateur) : ajouter tel quel, noter dans
  `docs/consolidations.md` et l'annoncer. Un refacto ne part jamais sans accord.

## Serveur et client

- `"use client"` se pousse au plus bas : le parent serveur lit les données, l'enfant client porte
  l'interaction. Les données arrivent en props, jamais par `useEffect` et `fetch`.
- Une erreur attendue se retourne (`{ error }`), elle ne se lance pas. Tout composant qui charge des
  données traite chargement, erreur et vide.

## Types et commentaires

- Une assertion `as` (hors `as const`) porte un commentaire disant pourquoi le type ne s'infère pas.
- Un `switch` sur un statut ou un type finit par un `default` contrôlé (`const jamais: never = statut`) : une
  valeur ajoutée plus tard casse la compilation au lieu de passer en silence.
- Un commentaire dit pourquoi (décision, piège, contournement), jamais ce que fait la ligne.
- Un composant exporté ne cumule pas plus de trois rôles parmi : lecture de données, état local, effet
  de bord, branchement de rendu, parcours d'une collection.
