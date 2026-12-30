import type { Metadata } from "next"

import { DataTable, type Column } from "@/components/data-table"
import { PageContainer } from "@/components/page-container"
import { PageSection } from "@/components/page-section"
import { StatCard, StatGroup } from "@/components/stat-card"
import { formatCurrency, formatDate, formatWholeCurrency } from "@/lib/utils/format"

import {
  CLIENTS,
  MONTHLY_REVENUE,
  OVERVIEW,
  SAMPLE_TODAY,
  TASKS,
  invoiceCount,
  type SampleTask,
} from "../sample-data"
import { MonthlyBars } from "./monthly-bars"

export const metadata: Metadata = { title: "Tableau de bord" }

const taskColumns: Column<SampleTask>[] = [
  {
    key: "client",
    header: "Client",
    width: "fill",
    render: ({ client, task, daysLate }) => (
      <>
        {client}
        {/* Tableau étroit : les colonnes « À faire » et « Retard » passent sous le nom. */}
        <span className="block truncate text-xs font-normal text-muted-foreground @xl:hidden">
          {daysLate === null ? task : `${task}, ${daysLate} j de retard`}
        </span>
      </>
    ),
  },
  { key: "task", header: "À faire", width: "fill", hideBelow: "xl" },
  {
    key: "daysLate",
    header: "Retard",
    align: "right",
    hideBelow: "xl",
    render: ({ daysLate }) => daysLate !== null && `${daysLate} j`,
  },
  {
    key: "amount",
    header: "Impayé",
    align: "right",
    render: ({ amount }) =>
      amount !== null && (
        <span className="font-medium text-destructive">{formatCurrency(amount)}</span>
      ),
  },
]

const total = (key: "revenue" | "overdue") => CLIENTS.reduce((sum, client) => sum + client[key], 0)

export default function OverviewPage() {
  return (
    <PageContainer
      heading="Tableau de bord"
      actions={<p className="text-sm text-muted-foreground">{formatDate(SAMPLE_TODAY)}</p>}
    >
      <div className="space-y-(--density-section)">
        <PageSection heading="À traiter">
          <DataTable
            columns={taskColumns}
            data={TASKS}
            emptyMessage="Rien à traiter"
            rowHref={() => "/design-system/fiche"}
          />
        </PageSection>

        <StatGroup label="Chiffres clés">
          <StatCard
            label="CA HT 12 mois"
            value={formatWholeCurrency(total("revenue"))}
            description={OVERVIEW.revenueTrend}
          />
          <StatCard
            label="Impayé"
            value={formatWholeCurrency(total("overdue"))}
            description={invoiceCount(OVERVIEW.overdueInvoices)}
          />
          <StatCard
            label="À échoir"
            value={formatWholeCurrency(OVERVIEW.due)}
            description={invoiceCount(OVERVIEW.dueInvoices)}
          />
          <StatCard
            label="Paiement moyen"
            value={OVERVIEW.paymentDelay}
            description={OVERVIEW.paymentTrend}
          />
        </StatGroup>

        <PageSection heading="CA HT mensuel, en k€">
          <MonthlyBars data={MONTHLY_REVENUE} unit="k€" />
        </PageSection>
      </div>
    </PageContainer>
  )
}
