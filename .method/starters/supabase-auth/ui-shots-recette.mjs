#!/usr/bin/env node
/**
 * Captures d'écrans connectés : comme `pnpm ui:shots`, dont il reprend le moteur
 * (`scripts/ui-shots-capture.mjs`), mais avec une session ouverte sur un compte de recette.
 * `ui:shots` n'ouvre aucune session : derrière le proxy du starter, toute route protégée renvoie
 * vers /login.
 *
 * Usage : pnpm ui:shots:recette <route> [--ouvre "Bouton"] [--onglets "Onglet A,Onglet B"] [route…]
 *   --ouvre   : comme `ui:shots`, clique ces éléments et capture la surface ouverte.
 *   --onglets : capture chaque onglet (nom accessible) de la route qui précède.
 *
 * Env (le script `ui:shots:recette` charge `.env.local` par `node --env-file-if-exists`) :
 *   UI_SHOTS_EMAIL             obligatoire, sans défaut : email d'un compte de recette existant
 *   UI_SHOTS_NEXT              page qui vérifie la session (défaut /) : un renvoi vers /login fait échouer
 *   NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY
 *   SUPABASE_SERVICE_ROLE_KEY  lien de connexion généré par l'API admin : aucun email envoyé
 *   UI_SHOTS_BASE_URL          défaut http://localhost:3000, `pnpm dev` démarré s'il ne répond pas
 *
 * La session s'ouvre sans route de l'application : le jeton du lien est vérifié ici par
 * `verifyOtp` sur un client `@supabase/ssr`, qui écrit ses cookies dans un pot en mémoire, au format
 * que lit le proxy ; ces cookies sont ensuite posés sur le contexte du navigateur.
 */
import { createServerClient } from "@supabase/ssr"

import { BASE_URL, TIMEOUT_MS, lancerCaptures, lireArguments } from "./ui-shots-capture.mjs"

const NEXT_PATH = process.env.UI_SHOTS_NEXT ?? "/"

function lireEnv() {
  const env = {
    email: process.env.UI_SHOTS_EMAIL,
    url: process.env.NEXT_PUBLIC_SUPABASE_URL,
    anon: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    service: process.env.SUPABASE_SERVICE_ROLE_KEY,
  }
  const manquantes = [
    ["UI_SHOTS_EMAIL", env.email],
    ["NEXT_PUBLIC_SUPABASE_URL", env.url],
    ["NEXT_PUBLIC_SUPABASE_ANON_KEY", env.anon],
    ["SUPABASE_SERVICE_ROLE_KEY", env.service],
  ].filter(([, valeur]) => !valeur)
  if (manquantes.length > 0) throw new Error(`variables requises : ${manquantes.map(([nom]) => nom).join(", ")}`)
  return env
}

/** Jeton d'un lien de connexion à usage unique, généré par l'API admin (aucun email envoyé). */
async function genererJeton(env) {
  const reponse = await fetch(`${env.url}/auth/v1/admin/generate_link`, {
    method: "POST",
    headers: { apikey: env.service, Authorization: `Bearer ${env.service}`, "Content-Type": "application/json" },
    body: JSON.stringify({ type: "magiclink", email: env.email }),
  })
  const lien = await reponse.json().catch(() => ({}))
  const jeton = lien.hashed_token ?? lien.properties?.hashed_token
  if (!jeton) throw new Error(`lien de connexion refusé pour ${env.email} (${reponse.status})`)
  return jeton
}

/** Cookies de session écrits par `@supabase/ssr` après `verifyOtp`, au format du proxy. */
async function cookiesDeSession(env) {
  const pot = new Map()
  const supabase = createServerClient(env.url, env.anon, {
    cookies: {
      getAll: () => [...pot.values()].map(({ name, value }) => ({ name, value })),
      setAll: (cookies) => {
        for (const cookie of cookies) {
          if (cookie.value) pot.set(cookie.name, cookie)
          else pot.delete(cookie.name)
        }
      },
    },
  })
  const { error } = await supabase.auth.verifyOtp({ type: "magiclink", token_hash: await genererJeton(env) })
  if (error) throw new Error(`session refusée pour ${env.email} : ${error.message}`)
  if (pot.size === 0) throw new Error("aucun cookie de session écrit par @supabase/ssr")
  return [...pot.values()].map(({ name, value, options }) => ({
    name,
    value,
    url: BASE_URL,
    sameSite: "Lax",
    expires: Math.floor(Date.now() / 1000) + (options?.maxAge ?? 3600),
  }))
}

/** La page d'arrivée doit s'ouvrir sans renvoi vers /login : sinon le proxy n'a pas reconnu la session. */
async function verifierSession(browser, cookies) {
  const context = await browser.newContext()
  await context.addCookies(cookies)
  const page = await context.newPage()
  await page.goto(new URL(NEXT_PATH, BASE_URL).href, { waitUntil: "networkidle", timeout: TIMEOUT_MS })
  const arrivee = new URL(page.url()).pathname
  await context.close()
  if (arrivee.startsWith("/login")) throw new Error(`session non reconnue : ${NEXT_PATH} renvoie vers /login`)
}

async function main() {
  const ecrans = lireArguments(process.argv.slice(2))
  if (ecrans.length === 0) throw new Error("indiquer au moins une route, ex. /dashboard")
  const env = lireEnv()
  await lancerCaptures(ecrans, async (browser) => {
    const cookies = await cookiesDeSession(env)
    await verifierSession(browser, cookies)
    return cookies
  })
}

main().catch((error) => {
  process.stderr.write(`ui:shots:recette : ${error.message}\n`)
  process.exit(1)
})
