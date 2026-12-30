---
name: verify
description: "Lance les 4 vérifications du projet via `pnpm verify` (cohérence de la méthode, type-check, lint, tests), puis écrit le reçu qui évite de les rejouer au commit."
when_to_use: "Quand l'utilisateur demande d'EXÉCUTER les vérifications : 'vérifie', 'ça compile ?', 'lance les tests', 'tout passe ?'. Et après avoir appliqué des corrections issues d'une review. NE PAS déclencher pour un commit : commit-push inclut déjà ces checks et réutilise le reçu. NE PAS déclencher sur une demande de relecture ('relis', 'review', 'c'est correct ?') : c'est revue."
---

# verify : les checks, et le reçu

```
pnpm verify          # check:framework, type-check, lint, test, puis écrit le reçu
pnpm verify:cached   # ne rejoue que si l'arbre a bougé depuis le reçu
```

- **Jamais les quatre commandes séparément** : seul `pnpm verify` écrit le reçu, sans lequel le hook refuse le
  commit. Au premier plan, sans pipe ni redirection : les erreurs sont en fin de sortie.
- **Doc seule** : `verify:cached` ne lance que `check:framework` quand tout ce qui diffère de HEAD est un `.md`
  sous `.method/`, `docs/`, `.claude/skills/`, `.claude/agents/`, `.claude/rules/`, ou `CLAUDE.md` et
  `README.md` à la racine. Son reçu ne vaut que pour un commit de doc et le rebase qui le suit.
- **Hors reçu** : `pnpm test:e2e` (avant une mise en production, ou si la story le demande), `pnpm build`,
  `pnpm ui:shots`, `pnpm mcp:smoke`.
- **La CI** lance `pnpm build` sur `main`, et ajoute les quatre checks sur une pull request.
- Test cassé : distinguer ce que le code livré a cassé (à corriger) d'un test déjà instable (à signaler).
- Trois cycles de correction au plus par check, puis remonter le blocage. Ne jamais désactiver une règle, sauter
  un test ni élargir un type pour passer : c'est une décision de l'utilisateur.

Sortie : une ligne par check, avec le nombre de tests ou d'erreurs. Un check en échec ne s'écrit jamais OK.

## Plusieurs sessions sur le même checkout

Plusieurs conversations travaillent souvent en même temps dans ce dossier : un run long se fait une fois, pour
tout le monde.

**L'outillage** (`scripts/long-run.mjs`, hook `coordinate-sessions.mjs`) :

- `verify`, `build`, `test:e2e`, `ui:shots` et `mcp:smoke` tournent un à la fois ; le suivant attend.
- `verify` et `build` **gèlent** le checkout : ils attendent que les autres sessions n'écrivent plus depuis 30 s
  (5 min au plus), puis le hook refuse leurs `Edit` et `Write`. Une session bloquée lance
  `node scripts/long-run.mjs wait`, puis réessaie. Elle ne contourne pas par Bash.
- Un `verify` qui a attendu celui d'une autre session ne rejoue rien si le reçu couvre déjà l'arbre.
- `node scripts/long-run.mjs status` montre le run en cours et les sessions qui écrivent.

**Chaque session** :

1. **N'écrire qu'aux sessions de CE checkout** : celles que `status` montre, ou dont le nom commence par le nom
   du dépôt (`treso-luciole-72` pour `treso-luciole`). Jamais à toutes les sessions de `ListAgents`, jamais sur
   un autre dépôt. Aucun destinataire identifié : ne rien envoyer, le gel suffit. *(Décision JB 2026-11-25.)*
2. **Avant un run long**, les prévenir (`SendMessage`) : « je gèle pour `verify` dans 1 min : finissez l'écriture
   en cours, ou dites si vous devez attendre ou si j'inclus votre travail ». Attendre les réponses, 1 min au plus.
3. **Besoin du même run** : répondre « inclus-moi » et attendre le résultat, ne pas en lancer un second.
4. **Après**, envoyer le résultat : OK et reçu écrit, ou KO avec les erreurs de chacune. Chacune corrige les
   siennes, puis un seul nouveau run.
5. **Commiter** ses propres fichiers (`git add` explicite), s'ils ne dépendent pas du travail non fini d'une autre.
