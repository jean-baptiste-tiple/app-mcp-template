// Invariants d'UI lus dans le CSS et les composants Shadcn, lancés par check-framework-invariants.mjs.
import { spawnSync } from 'node:child_process'
import { existsSync } from 'node:fs'
import { join } from 'node:path'

const NIVEAU_ZERO = /([^{};]+)\{((?:[^{}]|\{(?:[^{}]|\{[^{}]*\})*\})*)\}|[^{};]*;/g

/** Règles d'élément, universelles ou d'attribut, hors de tout layer ; entre dans `@media` & co. */
function* reglesNues(css, depart = 0) {
  for (const m of css.matchAll(NIVEAU_ZERO)) {
    const selecteur = m[1]?.trim()
    if (!selecteur) continue
    const index = depart + m.index
    if (/^@(?:media|supports|container)\b/.test(selecteur)) {
      yield* reglesNues(m[2], index + m[1].length + 1)
      continue
    }
    if (selecteur.startsWith('@')) continue
    if (!selecteur.split(',').some((x) => /^(?:\*|\[|[a-z])/i.test(x.trim()))) continue
    if (m[2].split(';').every((d) => !d.trim() || d.trim().startsWith('--'))) continue
    yield { selecteur, index: index + m[1].search(/\S/) }
  }
}

/**
 * Tailwind v4 place ses utilitaires dans `@layer utilities` : une règle CSS hors de tout layer les
 * bat, quelle que soit la spécificité. Un `* { border-color: … }` nu a ainsi neutralisé chaque
 * `border-input`, `border-primary` et `border-destructive` du template (2026-12-30) : champs et
 * cases presque invisibles, sans erreur nulle part. Les tokens (`:root`, `.dark`) restent libres.
 */
function reglesDeBaseHorsLayer({ ROOT, read, err }) {
  const rel = 'src/app/globals.css'
  const chemin = join(ROOT, rel)
  if (!existsSync(chemin)) return
  // Commentaires remplacés par des espaces : les numéros de ligne restent justes.
  const css = read(chemin).replace(/\/\*[\s\S]*?\*\//g, (c) => c.replace(/[^\n]/g, ' '))
  for (const { selecteur, index } of reglesNues(css)) {
    const ligne = css.slice(0, index).split('\n').length
    err(
      `${rel}:${ligne} : règle \`${selecteur.split('\n')[0]}\` hors de tout layer — elle bat les utilitaires Tailwind ; l'écrire dans \`@layer base { … }\` (ui-patterns.md § Design system verrouillé).`
    )
  }
}

// Leur `Content` reste dans le flux de la page, ou ne porte qu'une phrase (Tooltip).
const SANS_HAUTEUR = new Set(['Tabs', 'Accordion', 'Collapsible', 'Tooltip', 'NavigationMenu'])

/**
 * Le gabarit Shadcn ne borne ni les dialogues ni les menus : un contenu plus haut que l'écran
 * sortait des deux côtés sans défiler, bouton d'envoi compris (2026-12-30). Le rendu paraît juste
 * tant que l'exemple est court, et un `shadcn add` remet le défaut en place.
 */
function surfacesSansHauteurMax({ ROOT, read, walk, err }) {
  const dossier = join(ROOT, 'src/components/ui')
  if (!existsSync(dossier)) return
  for (const p of walk(dossier).filter((f) => f.endsWith('.tsx'))) {
    const code = read(p)
    const rel = p.slice(ROOT.length + 1).replaceAll('\\', '/')
    for (const m of code.matchAll(/<(\w+)Primitive\.(?:Sub)?Content\b[\s\S]*?\n\s*\/?>/g)) {
      if (SANS_HAUTEUR.has(m[1])) continue
      // Classes posées par un `cva` du même fichier : `sheetVariants({ side })`.
      const variantes = [...m[0].matchAll(/\b(\w+Variants)\(/g)].map(
        ([, nom]) => new RegExp(`const ${nom} = cva\\([\\s\\S]*?\\n\\)`).exec(code)?.[0] ?? ''
      )
      const classes = [m[0], ...variantes].join('\n')
      const defile =
        /\boverflow-(?:y-)?(?:auto|scroll)\b/.test(classes) || code.includes(`<${m[1]}Primitive.Viewport`)
      if (/\bmax-h-/.test(classes) && defile) continue
      const ligne = code.slice(0, m.index).split('\n').length
      err(
        `${rel}:${ligne} : \`${m[1]}\` sans hauteur maximale ni défilement — un contenu long sort de l'écran (ui-patterns.md § Surfaces flottantes).`
      )
    }
  }
}

/**
 * Les maquettes du `designer` sont de vraies pages, sinon elles ne montreraient ni les composants ni
 * le cadre de l'app. Suivies par git, elles partiraient en production avec leurs données inventées.
 * Non suivies, elles attendent le choix de l'utilisateur : un avertissement, sinon elles bloqueraient
 * les autres sessions et le commit de consolidation qui passe avant la fonctionnalité.
 */
function maquettesOubliees({ ROOT, walk, err, warn }) {
  const app = join(ROOT, 'src/app')
  if (!existsSync(app)) return
  const dossiers = new Set(
    walk(app)
      .map((p) => /^.*\/maquettes-temp\/[^/]+/.exec(p.slice(ROOT.length + 1).replaceAll('\\', '/'))?.[0])
      .filter(Boolean)
  )
  for (const d of dossiers) {
    const suivi = spawnSync('git', ['ls-files', '--', `:(literal)${d}`], { cwd: ROOT, encoding: 'utf8' }).stdout?.trim()
    const consigne = "à supprimer une fois la variante choisie passée dans sa vraie route (skill design, étape 4)"
    if (suivi) err(`${d} : maquettes jetables suivies par git, ${consigne}.`)
    else warn(`${d} : maquettes jetables en attente de choix, ${consigne}. Ne pas les commiter.`)
  }
}

/** Projet dérivé sans goût écrit : ses écrans se dessinent au jugé. Le template, lui, reste neutre. */
function directionVide({ ROOT, read, warn }) {
  const rel = 'docs/design/system.md'
  if (existsSync(join(ROOT, '.method/sync-manifest.json')) || !existsSync(join(ROOT, rel))) return
  const systeme = read(join(ROOT, rel))
  const vides = ['Produits aimés', 'Produits refusés'].filter((nom) => {
    const valeur = new RegExp(`^\\|\\s*\\*\\*${nom}\\*\\*\\s*\\|(.*)\\|\\s*$`, 'm').exec(systeme)?.[1].trim()
    return !valeur || /^_.*_$/.test(valeur)
  })
  if (vides.length > 0) {
    warn(`${rel} § Direction : ${vides.join(' et ')} à remplir — trois produits réels de chaque (skill design, étape 0).`)
  }
}

/** Copie du starter antérieure au moteur partagé : elle lirait `--ouvre` comme une route. */
function capturesDeRecette({ ROOT, read, warn }) {
  const rel = 'scripts/ui-shots-recette.mjs'
  if (!existsSync(join(ROOT, rel)) || read(join(ROOT, rel)).includes('ui-shots-capture')) return
  warn(`${rel} : version sans \`--ouvre\`, à recopier depuis .method/starters/supabase-auth/ui-shots-recette.mjs.`)
}

/** `eslint.config.mjs` appartient au projet : la synchro n'y ajoute pas l'exclusion des maquettes. */
function maquettesHorsLint({ ROOT, read, warn }) {
  const rel = 'eslint.config.mjs'
  if (!existsSync(join(ROOT, rel)) || read(join(ROOT, rel)).includes('maquettes-temp')) return
  warn(`${rel} : ajouter "**/maquettes-temp/**" aux \`globalIgnores\`, sinon une maquette en attente fait échouer \`pnpm verify\`.`)
}

export function verifierDesign(outils) {
  reglesDeBaseHorsLayer(outils)
  surfacesSansHauteurMax(outils)
  maquettesOubliees(outils)
  directionVide(outils)
  capturesDeRecette(outils)
  maquettesHorsLint(outils)
}
