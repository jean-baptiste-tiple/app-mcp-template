/**
 * Règles de code de `.claude/rules/`, chargées par Claude Code quand il lit un fichier que leurs
 * `paths` désignent (https://code.claude.com/docs/en/memory). Lancé par `check-framework.mjs`.
 *
 * Ce que ça empêche : une règle qui ne se charge plus (dossier renommé), ou qui se charge à chaque
 * session parce que son frontmatter est invalide. Claude Code ne signale ni l'un ni l'autre.
 */
import { existsSync } from 'node:fs'
import { basename, dirname, join } from 'node:path'
import { developperAccolades } from './sync-method.mjs'

/** Au-delà, une règle est survolée : elle se scinde, ou s'élague. */
export const MAX_LIGNES_REGLE = 250

const FRONTMATTER = /^---\n([\s\S]*?)\n---\n/

/**
 * Frontmatter des règles : `paths` en liste YAML entre guillemets, et `optionnel`, lu ici seulement
 * (Claude Code ignore toute autre clé que `paths`). `optionnel: "src/mcp"` : la règle décrit une
 * capacité qui n'est installée que si ce chemin existe.
 */
export function lireRegle(src) {
  const bloc = FRONTMATTER.exec(src)?.[1] ?? ''
  const liste = /^paths:\n((?:[ \t]+- .+(?:\n|$))+)/m.exec(bloc)?.[1] ?? ''
  const paths = [...liste.matchAll(/^[ \t]+- "([^"]+)"[ \t]*$/gm)].map((m) => m[1])
  const complet = paths.length > 0 && paths.length === liste.trimEnd().split('\n').length
  return { paths: complet ? paths : [], optionnel: /^optionnel: "([^"]+)"$/m.exec(bloc)?.[1] ?? null }
}

/** Dossier dont dépend un glob : `src/mcp/**` → `src/mcp`, `scripts/smoke-mcp.mjs` → `scripts`. */
const dossierDuGlob = (glob) => {
  const prefixe = glob.split(/[*?[]/)[0]
  return prefixe.endsWith('/') ? prefixe.slice(0, -1) : dirname(prefixe)
}

/**
 * Un glob dont le dossier n'existe pas ne chargera jamais rien. Exemptés : les règles d'une capacité
 * non installée, et un glob d'une autre règle couvert par un de leurs dossiers absents
 * (`widgets/**\/*.tsx` de `ui-patterns` quand le canal MCP est retiré).
 * @param {{ROOT: string, read: (p: string) => string, walk: (d: string, o?: string[]) => string[],
 *          err: (m: string) => void, warn: (m: string) => void}} ctx
 * @returns {string[]} chemins absolus des règles
 */
export function verifierRegles({ ROOT, read, walk, err, warn }) {
  const dossier = join(ROOT, '.claude/rules')
  const fichiers = existsSync(dossier) ? walk(dossier).filter((p) => p.endsWith('.md')) : []
  if (fichiers.length === 0) {
    err('.claude/rules/ est vide ou absent — aucune règle de code ne se charge plus.')
    return []
  }
  const regles = fichiers.map((p) => ({ nom: basename(p), src: read(p), ...lireRegle(read(p)) }))
  const mort = (glob) => {
    const dir = dossierDuGlob(glob)
    return dir !== '.' && !existsSync(join(ROOT, dir))
  }
  const installee = ({ optionnel }) => !optionnel || existsSync(join(ROOT, optionnel))
  const globsDe = ({ paths }) => paths.flatMap(developperAccolades)
  const absents = regles.filter((r) => !installee(r)).flatMap((r) => globsDe(r).filter(mort).map(dossierDuGlob))
  const couvert = (glob) => absents.some((d) => `${dossierDuGlob(glob)}/`.startsWith(`${d}/`))

  for (const regle of regles) {
    const lignes = regle.src.split('\n').length - 1
    if (lignes > MAX_LIGNES_REGLE) err(`.claude/rules/${regle.nom} : ${lignes} lignes (max ${MAX_LIGNES_REGLE}), à élaguer ou scinder.`)
    if (regle.paths.length === 0) {
      err(`.claude/rules/${regle.nom} : \`paths\` absent ou illisible (liste YAML entre guillemets) — la règle se chargerait à chaque session.`)
      continue
    }
    if (!installee(regle)) continue
    const globs = globsDe(regle)
    const morts = globs.filter(mort)
    if (morts.length === globs.length) {
      err(`.claude/rules/${regle.nom} : aucun de ses chemins n'existe (${morts.join(', ')}), la règle ne se charge plus.`)
      continue
    }
    const signales = morts.filter((glob) => !couvert(glob))
    if (signales.length > 0) warn(`.claude/rules/${regle.nom} : chemin(s) sans dossier : ${signales.join(', ')}`)
  }
  conventionsRemplacees({ ROOT, regles, walk, warn })
  return fichiers
}

/** Projet synchronisé depuis une version où les règles se lisaient sur consigne : rien ne les charge plus. */
function conventionsRemplacees({ ROOT, regles, walk, warn }) {
  const dossier = join(ROOT, '.method/conventions')
  if (!existsSync(dossier)) return
  const noms = new Set([...regles.map((r) => r.nom), '_index.md'])
  const restes = walk(dossier).map((p) => basename(p)).filter((nom) => noms.has(nom))
  if (restes.length === 0) return
  warn(
    `.method/conventions/ : ${restes.join(', ')} remplacé(s) par .claude/rules/ et plus chargé(s) — porter ce qui est propre au projet, puis supprimer.`
  )
}
