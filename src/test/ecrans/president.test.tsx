import { fireEvent, screen, waitFor } from "@testing-library/react-native";

import Accueil from "@/app/(espace)/accueil";
import TableauDeBord from "@/app/(espace)/deliberations/[id]";
import Reclamation from "@/app/(espace)/deliberations/reclamation/[reclamationId]";
import { MOI_FICTIF, rendre } from "@/test/rendu";

jest.mock("@/modules/securite/session", () => ({ useSession: jest.fn(), useMoi: jest.fn() }));
jest.mock("expo-router", () => ({
  router: { push: jest.fn(), back: jest.fn(), navigate: jest.fn(), replace: jest.fn(), setParams: jest.fn() },
  useLocalSearchParams: jest.fn(),
}));
jest.mock("@/lib/fichiers", () => ({ ouvrirPdf: jest.fn().mockResolvedValue(undefined), enregistrerPdf: jest.fn() }));
// Mode fictif : président des délibérations 1 (en séance, PV v2 prêt à signer) et 3 (clôturée,
// réouverture demandée sur REC-2026-2027-0003), membre de la 2.
jest.mock("@/lib/config", () => ({ config: { modeFictif: true, apiUrl: "http://localhost:8080", delaiApi: 30_000 } }));

const session = jest.requireMock("@/modules/securite/session") as { useSession: jest.Mock; useMoi: jest.Mock };
const routeur = jest.requireMock("expo-router") as {
  router: { push: jest.Mock; setParams: jest.Mock };
  useLocalSearchParams: jest.Mock;
};
const fichiers = jest.requireMock("@/lib/fichiers") as { ouvrirPdf: jest.Mock };

beforeEach(() => {
  jest.clearAllMocks();
  session.useSession.mockReturnValue({ appeler: jest.fn() });
  session.useMoi.mockReturnValue(MOI_FICTIF);
});

describe("Accueil · à faire", () => {
  it("signale la réouverture demandée et le PV prêt à signer", async () => {
    await rendre(<Accueil />);
    expect(await screen.findByText("À faire · 2")).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole("button", { name: /^Examiner : Réouverture demandée, ING2 · 2024-2025/ }));
    expect(routeur.router.push).toHaveBeenCalledWith("/deliberations/reclamation/3?deliberation=3");
    await fireEvent.press(screen.getByRole("button", { name: /^Signer : PV prêt à signer, ING1 · 2025-2026 · version 2/ }));
    expect(routeur.router.push).toHaveBeenCalledWith("/deliberations/1?onglet=proces-verbaux");
  });
});

