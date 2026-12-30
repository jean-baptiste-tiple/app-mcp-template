---
name: commit-push
description: "Commit et push : checks obligatoires (sans les rejouer s'ils viennent de passer), changelog, commit, push. Seul chemin autorisé : le hook bloque tout git commit/push direct."
when_to_use: "Dès que l'utilisateur demande d'enregistrer ou d'envoyer le travail : 'commit', 'push', 'pousse', 'envoie', 'c'est bon tu peux pousser', 'enregistre', 'sauvegarde ça'. Ou quand un chantier code est terminé et validé par une review. NE PAS déclencher au milieu d'une implémentation, ni sur une session de lecture seule."
argument-hint: "[message de commit optionnel]"
---

# commit-push : le seul chemin vers un commit

Le hook `.claude/hooks/enforce-git-gate.mjs` bloque tout `git commit` et `git push` lancé sans ce protocole.

1. **Checks** : `pnpm verify:cached`. Il rend la main tout de suite si le reçu couvre l'arbre, sinon il rejoue les
   quatre checks. D'autres sessions dans ce dossier : skill `verify`, § Plusieurs sessions sur le même checkout.
   Un échec se corrige, trois cycles au plus, puis se remonte.
2. **Diff** : `git status --short`, `git diff`, `git log --oneline -5`. Aucun fichier sensible (`.env`, clé,
   dump).
3. **Changelog** : une entrée par chantier en haut de `docs/changelog.md`. Une typo n'en mérite pas : le dire.

   ```markdown
   ## [AAAA-MM-JJ] — [Scope court]
   **Quoi :** ce qui a été fait
   **Pourquoi :** la raison, le contexte, la story
   **Fichiers :** chemins créés ou modifiés
   ```

4. **Commit** : `git add <fichiers explicites>`, jamais `-A`. Préfixe `fix:`, `feat:`, `refactor:`, `docs:`,
   `chore:` ou `perf:`, une ou deux lignes sur le **pourquoi**, puis les lignes d'attribution de la session.

   ```
   git commit -m "prefixe: message" -m "<attribution>" # checks-ok
   ```

   Le marqueur `# checks-ok` ne suffit pas : le hook vérifie que le reçu couvre l'état exact du code.
5. **Push** : `git push -u origin <branche> # checks-ok`. Panne réseau : quatre essais (2, 4, 8, 16 s).
6. **Dire le résultat** : checks, hash et message, branche poussée. La CI ne tourne que sur `main` et les pull
   requests : sur une autre branche, ne rien annoncer.

## Cas particuliers

- `--no-verify`, `--force`, `--force-with-lease` : bloqués, sans échappement. `--amend` : seulement sur demande.
- **`merge`, `rebase`, `revert`, `cherry-pick`, `am`** produisent des commits : même protocole, `pnpm verify` puis
  la commande suivie de ` # checks-ok`, `git rebase --continue` compris.
- **Push refusé, la branche distante a bougé** : `git fetch`, puis `git rebase origin/<branche> # checks-ok`. Le
  reçu porte sur le contenu, il reste valable. L'amont touche du code : relancer `pnpm verify` avant de pousser.
  Un conflit ou une divergence se remonte à l'utilisateur, jamais de force.
- **Autre dépôt** (`cd <dir> &&` ou `git -C <dir>`) : c'est le gate de ce dépôt-là qui juge, s'il suit cette
  méthode. Une commande par dépôt. Jamais commiter sur `main` si une branche de travail est attendue.
- **Worktree** : `pnpm install`, `pnpm verify` et `git commit` se lancent dedans. Jamais de `node_modules` relié à
  celui d'un autre checkout : pnpm le vide au run suivant. *(dev-sofrani, 2026-11-24.)* Le hook qui s'exécute est
  celui du checkout de la session : plus ancien que le worktree, ouvrir la session dans le worktree.
  L'avancer sur `main` sans commit à soi : `git stash -u`, `git reset --hard main`, `git stash pop`.
- Un commit légitime bloqué est un défaut du hook : le corriger avec son test, ne pas passer par un autre outil.
