---
name: dev
description: "Écrire ou explorer du code selon la méthode du projet : échelle, rayon d'impact, implémentation, tests, vérification, review, finalisation."
when_to_use: "Avant toute modification de code applicatif (correction de bug, ajout de fonctionnalité, réorganisation, implémentation de story) et pour toute exploration read-only du code. NE PAS déclencher pour une modification purement documentaire (docs/, .method/, .claude/rules/, README) : voir CLAUDE.md § Modifications documentaires. NE PAS déclencher pour répondre à une question sur une règle sans toucher au code : c'est le skill conventions. NE PAS déclencher sur 'audite' ou 'passe le projet en revue' : c'est le skill audit."
argument-hint: "[E01-S01 | next | description de ce qu'il faut faire]"
paths:
  - "src/**"
  - "tests/**"
  - "supabase/**"
  - "*.config.{ts,js,mjs}"
  - "package.json"
---

# dev : écrire du code

**Mode lecture** si la demande est de comprendre (« explique », « analyse », « où est ») : aucune écriture,
aucun check. Répondre par le flux principal avec `fichier:ligne`, les entrées et sorties, les dépendances, les
écarts aux règles. Ne pas enchaîner sur une implémentation. Sinon, mode écriture.

## 1. Échelle

Tableau de `CLAUDE.md § Échelle du changement`. En **Module**, proposer une story sans l'imposer :

> « Ça touche [surface] sur [n] fichiers. Je propose d'écrire une story d'abord (`plan`, niveau « story
> seule » : critères d'acceptation et tests attendus, sans toucher au PRD). Sinon je code directement. »

Refusée : rester en Module sans story. Registry, ADR et changelog restent dus. La review ne pourra plus
statuer « critère non livré » : le dire à ce moment-là.

## 2. Contexte

- **Lire les fichiers visés**, et un fichier voisin du même type avant d'en créer un : les règles de
  `.claude/rules/` qui les couvrent arrivent à ce moment-là, sans étape à part. Après un résumé de contexte,
  relire un fichier du domaine les ramène.
- **Story** (`E01-S01`, ou `next` dans `.method/sprint/status.md`) : la lire en entier, passer
  `.method/checklists/story-ready.md`, lire sa référence UI si elle n'est pas `N/A`.
- **Sans story** : reformuler en critères de succès vérifiables. Une ambiguïté se pose par
  `AskUserQuestion`. Dès Standard, proposer le plan avant d'éditer.
- `docs/architecture.md` : les sections concernées seulement.

### Rayon d'impact, dès Standard

Les quatre items de `CLAUDE.md § Avant de coder`, avant la première ligne : appelants (commande citée),
doublons, effet produit, consolidation. « Aucun autre appelant » se prouve par la commande.

Un seuil de `coding-standards.md § Consolider avant d'ajouter` franchi devient une question. Quand le skill
`design` prépare des maquettes, elle part dans le même `AskUserQuestion` : une seule interruption. Une
consolidation acceptée s'implémente, se vérifie et se commite **avant** la fonctionnalité, tests inchangés.

Un lot délégué l'est à l'agent `implementer` (`subagent_type: "implementer"`) : il rend ce rayon dans son
rapport et remonte la consolidation sans la trancher.

## 3. Implémenter

Ordre quand plusieurs couches bougent : migration, schémas Zod, services et Server Actions avec leurs tests,
composants, page et tests d'intégration, e2e si demandé. Les tests s'écrivent avec le code.

- **Comportement cassé** : d'abord un test qui le reproduit et qui échoue.
- **Réorganisation sans changement de comportement** : tests **identiques** avant et après. Zone sans test :
  les écrire avant.
- **Changement visible, Standard et plus** : skill `design` avant la première ligne. Le code part de la
  maquette choisie, tout écart au brief se justifie dans le rapport.
- **Changement visible, Micro** : une ligne de lecture de design (`ui-patterns.md § Lecture de design`).
- **Écran rendu** : `pnpm ui:shots <routes> <référence>`, `--ouvre` pour chaque tiroir ou dialogue. Ouvrir
  les captures 375 et 1280, claires et sombres, lire les mesures, corriger **avant** la review.

Une consolidation découverte en codant s'arrête là et se pose en question.

## 4. Vérifier

`pnpm type-check` à chaque itération, `pnpm verify` à la fin. Trois cycles au plus sur un même check, puis
remonter le blocage. Jamais de règle désactivée, de test sauté ni de type élargi pour passer.

## 5. Relire

- **Micro** : relire le diff face aux règles chargées, sans rapport.
- **Standard et Module** : skill `revue`. HAUTE et MOYENNE se corrigent, puis nouvelle vérification et
  nouvelle relecture, deux cycles au plus. Les BASSE se signalent, elles ne s'appliquent pas d'office.

## 6. Finaliser

| | Micro | Standard | Module |
|---|---|---|---|
| `docs/changelog.md` | si le comportement visible change | oui | oui |
| `component-registry.md` | non | si composant réutilisable | oui |
| Story, « Post-implémentation », et `.method/sprint/status.md` | non | si story | si story |
| ADR dans `docs/decisions/` | non | si invariant touché | si invariant touché |
| `docs/prd.md`, par `.method/checklists/prd-evolution.md` | non | si un parcours ou le modèle de données change | idem |

PRD : mettre à jour les seuls documents réellement touchés, sans cascader par principe. Story : passer
`.method/checklists/story-done.md` avant ✅ Done. Puis skill `commit-push`.
