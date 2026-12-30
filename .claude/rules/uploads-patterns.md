---
paths:
  - "src/components/**/*{upload,dropzone}*.tsx"
  - "src/app/**/*{upload,dropzone}*.tsx"
  - "src/lib/{actions,services}/*upload*.ts"
---

# Envoi de fichiers

- **La limite de 1 Mo décide du chemin.** Une Server Action refuse un corps plus gros avant toute
  validation, et Vercel coupe à 4,5 Mo. Jusqu'à 1 Mo : action et `FormData`. Au-delà : l'action délivre
  une URL signée (`supabase-patterns.md § Supabase Storage`), le navigateur envoie directement au stockage.
- **Taille et type validés par Zod côté serveur.** `file.type` vient du client et se falsifie : contenu
  sensible, vérifier les premiers octets, ou servir en `Content-Disposition: attachment`. Jamais un envoi
  d'utilisateur servi en `text/html` depuis le domaine de l'app.
- **Chemin** : `<user id>/<uuid>.<extension nettoyée>`. Le dossier porte l'isolation RLS ; le nom d'origine
  va dans une colonne, jamais dans le chemin.
- **Fichier orphelin** : envoyer après la validation métier, supprimer si l'insertion échoue.
- **À l'écran** : taille et formats acceptés affichés avant le choix, progression au-delà de 1 Mo
  (`XMLHttpRequest`, `fetch` ne la donne pas), bouton annuler, zone de dépôt doublée d'un
  `<input type="file">`, `URL.revokeObjectURL` au démontage.
