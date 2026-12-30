import { describe, expect, it } from "vitest"

import { listParamsSchema } from "@/lib/schemas/sample-client"
import {
  CLIENTS,
  MONTHLY_REVENUE,
  RECORD,
  SAMPLE_TODAY,
  TASKS,
  daysBetween,
  listSampleClients,
} from "@/app/(dashboard)/design-system/sample-data"

const list = (params: Record<string, unknown> = {}) =>
  listSampleClients(listParamsSchema.parse(params)).map((client) => client.name)
const sum = (values: number[]) => values.reduce((total, value) => total + value, 0)

describe("listSampleClients", () => {
  it("should sort by name by default", () => {
    expect(list()).toHaveLength(14)
    expect(list()[0]).toBe("Ateliers Brévannes")
  })

  it("should search names and cities without accents or case", () => {
    expect(list({ q: "COOPERATIVE" })).toEqual([
      "Coopérative maraîchère du Val de Sorges et du Haut-Layrac",
    ])
    expect(list({ q: "angers" })).toEqual(["Ateliers Brévannes"])
  })

  it("should combine the owner and overdue filters", () => {
    expect(list({ responsable: "Hugo Lestienne", impaye: "1" })).toEqual([
      "Ateliers Brévannes",
      "Charpentes du Val d'Erdre",
    ])
  })

  it("should sort in both directions, on numbers and dates", () => {
    expect(list({ sort: "ca:desc" })[0]).toMatch(/^Coopérative/)
    expect(list({ sort: "ca:asc" })[0]).toBe("Pharmacie Le Bihannic")
    expect(list({ sort: "echange:desc" })[0]).toBe("Imprimerie Daumesnil-Jarry")
  })

  it("should fall back to the defaults when the URL holds unknown values", () => {
    expect(list({ sort: "password:asc", responsable: "x", impaye: "oui", q: ["a", "b"] })).toEqual(
      list()
    )
  })
})

// Quatre écrans montrent les mêmes chiffres : une valeur changée d'un côté les contredirait.
describe("sample data", () => {
  it("should agree on overdue amounts between the list, the record and the tasks", () => {
    const { client, invoices } = RECORD
    const overdue = invoices.filter((invoice) => invoice.status === "overdue")

    expect(sum(overdue.map((invoice) => invoice.amount))).toBe(client.overdue)
    expect(sum(TASKS.map((task) => task.amount ?? 0))).toBe(sum(CLIENTS.map((c) => c.overdue)))
    for (const task of TASKS.filter(({ amount }) => amount !== null)) {
      expect(CLIENTS.find(({ name }) => name === task.client)?.overdue).toBe(task.amount)
    }
  })

  it("should agree on dates and delays", () => {
    const { client, contacts, invoices } = RECORD
    const overdue = invoices.find((invoice) => invoice.status === "overdue")
    const task = TASKS.find((item) => item.client === client.name)

    expect(contacts[0].date).toBe(client.lastContact)
    expect(daysBetween(overdue?.dueDate ?? "", SAMPLE_TODAY)).toBe(task?.daysLate)
    for (const { status, dueDate } of invoices) {
      if (status === "due") expect(dueDate >= SAMPLE_TODAY).toBe(true)
      else expect(dueDate < SAMPLE_TODAY).toBe(true)
    }
  })

  it("should agree on revenue between the clients and the monthly bars", () => {
    const thousands = sum(CLIENTS.map((client) => client.revenue)) / 100_000
    expect(Math.round(thousands)).toBe(sum(MONTHLY_REVENUE.map((month) => month.value)))
  })
})
