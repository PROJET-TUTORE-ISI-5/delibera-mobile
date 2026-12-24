import { etatJury, texteComposition } from "./jurys";
import type { MembreJuryVue } from "./types";

const m = (
  utilisateurId: number,
  qualite: MembreJuryVue["qualite"],
  compteActif = true,
): MembreJuryVue => ({
  utilisateurId,
  nomComplet: `Compte ${utilisateurId}`,
  qualite,
  dateDesignation: "2026-12-15",
  compteActif,
});

describe("etatJury", () => {
  it("classe la composition : à constituer, à corriger, complet, figé", () => {
    expect(etatJury({ statut: "EN_PREPARATION", jury: [] })).toBe(
      "a-constituer",
    );
    expect(
      etatJury({ statut: "EN_PREPARATION", jury: [m(1, "PRESIDENT")] }),
    ).toBe("a-constituer");
    expect(
      etatJury({
        statut: "PRE_DELIBEREE",
        jury: [m(1, "PRESIDENT"), m(2, "MEMBRE", false)],
      }),
    ).toBe("a-corriger");
    expect(
      etatJury({
        statut: "EN_SEANCE",
        jury: [m(1, "PRESIDENT"), m(2, "MEMBRE")],
      }),
    ).toBe("complet");
    expect(etatJury({ statut: "CLOTUREE", jury: [] })).toBe("fige");
  });
});

describe("texteComposition", () => {
  it("décrit le président et les membres", () => {
    expect(texteComposition({ jury: [] })).toBe("aucun membre");
    expect(
      texteComposition({
        jury: [m(1, "PRESIDENT"), m(2, "MEMBRE"), m(3, "MEMBRE")],
      }),
    ).toBe("1 président, 2 membres");
    expect(texteComposition({ jury: [m(2, "MEMBRE")] })).toBe(
      "sans président, 1 membre",
    );
  });
});
