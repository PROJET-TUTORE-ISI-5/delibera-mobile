import { fireEvent, screen, within } from "@testing-library/react-native";

import Accueil from "@/app/(espace)/accueil";
import ListeDeliberations from "@/app/(espace)/deliberations";
import { choisirLangue } from "@/i18n/langue";
import { MOI_FICTIF, rendre } from "@/test/rendu";

jest.mock("@/modules/securite/session", () => ({
  useSession: jest.fn(),
  useMoi: jest.fn(),
}));
jest.mock("expo-router", () => ({
  router: { push: jest.fn(), back: jest.fn(), navigate: jest.fn() },
  useLocalSearchParams: jest.fn(),
}));
// Mode fictif : données de modules/deliberation/fictif.ts (délibération 1 en séance, présidée par
// l'utilisateur, 12 dossiers dont 2 à délibérer ; délibération 2 pré-délibérée, membre).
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
  router: { push: jest.Mock };
};

beforeEach(() => {
  jest.clearAllMocks();
  session.useSession.mockReturnValue({ appeler: jest.fn() });
  session.useMoi.mockReturnValue(MOI_FICTIF);
});

describe("Accueil", () => {
  it("salue, montre l'école et la séance en cours avec ses chiffres", async () => {
    await rendre(<Accueil />);
    expect(screen.getByText("Bonjour Awa")).toBeOnTheScreen();
    expect(screen.getByText("École d'exemple")).toBeOnTheScreen();
    expect(await screen.findByText("SÉANCE EN COURS")).toBeOnTheScreen();
    expect(await screen.findByLabelText("Cas critiques : 2")).toBeOnTheScreen();
    expect(screen.getByLabelText("Non statués : 12")).toBeOnTheScreen();
    expect(screen.getByLabelText("Tranchés : 0")).toBeOnTheScreen();
    expect(
      screen.getByText("Vous présidez le jury · 12 étudiants"),
    ).toBeOnTheScreen();
    // La cloche (décision 0039 de l'API) annonce les notifications non lues et ouvre leur écran
    const cloche = await screen.findByRole("button", {
      name: "Notifications, 2 non lues",
    });
    await fireEvent.press(cloche);
    expect(routeur.router.push).toHaveBeenCalledWith("/notifications");

    await fireEvent.press(
      screen.getByRole("button", { name: "Reprendre la séance" }),
    );
    expect(routeur.router.push).toHaveBeenCalledWith("/deliberations/1");
  });

  it("liste ensuite la délibération à venir où l'utilisateur siège", async () => {
    await rendre(<Accueil />);
    const carte = await screen.findByRole("button", {
      name: "ING3 · 2025-2026, Pré-délibérée",
    });
    expect(
      await within(carte).findByText(
        /^Vous siégez au jury · 6 étudiants · désigné\(e\) le 15\/12\/2026$/,
      ),
    ).toBeOnTheScreen();
  });
});

describe("Délibérations", () => {
  it("regroupe par année et filtre par puce et par recherche", async () => {
    await rendre(<ListeDeliberations />);
    expect(await screen.findByText("4 délibérations")).toBeOnTheScreen();
    expect(screen.getByRole("header", { name: "2025-2026" })).toBeOnTheScreen();
    expect(screen.getByRole("header", { name: "2024-2025" })).toBeOnTheScreen();
    expect(
      await screen.findByText(
        /^Cycle ingénieur · séance ouverte le .* · 12 étudiants$/,
      ),
    ).toBeOnTheScreen();
    expect(screen.getAllByText("Vous présidez le jury")).toHaveLength(2);
    expect(
      await screen.findByText(/^Publiée le 19\/12(\/2026)? · 12 étudiants$/),
    ).toBeOnTheScreen();

    await fireEvent.press(screen.getByRole("button", { name: "Clôturées" }));
    expect(screen.getByText("2 délibérations")).toBeOnTheScreen();
    expect(screen.queryByRole("header", { name: "2025-2026" })).toBeNull();

    await fireEvent.press(screen.getByRole("button", { name: "Toutes" }));
    await fireEvent.changeText(
      screen.getByPlaceholderText("Niveau, année…"),
      "ing3",
    );
    expect(screen.getByText("1 délibération")).toBeOnTheScreen();
  });

  it("s'affiche en anglais quand la langue choisie est l'anglais", async () => {
    await choisirLangue("en");
    try {
      await rendre(<ListeDeliberations />);
      expect(await screen.findByText("4 deliberations")).toBeOnTheScreen();
      expect(screen.getAllByText("You chair the jury")).toHaveLength(2);
      expect(await screen.findByText(/^Published on 19\/12(\/2026)? · 12 students$/)).toBeOnTheScreen();
      await fireEvent.press(screen.getByRole("button", { name: "Closed" }));
      expect(screen.getByText("2 deliberations")).toBeOnTheScreen();
    } finally {
      await choisirLangue("fr");
    }
  });
});
