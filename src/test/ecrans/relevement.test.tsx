import { fireEvent, screen, waitFor } from "@testing-library/react-native";

import DossierEtudiant from "@/app/(espace)/deliberations/dossier/[situationId]";
import { MOI_FICTIF, rendre } from "@/test/rendu";

jest.mock("@/modules/securite/session", () => ({ useSession: jest.fn(), useMoi: jest.fn() }));
jest.mock("expo-router", () => ({
  router: { push: jest.fn(), back: jest.fn(), navigate: jest.fn(), replace: jest.fn() },
  useLocalSearchParams: jest.fn(),
}));

// Mode fictif : les écrans lisent les données fictives de M7 (modules/deliberation/fictif.ts).
jest.mock("@/lib/config", () => ({ config: { modeFictif: true, apiUrl: "http://localhost:8080", delaiApi: 30_000 } }));

const session = jest.requireMock("@/modules/securite/session") as { useSession: jest.Mock; useMoi: jest.Mock };
const routeur = jest.requireMock("expo-router") as {
  router: { push: jest.Mock; back: jest.Mock; replace: jest.Mock };
  useLocalSearchParams: jest.Mock;
};

beforeEach(() => {
  jest.clearAllMocks();
  session.useSession.mockReturnValue({ appeler: jest.fn() });
  session.useMoi.mockReturnValue(MOI_FICTIF);
});

// Fichier à part : le relèvement remplace la version du dossier dans les données fictives.
describe("Relèvement", () => {
  it("ouvre la nouvelle version après le relèvement", async () => {
    routeur.useLocalSearchParams.mockReturnValue({ situationId: "110" });
    await rendre(<DossierEtudiant />);
    await fireEvent.press(await screen.findByRole("radio", { name: /ISI1107 : 9,25 → 10,00/ }));
    await fireEvent.changeText(screen.getByLabelText("Motif du relèvement"), "Arrondi favorable.");
    await fireEvent.press(screen.getByRole("button", { name: "Relever la note" }));
    await waitFor(() => expect(routeur.router.replace).toHaveBeenCalledWith("/deliberations/dossier/160"), { timeout: 3000 });
  });
});
