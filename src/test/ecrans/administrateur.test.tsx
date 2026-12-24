import { fireEvent, screen, waitFor } from "@testing-library/react-native";

import Accueil from "@/app/(espace)/accueil";
import FicheCompteEcran from "@/app/(espace)/comptes/[id]";
import Comptes from "@/app/(espace)/comptes/index";
import JuryDeliberation from "@/app/(espace)/jurys/[id]";
import Jurys from "@/app/(espace)/jurys/index";
import ParametresEcoleEcran from "@/app/parametres-ecole";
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
    replace: jest.fn(),
    setParams: jest.fn(),
  },
  useLocalSearchParams: jest.fn(() => ({})),
}));
jest.mock("expo-document-picker", () => ({ getDocumentAsync: jest.fn() }));
// Mode fictif : l'état des données fictives se garde d'un test à l'autre de ce fichier.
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
  router: { push: jest.Mock };
};
const selecteur = jest.requireMock("expo-document-picker") as {
  getDocumentAsync: jest.Mock;
};

/** Administrateur d'école (rôle prédéfini de l'API), hors de tout jury. */
const ADMIN = {
  ...MOI_FICTIF,
  id: 41,
  prenom: "Paul",
  permissions: [
    "REFERENTIEL_GERER",
    "PARAM_GERER",
    "UTILISATEUR_GERER",
    "ROLE_GERER",
    "JURY_CONSTITUER",
    "STATS_CONSULTER",
    "AUDIT_CONSULTER",
  ] satisfies CodePermission[],
  jurys: [],
};

beforeEach(() => {
  jest.clearAllMocks();
  routeur.useLocalSearchParams.mockReturnValue({});
  session.useSession.mockReturnValue({ appeler: jest.fn() });
  session.useMoi.mockReturnValue(ADMIN);
});

describe("Accueil de l'administrateur d'école", () => {
  it("montre les comptes par état, les tâches et les paramètres", async () => {
    await rendre(<Accueil />);
    expect(
      await screen.findByRole("button", { name: "Actifs : 7" }),
    ).toBeOnTheScreen();
    expect(
      screen.getByRole("button", { name: "Verrouillé : 1" }),
    ).toBeOnTheScreen();
    expect(
      await screen.findByText("Joël Nana · trop d’échecs de connexion"),
    ).toBeOnTheScreen();
    expect(
      await screen.findByText("ING3 · 2025-2026 · 1 membre désactivé"),
    ).toBeOnTheScreen();
    expect(screen.getByText("Administration de l’école")).toBeOnTheScreen();

    await fireEvent.press(
      screen.getByRole("button", { name: /^Paramètres de l’école/ }),
    );
    expect(routeur.router.push).toHaveBeenCalledWith("/parametres-ecole");
  });
});

describe("Comptes", () => {
  it("filtre par état avec les nombres de l'API", async () => {
    await rendre(<Comptes />);
    expect(await screen.findByText("10 comptes de l’école")).toBeOnTheScreen();
    await fireEvent.press(
      await screen.findByRole("button", { name: "Verrouillés · 1" }),
    );
    await waitFor(() => expect(screen.queryByText("Awa Ndongo")).toBeNull());
    expect(screen.getByText("Joël Nana")).toBeOnTheScreen();
  });

  it("déverrouille un compte, puis le désactive après confirmation", async () => {
    routeur.useLocalSearchParams.mockReturnValue({ id: "36" });
    await rendre(<FicheCompteEcran />);
    expect(
      await screen.findByText(
        /^Verrouillé jusqu’à .* après 5 échecs de connexion\.$/,
      ),
    ).toBeOnTheScreen();
    await fireEvent.press(
      screen.getByRole("button", { name: "Déverrouiller le compte" }),
    );
    expect(await screen.findByText("Actif")).toBeOnTheScreen();

    await fireEvent.press(
      screen.getByRole("button", { name: "Désactiver le compte" }),
    );
    expect(
      await screen.findByText("Désactiver le compte de Joël Nana ?"),
    ).toBeOnTheScreen();
    const boutons = screen.getAllByRole("button", {
      name: "Désactiver le compte",
    });
    await fireEvent.press(boutons[boutons.length - 1]!);
    expect(
      await screen.findByRole("button", { name: "Réactiver le compte" }),
    ).toBeOnTheScreen();
  });
});

describe("Jurys", () => {
  it("classe les délibérations et ouvre celle à corriger", async () => {
    await rendre(<Jurys />);
    expect(
      await screen.findByRole("tab", { name: "À corriger : 1" }),
    ).toBeOnTheScreen();
    expect(screen.getByText("1 compte inactif")).toBeOnTheScreen();
    await fireEvent.press(
      screen.getByRole("button", { name: /^ING3 · 2025-2026/ }),
    );
    expect(routeur.router.push).toHaveBeenCalledWith("/jurys/2");
  });

  it("remplace le membre désactivé et enregistre la composition", async () => {
    routeur.useLocalSearchParams.mockReturnValue({ id: "2" });
    await rendre(<JuryDeliberation />);
    expect(
      await screen.findByText(
        "Ernest Onana a un compte désactivé : remplacez ce membre avant la séance.",
      ),
    ).toBeOnTheScreen();
    expect(
      screen.getByRole("button", { name: "Enregistrer la composition" }),
    ).toBeDisabled();

    await fireEvent.press(
      screen.getByRole("button", { name: "Retirer Ernest Onana du jury" }),
    );
    await fireEvent.press(
      screen.getByRole("button", { name: "Ajouter un membre" }),
    );
    await fireEvent.press(
      await screen.findByRole("radio", { name: /^Daniel Fouda/ }),
    );
    await fireEvent.press(
      screen.getByRole("button", { name: "Ajouter au jury" }),
    );
    expect(
      screen.getByText("daniel.fouda@ecole.test · à enregistrer"),
    ).toBeOnTheScreen();

    await fireEvent.press(
      screen.getByRole("button", { name: "Enregistrer la composition" }),
    );
    expect(
      await screen.findByText("Composition enregistrée."),
    ).toBeOnTheScreen();
    expect(screen.queryByText(/compte désactivé/)).toBeNull();
  });
});

describe("Paramètres de l'école", () => {
  it("enregistre le sigle et refuse un logo trop lourd", async () => {
    await rendre(<ParametresEcoleEcran />);
    const sigle = await screen.findByLabelText("Sigle");
    expect(screen.getByRole("button", { name: "Enregistrer" })).toBeDisabled();
    await fireEvent.changeText(sigle, "EDX");
    await fireEvent.press(screen.getByRole("button", { name: "Enregistrer" }));
    expect(
      await screen.findByText("Paramètres enregistrés."),
    ).toBeOnTheScreen();

    selecteur.getDocumentAsync.mockResolvedValue({
      canceled: false,
      assets: [
        {
          uri: "file:///logo.png",
          name: "logo.png",
          mimeType: "image/png",
          size: 2_000_000,
        },
      ],
    });
    await fireEvent.press(
      screen.getByRole("button", { name: "Choisir un fichier" }),
    );
    expect(await screen.findByText("Le logo dépasse 1 Mo.")).toBeOnTheScreen();
  });
});
