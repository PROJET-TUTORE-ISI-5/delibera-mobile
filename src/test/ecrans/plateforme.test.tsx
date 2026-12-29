import { fireEvent, screen, waitFor } from "@testing-library/react-native";

import Accueil from "@/app/(espace)/accueil";
import FicheEcoleEcran from "@/app/(espace)/ecoles/[id]";
import Ecoles from "@/app/(espace)/ecoles/index";
import NouvelleEcoleEcran from "@/app/(espace)/ecoles/nouvelle";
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
// Mode fictif : l'état des écoles fictives se garde d'un test à l'autre de ce fichier.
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
  router: { push: jest.Mock; replace: jest.Mock };
};

/** Administrateur de la plateforme : pas d'école (décision 0003 de l'API). */
const PLATEFORME = {
  ...MOI_FICTIF,
  prenom: "Alain",
  ecole: null,
  administrateurPlateforme: true,
  permissions: ["ECOLE_GERER"] satisfies CodePermission[],
  roles: [],
  jurys: [],
};

beforeEach(() => {
  jest.clearAllMocks();
  routeur.useLocalSearchParams.mockReturnValue({});
  session.useSession.mockReturnValue({ appeler: jest.fn() });
  session.useMoi.mockReturnValue(PLATEFORME);
});

describe("Console de la plateforme", () => {
  it("montre les volumes et les connexions des six derniers mois", async () => {
    await rendre(<Accueil />);
    expect(
      await screen.findByText("Délibéra · 5 écoles clientes"),
    ).toBeOnTheScreen();
    expect(
      screen.getByRole("button", { name: "Écoles actives : 4" }),
    ).toBeOnTheScreen();
    expect(
      screen.getByRole("button", { name: "École suspendue : 1" }),
    ).toBeOnTheScreen();
    expect(screen.getByText("Connexions réussies · 6 mois")).toBeOnTheScreen();
    expect(screen.getByText(/\(mois en cours\)$/)).toBeOnTheScreen();
  });
});

describe("Écoles", () => {
  it("filtre par statut et par recherche", async () => {
    await rendre(<Ecoles />);
    expect(await screen.findByText("Saint Jean Ingénieur")).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole("tab", { name: "Suspendues : 1" }));
    expect(screen.queryByText("Saint Jean Ingénieur")).toBeNull();
    expect(screen.getByText("École Supérieure de Gestion")).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole("tab", { name: "Toutes : 5" }));
    await fireEvent.changeText(
      screen.getByPlaceholderText("Code ou nom"),
      "ipl",
    );
    expect(
      screen.getByText("Institut Polytechnique du Littoral"),
    ).toBeOnTheScreen();
    expect(screen.queryByText("Saint Jean Ingénieur")).toBeNull();
  });

  it("suspend une école avec un motif, puis la réactive", async () => {
    routeur.useLocalSearchParams.mockReturnValue({ id: "2" });
    await rendre(<FicheEcoleEcran />);
    expect(
      await screen.findByText("Rose Ekotto · rose.ekotto@ipl.test"),
    ).toBeOnTheScreen();
    expect(screen.getByText("64 (58 actifs)")).toBeOnTheScreen();
    expect(
      screen.getByText("2 en séance · 3 pré-délibérées"),
    ).toBeOnTheScreen();

    await fireEvent.press(
      screen.getByRole("button", { name: "Suspendre l’école" }),
    );
    expect(await screen.findByText("Suspendre l’IPL ?")).toBeOnTheScreen();
    const boutons = () =>
      screen.getAllByRole("button", { name: "Suspendre l’école" });
    expect(boutons()[boutons().length - 1]).toBeDisabled();
    await fireEvent.changeText(
      screen.getByLabelText("Motif"),
      "Contrat d’abonnement non renouvelé.",
    );
    await fireEvent.press(boutons()[boutons().length - 1]!);
    expect(
      await screen.findByRole("button", { name: "Réactiver l’école" }),
    ).toBeOnTheScreen();

    await fireEvent.press(
      screen.getByRole("button", { name: "Réactiver l’école" }),
    );
    await waitFor(() =>
      expect(
        screen.getAllByRole("button", { name: "Suspendre l’école" }).length,
      ).toBeGreaterThan(0),
    );
  });

  it("invite un administrateur, corrige son adresse et lui renvoie son lien (0045)", async () => {
    routeur.useLocalSearchParams.mockReturnValue({ id: "1" });
    await rendre(<FicheEcoleEcran />);
    expect(
      await screen.findByText("Paul Ekane · paul.ekane@sji.test"),
    ).toBeOnTheScreen();
    // Administrateur actif : ni remplacement ni renvoi
    expect(
      screen.queryByRole("button", { name: "Remplacer Paul Ekane" }),
    ).toBeNull();

    await fireEvent.press(
      screen.getByRole("button", { name: "Inviter un administrateur" }),
    );
    const inviter = () => screen.getByRole("button", { name: "Inviter" });
    expect(inviter()).toBeDisabled();
    await fireEvent.changeText(screen.getByLabelText("Prénom"), "Awa");
    await fireEvent.changeText(
      screen.getByLabelText("Nom de l’administrateur"),
      "Ndongo",
    );
    await fireEvent.changeText(
      screen.getByLabelText("Adresse e-mail"),
      "awa@sjj.test",
    );
    await fireEvent.press(inviter());
    expect(
      await screen.findByText("Awa Ndongo · awa@sjj.test"),
    ).toBeOnTheScreen();

    // Mauvaise adresse : on la corrige tant que le compte n'est pas activé
    await fireEvent.press(
      screen.getByRole("button", { name: "Remplacer Awa Ndongo" }),
    );
    await fireEvent.changeText(
      screen.getByLabelText("Adresse e-mail"),
      "awa@sji.test",
    );
    await fireEvent.press(screen.getByRole("button", { name: "Remplacer" }));
    expect(
      await screen.findByText("Awa Ndongo · awa@sji.test"),
    ).toBeOnTheScreen();

    await fireEvent.press(
      screen.getByRole("button", { name: "Renvoyer le lien à Awa Ndongo" }),
    );
    expect(
      await screen.findByText("Lien renvoyé à awa@sji.test."),
    ).toBeOnTheScreen();
  });

  it("crée une école après contrôle des champs", async () => {
    await rendre(<NouvelleEcoleEcran />);
    await fireEvent.press(
      screen.getByRole("button", { name: "Créer l’école" }),
    );
    expect(screen.getByText("Corrigez les champs signalés.")).toBeOnTheScreen();

    await fireEvent.changeText(screen.getByLabelText("Code"), "SJI-001");
    await fireEvent.changeText(
      screen.getByLabelText("Nom"),
      "Université des Montagnes",
    );
    await fireEvent.changeText(screen.getByLabelText("Sigle"), "UDM");
    await fireEvent.changeText(
      screen.getByLabelText("Adresse e-mail"),
      "admin@udm.test",
    );
    await fireEvent.changeText(screen.getByLabelText("Prénom"), "Joseph");
    await fireEvent.changeText(
      screen.getByLabelText("Nom de l’administrateur"),
      "Kamdem",
    );
    await fireEvent.press(
      screen.getByRole("button", { name: "Créer l’école" }),
    );
    expect(
      await screen.findByText("Ce code est déjà utilisé."),
    ).toBeOnTheScreen();

    await fireEvent.changeText(screen.getByLabelText("Code"), "UDM-006");
    await fireEvent.press(
      screen.getByRole("button", { name: "Créer l’école" }),
    );
    await waitFor(() =>
      expect(routeur.router.replace).toHaveBeenCalledWith("/ecoles/6"),
    );
  });
});
