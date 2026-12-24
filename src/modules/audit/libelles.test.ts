import {
  auteur,
  descriptionFiltre,
  libellePeriode,
  lignesValeurs,
  lireDateSaisie,
  nomExport,
  objet,
} from "./libelles";

describe("lignesValeurs", () => {
  it("compare deux objets champ par champ", () => {
    expect(
      lignesValeurs(
        { decision: "SOUS_CONDITION", version: 2 },
        { decision: "ADMIS", version: 3 },
      ),
    ).toEqual([
      { champ: "decision", avant: "SOUS_CONDITION", apres: "ADMIS" },
      { champ: "version", avant: "2", apres: "3" },
    ]);
  });

  it("marque une valeur absente d'un tiret et écrit les nombres à la française", () => {
    expect(lignesValeurs(null, { note: 9.25 })).toEqual([
      { champ: "note", avant: "—", apres: "9,25" },
    ]);
  });

  it("ne renvoie rien sans valeur, une ligne pour une valeur simple", () => {
    expect(lignesValeurs(null, null)).toEqual([]);
    expect(lignesValeurs("A", "B")).toEqual([
      { champ: "valeur", avant: "A", apres: "B" },
    ]);
  });
});

describe("libellés du journal", () => {
  it("nomme l'objet de l'entrée", () => {
    expect(objet({ entite: "SituationAcademique", entiteId: 5500 })).toBe(
      "Situation académique n° 5500",
    );
    expect(objet({ entite: null, entiteId: null })).toBeNull();
  });

  it("distingue compte inconnu et action de la plateforme", () => {
    expect(auteur({ auteur: null, categorieAction: "SECURITE" })).toBe(
      "Compte inconnu",
    );
    expect(auteur({ auteur: null, categorieAction: "DELIBERATION" })).toBe(
      "Plateforme",
    );
    expect(auteur({ auteur: "Awa Ndongo", categorieAction: "NOTE" })).toBe(
      "Awa Ndongo",
    );
  });
});

describe("filtres du journal", () => {
  it("lit une date saisie jj/mm/aaaa et refuse une date impossible", () => {
    expect(lireDateSaisie("16/12/2026")).toBe("2026-12-16");
    expect(lireDateSaisie("1/2/2026")).toBe("2026-02-01");
    expect(lireDateSaisie("31/02/2026")).toBeNull();
    expect(lireDateSaisie("2026-12-16")).toBeNull();
  });

  it("décrit la période, le filtre exporté et nomme le classeur", () => {
    expect(libellePeriode("2026-12-16", "2026-12-23")).toBe("16/12 → 23/12");
    expect(libellePeriode("2026-12-23", "2026-12-23")).toBe("le 23/12");
    expect(libellePeriode(undefined, "2026-12-23")).toBe("jusqu’au 23/12");
    expect(libellePeriode()).toBeNull();
    expect(
      descriptionFiltre({
        categorie: "SECURITE",
        du: "2026-12-16",
        au: "2026-12-23",
        texte: "Ing 3",
      }),
    ).toBe("sécurité, du 16/12 au 23/12, recherche « Ing 3 »");
    expect(descriptionFiltre({})).toBe("tout le journal");
    expect(nomExport("SJI", "2026-12-16", "2026-12-23", "2026-12-24")).toBe(
      "journal-audit-SJI-2026-12-16_2026-12-23.xlsx",
    );
    expect(nomExport("SJI", undefined, undefined, "2026-12-24")).toBe(
      "journal-audit-SJI-2026-12-24.xlsx",
    );
  });
});
