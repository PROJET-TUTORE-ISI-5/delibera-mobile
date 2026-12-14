import { fireEvent, screen } from "@testing-library/react-native";

import Code from "@/app/code";
import Connexion from "@/app/connexion";
import { rendre } from "@/test/rendu";

jest.mock("@/modules/securite/session", () => ({ useSession: jest.fn() }));

const { useSession } = jest.requireMock("@/modules/securite/session") as { useSession: jest.Mock };

describe("Connexion", () => {
  it("demande l'adresse et le mot de passe avant d'appeler l'API", async () => {
    const connecter = jest.fn();
    useSession.mockReturnValue({ etat: { statut: "deconnecte" }, connecter });
    await rendre(<Connexion />);

    await fireEvent.press(screen.getByRole("button", { name: "Se connecter" }));
    expect(screen.getByText("Saisissez votre adresse e-mail et votre mot de passe.")).toBeOnTheScreen();
    expect(connecter).not.toHaveBeenCalled();
  });

  it("envoie l'adresse et le mot de passe, et affiche le refus de l'API", async () => {
    const connecter = jest.fn().mockResolvedValue({ ok: false, message: "Adresse ou mot de passe incorrect." });
    useSession.mockReturnValue({ etat: { statut: "deconnecte" }, connecter });
    await rendre(<Connexion />);

    await fireEvent.changeText(screen.getByLabelText("Adresse e-mail"), "jury@ecole.test");
    await fireEvent.changeText(screen.getByLabelText("Mot de passe"), "secret");
    await fireEvent.press(screen.getByRole("button", { name: "Se connecter" }));

    expect(connecter).toHaveBeenCalledWith("jury@ecole.test", "secret");
    expect(await screen.findByText("Adresse ou mot de passe incorrect.")).toBeOnTheScreen();
  });

  it("prévient quand la session a expiré", async () => {
    useSession.mockReturnValue({ etat: { statut: "deconnecte", motif: "expiree" }, connecter: jest.fn() });
    await rendre(<Connexion />);
    expect(screen.getByText("Votre session a expiré. Reconnectez-vous.")).toBeOnTheScreen();
  });
});

describe("Code de vérification", () => {
  const etape = { statut: "etape", etape: { jetonEtape: "j", identite: { prenom: "Awa", nom: "Ndongo" } } };

  it("salue l'utilisateur et envoie le code au sixième chiffre", async () => {
    const validerCode = jest.fn().mockResolvedValue({ ok: true, suite: "espace" });
    useSession.mockReturnValue({ etat: etape, validerCode, deconnecter: jest.fn() });
    await rendre(<Code />);

    expect(screen.getByText(/Awa Ndongo, saisissez le code/)).toBeOnTheScreen();
    await fireEvent.changeText(screen.getByLabelText("Code, 6 chiffres"), "123456");
    expect(validerCode).toHaveBeenCalledWith("123456");
  });

  it("indique les essais restants après un code faux", async () => {
    const validerCode = jest.fn().mockResolvedValue({ ok: false, message: "Code incorrect.", tentativesRestantes: 2 });
    useSession.mockReturnValue({ etat: etape, validerCode, deconnecter: jest.fn() });
    await rendre(<Code />);

    await fireEvent.changeText(screen.getByLabelText("Code, 6 chiffres"), "000000");
    expect(await screen.findByText("Code incorrect. Essais restants : 2.")).toBeOnTheScreen();
  });

  it("refuse un code incomplet", async () => {
    const validerCode = jest.fn();
    useSession.mockReturnValue({ etat: etape, validerCode, deconnecter: jest.fn() });
    await rendre(<Code />);

    await fireEvent.changeText(screen.getByLabelText("Code, 6 chiffres"), "123");
    await fireEvent.press(screen.getByRole("button", { name: "Valider" }));
    expect(screen.getByText("Le code comporte 6 chiffres.")).toBeOnTheScreen();
    expect(validerCode).not.toHaveBeenCalled();
  });
});
