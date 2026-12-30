import Link from "next/link"
import { CaretDown, CaretUp } from "@phosphor-icons/react/dist/ssr"

import {
  Table,
  TableBody,
  TableCell,
  TableFooter,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { cn } from "@/lib/utils/cn"

/** Paliers mesurés sur la largeur du TABLEAU (container queries), pas de l'écran : à 768 px le
 * sidebar apparaît et le contenu rétrécit. md = 448 px, xl = 576 px, 4xl = 896 px. */
type Tier = "md" | "xl" | "4xl"

export interface Column<T> {
  key: string
  header: string
  render?: (item: T) => React.ReactNode
  /** `fit` (défaut) : largeur du contenu, jamais tronquée ni à la ligne (date, montant, état).
   * `fill` : partage la place restante, tronquée sur une ligne (nom, libellé). En garder une
   * visible à chaque palier, sauf si les colonnes `fit` y remplissent déjà la largeur. */
  width?: "fit" | "fill"
  /** `right` pour un nombre ou une date de fin de ligne : chiffres à chasse fixe. */
  align?: "left" | "right"
  /** Colonne secondaire : absente quand le tableau est plus étroit que ce palier. */
  hideBelow?: Tier
  /** En-tête cliquable : `href` pose le prochain tri dans l'URL (tables-patterns, § Tri). */
  sort?: { href: string; direction: "asc" | "desc" | null }
  /** Pied de colonne : total ou nombre de lignes, aligné sur ses valeurs. */
  total?: React.ReactNode
}

interface DataTableProps<T> {
  columns: Column<T>[]
  data: T[]
  emptyMessage?: string
  /** Rend toute la ligne cliquable ; un seul lien au clavier, sur la première colonne. Un bouton
   * de ligne passe au-dessus avec `relative z-10`. */
  rowHref?: (item: T) => string
}

const HIDE_BELOW: Record<Tier, string> = {
  md: "hidden @md:table-cell",
  xl: "hidden @xl:table-cell",
  "4xl": "hidden @4xl:table-cell",
}

const ARIA_SORT = { asc: "ascending", desc: "descending" } as const

const CELL_PADDING = "px-3 py-3 md:py-(--density-row)"

/** Part de chaque colonne `fill`, par palier : les colonnes masquées ne comptent pas, sinon la
 * place qu'elles n'occupent plus part dans une colonne `fit`. */
function fillShares<T>(columns: Column<T>[]): Record<`--fill-${string}`, string> {
  const fill = columns.filter((col) => col.width === "fill")
  const share = (visible: Tier[]) => {
    const count = fill.filter((col) => !col.hideBelow || visible.includes(col.hideBelow)).length
    return `${100 / Math.max(1, count)}%`
  }
  return {
    "--fill-base": share([]),
    "--fill-md": share(["md"]),
    "--fill-xl": share(["md", "xl"]),
    "--fill-4xl": share(["md", "xl", "4xl"]),
  }
}

function columnClass<T>({ width = "fit", align, hideBelow }: Column<T>) {
  return cn(
    // `max-w-0` retire le contenu du calcul de largeur : la colonne prend sa part, puis tronque.
    width === "fill"
      ? "w-(--fill-base) max-w-0 truncate @md:w-(--fill-md) @xl:w-(--fill-xl) @4xl:w-(--fill-4xl)"
      : "w-px whitespace-nowrap",
    align === "right" && "text-right tabular-nums",
    hideBelow && HIDE_BELOW[hideBelow]
  )
}

function HeaderLabel<T>({ column }: { column: Column<T> }) {
  if (!column.sort) return column.header
  const { href, direction } = column.sort
  const Caret = direction === "asc" ? CaretUp : CaretDown
  return (
    <Link
      href={href}
      replace
      scroll={false}
      className={cn(
        "inline-flex h-11 items-center gap-1 rounded-sm align-middle hover:text-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring md:h-9",
        // La flèche passe à gauche d'un nombre : l'intitulé reste aligné sur ses chiffres.
        column.align === "right" && "flex-row-reverse",
        direction && "text-foreground"
      )}
    >
      {column.header}
      <Caret aria-hidden="true" className={cn("h-3 w-3 shrink-0", !direction && "opacity-40")} />
    </Link>
  )
}

function cellText<T extends Record<string, unknown>>(row: T, key: string) {
  const value = row[key]
  return typeof value === "string" || typeof value === "number" ? String(value) : undefined
}

export function DataTable<T extends Record<string, unknown>>({
  columns,
  data,
  emptyMessage = "Aucune donnée",
  rowHref,
}: DataTableProps<T>) {
  const hasTotal = data.length > 0 && columns.some((col) => col.total !== undefined)

  return (
    <div className="@container overflow-hidden rounded-md border" style={fillShares(columns)}>
      <Table>
        <TableHeader>
          <TableRow className="hover:bg-transparent">
            {columns.map((col) => (
              <TableHead
                key={col.key}
                scope="col"
                aria-sort={col.sort && (col.sort.direction ? ARIA_SORT[col.sort.direction] : "none")}
                className={cn("h-9 px-3 text-xs", columnClass(col))}
              >
                <HeaderLabel column={col} />
              </TableHead>
            ))}
          </TableRow>
        </TableHeader>
        <TableBody>
          {data.length === 0 && (
            <TableRow className="hover:bg-transparent">
              <TableCell colSpan={columns.length} className="px-3 py-6 text-center text-muted-foreground">
                {emptyMessage}
              </TableCell>
            </TableRow>
          )}
          {data.map((row, i) => (
            <TableRow key={i} className={rowHref ? "has-focus-visible:bg-muted/50" : "hover:bg-transparent"}>
              {columns.map((col, c) => {
                const text = cellText(row, col.key)
                const content = col.render ? col.render(row) : text
                return (
                  <TableCell
                    key={col.key}
                    title={col.width === "fill" ? text : undefined}
                    className={cn(CELL_PADDING, columnClass(col), rowHref && "relative")}
                  >
                    {rowHref && c === 0 ? (
                      <Link
                        href={rowHref(row)}
                        className="font-medium after:absolute after:inset-0 focus-visible:outline-none focus-visible:after:ring-1 focus-visible:after:ring-inset focus-visible:after:ring-ring"
                      >
                        {content}
                      </Link>
                    ) : (
                      content
                    )}
                    {/* Un lien par cellule et non un seul étiré sur la ligne : il couvrirait
                        l'infobulle des autres colonnes. */}
                    {rowHref && c > 0 && (
                      <Link
                        href={rowHref(row)}
                        tabIndex={-1}
                        aria-hidden="true"
                        className="absolute inset-0"
                      />
                    )}
                  </TableCell>
                )
              })}
            </TableRow>
          ))}
        </TableBody>
        {hasTotal && (
          <TableFooter>
            <TableRow className="hover:bg-transparent">
              {columns.map((col) => (
                <TableCell key={col.key} className={cn(CELL_PADDING, columnClass(col))}>
                  {col.total}
                </TableCell>
              ))}
            </TableRow>
          </TableFooter>
        )}
      </Table>
    </div>
  )
}