describe("Séance · onglets du président", () => {
  it("montre les onglets permis pendant la séance", async () => {
    routeur.useLocalSearchParams.mockReturnValue({ id: "1" });
    await rendre(<TableauDeBord />);
    for (const nom of ["Suivi", "Synthèse", "Procès-verbaux", "Statistiques"]) {
      expect(await screen.findByRole("button", { name: nom })).toBeOnTheScreen();
    }
    expect(screen.queryByRole("button", { name: "Réclamations" })).toBeNull();
    await fireEvent.press(screen.getByRole("button", { name: "Synthèse" }));
    expect(routeur.router.setParams).toHaveBeenCalledWith({ onglet: "synthese" });
  });

  it("synthèse : bloque la clôture tant que des dossiers attendent", async () => {
    routeur.useLocalSearchParams.mockReturnValue({ id: "1", onglet: "synthese" });
    await rendre(<TableauDeBord />);
    expect(await screen.findByText("2 en attente")).toBeOnTheScreen();
    expect(screen.getByText(/^Dossiers à délibérer sans décision : Daniel Djomo \(FX25-0104\), Joël Jiofack/)).toBeOnTheScreen();
    expect(screen.getByRole("button", { name: "Valider et clôturer" })).toBeDisabled();
  });

  it("synthèse : compare à l'année précédente et simule un seuil (décision 0047)", async () => {
    routeur.useLocalSearchParams.mockReturnValue({ id: "1", onglet: "synthese" });
    await rendre(<TableauDeBord />);
    expect(await screen.findByText("Comparaison avec 2025-2026")).toBeOnTheScreen();

    await fireEvent.press(screen.getByRole("button", { name: "Simuler des seuils" }));
    const seuil = await screen.findByLabelText("Seuil");
    await fireEvent.changeText(seuil, "1000");
    await fireEvent.press(screen.getByRole("button", { name: "Simuler" }));
    expect(await screen.findByText("Propositions : actuelles → simulées")).toBeOnTheScreen();
    expect(screen.getByText("Rien n’a été enregistré ; les décisions du jury ne changent pas.")).toBeOnTheScreen();
  });

  it("procès-verbaux : aperçu, puis signature confirmée", async () => {
    routeur.useLocalSearchParams.mockReturnValue({ id: "1", onglet: "proces-verbaux" });
    await rendre(<TableauDeBord />);
    expect(await screen.findByText("Prêt à signer")).toBeOnTheScreen();
    expect(screen.getByText("Empreinte du contenu : 3f9a 1c07 … c21e")).toBeOnTheScreen();

    await fireEvent.press(screen.getByRole("button", { name: "Aperçu" }));
    await waitFor(() => expect(fichiers.ouvrirPdf).toHaveBeenCalledWith("EDE-PV-2026-0004-v2", expect.any(ArrayBuffer)));

    await fireEvent.press(screen.getByRole("button", { name: "Signer" }));
    expect(screen.getByText("Signer le PV, version 2 ?")).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole("button", { name: "Signer le PV" }));
    expect(await screen.findByText(/^Signé par Awa Ndongo le /, {}, { timeout: 3000 })).toBeOnTheScreen();
    expect(screen.queryByRole("button", { name: "Signer" })).toBeNull();
  });

  it("statistiques : chiffres provisoires de l'API", async () => {
    routeur.useLocalSearchParams.mockReturnValue({ id: "1", onglet: "statistiques" });
    await rendre(<TableauDeBord />);
    expect(await screen.findByText("Chiffres provisoires : la délibération n’est pas clôturée.")).toBeOnTheScreen();
    expect(screen.getByText("60 %")).toBeOnTheScreen();
    expect(screen.getByLabelText("Bloqué pour dette : 1")).toBeOnTheScreen();
  });

  it("réclamations : compteurs et liste après la clôture", async () => {
    routeur.useLocalSearchParams.mockReturnValue({ id: "3", onglet: "reclamations" });
    await rendre(<TableauDeBord />);
    expect(await screen.findByLabelText("Rejetée : 1")).toBeOnTheScreen();
    expect(screen.getByText("Réouverture demandée : à autoriser")).toBeOnTheScreen();
    expect(screen.getByText("Close : rejetée hors délai")).toBeOnTheScreen();
  });
});

describe("Réclamation · autoriser la réouverture", () => {
  it("exige un motif, puis autorise", async () => {
    routeur.useLocalSearchParams.mockReturnValue({ reclamationId: "3", deliberation: "3" });
    await rendre(<Reclamation />);
    expect(await screen.findByText(/« Note de TP mal reportée/)).toBeOnTheScreen();
    await fireEvent.press(await screen.findByRole("button", { name: "Autoriser la réouverture" }));
    expect(screen.getByText("Le motif de l’autorisation est obligatoire.")).toBeOnTheScreen();

    await fireEvent.changeText(screen.getByLabelText("Motif de l’autorisation"), "Erreur de report confirmée.");
    await fireEvent.press(screen.getByRole("button", { name: "Autoriser la réouverture" }));
    expect(await screen.findByText(/^Réouverture autorisée par Awa Ndongo le /, {}, { timeout: 3000 })).toBeOnTheScreen();
  });
});
