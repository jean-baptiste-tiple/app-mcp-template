---
paths:
  - "src/proxy.ts"
  - "src/app/(auth)/**"
  - "src/app/auth/**"
  - "src/lib/actions/auth*.ts"
  - "src/lib/schemas/auth.ts"
optionnel: "src/lib/supabase"
---

# Authentification (Supabase Auth)

Le code de référence est celui du starter `supabase-auth` (`.method/starters/supabase-auth/`) : connexion,
inscription, mot de passe oublié, retour d'email, consentement OAuth. Partir de lui.

## Proxy (ex-middleware)

- Next 16 : `src/proxy.ts`, export `proxy`, runtime Node.
- **Toute redirection recopie les cookies de `response`.** `getUser()` peut avoir rafraîchi la session : un
  `NextResponse.redirect()` neuf jette le nouveau jeton alors que l'ancien est consommé, d'où des
  déconnexions aléatoires et des boucles. C'est le premier piège de `@supabase/ssr`.
- Le proxy redirige, il n'autorise pas (`nextjs-patterns.md § Un layout n'est JAMAIS une frontière
  d'autorisation`). `/api` rendu public pour le MCP : le commenter, chaque route y porte sa propre auth.

## Règles

- `getUser()`, jamais `getSession()`, pour décider d'un accès.
- **Messages neutres** : « Email ou mot de passe incorrect ». Une demande de mot de passe oublié répond
  toujours par un succès. Rien ne dit si un email existe.
- Un chemin de retour (`?redirect=`, `?next=`) passe par `redirectPathSchema` (`src/lib/schemas/auth.ts`), qui
  refuse `//hote` et `/\hote`. Sinon la route est une redirection ouverte.
- Mot de passe : 8 à 72 caractères, par `newPasswordField` du même fichier. Au-delà de 72, bcrypt ignore la suite
  en silence.
- Après connexion ou déconnexion : `revalidatePath("/", "layout")` avant `redirect`.
- Débit : `security-patterns.md § Rate Limiting`.
