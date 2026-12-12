# Prompt audit — app-mcp-template — 2026-12-12

Guide : `/claude-api prompt-audit` (`shared/prompt-audit.md`, Claude Code 2.1.346), l'équivalent du
`/doctor prompt-audit` de l'article « Unhobbling agent harnesses » (claude.dev, 2026-12-08).
Rapport et diff **proposés**, rien n'est appliqué.

## Hypothèses (Step 0)

- **Racine** : `/home/user/app-mcp-template` (dépôt git, aucun lien symbolique trouvé).
- **Périmètre** : `CLAUDE.md`, `.claude/skills/*/SKILL.md` (9), `.claude/agents/*.md` (5),
  `.method/checklists/`, `.method/conventions/`, `.method/templates/` (scan par motifs, lecture ciblée),
  description du tool MCP `src/mcp/tools/get-status.ts` et son schéma. Starters (code) hors périmètre.
- **Modèle cible** : Claude Opus 5.5 (modèle qui exécute l'audit ; agents en `model: opus`). Les
  lignes qui ne s'adressent qu'à une session Fable sont jugées contre Claude Fable 5.2.
- **Historique git non utilisé** : git 2.43 installé, le guide exige 2.45 ou plus. La datation des
  lignes (blame) manque donc ; les conflits sont arbitrés par le contenu seul.
- .env files, credential files, private keys, and a coding agent's settings and MCP files are outside this audit, so a prompt or model ID kept in one may not have been checked.

## Synthèse

Surface globalement saine sur le registre : peu de majuscules d'insistance, aucun échafaudage de
raisonnement (« think step by step », scratchpad), descriptions de tool MCP au bon format (contrat,
quand l'utiliser, quand ne pas l'utiliser, retour). Les constats portent sur la structure :

1. **Délégation imposée** : « Fable ne modifie jamais `src/` ni `tests/` lui-même » est un mandat
   d'orchestrateur que le guide Fable 5.2 dit de revoir en premier (coût multiplié, souvent pour le
   même résultat).
2. **Sous-agents de relecture obligatoires** (`reviewer` dès Module, `design-critic` sur tout
   changement visible Standard+) : sur Opus 5.x, la vérification appartient à la boucle principale.
   Ce sont des gates posés par toi : signalés, pas réécrits.
3. **Conflit de règles** : `conventions` et `audit` disent que `wrap-up` écrit « après validation »,
   alors que `CLAUDE.md` et `wrap-up` disent « aucun accord préalable ».

Comptes : Groupe 1 : 4 · Groupe 2 : 5 · Groupe 3 : 0 · Groupe 4 : non applicable (aucun code qui
construit une requête LLM ; roster des 5 agents sans doublon).

This audit did not run your code or prompts, so it has not measured what any change does on your project. Test each change before you rely on it.

## Constats

### 1. Fait périmé : portée du contrôle des caractères invisibles — Haute
- **Lieu** : `CLAUDE.md:35`
- **Preuve** : « Contrôlable : `check:framework` refuse un caractère de contrôle dans `.method/`, `.claude/` et `CLAUDE.md` »
- **Motif** : Groupe 2, Volatile specifics.
- **Pourquoi** : `scripts/check-framework-invariants.mjs:100` contrôle aussi `docs/` depuis le 2026-12-07.
- **Action** : `rewrite` (proposé seulement).

### 2. Conflit : `wrap-up` écrit « après validation » ou sans accord — Haute
- **Lieu** : `.claude/skills/conventions/SKILL.md:28`, `.claude/skills/audit/SKILL.md:238` contre `CLAUDE.md:247`, `.claude/skills/wrap-up/SKILL.md:64` et `:98`
- **Preuve** : « candidate pour `wrap-up`, qui l'écrira après validation » / « Écrire dans `.method/`, `docs/` et `CLAUDE.md` ne demande aucun accord préalable »
- **Motif** : Groupe 2, Instructions that contradict each other (Blanket approval requirements).
- **Pourquoi** : deux règles opposées sur le même point ; chargées ensemble, le modèle retient souvent la plus prudente.
- **Action** : `flag`. La correction retirerait une demande d'accord : à toi de dire laquelle vaut. Si c'est `CLAUDE.md`, remplacer « après validation » par « et l'annoncera ».

