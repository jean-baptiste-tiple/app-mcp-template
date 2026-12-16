#!/usr/bin/env node
/**
 * Captures d'écrans connectés : comme `pnpm ui:shots` (375, 768 et 1280 px, clair et sombre, dans
 * `.ui-shots/`), mais avec une session ouverte sur un compte de recette. `ui:shots` n'ouvre aucune
 * session : derrière le proxy du starter, toute route protégée renvoie vers /login.
 *
 * Usage : pnpm ui:shots:recette <route…> [--onglets "Onglet A,Onglet B"]
 *   --onglets : clique chaque onglet (nom accessible) et capture la page à chaque fois.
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
 *
 * Navigateur : celui de Playwright s'il est installé, sinon le Chromium du conteneur cloud
 * (/opt/pw-browsers/chromium), dont la révision ne suit pas celle de @playwright/test.
 */
import { spawn, spawnSync } from "node:child_process"
import { existsSync } from "node:fs"
import { mkdir, rm } from "node:fs/promises"
import path from "node:path"
import { fileURLToPath } from "node:url"
import { chromium } from "@playwright/test"
import { createServerClient } from "@supabase/ssr"

const ROOT = fileURLToPath(new URL("..", import.meta.url))
const OUT_DIR = path.join(ROOT, ".ui-shots")
const BASE_URL = process.env.UI_SHOTS_BASE_URL ?? "http://localhost:3000"
const NEXT_PATH = process.env.UI_SHOTS_NEXT ?? "/"
const CHROMIUM_CONTENEUR = "/opt/pw-browsers/chromium"
const WIDTHS = [375, 768, 1280]
const SCHEMES = ["light", "dark"]
// La première compilation turbopack d'une route à froid dépasse souvent 30 s.
const TIMEOUT_MS = 120_000
const ATTENTE_PANNEAU_MS = 10_000

function lireArguments(argv) {
  const routes = []
  let onglets = []
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === "--onglets") onglets = (argv[++i] ?? "").split(",").map((o) => o.trim()).filter(Boolean)
    else routes.push(argv[i])
  }
  if (routes.length === 0) throw new Error("indiquer au moins une route, ex. /dashboard")
  return { routes, onglets }
}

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

async function isUp(url) {
  try {
    await fetch(url, { redirect: "manual", signal: AbortSignal.timeout(5_000) })
    return true
  } catch {
    return false
  }
}

function startDevServer() {
  const port = new URL(BASE_URL).port || "3000"
  // Commande en une chaîne via le shell : résout `pnpm.cmd` sous Windows sans DEP0190 ;
  // detached hors Windows pour tuer tout le groupe de process à l'arrêt.
  return spawn("pnpm dev", {
    cwd: ROOT,
    env: { ...process.env, PORT: port },
    shell: true,
    detached: process.platform !== "win32",
    stdio: "ignore",
  })
}

function stopDevServer(child) {
  if (child.exitCode !== null) return
  // `child.kill()` ne tue que le shell : next dev survivrait et garderait le port.
  if (process.platform === "win32") {
    spawnSync("taskkill", ["/pid", String(child.pid), "/T", "/F"], { stdio: "ignore" })
  } else {
    process.kill(-child.pid, "SIGTERM")
  }
}

async function waitForServer(child) {
  const deadline = Date.now() + TIMEOUT_MS
  while (Date.now() < deadline) {
    if (child.exitCode !== null) throw new Error(`pnpm dev s'est arrêté (code ${child.exitCode})`)
    if (await isUp(BASE_URL)) return
    await new Promise((resolve) => setTimeout(resolve, 1_000))
  }
  throw new Error(`${BASE_URL} ne répond pas après ${TIMEOUT_MS / 1000} s`)
}

