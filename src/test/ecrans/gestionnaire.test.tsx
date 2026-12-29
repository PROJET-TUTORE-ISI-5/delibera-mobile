import { fireEvent, screen, waitFor } from "@testing-library/react-native";

import Accueil from "@/app/(espace)/accueil";
import TableauDeBord from "@/app/(espace)/deliberations/[id]";
import Rattrapage from "@/app/(espace)/deliberations/rattrapage/[id]";
import NouvelleReclamation from "@/app/(espace)/deliberations/reclamation/nouvelle";
import Imports from "@/app/(espace)/imports";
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
  useLocalSearchParams: jest.fn(),
}));
jest.mock("@/modules/ecole/api", () => ({
  lireEcoleCourante: jest.fn().mockResolvedValue({ logo: false }),
  lireLogo: jest.fn(),
}));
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
  router: { push: jest.Mock; replace: jest.Mock };
};

/** Gestionnaire académique (rôle prédéfini de l'API), hors de tout jury. */
const GESTIONNAIRE = {
  ...MOI_FICTIF,
  permissions: [
    "REGLE_GERER",
    "DONNEES_IMPORTER",
    "PREDELIB_LANCER",
    "RATTRAPAGE_SAISIR",
    "DOSSIER_CONSULTER",
    "PV_GENERER",
    "RECLAMATION_TRAITER",
    "STATS_CONSULTER",
  ] satisfies CodePermission[],
  jurys: [],
};

beforeEach(() => {
  jest.clearAllMocks();
  session.useSession.mockReturnValue({ appeler: jest.fn() });
  session.useMoi.mockReturnValue(GESTIONNAIRE);
});

describe("Accueil du gestionnaire", () => {
  it("liste les tâches et les derniers imports", async () => {
    routeur.useLocalSearchParams.mockReturnValue({});
    await rendre(<Accueil />);
    expect(
      await screen.findByText("Relancer la pré-délibération"),
    ).toBeOnTheScreen();
    expect(
      screen.getByText("ING3 · 2 notes de rattrapage saisies après le calcul"),
    ).toBeOnTheScreen();
    expect(
      screen.getByText("ING3 · 3 notes à saisir sur 8 attendues"),
    ).toBeOnTheScreen();
    expect(screen.getByText("1 note signalée")).toBeOnTheScreen();
    expect(screen.getByText("ING4 · clôturée le 22/12")).toBeOnTheScreen();
    expect(screen.getByText("À faire · 4")).toBeOnTheScreen();
    expect(await screen.findByText("Derniers imports")).toBeOnTheScreen();
    expect(screen.getByText("Notes de rattrapage")).toBeOnTheScreen();

    await fireEvent.press(
      screen.getByRole("button", { name: /^Saisir : Saisir le rattrapage/ }),
    );
    expect(routeur.router.push).toHaveBeenCalledWith(
      "/deliberations/rattrapage/2",
    );
  });
});

describe("Délibération · cycle de vie", () => {
  it("ouvre le cycle de vie et relance la pré-délibération", async () => {
    routeur.useLocalSearchParams.mockReturnValue({ id: "2" });
    await rendre(<TableauDeBord />);
    expect(
      await screen.findByRole("header", { name: "Cycle de vie" }),
    ).toBeOnTheScreen();
    expect(
      await screen.findByText(
        "2 notes de rattrapage saisies après le calcul : relancez la pré-délibération avant la séance.",
      ),
    ).toBeOnTheScreen();
    // Ernest Onana a un compte désactivé : le jury est à compléter.
    expect(screen.getByText("Jury incomplet")).toBeOnTheScreen();

    await fireEvent.press(
      screen.getByRole("button", { name: "Relancer la pré-délibération" }),
    );
    expect(
      await screen.findByText(
        "Pré-délibération lancée : 6 situations calculées.",
      ),
    ).toBeOnTheScreen();
    expect(
      screen.getByRole("button", { name: "Ouvrir la séance" }),
    ).toBeOnTheScreen();
  });

  it("montre les contrôles avant l'ouverture de la séance (décision 0046)", async () => {
    routeur.useLocalSearchParams.mockReturnValue({ id: "2" });
    await rendre(<TableauDeBord />);
    expect(
      await screen.findByRole("header", { name: "Prêt à ouvrir la séance ?" }),
    ).toBeOnTheScreen();
    expect(screen.getByText("Pas encore prêt")).toBeOnTheScreen();
    expect(
      screen.getByText("Aucune note de rattrapage signalée en attente (1)"),
    ).toBeOnTheScreen();
    expect(screen.getByText("Pré-délibération lancée")).toBeOnTheScreen();
  });

  it("publie une délibération clôturée après confirmation", async () => {
    routeur.useLocalSearchParams.mockReturnValue({ id: "4" });
    await rendre(<TableauDeBord />);
    await fireEvent.press(
      await screen.findByRole("button", { name: "Publier les résultats" }),
    );
    expect(
      await screen.findByText("Publier les résultats d’ING4 ?"),
    ).toBeOnTheScreen();
    expect(await screen.findByText("EDE-PV-2026-0005 · v1")).toBeOnTheScreen();

    const boutons = screen.getAllByRole("button", {
      name: "Publier les résultats",
    });
    await fireEvent.press(boutons[boutons.length - 1]!);
    expect(
      await screen.findByText(
        "Résultats publiés : le délai de réclamation est ouvert.",
      ),
    ).toBeOnTheScreen();
    expect(
      await screen.findByRole("button", { name: "Nouvelle réclamation" }),
    ).toBeOnTheScreen();
  });
});

