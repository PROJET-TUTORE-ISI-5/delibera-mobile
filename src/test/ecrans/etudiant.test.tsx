import { fireEvent, screen } from "@testing-library/react-native";

import ConnexionEtudiant from "@/app/etudiant-connexion";
import ResultatsEtudiant from "@/app/etudiant/index";
import NouvelleReclamationEtudiant from "@/app/etudiant/reclamation";
import type { AnneeEtudiant } from "@/modules/portail/types";
import { rendre } from "@/test/rendu";

jest.mock("@/modules/portail/session", () => ({ useSessionEtudiant: jest.fn() }));
jest.mock("@/modules/portail/api", () => ({
  lireParcours: jest.fn(),
  lireReleve: jest.fn(),
  deposerReclamation: jest.fn(),
}));
jest.mock("expo-router", () => ({
  useLocalSearchParams: jest.fn(() => ({})),
  router: { replace: jest.fn(), push: jest.fn(), back: jest.fn() },
}));

const { useSessionEtudiant } = jest.requireMock("@/modules/portail/session") as {
  useSessionEtudiant: jest.Mock;
};
const api = jest.requireMock("@/modules/portail/api") as Record<string, jest.Mock>;
const routeur = jest.requireMock("expo-router") as {
  useLocalSearchParams: jest.Mock;
  router: Record<string, jest.Mock>;
};

/** Données fictives seulement (loi n° 2024/017). */
const PARCOURS: AnneeEtudiant[] = [
  {
    inscriptionAnnuelleId: 12,
    annee: "2026-2027",
    niveau: "ING2",
    niveauLibelle: "Ingénieur 2",
    filiere: "GI",
    publication: "NON_PUBLIE",
    resultat: null,
  },
  {
    inscriptionAnnuelleId: 11,
    annee: "2025-2026",
    niveau: "ING1",
    niveauLibelle: "Ingénieur 1",
    filiere: null,
    publication: "PUBLIE",
    resultat: {
      deliberationId: 1,
      situationId: 101,
      etat: "SOUS_CONDITION",
      creditsAnnuels: 54,
      creditsCumules: 54,
      moyenne: 12.4,
      datePublication: "2026-12-20",
      finDelaiReclamation: "2026-12-30",
      reclamationPossible: true,
      ecs: [
        { resultatEcId: 1002, code: "MAT101", libelle: "Analyse", credits: 6, creditsAcquis: 0, note: 8.25 },
      ],
    },
  },
];

const connecter = jest.fn();

beforeEach(() => {
  jest.clearAllMocks();
  useSessionEtudiant.mockReturnValue({
    etat: { statut: "deconnecte" },
    appeler: jest.fn(),
    connecter,
  });
  api.lireParcours.mockResolvedValue(PARCOURS);
});

describe("Espace étudiant (décision 0048)", () => {
  it("se connecte avec le code de l'école, le matricule et le mot de passe", async () => {
    connecter.mockResolvedValue({ ok: false, message: "Code de l'école, matricule ou mot de passe incorrect." });
    await rendre(<ConnexionEtudiant />);
    await fireEvent.changeText(screen.getByLabelText("Code de l’école"), "EDE");
    await fireEvent.changeText(screen.getByLabelText("Matricule"), "FX25-0101");
    await fireEvent.changeText(screen.getByLabelText("Mot de passe"), "secret");
    await fireEvent.press(screen.getByRole("button", { name: "Se connecter" }));
    expect(connecter).toHaveBeenCalledWith("EDE", "FX25-0101", "secret");
    expect(await screen.findByText("Code de l'école, matricule ou mot de passe incorrect.")).toBeTruthy();
  });

  it("montre le résultat publié et cache celui qui ne l'est pas", async () => {
    await rendre(<ResultatsEtudiant />);
    expect(await screen.findByText("MAT101")).toBeTruthy();
    expect(screen.getByText("Les résultats de cette année ne sont pas encore publiés.")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Ouvrir le relevé de notes" })).toBeTruthy();
    await fireEvent.press(screen.getByRole("button", { name: "Déposer une réclamation" }));
    expect(routeur.router.push).toHaveBeenCalledWith({
      pathname: "/etudiant/reclamation",
      params: { inscription: "11" },
    });
  });

  it("dépose une réclamation sur un EC puis ouvre le suivi", async () => {
    routeur.useLocalSearchParams.mockReturnValue({ inscription: "11" });
    api.deposerReclamation.mockResolvedValue({ id: 1, numero: "REC-0001" });
    await rendre(<NouvelleReclamationEtudiant />);
    await fireEvent.press(await screen.findByRole("radio", { name: /MAT101/ }));
    await fireEvent.changeText(screen.getByLabelText("Objet"), "Note d'analyse");
    await fireEvent.changeText(screen.getByLabelText("Motif"), "Copie mal corrigée");
    await fireEvent.press(screen.getByRole("button", { name: "Déposer" }));
    expect(api.deposerReclamation).toHaveBeenCalledWith(expect.any(Function), {
      situationId: 101,
      resultatEcId: 1002,
      objet: "Note d'analyse",
      motif: "Copie mal corrigée",
    });
    expect(routeur.router.replace).toHaveBeenCalledWith("/etudiant/reclamations");
  });
});