async function launchBrowser() {
  try {
    return await chromium.launch()
  } catch (error) {
    // Révision attendue absente (conteneur cloud) : le Chromium installé fait l'affaire.
    if (!existsSync(CHROMIUM_CONTENEUR)) throw error
    return chromium.launch({ executablePath: CHROMIUM_CONTENEUR })
  }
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

function slugOf(texte) {
  return texte.replace(/[^a-zA-Z0-9]+/g, "-").replace(/^-+|-+$/g, "").toLowerCase() || "home"
}

/**
 * Attend que le panneau actif (onglet ouvert, sinon la page) n'ait plus de squelette visible et que
 * ses images visibles soient chargées : une image demandée après le montage, derrière un squelette,
 * partait sinon en bloc gris. Délai dépassé : la capture part quand même, avec un avertissement.
 */
async function attendrePanneau(page, nom) {
  try {
    await page.waitForFunction(
      () => {
        const racine = document.querySelector('[role="tabpanel"][data-state="active"]') ?? document.body
        const visible = (el) => el.getClientRects().length > 0
        const squelette = [...racine.querySelectorAll(".animate-pulse")].some(visible)
        const images = [...racine.querySelectorAll("img")].filter(visible)
        return !squelette && images.every((i) => i.complete && i.naturalWidth > 0)
      },
      undefined,
      { timeout: ATTENTE_PANNEAU_MS, polling: 100 },
    )
  } catch {
    process.stderr.write(`avertissement : ${nom}, squelettes ou images encore en chargement après ${ATTENTE_PANNEAU_MS / 1000} s, capture prise quand même\n`)
  }
}

async function capturer(page, nom) {
  const file = path.join(OUT_DIR, `${nom}.png`)
  await attendrePanneau(page, nom)
  await page.evaluate(() => document.fonts.ready)
  // Images HTML et `<image>` des SVG décodées avant la capture : sinon elles sortent vides.
  await page.evaluate(async () => {
    const html = [...document.images].map((i) => (i.complete ? null : i.decode().catch(() => null)))
    const svg = [...document.querySelectorAll("svg image")].map((el) => {
      const href = el.getAttribute("href") ?? el.getAttribute("xlink:href")
      if (!href) return null
      const img = new Image()
      img.src = href
      return img.decode().catch(() => null)
    })
    await Promise.all([...html, ...svg])
  })
  await page.screenshot({ path: file, fullPage: true, animations: "disabled" })
  return path.relative(ROOT, file).split(path.sep).join("/")
}

async function capturerRoute(page, route, suffixe, onglets) {
  const response = await page.goto(new URL(route, BASE_URL).href, { waitUntil: "networkidle", timeout: TIMEOUT_MS })
  if (response && response.status() >= 400) process.stderr.write(`attention : ${route} répond ${response.status()}\n`)
  const base = `${slugOf(route)}__${suffixe}`
  if (onglets.length === 0) return [await capturer(page, base)]
  const files = []
  for (const onglet of onglets) {
    await page.getByRole("tab", { name: onglet }).click()
    await page.waitForLoadState("networkidle")
    files.push(await capturer(page, `${base}__${slugOf(onglet)}`))
  }
  return files
}

async function shoot(browser, cookies, { routes, onglets }) {
  const files = []
  for (const width of WIDTHS) {
    for (const scheme of SCHEMES) {
      const context = await browser.newContext({ viewport: { width, height: 900 }, colorScheme: scheme })
      await context.addCookies(cookies)
      const page = await context.newPage()
      for (const route of routes) files.push(...(await capturerRoute(page, route, `${width}__${scheme}`, onglets)))
      await context.close()
    }
  }
  return files
}

async function main() {
  const demande = lireArguments(process.argv.slice(2))
  const env = lireEnv()
  await rm(OUT_DIR, { recursive: true, force: true })
  await mkdir(OUT_DIR, { recursive: true })
  const server = (await isUp(BASE_URL)) ? null : startDevServer()
  let browser
  try {
    if (server) await waitForServer(server)
    const cookies = await cookiesDeSession(env)
    browser = await launchBrowser()
    await verifierSession(browser, cookies)
    const files = await shoot(browser, cookies, demande)
    process.stdout.write(files.join("\n") + "\n")
  } finally {
    await browser?.close()
    if (server) stopDevServer(server)
  }
}

main().catch((error) => {
  process.stderr.write(`ui:shots:recette : ${error.message}\n`)
  process.exit(1)
})
