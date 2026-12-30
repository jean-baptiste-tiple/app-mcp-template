/**
 * Moteur des captures, partagé par `ui-shots.mjs` et `ui-shots-recette.mjs` (starter
 * `supabase-auth`, qui ajoute une session). Une page se capture à 375, 768 et 1280 px, en clair et
 * en sombre, à deux pixels par point : à un seul, un texte de 14 px est flou et le défaut passe.
 *
 * Fichiers, dans `.ui-shots/` :
 *   <route>__1280__light.png              premier écran (800 px de haut)
 *   <route>__1280__light__2.png           suite de la page, tranche par tranche
 *   <route>__<ouvert>__375x600__light.png surface ouverte par `--ouvre`, sur un écran bas
 *   <route>__<onglet>__1280__light.png    onglet ouvert par `--onglets`, capturé comme une page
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

import { debordement, ecrireDebordements, ecrireMesures, mesurer } from "./ui-shots-mesures.mjs"

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..")
const OUT_DIR = path.join(ROOT, ".ui-shots")
export const BASE_URL = process.env.UI_SHOTS_BASE_URL ?? "http://localhost:3000"
const CHROMIUM_CONTENEUR = "/opt/pw-browsers/chromium"
const SCHEMES = ["light", "dark"]
const HAUTEUR = 800
const PAGES = [375, 768, 1280].map((width) => ({ width, height: HAUTEUR }))
// Une surface se juge sur un écran bas : c'est là qu'elle déborde (ui-patterns.md § Surfaces flottantes).
const SURFACES = [
  { width: 375, height: 600 },
  { width: 1280, height: 500 },
  { width: 1280, height: 800 },
]
// La première compilation turbopack d'une route à froid dépasse souvent 30 s.
export const TIMEOUT_MS = 120_000
const ATTENTE_PANNEAU_MS = 10_000
const ATTENTE_IMAGES_MS = 5_000
// Du plus probable au moins probable : un bouton nommé comme une ligne de tableau passe avant elle.
const ROLES = ["button", "tab", "combobox", "menuitem", "link", "row"]

/**
 * Écrans demandés : une route, puis ce qu'on ouvre sur cette route. `--ouvre "Actions > Supprimer"`
 * clique ces éléments dans l'ordre, par nom accessible ; répétable. `--onglets "A,B"` ouvre chaque
 * onglet et le capture comme une page. Une option sans route porte sur `/`.
 */
export function lireArguments(argv) {
  const ecrans = []
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] !== "--ouvre" && argv[i] !== "--onglets") {
      if (argv[i].startsWith("--")) throw new Error(`option inconnue : ${argv[i]}`)
      ecrans.push({ route: argv[i], ouvertures: [], onglets: [] })
      continue
    }
    const valeur = argv[i + 1]
    if (!valeur || valeur.startsWith("--")) throw new Error(`${argv[i]} attend un nom accessible`)
    if (ecrans.length === 0) ecrans.push({ route: "/", ouvertures: [], onglets: [] })
    const { ouvertures, onglets } = ecrans[ecrans.length - 1]
    if (argv[i] === "--ouvre") ouvertures.push(decouper(valeur, ">"))
    else onglets.push(...decouper(valeur, ","))
    i++
  }
  return ecrans
}

const decouper = (valeur, separateur) =>
  valeur
    .split(separateur)
    .map((nom) => nom.trim())
    .filter(Boolean)

export function slugOf(texte) {
  const sansAccent = texte.normalize("NFD").replace(/[\u0300-\u036f]/g, "")
  return sansAccent.replace(/[^a-zA-Z0-9]+/g, "-").replace(/^-+|-+$/g, "").toLowerCase() || "home"
}

