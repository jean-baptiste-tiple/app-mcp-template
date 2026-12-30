/**
 * Mesures d'un écran, affichées par `ui:shots` sous les captures. Elles portent sur ce qu'un regard
 * laisse passer : phrases en trop, colonnes trop étroites, lignes trop hautes. Elles se lisent face à
 * celles de l'écran de référence du même type (`docs/design/system.md § Patterns de page`), jamais
 * seules : aucun seuil n'est appliqué ici.
 */

/** Exécutée dans la page : ne lit rien d'extérieur à la fonction. */
export function mesurer() {
  const racine = document.querySelector("main") ?? document.body
  const visible = (el) => el.checkVisibility({ opacityProperty: true, visibilityProperty: true })
  const nom = (el) => (el.getAttribute("aria-label") || el.textContent || el.tagName).trim().replace(/\s+/g, " ").slice(0, 40)
  const lire = (selecteur) => [...racine.querySelectorAll(selecteur)].filter(visible)

  // Texte hors données : tout sauf tableaux, champs et graphiques. C'est là que vit le bavardage.
  let mots = 0
  const textes = document.createTreeWalker(racine, NodeFilter.SHOW_TEXT)
  while (textes.nextNode()) {
    const parent = textes.currentNode.parentElement
    if (!parent || parent.closest("table, select, textarea, svg, script, style, .sr-only") || !visible(parent)) continue
    mots += textes.currentNode.textContent.trim().split(/\s+/).filter(Boolean).length
  }

  const lignes = lire("tbody tr").map((tr) => Math.round(tr.getBoundingClientRect().height))
  // Un texte de cellule coupé en deux lignes : la colonne est trop étroite pour sa donnée. Deux textes
  // l'un sous l'autre (nom puis détail) sont un choix, pas un défaut.
  const surDeuxLignes = (noeud) => {
    const range = document.createRange()
    range.selectNodeContents(noeud)
    const [premier, ...suite] = [...range.getClientRects()].filter((r) => r.width > 1)
    return suite.some((r) => r.top >= premier.bottom - 2)
  }
  const textesDe = (cellule) => {
    const noeuds = []
    const parcours = document.createTreeWalker(cellule, NodeFilter.SHOW_TEXT)
    while (parcours.nextNode()) noeuds.push(parcours.currentNode)
    return noeuds.filter((n) => n.textContent.trim() && !n.parentElement.closest(".sr-only"))
  }

  return {
    mots,
    phrases: lire("p").filter((p) => p.textContent.trim().split(/\s+/).length > 5).length,
    principales: lire("a.bg-primary, button.bg-primary").map(nom),
    ligneMax: lignes.length > 0 ? Math.max(...lignes) : null,
    lignesVisibles: lire("tbody tr").filter((tr) => tr.getBoundingClientRect().bottom <= window.innerHeight).length,
    tronques: lire("*")
      .filter((el) => getComputedStyle(el).textOverflow === "ellipsis" && el.scrollWidth > el.clientWidth + 1)
      .map(nom),
    deuxLignes: lire("td, th").filter((cellule) => textesDe(cellule).some(surDeuxLignes)).map(nom),
    hauteurPage: document.documentElement.scrollHeight,
  }
}

/**
 * Pixels qui sortent de l'écran en largeur, page et surface ouverte comprises : la capture s'arrête au
 * bord et ne les montre pas. Exécutée dans la page.
 */
export function debordement() {
  const surfaces = [...document.querySelectorAll('[role="dialog"], [role="alertdialog"], [role="menu"], [role="listbox"]')]
  const sorties = surfaces.flatMap((el) => {
    const { left, right } = el.getBoundingClientRect()
    return [right - window.innerWidth, -left, el.scrollWidth - el.clientWidth]
  })
  return Math.max(0, document.documentElement.scrollWidth - window.innerWidth, ...sorties.map(Math.floor))
}

const liste = (noms) => (noms.length === 0 ? "aucun" : `${noms.length} (${noms.slice(0, 5).join(" ; ")}${noms.length > 5 ? " ; …" : ""})`)

/** Une ligne par mesure et par écran, triés par route puis par largeur. */
export function ecrireMesures(mesures) {
  return [...mesures]
    .sort((a, b) => a.route.localeCompare(b.route) || a.width - b.width)
    .map((m) =>
      [
        `${m.route} à ${m.width}`,
        `  mots hors tableaux : ${m.mots}, dont ${m.phrases} phrase(s) ; hauteur de page : ${m.hauteurPage} px`,
        `  actions principales : ${liste(m.principales)}`,
        m.ligneMax === null
          ? null
          : `  tableau : ligne la plus haute ${m.ligneMax} px, ${m.lignesVisibles} ligne(s) au premier écran, cellules sur deux lignes : ${liste(m.deuxLignes)}`,
        `  textes tronqués : ${liste(m.tronques)}`,
      ]
        .filter(Boolean)
        .join("\n"),
    )
    .join("\n")
}

export function ecrireDebordements(debordements) {
  const trop = debordements.filter(({ px }) => px > 0)
  if (trop.length === 0) return "débordement horizontal : aucun"
  return trop.map(({ nom, px }) => `DÉBORDEMENT horizontal : ${nom}, ${px} px`).join("\n")
}
