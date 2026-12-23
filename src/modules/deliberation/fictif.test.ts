import { ErreurApi } from "@/lib/api/probleme";

import { filtrerDeliberations, filtrerSituations } from "./api";
import { deliberationsFictives, dossierFictif, situationsFictives, statuerFictif } from "./fictif";
import { etapeDatee, libelleDeliberation, seuilCommun, texteQualite, texteSeuils } from "./reperes";
import type { RegleFigee } from "./types";

describe("filtrerDeliberations", () => {
  it("filtre par puce sur les statuts renvoyés", async () => {
    const liste = await deliberationsFictives();
    expect(filtrerDeliberations(liste, "EN_COURS", "").map((d) => d.statut)).toEqual(["EN_SEANCE"]);
    expect(filtrerDeliberations(liste, "A_VENIR", "").map((d) => d.statut)).toEqual(["PRE_DELIBEREE"]);
    expect(filtrerDeliberations(liste, "CLOTUREES", "")).toHaveLength(2);
  });

  it("cherche dans le niveau, l'année et le cycle, sans tenir compte de la casse", async () => {
    const liste = await deliberationsFictives();
    expect(filtrerDeliberations(liste, "TOUTES", "ing3").map(libelleDeliberation)).toEqual(["ING3 · 2025-2026"]);
    expect(filtrerDeliberations(liste, "TOUTES", "2024-2025")).toHaveLength(2);
  });
});

describe("filtrerSituations", () => {
  it("cherche par matricule ou nom", async () => {
    const situations = await situationsFictives(1);
    expect(filtrerSituations(situations, "abena").map((s) => s.nom)).toEqual(["Abena"]);
    expect(filtrerSituations(situations, situations[2]!.matricule)).toHaveLength(1);
    expect(filtrerSituations(situations, "  ")).toHaveLength(situations.length);
  });
});

describe("repères", () => {
  const regle = (seuil: number, seuilLimite: number | null, filiere: string | null = null): RegleFigee => ({
    id: seuil,
    code: "R",
    version: 1,
    filiere,
    specialite: null,
    conditions: [{ variable: "CREDITS_ANNUELS", operateur: "SUP_EGAL", valeur: seuil, seuilLimite }],
  });

  it("donne le seuil commun aux règles figées, sinon rien", () => {
    expect(seuilCommun([regle(45, 42), regle(45, 42, "GL")])).toEqual({ seuil: 45, seuilLimite: 42 });
    expect(seuilCommun([regle(45, 42), regle(50, null, "GL")])).toBeUndefined();
    expect(texteSeuils([regle(45, 42)])).toBe("seuil 45, limite 42");
    expect(texteSeuils([regle(47.5, null)])).toBe("seuil 47,5");
    expect(texteSeuils([])).toBeUndefined();
  });

  it("nomme la qualité dans le jury et l'étape datée", async () => {
    expect(texteQualite("PRESIDENT")).toBe("Vous présidez le jury");
    expect(texteQualite("MEMBRE")).toBe("Vous siégez au jury");
    expect(texteQualite(null)).toBeUndefined();
    const [enSeance, , cloturee] = await deliberationsFictives();
    expect(etapeDatee(enSeance!)).toMatch(/^séance ouverte le /);
    const noel = new Date(2026, 11, 25);
    expect(etapeDatee(cloturee!, noel)).toBe("publiée le 19/12");
    expect(etapeDatee(cloturee!, new Date(2027, 0, 5))).toBe("publiée le 19/12/2026");
  });
});

describe("décision fictive", () => {
  it("refuse un verrou périmé (409), puis enregistre la décision", async () => {
    const [, , , a] = await situationsFictives(1);
    await expect(
      statuerFictif(a!.propositionId, { etat: "ADMIS", motif: "Dans la marge.", maquetteUeIds: [], verrou: 99 }),
    ).rejects.toMatchObject({ status: 409, code: "MODIFICATION_CONCURRENTE" } satisfies Partial<ErreurApi>);
    const dossier = await statuerFictif(a!.propositionId, {
      etat: "ADMIS",
      motif: "Dans la marge.",
      maquetteUeIds: [],
      verrou: a!.verrou,
    });
    expect(dossier.situation.etatDecide).toBe("ADMIS");
    expect(dossier.decision?.motif).toBe("Dans la marge.");
  });

  it("refuse toute décision hors séance", async () => {
    const [s] = await situationsFictives(3);
    const dossier = await dossierFictif(s!.id);
    await expect(
      statuerFictif(s!.propositionId, { etat: "ADMIS", motif: "x", maquetteUeIds: [], verrou: dossier.situation.verrou }),
    ).rejects.toMatchObject({ code: "DELIBERATION_NON_MODIFIABLE" });
  });
});
