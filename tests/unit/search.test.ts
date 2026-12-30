import { describe, expect, it } from "vitest"

import { matchesSearch } from "@/lib/utils/search"

describe("matchesSearch", () => {
  it.each([
    ["Côte d'Ivoire", "cote", true],
    ["Égypte", "EGYPTE", true],
    ["Corée du Sud", "sud coree", true],
    ["Corée du Sud", "coree nord", false],
    ["Maroc", "", true],
    ["Maroc", "  ", true],
  ])("should compare %s with %s", (text, search, expected) => {
    expect(matchesSearch(text, search)).toBe(expected)
  })
})
