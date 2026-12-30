---
paths:
  - "next.config.ts"
  - "src/components/**/*{chart,editor,map}*.tsx"
  - "src/app/layout.tsx"
---

# Performance

## Mesurer

- Un problème de performance cite un chiffre, sinon il reste BASSE.
- Poids JS par route : `firstLoadUncompressedJsBytes` dans `.next/diagnostics/route-bundle-stats.json`, après
  `pnpm build`. Le template part de 650 ko bruts, 200 ko compressés *(mesuré le 2026-12-30)* : une route qui
  ajoute plus de 200 ko bruts dit ce qu'elle charge et pourquoi.
- LCP sous 2,5 s, INP sous 200 ms, CLS sous 0,1 : panneau Performance de
  Chrome sur `next start`.
- Sur `next start`, vérifier que le processus qui écoute sur le port est celui qu'on vient de lancer, et l'arrêter
  par son PID, jamais par port : un serveur orphelin sert l'ancien build. *(Deux mesures fausses, 2026-11-06.)*
- Pas de Lighthouse ici : les pages sont derrière une connexion. *(Décision JB 2026-11-24.)*
- Compression, cache et redirections se vérifient sur l'URL déployée
  (`deployment-patterns.md § Contrôles post-déploiement`).

## Charger moins

- `next/dynamic` pour un éditeur riche, un graphique, un calendrier, une carte. Jamais pour ce qu'un layout
  ou le premier écran affiche. `ssr: false` n'est admis que dans un fichier `"use client"`.
- `next/script` en `afterInteractive`, `lazyOnload` pour ce qui ne change pas le premier rendu.
- Mesure d'audience : seulement si `process.env.VERCEL_ENV === "production"` ; `NODE_ENV` est vrai aussi en
  preview.
- Contenu tiers lourd (YouTube, carte, agenda) : une image et un bouton, l'`iframe` au clic. Un seul par
  page.
