import { act, fireEvent, screen } from "@testing-library/react-native";

import MotDePasseOublie from "@/app/mot-de-passe-oublie";
import Reinitialisation from "@/app/reinitialisation";
import { ErreurApi } from "@/lib/api/probleme";
import { rendre } from "@/test/rendu";

jest.mock("@/modules/securite/session", () => ({ useSession: jest.fn() }));
jest.mock("@/modules/securite/reinitialisation", () => ({
  VALIDITE_LIEN_MINUTES: 30,
  demanderLien: jest.fn(),
  lireContexte: jest.fn(),
  reinitialiser: jest.fn(),
}));
jest.mock("expo-router", () => ({
  useLocalSearchParams: jest.fn(() => ({})),
  router: {
    replace: jest.fn(),
    push: jest.fn(),
    back: jest.fn(),
    dismissTo: jest.fn(),
    canGoBack: jest.fn(() => true),
  },
}));

const { useSession } = jest.requireMock("@/modules/securite/session") as {
  useSession: jest.Mock;
};
const api = jest.requireMock("@/modules/securite/reinitialisation") as Record<
  string,
  jest.Mock
>;
const routeur = jest.requireMock("expo-router") as {
  useLocalSearchParams: jest.Mock;
  router: Record<string, jest.Mock>;
};

const lienInvalide = () =>
  new ErreurApi({ status: 401, code: "LIEN_INVALIDE" });

beforeEach(() => {
  jest.clearAllMocks();
  routeur.useLocalSearchParams.mockReturnValue({});
  useSession.mockReturnValue({
    etat: { statut: "deconnecte" },
    deconnecter: jest.fn(),
  });
});

describe("Mot de passe oublié", () => {
  it("refuse une adresse invalide sans appeler l'API", async () => {
    await rendre(<MotDePasseOublie />);
    await fireEvent.changeText(
      screen.getByLabelText("Adresse e-mail"),
      "aline",
    );
    await fireEvent.press(
      screen.getByRole("button", { name: "Envoyer le lien" }),
    );
    expect(
      screen.getByText("Saisissez une adresse e-mail valide."),
    ).toBeOnTheScreen();
    expect(api.demanderLien).not.toHaveBeenCalled();
  });

  it("envoie le lien puis bloque le renvoi 45 s", async () => {
    jest.useFakeTimers();
    api.demanderLien.mockResolvedValue(undefined);
    routeur.useLocalSearchParams.mockReturnValue({
      email: "aline.abena@ecole.test",
    });
    await rendre(<MotDePasseOublie />);

    await fireEvent.press(
      screen.getByRole("button", { name: "Envoyer le lien" }),
    );
    expect(api.demanderLien).toHaveBeenCalledWith("aline.abena@ecole.test");
    expect(await screen.findByText("Vérifiez vos e-mails")).toBeOnTheScreen();
    expect(
      screen.getByText(/Si un compte correspond à aline.abena@ecole.test/),
    ).toBeOnTheScreen();
    expect(
      screen.getByRole("button", { name: "Renvoyer le lien (45 s)" }),
    ).toBeDisabled();

    // Une seconde à la fois : chaque seconde écoulée programme la suivante.
    for (let i = 0; i < 45; i++)
      await act(() => jest.advanceTimersByTimeAsync(1000));
    expect(
      screen.getByRole("button", { name: "Renvoyer le lien" }),
    ).toBeEnabled();
    await fireEvent.press(
      screen.getByRole("button", { name: "Renvoyer le lien" }),
    );
    expect(api.demanderLien).toHaveBeenCalledTimes(2);
    jest.useRealTimers();
  });
});

