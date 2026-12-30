import { afterEach, describe, expect, it } from "vitest"
import { cleanup, render, screen } from "@testing-library/react"

import { StatCard } from "@/components/stat-card"

afterEach(cleanup)

describe("StatCard", () => {
  // Une baisse peut être une bonne nouvelle : le signe suit le nombre, la couleur suit `positive`.
  it.each([
    [12, true, "+12 %", "text-success"],
    [-3, true, "-3 %", "text-success"],
    [8, false, "+8 %", "text-destructive"],
    [0, true, "0 %", "text-success"],
  ])("should write a trend of %i (good news: %s) as %s", (value, positive, text, color) => {
    render(<StatCard label="Délai" value="4 j" trend={{ value, positive }} />)

    expect(screen.getByText(text)).toHaveClass(color)
  })
})
