import { describe, expect, it } from "vitest"

import { lireArguments, slugOf, tranches, unParLigne } from "../../scripts/ui-shots-capture.mjs"
import { ecrireDebordements, ecrireMesures } from "../../scripts/ui-shots-mesures.mjs"

describe("lireArguments", () => {
  it("should attach each surface to the route before it", () => {
    expect(
      lireArguments(["/liste", "/fiche", "--ouvre", "Autres actions > Supprimer", "--onglets", "Notes, Factures"])
    ).toEqual([
      { route: "/liste", ouvertures: [], onglets: [] },
      { route: "/fiche", ouvertures: [["Autres actions", "Supprimer"]], onglets: ["Notes", "Factures"] },
    ])
  })

  it("should open a surface on the home page when no route is given", () => {
    expect(lireArguments(["--ouvre", "Menu"])).toEqual([{ route: "/", ouvertures: [["Menu"]], onglets: [] }])
  })

  it("should refuse an unknown option or a missing name", () => {
    expect(() => lireArguments(["/", "--ouvrir", "Menu"])).toThrow("option inconnue : --ouvrir")
    expect(() => lireArguments(["/", "--ouvre"])).toThrow("--ouvre attend un nom accessible")
  })
})

describe("tranches", () => {
  it.each([
    [640, [0]],
    [800, [0]],
    [977, [0, 177]],
    [2000, [0, 800, 1200]],
  ])("should cut a page of %i px into readable screens", (hauteur, attendu) => {
    expect(tranches(hauteur)).toEqual(attendu)
  })
})

describe("slugOf", () => {
  it("should name a file from a route or an accented label", () => {
    expect([slugOf("/"), slugOf("/clients/12"), slugOf("Modifier l'échéance")]).toEqual([
      "home",
      "clients-12",
      "modifier-l-echeance",
    ])
  })
})

describe("unParLigne", () => {
  const boutons = (html: string) => {
    document.body.innerHTML = html
    return unParLigne([...document.querySelectorAll("button")])
  }
  const ligne = "<tr><td><button>Autres actions</button></td></tr>"

  it("should accept the same action repeated on the rows of one table or list", () => {
    expect(boutons(`<table>${ligne}${ligne}</table>`)).toBe(true)
    expect(boutons("<ul><li><button>Retirer</button></li><li><button>Retirer</button></li></ul>")).toBe(true)
  })

  it("should refuse when the first one could be another panel", () => {
    expect(boutons(`<table>${ligne}</table><table>${ligne}</table>`)).toBe(false)
    expect(boutons(`<ul><li><button>Autres actions</button></li></ul><table>${ligne}</table>`)).toBe(false)
    expect(boutons(`<button>Autres actions</button><table>${ligne}</table>`)).toBe(false)
    expect(boutons("<table><tr><td><button>A</button><button>A</button></td></tr></table>")).toBe(false)
  })
})

describe("ecrireMesures", () => {
  it("should name what is cut and leave out what does not apply", () => {
    const mesure = {
      route: "/liste",
      width: 1280,
      mots: 12,
      phrases: 0,
      principales: ["Nouveau client"],
      ligneMax: null,
      lignesVisibles: 0,
      tronques: ["Ateliers Brévannes"],
      deuxLignes: [],
      hauteurPage: 800,
    }
    const texte = ecrireMesures([mesure])

    expect(texte).toContain("textes tronqués : 1 (Ateliers Brévannes)")
    expect(texte).not.toContain("tableau :")
  })
})

describe("ecrireDebordements", () => {
  it("should name only the screens wider than the viewport", () => {
    expect(ecrireDebordements([{ nom: "/liste à 768", px: 0 }])).toBe("débordement horizontal : aucun")
    expect(
      ecrireDebordements([
        { nom: "/liste à 375", px: 0 },
        { nom: "/liste à 768", px: 232 },
      ])
    ).toBe("DÉBORDEMENT horizontal : /liste à 768, 232 px")
  })
})
