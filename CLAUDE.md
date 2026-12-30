# CLAUDE.md : méthode de développement

## Projet

Next.js 16 (App Router), TypeScript strict, Tailwind v4, Shadcn/ui.

- **Canal MCP installé par défaut** (Claude, ChatGPT) : `src/mcp/`, endpoint `/api/mcp`, widgets dans
  `widgets/`, mode d'emploi `src/mcp/README.md`. Un produit sans serveur MCP est un écart, décidé au
  cadrage.
- **Zéro IA serveur** : les opérations intelligentes passent par le modèle de l'host
  (`mcp-patterns.md` § 4 bis). Un appel LLM serveur se décide par ADR.
- **Options**, chacune avec son README : base de données et auth (`.method/starters/supabase-auth/`,
  Supabase Cloud par défaut, hébergé par nos soins sur ADR) ; plateforme Otomata
  (`.method/starters/oto-platform/`), qui **remplace** le MCP du template (ADR-001) ; connecteur privé Oto
  (`.method/starters/oto-private-connector/`), une route `/api/v1` à clé d'API à côté du MCP (ADR-003).

## Style de réponse

- Réponses courtes, droit au but. Le minimum de mots possible.
- Pas de récap de ce que l'utilisateur vient de dire. Pas de tableau décoratif ni d'emoji sauf demande.
- Pas de « voici ce que j'ai fait », ni d'introduction, ni de transition. L'état du résultat, rien d'autre.

## Échelle du changement

Elle dépend de **ce que le changement touche**, jamais des mots de la demande. Dans le doute, la plus haute.

| Échelle | Reconnaissance | Process (détail : skill `dev`) |
|---------|----------------|--------------------------------|
| **Micro** | 1-2 fichiers, aucune surface nouvelle | code, type-check, relecture du diff |
| **Standard** | 3-5 fichiers, ou une fonction, un composant ou une action créés | + rayon d'impact, tests, skill `revue`, changelog |
| **Module** | route, table ou parcours nouveau, base modifiée, ou 6 fichiers et plus | **proposer une story avant de coder**, puis tout le Standard, registry, ADR si un invariant bouge |

Un changement visible dès Standard passe par le skill `design` **avant** le code. Aucun artefact n'est
obligatoire (maquette, story, base de données) : son absence se déclare, elle ne bloque pas.

**Besoin produit large** (nouveau module entier, plusieurs parcours, produit à cadrer) : proposer `/plan` et
attendre l'accord. Il ne se lance jamais seul, il réécrit PRD, architecture et stories.

## Avant de coder

- **Toute décision qui revient à l'utilisateur passe par `AskUserQuestion`, jamais par une phrase dans un
  récap** : demande à plusieurs lectures, arbitrage produit, refacto, option écartée coûteuse à rattraper.
  Chaque option dit sa conséquence et son coût, la recommandée en premier. Le filtre : des lectures
  différentes mènent à un travail matériellement différent. Le reste se tranche seul et s'écrit dans le
  récap. Un sous-agent ne tranche pas : il s'arrête et remonte la question au pilote.
- **Rayon d'impact dès Standard**, dans le plan ou la story, avant la première ligne :
  1. **appelants** de ce qui est modifié, avec la commande de recherche citée ;
  2. **doublons** : ce qui fait déjà la même chose, et le verdict (réutiliser, fusionner, laisser) ;
  3. **effet produit** hors de l'écran modifié : autre route, layout partagé, action appelée ailleurs,
     policy, webhook, cron, email, export. Un projet dérivé remplace cette liste par ses propres systèmes ;
  4. **consolidation** : les seuils de `coding-standards.md § Consolider avant d'ajouter`. Franchi, la
     question se pose : ajouter tel quel, consolider d'abord, repenser.
- **Edits chirurgicaux.** Chaque ligne changée trace à la demande. Code mort ou consolidation repérés : les
  signaler ou en faire une question, pas les glisser dans le diff.
- **Critères de succès vérifiables d'abord** : le test qui reproduit le bug, l'assertion qui valide.
- **Le dire avant d'exécuter** quand une approche plus simple existe ou qu'une dette évidente se crée.
- **Base à jour** (`git fetch`, écart avec `origin/main`) avant d'écrire dans `docs/`, `.method/` ou ici.
- **Un texte qui contient des antislashs s'écrit par Edit, Write ou un fichier de script** : un heredoc ou un
  `-c` réinterprète les échappements (`C:\apps` y perd son `\a`). `check:framework` refuse un caractère de
  contrôle.

## Justifier une surface nouvelle

Est une **surface** ce qu'il faudra ensuite lire, maintenir ou désapprendre : fichier, composant, hook,
abstraction, prop optionnelle, option, table, colonne, dépendance.

1. **Elle porte ce qui casse sans elle aujourd'hui**, en une phrase dans le récap. Un besoin au futur (« on
   pourrait vouloir », « pour rester générique ») ne la justifie pas : elle se retire.
