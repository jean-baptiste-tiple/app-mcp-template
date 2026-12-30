# Migration v2 → v3 : règles chargées par Claude Code

> **Mode d'emploi.** Prompt à coller dans une session Claude Code ouverte sur un **projet dérivé** déjà en v2,
> après l'étape 1 ci-dessous, lancée depuis le template. Branche dédiée et arbre propre. Raison du changement :
> ADR-004 du template.

## 1. Depuis le template

1. Noter le `commit` de `.method/sync-state.json` du projet : `--apply` l'écrase, et l'étape 3 en a besoin.
2. `node scripts/sync-method.mjs <projet>`, lire le rapport, arbitrer, puis `--apply`. Les règles arrivent dans
   `.claude/rules/`. Les anciens fichiers de `.method/conventions/` ne sont ni supprimés ni écrasés : le rapport les
   liste en `retiré du template`, et dit lesquels le projet a modifiés.

---

Tu fais passer ce projet à la version 3 de la méthode. **La part du projet ne se perd pas** : tout ce qu'il a
ajouté ou modifié dans ses conventions et son `CLAUDE.md` se retrouve quelque part à la fin. Tu ne touches pas au
code métier.

## 2. Rendre les règles visibles de git

Dans `.gitignore`, si `.claude/*` y est ignoré, ajouter `!.claude/rules/`. Vérifier :
`git status --short .claude/rules` liste les fichiers. Dans `eslint.config.mjs`, ajouter
`"**/maquettes-temp/**"` aux `globalIgnores`.

## 3. Porter la part du projet

Pour chaque fichier de `.method/conventions/`, sauf `component-registry.md`, `tech-stack.md`, `mcp-patterns.md` et
`deployment-scaleway.md` :

1. Trouver ce que le projet y a ajouté : `git -C <template> show <commit noté>:.method/conventions/<fichier>`
   comparé au fichier du projet. Sans tampon : `git log --follow` sur le fichier, dans le projet.
2. Rien de propre : supprimer le fichier.
3. Une règle propre au projet : l'écrire dans `.claude/rules/projet-<domaine>.md`, avec ses `paths` en liste YAML
   entre guillemets, puis supprimer l'ancien fichier. Un fichier à part évite un conflit à chaque synchro.
4. Un domaine que le template ne porte plus (`datetime`, `i18n`, `feature-flags`, `monitoring`, `typescript`) et
   dont le projet se sert : même traitement, en gardant seulement ce que le projet a décidé.

`_index.md` : ses lignes propres au projet donnent les `paths` des nouveaux fichiers. Puis le supprimer.

## 4. `CLAUDE.md`

Repartir de celui du template (moins de 200 lignes) et y reporter la section Projet et les règles propres. Ce
qui ne vaut que pour certains fichiers va dans une règle, une procédure dans un skill. Lire l'ancien fichier
section par section et noter où chacune est allée.

## 5. Ce qui casse, et comment le voir

- `pnpm check:framework` signale les fichiers restés dans `.method/conventions/`, les sections citées qui n'existent
  plus et les chemins morts d'une règle. Les stories et ADR déjà écrits ne sont pas contrôlés : ils citent les
  règles de leur date.
- Dossiers déplacés (`src/features/*`) : adapter les `paths` dans `projet-<domaine>.md`, pas dans une règle du
  template.
- Dans une session **neuve**, lire un composant puis lancer `/context` : la règle d'interface doit y figurer.

## 6. Finir

Dire à l'utilisateur ce qui a été porté et où, ce qui a été supprimé, ce qui reste à arbitrer. Arbitrages finis :
`node scripts/sync-method.mjs <projet> --reviewed` depuis le template, **avant** `pnpm verify` et `commit-push` : il
réécrit le tampon, qui part dans le même commit.
