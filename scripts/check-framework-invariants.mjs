#!/usr/bin/env node
/**
 * Deuxième moitié de `check-framework` : ce qui porte sur le CODE et sur l'OUTILLAGE, là où le
 * fichier principal ne vérifie que la cohérence documentaire du framework (tags, globs, skills,
 * sections citées).
 *
 * La séparation n'est pas cosmétique : ces deux blocs répondent à une question différente.
 * « Le framework se décrit-il correctement ? » d'un côté, « ses garanties sont-elles encore
 * branchées ? » de l'autre. Le second est le seul à pouvoir échouer sur un projet dont la
 * documentation est parfaite.
 *
 * Exception : `verifierGlobsVivants` (cohérence documentaire) vit ici parce que `check-framework`
 * s'exécute à l'import et ne peut pas être testé ; il dépend de l'arbre (capacités installées).
 */
import { existsSync, readdirSync } from 'node:fs'
import { dirname, join, relative } from 'node:path'
import { verifierManifeste } from './sync-method.mjs'
import { reglesDeBaseHorsLayer, surfacesSansHauteurMax } from './check-framework-ui.mjs'

/** Dossier dont dépend un glob : `src/mcp/**` → `src/mcp`, `scripts/smoke-mcp.mjs` → `scripts`. */
const dossierDuGlob = (g) => {
  const prefix = g.split(/[*?[]/)[0]
  return prefix.endsWith('/') ? prefix.slice(0, -1) : dirname(prefix)
}

/**
 * Tags du tableau « Capacités non installées » de `_index.md` qui ne sont PAS installés ici.
 * Une ligne dont la colonne « Vérifiable par » dit « dossier `X` présent » est évaluée : son tag
 * n'est non installé que si le dossier manque. C'est le cas du canal MCP, installé par défaut
 * mais retirable (connecteur privé Oto, plateforme Otomata) : le lister sans condition aurait
 * cessé de vérifier ses globs dans le template, où il est installé. Les autres lignes restent non
 * installées tant qu'elles figurent dans le tableau.
 */
export function tagsNonInstalles(indexSrc, ROOT) {
  const section = /## Capacités non installées([\s\S]*?)(?=\n## |$)/.exec(indexSrc)?.[1] ?? ''
  const nonInstalles = new Set()
  for (const ligne of section.split('\n')) {
    if (!ligne.startsWith('|') || /^\|[\s|:-]+\|$/.test(ligne)) continue
    const cells = ligne.split('|').slice(1, -1)
    const noms = [...(cells[0] ?? '').matchAll(/`([a-z0-9-]+)`/g)].map((m) => m[1])
    const dossier = /dossier `([^`]+)` présent/.exec(cells.at(-1) ?? '')?.[1]
    if (dossier && existsSync(join(ROOT, dossier.replace(/\/$/, '')))) continue
    for (const n of noms) nonInstalles.add(n)
  }
  return nonInstalles
}

/**
 * Globs morts : un glob dont le dossier n'existe pas ne matchera jamais, c'est ce qui arrive quand
 * `src/lib/actions/` devient `src/features/*\/actions/`. Exemptés : les globs d'un tag non
 * installé, et un glob d'un autre tag couvert par un glob mort d'un tag non installé
 * (`widgets/**\/*.tsx` de `ui` quand le canal MCP est retiré).
 * @param {{ROOT: string, indexSrc: string, tags: {tag: string, globs: string[]}[],
 *          err: (m: string) => void, warn: (m: string) => void}} ctx
 */
export function verifierGlobsVivants({ ROOT, indexSrc, tags, err, warn }) {
  const nonInstalles = tagsNonInstalles(indexSrc, ROOT)
  const mort = (g) => {
    const dir = dossierDuGlob(g)
    return Boolean(dir) && dir !== '.' && !existsSync(join(ROOT, dir))
  }
  const dossiersAbsents = tags
    .filter(({ tag }) => nonInstalles.has(tag))
    .flatMap(({ globs }) => globs.filter(mort).map(dossierDuGlob))
  const couvert = (g) => {
    const dir = dossierDuGlob(g)
    return dossiersAbsents.some((d) => dir === d || dir.startsWith(`${d}/`))
  }

  for (const { tag, globs } of tags) {
    if (nonInstalles.has(tag)) continue
    const morts = globs.filter(mort)
    if (morts.length === globs.length) {
      err(
        `_index.md : tag \`${tag}\` — aucun de ses globs ne peut matcher (${morts.join(', ')}). ` +
          `Corriger les chemins, ou déclarer le tag sous « ## Capacités non installées ».`
      )
      continue
    }
    const signales = morts.filter((g) => !couvert(g))
    if (signales.length) warn(`_index.md : tag \`${tag}\` — glob(s) sans dossier correspondant : ${signales.join(', ')}`)
  }
}

/**
 * @param {{ROOT: string, read: (p: string) => string, walk: (d: string, o?: string[]) => string[],
 *          err: (m: string) => void, warn: (m: string) => void}} ctx
 */
export function verifierInvariants({ ROOT, read, walk, err, warn }) {
  invariantsDeCode({ ROOT, read, walk, err })
  invariantsUi({ ROOT, read, walk, err })
  reglesDeBaseHorsLayer({ ROOT, read, err })
  surfacesSansHauteurMax({ ROOT, read, walk, err })
  chaineDApplication({ ROOT, read, err, warn })
  invariantsDependabot({ ROOT, read, err, warn })
  verifierManifeste(ROOT, err)
  caracteresDeControle({ ROOT, read, walk, err })
}

/**
 * Un chemin Windows écrit par un outil qui interprète les échappements (`C:\apps` devient `C:`,
 * BEL, `pps`) laisse des octets invisibles à la relecture dans la méthode (treso-luciole,
 * 2026-11-24). `docs/` aussi : une story de 99deco l'a pris le 2026-12-07 (`\a` d'un script
 * Python en ligne). Tabulation, CR et LF exceptés.
 */
function caracteresDeControle({ ROOT, read, walk, err }) {
  const racines = ['.method', '.claude', 'docs'].map((d) => join(ROOT, d)).filter((d) => existsSync(d))
  // `.claude/worktrees/` porte l'arbre d'autres branches (autres sessions) : pas ce dépôt.
  const fichiers = [...racines.flatMap((d) => walk(d)), join(ROOT, 'CLAUDE.md')].filter(
    (f) => !f.replaceAll('\\', '/').includes('/.claude/worktrees/')
  )
  for (const f of fichiers.filter((f) => f.endsWith('.md') && existsSync(f))) {
    read(f).split('\n').forEach((ligne, i) => {
      if (/[\x00-\x08\x0B\x0C\x0E-\x1F]/.test(ligne)) {
        err(`${relative(ROOT, f).replace(/\\/g, '/')}:${i + 1} : caractère de contrôle invisible (chemin Windows décodé ?).`)
      }
    })
  }
}

/** Tables créées par une migration sans que la même migration active la RLS. */
function tablesSansRls(sql) {
  const manquantes = []
  for (const m of sql.matchAll(/CREATE\s+TABLE\s+(?:IF\s+NOT\s+EXISTS\s+)?([\w."]+)/gi)) {
    const table = m[1].replace(/"/g, '').split('.').pop()
    const rls = new RegExp(
      `ALTER\\s+TABLE[^;]*\\b${table}\\b[^;]*ENABLE\\s+ROW\\s+LEVEL\\s+SECURITY`,
      'is'
    )
    if (!rls.test(sql)) manquantes.push(table)
  }
  return manquantes
}

// ---------------- invariants de CLAUDE.md que rien ne vérifiait
// Trois règles annoncées comme absolues et laissées au jugement. Elles sont mécanisables :
// les laisser en prose, c'est accepter qu'elles se dégradent sans trace.
function invariantsDeCode({ ROOT, read, walk, err }) {
  // « RLS activée sur toute table » (CLAUDE.md § Invariants techniques)
  const migrations = join(ROOT, 'supabase/migrations')
  if (existsSync(migrations)) {
    for (const f of readdirSync(migrations).filter((f) => f.endsWith('.sql'))) {
      for (const table of tablesSansRls(read(join(migrations, f)))) {
        err(
          `supabase/migrations/${f} : table \`${table}\` créée sans \`ENABLE ROW LEVEL SECURITY\` dans la même migration.`
        )
      }
    }
  }

  // « Deux page.tsx ne doivent jamais résoudre le même chemin » — Next ne le signale pas, il en
  // choisit un en silence. Le template s'y était fait prendre : `/` était servi par un redirect
  // vers une route inexistante, et la page du route group n'était jamais rendue.
  const appDir = join(ROOT, 'src/app')
  if (existsSync(appDir)) {
    const routes = new Map()
    for (const p of walk(appDir).filter((p) => /[\\/]page\.tsx?$/.test(p))) {
      const rel = p.slice(appDir.length + 1)
      const chemin =
        '/' +
        rel
          .replace(/\/?page\.tsx?$/, '')
          .split('/')
          .filter((s) => !/^\(.*\)$/.test(s))
          .join('/')
      if (routes.has(chemin)) {
        err(
          `Deux page.tsx résolvent \`${chemin}\` : ${routes.get(chemin)} et ${rel}. Next n'échoue pas, il en choisit un en silence.`
        )
      } else routes.set(chemin, rel)
    }
  }

  // « Classes sémantiques uniquement, aucune couleur Tailwind numérotée » (CLAUDE.md § Design system)
  const srcDir = join(ROOT, 'src')
  if (existsSync(srcDir)) {
    const COULEUR =
      /\b(?:bg|text|border|ring|fill|stroke|from|via|to|decoration|outline|divide|shadow|accent|caret|placeholder)-(?:slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose)-\d{2,3}\b/
    for (const p of walk(srcDir).filter((p) => /\.tsx?$/.test(p))) {
      read(p)
        .split('\n')
        .forEach((l, i) => {
          const m = COULEUR.exec(l)
          if (m) {
            err(
              `${p.slice(ROOT.length + 1)}:${i + 1} : couleur Tailwind numérotée \`${m[0]}\` — utiliser une classe sémantique (bg-primary, text-muted-foreground…).`
            )
          }
        })
    }
  }
}

// ---------------------------------------------- invariants UI des fichiers .tsx
// Ces règles étaient tenues par jugement en review et se dégradaient sans trace, comme celles
// d'`invariantsDeCode` : mécanisées ici, elles échouent au lieu de dériver d'un écran à l'autre.
const UI = 'ui-patterns.md § Design system verrouillé'
const REGLES_UI = [
  {
    motif: /[—–]/,
    message: 'tiret cadratin dans une chaîne visible — utiliser `-`, `,` ou `.` (ui-patterns.md § Texte visible)',
  },
  {
    motif: /\b(?:min-|max-)?h-screen\b/,
    message: 'hauteur en `*-screen` — utiliser `h-dvh` / `min-h-dvh` / `max-h-dvh` (ui-patterns.md § Responsive)',
  },
  {
    // Widgets exclus : bundles single-file pour les hosts MCP, styles inline imposés par leur CSP.
    // `-[` suivi d'un chiffre exclu : `text-[15px]` ou `border-[3px]` sont des tailles, pas des
    // couleurs (la taille de texte est couverte par la règle suivante).
    motif:
      /(?:className|style)\b.*#[0-9a-fA-F]{3,8}\b|\b(?:rgba?|hsl|oklch)\(|\b(?:bg|text|border|ring|fill|stroke|from|via|to)-\[(?![\d.])/,
    message: `couleur en dur — utiliser un token sémantique (${UI})`,
    horsWidgets: true,
  },
  {
    motif: /\btext-\[\d+(?:\.\d+)?(?:px|rem)\]|\brounded-\[|\bz-\[/,
    message: `valeur arbitraire de taille ou de couche — utiliser l'échelle du thème (${UI})`,
  },
  {
    // Les tokens sémantiques changent déjà avec le thème : un `dark:` de couleur les contourne.
    // `dark:rotate-90`, `dark:scale-0` (non-couleur) restent autorisés.
    motif: /\bdark:(?:[\w-]+:)*(?:bg|text|border|ring)-/,
    message: `\`dark:\` sur une couleur — les tokens sémantiques suivent déjà le thème (${UI})`,
  },
  {
    motif: /['"]lucide-react['"]/,
    message: 'import de `lucide-react` — icônes Phosphor (ui-patterns.md § Icônes)',
  },
  {
    motif: /(?:^|[\s"'`])(?:focus:)?outline-none\b/,
    sauf: /focus-visible:/,
    message: '`outline-none` sans `focus-visible:` sur la même ligne — focus invisible (accessibility-patterns.md § Ordre de focus)',
  },
  {
    // Heuristique mono-ligne assumée : une balise ouverte sur une ligne et dont le `onClick`
    // est sur la suivante passe. Elle attrape le cas courant sans parser le JSX.
    motif: /<(?:div|span)\b[^>]*\bonClick=/,
    message: '`onClick` sur un `<div>`/`<span>` — utiliser `<button>` (accessibility-patterns.md § Ordre de focus)',
  },
]

function invariantsUi({ ROOT, read, walk, err }) {
  for (const dossier of ['src', 'widgets']) {
    const racine = join(ROOT, dossier)
    if (!existsSync(racine)) continue
    for (const p of walk(racine).filter((p) => p.endsWith('.tsx'))) {
      const rel = p.slice(ROOT.length + 1).replaceAll('\\', '/')
      // Shadcn : régénéré par la CLI, une correction à la main serait écrasée au prochain `add`.
      if (rel.startsWith('src/components/ui/')) continue
      read(p)
        .split('\n')
        .forEach((l, i) => {
          if (/^\s*(?:\/\/|\*|\/\*|\{\/\*)/.test(l)) return
          for (const r of REGLES_UI) {
            if (r.horsWidgets && dossier === 'widgets') continue
            const m = r.motif.exec(l)
            if (m && !(r.sauf && r.sauf.test(l))) err(`${rel}:${i + 1} : \`${m[0].trim()}\` ${r.message}.`)
          }
        })
    }
  }
}

// ------------------------- la chaîne d'application est-elle encore branchée ?
// Jusqu'ici le vérificateur ne contrôlait que la cohérence DOCUMENTAIRE. On pouvait vider
// settings.json de ses hooks, réduire enforce-git-gate.mjs à `process.exit(0)` ou remplacer
// `type-check` par `echo ok` : exit 0 dans les trois cas. Toutes les garanties du framework
// étaient désactivables sans que son propre check bronche.
function chaineDApplication({ ROOT, read, err, warn }) {
  const pkgPath = join(ROOT, 'package.json')
  if (existsSync(pkgPath)) {
    const scripts = JSON.parse(read(pkgPath)).scripts ?? {}
    const ATTENDUS = {
      'check:framework': /node\s+scripts\/check-framework\.mjs/,
      'type-check': /tsc\s+--noEmit/,
      lint: /eslint/,
      test: /vitest/,
      verify: /check:framework.*type-check.*lint.*test.*verify-receipt\.mjs\s+write/s,
    }
    for (const [nom, motif] of Object.entries(ATTENDUS)) {
      if (!scripts[nom]) {
        err(`package.json : script \`${nom}\` absent — \`pnpm verify\` ne peut plus l'enchaîner.`)
      } else if (!motif.test(scripts[nom])) {
        err(`package.json : script \`${nom}\` ne lance plus ce qu'il annonce (« ${scripts[nom]} »).`)
      }
    }
    if (scripts.lint && !/--max-warnings\s+0/.test(scripts.lint)) {
      err(
        "package.json : `lint` sans `--max-warnings 0` — les règles ESLint en `warn` ne bloquent rien, alors que les conventions les annoncent « appliquées par l'outillage »."
      )
    }
  }

  // Un hook déclaré mais vidé de sa substance est pire qu'un hook absent : il donne l'illusion
  // d'une garantie. On ne valide pas le contenu ligne à ligne, seulement qu'il refuse quelque chose.
  for (const f of ['enforce-git-gate.mjs', 'enforce-bash-rules.mjs', 'coordinate-sessions.mjs']) {
    const p = join(ROOT, '.claude/hooks', f)
    if (!existsSync(p)) {
      err(`.claude/hooks/${f} absent — la garantie qu'il porte n'existe plus.`)
      continue
    }
    if (!/process\.exit\(2\)/.test(read(p))) {
      err(`.claude/hooks/${f} ne contient aucun \`process.exit(2)\` — il ne bloque plus rien.`)
    }
  }

  // Les hooks de commande doivent voir les deux outils shell : un `git commit` lancé par l'outil
  // PowerShell passait sans gate, et un verify lancé de PowerShell gelait sa propre session
  // (app-pmo, 2026-11-24).
  const settingsPath = join(ROOT, '.claude/settings.json')
  if (existsSync(settingsPath)) {
    const entrees = JSON.parse(read(settingsPath)).hooks?.PreToolUse ?? []
    for (const f of ['enforce-git-gate.mjs', 'enforce-bash-rules.mjs', 'coordinate-sessions.mjs']) {
      const matchers = entrees
        .filter((e) => (e.hooks ?? []).some((h) => String(h.command ?? '').includes(f)))
        .map((e) => String(e.matcher ?? ''))
      if (!matchers.length) continue
      const voit = (outil) => matchers.some((m) => new RegExp(`(?:^|\\|)${outil}(?:$|\\|)`).test(m))
      if (!voit('Bash') || !voit('PowerShell')) {
        err(`.claude/settings.json : ${f} ne surveille pas Bash et PowerShell (matcher « ${matchers.join(' / ')} »).`)
      }
    }
  }

  // Le hook git couvre les commits lancés depuis un script, invisibles au hook PreToolUse.
  const preCommit = join(ROOT, '.githooks/pre-commit')
  if (!existsSync(preCommit)) {
    warn(".githooks/pre-commit absent — un `git commit` lancé depuis un script n'est contrôlé par rien.")
  } else if (!/verify-receipt/.test(read(preCommit))) {
    err('.githooks/pre-commit ne vérifie plus le reçu.')
  }
}

// ------------------------------- un pin de package.json est-il protégé de Dependabot ?
// `versioning-strategy: increase` réécrit la plage : un pin exact ou tilde sans entrée `ignore`
// sur les mineures reçoit chaque semaine une PR qui le casse, et la raison du pin (tech-stack.md)
// n'est relue par personne au moment du merge.
const DEPENDABOT = 'deployment-patterns.md § Dependabot'

/**
 * Entrées `ignore` de l'écosystème npm, sans dépendance YAML. Parseur minimal pour le format
 * écrit par le template : une entrée commence par `- dependency-name:` (valeur avec ou sans
 * guillemets, commentaire de fin de ligne toléré) et sa ligne `update-types: [...]` suit.
 * Une syntaxe YAML plus libre (liste multi-ligne, ancres) n'est pas lue.
 */
function ignoresNpm(yaml) {
  const entrees = []
  let ecosysteme = null
  let courante = null
  for (const l of yaml.split(/\r?\n/)) {
    const eco = /^\s*-\s*package-ecosystem:\s*["']?([\w-]+)/.exec(l)
    if (eco) {
      ecosysteme = eco[1]
      courante = null
      continue
    }
    if (ecosysteme !== 'npm') continue
    const nom = /^\s*-\s*dependency-name:\s*(?:"([^"]+)"|'([^']+)'|([^\s#]+))/.exec(l)
    const types = /^\s*update-types:\s*\[([^\]]*)\]/.exec(l)
    if (nom) {
      courante = { nom: nom[1] ?? nom[2] ?? nom[3], types: [] }
      entrees.push(courante)
    } else if (types && courante) {
      courante.types = types[1].split(',').map((t) => t.trim().replace(/^["']|["']$/g, ''))
      courante = null
    }
  }
  return entrees
}

function invariantsDependabot({ ROOT, read, err, warn }) {
  const pkgPath = join(ROOT, 'package.json')
  if (!existsSync(pkgPath)) return
  const pkg = JSON.parse(read(pkgPath))
  const pins = Object.entries({ ...pkg.dependencies, ...pkg.devDependencies }).filter(([, spec]) =>
    /^[\d~]/.test(spec)
  )

  const configPath = join(ROOT, '.github/dependabot.yml')
  if (!existsSync(configPath)) {
    warn(`Dependabot non configuré (.github/dependabot.yml absent) : aucune mise à jour de dépendance n'est proposée (${DEPENDABOT}).`)
    return
  }
  const entrees = ignoresNpm(read(configPath))
  const ignore = (nom, type) => entrees.some((e) => e.nom === nom && e.types.includes(type))

  for (const [nom, spec] of pins) {
    if (!ignore(nom, 'version-update:semver-minor')) {
      err(
        `package.json : \`${nom}\` épinglé en \`${spec}\` sans entrée \`ignore\` sur les mineures dans .github/dependabot.yml — Dependabot proposera de casser le pin (${DEPENDABOT}).`
      )
    }
  }
  if (!ignore('*', 'version-update:semver-major')) {
    err(
      `.github/dependabot.yml : les majeures ne sont pas ignorées globalement ; une majeure est une décision de tech-stack.md, pas une PR hebdomadaire (${DEPENDABOT}).`
    )
  }
}