describe("Résultats de rattrapage", () => {
  it("refuse une note hors bornes puis enregistre la saisie", async () => {
    routeur.useLocalSearchParams.mockReturnValue({ id: "2" });
    await rendre(<Rattrapage />);
    const champ = await screen.findByLabelText(
      "Note de rattrapage de Aline Abena, ISI1201",
    );
    await fireEvent.changeText(champ, "25");
    expect(screen.getByText("Entre 0 et 20")).toBeOnTheScreen();
    expect(screen.getByRole("button", { name: "Enregistrer" })).toBeDisabled();

    await fireEvent.changeText(champ, "11,5");
    expect(screen.getByText("1 note non enregistrée")).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole("button", { name: "Enregistrer" }));
    expect(
      await screen.findByRole("tab", { name: "À saisir : 2" }),
    ).toBeOnTheScreen();
    expect(screen.queryByText("1 note non enregistrée")).toBeNull();
  });

  it("confirme une note signalée", async () => {
    routeur.useLocalSearchParams.mockReturnValue({ id: "2", vue: "signalees" });
    await rendre(<Rattrapage />);
    await fireEvent.press(
      await screen.findByRole("button", { name: "Confirmer" }),
    );
    await waitFor(() =>
      expect(screen.getAllByText("Confirmée")).toHaveLength(2),
    );
    expect(screen.queryByRole("button", { name: "Confirmer" })).toBeNull();
  });
});

describe("Nouvelle réclamation", () => {
  it("exige le motif, puis enregistre et ouvre la réclamation", async () => {
    routeur.useLocalSearchParams.mockReturnValue({ deliberation: "3" });
    await rendre(<NouvelleReclamation />);
    await fireEvent.changeText(
      await screen.findByLabelText("Matricule ou nom"),
      "Itoua",
    );
    await fireEvent.press(
      await screen.findByRole("button", { name: /^Inès Itoua/ }),
    );
    await fireEvent.press(
      screen.getByRole("radio", {
        name: "Décision du jury, Le résultat retenu",
      }),
    );
    await fireEvent.press(
      screen.getByRole("button", { name: "Enregistrer la réclamation" }),
    );
    expect(
      screen.getByText("Le motif de l’étudiant est obligatoire."),
    ).toBeOnTheScreen();

    await fireEvent.changeText(
      screen.getByLabelText("Motif de l’étudiant"),
      "Demande de réexamen du dossier.",
    );
    await fireEvent.press(
      screen.getByRole("button", { name: "Enregistrer la réclamation" }),
    );
    await waitFor(() =>
      expect(routeur.router.replace).toHaveBeenCalledWith(
        expect.stringMatching(
          /^\/deliberations\/reclamation\/\d+\?deliberation=3$/,
        ),
      ),
    );
  });
});

describe("Imports", () => {
  it("montre l'historique en lecture seule", async () => {
    await rendre(<Imports />);
    expect(
      await screen.findByText("Aperçu conservé encore 6 h"),
    ).toBeOnTheScreen();
    expect(
      screen.getByText("478 importées · 2 exclues · 0 anomalie"),
    ).toBeOnTheScreen();
    expect(screen.getByText("96 importées")).toBeOnTheScreen();
    expect(
      screen.getByText(
        "Le téléversement d’un fichier et le contrôle des colonnes se font sur le site web.",
      ),
    ).toBeOnTheScreen();
  });
});
