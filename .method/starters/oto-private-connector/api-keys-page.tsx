import type { Metadata } from "next"
import { redirect } from "next/navigation"
import { Key } from "@phosphor-icons/react/dist/ssr"

import { ApiKeyCreateForm } from "@/components/api-keys/api-key-create-form"
import { ApiKeyRevokeButton } from "@/components/api-keys/api-key-revoke-button"
import { EmptyState } from "@/components/empty-state"
import { PageContainer } from "@/components/page-container"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { listApiKeys } from "@/lib/services/api-keys-service"
import { createClient } from "@/lib/supabase/server"
import type { ApiKeySummary } from "@/lib/schemas/api-keys"

// Écran « Clés d'API » (starter connecteur privé Oto) : créer, nommer, révoquer ses clés. Une clé
// laisse un outil (le connecteur privé d'une organisation Oto) agir avec les droits de la personne.
export const metadata: Metadata = { title: "Clés d'API" }

const dateFormat = new Intl.DateTimeFormat("fr-FR", { dateStyle: "medium", timeZone: "Europe/Paris" })
const formatDate = (iso: string) => dateFormat.format(new Date(iso))

function KeyRow({ apiKey }: { apiKey: ApiKeySummary }) {
  const revoked = apiKey.revoked_at !== null
  const expired = !revoked && apiKey.expires_at !== null && new Date(apiKey.expires_at) <= new Date()
  const usage = apiKey.last_used_at ? `utilisée le ${formatDate(apiKey.last_used_at)}` : "jamais utilisée"
  return (
    <li className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between">
      <div className="min-w-0 space-y-1">
        <p className="font-medium text-foreground">
          {apiKey.name}
          {revoked ? <span className="ml-2 text-sm font-normal text-muted-foreground">(révoquée)</span> : null}
          {expired ? <span className="ml-2 text-sm font-normal text-muted-foreground">(expirée)</span> : null}
        </p>
        <p className="text-sm text-muted-foreground">
          <code className="text-foreground">ak_{apiKey.prefix}_…</code>, créée le {formatDate(apiKey.created_at)}, {usage}
        </p>
      </div>
      {revoked || expired ? null : <ApiKeyRevokeButton id={apiKey.id} name={apiKey.name} />}
    </li>
  )
}

export default async function ApiKeysPage() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) redirect(`/login?redirect=${encodeURIComponent("/settings/api-keys")}`)

  const keys = await listApiKeys(supabase)

  return (
    <PageContainer
      heading="Clés d'API"
      description="Une clé laisse un outil, comme le connecteur Oto de votre organisation, agir dans l'application en votre nom, avec vos droits."
    >
      <div className="max-w-3xl space-y-(--density-section)">
        <section aria-labelledby="api-keys-new" className="space-y-3">
          <h2 id="api-keys-new" className="text-base font-semibold">
            Nouvelle clé
          </h2>
          <ApiKeyCreateForm />
        </section>

        <section aria-labelledby="api-keys-list" className="space-y-3">
          <h2 id="api-keys-list" className="text-base font-semibold">
            Vos clés
          </h2>
          {keys.error ? (
            <Alert variant="destructive">
              <AlertDescription>Vos clés n&apos;ont pas pu être chargées. Rechargez la page.</AlertDescription>
            </Alert>
          ) : keys.data.length === 0 ? (
            <EmptyState
              headingLevel={3}
              icon={<Key className="h-6 w-6" aria-hidden="true" />}
              heading="Aucune clé"
              description="Créez une clé, puis posez-la dans l'outil qui doit appeler l'application."
              className="min-h-0 py-10"
            />
          ) : (
            <ul className="divide-y border-y">
              {keys.data.map((apiKey) => (
                <KeyRow key={apiKey.id} apiKey={apiKey} />
              ))}
            </ul>
          )}
        </section>
      </div>
    </PageContainer>
  )
}