/** Haut de chaque tranche de 800 px ; la dernière s'aligne sur le bas de la page. */
export function tranches(hauteurPage) {
  const nombre = Math.max(1, Math.ceil(hauteurPage / HAUTEUR))
  return Array.from({ length: nombre }, (_, i) => Math.max(0, Math.min(i * HAUTEUR, hauteurPage - HAUTEUR)))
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

/**
 * Attend que le panneau actif (onglet ouvert, sinon la page) n'ait plus de squelette visible et que
 * ses images visibles soient chargées : une image demandée après le montage, derrière un squelette,
 * partait sinon en bloc gris. Délai dépassé : la capture part quand même, avec un avertissement.
 */
async function attendreContenu(page, nom) {
  // Une image `loading="lazy"` sous le pli ne se chargerait jamais : l'attente n'aurait pas de fin.
  await page.evaluate(() => {
    for (const image of document.images) image.loading = "eager"
  })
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
    process.stderr.write(`avertissement : ${nom}, squelettes ou images encore en chargement, capture prise quand même\n`)
  }
  await page.evaluate(() => document.fonts.ready)
  // Images HTML et `<image>` des SVG décodées avant la capture : sinon elles sortent vides.
  await page.evaluate(async (delai) => {
    const html = [...document.images].map((i) => (i.complete ? null : i.decode().catch(() => null)))
    const svg = [...document.querySelectorAll("svg image")].map((el) => {
      const href = el.getAttribute("href") ?? el.getAttribute("xlink:href")
      if (!href) return null
      const img = new Image()
      img.src = href
      return img.decode().catch(() => null)
    })
    await Promise.race([Promise.all([...html, ...svg]), new Promise((fin) => setTimeout(fin, delai))])
  }, ATTENTE_IMAGES_MS)
}

async function ecrire(page, nom, options = {}) {
  const file = path.join(OUT_DIR, `${nom}.png`)
  await page.screenshot({ path: file, animations: "disabled", ...options })
  return path.relative(ROOT, file).split(path.sep).join("/")
}

async function ouvrirRoute(page, route) {
  const response = await page.goto(new URL(route, BASE_URL).href, { waitUntil: "networkidle", timeout: TIMEOUT_MS })
  if (response && response.status() >= 400) process.stderr.write(`attention : ${route} répond ${response.status()}\n`)
}

/** Le même geste répété, un par ligne d'un même tableau ou d'une même liste : la première suffit. */
export function unParLigne(elements) {
  const lignes = elements.map((el) => el.closest('tr, li, [role="row"], [role="listitem"]'))
  const conteneurs = lignes.map((l) => l?.closest('table, ul, ol, [role="table"], [role="grid"], [role="list"]'))
  return conteneurs.every(Boolean) && new Set(conteneurs).size === 1 && new Set(lignes).size === lignes.length
}

/**
 * Élément visible qui porte ce nom : nom exact d'abord, puis rôle par rôle. Plusieurs candidats au
 * même rang : on refuse, une capture du mauvais tiroir se relirait comme la bonne.
 */
async function trouver(page, nom, roles) {
  for (const exact of [true, false]) {
    for (const role of roles) {
      const candidats = page.getByRole(role, { name: nom, exact }).filter({ visible: true })
      const nombre = await candidats.count()
      if (nombre === 1) return candidats
      if (nombre > 1 && exact && (await candidats.evaluateAll(unParLigne))) {
        process.stderr.write(`« ${nom} » : présent sur ${nombre} lignes, ouvert sur la première\n`)
        return candidats.first()
      }
      if (nombre > 1) throw new Error(`« ${nom} » désigne ${nombre} éléments (${role}) sur ${page.url()}, donner un nom unique`)
    }
  }
  return null
}

/** Clique chaque élément dans l'ordre ; un menu ou un dialogue met un instant à apparaître. */
async function ouvrir(page, etapes, roles = ROLES) {
  for (const nom of etapes) {
    const limite = Date.now() + ATTENTE_PANNEAU_MS
    let cible = await trouver(page, nom, roles)
    while (!cible && Date.now() < limite) {
      await page.waitForTimeout(200)
      cible = await trouver(page, nom, roles)
    }
    if (!cible) throw new Error(`« ${nom} » introuvable sur ${page.url()} à ${page.viewportSize().width} px`)
    await cible.click({ timeout: ATTENTE_PANNEAU_MS })
    await page.waitForLoadState("networkidle")
  }
  // Fin de l'animation d'ouverture : la capture fige les animations, pas une position en cours.
  await page.waitForTimeout(400)
}

