---
name: revue
description: "Code review adossée aux règles du projet : confronte chaque fichier du diff aux règles de .claude/rules/ qui le couvrent et indexe la gravité sur la source citée."
when_to_use: "Après une implémentation qui dépasse 2 fichiers ou crée une surface (route, table, Server Action, composant, fonction exportée), avant la finalisation. Et à toute demande de RELECTURE : 'review', 'relis', 'c'est correct ?', 'ça respecte les conventions ?'. Un 'vérifie' seul, 'ça compile ?', 'lance les tests' demande d'exécuter des commandes, pas de relire : c'est verify. NE PAS déclencher en lecture seule, sur une modification purement documentaire, ni sur un changement micro d'1-2 fichiers sans nouvelle surface : une relecture inline du diff suffit."
allowed-tools: Read, Grep, Glob, Bash
---

# revue : confronter le code aux règles écrites

Chaque problème pointe une règle écrite ou un critère de la story. Sans source, c'est une suggestion : elle ne
bloque pas.

**Qui relit.** En Standard, le contexte courant. **Dès Module**, ou sur demande, l'agent `reviewer`
(`subagent_type: "reviewer"`) à contexte neuf : il reçoit le périmètre, la demande ou la story et le récap des
surfaces nouvelles, jamais le raisonnement de l'implémenteur. Son rapport est celui de cette review ;
l'étape 6 reste au pilote.

## 1. Périmètre

`git status --short`, `git diff --name-only`, `git diff --name-only --cached` ; travail déjà commité :
`git diff --name-only origin/main...HEAD`. Pour un fichier supprimé, vérifier qu'aucune référence ne subsiste.

## 2. Demande

La story (critères, tests attendus, référence UI), ou la demande telle qu'elle a été formulée : c'est elle qui
définit ce que le diff a le droit de contenir. `docs/architecture.md` seulement si un invariant est touché.

## 3. Lecture

- **Lire chaque fichier du périmètre en entier avec l'outil Read**, pas seulement le diff : les règles de
  `.claude/rules/` qui le couvrent se chargent à ce moment-là. Une lecture par `git show` ou `grep` n'en charge
  aucune.
- **Un écran est touché** : lire aussi ses captures (celles de `dev`, sinon `pnpm ui:shots`), au moins 375 et
  1280 px en clair et en sombre. Sans capture, le verdict est ❌ (`code-review.md § Preuve visuelle`).
- **Changement visible Standard et plus** : la critique du `design-critic` est due. Si le skill `design` ne l'a
  pas rendue, la lancer (`subagent_type: "design-critic"`) avec le brief, les routes, les captures avant et
  celles de la maquette. Ses HAUTE et MOYENNE entrent dans le tableau.

## 4. Confrontation

1. Dérouler chaque règle chargée sur les fichiers qu'elle couvre. Une règle sans objet s'ignore en silence.
2. Passer `.method/checklists/code-review.md`, qui ne porte que le transverse.
3. Vérifier les critères de la story, ou l'adéquation à la demande.

Ne pas re-signaler ce que `pnpm verify` attrape.

**Gravité**, indexée sur la source :

| Gravité | Condition |
|---------|-----------|
| 🔴 **HAUTE** | Source violée **et** impact : sécurité, perte de données, build cassé, critère non livré, livraison qui ne correspond pas à la demande |
| 🟠 **MOYENNE** | Source violée, sans impact immédiat |
| 🔵 **BASSE** | Aucune source : un avis, jamais corrigé d'office |

**Sources citables** : `<règle>.md § <section>`, `CLAUDE.md § <section>`, `checklists/<fichier>.md § <section>`,
un critère de la story. Vérifier que la section existe avant de l'écrire. Une règle qui manque se remonte en
BASSE, « règle à créer ».

## 5. Sortie

```
## Review : [Story ID | demande]

Périmètre : <n> fichiers
Règles    : <fichiers de .claude/rules/ chargés par la lecture>
Arbitrage : <option d'un cran plus simple écartée>, <raison> ; ou « aucune surface nouvelle »
Consolidation : <seuil franchi, réponse de l'utilisateur, commit> ; ou « aucun seuil : <recherches> »
Captures  : <chemins lus, une phrase par largeur> ; ou « aucun écran touché »
Design    : <variante choisie ou « sans maquette (`ajouter`) »>, <verdict>, <n> cycle(s), brief en <lieu> ; ou « Micro »

| # | Gravité | Fichier:ligne | Règle | Problème | Correctif |
|---|---------|---------------|-------|----------|-----------|
| 1 | 🔴 HAUTE | src/lib/actions/x.ts:12 | api-patterns.md § Pattern Server Action standard | Mutation sans vérification d'identité | `getUser()` en première instruction |

HAUTE : 1 · MOYENNE : 0 · BASSE : 0
❌ CHANGES REQUESTED
```

✅ **APPROVED** si 0 HAUTE et 0 MOYENNE. Un tableau vide est une réponse valable : ne rien inventer. La ligne
Arbitrage absente, ou sans option nommée, vaut MOYENNE (`code-review.md § Arbitrage de complexité`).

## 6. Suite

- **❌** : corriger HAUTE et MOYENNE, `pnpm verify`, relire. Les BASSE se listent à l'utilisateur.
- **✅** : finaliser (skill `dev`, étape 6).

Deux cycles sans converger : s'arrêter et remonter.