### 3. Mandat de délégation de la session Fable — Moyenne
- **Lieu** : `CLAUDE.md:203-214`, `CLAUDE.md:225`, `.claude/agents/implementer.md:3`, `README.md:229`
- **Preuve** : « Session Fable — Fable ne modifie **jamais** `src/` ni `tests/` lui-même. Il découpe le travail en lots indépendants […] lance un `implementer` par lot »
- **Motif** : Groupe 1d, Standing delegation mandates (Mis-calibrated sub-agents) ; Groupe 2, pinned model names.
- **Pourquoi** : le mandat s'applique que le travail se découpe ou non ; chaque `implementer` relit `CLAUDE.md`, les conventions et le code, puis le pilote relit son rapport. Le guide Fable 5.2 (Behavioral shifts, Limit unneeded subagents / Review instructions written for earlier models) dit de revoir d'abord ces lignes. Le rôle attaché à un nom de modèle se dégrade aussi à chaque nouvelle version.
- **Action** : `rewrite` (hunk 3).

### 4. Sous-agents de relecture obligatoires — Moyenne
- **Lieu** : `.claude/skills/revue/SKILL.md:15-22`, `.claude/skills/revue/SKILL.md:83-88`, `.claude/skills/design/SKILL.md:44-53`, `CLAUDE.md` § Design system (« passe par le skill `design` »)
- **Preuve** : « Dès l'échelle Module, ou sur demande, le pilote lance l'agent `reviewer` » ; « la critique design est due […] lancer l'agent `design-critic` »
- **Motif** : Groupe 1d, Generic verification rituals / Standing delegation (Verification rituals, Mis-calibrated sub-agents).
- **Pourquoi** : sur Opus 5 / 5.5, les sous-agents de vérification sont la première source de sur-vérification (« Verification belongs in your main agent loop »). Mais ce sont des gates de revue posés volontairement : le guide interdit de les réécrire d'office.
- **Action** : `flag`. Test proposé : sur 5 à 10 chantiers Module réels, comparer coût total et défauts trouvés avec et sans `reviewer` / `design-critic`.

### 5. Filtre de prudence qui fait baisser le rappel de l'audit — Moyenne
- **Lieu** : `.claude/skills/audit/SKILL.md:16-19`, `.claude/skills/audit/SKILL.md:161-162`, `.claude/agents/auditor.md:21`
- **Preuve** : « **Dans le doute, supprimer le finding.** » ; « La précision prime sur le volume »
- **Motif** : Groupe 1a / guide Opus 5 « Severity filters still depress measured recall ».
- **Pourquoi** : Opus 5.x applique ces filtres à la lettre et tait des défauts réels. Le guide recommande de tout rapporter avec un niveau de confiance et de trier ensuite. Les questions d'auto-réfutation (garde en amont, section citée littéralement, test existant) sont des contrôles précis : elles restent.
- **Action** : `rewrite` (hunk 5).

### 6. Phrases toutes faites à prononcer — Moyenne
- **Lieu** : `.claude/skills/dev/SKILL.md:57-60`, `.claude/skills/plan/SKILL.md:47-53`, `.claude/skills/plan/SKILL.md:191-192`
- **Preuve** : « Formuler : > « Ça touche [surface] sur [n] fichiers — je propose d'écrire une story d'abord […] » »
- **Motif** : Groupe 1c, Example over-indexing (single gold output).
- **Pourquoi** : un exemple unique est le signal le plus fort d'un prompt : le modèle le récite, ton et longueur compris, au lieu de dire ce qui compte dans le cas présent.
- **Action** : `rewrite` (hunks 6a, 6b).

### 7. Insistance dans `plan` — Moyenne
- **Lieu** : `.claude/skills/plan/SKILL.md:14-18`
- **Preuve** : « > **RÈGLE CRITIQUE — zéro code, zéro commande système.** »
- **Motif** : Groupe 1a, Pressure language (Boosters).
- **Pourquoi** : la contrainte est réelle (règle absolue 7) ; le registre « CRITIQUE » n'ajoute rien sur un modèle actuel et la raison manque.
- **Action** : `rewrite` (hunk 7).

### 8. Routage par mots-clés du mode lecture — Moyenne
- **Lieu** : `.claude/skills/dev/SKILL.md:20-21`
- **Preuve** : « Si la demande contient `comprends`, `explique`, `analyse`, `explore`, `lis`, `où est` → mode lecture. Sinon, mode écriture. »
- **Motif** : Groupe 2, Wrong degrees of freedom / Trigger-case enumeration.
- **Pourquoi** : « explique pourquoi ça plante et corrige » bascule en lecture ; « ça marche ? » en écriture. Le reste de la méthode juge sur ce que le travail touche, pas sur les mots (`CLAUDE.md` § Échelle).
- **Action** : `rewrite` (hunk 8).

