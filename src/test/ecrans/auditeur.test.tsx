import { fireEvent, screen, waitFor } from "@testing-library/react-native";

import Accueil from "@/app/(espace)/accueil";
import Journal from "@/app/(espace)/journal/index";
import type { CodePermission } from "@/lib/permissions";
import { MOI_FICTIF, rendre } from "@/test/rendu";

jest.mock("@/modules/securite/session", () => ({
  useSession: jest.fn(),
  useMoi: jest.fn(),
}));
jest.mock("expo-router", () => ({
  router: {
    push: jest.fn(),
    back: jest.fn(),
    navigate: jest.fn(),
    setParams: jest.fn(),
  },
  useLocalSearchParams: jest.fn(() => ({})),
}));
jest.mock("@/lib/fichiers", () => ({
  partagerFichier: jest.fn().mockResolvedValue(undefined),
}));
// Mode fictif : journal fictif (entrées relatives au lancement, toujours des entrées du jour).
jest.mock("@/lib/config", () => ({
  config: {
    modeFictif: true,
    apiUrl: "http://localhost:8080",
    delaiApi: 30_000,
  },
}));

const session = jest.requireMock("@/modules/securite/session") as {
  useSession: jest.Mock;
  useMoi: jest.Mock;
};
const routeur = jest.requireMock("expo-router") as {
  useLocalSearchParams: jest.Mock;
  router: { push: jest.Mock; setParams: jest.Mock };
};
const fichiers = jest.requireMock("@/lib/fichiers") as {
  partagerFichier: jest.Mock;
};

/** Auditeur (rôle prédéfini de l'API) : le journal seulement. */
const AUDITEUR = {
  ...MOI_FICTIF,
  prenom: "Marie",
  permissions: ["AUDIT_CONSULTER"] satisfies CodePermission[],
  jurys: [],
};

beforeEach(() => {
  jest.clearAllMocks();
  routeur.useLocalSearchParams.mockReturnValue({});
  session.useSession.mockReturnValue({ appeler: jest.fn() });
  session.useMoi.mockReturnValue(AUDITEUR);
});

describe("Accueil de l'auditeur", () => {
  it("montre les entrées du jour par catégorie et ouvre le journal filtré", async () => {
    await rendre(<Accueil />);
    expect(
      await screen.findByText(/^Aujourd’hui · \d+ entrées?$/),
    ).toBeOnTheScreen();
    expect(screen.getByText("Audit")).toBeOnTheScreen();
    await fireEvent.press(
      screen.getByRole("button", { name: /^Sécurité : \d+ aujourd’hui$/ }),
    );
    expect(routeur.router.push).toHaveBeenCalledWith(
      expect.stringMatching(/^\/journal\?categorie=SECURITE&du=.+&au=.+$/),
    );
  });
});

describe("Journal de l'auditeur", () => {
  it("filtre par catégorie et période depuis la feuille", async () => {
    await rendre(<Journal />);
    expect(await screen.findByText("120 entrées")).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole("button", { name: "Filtres" }));
    await fireEvent.changeText(screen.getByLabelText("Du"), "16/12/2026");
    await fireEvent.changeText(screen.getByLabelText("Au"), "15/12/2026");
    expect(await screen.findByText("« Au » précède « Du ».")).toBeOnTheScreen();
    expect(screen.getByRole("button", { name: "Appliquer" })).toBeDisabled();

    await fireEvent.changeText(screen.getByLabelText("Au"), "23/12/2026");
    await fireEvent.press(screen.getByRole("button", { name: "Sécurité" }));
    await fireEvent.press(screen.getByRole("button", { name: "Appliquer" }));
    expect(routeur.router.setParams).toHaveBeenCalledWith({
      du: "2026-12-16",
      au: "2026-12-23",
      categorie: "SECURITE",
      action: undefined,
      deliberation: undefined,
    });
  });

  it("filtre sur l'auteur touché et exporte le résultat", async () => {
    routeur.useLocalSearchParams.mockReturnValue({ categorie: "SECURITE" });
    await rendre(<Journal />);
    expect(
      await screen.findByRole("button", { name: "Retirer le filtre Sécurité" }),
    ).toBeOnTheScreen();
    const total = await screen.findByText(/^\d+ entrées$/);
    const nombre = Number(/^(\d+)/.exec(String(total.props.children))![1]);

    await fireEvent.press(screen.getAllByTestId("auteur-Awa Ndongo")[0]!);
    expect(routeur.router.setParams).toHaveBeenCalledWith({
      utilisateur: "10",
      nom: "Awa Ndongo",
    });

    await fireEvent.press(screen.getByRole("button", { name: "Exporter" }));
    expect(
      await screen.findByText(`Exporter ${nombre} entrées ?`),
    ).toBeOnTheScreen();
    expect(
      screen.getByText("Classeur XLSX du résultat filtré : sécurité."),
    ).toBeOnTheScreen();
    const boutons = screen.getAllByRole("button", { name: "Exporter" });
    await fireEvent.press(boutons[boutons.length - 1]!);
    await waitFor(() =>
      expect(fichiers.partagerFichier).toHaveBeenCalledWith(
        expect.stringMatching(/^journal-audit-.+-\d{4}-\d{2}-\d{2}\.xlsx$/),
        expect.anything(),
        "xlsx",
      ),
    );
  });
});
