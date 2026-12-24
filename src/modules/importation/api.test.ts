import { heuresRestantes } from "./api";
import type { ImportVue } from "./types";

const base: ImportVue = {
  id: 1,
  type: "NOTES",
  nomFichier: "notes.xlsx",
  anneeId: 26,
  statut: "EN_ATTENTE",
  dateImport: "2026-12-20T09:00:00",
  dateValidation: null,
  expireLe: "2026-12-20T15:00:00",
  nbLignes: 10,
  nbImportees: 0,
  nbExclues: 0,
  nbAnomalies: 0,
};

describe("heuresRestantes", () => {
  const maintenant = new Date("2026-12-20T09:30:00Z");

  it("compte les heures restantes en UTC, arrondies au-dessus", () => {
    expect(heuresRestantes(base, maintenant)).toBe(6);
  });

  it("vaut 0 une fois l'aperçu expiré, null pour un import validé", () => {
    expect(
      heuresRestantes({ ...base, expireLe: "2026-12-20T09:00:00" }, maintenant),
    ).toBe(0);
    expect(
      heuresRestantes({ ...base, statut: "VALIDE" }, maintenant),
    ).toBeNull();
  });
});
