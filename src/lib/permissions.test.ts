import {
  espacesVisibles,
  ongletsDeLaBarre,
  peutSurDeliberation,
} from "./permissions";

describe("peutSurDeliberation", () => {
  const membre = {
    permissions: [],
    jurys: [{ deliberationId: 1, qualite: "MEMBRE" as const }],
  };

  it("donne au membre du jury les droits de SA délibération seulement", () => {
    expect(peutSurDeliberation(membre, "DOSSIER_STATUER", 1)).toBe(true);
    expect(peutSurDeliberation(membre, "DOSSIER_STATUER", 2)).toBe(false);
    expect(peutSurDeliberation(membre, "DELIB_VALIDER", 1)).toBe(false);
  });

  it("accepte une permission accordée par un rôle", () => {
    expect(
      peutSurDeliberation(
        { permissions: ["DOSSIER_STATUER"], jurys: [] },
        "DOSSIER_STATUER",
        9,
      ),
    ).toBe(true);
  });
});

describe("espacesVisibles", () => {
  it("montre le journal à l'auditeur seulement", () => {
    expect(
      espacesVisibles({ permissions: ["AUDIT_CONSULTER"], jurys: [] }),
    ).toEqual({
      deliberations: false,
      imports: false,
      comptes: false,
      jurys: false,
      ecoles: false,
      journal: true,
    });
  });

  it("montre les délibérations à un membre de jury sans rôle", () => {
    expect(
      espacesVisibles({
        permissions: [],
        jurys: [{ deliberationId: 1, qualite: "PRESIDENT" }],
      }).deliberations,
    ).toBe(true);
  });

  it("ne montre pas les délibérations à l'administrateur d'école (il a l'onglet Jurys)", () => {
    const admin = espacesVisibles({
      permissions: ["UTILISATEUR_GERER", "JURY_CONSTITUER", "STATS_CONSULTER"],
      jurys: [],
    });
    expect(admin.deliberations).toBe(false);
    expect(admin.jurys).toBe(true);
  });
});

describe("ongletsDeLaBarre", () => {
  it("donne à chaque rôle les onglets de sa maquette", () => {
    const gestionnaire = [
      "DONNEES_IMPORTER",
      "PREDELIB_LANCER",
      "RATTRAPAGE_SAISIR",
      "DOSSIER_CONSULTER",
    ];
    expect(ongletsDeLaBarre({ permissions: gestionnaire, jurys: [] })).toEqual([
      "deliberations",
      "imports",
    ]);
    const admin = [
      "UTILISATEUR_GERER",
      "JURY_CONSTITUER",
      "AUDIT_CONSULTER",
      "PARAM_GERER",
    ];
    expect(ongletsDeLaBarre({ permissions: admin, jurys: [] })).toEqual([
      "comptes",
      "jurys",
      "journal",
    ]);
    expect(
      ongletsDeLaBarre({ permissions: ["AUDIT_CONSULTER"], jurys: [] }),
    ).toEqual(["journal"]);
    expect(
      ongletsDeLaBarre({
        permissions: ["ECOLE_GERER", "AUDIT_CONSULTER"],
        jurys: [],
      }),
    ).toEqual(["ecoles", "journal"]);
  });

  it("garde les trois premiers par priorité quand les rôles se cumulent", () => {
    const cumul = [
      "DOSSIER_CONSULTER",
      "DONNEES_IMPORTER",
      "UTILISATEUR_GERER",
      "JURY_CONSTITUER",
      "AUDIT_CONSULTER",
    ];
    expect(ongletsDeLaBarre({ permissions: cumul, jurys: [] })).toEqual([
      "deliberations",
      "imports",
      "comptes",
    ]);
  });
});
