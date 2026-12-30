import { describe, expect, it } from "vitest"

import {
  formatCurrency,
  formatDate,
  formatShortDate,
  formatWholeCurrency,
  isIsoDate,
  parseShortDate,
} from "@/lib/utils/format"

// Intl sépare les milliers et l'unité par des espaces insécables.
const plain = (text: string) => text.replace(/\s/g, " ")

describe("format", () => {
  it("should keep the calendar day of a date without time, whatever the server time zone", () => {
    const previous = process.env.TZ
    process.env.TZ = "America/Los_Angeles"
    try {
      expect(formatShortDate("2026-12-02")).toBe("02/12/2026")
      expect(formatDate("2026-12-02")).toBe("2 décembre 2026")
    } finally {
      if (previous === undefined) delete process.env.TZ
      else process.env.TZ = previous
    }
  })

  it("should show cents on an amount to claim, and round a cumulative one", () => {
    expect(plain(formatCurrency(481260))).toBe("4 812,60 €")
    expect(plain(formatWholeCurrency(481260))).toBe("4 813 €")
  })
})

describe("isIsoDate", () => {
  it.each([
    ["2026-12-02", true],
    ["2028-02-29", true],
    ["2026-02-29", false],
    ["2026-02-31", false],
    ["02/12/2026", false],
    ["", false],
  ])("should answer %s for a real date only", (value, expected) => {
    expect(isIsoDate(value)).toBe(expected)
  })
})

describe("parseShortDate", () => {
  it.each([
    ["02/12/2026", "2026-12-02"],
    ["2/12/2026", "2026-12-02"],
    [" 2.12.2026 ", "2026-12-02"],
    ["02122026", "2026-12-02"],
    ["31/02/2026", null],
    ["2/12/26", null],
    ["demain", null],
  ])("should read %s", (text, expected) => {
    expect(parseShortDate(text)).toBe(expected)
  })
})
