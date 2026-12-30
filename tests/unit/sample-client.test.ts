import { describe, expect, it } from "vitest"

import { createSampleClientAction } from "@/lib/actions/sample-client"
import { listParamsSchema, sampleClientSchema } from "@/lib/schemas/sample-client"

const VALID = {
  name: " Ateliers Brévannes ",
  siren: "914 273 605",
  street: "14 rue des Forges",
  postalCode: "49 100",
  city: "Angers",
  email: "compta@brevannes.example",
  phone: "",
  contactName: "",
}

describe("sampleClientSchema", () => {
  it("should accept grouped digits and store them without spaces", () => {
    const data = sampleClientSchema.parse(VALID)
    expect(data).toMatchObject({
      name: "Ateliers Brévannes",
      siren: "914273605",
      postalCode: "49100",
    })
  })

  it.each([
    ["name", "  ", "Indiquez la raison sociale"],
    ["siren", "914 273", "9 chiffres"],
    ["street", "", "Indiquez le numéro et la voie"],
    ["postalCode", "4910A", "5 chiffres"],
    ["city", "", "Indiquez la ville"],
    ["email", "compta@", "Adresse e-mail incomplète"],
    ["contactName", "a".repeat(256), "255 caractères au plus"],
  ])("should give one short message for an invalid %s", (field, value, message) => {
    const result = sampleClientSchema.safeParse({ ...VALID, [field]: value })
    expect(result.error?.issues.map((issue) => issue.message)).toEqual([message])
  })
})

describe("listParamsSchema", () => {
  it("should ignore a search longer than a hundred characters", () => {
    expect(listParamsSchema.parse({ q: "a".repeat(101) }).q).toBe("")
  })
})

describe("createSampleClientAction", () => {
  it("should return the created client", async () => {
    await expect(createSampleClientAction(VALID)).resolves.toEqual({
      data: { name: "Ateliers Brévannes" },
    })
  })

  it("should validate again on the server", async () => {
    await expect(createSampleClientAction({ name: "x" })).resolves.toEqual({
      error: "Création impossible. Réessayez.",
    })
  })
})
