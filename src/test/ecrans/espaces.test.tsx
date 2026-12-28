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
    replace: jest.fn(),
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
  router: { setParams: jest.Mock; replace: jest.Mock };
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

  it("passe l'interface en anglais depuis la carte Langue, puis revient au français", async () => {
    session.useSession.mockReturnValue({ appeler: jest.fn(), deconnecter: jest.fn() });
    const stockage = jest.requireMock("expo-secure-store") as { setItemAsync: jest.Mock };
    await rendre(<Compte />);

    expect(screen.getByRole("radio", { name: "Français" })).toBeChecked();
    await fireEvent.press(screen.getByRole("radio", { name: "English" }));

    expect(stockage.setItemAsync).toHaveBeenCalledWith("delibera.langue", "en");
    expect(screen.getByRole("button", { name: "Sign out" })).toBeOnTheScreen();
    expect(screen.getByText("Appearance")).toBeOnTheScreen();
    expect(screen.getByText("Active")).toBeOnTheScreen();

    await fireEvent.press(screen.getByRole("radio", { name: "Français" }));
    expect(screen.getByRole("button", { name: "Se déconnecter" })).toBeOnTheScreen();
  });

  it("n'affiche pas « Mes écoles » pour un compte d'une seule école", async () => {
    session.useSession.mockReturnValue({ appeler: jest.fn(), deconnecter: jest.fn() });
    await rendre(<Compte />);
    expect(screen.queryByText("Mes écoles")).not.toBeOnTheScreen();
  });

  it("ouvre une autre école du compte puis revient à l'accueil (décision 0044)", async () => {
    // Étant donné un compte rattaché à deux écoles
    const changerEcole = jest.fn().mockResolvedValue({ ok: true });
    session.useSession.mockReturnValue({ appeler: jest.fn(), deconnecter: jest.fn(), changerEcole });
    session.useMoi.mockReturnValue({
      ...MOI_FICTIF,
      autresEcoles: [{ id: 4, nom: "École fictive B", sigle: "EFB" }],
    });
    await rendre(<Compte />);

    // Quand il choisit l'autre école
    expect(screen.getByText("Mes écoles")).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole("radio", { name: /^EFB · École fictive B/ }));

    // Alors la session passe sur cette école et l'accueil s'ouvre
    expect(changerEcole).toHaveBeenCalledWith(4);
    expect(routeur.router.replace).toHaveBeenCalledWith("/accueil");
  });

  it("affiche le refus du changement d'école", async () => {
    const changerEcole = jest
      .fn()
      .mockResolvedValue({ ok: false, message: "Cette école n'est plus accessible." });
    session.useSession.mockReturnValue({ appeler: jest.fn(), deconnecter: jest.fn(), changerEcole });
    session.useMoi.mockReturnValue({
      ...MOI_FICTIF,
      autresEcoles: [{ id: 4, nom: "École fictive B", sigle: "EFB" }],
    });
    await rendre(<Compte />);
    await fireEvent.press(screen.getByRole("radio", { name: /^EFB/ }));
    expect(await screen.findByText("Cette école n'est plus accessible.")).toBeOnTheScreen();
    expect(routeur.router.replace).not.toHaveBeenCalled();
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

  it("s'affiche en anglais : titre, puces de filtre et état vide", async () => {
    const { choisirLangue } = jest.requireActual("@/i18n/langue") as typeof import("@/i18n/langue");
    await choisirLangue("en");
    try {
      session.useSession.mockReturnValue({ appeler: jest.fn() });
      routeur.useLocalSearchParams.mockReturnValue({ categorie: "SECURITE", du: "2026-12-16", au: "2026-12-23" });
      audit.lireJournal.mockResolvedValue(PAGE_VIDE);
      await rendre(<Journal />);

      expect(await screen.findByText("No entry matches this filter.")).toBeOnTheScreen();
      expect(screen.getByText("Audit log")).toBeOnTheScreen();
      expect(screen.getByRole("button", { name: "Remove the filter 16/12 → 23/12" })).toBeOnTheScreen();
      expect(screen.getByRole("button", { name: /^Remove the filter Security/ })).toBeOnTheScreen();
    } finally {
      await choisirLangue("fr");
    }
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
