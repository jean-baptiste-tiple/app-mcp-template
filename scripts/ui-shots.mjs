#!/usr/bin/env node
/**
 * Preuve visuelle d'un écran : captures nettes à 375, 768 et 1280 px, en clair et en sombre, dans
 * `.ui-shots/`, puis les mesures de chaque écran (mots, lignes de tableau, textes tronqués).
 *
 * Usage : pnpm ui:shots [route…] ; après une route, [--ouvre "Actions > Supprimer"] [--onglets "A,B"]
 *   route   : défaut /
 *   --ouvre : sur la route qui précède, clique ces éléments par leur nom accessible et capture la
 *             surface ouverte (tiroir, dialogue, menu) à 375 × 600, 1280 × 500 et 1280 × 800.
 *   --onglets : capture chaque onglet de la route qui précède, comme une page.
 * Base : UI_SHOTS_BASE_URL (défaut http://localhost:3000).
 *
 * Le thème suit l'émulation `colorScheme` : le ThemeProvider de `src/app/layout.tsx` est en
 * `defaultTheme="system"`, donc next-themes pose la classe `dark` d'après prefers-color-scheme.
 */
import { lancerCaptures, lireArguments } from "./ui-shots-capture.mjs"

async function main() {
  const ecrans = lireArguments(process.argv.slice(2))
  await lancerCaptures(ecrans.length > 0 ? ecrans : lireArguments(["/"]))
}

main().catch((error) => {
  process.stderr.write(`ui:shots : ${error.message}\n`)
  process.exit(1)
})
