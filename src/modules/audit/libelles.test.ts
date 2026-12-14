import { auteur, lignesValeurs, objet } from "./libelles";

describe("lignesValeurs", () => {
  it("compare deux objets champ par champ", () => {
    expect(lignesValeurs({ decision: "SOUS_CONDITION", version: 2 }, { decision: "ADMIS", version: 3 })).toEqual([
      { champ: "decision", avant: "SOUS_CONDITION", apres: "ADMIS" },
      { champ: "version", avant: "2", apres: "3" },
    ]);
  });

  it("marque une valeur absente d'un tiret et écrit les nombres à la française", () => {
    expect(lignesValeurs(null, { note: 9.25 })).toEqual([{ champ: "note", avant: "—", apres: "9,25" }]);
  });

  it("ne renvoie rien sans valeur, une ligne pour une valeur simple", () => {
    expect(lignesValeurs(null, null)).toEqual([]);
    expect(lignesValeurs("A", "B")).toEqual([{ champ: "valeur", avant: "A", apres: "B" }]);
  });
});

describe("libellés du journal", () => {
  it("nomme l'objet de l'entrée", () => {
    expect(objet({ entite: "SituationAcademique", entiteId: 5500 })).toBe("Situation académique n° 5500");
    expect(objet({ entite: null, entiteId: null })).toBeNull();
  });

  it("distingue compte inconnu et action de la plateforme", () => {
    expect(auteur({ auteur: null, categorieAction: "SECURITE" })).toBe("Compte inconnu");
    expect(auteur({ auteur: null, categorieAction: "DELIBERATION" })).toBe("Plateforme");
    expect(auteur({ auteur: "Awa Ndongo", categorieAction: "NOTE" })).toBe("Awa Ndongo");
  });
});
