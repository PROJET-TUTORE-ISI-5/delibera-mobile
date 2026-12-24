import { controlerDecision, controlerRelevement, lireNoteRelevee } from "./decision";

describe("controlerDecision", () => {
  it("exige un choix : aucune décision n'est présélectionnée", () => {
    expect(controlerDecision({ etat: null, motif: "Motif", uesExigees: [] }).etat).toBeDefined();
  });

  it("exige un motif, même fait d'espaces", () => {
    expect(controlerDecision({ etat: "ADMIS", motif: "   ", uesExigees: [] }).motif).toBeDefined();
  });

  it("exige au moins une UE pour « Sous condition »", () => {
    expect(controlerDecision({ etat: "SOUS_CONDITION", motif: "Motif", uesExigees: [] }).uesExigees).toBeDefined();
    expect(controlerDecision({ etat: "SOUS_CONDITION", motif: "Motif", uesExigees: ["ISI1100"] })).toEqual({});
  });

  it("refuse des UE exigées pour un autre état", () => {
    expect(controlerDecision({ etat: "AJOURNE", motif: "Motif", uesExigees: ["ISI1100"] }).uesExigees).toBeDefined();
  });

  it("accepte une décision complète", () => {
    expect(controlerDecision({ etat: "ADMIS", motif: "Dans la marge", uesExigees: [] })).toEqual({});
  });
});

describe("controlerRelevement", () => {
  it("exige un motif", () => {
    expect(controlerRelevement("")).not.toBeNull();
    expect(controlerRelevement("Erreur de saisie")).toBeNull();
  });
});

describe("lireNoteRelevee", () => {
  it("accepte la virgule et refuse une note absente, au-delà de 20 ou pas plus haute", () => {
    expect(lireNoteRelevee("10,5", 9.25)).toEqual({ note: 10.5 });
    expect(lireNoteRelevee("", 9.25)).toEqual({ erreur: "Saisissez la nouvelle note." });
    expect(lireNoteRelevee("abc", 9.25)).toEqual({ erreur: "Saisissez la nouvelle note." });
    expect(lireNoteRelevee("20,5", 9.25)).toEqual({ erreur: "La note relevée ne peut pas dépasser 20." });
    expect(lireNoteRelevee("9", 9.25)).toEqual({ erreur: "La note relevée doit dépasser la note actuelle." });
    expect(lireNoteRelevee("12", null)).toEqual({ note: 12 });
  });
});