async function capturerPage(page, { route, onglet }, { width }, scheme) {
  await ouvrirRoute(page, route)
  if (onglet) {
    await ouvrir(page, [onglet], ["tab"])
    // Le clic a fait défiler la page : les lignes « au premier écran » se comptent depuis le haut.
    await page.evaluate(() => window.scrollTo(0, 0))
  }
  const ecran = onglet ? `${slugOf(route)}__${slugOf(onglet)}` : slugOf(route)
  const base = `${ecran}__${width}__${scheme}`
  await attendreContenu(page, base)
  const titre = onglet ? `${route} (${onglet})` : route
  const mesure = width === 768 ? null : { route: titre, width, ...(await page.evaluate(mesurer)) }
  const deborde = { nom: `${titre} à ${width}`, px: await page.evaluate(debordement) }
  const hauteur = await page.evaluate(() => document.documentElement.scrollHeight)
  const files = []
  for (const [i, y] of tranches(hauteur).entries()) {
    const nom = i === 0 ? base : `${base}__${i + 1}`
    files.push(await ecrire(page, nom, { fullPage: true, clip: { x: 0, y, width, height: HAUTEUR } }))
  }
  return { files, mesure, deborde }
}

async function capturerSurface(page, { route, etapes }, { width, height }, scheme) {
  await ouvrirRoute(page, route)
  await ouvrir(page, etapes)
  const nom = `${slugOf(route)}__${slugOf(etapes.join(" "))}__${width}x${height}__${scheme}`
  await attendreContenu(page, nom)
  const deborde = { nom: `${route} (${etapes.join(" > ")}) à ${width}`, px: await page.evaluate(debordement) }
  return { files: [await ecrire(page, nom)], mesure: null, deborde }
}

async function avecPage(browser, { viewport, scheme, cookies }, capturer) {
  const context = await browser.newContext({ viewport, colorScheme: scheme, deviceScaleFactor: 2 })
  try {
    if (cookies.length > 0) await context.addCookies(cookies)
    return await capturer(await context.newPage())
  } finally {
    await context.close()
  }
}

async function capturerTheme(browser, ecrans, cookies, scheme) {
  const pages = ecrans.flatMap(({ route, onglets }) => [{ route }, ...onglets.map((onglet) => ({ route, onglet }))])
  const surfaces = ecrans.flatMap(({ route, ouvertures }) => ouvertures.map((etapes) => ({ route, etapes })))
  const lots = [
    ...PAGES.map((viewport) => ({ viewport, ecrans: pages, capturer: capturerPage })),
    ...SURFACES.map((viewport) => ({ viewport, ecrans: surfaces, capturer: capturerSurface })),
  ].filter((lot) => lot.ecrans.length > 0)
  const captures = []
  const echecs = []
  for (const { viewport, ecrans: aCapturer, capturer } of lots) {
    await avecPage(browser, { viewport, scheme, cookies }, async (page) => {
      for (const ecran of aCapturer) {
        // Un bouton absent à 375 n'empêche pas de voir l'écran à 1280 : l'échec se dit à la fin.
        await capturer(page, ecran, viewport, scheme).then(
          (capture) => captures.push(capture),
          (erreur) => echecs.push(erreur.message),
        )
      }
    })
  }
  return { captures, echecs }
}

/**
 * Capture les écrans demandés et affiche les fichiers, puis les mesures. Un serveur qui répond déjà
 * est réutilisé ; sinon `pnpm dev` est démarré puis arrêté. `ouvrirSession` rend les cookies à poser.
 */
export async function lancerCaptures(ecrans, ouvrirSession = async () => []) {
  await rm(OUT_DIR, { recursive: true, force: true })
  await mkdir(OUT_DIR, { recursive: true })
  const server = (await isUp(BASE_URL)) ? null : startDevServer()
  let browser
  try {
    if (server) await waitForServer(server)
    browser = await launchBrowser()
    const cookies = await ouvrirSession(browser)
    const [clair, sombre] = await Promise.all(SCHEMES.map((scheme) => capturerTheme(browser, ecrans, cookies, scheme)))
    // Le thème ne change ni les mots ni les largeurs : les mesures viennent du clair.
    const mesures = clair.captures.map((capture) => capture.mesure).filter(Boolean)
    const files = [...clair.captures, ...sombre.captures].flatMap((capture) => capture.files)
    const debordements = ecrireDebordements(clair.captures.map((capture) => capture.deborde))
    process.stdout.write(`${files.join("\n")}\n\n${ecrireMesures(mesures)}\n${debordements}\n`)
    const echecs = [...new Set([...clair.echecs, ...sombre.echecs])]
    if (echecs.length > 0) throw new Error(`captures manquantes\n  ${echecs.join("\n  ")}`)
  } finally {
    await browser?.close()
    if (server) stopDevServer(server)
  }
}
