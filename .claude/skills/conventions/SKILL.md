---
name: conventions
description: "Répondre à une question sur les règles techniques du projet depuis .claude/rules/ et .method/conventions/, en citant la source. Déclenche-toi quand l'utilisateur demande comment quelque chose doit être fait ici ('comment on gère les erreurs', 'quelle est la règle pour les Server Actions', 'on met les tests où', 'est-ce qu'on a une convention pour X') sans qu'un fichier soit modifié. Dès qu'il y a une modification de code, c'est dev, et les règles se chargent seules."
---

# conventions : répondre depuis les règles écrites

1. Trouver la règle : `.claude/rules/` (le nom du fichier dit le domaine, ses `paths` ce qu'il couvre), puis
   les documents longs de `.method/conventions/` (registry des composants, stack, guide MCP, hébergement
   souverain) et `docs/decisions/`.
2. **Lire le fichier maintenant.** Aucune réponse de mémoire : ces fichiers changent.
3. Répondre en **citant** : `api-patterns.md § Error Handling`. Sans source, le dire : c'est un avis.

**La règle n'existe pas** : le dire. Proposer de l'écrire (`wrap-up`) si le besoin va revenir, sinon répondre
selon l'état de l'art en précisant que ce n'est pas une règle du projet.

Ce skill n'écrit rien.