### 9. Archéologie d'incidents dans `CLAUDE.md` — Moyenne
- **Lieu** : `CLAUDE.md:35`, `:270`, `:293`, `:316`
- **Preuve** : « Vu deux fois le 2026-11-24 (treso-luciole, `check-framework-invariants.mjs`) » ; « (dev-sofrani, 2026-11-24) » ; « des annonces de gel d'app-pmo arrivaient dans treso-luciole » ; « (casalino-app oublié par la synchro du 2026-11-26) »
- **Motif** : Groupe 2, History narratives.
- **Pourquoi** : la règle tire son autorité de ce qu'elle prescrit ; le récit d'incident est relu à chaque session sans changer l'action. Les raisons techniques (« pnpm refait les liens… ») et les attributions « Demande / Décision JB » restent.
- **Action** : `remove` des parenthèses d'incident (hunks 9a à 9c ; `:35` est traité par le hunk 1).

### 10. Phrase relative à une version passée du hook — Basse
- **Lieu** : `CLAUDE.md:270`
- **Preuve** : « si sa copie est antérieure à ce correctif, ouvrir la session dans le worktree »
- **Motif** : Groupe 1d, Migration-relative phrasing.
- **Action** : `flag` : préciser quelle version du hook gère `cd <dir> &&` / `git -C`, ou retirer quand tous les dérivés sont synchronisés.

### 11. Sections de workflow ponctuel chargées à chaque session — Basse
- **Lieu** : `CLAUDE.md:308-353` (Mettre à jour un projet dérivé), `CLAUDE.md:271-307` (Plusieurs sessions)
- **Motif** : Groupe 2 (coût de chargement à chaque session) ; la seconde décrit en prose une coordination que `scripts/long-run.mjs` impose déjà en partie.
- **Action** : `flag` : déplacer la première dans un document lu à la synchro (une ligne de renvoi dans `CLAUDE.md`) ; passer la seconde à `/claude-api harness-audit`.

### 12. Règle de style « minimum de mots » — Basse
- **Lieu** : `CLAUDE.md:23-25`
- **Motif** : guide Fable 5.2, hard style rules (prose hachée).
- **Action** : `flag` : préférence explicite de ta part, à garder si le rendu te convient.

## Diff proposé (hunks indépendants)

### Hunk 1 — `CLAUDE.md:35` (constats 1 et 9)
```diff
-… (`C:\apps` y devient `C:` + BEL + `pps`, `'\n'` un vrai saut de ligne). Vu deux fois le 2026-11-24 (treso-luciole, `check-framework-invariants.mjs`). Contrôlable : `check:framework` refuse un caractère de contrôle dans `.method/`, `.claude/` et `CLAUDE.md`, `node --check` un script cassé.
+… (`C:\apps` y devient `C:` + BEL + `pps`, `'\n'` un vrai saut de ligne). Contrôlable : `check:framework` refuse un caractère de contrôle dans `.method/`, `.claude/`, `docs/` et `CLAUDE.md`, `node --check` un script cassé.
```