describe("Nouveau mot de passe", () => {
  it("affiche « Ce lien a expiré » pour un lien refusé dès l'ouverture", async () => {
    routeur.useLocalSearchParams.mockReturnValue({ jeton: "vieux" });
    api.lireContexte.mockRejectedValue(lienInvalide());
    await rendre(<Reinitialisation />);

    expect(await screen.findByText("Ce lien a expiré")).toBeOnTheScreen();
    await fireEvent.press(
      screen.getByRole("button", { name: "Demander un nouveau lien" }),
    );
    expect(routeur.router.replace).toHaveBeenCalledWith("/mot-de-passe-oublie");
  });

  it("active l'enregistrement quand les critères sont remplis et la confirmation identique", async () => {
    routeur.useLocalSearchParams.mockReturnValue({ jeton: "bon" });
    api.lireContexte.mockResolvedValue("aline.abena@ecole.test");
    api.reinitialiser.mockResolvedValue(undefined);
    await rendre(<Reinitialisation />);

    expect(
      await screen.findByText("Pour aline.abena@ecole.test"),
    ).toBeOnTheScreen();
    const enregistrer = screen.getByRole("button", {
      name: "Enregistrer le mot de passe",
    });
    await fireEvent.changeText(
      screen.getByLabelText("Nouveau mot de passe"),
      "Abcdefghijk",
    );
    expect(screen.getByLabelText("Robustesse : bonne")).toBeOnTheScreen();
    expect(screen.getByLabelText("Un chiffre : à remplir")).toBeOnTheScreen();
    expect(enregistrer).toBeDisabled();

    await fireEvent.changeText(
      screen.getByLabelText("Nouveau mot de passe"),
      "Abcdefghij2026",
    );
    await fireEvent.changeText(
      screen.getByLabelText("Confirmation"),
      "Abcdefghij2026",
    );
    await fireEvent.press(
      screen.getByRole("button", { name: "Enregistrer le mot de passe" }),
    );

    expect(api.reinitialiser).toHaveBeenCalledWith("bon", "Abcdefghij2026");
    expect(await screen.findByText("Mot de passe modifié")).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole("button", { name: "Se connecter" }));
    expect(routeur.router.replace).toHaveBeenCalledWith("/connexion");
  });

  it("passe à « Ce lien a expiré » si le lien a servi entre-temps", async () => {
    routeur.useLocalSearchParams.mockReturnValue({ jeton: "bon" });
    api.lireContexte.mockResolvedValue("aline.abena@ecole.test");
    api.reinitialiser.mockRejectedValue(lienInvalide());
    await rendre(<Reinitialisation />);

    await fireEvent.changeText(
      await screen.findByLabelText("Nouveau mot de passe"),
      "Abcdefghij2026",
    );
    await fireEvent.changeText(
      screen.getByLabelText("Confirmation"),
      "Abcdefghij2026",
    );
    await fireEvent.press(
      screen.getByRole("button", { name: "Enregistrer le mot de passe" }),
    );
    expect(await screen.findByText("Ce lien a expiré")).toBeOnTheScreen();
  });

  it("explique un mot de passe refusé par l'API", async () => {
    routeur.useLocalSearchParams.mockReturnValue({ jeton: "bon" });
    api.lireContexte.mockResolvedValue("aline.abena@ecole.test");
    api.reinitialiser.mockRejectedValue(
      new ErreurApi({
        status: 422,
        code: "MOT_DE_PASSE_NON_CONFORME",
        reglesNonRespectees: ["CONTIENT_IDENTITE"],
      }),
    );
    await rendre(<Reinitialisation />);

    await fireEvent.changeText(
      await screen.findByLabelText("Nouveau mot de passe"),
      "Abenaaline2026",
    );
    await fireEvent.changeText(
      screen.getByLabelText("Confirmation"),
      "Abenaaline2026",
    );
    await fireEvent.press(
      screen.getByRole("button", { name: "Enregistrer le mot de passe" }),
    );
    expect(
      await screen.findByText(
        "Le mot de passe ne respecte pas ces règles : ne contient ni votre nom ni votre adresse.",
      ),
    ).toBeOnTheScreen();
  });
});
