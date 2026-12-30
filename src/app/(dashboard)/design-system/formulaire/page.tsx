import type { Metadata } from "next"

import { PageContainer } from "@/components/page-container"

import { ClientForm } from "./client-form"

export const metadata: Metadata = { title: "Nouveau client" }

export default function FormPage() {
  return (
    <PageContainer back={{ href: "/design-system/liste", label: "Clients" }} heading="Nouveau client">
      <ClientForm />
    </PageContainer>
  )
}
