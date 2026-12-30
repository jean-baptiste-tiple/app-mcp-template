import { useRef } from "react"

/** Une entrée de menu disparaît avec son menu : c'est le bouton du menu qui reprend le focus. */
function returnTarget(active: Element | null): Element | null {
  const triggerId = active?.closest("[role=menu]")?.getAttribute("aria-labelledby")
  const trigger = triggerId ? document.getElementById(triggerId) : null
  return trigger ? returnTarget(trigger) : active
}

/** Sans déclencheur Radix (ouverture par état, raccourci ou menu), le focus part sur `body` à la
 * fermeture et l'utilisateur au clavier repart du haut de la page. À étaler sur le `Content`. */
export function useReturnFocus() {
  const opener = useRef<Element | null>(null)

  return {
    onOpenAutoFocus: () => {
      opener.current = returnTarget(document.activeElement)
    },
    onCloseAutoFocus: (event: Event) => {
      const target = opener.current
      if (!(target instanceof HTMLElement) || !target.isConnected || target === document.body) return
      event.preventDefault()
      target.focus()
    },
  }
}
