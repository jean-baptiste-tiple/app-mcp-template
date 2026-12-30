# ADR-004 — Règles de code chargées par Claude Code

| Champ | Valeur |
|-------|--------|
| **Date** | 2026-12-30 |
| **Statut** | Accepté (JB, 2026-12-30) |
| **Décideur(s)** | JB |

## Contexte

Les conventions vivaient dans `.method/conventions/`. Un tableau associait des chemins à des tags et les tags à
des fichiers ; chaque skill demandait à l'agent de lire ce tableau, d'en déduire les fichiers, de les lire en
entier et d'annoncer la liste. Mesuré le 2026-12-30 :

- modifier une page et un tableau demandait 11 documents et 2 355 lignes, avant un `CLAUDE.md` de 382 lignes ;
- rien ne prouvait que la lecture avait eu lieu, seulement qu'elle était annoncée ;
- les sous-agents refaisaient tout le parcours.

La documentation de Claude Code conseille moins de 200 lignes pour `CLAUDE.md` (« Longer files consume more
context and reduce adherence »), et charge d'elle-même les fichiers de `.claude/rules/` dont les `paths` couvrent
un fichier lu ou écrit ([mémoire](https://code.claude.com/docs/en/memory)). Vérifié ici sur la version 2.1.358, y
compris dans les sous-agents.

## Décision

- Une règle de code est un fichier de `.claude/rules/`, avec ses `paths`, de 250 lignes au plus. C'est la seule
  source du routage : ni tableau, ni tag, ni annonce.
- `.method/conventions/` ne garde que les documents lus à la demande : registry, stack, guide MCP, hébergement
  souverain.
- `CLAUDE.md` reste sous 200 lignes : ce qui vaut pour toute tâche. Une procédure va dans un skill.
- Une règle dit ce que le modèle ne ferait pas de lui-même, ou ce que ce projet a décidé. La taille est un
  effet, pas un but : une consigne utile reste, même si le fichier s'allonge (JB, 2026-12-30).
- Le `designer` et le `design-critic` ne chargent pas `CLAUDE.md` (`omitClaudeMd`) : ils reçoivent les règles
  d'interface et leur propre méthode.

## Conséquences

### Positives

- Même exemple : 5 règles et environ 420 lignes. Une Server Action et son schéma : environ 310 au lieu de 1 087.
- Le chargement ne dépend plus de la mémoire de l'agent, et la même source sert à écrire, relire et auditer.

### Négatives

- La règle arrive **après** la première écriture d'un fichier nouveau : `CLAUDE.md` demande de lire d'abord un
  fichier voisin.
- Une lecture par `grep` ou `git show` ne charge rien : `revue` et `audit` imposent l'outil Read.
- Le contenu retiré (exemples de code, préoccupations non installées) n'existe plus que dans l'historique.
- Un autre outil que Claude Code ne lit pas `.claude/rules/`.

### Neutres

- Une règle au frontmatter invalide se charge à chaque session, une règle aux chemins morts jamais :
  `check:framework` refuse les deux.

## Alternatives considérées

### Garder le tableau et raccourcir les fichiers

Moins de lignes, mais toujours une lecture sur consigne, que rien ne prouve et que chaque agent refait.

### Un skill par domaine

Le déclenchement d'un skill est un jugement du modèle, alors que `paths` est mécanique.

### Des règles qui importent les anciens fichiers (`@chemin`)

Testé : l'import n'est pas développé dans une règle à `paths`. Et il ne réduirait pas le volume.
