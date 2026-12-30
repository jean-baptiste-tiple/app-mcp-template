"use client"

import { Check, MagnifyingGlass } from "@phosphor-icons/react"

import { Input } from "@/components/ui/input"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Toggle } from "@/components/ui/toggle"
import { useQueryParams } from "@/hooks/use-query-params"

// Radix refuse une valeur vide : « tous » vaut absence de filtre dans l'URL.
const ALL_OWNERS = "tous"

export function ListFilters({ owners }: { owners: readonly string[] }) {
  const { params, setParam } = useQueryParams()
  // Un nom inconnu dans l'URL ne filtre rien : le champ le dit aussi.
  const selected = owners.find((owner) => owner === params.get("responsable")) ?? ALL_OWNERS
  const overdueOnly = params.get("impaye") === "1"

  return (
    <div className="@container">
      <div className="flex flex-wrap gap-2">
        <div className="relative w-full @2xl:w-64">
          <MagnifyingGlass
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden="true"
          />
          <Input
            type="search"
            aria-label="Rechercher un client"
            placeholder="Nom ou ville"
            className="pl-9"
            value={params.get("q") ?? ""}
            onChange={(event) => setParam("q", event.target.value)}
          />
        </div>
        <Select
          value={selected}
          onValueChange={(value) => setParam("responsable", value === ALL_OWNERS ? null : value)}
        >
          <SelectTrigger aria-label="Responsable" className="w-auto min-w-0 flex-1 text-sm @md:flex-none">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={ALL_OWNERS}>Tous les responsables</SelectItem>
            {owners.map((owner) => (
              <SelectItem key={owner} value={owner}>
                {owner}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Toggle
          variant="outline"
          pressed={overdueOnly}
          onPressedChange={(pressed) => setParam("impaye", pressed ? "1" : null)}
          className="px-3 font-normal data-[state=on]:border-foreground data-[state=on]:font-medium"
        >
          {overdueOnly && <Check aria-hidden="true" />}
          Avec impayé
        </Toggle>
      </div>
    </div>
  )
}
