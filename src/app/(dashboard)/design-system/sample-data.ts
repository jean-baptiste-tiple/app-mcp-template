// Données d'exemple des quatre écrans de référence. Un projet remplace ce fichier par ses services
// (`src/lib/services/`), adapte les colonnes et les libellés des écrans, et garde leur structure.
// Montants en centimes, dates ISO sans heure (coding-standards.md § Dates et montants).
import { OWNERS, parseSort, type ListParams } from "@/lib/schemas/sample-client"
import { matchesSearch } from "@/lib/utils/search"

export const SAMPLE_TODAY = "2026-12-15"

export type SampleClient = {
  name: string
  city: string
  owner: (typeof OWNERS)[number]
  revenue: number
  overdue: number
  lastContact: string
}

const [ANAIS, HUGO, INES] = OWNERS

const row = (
  [name, city, owner]: [string, string, SampleClient["owner"]],
  [revenue, overdue]: [number, number],
  lastContact: string
): SampleClient => ({ name, city, owner, revenue, overdue, lastContact })

export const CLIENTS: SampleClient[] = [
  row(["Ateliers Brévannes", "Angers", HUGO], [3983100, 481260], "2026-12-02"),
  row(["Boulangerie Tessandier", "Cholet", ANAIS], [1826400, 0], "2026-11-27"),
  row(["Cabinet Ozanne et Prigent", "Rennes", INES], [5241700, 0], "2026-12-10"),
  row(["Charpentes du Val d'Erdre", "Nort-sur-Erdre", HUGO], [9653800, 827400], "2026-12-08"),
  row(["Clinique vétérinaire du Halgouët", "Vannes", ANAIS], [3170600, 0], "2026-11-19"),
  row(
    ["Coopérative maraîchère du Val de Sorges et du Haut-Layrac", "Saint-Sébastien-sur-Loire", INES],
    [21489300, 0],
    "2026-12-11"
  ),
  row(["Domaine de la Roche-Binet", "Saumur", HUGO], [7412700, 0], "2026-11-24"),
  row(["Garage Kerloc'h", "Lorient", ANAIS], [2294500, 154230], "2026-10-30"),
  row(["Imprimerie Daumesnil-Jarry", "Le Mans", INES], [14368200, 0], "2026-12-14"),
  row(["Jardins de Pontivaux", "Laval", HUGO], [2735800, 0], "2026-11-06"),
  row(["Laboratoire Sorénia", "Brest", INES], [18726400, 0], "2026-12-09"),
  row(["Menuiserie Charrondeau et Fils", "La Roche-sur-Yon", ANAIS], [6895100, 391920], "2026-12-03"),
  row(["Pharmacie Le Bihannic", "Quimper", ANAIS], [1248700, 0], "2026-09-17"),
  row(["Transports Quilleré", "Saint-Nazaire", HUGO], [15930800, 0], "2026-12-11"),
]

const SORT_FIELDS = { nom: "name", ca: "revenue", impaye: "overdue", echange: "lastContact" } as const

export function listSampleClients({ q, responsable, impaye, sort }: ListParams): SampleClient[] {
  const { key, direction } = parseSort(sort)
  const field = SORT_FIELDS[key]
  return CLIENTS.filter(
    (client) =>
      matchesSearch(`${client.name} ${client.city}`, q) &&
      (!responsable || client.owner === responsable) &&
      (!impaye || client.overdue > 0)
  ).sort((a, b) => {
    const [x, y] = [a[field], b[field]]
    const order = typeof x === "number" ? x - Number(y) : x.localeCompare(String(y), "fr")
    return direction === "asc" ? order : -order
  })
}

export type SampleInvoice = {
  number: string
  subject: string
  dueDate: string
  amount: number
  status: "due" | "overdue" | "paid"
}

const invoice = (
  number: string,
  subject: string,
  [dueDate, amount]: [string, number],
  status: SampleInvoice["status"]
): SampleInvoice => ({ number, subject, dueDate, amount, status })

