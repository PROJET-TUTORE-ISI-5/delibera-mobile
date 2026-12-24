import { screen } from "@testing-library/react-native";

import TableauDeBord from "@/app/(espace)/deliberations/[id]";
import { LogoEcole } from "@/composants/logo-ecole";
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
  useLocalSearchParams: jest.fn(),
}));
jest.mock("@/modules/ecole/api", () => ({
  lireEcoleCourante: jest.fn(),
  lireLogo: jest.fn(),
}));
// Mode fictif : la délibération 2 (pré-délibérée) a un membre au compte désactivé.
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
};
const ecole = jest.requireMock("@/modules/ecole/api") as {
  lireEcoleCourante: jest.Mock;
  lireLogo: jest.Mock;
};

beforeEach(() => {
  jest.clearAllMocks();
  session.useSession.mockReturnValue({ appeler: jest.fn() });
  session.useMoi.mockReturnValue(MOI_FICTIF);
});

describe("Logo de l'école", () => {
  it("montre le sigle quand l'école n'a pas de logo, sans lire le logo", async () => {
    ecole.lireEcoleCourante.mockResolvedValue({ logo: false });
    await rendre(<LogoEcole sigle="SJI" />);
    expect(
      await screen.findByText("SJI", { includeHiddenElements: true }),
    ).toBeOnTheScreen();
    expect(ecole.lireLogo).not.toHaveBeenCalled();
  });

  it("remplace le sigle par le logo déposé", async () => {
    ecole.lireEcoleCourante.mockResolvedValue({ logo: true });
    ecole.lireLogo.mockResolvedValue({
      type: "png",
      uri: "data:image/png;base64,iVBORw0KGgo=",
    });
    await rendre(<LogoEcole sigle="SJI" />);
    // Le sigle s'affiche le temps de lire le logo, puis le logo le remplace (tuile décorative,
    // masquée aux lecteurs d'écran : le nom de l'école est écrit à côté).
    await screen.findByTestId("logo-ecole", { includeHiddenElements: true });
    expect(
      screen.queryByText("SJI", { includeHiddenElements: true }),
    ).toBeNull();
  });
});

describe("Délibération · onglet Jury", () => {
  it("montre le président, les membres et le compte inactif à remplacer", async () => {
    routeur.useLocalSearchParams.mockReturnValue({ id: "2", onglet: "jury" });
    await rendre(<TableauDeBord />);
    expect(
      await screen.findByText(
        "Ernest Onana a un compte désactivé : à remplacer avant la séance.",
      ),
    ).toBeOnTheScreen();
    expect(screen.getByText("Membres · 2")).toBeOnTheScreen();
    expect(screen.getByText("Compte inactif")).toBeOnTheScreen();
    expect(screen.getByRole("button", { name: "Jury" })).toBeOnTheScreen();
  });
});
