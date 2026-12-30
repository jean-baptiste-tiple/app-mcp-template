import type { Metadata } from "next"

import { DataTable, type Column } from "@/components/data-table"
import { PageContainer } from "@/components/page-container"
import { PageSection } from "@/components/page-section"
import { StatCard, StatGroup } from "@/components/stat-card"
import { cn } from "@/lib/utils/cn"
import { formatCurrency, formatShortDate, formatWholeCurrency } from "@/lib/utils/format"

import { RECORD, SAMPLE_TODAY, daysBetween, invoiceCount, type SampleInvoice } from "../sample-data"
import { EditButton, NewInvoiceButton, RemindButton } from "./record-actions"

const { client, invoices, contacts, details, terms } = RECORD

export const metadata: Metadata = { title: client.name }

function InvoiceStatus({ invoice }: { invoice: SampleInvoice }) {
  if (invoice.status === "due") return "À échoir"
  if (invoice.status === "paid") return <span className="text-muted-foreground">Payée</span>
  return (
    <span className="font-medium text-destructive">
      Impayée, {daysBetween(invoice.dueDate, SAMPLE_TODAY)} j
    </span>
  )
}

const invoiceColumns: Column<SampleInvoice>[] = [
  { key: "number", header: "Numéro", render: (i) => <span className="font-medium">{i.number}</span> },
  { key: "subject", header: "Objet", width: "fill", hideBelow: "xl" },
  {
    key: "dueDate",
    header: "Échéance",
    align: "right",
    hideBelow: "md",
    render: (i) => formatShortDate(i.dueDate),
  },
  { key: "amount", header: "Montant TTC", align: "right", render: (i) => formatCurrency(i.amount) },
  { key: "status", header: "Statut", render: (i) => <InvoiceStatus invoice={i} /> },
]

const contactColumns: Column<(typeof contacts)[number]>[] = [
  {
    key: "date",
    header: "Date",
    render: (c) => <span className="tabular-nums">{formatShortDate(c.date)}</span>,
  },
  { key: "summary", header: "Échange", width: "fill" },
  { key: "by", header: "Par", hideBelow: "xl" },
]

function Facts({ facts }: { facts: [label: string, value: string][] }) {
  return (
    <dl className="grid grid-cols-[5.5rem_minmax(0,1fr)] gap-x-4 gap-y-1.5 text-sm">
      {facts.map(([label, value]) => (
        <div key={label} className="contents">
          <dt className="text-muted-foreground">{label}</dt>
          <dd className="break-words">{value}</dd>
        </div>
      ))}
    </dl>
  )
}

export default function RecordPage() {
  const overdue = invoices.filter((invoice) => invoice.status === "overdue")
  const due = invoices.filter((invoice) => invoice.status === "due")
  const total = (list: SampleInvoice[]) => list.reduce((sum, invoice) => sum + invoice.amount, 0)

  return (
    <PageContainer
      back={{ href: "/design-system/liste", label: "Clients" }}
      heading={client.name}
      actions={
        <>
          {overdue.length > 0 && (
            <RemindButton
              client={client.name}
              reminder={`${overdue.map((invoice) => invoice.number).join(", ")} : ${formatCurrency(total(overdue))}, à ${RECORD.email}.`}
            />
          )}
          <NewInvoiceButton />
        </>
      }
    >
      <div className="@container space-y-(--density-section)">
        <StatGroup label="Chiffres clés">
          <StatCard
            label="CA HT 12 mois"
            value={formatWholeCurrency(client.revenue)}
            description={RECORD.revenueTrend}
          />
          <StatCard
            label="Impayé"
            value={
              <span className={cn(overdue.length > 0 && "text-destructive")}>
                {formatCurrency(total(overdue))}
              </span>
            }
            description={invoiceCount(overdue.length)}
          />
          <StatCard
            label="À échoir"
            value={formatCurrency(total(due))}
            description={invoiceCount(due.length)}
          />
          <StatCard
            label="Paiement moyen"
            value={RECORD.paymentDelay}
            description={RECORD.agreedDelay}
          />
        </StatGroup>

        {/* Ordre du DOM = ordre à 375 : les coordonnées passent avant les échanges. */}
        <div className="grid gap-x-8 gap-y-(--density-section) @4xl:grid-cols-[minmax(0,1fr)_20rem] @4xl:grid-rows-[auto_1fr]">
          <PageSection heading="Factures 2026">
            <DataTable
              columns={invoiceColumns}
              data={invoices}
              emptyMessage="Aucune facture en 2026"
            />
          </PageSection>
          <div className="space-y-(--density-section) @4xl:col-start-2 @4xl:row-span-2 @4xl:row-start-1">
            <PageSection heading="Coordonnées" action={<EditButton label="Modifier les coordonnées" />}>
              <Facts facts={details} />
            </PageSection>
            <PageSection heading="Conditions" action={<EditButton label="Modifier les conditions" />}>
              <Facts facts={terms} />
            </PageSection>
          </div>
          <PageSection heading="Échanges">
            <DataTable columns={contactColumns} data={contacts} emptyMessage="Aucun échange" />
          </PageSection>
        </div>
      </div>
    </PageContainer>
  )
}
