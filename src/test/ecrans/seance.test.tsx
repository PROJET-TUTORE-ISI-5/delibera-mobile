import { fireEvent, screen, waitFor } from "@testing-library/react-native";

import DecisionJury from "@/app/(espace)/deliberations/decision/[situationId]";
import DossierEtudiant from "@/app/(espace)/deliberations/dossier/[situationId]";
import { MOI_FICTIF, rendre } from "@/test/rendu";

jest.mock("@/modules/securite/session", () => ({ useSession: jest.fn(), useMoi: jest.fn() }));
jest.mock("expo-router", () => ({
  router: { push: jest.fn(), back: jest.fn(), navigate: jest.fn() },
  useLocalSearchParams: jest.fn(),
}));

const session = jest.requireMock("@/modules/securite/session") as { useSession: jest.Mock; useMoi: jest.Mock };
const routeur = jest.requireMock("expo-router") as {
  router: { push: jest.Mock; back: jest.Mock };
  useLocalSearchParams: jest.Mock;
};

// Délibération 1 (en séance, présidée par l'utilisateur) : le dossier 103 est « à délibérer »
// dans les données fictives de M7 (config.deliberationDisponible est faux).
const DOSSIER_A_DELIBERER = "103";

beforeEach(() => {
  jest.clearAllMocks();
  session.useSession.mockReturnValue({ appeler: jest.fn() });
  session.useMoi.mockReturnValue(MOI_FICTIF);
  routeur.useLocalSearchParams.mockReturnValue({ situationId: DOSSIER_A_DELIBERER });
});

describe("Dossier étudiant", () => {
  it("affiche la proposition, la jauge, la règle et les options de relèvement", async () => {
    await rendre(<DossierEtudiant />);

    expect(await screen.findByText("Proposition de la plateforme")).toBeOnTheScreen();
    expect(screen.getByText("À délibérer")).toBeOnTheScreen();
    expect(screen.getByRole("progressbar", { name: /44 crédits sur 60/ })).toBeOnTheScreen();
    expect(screen.getByText("Condition en échec : UE fondamentale ISI1100 non validée.")).toBeOnTheScreen();
    expect(screen.getByRole("radio", { name: /ISI1107 : 9,25 → 10,00/ })).toBeOnTheScreen();
  });

  it("ouvre l'écran de décision", async () => {
    await rendre(<DossierEtudiant />);
    await fireEvent.press(await screen.findByRole("button", { name: "Statuer sur le dossier" }));
    expect(routeur.router.push).toHaveBeenCalledWith(`/deliberations/decision/${DOSSIER_A_DELIBERER}`);
  });

  it("exige un motif pour relever une note", async () => {
    await rendre(<DossierEtudiant />);
    await fireEvent.press(await screen.findByRole("radio", { name: /ISI1107 : 9,25 → 10,00/ }));
    await fireEvent.press(screen.getByRole("button", { name: "Relever la note" }));
    expect(screen.getByText("Le motif du relèvement est obligatoire.")).toBeOnTheScreen();
  });
});

describe("Décision du jury", () => {
  it("ne présélectionne aucun état", async () => {
    await rendre(<DecisionJury />);
    await screen.findByText("Aucun état n’est présélectionné.");
    for (const nom of [/^Admis/, /^Sous condition/, /^Ajourné/]) {
      expect(screen.getByRole("radio", { name: nom })).not.toBeChecked();
    }
  });

  it("exige un état et un motif", async () => {
    await rendre(<DecisionJury />);
    await fireEvent.press(await screen.findByRole("button", { name: "Enregistrer la décision" }));
    expect(screen.getByText("Choisissez une décision.")).toBeOnTheScreen();
    expect(screen.getByText("Le motif est obligatoire.")).toBeOnTheScreen();
    expect(routeur.router.back).not.toHaveBeenCalled();
  });

  it("propose les UE exigées pour « Sous condition », la prioritaire en premier", async () => {
    await rendre(<DecisionJury />);
    await fireEvent.press(await screen.findByRole("radio", { name: /^Sous condition/ }));
    const ues = screen.getAllByRole("checkbox");
    expect(ues[0]).toHaveAccessibleName("ISI1100 Informatique fondamentale, Prioritaire · rang 1");

    await fireEvent.changeText(screen.getByLabelText("Motif"), "Dans la marge.");
    await fireEvent.press(screen.getByRole("button", { name: "Enregistrer la décision" }));
    expect(screen.getByText("Choisissez au moins une UE exigée.")).toBeOnTheScreen();
  });

  it("enregistre une décision complète et revient au dossier", async () => {
    await rendre(<DecisionJury />);
    await fireEvent.press(await screen.findByRole("radio", { name: /^Admis/ }));
    await fireEvent.changeText(screen.getByLabelText("Motif"), "Progression régulière.");
    await fireEvent.press(screen.getByRole("button", { name: "Enregistrer la décision" }));

    // Enregistrement fictif (400 ms), puis retour au dossier.
    await waitFor(() => expect(routeur.router.back).toHaveBeenCalled(), { timeout: 3000 });
  });
});
