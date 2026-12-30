#!/usr/bin/env node
/**
 * check-framework — cohérence interne du framework.
 *
 * Ce que ça empêche : que le framework pourrisse en silence. Une règle dont les
 * chemins ne désignent plus rien après une réorganisation de `src/`, un skill pointant vers un
 * fichier disparu, une commande `/xxx` citée dans la doc mais inexistante, une section citée en
 * review qui n'existe plus — autant de cas où Claude lit une instruction
 * fausse et agit dessus sans que rien ne le signale.
 *
 * Lancé par `pnpm check:framework`, étape 1 du skill commit-push.
 */
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs'
import { basename, dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { verifierInvariants } from './check-framework-invariants.mjs'
import { verifierRegles } from './check-framework-rules.mjs'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')
const CONV = join(ROOT, '.method/conventions')
const SKILLS = join(ROOT, '.claude/skills')
const CHECKLISTS = join(ROOT, '.method/checklists')

const errors = []
const warnings = []
const err = (m) => errors.push(m)
const warn = (m) => warnings.push(m)

// CRLF normalisés : sous Windows (autocrlf), les fichiers arrivent en \r\n et toute regex
// ancrée sur \n (frontmatter des skills, notamment) ne matchait plus rien — 8 faux « absent ».
const read = (p) => readFileSync(p, 'utf8').replace(/\r\n/g, '\n')
const walk = (dir, out = []) => {
  for (const e of readdirSync(dir)) {
    if (['node_modules', '.git', '.next', 'dist', 'coverage'].includes(e)) continue
    // Les worktrees d'autres sessions portent d'autres branches : pas l'arbre de ce dépôt.
    if (e === 'worktrees' && dir.replaceAll('\\', '/').endsWith('/.claude')) continue
    const p = join(dir, e)
    if (statSync(p).isDirectory()) walk(p, out)
    // Séparateurs POSIX : toutes les comparaisons du checker (exclusions, registry ↔ src/,
    // dédup de routes) sont écrites en `/` — en `\` elles échouaient toutes sous Windows.
    else out.push(p.replaceAll('\\', '/'))
  }
  return out
}

const SKILLS_REQUIS = ['dev', 'design', 'plan', 'revue', 'verify', 'wrap-up', 'commit-push', 'conventions', 'audit']

// ------------------------------------------------- 1. règles de code
const regles = verifierRegles({ ROOT, read, walk, err, warn })

// ------------------------------------------------- 2. CLAUDE.md
// Chargé en entier à chaque session et dans presque chaque sous-agent : au-delà de 200 lignes, il est
// suivi moins bien (https://code.claude.com/docs/en/memory). Avertissement : un projet y ajoute les siennes.
const MAX_LIGNES_CLAUDE = 200
const lignesClaude = read(join(ROOT, 'CLAUDE.md')).split('\n').length - 1
if (lignesClaude > MAX_LIGNES_CLAUDE) {
  warn(`CLAUDE.md : ${lignesClaude} lignes (max ${MAX_LIGNES_CLAUDE}). Ce qui ne vaut que pour certains fichiers va dans .claude/rules/, une procédure dans un skill.`)
}

// ------------------------------------------------- 3. documents de référence
// Lus à la demande : rien ne les charge, seule une citation de leur chemin y mène.
const citants = [join(ROOT, 'CLAUDE.md'), ...regles, ...walk(SKILLS), ...walk(join(ROOT, '.claude/agents'))]
const cites = citants.map(read).join('\n')
for (const f of readdirSync(CONV).filter((f) => f.endsWith('.md'))) {
  if (!cites.includes(`.method/conventions/${f}`) && !cites.includes(`${f} §`) && !cites.includes(`\`${f}\``)) {
    warn(`.method/conventions/${f} : cité par aucune règle, aucun skill ni CLAUDE.md, personne ne le lira.`)
  }
}

// ------------------------------------------------------------- 4. skills
const skillDirs = readdirSync(SKILLS).filter((d) => statSync(join(SKILLS, d)).isDirectory())

for (const dir of skillDirs) {
  const file = join(SKILLS, dir, 'SKILL.md')
  if (!existsSync(file)) {
    err(`Skill ${dir} : SKILL.md manquant.`)
    continue
  }
  const fm = /^---\n([\s\S]*?)\n---\n/.exec(read(file))
  if (!fm) {
    err(`Skill ${dir} : frontmatter absent — le skill ne se déclenchera jamais automatiquement.`)
    continue
  }
  const name = /^name:\s*(.+)$/m.exec(fm[1])?.[1].trim()
  const desc = /^description:\s*(.+)$/m.exec(fm[1])?.[1].trim()
  if (name !== dir) err(`Skill ${dir} : \`name: ${name}\` ne correspond pas au dossier.`)
  if (!desc) err(`Skill ${dir} : \`description\` absente — le déclenchement automatique repose dessus.`)
  else if (desc.replace(/^["']|["']$/g, '').length < 40)
    warn(`Skill ${dir} : description très courte (${desc.length} car.) — déclenchement peu fiable.`)
}
for (const s of SKILLS_REQUIS) {
  if (!skillDirs.includes(s)) err(`Skill manquant : ${s}`)
}

// Sous-agents : un skill qui lance `subagent_type: "x"` sans `.claude/agents/x.md` retombe sur
// l'agent généraliste, sans erreur — le designer ou le critique disparaîtrait en silence. Et un
// agent qu'aucun skill ne lance n'est plus maintenu par personne : il dérive comme une checklist
// orpheline.
const AGENTS = join(ROOT, '.claude/agents')
const agentsCites = new Set()
for (const dir of skillDirs) {
  const file = join(SKILLS, dir, 'SKILL.md')
  if (!existsSync(file)) continue
  for (const m of read(file).matchAll(/subagent_type:\s*"([\w-]+)"/g)) {
    agentsCites.add(m[1])
    const agentFile = join(AGENTS, `${m[1]}.md`)
    if (!existsSync(agentFile)) {
      err(`Skill ${dir} : sous-agent \`${m[1]}\` sans .claude/agents/${m[1]}.md.`)
      continue
    }
    const fm = /^---\n([\s\S]*?)\n---\n/.exec(read(agentFile))
    const name = fm && /^name:\s*(.+)$/m.exec(fm[1])?.[1].trim()
    if (name !== m[1]) err(`.claude/agents/${m[1]}.md : \`name\` absent ou différent du fichier — le sous-agent ne sera pas trouvé.`)
  }
}
for (const f of existsSync(AGENTS) ? readdirSync(AGENTS) : []) {
  const agent = f.replace(/\.md$/, '')
  if (f.endsWith('.md') && !agentsCites.has(agent)) {
    err(`Agent orphelin : .claude/agents/${f} n'est lancé par aucun skill (\`subagent_type: "${agent}"\`).`)
  }
}

// ------------------------------------- 5. commandes / skills / checklists référencés
const KNOWN_SLASH = new Set(skillDirs)

// Noms de skills supprimés ou renommés. Une référence qui subsiste dans la doc pointe vers une
// commande qui n'existe plus : c'est le mode de dérive le plus courant après un renommage.
const SLASH_OBSOLETES = [
  'tm-dev', 'tm-plan', 'tm-review', 'tm-verify', 'tm-wrap-up',
  'tm-fix', 'tm-feature', 'tm-sprint', 'tm-status', 'tm-evolve', 'tm-gate',
]
const mdFiles = walk(ROOT).filter((p) => p.endsWith('.md') && !p.includes('/docs/changelog.md'))

for (const p of mdFiles) {
  const rel = p.slice(ROOT.length + 1)
  const src = read(p)
  // Le lookbehind excluait le backtick — or la doc écrit ces commandes EXCLUSIVEMENT entre
  // backticks. Le contrôle ne pouvait donc jamais se déclencher : il coûtait de la lecture sans
  // rien attraper. On n'exclut plus que ce qui fait d'un `/xxx` un chemin, pas une commande.
  const motif = new RegExp(`(?<![\\w/~])\\/(${[...KNOWN_SLASH, ...SLASH_OBSOLETES].join('|')})\\b`, 'g')
  for (const m of src.matchAll(motif)) {
    if (!KNOWN_SLASH.has(m[1])) err(`${rel} : référence \`/${m[1]}\` qui n'existe pas dans .claude/skills/.`)
  }
}

// Une checklist que rien n'appelle dérive sans que personne le voie : c'est exactement ce qui
// est arrivé à story-done.md, resté sur une structure de review supprimée depuis.
const checklistRefs = mdFiles
  .filter((p) => !p.includes('/.method/checklists/'))
  .map((p) => read(p))
  .join('\n')
for (const f of existsSync(CHECKLISTS) ? readdirSync(CHECKLISTS) : []) {
  if (f.endsWith('.md') && !checklistRefs.includes(f)) {
    err(`Checklist orpheline : .method/checklists/${f} n'est appelée par aucun skill ni convention.`)
  }
}

// ------------------------------- 6. sections citées (`fichier.md § Section`)
// La gravité HAUTE/MOYENNE d'une review repose sur une citation. Si la section a été renommée,
// le blocage s'appuie sur une référence fantôme.
// Les 4 formes de citation qui font foi en review sont `<règle>.md § S`,
// `CLAUDE.md § S`, `checklists/code-review.md § S` et un AC de story. Seule la première était
// indexée : les deux autres formes vérifiables passaient sans contrôle.
const headingsByFile = new Map()
const indexerTitres = (nom, chemin) => {
  if (!existsSync(chemin)) return
  headingsByFile.set(
    nom,
    [...read(chemin).matchAll(/^#{2,4}\s+(.+)$/gm)].map((m) => norm(m[1]))
  )
}
for (const f of readdirSync(CONV)) {
  if (f.endsWith('.md')) indexerTitres(f, join(CONV, f))
}
// Après les documents de référence : à nom égal, c'est la règle qui se charge.
for (const p of regles) indexerTitres(basename(p), p)
if (existsSync(CHECKLISTS)) {
  for (const f of readdirSync(CHECKLISTS)) {
    if (f.endsWith('.md')) indexerTitres(f, join(CHECKLISTS, f))
  }
}
indexerTitres('CLAUDE.md', join(ROOT, 'CLAUDE.md'))

// Une story livrée ou un ADR cite les règles de sa date : les élaguer ne le rend pas faux.
const HISTORIQUE = /^docs\/(?:stories|decisions|review)\//
for (const p of mdFiles) {
  const rel = p.slice(ROOT.length + 1)
  if (HISTORIQUE.test(rel)) continue
  // `[A-Za-z0-9_-]` et pas `[a-z0-9-]` : `CLAUDE.md § X` ne matchait jamais, à cause des majuscules.
  for (const m of read(p).matchAll(/([A-Za-z0-9_-]+\.md)\s*§\s*([^`|\n.]+)/g)) {
    const headings = headingsByFile.get(m[1])
    if (!headings) continue
    const wanted = norm(m[2])
    // `<` couvre les gabarits `§ <section>`. La clause `includes('section')` qui l'accompagnait
    // désactivait le contrôle pour TOUT titre contenant le mot « section » — un trou, pas un garde.
    if (wanted.includes('<')) continue
    if (!headings.some((h) => h === wanted || h.startsWith(wanted) || wanted.startsWith(h))) {
      err(`${rel} : cite \`${m[1]} § ${m[2].trim()}\` — aucune section de ce nom dans le fichier.`)
    }
  }
}

// ----------------------------- 7. registry ↔ composants réellement présents
const registryPath = join(CONV, 'component-registry.md')
const componentsDir = join(ROOT, 'src/components')
if (existsSync(registryPath) && existsSync(componentsDir)) {
  const registry = read(registryPath)
  const listed = new Set([...registry.matchAll(/`(src\/[\w./-]+\.tsx?)`/g)].map((m) => m[1]))
  const actual = walk(componentsDir)
    .filter((p) => p.endsWith('.tsx'))
    .map((p) => p.slice(ROOT.length + 1))

  for (const f of actual) {
    if (!listed.has(f)) err(`component-registry.md : ${f} existe mais n'y figure pas (règle absolue n°3 — vérifier le registry avant de créer).`)
  }
  for (const f of listed) {
    if (f.startsWith('src/components/') && !existsSync(join(ROOT, f))) {
      err(`component-registry.md : référence ${f} qui n'existe plus.`)
    }
  }
}

// -------------------------------------------------- 8. hooks déclarés
const settingsPath = join(ROOT, '.claude/settings.json')
if (existsSync(settingsPath)) {
  const settings = JSON.parse(read(settingsPath))
  const hooks = (settings.hooks?.PreToolUse ?? []).flatMap((h) => h.hooks ?? [])
  for (const h of hooks) {
    const m = /\.claude\/hooks\/([\w.-]+)/.exec(h.command ?? '')
    if (m && !existsSync(join(ROOT, '.claude/hooks', m[1]))) err(`settings.json : hook déclaré mais absent — .claude/hooks/${m[1]}`)
  }
  const hooksDir = join(ROOT, '.claude/hooks')
  for (const f of existsSync(hooksDir) ? readdirSync(hooksDir) : []) {
    if (!hooks.some((h) => (h.command ?? '').includes(f))) warn(`Hook ${f} présent mais non déclaré dans settings.json — il ne s'exécute pas.`)
  }
}

// ------------------------------------- 9. chemins cités dans CLAUDE.md / README
for (const doc of ['CLAUDE.md', 'README.md']) {
  const p = join(ROOT, doc)
  if (!existsSync(p)) continue
  for (const m of read(p).matchAll(/`((?:\.method|\.claude|docs|src|scripts|tests)\/[\w./()-]+)`/g)) {
    const target = m[1].replace(/\/$/, '')
    if (target.includes('*') || target.includes('<')) continue
    if (!existsSync(join(ROOT, target))) err(`${doc} : chemin cité inexistant — ${target}`)
  }
}

// ------- 10 & 11. invariants de code + chaîne d'application (module séparé)
verifierInvariants({ ROOT, read, walk, err, warn })

report()

function norm(s) {
  return s
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[`*_]/g, '')
}

function report() {
  for (const w of warnings) console.log(`⚠  ${w}`)
  for (const e of errors) console.log(`✖  ${e}`)
  if (errors.length === 0) {
    console.log(`✔  Framework cohérent — ${regles.length} règles, ${readdirSync(SKILLS).length} skills${warnings.length ? `, ${warnings.length} avertissement(s)` : ''}.`)
    process.exit(0)
  }
  console.log(`\n${errors.length} erreur(s) de cohérence framework.`)
  process.exit(1)
}
