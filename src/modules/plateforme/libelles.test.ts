import { resumeEcole, texteDeliberations, volume } from "./libelles";

const comptes = {
  actifs: 50,
  enAttenteActivation: 1,
  desactives: 0,
  total: 51,
};

describe("libellés de la console", () => {
  it("résume une école", () => {
    expect(
      resumeEcole({ code: "SJI-001", comptes, doubleAuthentification: true }),
    ).toBe("SJI-001 · 51 comptes · 2FA exigée");
    expect(
      resumeEcole({
        code: "ESG-004",
        comptes: { ...comptes, total: 1 },
        doubleAuthentification: false,
      }),
    ).toBe("ESG-004 · 1 compte");
  });

  it("écrit les volumes et les délibérations par statut", () => {
    expect(volume(48 * 1024 * 1024)).toBe("48 Mo");
    expect(volume(2048)).toBe("2 Ko");
    expect(texteDeliberations({ EN_SEANCE: 2, PRE_DELIBEREE: 3 })).toBe(
      "2 en séance · 3 pré-délibérées",
    );
    expect(texteDeliberations({ EN_SEANCE: 1, CLOTUREE: 0 })).toBe(
      "1 en séance",
    );
    expect(texteDeliberations({})).toBe("Aucune");
  });
});
