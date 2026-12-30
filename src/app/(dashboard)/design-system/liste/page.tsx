import type { Metadata } from "next"
import Link from "next/link"
import { Suspense } from "react"
import { Plus } from "@phosphor-icons/react/dist/ssr"

import { DataTable, type Column } from "@/components/data-table"
import { EmptyState } from "@/components/empty-state"
import { PageContainer } from "@/components/page-container"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import {
  OWNERS,
  listParamsSchema,
  parseSort,
  type ListParams,
  type SortKey,
} from "@/lib/schemas/sample-client"
import { formatShortDate, formatWholeCurrency } from "@/lib/utils/format"

import { listSampleClients, type SampleClient } from "../sample-data"
import { ListFilters } from "./list-filters"

const PATH = "/design-system/liste"

export const metadata: Metadata = { title: "Clients" }

function sortFor(params: ListParams, key: SortKey) {
  const current = parseSort(params.sort)
  const active = current.key === key
  // Premier clic : le plus grand ou le plus récent d'abord, sauf pour un nom.
  const first = key === "nom" ? "asc" : "desc"
  const next = active ? (current.direction === "asc" ? "desc" : "asc") : first
  const query = new URLSearchParams()
  if (params.q) query.set("q", params.q)
  if (params.responsable) query.set("responsable", params.responsable)
  if (params.impaye) query.set("impaye", params.impaye)
  query.set("sort", `${key}:${next}`)
  return { href: `${PATH}?${query}`, direction: active ? current.direction : null }
}

function clientColumns(params: ListParams, clients: SampleClient[]): Column<SampleClient>[] {
  const sum = (key: "revenue" | "overdue") => clients.reduce((total, client) => total + client[key], 0)
  return [
    {
      key: "name",
      header: "Client",
      width: "fill",
      sort: sortFor(params, "nom"),
      total: clients.length > 1 ? `${clients.length} clients` : "1 client",
    },
    { key: "city", header: "Ville", hideBelow: "4xl" },
    { key: "owner", header: "Responsable", hideBelow: "4xl" },
    {
      key: "revenue",
      header: "CA HT 12 mois",
      align: "right",
      hideBelow: "md",
      sort: sortFor(params, "ca"),
      render: (client) => formatWholeCurrency(client.revenue),
      total: formatWholeCurrency(sum("revenue")),
    },
    {
      key: "overdue",
      header: "Impayé",
      align: "right",
      sort: sortFor(params, "impaye"),
      // Seule l'exception se marque : pas de « 0 € » sur les lignes sans impayé.
      render: (client) =>
        client.overdue > 0 ? (
          <span className="font-medium text-destructive">{formatWholeCurrency(client.overdue)}</span>
        ) : (
          <span className="sr-only">Aucun</span>
        ),
      total: formatWholeCurrency(sum("overdue")),
    },
    {
      key: "lastContact",
      header: "Dernier échange",
      align: "right",
      hideBelow: "xl",
      sort: sortFor(params, "echange"),
      render: (client) => formatShortDate(client.lastContact),
    },
  ]
}

function NewClientButton() {
  return (
    <Button asChild>
      <Link href="/design-system/formulaire">
        <Plus aria-hidden="true" />
        Nouveau client
      </Link>
    </Button>
  )
}

export default async function ListPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  const params = listParamsSchema.parse(await searchParams)
  const clients = listSampleClients(params)
  const isFiltered = Boolean(params.q || params.responsable || params.impaye)

  // Premier usage : rien à filtrer, une seule chose à faire.
  if (clients.length === 0 && !isFiltered) {
    return (
      <PageContainer heading="Clients">
        <EmptyState heading="Aucun client" action={<NewClientButton />} />
      </PageContainer>
    )
  }

  return (
    <PageContainer heading="Clients" actions={<NewClientButton />}>
      <div className="space-y-3">
        <Suspense fallback={<Skeleton className="h-9" />}>
          <ListFilters owners={OWNERS} />
        </Suspense>
        {clients.length === 0 ? (
          <EmptyState
            heading="Aucun client trouvé"
            action={
              <Button variant="outline" asChild>
                <Link href={PATH}>Réinitialiser</Link>
              </Button>
            }
          />
        ) : (
          <DataTable
            columns={clientColumns(params, clients)}
            data={clients}
            rowHref={() => "/design-system/fiche"}
          />
        )}
      </div>
    </PageContainer>
  )
}
