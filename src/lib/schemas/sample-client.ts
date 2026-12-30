// Schémas des écrans de référence : formulaire (partagé avec son action) et filtres de la liste.
import * as z from "zod/v4"

export const OWNERS = ["Anaïs Kermarrec", "Hugo Lestienne", "Inès Belkhir"] as const

const text = z.string().trim().max(255, "255 caractères au plus")

const digits = (count: number) =>
  z
    .string()
    .transform((value) => value.replace(/\s/g, ""))
    .pipe(z.string().regex(new RegExp(`^\\d{${count}}$`), `${count} chiffres`))

export const sampleClientSchema = z.object({
  name: text.min(1, "Indiquez la raison sociale"),
  siren: digits(9),
  street: text.min(1, "Indiquez le numéro et la voie"),
  postalCode: digits(5),
  city: text.min(1, "Indiquez la ville"),
  email: z.email("Adresse e-mail incomplète").max(255, "255 caractères au plus"),
  phone: text,
  contactName: text,
})

export type SampleClientInput = z.input<typeof sampleClientSchema>
export type SampleClientData = z.output<typeof sampleClientSchema>

// Tri : énumération fermée, jamais un nom de colonne libre venu de l'URL (tables-patterns, § Tri).
const sortKey = z.enum(["nom", "ca", "impaye", "echange"])
export type SortKey = z.infer<typeof sortKey>

/** Filtres de la liste, lus dans l'URL : une valeur inconnue vaut absence de filtre. */
export const listParamsSchema = z.object({
  q: z.string().trim().max(100).catch(""),
  responsable: z.enum(OWNERS).optional().catch(undefined),
  impaye: z.literal("1").optional().catch(undefined),
  sort: z.templateLiteral([sortKey, ":", z.enum(["asc", "desc"])]).catch("nom:asc"),
})
export type ListParams = z.infer<typeof listParamsSchema>

export function parseSort(sort: ListParams["sort"]) {
  // Le schéma garantit « clé:sens » ; `split` perd ce type.
  const [key, direction] = sort.split(":") as [SortKey, "asc" | "desc"]
  return { key, direction }
}