### Hunk 3 — `CLAUDE.md:203-214` (constat 3)
```diff
-## Qui exécute : Fable pilote, Opus écrit
-
-Le **modèle de la session** décide du rôle, pas la taille de la demande.
-
-- **Session Fable** — Fable ne modifie **jamais** `src/` ni `tests/` lui-même. Il découpe le
-  travail en lots indépendants, écrit pour chacun les critères vérifiables, lance un
-  `implementer` par lot — tous dans le même message quand les lots ne se touchent pas, pour
-  qu'ils tournent en parallèle — puis relit les diffs, arbitre, et porte la finalisation :
-  review, changelog, registry, `commit-push`. Restent à sa main : `docs/`, `.method/`, les
-  vérifications, les décisions.
-- **Session Opus** — pas de délégation imposée : Opus écrit lui-même, et délègue à un
-  `implementer` quand un lot est réellement parallélisable, pas par principe.
+## Qui exécute
+
+Le pilote écrit lui-même par défaut. Il délègue à un `implementer` quand le travail se découpe en
+lots indépendants assez gros pour payer le coût d'un sous-agent (modules sans fichier commun,
+chantiers parallèles) : un sous-agent relit `CLAUDE.md`, les conventions et le code, puis le
+pilote relit son rapport ; sur quelques fichiers, c'est plus cher que d'écrire. Chaque lot reçoit
+ses critères vérifiables ; les lots qui ne se touchent pas partent dans le même message. Restent
+au pilote : la relecture des diffs, les arbitrages, `docs/`, `.method/`, et la finalisation
+(review, changelog, registry, `commit-push`).
```
Et, au même titre : `CLAUDE.md:225` et `README.md:229` « (session Fable, ou lot parallélisable) » → « (lot parallélisable) » ; `.claude/agents/implementer.md:3` « Lancé par le pilote (session Fable, ou lot parallélisable d'une session Opus). » → « Lancé par le pilote quand un lot est parallélisable. »

### Hunk 5 — `.claude/skills/audit/SKILL.md:161-162` et `.claude/agents/auditor.md:21` (constat 5)
```diff
-**Dans le doute, supprimer le finding.** Le signaler en « angle mort » s'il mérite une
-vérification humaine.
+Un finding qui survit garde sa gravité ; un finding dont le doute n'est pas levé passe en
+« angle mort », avec ce qui reste à vérifier. Rien n'est supprimé sans avoir été réfuté.
```
```diff
-- La précision prime sur le volume : un faux positif coûte la confiance dans toute la liste.
+- Chaque finding porte sa confiance ; un doute non levé va en « angle mort », il ne disparaît pas.
```

### Hunk 6a — `.claude/skills/dev/SKILL.md:57-60` (constat 6)
```diff
-**Module** : proposer une story, ne pas l'imposer. Formuler :
-> « Ça touche [surface] sur [n] fichiers — je propose d'écrire une story d'abord (`plan`,
-> niveau « story seule » : AC et tests attendus, sans toucher au PRD). Les AC servent ensuite
-> de critère de review. Sinon je code directement. »
+**Module** : proposer une story, ne pas l'imposer. La proposition dit ce que le changement
+touche, ce que la story apporte (AC et tests attendus, sans toucher au PRD, qui servent ensuite
+de critère de review) et que le code part directement si l'utilisateur refuse.
```

### Hunk 6b — `.claude/skills/plan/SKILL.md:47-53` et `:191-192` (constat 6)
```diff
-**Le refus est une issue normale, pas un échec.** Formuler :
-> « Ça ne mérite pas un cadrage : pas de nouveau parcours, pas de changement de modèle de
-> données. Je passe directement en implémentation — dis-moi si tu veux une story quand même. »
-
-En **Évolution**, confirmer avant d'écrire :
-> « `docs/prd.md` est déjà rempli. Je fais évoluer le parcours [X] et je cascade sur ce qui est
-> réellement impacté — je ne recrée rien. OK ? »
+**Le refus est une issue normale, pas un échec** : dire pourquoi (pas de nouveau parcours, pas
+de changement de modèle de données), passer en implémentation, et laisser la story possible.
+
+En **Évolution**, confirmer avant d'écrire quel parcours évolue et que seul l'impacté est touché.
```
```diff
-> « Cadrage terminé. Je reprends en `dev` sur `E0X-SYY` — conventions rechargées par globs
-> plus les tags déclarés dans la story. »
```

### Hunk 7 — `.claude/skills/plan/SKILL.md:14-18` (constat 7)
```diff
-> **RÈGLE CRITIQUE — zéro code, zéro commande système.**
-> Ce skill ne modifie que des Markdown dans `docs/` et `.method/sprint/`. Interdit pendant un
-> cadrage : installer des dépendances, créer/modifier `.ts` `.tsx` `.js` `.css` `.json`, lancer
-> un build/lint/test, copier des fichiers de starter, créer des dossiers dans `src/`,
-> `supabase/`, `.github/`. L'installation technique est faite par `dev`, dans la story de setup.
+Un cadrage ne modifie que des Markdown dans `docs/` et `.method/sprint/` : pas de dépendance
+installée, pas de fichier de code ni de config, pas de build, lint ou test, pas de starter copié.
+L'installation technique se fait dans la story de setup, par `dev`, pour qu'elle soit vérifiée
+et revue comme du code.
```

### Hunk 8 — `.claude/skills/dev/SKILL.md:20-21` (constat 8)
```diff
-Si la demande contient `comprends`, `explique`, `analyse`, `explore`, `lis`, `où est` → mode
-lecture. Sinon, mode écriture.
+Mode lecture quand la demande ne demande aucune modification (comprendre, expliquer, localiser) ;
+mode écriture dès qu'elle en demande une, quels que soient les mots.
```

### Hunks 9a à 9c — `CLAUDE.md` (constat 9)
```diff
-… ce qui casse la session qui y travaille (dev-sofrani, 2026-11-24).
+… ce qui casse la session qui y travaille.
```
```diff
-   *(Décision JB 2026-11-25 : des annonces de gel d'app-pmo arrivaient dans treso-luciole.)*
+   *(Décision JB 2026-11-25.)*
```
```diff
-   son tampon `sync-state.json`, absent d'un dérivé encore jamais synchronisé (casalino-app oublié
-   par la synchro du 2026-11-26).
+   son tampon `sync-state.json`, absent d'un dérivé encore jamais synchronisé.
```

## Après application

- Hunks retenus : `pnpm verify:cached` (doc seule → `check:framework`).
- Mesure : rejouer 5 à 10 chantiers réels (une session Fable découpée, un audit) avant / après
  les hunks 3 et 5, un constat à la fois ; comparer coût total (sous-agents compris) et défauts
  trouvés.
