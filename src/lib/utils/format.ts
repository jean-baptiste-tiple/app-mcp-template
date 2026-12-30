// Formats partagés (coding-standards.md § Dates et montants). Dates sans heure au format ISO « AAAA-MM-JJ », lues en
// UTC : sans `timeZone`, un fuseau négatif afficherait la veille.

const shortDate = new Intl.DateTimeFormat("fr-FR", { dateStyle: "short", timeZone: "UTC" })
const longDate = new Intl.DateTimeFormat("fr-FR", { dateStyle: "long", timeZone: "UTC" })
const euros = new Intl.NumberFormat("fr-FR", { style: "currency", currency: "EUR" })
const wholeEuros = new Intl.NumberFormat("fr-FR", {
  style: "currency",
  currency: "EUR",
  maximumFractionDigits: 0,
})

/** « 02/12/2026 » : colonne de tableau, largeur constante. */
export function formatShortDate(isoDate: string): string {
  return shortDate.format(new Date(isoDate))
}

/** « 2 décembre 2026 » : hors tableau. */
export function formatDate(isoDate: string): string {
  return longDate.format(new Date(isoDate))
}

/** « 4 812,60 € » : facture, somme à réclamer. Montant en centimes. */
export function formatCurrency(cents: number): string {
  return euros.format(cents / 100)
}

/** « 4 813 € » : cumul, colonne de liste. Montant en centimes. */
export function formatWholeCurrency(cents: number): string {
  return wholeEuros.format(cents / 100)
}

/** Vrai pour une date réelle au format « AAAA-MM-JJ » : « 2026-02-31 » est refusé. */
export function isIsoDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false
  const date = new Date(value)
  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(value)
}

/** « 2/12/2026 » ou « 02122026 » donne « 2026-12-02 », `null` si la date n'existe pas. L'année
 * s'écrit sur quatre chiffres : « 85 » ne dit pas son siècle. */
export function parseShortDate(text: string): string | null {
  const parts =
    /^(\d{1,2})[/.\- ](\d{1,2})[/.\- ](\d{4})$/.exec(text.trim()) ??
    /^(\d{2})(\d{2})(\d{4})$/.exec(text.trim())
  if (!parts) return null
  const [, day = "", month = "", year] = parts
  const iso = `${year}-${month.padStart(2, "0")}-${day.padStart(2, "0")}`
  return isIsoDate(iso) ? iso : null
}
