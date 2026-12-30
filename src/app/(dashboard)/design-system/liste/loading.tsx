import { PageContainer } from "@/components/page-container"
import { Skeleton } from "@/components/ui/skeleton"

/** Même forme que la liste, à la rangée près : rien ne bouge quand les données arrivent. */
export default function ListLoading() {
  return (
    <PageContainer heading="Clients" actions={<Skeleton className="h-11 w-40 md:h-9" />}>
      <div role="status" aria-label="Chargement des clients" className="@container space-y-3">
        <div className="flex flex-wrap gap-2">
          <Skeleton className="h-11 w-full @2xl:w-64 md:h-9" />
          <Skeleton className="h-11 flex-1 @md:w-52 @md:flex-none md:h-9" />
          <Skeleton className="h-11 w-28 md:h-9" />
        </div>
        <div className="divide-y rounded-md border">
          <div className="h-11 md:h-9" />
          {/* 14 lignes et le total. */}
          {Array.from({ length: 15 }, (_, i) => (
            <div key={i} className="px-3 py-3 md:py-(--density-row)">
              <Skeleton className="h-5" />
            </div>
          ))}
        </div>
      </div>
    </PageContainer>
  )
}
