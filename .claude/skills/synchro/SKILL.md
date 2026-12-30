---
name: synchro
description: "Porter la méthode du template vers un projet dérivé, sans perdre ce que le projet a personnalisé. Ce skill reste dans le template : il n'est pas copié dans les dérivés."
when_to_use: "Quand l'utilisateur demande de synchroniser, mettre à jour ou diffuser la méthode dans un ou plusieurs projets : 'synchro les dérivés', 'mets à jour treso-luciole', 'porte la méthode dans app-pmo'. NE PAS déclencher pour modifier la méthode du template elle-même."
argument-hint: "[chemin du projet dérivé]"
---

# synchro : porter la méthode vers un projet dérivé

`scripts/sync-method.mjs` se lance depuis le template et suit `.method/sync-manifest.json` : `owned`, le template
fait foi ; `merge`, contenu mixte, jamais écrit sans `--take` ; le reste appartient au projet.

0. **Liste des dérivés** : tout dépôt qui a un dossier `.method/`. Pas ceux qui ont un tampon `sync-state.json` :
   il manque à un dérivé encore jamais synchronisé. *(casalino-app oublié, 2026-11-26.)*
1. **Rapport** : `node scripts/sync-method.mjs <dépôt>`, rien n'est écrit. `--diff <chemin>` (répétable) montre le
   diff d'un fichier, sans rien écrire.
2. **Écriture** : `--apply` écrit `nouveau` et `à jour sûr`, et le tampon.
   - `--take <chemin>` écrase un fichier `modifié par le projet` ou `merge sans part projet`, **seulement après
     avoir lu son `--diff`** : sinon la part du projet est perdue.
   - `--exclude <chemin>` refuse durablement un fichier du template.
   - `--reviewed`, en dernier, quand fusions et arbitrages sont finis : il note la version confrontée de chaque
     fichier laissé en place. Un fichier en attente d'arbitrage l'interdit, il disparaîtrait des rapports.
3. **À la main dans le dérivé, avant `--reviewed`** : fusionner les fichiers `merge` listés ; supprimer les `retiré
   du template` après en avoir porté la part du projet ; supprimer les `doublon à supprimer à la main`.
4. **`pnpm verify` dans le dérivé**, puis son propre `commit-push`.

## Statuts du rapport

| Statut | Sens |
|--------|------|
| `nouveau`, `à jour sûr` | Absent du dérivé, ou inchangé depuis la dernière synchro : `--apply` l'écrit |
| `modifié par le projet` | À lire et à arbitrer |
| `modifié par le projet, template inchangé` | Part du projet déjà gardée, rien de neuf : compté, pas listé |
| `retiré du template` | Jamais supprimé par le script |
| `propre au projet`, `exclu par le projet` | Jamais touché |
| `doublon à supprimer à la main` | Copie d'un fichier que le template écrit ailleurs (ADR hors de `socle/`) |
| `merge sans part projet` | Toutes les lignes du dérivé existent dans le template : `--take` est sans perte |

## Ce que le template doit tenir

- Un fichier qui doit voyager s'ajoute au manifeste. `check:framework` refuse un glob `owned` mort, une règle ou un
  document de `.method/conventions/` ni `owned` ni `merge`.
- Les ADR du template arrivent dans `docs/decisions/socle/` du dérivé. Un document qui voyage les cite par leur
  numéro seul (« ADR-001 »), et ne cite jamais le chemin du manifeste.
- Un changement que le script ne sait pas porter a sa note de migration dans `docs/` (`docs/migration-v3.md`).