/** La fiche montre toujours ce client, première ligne de la liste triée par défaut. */
export const RECORD: {
  client: SampleClient
  invoices: SampleInvoice[]
  contacts: { date: string; summary: string; by: string }[]
  details: [label: string, value: string][]
  terms: [label: string, value: string][]
  email: string
  revenueTrend: string
  paymentDelay: string
  agreedDelay: string
} = {
  client: CLIENTS[0],
  email: "compta@brevannes.example",
  revenueTrend: "4 % de moins sur un an",
  paymentDelay: "43 jours",
  agreedDelay: "30 jours convenus",
  invoices: [
    invoice("F-2026-0147", "Pièces pour presse 3", ["2027-01-03", 198600], "due"),
    invoice("F-2026-0139", "Maintenance T4", ["2026-12-17", 765000], "due"),
    invoice("F-2026-0128", "Dépannage presse 2", ["2026-11-22", 481260], "overdue"),
    invoice("F-2026-0101", "Maintenance T3", ["2026-09-18", 765000], "paid"),
    invoice("F-2026-0083", "Révision annuelle", ["2026-07-24", 1238400], "paid"),
    invoice("F-2026-0066", "Maintenance T2", ["2026-06-17", 765000], "paid"),
    invoice("F-2026-0021", "Maintenance T1", ["2026-03-18", 765000], "paid"),
  ],
  contacts: [
    { date: "2026-12-02", summary: "E-mail : relance F-2026-0128", by: HUGO },
    { date: "2026-11-17", summary: "Visite : maintenance T4", by: HUGO },
    { date: "2026-10-22", summary: "Appel : panne presse 2", by: ANAIS },
    { date: "2026-09-08", summary: "E-mail : contrat 2027", by: HUGO },
  ],
  // Téléphone de la plage réservée à la fiction, domaine `.example`, SIREN à clé invalide.
  details: [
    ["Contact", "Solène Garrigou"],
    ["Téléphone", "02 61 91 47 83"],
    ["E-mail", "compta@brevannes.example"],
    ["Adresse", "14 rue des Forges, 49100\u00a0Angers"],
    ["SIREN", "914 273 605"],
  ],
  terms: [
    ["Paiement", "30 jours"],
    ["Règlement", "Virement"],
    ["Responsable", HUGO],
    ["Client depuis", "2019"],
  ],
}

/** Chiffres du tableau de bord que `CLIENTS` ne permet pas de calculer. */
export const OVERVIEW = {
  revenueTrend: "6 % de plus sur un an",
  overdueInvoices: 5,
  due: 8421600,
  dueInvoices: 11,
  paymentDelay: "38 jours",
  paymentTrend: "2 jours de plus sur un an",
}

export function invoiceCount(count: number): string {
  if (count === 0) return "Aucune facture"
  return count === 1 ? "1 facture" : `${count} factures`
}

export function daysBetween(from: string, to: string): number {
  return Math.round((Date.parse(to) - Date.parse(from)) / 86_400_000)
}

export type SampleTask = { client: string; task: string; daysLate: number | null; amount: number | null }

export const TASKS: SampleTask[] = [
  { client: "Garage Kerloc'h", task: "Relancer 1 facture", daysLate: 64, amount: 154230 },
  { client: "Charpentes du Val d'Erdre", task: "Relancer 2 factures", daysLate: 41, amount: 827400 },
  { client: "Ateliers Brévannes", task: "Relancer 1 facture", daysLate: 23, amount: 481260 },
  { client: "Menuiserie Charrondeau et Fils", task: "Relancer 1 facture", daysLate: 9, amount: 391920 },
  { client: "Laboratoire Sorénia", task: "Rappeler : contrat 2027", daysLate: null, amount: null },
  { client: "Pharmacie Le Bihannic", task: "Rappeler : 89 j sans échange", daysLate: null, amount: null },
]

/** Chiffre d'affaires HT mensuel en milliers d'euros, de décembre 2025 à novembre 2026. */
export const MONTHLY_REVENUE = [88, 79, 84, 97, 92, 101, 118, 86, 52, 109, 121, 123].map(
  (value, i) => ({ month: new Date(Date.UTC(2025, 11 + i, 1)).toISOString(), value })
)
