import { compteursRattrapage, lireNote } from "./rattrapage";
import type { LigneRattrapage } from "./types";

describe("lireNote", () => {
  it("accepte la virgule et le point, de 0 à 20", () => {
    expect(lireNote("11,50")).toBe(11.5);
    expect(lireNote(" 9.25 ")).toBe(9.25);
    expect(lireNote("0")).toBe(0);
    expect(lireNote("20")).toBe(20);
  });

  it("rend null pour un champ vide, invalide hors bornes ou mal formé", () => {
    expect(lireNote("  ")).toBeNull();
    expect(lireNote("20,5")).toBe("invalide");
    expect(lireNote("12,345")).toBe("invalide");
    expect(lireNote("-1")).toBe("invalide");
    expect(lireNote("abc")).toBe("invalide");
  });
});

describe("compteursRattrapage", () => {
  it("dénombre les lignes par état ; signalées et confirmées vont ensemble", () => {
    const l = (etat: LigneRattrapage["etat"]) => ({ etat }) as LigneRattrapage;
    expect(
      compteursRattrapage({
        lignes: [
          l("A_SAISIR"),
          l("A_SAISIR"),
          l("SAISIE"),
          l("ABSENTE"),
          l("SIGNALEE"),
          l("CONFIRMEE"),
        ],
      }),
    ).toEqual({
      attendues: 6,
      saisies: 1,
      absences: 1,
      aSaisir: 2,
      signalees: 2,
    });
  });
});