2. **Dès Standard, le récap nomme l'option d'un cran plus simple écartée**, et pourquoi. Un cran plus simple : la
   même livraison avec une surface en moins (valeur en dur au lieu d'une option, composant étendu au lieu d'un
   nouveau, code en ligne au lieu d'une abstraction, aucune dépendance). Une seule solution présentée, c'est
   qu'aucun arbitrage n'a été rendu.

## Règles de code

- Les règles de `.claude/rules/` se chargent seules quand un fichier qu'elles couvrent est lu ou écrit. **Avant
  de créer un fichier, lire un fichier voisin du même type** : sinon la règle n'arrive qu'après l'écriture.
- **Avant de créer un composant, un hook ou un util** : `.method/conventions/component-registry.md`, puis
  `src/components/ui/`. **Avant de toucher à une dépendance** : `.method/conventions/tech-stack.md`.
- Ce qu'ESLint, TypeScript ou `check:framework` applique ne se répète pas en prose.

## Invariants techniques

1. **Server Components par défaut.** `"use client"` seulement pour un état, un effet ou un événement, au plus
   bas dans l'arbre.
2. **Server Actions pour les mutations.** Route Handler seulement pour un webhook, un cron ou une autre
   application. Chaque action : auth, Zod, exécution, revalidation, `{ data }` ou `{ error }`.
3. **Un schéma Zod = une source de vérité**, partagé par le formulaire, l'action et l'outil MCP.
4. **RLS sur toute table**, sauf ADR. Auth revérifiée dans chaque Server Action : le proxy ne suffit pas.
5. **Parité web et MCP par services partagés.** Une capacité métier est une fonction de `src/lib/services/`,
   appelée par la Server Action ou le Server Component, par l'outil MCP et par la route `/api/v1` si elle
   existe. Jamais de logique métier dans un outil ni dans une action.
6. **Deux `page.tsx` ne résolvent jamais le même chemin** une fois les segments `(...)` retirés : Next en
   choisit un en silence.

Modifier un invariant demande un ADR dans `docs/decisions/`.

## Design system

- Thème **neutre, à personnaliser par projet** : bloc « THÈME PROJET » de `src/app/globals.css`, documenté dans
  `docs/design/system.md`, aperçu sur `/design-system` avec quatre écrans de référence.
- Classes sémantiques seulement. Ni couleur numérotée, ni valeur brute, ni `dark:` de couleur.
- **Le texte visible est le plus court possible**, chaque colonne a la largeur de son contenu, l'écran est
  aussi dense que sa référence. **Aucun tiret cadratin dans une chaîne visible.**
- Un écran est terminé quand ses captures à 375, 768 et 1280 px, claires et sombres, tiroirs ouverts
  (`pnpm ui:shots`), ont été regardées et comparées à l'écran de référence.

## Qui exécute

- **Session Fable** : Fable pilote, il ne modifie jamais `src/` ni `tests/`. Il découpe en lots
  indépendants, écrit leurs critères vérifiables, lance un `implementer` par lot dans un même message, relit
  les diffs et porte la finalisation.
- **Session Opus** : Opus écrit lui-même, et délègue un lot seulement s'il est réellement parallélisable.
- Un rôle de `.claude/agents/` se lance par son nom, jamais par un agent générique. Le pilote transmet la
  tâche, l'échelle, les critères et les fichiers ; la méthode est dans le fichier de l'agent.
- **Produire et juger restent séparés** : `design-critic` et `reviewer` ne reçoivent jamais le raisonnement
  de celui qui a produit.

## Vérifier, commiter, pousser

- Pendant l'implémentation : `pnpm type-check`. À la fin : `pnpm verify`, seul chemin qui écrit le reçu. Jamais
  les quatre checks séparément.
- **Le commit et le push passent par le skill `commit-push`.** Un hook bloque tout `git commit` ou `git push`
  direct, un reçu qui ne couvre pas l'état du code, `--no-verify` et `--force`. Un commit légitime bloqué est
  un défaut du hook, à corriger avec son test : il ne se contourne ni par PowerShell ni par un sous-shell.
- **D'autres sessions travaillent peut-être dans ce dossier** : avant un run long (`verify`, `build`,
  `test:e2e`), skill `verify`, § Plusieurs sessions sur le même checkout.
- **Ce qui n'est vérifié par aucune machine** : un ADR posé sur un invariant touché, le registry consulté,
  l'échelle bien estimée. Dans le doute, le dire.

## Après une erreur

Corriger l'instance ne solde pas l'erreur. Dans la foulée du fix, écrire la garde **là où elle sera relue au
bon moment**, et l'annoncer. Une erreur avérée suffit, pas besoin de deux occurrences.

| Apprentissage | Emplacement |
|---|---|
| Règle technique manquante ou fausse | la règle du domaine dans `.claude/rules/` |
| Point absent de la review, story acceptée trop floue | `.method/checklists/` |
| Composant recréé au lieu de réutilisé | `.method/conventions/component-registry.md` |
| Invariant flou ou violé | ADR et `docs/architecture.md` |
| Piège propre au projet | ce fichier |

Une garde se **contrôle**, par une machine ou par une citation en review : « toute affirmation porte sa source »
oui, « être rigoureux » non. Si le fichier devient trop long, élaguer plutôt qu'empiler.

## Modifications documentaires

Éditer `docs/`, `.method/`, `.claude/rules/` ou ce fichier sans toucher au code ne déclenche aucun skill.

1. **Aucun accord préalable, mais aucune écriture silencieuse** : le récap nomme le fichier, la section et la
   règle en une phrase. Une règle qui en contredit une autre la **remplace**.
2. `pnpm check:framework` reste dû (`pnpm verify:cached` ne lance que lui sur de la doc seule).
3. Une entrée de `docs/changelog.md` seulement si un lecteur doit faire quelque chose de différent.
4. **Ce fichier reste sous 200 lignes** : une règle propre à certains fichiers va dans `.claude/rules/`, une
   procédure dans un skill.
