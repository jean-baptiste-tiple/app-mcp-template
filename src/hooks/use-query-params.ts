"use client"

import { startTransition, useOptimistic } from "react"
import { usePathname, useRouter, useSearchParams } from "next/navigation"

/** Filtres, tri et recherche dans l'URL (state-management.md § État dans l'URL). Le composant appelant est
 * rendu sous un `<Suspense>` : `useSearchParams` bascule sinon toute la page côté client. */
export function useQueryParams() {
  const router = useRouter()
  const pathname = usePathname()
  // Avance sur l'URL tant que le serveur n'a pas répondu : les champs réagissent tout de suite, et
  // un second filtre part du premier au lieu de l'effacer.
  const [query, setQuery] = useOptimistic(useSearchParams().toString())
  const params = new URLSearchParams(query)

  function setParam(key: string, value: string | null) {
    const next = new URLSearchParams(query)
    if (value) next.set(key, value)
    else next.delete(key)
    startTransition(() => {
      setQuery(next.toString())
      // `replace` : une entrée d'historique par frappe rendrait le bouton retour inutilisable.
      router.replace(next.size > 0 ? `${pathname}?${next}` : pathname, { scroll: false })
    })
  }

  return { params, setParam }
}
