import { fireEvent, screen } from "@testing-library/react-native";

import Compte from "@/app/(espace)/compte";
import Journal from "@/app/(espace)/journal";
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
jest.mock("@/modules/audit/api", () => ({ lireJournal: jest.fn() }));
jest.mock("expo-secure-store", () => ({
  getItemAsync: jest.fn(),
  setItemAsync: jest.fn().mockResolvedValue(undefined),
  deleteItemAsync: jest.fn().mockResolvedValue(undefined),
}));
jest.mock("nativewind", () => ({ colorScheme: { set: jest.fn() } }));

const session = jest.requireMock("@/modules/securite/session") as {
  useSession: jest.Mock;
  useMoi: jest.Mock;
};
const audit = jest.requireMock("@/modules/audit/api") as {
  lireJournal: jest.Mock;
};
const routeur = jest.requireMock("expo-router") as {
  useLocalSearchParams: jest.Mock;
  router: { setParams: jest.Mock };
};

const PAGE_VIDE = {
  content: [],
  totalElements: 0,
  totalPages: 0,
  number: 0,
  size: 50,
};

beforeEach(() => {
  jest.clearAllMocks();
  session.useMoi.mockReturnValue(MOI_FICTIF);
  routeur.useLocalSearchParams.mockReturnValue({});
});

describe("Compte", () => {
  it("montre l'identité, les rôles et les jurys, et déconnecte", async () => {
    const deconnecter = jest.fn().mockResolvedValue(undefined);
    session.useSession.mockReturnValue({ appeler: jest.fn(), deconnecter });
    await rendre(<Compte />);

    expect(screen.getByText("Awa Ndongo")).toBeOnTheScreen();
    expect(screen.getByText("Auditeur")).toBeOnTheScreen();
    expect(screen.getByText("Actif")).toBeOnTheScreen();
    expect(await screen.findAllByText("Président")).toHaveLength(2);
    expect(screen.getByText("Membre")).toBeOnTheScreen();

    await fireEvent.press(
      screen.getByRole("button", { name: "Se déconnecter" }),
    );
    expect(deconnecter).toHaveBeenCalled();
  });

  it("change le thème depuis la carte Apparence (Système par défaut)", async () => {
    session.useSession.mockReturnValue({ appeler: jest.fn(), deconnecter: jest.fn() });
    const { colorScheme } = jest.requireMock("nativewind") as { colorScheme: { set: jest.Mock } };
    const stockage = jest.requireMock("expo-secure-store") as { setItemAsync: jest.Mock };
    await rendre(<Compte />);

    expect(screen.getByText("Apparence")).toBeOnTheScreen();
    expect(
      screen.getByRole("radio", { name: "Système, Suit le réglage du téléphone" }),
    ).toBeChecked();

    await fireEvent.press(screen.getByRole("radio", { name: /^Sombre/ }));
    expect(colorScheme.set).toHaveBeenCalledWith("dark");
    expect(stockage.setItemAsync).toHaveBeenCalledWith("delibera.theme", "sombre");
    expect(screen.getByRole("radio", { name: /^Sombre/ })).toBeChecked();
  });
});

describe("Journal d'audit", () => {
  it("envoie les filtres de l'adresse à l'API et les retire par leur puce", async () => {
    session.useSession.mockReturnValue({ appeler: jest.fn() });
    routeur.useLocalSearchParams.mockReturnValue({
      categorie: "SECURITE",
      du: "2026-12-16",
      au: "2026-12-23",
    });
    audit.lireJournal.mockResolvedValue(PAGE_VIDE);
    await rendre(<Journal />);

    expect(
      await screen.findByText("Aucune entrée ne correspond à ce filtre."),
    ).toBeOnTheScreen();
    expect(audit.lireJournal).toHaveBeenLastCalledWith(expect.anything(), 0, {
      categorie: "SECURITE",
      du: "2026-12-16",
      au: "2026-12-23",
    });
    await fireEvent.press(
      screen.getByRole("button", { name: "Retirer le filtre 16/12 → 23/12" }),
    );
    expect(routeur.router.setParams).toHaveBeenCalledWith({
      du: undefined,
      au: undefined,
    });
  });

  it("regroupe les entrées sous l'intitulé de leur semaine", async () => {
    session.useSession.mockReturnValue({ appeler: jest.fn() });
    const maintenant = new Date().toISOString();
    audit.lireJournal.mockResolvedValue({
      ...PAGE_VIDE,
      totalElements: 1,
      totalPages: 1,
      content: [
        {
          id: 1,
          dateAction: maintenant,
          utilisateurId: null,
          auteur: null,
          adresseIp: null,
          action: "CONNEXION_REFUSEE",
          libelleAction: "Connexion refusée",
          categorieAction: "SECURITE",
          entite: null,
          entiteId: null,
          deliberationId: null,
          resume: "Code de vérification invalide",
          motif: null,
        },
      ],
    });
    await rendre(<Journal />);

    expect(await screen.findByText("Cette semaine")).toBeOnTheScreen();
    expect(screen.getByText(/^\d{2}\/\d{2} · \d{2}:\d{2}$/)).toBeOnTheScreen();
    expect(screen.getByText("Compte inconnu")).toBeOnTheScreen();
    expect(screen.getByText("1 entrée")).toBeOnTheScreen();
  });
});
