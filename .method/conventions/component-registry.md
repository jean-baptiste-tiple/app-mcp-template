# Component Registry

> Derniere MAJ : 2026-12-30
> VERIFIER ce fichier AVANT de creer un composant/hook/util.

## UI Components (Shadcn/ui — installes)

| Composant | Path | Notes |
|-----------|------|-------|
| Accordion | `src/components/ui/accordion.tsx` | Radix, animation chevron |
| Alert | `src/components/ui/alert.tsx` | default, destructive. Gabarit Shadcn v4 réinstallé par la CLI (2026-11-06) : `AlertTitle` rendu en `div` (`data-slot="alert-title"`, `line-clamp-1`), plus de `h5` qui cassait la hiérarchie des titres ; bordure neutre pour `destructive` (icône + texte portent l'erreur). Seule personnalisation : description `destructive` en `text-destructive` plein (`/90` tombe à 4,49:1 sur `bg-card`, sous AA), à reposer à chaque réinstallation |
| AlertDialog | `src/components/ui/alert-dialog.tsx` | Confirmation modale. Mêmes personnalisations que `Dialog` ; liste longue dans `DialogBody` |
| Avatar | `src/components/ui/avatar.tsx` | Image + fallback initiales |
| Badge | `src/components/ui/badge.tsx` | État posé par le système (un classement est un `Tag`). 6 variants (default, secondary, destructive, outline, success, warning). Personnalisation : aucune couleur au survol, il n'est pas cliquable |
| Breadcrumb | `src/components/ui/breadcrumb.tsx` | Fil d'ariane avec separateurs. Personnalisation : zone tactile de 44 px sous `md` |
| Button | `src/components/ui/button.tsx` | 6 variants, 4 sizes, asChild. Personnalisations : `link` en `text-primary-dark` ; 44 px sous `md` à toutes les tailles (`h-11 md:h-9`, `sm` `h-11 md:h-8`) ; anneau de focus de 2 px décalé (`ring-offset-2`), sinon invisible sur `default` |
| Calendar | `src/components/ui/calendar.tsx` | react-day-picker 10, gabarit Shadcn v4 réinstallé par la CLI (2026-11-06). Personnalisations : locale `fr` par défaut (prop `locale` surchargeable) ; `size: null` sur ses boutons, pour garder la taille de ses cellules quand `Button` passe à 44 px. Exporte aussi `CalendarDayButton`. Rendu dans `/design-system` (Formulaires) |
| Card | `src/components/ui/card.tsx` | Header, Title, Description, Content, Footer |
| Checkbox | `src/components/ui/checkbox.tsx` | Radix Checkbox |
| Command | `src/components/ui/command.tsx` | Palette de commandes (cmdk). Personnalisations : recherche sans accents (`matchesSearch`), `CommandDialog` avec `title` (nom annoncé, à donner), ancré en haut et borné à 80 % de la hauteur, liste nommée |
| Dialog | `src/components/ui/dialog.tsx` | Modal Radix. Personnalisations : hauteur maximale et défilement, `DialogBody` (seul ce bloc défile), titre `text-base`, croix de 44 px, ouverture sans glissement (il s'ajoutait au centrage de Tailwind v4), focus rendu à l'élément d'origine (`useReturnFocus`) |
| DropdownMenu | `src/components/ui/dropdown-menu.tsx` | Menu contextuel complet. Personnalisations : hauteur maximale et défilement (sous-menu compris, dans un `Portal`, large au plus de la place à côté du menu), 8 px des bords, entrées de 44 px sous `md` |
| Form | `src/components/ui/form.tsx` | Integration react-hook-form. Personnalisation : aide et erreur en `text-xs` |
| Input | `src/components/ui/input.tsx` | Focus ring `--ring`. Personnalisations : `h-11 text-base md:h-9 md:text-sm`, bordure `destructive` si `aria-invalid` |
| Label | `src/components/ui/label.tsx` | Radix Label. Personnalisation : `block`, sinon l'espace au-dessus du champ de `FormItem` est perdu |
| Popover | `src/components/ui/popover.tsx` | Contenu flottant. Personnalisations : hauteur et largeur maximales, défilement, 8 px des bords. `modal` obligatoire s'il s'ouvre dans un `Dialog` (molette) |
| Progress | `src/components/ui/progress.tsx` | Barre de progression |
| RadioGroup | `src/components/ui/radio-group.tsx` | Radix RadioGroup, `primary-dark` |
| ScrollArea | `src/components/ui/scroll-area.tsx` | Zone scrollable custom. Personnalisation : zone focalisable, pour défiler au clavier |
| Select | `src/components/ui/select.tsx` | Radix Select. 4 à 7 choix (`ui-patterns.md § Surfaces flottantes`). Mêmes personnalisations que Input sur le déclencheur ; liste bornée, 8 px des bords, entrées de 44 px sous `md` |
| Separator | `src/components/ui/separator.tsx` | Horizontal/vertical |
| Sheet | `src/components/ui/sheet.tsx` | Panneau lateral (4 directions). Personnalisations : `SheetBody` (seul ce bloc défile), hauteur maximale en haut et en bas, croix après le contenu (le focus arrive dans le contenu), focus rendu (`useReturnFocus`) |
| Skeleton | `src/components/ui/skeleton.tsx` | Placeholder anime |
| Slider | `src/components/ui/slider.tsx` | Range input. Personnalisation : curseur natif aux couleurs du thème, 44 px sous `md` |
| Sonner | `src/components/ui/sonner.tsx` | Toast notifications. Personnalisation : couleurs liées aux tokens, seule l'icône est colorée |
| Spinner | `src/components/ui/spinner.tsx` | SVG anime, 3 tailles, `text-primary-dark` |
| Switch | `src/components/ui/switch.tsx` | Toggle on/off |
| Table | `src/components/ui/table.tsx` | Wrappers HTML table |
| Tabs | `src/components/ui/tabs.tsx` | Navigation par onglets. Personnalisation : la liste défile quand elle dépasse la largeur, onglets de 44 px sous `md` |
| Textarea | `src/components/ui/textarea.tsx` | Champ multi-lignes. Personnalisations : `text-base md:text-sm`, bordure `destructive` si `aria-invalid` |
| Toggle | `src/components/ui/toggle.tsx` | Bouton toggle. Personnalisation : 44 px sous `md` à toutes les tailles |
| ToggleGroup | `src/components/ui/toggle-group.tsx` | Groupe de toggles, 2 ou 3 choix. Personnalisation : 8 px entre deux choix sous `md` |
| Tooltip | `src/components/ui/tooltip.tsx` | Info-bulle. Personnalisations : `TooltipProvider` dans le layout racine, 300 ms, 320 px au plus |

### Réinstaller un composant (`pnpm dlx shadcn@latest add <nom> --overwrite`)

Le registry « new-york-v4 » de shadcn (novembre 2026) déclare ses composants avec le paquet npm
`cn` (son remplaçant de clsx + tailwind-merge) et le méta-paquet `radix-ui`, et écrit
`import { cn } from "cn"` en dur, quel que soit `aliases.utils` de `components.json`. Le template
garde `src/lib/utils/cn.ts` et les `@radix-ui/react-*` individuels. Après chaque `add` :

1. lancer d'abord `--dry-run` et refuser l'écrasement d'un composant dont la ligne ci-dessus porte une
   personnalisation (`button.tsx`, `input.tsx` et toutes les surfaces flottantes surtout) ; sinon le restaurer depuis git ;
2. remettre `import { cn } from "@/lib/utils/cn"` dans le fichier régénéré ;
3. retirer `cn` et `radix-ui` de `package.json` et relancer `pnpm install` ;
4. reposer les personnalisations du composant si elles existent (ex. `locale = fr` de
   `calendar.tsx`) et mettre à jour sa ligne ici.

Adopter `cn` et `radix-ui` (direction prise par shadcn) est une décision de `tech-stack.md`, pas
un effet de bord d'un `add`.

## Icones animees (lucide-animated)

Registry shadcn distinct de celui de Shadcn/ui, meme commande. Les fichiers atterrissent dans
`src/components/ui/` et sont vendored : ne pas les modifier a la main, les reinstaller.

```bash
pnpm dlx shadcn@latest add "https://lucide-animated.com/r/<nom>.json"
```

466 icones disponibles (`https://lucide-animated.com/r/registry.json` liste les noms). Chacune
tire `motion` et s'anime au hover ; la ref exposee (`startAnimation` / `stopAnimation`) permet
de piloter l'animation depuis le parent.

| Composant | Path | Notes |
|-----------|------|-------|
| DeleteIcon | `src/components/ui/delete.tsx` | Poubelle, couvercle qui se souleve. Client component. Rendu dans `/design-system` (Buttons) |
| SettingsIcon | `src/components/ui/settings.tsx` | Engrenage qui tourne. Client component. Rendu dans `/design-system` (Buttons). N'honore pas `prefers-reduced-motion` (vendored, `motion` 14) : usage décoratif seulement, jamais porteur d'information |

Ces composants rendent un `<div>` decoratif, sans role ni label : l'appelant porte
l'accessibilite — `<button aria-label="...">` autour, `aria-hidden` sur l'icone
(`accessibility-patterns.md` § Images).

## Composants metier partages

| Composant | Path | Props cles | Notes |
|-----------|------|------------|-------|
| ThemeProvider | `src/components/theme-provider.tsx` | children, attribute, defaultTheme | Provider next-themes (client) |
| ThemeToggle | `src/components/theme-toggle.tsx` | — | Bouton toggle light/dark, icones Phosphor (client) |
| PageContainer | `src/components/page-container.tsx` | heading?, description?, back? ({href, label}), actions?, children | Page : retour, `h1`, actions à droite, marges, largeur `--page-width`. Le layout ne pose aucune marge |
| PageSection | `src/components/page-section.tsx` | heading, action?, className?, children | Section `h2` avec geste à droite, sans phrase ni card |
| EmptyState | `src/components/empty-state.tsx` | icon?, heading, description?, action?, headingLevel? (2 \| 3) | Etat vide (listes, tables). `headingLevel` 2 par défaut (directement sous le `h1` de la page), 3 sous un titre de section `h2` : aucun niveau de titre sauté (règle `heading-order`) |
| StatCard, StatGroup | `src/components/stat-card.tsx` | label, value (ReactNode), description?, icon?, trend? ; StatGroup : label, children | Chiffre clé ; `StatGroup` en réunit quatre dans une bande (2 par ligne, puis 4 dès 672 px de conteneur) |
| DataTable | `src/components/data-table.tsx` | columns (width `fit`\|`fill`, align, hideBelow, sort, total, render), data, emptyMessage?, rowHref? | Table generique typee (`tables-patterns.md § Largeurs de colonnes`). `T` est un `type`, pas une `interface` |
| Combobox | `src/components/combobox.tsx` | options ({value, label}[]), placeholder, value, onValueChange, multiple? | Liste avec recherche sans accents, dès 8 choix ; `multiple` affiche trois `Tag` puis « et N autres ». Accepte les props d'un bouton, donc `FormControl` (client) |
| DatePicker | `src/components/date-picker.tsx` | value (ISO ou texte saisi), onValueChange | Date au clavier (« 2/12/2026 », « 02122026 ») ou au calendrier ; valide avec `z.iso.date()` (client) |
| Tag | `src/components/tag.tsx` | label, onRemove? | Classement posé par l'utilisateur, neutre, tronqué à 192 px |
| CopyButton | `src/components/copy-button.tsx` | value, label?, size?, variant? | Copie presse-papiers + feedback 2s, annonce `role="status"` (client) |
| AppLogo | `src/components/logo.tsx` | size? | Logo PLACEHOLDER neutre aux tokens `primary` (decoratif, `aria-hidden`) — a remplacer a la story de setup |
| SidebarNav | `src/components/sidebar-nav.tsx` | onNavigate? | Liens du sidebar `(dashboard)` et du menu mobile, item actif `aria-current` (client, usePathname) |
| MobileNav | `src/components/mobile-nav.tsx` | — | Barre mobile < md : bouton menu (`aria-label`) ouvrant un Sheet avec `SidebarNav`, refermé au clic sur un lien (client) |
| NavItem, NAV_ITEMS, isNavItemActive | `src/components/nav-items.ts` | — | Source unique des liens du sidebar et du menu mobile ; actif = racine exacte ou segment entier |

## Hooks

| Hook | Path | Retourne | Notes |
|------|------|----------|-------|
| useQueryParams | `src/hooks/use-query-params.ts` | `{ params, setParam }` | Filtres, recherche et tri dans l'URL, en avance sur le serveur ; appelant sous `<Suspense>` |
| useReturnFocus | `src/hooks/use-return-focus.ts` | props à étaler sur un `Content` Radix | Rend le focus à l'élément d'origine, menu compris ; déjà posé dans `Dialog`, `AlertDialog`, `Sheet` |
<!-- Ajouter ici chaque hook custom cree -->

## Server Actions

| Action | Path | Input -> Output | Notes |
|--------|------|-----------------|-------|
| createSampleClientAction | `src/lib/actions/sample-client.ts` | unknown -> `{data: {name}}` ou `{error}` | Formulaire de référence : valide, n'enregistre rien. A supprimer avec lui |
<!-- Ajouter ici chaque Server Action creee -->

## Shared Schemas (Zod)

| Schema | Path | Champs cles | Utilise par |
|--------|------|-------------|-------------|
| getStatusInputSchema | `src/lib/schemas/status.ts` | verbose? (boolean) | tool `get_status`, `getStatus` |
| statusResultSchema | `src/lib/schemas/status.ts` | product, version, status (`ok`\|`degraded`), components? | retour de `getStatus` (`StatusResultType`) |
| sampleClientSchema | `src/lib/schemas/sample-client.ts` | name, siren, street, postalCode, city, email, phone, contactName | formulaire de référence et son action |
| listParamsSchema, parseSort | `src/lib/schemas/sample-client.ts` | q, responsable, impaye, sort | filtres et tri de la liste de référence |
<!-- Ajouter ici chaque schema Zod partage front/back -->

## Services (parite web <-> MCP)

| Service | Path | Input -> Output | Utilise par |
|---------|------|-----------------|-------------|
| getStatus | `src/lib/services/status-service.ts` | (ctx: AuthContext \| null, GetStatusInputType) -> Promise<StatusResultType> | tool `get_status` (domaine demo, a remplacer) |
<!-- Toute capacite metier = une fonction ici, appelee par la Server Action ET le tool (CLAUDE.md, invariant 5) -->

## Helpers MCP (a reutiliser, ne pas recreer)

| Helper | Path | Usage |
|--------|------|-------|
| toolMeta | `src/mcp/tool-meta.ts` | `securitySchemes` + meta widget d'un tool |
| toToolResult, toolError | `src/mcp/tool-result.ts` | Resultat deux formes (texte + structuredContent), erreurs actionnables |
| widgetMeta, WIDGET_NAMES | `src/mcp/widget-meta.ts` | Triple meta dual-host d'un widget |
| verifyToken, requireAuthContext | `src/mcp/auth.ts` | JWT Supabase -> `{userId}` ; org et role relus en base a chaque appel (auth a activer) |
| useToolOutput, mount | `widgets/shared/mount.tsx` | Donnees du tool dans un widget, montage React |

## Utils

| Util | Path | Usage |
|------|------|-------|
| cn | src/lib/utils/cn.ts | Merge Tailwind classes (clsx + tailwind-merge) |
| formatShortDate, formatDate, formatCurrency, formatWholeCurrency | src/lib/utils/format.ts | Dates sans heure (ISO, UTC) et montants en centimes, fr-FR |
| isIsoDate, parseShortDate | src/lib/utils/format.ts | Date réelle « AAAA-MM-JJ » ; « 2/12/2026 » vers ISO, `null` si elle n'existe pas |
| matchesSearch | src/lib/utils/search.ts | Recherche sans accents ni casse, mots dans n'importe quel ordre |

## Types partages

| Type | Path | Usage |
|------|------|-------|
| <!-- Ajouter ici les types métier du projet --> | | |
