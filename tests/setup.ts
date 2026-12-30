import "@testing-library/jest-dom/vitest"
import { vi } from "vitest"

// jsdom ne mesure rien : ces deux API, dont Radix et cmdk ont besoin, n'y existent pas. Un test en
// environnement `node` n'a pas de DOM du tout.
if (typeof Element !== "undefined") {
  vi.stubGlobal(
    "ResizeObserver",
    class {
      observe() {}
      unobserve() {}
      disconnect() {}
    }
  )
  Element.prototype.scrollIntoView = vi.fn()
}
