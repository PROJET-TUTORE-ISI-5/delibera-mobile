import { deliberationsFictives } from "./fictif";

const jurys = [{ deliberationId: 1 }, { deliberationId: 2 }];

describe("deliberationsFictives", () => {
  it("limite un membre de jury à ses délibérations", async () => {
    const liste = await deliberationsFictives(jurys, false);
    expect(liste.map((d) => d.id)).toEqual([1, 2]);
  });

  it("filtre par état (puces de la maquette)", async () => {
    expect((await deliberationsFictives(jurys, true, { etat: "EN_COURS" })).map((d) => d.statut)).toEqual([
      "EN_SEANCE",
    ]);
    expect((await deliberationsFictives(jurys, true, { etat: "CLOTUREES" })).map((d) => d.statut)).toEqual([
      "CLOTUREE",
    ]);
  });

  it("cherche dans le niveau et l'année, sans tenir compte de la casse", async () => {
    const liste = await deliberationsFictives(jurys, true, { texte: "ing 3" });
    expect(liste.map((d) => d.libelle)).toEqual(["Ing 3 · 2025-2026"]);
  });
});
